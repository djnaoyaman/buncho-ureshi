import assert from 'node:assert/strict';
import {readBeforeGuestCueFallback,afterGuestCueFallback} from './guest-cue-fallback-protection.js';
import {createHash} from 'node:crypto';
const sha=source=>createHash('sha256').update(source).digest('hex');
const live=readBeforeGuestCueFallback;
const bytes=live('docs/qa/guest-garden-recall-scope.json');
assert.equal(sha(bytes),'526574d2fae71ef0ea4cf75123ef2d6738500991a8f7d18d639b8460191c8299');
const recall=JSON.parse(bytes);
assert.equal(recall.baseCommit,'30dd89d1c34256dceac70ad25ff54306aa42a713');
assert.deepEqual(Object.keys(recall.changedSource),["src/game.js", "src/guest-ui.js", "src/guest-journey.js", "scripts/build.mjs"]);
assert.deepEqual(Object.keys(recall.addedSource),["src/guest-garden-recall.js", "src/guest-garden-recall-ui.js"]);
const beforeRecall=new Map();
for(const [file,edge] of Object.entries(recall.changedSource)){
 const raw=live(file);
 assert.equal(sha(raw),edge.after,file);
 const lines=raw.toString('utf8').split('\n');
 for(const {at,before,after} of [...edge.edits].reverse()){
  assert.deepEqual(lines.slice(at,at+after.length),after,file);
  lines.splice(at,after.length,...before);
 }
 const restored=Buffer.from(lines.join('\n'));
 assert.equal(sha(restored),edge.before,file);
 beforeRecall.set(file,restored);
}
for(const [file,hash] of Object.entries(recall.addedSource))assert.equal(sha(live(file)),hash,file);
export const readBeforeGuestRecall=file=>beforeRecall.get(file)??live(file);
export function afterGuestRecall(file,prior){
 const edge=recall.changedSource[file];
 if(!edge)return afterGuestCueFallback(file,prior);
 assert.equal(edge.before,prior,file);
 assert.equal(sha(live(file)),edge.after,file);
 return afterGuestCueFallback(file,edge.after);
}
