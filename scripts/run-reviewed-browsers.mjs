import {spawnSync} from 'node:child_process';
import {existsSync,appendFileSync,readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {planBrowserLanes} from './browser-lane-plan.mjs';

const projects=['chrome','webkit'];
const shardCount=count=> Math.min(4,Math.max(1,Math.ceil(count/100)));
function validShard(shard){
 if(!shard)return false;
 const m=/^([1-4])\/([1-4])$/.exec(shard);
 if(!m||Number(m[1])>Number(m[2]))throw Error('ブラウザ検査の分割指定が不正です。');
 return Number(m[2])>1;
}
/** Keep the direct/manual entry point running both engines, as before.
 * Each planned matrix lane runs the complete reviewed file selection, without
 * retries, in one engine and an exact Playwright shard. */
export function reviewedBrowserArgs(files,project='',exists=existsSync,shard=''){
 if(!Array.isArray(files)||!files.length||files.some(p=>!/^tests\/browser\/[a-z0-9.-]+\.spec\.js$/.test(p)||!exists(p))||new Set(files).size!==files.length)throw Error('確認済みのブラウザ検査を指定してください。');
 if(project&&!projects.includes(project))throw Error('ChromeまたはWebKitを指定してください。');
 if(shard&&!project)throw Error('分割検査ではブラウザを指定してください。');
 const selected=project?[project]:projects;
 return ['playwright','test',...files,...selected.map(p=>'--project='+p),'--retries=0','--output=focused-test-results',...(validShard(shard)?['--fully-parallel','--shard='+shard]:[])];
}
function listReport(args){
 const result=spawnSync('npx',[...args,'--list','--reporter=json'],{encoding:'utf8',maxBuffer:32*1024*1024});
 if(result.error)throw result.error;
 if(result.status!==0)throw Error(result.stderr||result.stdout||'Playwright test listing failed.');
 const report=JSON.parse(result.stdout);
 if(report.errors?.length)throw Error('ブラウザ検査一覧の生成に失敗しました。');
 return report;
}
function listIds(files,project,shard=''){
 const report=listReport(reviewedBrowserArgs(files,project,existsSync,shard));
 if(!shard)requireSelectedBrowserFiles(report,files,project);
 return reportIds(report,project);
}
/** Every selected file must contribute a real test for this engine. A test
 * registered in a helper instead of its spec can silently disappear from
 * the selected list; a matching total/shard fingerprint alone cannot see it. */
export function requireSelectedBrowserFiles(report,files,project){
 const allowed=new Set(files.map(file=>file.replace(/^tests\/browser\//,'')));
 const found=new Set();
 function walk(suite){
  for(const spec of suite.specs||[])for(const t of spec.tests||[]){
   if(t.projectName!==project||!spec.id||typeof spec.file!=='string')throw Error('ブラウザ検査ファイルの識別情報が不正です。');
   const file=spec.file.replaceAll('\\','/').replace(/^tests\/browser\//,'');
   if(!allowed.has(file))throw Error('指定外のブラウザ検査ファイル: '+file);
   found.add(file);
  }
  for(const child of suite.suites||[])walk(child);
 }
 for(const suite of report.suites||[])walk(suite);
 const missing=[...allowed].filter(file=>!found.has(file));
 if(missing.length)throw Error('選択したブラウザ検査ファイルに登録がありません: '+missing.join(', '));
}
function reportIds(report,project,completed=false){
 const ids=[];
 function walk(suite){
  for(const spec of suite.specs||[])for(const t of spec.tests||[]){
   if(t.projectName!==project||!spec.id)throw Error('検査の識別情報が不正です。');
   if(completed&&(t.expectedStatus!=='passed'||t.status!=='expected'||t.results?.length!==1||t.results[0].status!=='passed'||t.results[0].retry!==0))throw Error('合格していないブラウザ検査があります。');
   ids.push(spec.id+':'+t.projectName);
  }
  for(const child of suite.suites||[])walk(child);
 }
 for(const suite of report.suites||[])walk(suite);
 return ids;
}
function unique(ids){
 if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)throw Error('ブラウザ検査の欠落または重複があります。');
 return [...ids].sort();
}
const fingerprint=ids=>createHash('sha256').update(JSON.stringify(unique(ids))).digest('hex');
/** Compare actual Playwright test IDs before enabling a matrix.
 * No guess from file counts and no empty shard allowed. */
export function planReviewedBrowserMatrix(files,list=listIds){
 if(!Array.isArray(files))throw Error('ブラウザ検査指定が不正です。');
 if(files.length===0)return {include:[]};
 const include=[];
 for(const project of projects){
  const all=unique(list(files,project)),total=shardCount(all.length),combined=[];
  for(let index=1;index<=total;index++){
   const shard=index+'/'+total;
   const ids=unique(list(files,project,shard));
   combined.push(...ids);
   include.push({project,shard,lane:index+'-of-'+total,cases:ids.length,fingerprint:fingerprint(ids)});
  }
  if(JSON.stringify(unique(combined))!==JSON.stringify(all))throw Error('分割前後のブラウザ検査が一致しません。');
  console.log(project+': '+all.length+' cases, '+total+' complete lanes');
 }
 return {include};
}

// The only per-case split is the independently audited furniture spec; its
// wrappers run each case in a separate temporary workspace. A changed wrapper
// or spec falls back to Playwright's original vetted sharding. Treat timing
// numbers as estimates only: neither they nor the selectors can waive a test.
const furnitureFile='tests/browser/room-trail-furniture.spec.js';
const furnitureAudit={
 [furnitureFile]:'c4a44dc7e318a2eaf152ef43d4db67adbac624a1c9560cfa4142ca54ed441c95',
 'tests/fixtures/room-trail-browser-runner.mjs':'683bfe0cc90090847f0bf2c4e0b61c4cab5a4dc57b52717bea2a772ec76a95fb',
 'tests/fixtures/room-trail-runner.mjs':'e3d3d922093e9a9f441f45fe5a3bf088cb4496eb8a2384b9394f91ca68a5f3e6'
};
export function weightedFurnitureAvailable(files,read=readFileSync){
 if(!Array.isArray(files)||!files.includes(furnitureFile))return false;
 try{return Object.entries(furnitureAudit).every(([path,sha])=>createHash('sha256').update(read(path)).digest('hex')===sha);}
 catch{return false;}
}
// Report JSON files are relative to Playwright's rootDir (tests/browser),
// not the checkout root. Use the exact reported relative file for test-list.
// All non-audited files stay intact, including any serial/beforeAll groups.
export function browserListRecords(report,files,project){
 requireSelectedBrowserFiles(report,files,project);
 if(report.errors?.length)throw Error('ブラウザ検査一覧が不正です。');
 const records=[];
 function walk(suite,parents=[]){
  for(const spec of suite.specs||[])for(const t of spec.tests||[]){
   const file=spec.file.replaceAll('\\','/');
   if(!/^[a-z0-9.-]+\.spec\.js$/.test(file)||!Number.isSafeInteger(spec.line)||spec.line<1||!Number.isSafeInteger(spec.column)||spec.column<1||typeof spec.title!=='string'||!spec.title)throw Error('検査一覧のファイルまたはタイトルが不正です。');
   const title=[...parents,spec.title].join(' › ');
   // File-only selectors are safe even for punctuation or overlapping titles.
   // For the audited furniture file use the full listed title path. A malformed
   // or ambiguous selector will be rejected by exact real-ID verification.
   const whole='['+project+'] › '+file;
   const selector='tests/browser/'+file===furnitureFile?whole+':'+spec.line+':'+spec.column+' › '+title:whole;
   records.push({id:spec.id+':'+project,file:'tests/browser/'+file,title,selector});
  }
  for(const child of suite.suites||[])walk(child,[...parents,child.title]);
 }
 for(const suite of report.suites||[])walk(suite);
 unique(records.map(x=>x.id));
 return records;
}
export function laneSelectors(records){
 unique(records.map(x=>x.id));
 const lines=[...new Set(records.map(x=>x.selector))].sort();
 if(!lines.length||lines.some(x=>typeof x!=='string'||!x||/[\r\n]/.test(x)))throw Error('ブラウザ検査一覧に不正な行があります。');
 return lines.join('\n')+'\n';
}
function withLaneFile(records,callback){
 const dir=mkdtempSync(join(tmpdir(),'buncho-browser-lane-'));
 try{const path=join(dir,'tests.txt');writeFileSync(path,laneSelectors(records),{mode:0o600});return callback(path);}
 finally{rmSync(dir,{recursive:true,force:true});}
}
function weightedArgs(files,project,path,total=4){
 return [...reviewedBrowserArgs(files,project),...(total>1?['--fully-parallel']:[]),'--test-list',path];
}
export function requireExactLane(actual,planned){
 if(JSON.stringify(unique(actual))!==JSON.stringify(unique(planned)))throw Error('時間分散の検査対象とPlaywright実一覧が一致しません。');
}
function weightedProject(files,project){
 const report=listReport(reviewedBrowserArgs(files,project));
 const records=browserListRecords(report,files,project),all=unique(records.map(x=>x.id));
 const total=shardCount(all.length);
 const lanes=planBrowserLanes(records,project,{splitFile:furnitureFile,laneCount:total});
 const combined=lanes.flatMap(x=>x.records.map(r=>r.id));
 requireExactLane(combined,all);
 return {lanes,all};
}
export function planWeightedReviewedBrowserMatrix(files){
 if(!weightedFurnitureAvailable(files))return planReviewedBrowserMatrix(files);
 const include=[];
 for(const project of projects){
  const {lanes,all}=weightedProject(files,project),total=lanes.length,actualUnion=[];
  for(const [i,lane] of lanes.entries()){
   const planned=unique(lane.records.map(x=>x.id));
   const actual=withLaneFile(lane.records,path=>reportIds(listReport(weightedArgs(files,project,path,total)),project));
   requireExactLane(actual,planned);actualUnion.push(...actual);
   include.push({project,shard:(i+1)+'/'+total,lane:(i+1)+'-of-'+total,cases:planned.length,fingerprint:fingerprint(planned)});
  }
  requireExactLane(actualUnion,all);
  console.log(project+': '+all.length+' cases, '+total+' complete weighted lanes; estimated seconds '+lanes.map(x=>Math.round(x.weight)).join('/'));
 }
 return {include};
}
/** Check the report of the actual run, not only its planned ID count. */
export function requireCompletedShard(report,project,expected,expectedFingerprint){
 const stats=report.stats;
 if(!stats||stats.expected!==expected||stats.unexpected!==0||stats.flaky!==0||stats.skipped!==0||fingerprint(reportIds(report,project,true))!==expectedFingerprint)throw Error('予定したブラウザ検査すべての合格を確認できません。');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const files=JSON.parse(process.env.BROWSER_TESTS_JSON||'[]');
 if(process.argv[2]==='--plan'){
  const matrix=planWeightedReviewedBrowserMatrix(files);
  const json=JSON.stringify(matrix);console.log(json);
  if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,'matrix='+json+'\n');
 }else{
  const project=process.env.BROWSER_PROJECT||'',shard=process.env.BROWSER_SHARD||'';
  const args=reviewedBrowserArgs(files,project,existsSync,shard);
  const expected=Number(process.env.BROWSER_EXPECTED_CASES),expectedFingerprint=process.env.BROWSER_EXPECTED_FINGERPRINT;
  function run(selectedArgs,planned){
   if(shard){
   if(!Number.isSafeInteger(expected)||expected<1||planned.length!==expected||fingerprint(planned)!==expectedFingerprint)throw Error('予定した検査と実行対象が一致しません。');
   }
   console.log(process.env.BROWSER_REASON||'対象の画面・保存連携を確認');
   const reportPath='focused-test-results/summary.json';
   const result=spawnSync('npx',shard?[...selectedArgs,'--reporter=list,html,json']:selectedArgs,{stdio:'inherit',env:shard?{...process.env,PLAYWRIGHT_HTML_OPEN:'never',PLAYWRIGHT_JSON_OUTPUT_FILE:reportPath}:process.env});
   if(result.error)throw result.error;
   if(result.status!==0)return result.status??1;
   if(shard)requireCompletedShard(JSON.parse(readFileSync(reportPath,'utf8')),project,expected,expectedFingerprint);
   return 0;
  }
  if(shard&&weightedFurnitureAvailable(files)){
   const [i,total]=shard.split('/').map(Number),{lanes}=weightedProject(files,project);
   if(lanes.length!==total||!lanes[i-1])throw Error('時間分散の予定レーンが不正です。');
   const records=lanes[i-1].records,planned=unique(records.map(x=>x.id));
   process.exitCode=withLaneFile(records,path=>{
    const selectedArgs=weightedArgs(files,project,path,total);
    requireExactLane(reportIds(listReport(selectedArgs),project),planned);
    return run(selectedArgs,planned);
   });
  }else{
   process.exitCode=run(args,shard?unique(listIds(files,project,shard)):undefined);
  }
 }
}
