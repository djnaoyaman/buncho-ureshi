import test from 'node:test';import assert from 'node:assert/strict';
import {reviewedBrowserArgs,planReviewedBrowserMatrix,requireCompletedShard,weightedFurnitureAvailable,browserListRecords,laneSelectors,requireExactLane} from '../scripts/run-reviewed-browsers.mjs';
import {selectBrowserChecks,browserComparisonBase} from '../scripts/browser-scope.mjs';
const base='abc',path='tests/browser/game.spec.js',review={base,tests:[path],reason:'保存と画面の連携が変わるため対象ケースだけ確認'};
test('docs and CI-only changes do not start unrelated browsers',()=>assert.deepEqual(selectBrowserChecks({changed:['docs/plan.md','.github/workflows/pages.yml'],base,review}).tests,[]));
test('runtime changes require a current explicit review, not an old selection',()=>{for(const changed of [['src/game.js'],['src/game.js','.github/browser-checks.json']])assert.throws(()=>selectBrowserChecks({changed,base:'other',review}));});
test('reviewed runtime change selects exact tests or an explained non-browser decision',()=>{const changed=['src/engine.js','.github/browser-checks.json'];assert.deepEqual(selectBrowserChecks({changed,base,review}).tests,[path]);assert.deepEqual(selectBrowserChecks({changed,base,review:{...review,tests:[],reason:'時刻計算のみで画面は不変。単体検査で境界を確認'}}).tests,[]);});
test('missing cases and command injection cannot be silently ignored or executed',()=>{for(const tests of [['tests/browser/missing.spec.js'],['tests/browser/x.spec.js;echo bad'],[path,path]])assert.throws(()=>selectBrowserChecks({changed:['src/game.js','.github/browser-checks.json'],base,review:{...review,tests},exists:p=>p===path}));});
test('manual full request can retain focused checks for the same source',()=>assert.deepEqual(selectBrowserChecks({changed:[],base,review,full:true}).tests,[path]));

test('PR synchronization compares the complete change against its base, while pushes retain their previous head',()=>{
 assert.equal(browserComparisonBase({before:'old-pr-head',pull_request:{base:{sha:base}}}),base);
 assert.equal(browserComparisonBase({before:'previous-main'}),'previous-main');
 assert.equal(browserComparisonBase({}),undefined);
 const selected=selectBrowserChecks({changed:['src/game.js','.github/browser-checks.json'],base:browserComparisonBase({before:'old-pr-head',pull_request:{base:{sha:base}}}),review});assert.deepEqual(selected.tests,[path]);
});
test('room bundle changes require an exact browser review',()=>{
 const changed=['scripts/game-entry-bundle.mjs','.github/browser-checks.json'];
 assert.throws(()=>selectBrowserChecks({changed,base:'other',review}));
 assert.deepEqual(selectBrowserChecks({changed,base,review}).tests,[path]);
});

test('a renewed review on a protection-history-only retry still runs every requested browser case',()=>{
 const changed=['tests/fixtures/mobile-care-scope.js','docs/qa/room-garden-spacing-scope.json','.github/browser-checks.json'];
 assert.deepEqual(selectBrowserChecks({changed,base,review}).tests,[path]);
 assert.throws(()=>selectBrowserChecks({changed,base:'new-head',review}));
 assert.throws(()=>selectBrowserChecks({changed:changed.slice(0,2),base,review}));
 // An explicit review also works for a docs-only retry; an unchanged review is not replayed.
 assert.deepEqual(selectBrowserChecks({changed:['docs/qa/release.md','.github/browser-checks.json'],base,review}).tests,[path]);
 assert.throws(()=>selectBrowserChecks({changed:['.github/browser-checks.json'],base:'new-head',review}));
 assert.deepEqual(selectBrowserChecks({changed:['.github/browser-checks.json'],base,review:{...review,tests:[],reason:'文書変更のみでブラウザ不要'}}).tests,[]);
});
test('browser selection and runner changes also require a fresh review',()=>{
 for(const file of ['scripts/browser-scope.mjs','scripts/run-reviewed-browsers.mjs','scripts/browser-lane-plan.mjs']){
  assert.throws(()=>selectBrowserChecks({changed:[file],base,review}));
  assert.deepEqual(selectBrowserChecks({changed:[file,'.github/browser-checks.json'],base,review}).tests,[path]);
 }
});

test('weighted runner splits only reviewed bytes and retains legacy fallback when any wrapper changes',()=>{
 const spec='tests/browser/room-trail-furniture.spec.js',files=[spec];
 assert.equal(weightedFurnitureAvailable(files),true);
 assert.equal(weightedFurnitureAvailable([]),false);
 assert.equal(weightedFurnitureAvailable(files,()=>Buffer.from('changed')),false);
 assert.equal(weightedFurnitureAvailable(files,()=>{throw Error('missing');}),false);
});

test('weighted selectors keep general files intact and audited furniture exact, independent of regex metacharacters',()=>{
 const f='room-trail-furniture.spec.js',common='game.spec.js',files=[f,common].map(x=>'tests/browser/'+x);
 const spec=(file,id,title)=>({file,id,title,line:7,column:2,tests:[{projectName:'chrome'}]});
 const report={suites:[{title:f,file:f,specs:[spec(f,'one','x [a.*]'),spec(f,'two','x [b.*]')]},{title:common,file:common,suites:[{title:'nested',specs:[spec(common,'three','same'),spec(common,'four','same › child')]}]}]};
 const rows=browserListRecords(report,files,'chrome');
 assert.equal(rows.length,4);
 assert.equal(rows[0].selector,'[chrome] › '+f+':7:2 › x [a.*]');
 assert.equal(rows[2].selector,'[chrome] › '+common);
 assert.equal(rows[3].selector,rows[2].selector);
 assert.equal(laneSelectors(rows).trim().split('\n').length,3);
 assert.throws(()=>browserListRecords({...report,suites:report.suites.slice(0,1)},files,'chrome'));
 assert.throws(()=>laneSelectors([...rows,rows[0]]));
 assert.throws(()=>laneSelectors([{...rows[0],selector:'x\ninvalid'}]));
});

