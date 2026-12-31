import {spawnSync} from 'node:child_process';
import {existsSync,appendFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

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
function listIds(files,project,shard=''){
 const args=reviewedBrowserArgs(files,project,existsSync,shard);
 const result=spawnSync('npx',[...args,'--list','--reporter=json'],{encoding:'utf8',maxBuffer:32*1024*1024});
 if(result.error)throw result.error;
 if(result.status!==0)throw Error(result.stderr||result.stdout||'Playwright test listing failed.');
 const report=JSON.parse(result.stdout);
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
/** Check the report of the actual run, not only its planned ID count. */
export function requireCompletedShard(report,project,expected,expectedFingerprint){
 const stats=report.stats;
 if(!stats||stats.expected!==expected||stats.unexpected!==0||stats.flaky!==0||stats.skipped!==0||fingerprint(reportIds(report,project,true))!==expectedFingerprint)throw Error('予定したブラウザ検査すべての合格を確認できません。');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const files=JSON.parse(process.env.BROWSER_TESTS_JSON||'[]');
 if(process.argv[2]==='--plan'){
  const matrix=planReviewedBrowserMatrix(files);
  const json=JSON.stringify(matrix);console.log(json);
  if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,'matrix='+json+'\n');
 }else{
  const project=process.env.BROWSER_PROJECT||'',shard=process.env.BROWSER_SHARD||'';
  const args=reviewedBrowserArgs(files,project,existsSync,shard);
  const expected=Number(process.env.BROWSER_EXPECTED_CASES),expectedFingerprint=process.env.BROWSER_EXPECTED_FINGERPRINT;
  let planned;
  if(shard){
   planned=unique(listIds(files,project,shard));
   if(!Number.isSafeInteger(expected)||expected<1||planned.length!==expected||fingerprint(planned)!==expectedFingerprint)throw Error('予定した検査と実行対象が一致しません。');
  }
  console.log(process.env.BROWSER_REASON||'対象の画面・保存連携を確認');
  const reportPath='focused-test-results/summary.json';
  const result=spawnSync('npx',shard?[...args,'--reporter=list,html,json']:args,{stdio:'inherit',env:shard?{...process.env,PLAYWRIGHT_HTML_OPEN:'never',PLAYWRIGHT_JSON_OUTPUT_FILE:reportPath}:process.env});
  if(result.error)throw result.error;
  if(result.status!==0)process.exit(result.status??1);
  if(shard){
   const report=JSON.parse(readFileSync(reportPath,'utf8'));
   requireCompletedShard(report,project,expected,expectedFingerprint);
  }
 }
}
