import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=source=>createHash('sha256').update(source).digest('hex');
const disk=file=>readFileSync(new URL('../../'+file,import.meta.url));
const polishBytes=disk('docs/qa/decor-shelf-polish-scope.json');
assert.equal(sha(polishBytes),'3cebcdb9e74ac5c286908a51e8b2b38031df2eebb231ed96e7fd547bc5d1069e');
const polish=JSON.parse(polishBytes);
assert.equal(polish.baseCommit,'aacd964dd09112929bde70d5ec9674fb9cdb6bc7');
assert.deepEqual(Object.keys(polish.changedSource),['src/game.js','src/game.css']);
assert.deepEqual(Object.keys(polish.addedSource),[]);
const beforePolish=new Map();
for(const [file,edge] of Object.entries(polish.changedSource)){
 const raw=disk(file);
 assert.equal(sha(raw),edge.after,file);
 const lines=raw.toString('utf8').split('\n');
 for(const {at,before,after} of [...edge.edits].reverse()){
  assert.deepEqual(lines.slice(at,at+after.length),after,file);
  lines.splice(at,after.length,...before);
 }
 const restored=Buffer.from(lines.join('\n'));
 assert.equal(sha(restored),edge.before,file);
 beforePolish.set(file,restored);
}
const live=file=>beforePolish.get(file)??disk(file);
const bytes=live('docs/qa/guest-cue-fallback-scope.json');
assert.equal(sha(bytes),'8d4e78c74c15522c1804f8eefb9d42e69afbe1c5c54e7c310c15508d3cf50930');
const cue=JSON.parse(bytes);
assert.equal(cue.baseCommit,'84f4ebd7c6d955acb2f62ef1f0aa55dc06130f8b');
assert.deepEqual(Object.keys(cue.changedSource),['src/guest-ui.js']);
assert.deepEqual(Object.keys(cue.addedSource),[]);
const beforeCue=new Map();
for(const [file,edge] of Object.entries(cue.changedSource)){
 const raw=live(file);
 assert.equal(sha(raw),edge.after,file);
 const lines=raw.toString('utf8').split('\n');
 for(const {at,before,after} of [...edge.edits].reverse()){
  assert.deepEqual(lines.slice(at,at+after.length),after,file);
  lines.splice(at,after.length,...before);
 }
 const restored=Buffer.from(lines.join('\n'));
 assert.equal(sha(restored),edge.before,file);
 beforeCue.set(file,restored);
}
export const readBeforeGuestCueFallback=file=>beforeCue.get(file)??live(file);
export function afterGuestCueFallback(file,prior){
 const edge=cue.changedSource[file];
 let hash=prior;
 if(edge){
  assert.equal(edge.before,hash,file);
  assert.equal(sha(live(file)),edge.after,file);
  hash=edge.after;
 }
 const next=polish.changedSource[file];
 if(!next)return hash;
 assert.equal(next.before,hash,file);
 assert.equal(sha(disk(file)),next.after,file);
 return next.after;
}
