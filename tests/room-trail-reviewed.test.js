import test,{after} from 'node:test';
import {readBeforeGuestRecall} from './fixtures/guest-garden-recall-protection.js';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {prepareRoomTrailWorkspace,runRoomTrailScript,repository} from './fixtures/room-trail-runner.mjs';

const sha=raw=>createHash('sha256').update(raw).digest('hex');
const scope=JSON.parse(readFileSync(new URL('../docs/qa/room-life-scope.json',import.meta.url),'utf8'));
const raw=readBeforeGuestRecall('src/game.js');
const edge=scope.changedSource['src/game.js'];
assert.equal(sha(raw),edge.after);
const lines=raw.toString('utf8').split('\n');
for(const {at,before,after} of [...edge.edits].reverse()){
 assert.deepEqual(lines.slice(at,at+after.length),after);
 lines.splice(at,after.length,...before);
}
const before=Buffer.from(lines.join('\n'));
assert.equal(sha(before),edge.before);
const pinned=mkdtempSync(path.join(tmpdir(),'buncho-boat-base-'));
const base=path.join(pinned,'game.js');
writeFileSync(base,before);
process.env.BOAT_BASE_GAME=base;
after(()=>rmSync(pinned,{recursive:true,force:true}));

// Official Node runner discovers .test.js files. Explicitly register all reviewed
// ESM test modules here; no duplicate CLI invocation and no live user save.
await import('./boat-integrated-source.test.mjs');
await import('./encore-controller-fixture.test.mjs');
await import('./garden-comparison-card-links.test.mjs');
await import('./guest-signal-encore.test.mjs');
await import('./home-boat-choice.test.mjs');
await import('./home-signal-encore.test.mjs');
await import('./home-window-choice.test.mjs');
await import('./signal-encore-browser-fixture.test.mjs');
await import('./trail-card-integration.test.mjs');

for(const [script,source] of [
 ['boat-native-parity.mjs','src/game.js'],
 ['boat-engine-check.mjs','src/engine.js'],
 ['boat-pose-geometry-check.mjs','src/bird-poses.js'],
 ['window-engine-check.mjs','src/engine.js']
]){
 test('reviewed '+script,()=>execFileSync(process.execPath,['tests/'+script,source],{cwd:repository,stdio:'inherit',timeout:60000}));
}
for(const script of ['clock-check.mjs','gaze-clock.mjs','independent-poll.mjs','exit-candidate.mjs','ladder-guard.mjs','fixture-check.mjs','history-return.test.mjs','lifecycle.test.mjs','stale-route-consent.test.mjs']){
 test('reviewed '+script,async()=>{
  const cwd=await prepareRoomTrailWorkspace();
  try{await runRoomTrailScript(cwd,script,[],{BUNCHO_ASSEMBLED:cwd})}
  finally{rmSync(cwd,{recursive:true,force:true})}
 });
}
