import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=source=>createHash('sha256').update(source).digest('hex');
const rawDisk=file=>readFileSync(new URL('../../'+file,import.meta.url));
const namingBytes=rawDisk('docs/qa/grain-family-names-scope.json');
assert.equal(sha(namingBytes),'642cdc93642a206a5e8519e66051901477a9ed23366ed45c67af024c600ec55d');
const naming=JSON.parse(namingBytes);
assert.equal(naming.baseCommit,'5314837cb219ca11a3c641fdd06a32ac7a6272df');
assert.deepEqual(Object.keys(naming.changedSource),['src/bird-names.js','src/engine.js','src/game.js']);
assert.deepEqual(Object.keys(naming.addedSource),[]);
const beforeNaming=new Map();
for(const [file,edge] of Object.entries(naming.changedSource)){
 const raw=rawDisk(file);
 assert.equal(sha(raw),edge.after,file);
 const lines=raw.toString('utf8').split('\n');
 for(const {at,before,after} of [...edge.edits].reverse()){
  assert.deepEqual(lines.slice(at,at+after.length),after,file);
  lines.splice(at,after.length,...before);
 }
 const restored=Buffer.from(lines.join('\n'));
 assert.equal(sha(restored),edge.before,file);
 beforeNaming.set(file,restored);
}
const disk=file=>beforeNaming.get(file)??rawDisk(file);
const polishBytes=disk('docs/qa/decor-shelf-polish-scope.json');
assert.equal(sha(polishBytes),'0c8cb10f96791975bc13d907cb1dc448c616548430510ac25eb849ffd2b56316');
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
export const readBeforeDecorShelf=live;
export function previousDecorShelfCss(source){
 const edge=polish.changedSource['src/game.css'];
 assert.equal(sha(source),edge.after,'decor shelf CSS current bytes');
 const prior=live('src/game.css').toString('utf8');
 assert.equal(sha(prior),edge.before);
 assert.ok(source.startsWith(prior),'decor shelf is an appended presentation block');
 const appended=source.slice(prior.length).replace(/\/\*[\s\S]*?\*\//g,'');
 const rules=[...appended.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m=>m[1].trim());
 assert.ok(rules.length>20);
 for(const selector of rules){assert.ok(selector.startsWith('body[data-world="buncho"]')&&selector.includes('.game-decoration'),selector);}
 return prior;
}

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
 if(next){
  assert.equal(next.before,hash,file);
  assert.equal(sha(disk(file)),next.after,file);
  hash=next.after;
 }
 const nameEdge=naming.changedSource[file];
 if(nameEdge){
  assert.equal(nameEdge.before,hash,file);
  assert.equal(sha(rawDisk(file)),nameEdge.after,file);
  hash=nameEdge.after;
 }
 return hash;
}

