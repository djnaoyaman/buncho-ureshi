import test from 'node:test';import assert from 'node:assert/strict';
import {reviewedBrowserArgs} from '../scripts/run-reviewed-browsers.mjs';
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
 for(const file of ['scripts/browser-scope.mjs','scripts/run-reviewed-browsers.mjs']){
  assert.throws(()=>selectBrowserChecks({changed:[file],base,review}));
  assert.deepEqual(selectBrowserChecks({changed:[file,'.github/browser-checks.json'],base,review}).tests,[path]);
 }
});

test('two independent browser lanes cover the exact same selected files without retries or omissions',()=>{
 const files=[path,'tests/browser/garden-social.spec.js'],has=p=>files.includes(p);
 const common=['playwright','test',...files],opts=['--retries=0','--output=focused-test-results'];
 assert.deepEqual(reviewedBrowserArgs(files,'',has),[...common,'--project=chrome','--project=webkit',...opts]);
 for(const project of ['chrome','webkit'])assert.deepEqual(reviewedBrowserArgs(files,project,has),[...common,'--project='+project,...opts]);
 for(const project of ['chromium','firefox','chrome --grep smoke'])assert.throws(()=>reviewedBrowserArgs(files,project,has));
 assert.throws(()=>reviewedBrowserArgs([path,path],'chrome',has));
});
