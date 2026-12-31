import {test} from 'node:test';
import assert from 'node:assert/strict';
import {requireSelectedBrowserFiles} from '../scripts/run-reviewed-browsers.mjs';
const files=['tests/browser/room-trail-furniture.spec.js','tests/browser/room-trail-studio.spec.js','tests/browser/room-trail-comparison.spec.js'];
function spec(file,project='chrome'){return {id:file,file,tests:[{projectName:project}]}}
function report(...specs){return {suites:[{suites:[{specs}]}]}}
const all=files.map(file=>spec(file.replace('tests/browser/','')));
test('every selected file registers a real test per engine',()=>{
 assert.doesNotThrow(()=>requireSelectedBrowserFiles(report(...all),files,'chrome'));
 assert.doesNotThrow(()=>requireSelectedBrowserFiles(report(...files.map(file=>spec(file,'webkit'))),files,'webkit'));
});
test('missing selected file fails even if the remaining test count matches',()=>{
 const equalCount=[all[0],all[0],all[2]];
 assert.throws(()=>requireSelectedBrowserFiles(report(...equalCount),files,'chrome'),/room-trail-studio/);
});
test('unexpected path, wrong browser and anonymous tests fail',()=>{
 assert.throws(()=>requireSelectedBrowserFiles(report(...all,spec('not-selected.spec.js')),files,'chrome'),/指定外/);
 assert.throws(()=>requireSelectedBrowserFiles(report(...all,spec('room-trail-studio.spec.js','webkit')),files,'chrome'),/識別情報/);
 assert.throws(()=>requireSelectedBrowserFiles(report({file:'room-trail-studio.spec.js',tests:[{projectName:'chrome'}]}),files,'chrome'),/識別情報/);
});

