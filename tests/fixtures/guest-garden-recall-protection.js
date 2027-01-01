import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=source=>createHash('sha256').update(source).digest('hex');
const live=file=>readFileSync(new URL('../../'+file,import.meta.url));
const bytes=live('docs/qa/guest-garden-recall-scope.json');
assert.equal(sha(bytes),'f498a8a2679fcccb873148e5305c01eea49c49e204d37f03bfce5c523ba3ad79');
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
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(live(file)),edge.after,file);
 return edge.after;
}