test('weighted preflight fails closed on omission, substitute, duplicate and wrong engine',()=>{
 const expected=['one:chrome','two:chrome'];
 assert.doesNotThrow(()=>requireExactLane([...expected].reverse(),expected));
 for(const actual of [[],['one:chrome'],['one:chrome','two:webkit'],['one:chrome','one:chrome'],['one:chrome','three:chrome']])assert.throws(()=>requireExactLane(actual,expected));
});

test('two independent browser lanes cover the exact same selected files without retries or omissions',()=>{
 const files=[path,'tests/browser/garden-social.spec.js'],has=p=>files.includes(p);
 const common=['playwright','test',...files],opts=['--retries=0','--output=focused-test-results'];
 assert.deepEqual(reviewedBrowserArgs(files,'',has),[...common,'--project=chrome','--project=webkit',...opts]);
 for(const project of ['chrome','webkit'])assert.deepEqual(reviewedBrowserArgs(files,project,has),[...common,'--project='+project,...opts]);
 for(const project of ['chromium','firefox','chrome --grep smoke'])assert.throws(()=>reviewedBrowserArgs(files,project,has));
 assert.throws(()=>reviewedBrowserArgs([path,path],'chrome',has));
});

test('a reviewed shard cannot inject flags, omit its engine or leave the allowed range',()=>{
 const files=[path],has=p=>files.includes(p);
 assert.deepEqual(reviewedBrowserArgs(files,'chrome',has,'1/1'),reviewedBrowserArgs(files,'chrome',has));
 assert.deepEqual(reviewedBrowserArgs(files,'webkit',has,'3/4').slice(-2),['--fully-parallel','--shard=3/4']);
 for(const shard of ['0/1','5/4','1/5','2/1','1/2 --grep x','01/02'])assert.throws(()=>reviewedBrowserArgs(files,'chrome',has,shard));
 assert.throws(()=>reviewedBrowserArgs(files,'',has,'1/2'));
});
test('browser matrix plans exact ID unions for both engines, rejects duplicate and missing cases',()=>{
 const files=[path],make=project=>Array.from({length:411},(_,i)=>project+'-'+i);
 const list=(f,project,shard)=>{assert.deepEqual(f,files);const ids=make(project);if(!shard)return ids;const [n,d]=shard.split('/').map(Number);return ids.filter((_,i)=>i%d===n-1);};
 const out=planReviewedBrowserMatrix(files,list);
 assert.equal(out.include.length,8);
 for(const project of ['chrome','webkit']){
  const lanes=out.include.filter(p=>p.project===project);
  assert.deepEqual(lanes.map(p=>p.shard),['1/4','2/4','3/4','4/4']);
  assert.equal(lanes.reduce((n,p)=>n+p.cases,0),411);
  assert.ok(lanes.every(p=>/^[0-9a-f]{64}$/.test(p.fingerprint)));
 }
 for(const abnormal of ['duplicate','missing','empty','substitute']){
  assert.throws(()=>planReviewedBrowserMatrix(files,(f,p,shard)=>{
   const ids=list(f,p,shard);
   if(shard!=='2/4')return ids;
   if(abnormal==='duplicate')return [...ids,ids[0]];
   if(abnormal==='missing')return ids.slice(1);
   if(abnormal==='empty')return [];
   return ['unrelated',...ids.slice(1)];
  }));
 }
 assert.deepEqual(planReviewedBrowserMatrix([],()=>{throw Error('no list for empty review')}),{include:[]});
 assert.equal(planReviewedBrowserMatrix(files,(_,project)=>[project+'-only']).include.length,2);
});
test('actual shard must pass all planned IDs; skips, unexpected, flaky, replacement or wrong engine fail closed',()=>{
 const make=project=>['case1','case2'].map(id=>id+':'+project);
 const p=planReviewedBrowserMatrix([path],(_,project)=>make(project)).include[0];
 const report={stats:{expected:2,unexpected:0,flaky:0,skipped:0},suites:[{suites:[{specs:['case1','case2'].map(id=>({id,tests:[{projectName:'chrome',expectedStatus:'passed',status:'expected',results:[{status:'passed',retry:0}]}]}))}]}]};
 assert.doesNotThrow(()=>requireCompletedShard(report,p.project,p.cases,p.fingerprint));
 for(const key of ['expected','unexpected','flaky','skipped']){
  const altered=structuredClone(report);altered.stats[key]=key==='expected'?1:1;
  assert.throws(()=>requireCompletedShard(altered,p.project,p.cases,p.fingerprint));
 }
 for(const type of ['missing','different','wrong-engine','expected-failure','retry','actual-failure']){
  const altered=structuredClone(report),specs=altered.suites[0].suites[0].specs;
  if(type==='missing')specs.pop();else if(type==='different')specs[0].id='case3';else if(type==='wrong-engine')specs[0].tests[0].projectName='webkit';else if(type==='expected-failure')specs[0].tests[0].expectedStatus='failed';else if(type==='retry')specs[0].tests[0].results[0].retry=1;else specs[0].tests[0].results[0].status='failed';
  assert.throws(()=>requireCompletedShard(altered,p.project,p.cases,p.fingerprint));
 }
});
