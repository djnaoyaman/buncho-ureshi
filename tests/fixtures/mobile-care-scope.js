import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=source=>createHash('sha256').update(source).digest('hex');
import {readBeforeGuestRecall,afterGuestRecall} from './guest-garden-recall-protection.js';
import {previousDecorShelfCss} from './guest-cue-fallback-protection.js';
const readTrail=readBeforeGuestRecall;
const rawTrail=readTrail('docs/qa/room-life-scope.json');
assert.equal(sha(rawTrail),'0747fa2593e7f201a3e0759da958707e02a4c2b6a86285de546983ef5696b6f7');
const trail=JSON.parse(rawTrail);
assert.equal(trail.baseCommit,'69e09b15d22ca9f0eebea5bd0b006265d722721f');
const beforeTrail=new Map();
for(const [file,edge] of Object.entries(trail.changedSource)){
 const raw=readTrail(file);
 assert.equal(sha(raw),edge.after,file);
 const lines=raw.toString('utf8').split('\n');
 for(const {at,before,after} of [...edge.edits].reverse()){
  assert.deepEqual(lines.slice(at,at+after.length),after,file);
  lines.splice(at,after.length,...before);
 }
 const restored=Buffer.from(lines.join('\n'));
 assert.equal(sha(restored),edge.before,file);
 beforeTrail.set(file,restored);
}
for(const [file,hash] of Object.entries(trail.addedSource))assert.equal(sha(readTrail(file)),hash,file);
const readGuestHomesRelease=file=>beforeTrail.get(file)??readTrail(file);
const guestHomes=JSON.parse(readGuestHomesRelease('docs/qa/guest-homes-scope.json'));
assert.equal(guestHomes.baseCommit,'2d5f60c2b14c07674bdd536b1d3c98a3636f12c1');
assert.deepEqual(Object.keys(guestHomes.changedSource),['scripts/build.mjs', 'src/encounter-ui.js', 'src/engine.js', 'src/game.js']);
assert.deepEqual(Object.keys(guestHomes.sourceEdits),Object.keys(guestHomes.changedSource));
const beforeGuestHomes=new Map();
for(const [file,edge] of Object.entries(guestHomes.changedSource)){
 let source=readGuestHomesRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=guestHomes.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeGuestHomes.set(file,Buffer.from(source));
}
function afterRoomLife(file,prior){
 const hash=throughGuestHomes(file,prior),edge=trail.changedSource[file];
 if(!edge)return hash;
 assert.equal(hash,edge.before,file);
 return edge.after;
}
function afterGuestHomes(file,prior){return afterGuestRecall(file,afterRoomLife(file,prior));}
function throughGuestHomes(file,prior){
 const edge=guestHomes.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readGuestHomesRelease(file)),edge.after,file);
 return edge.after;
}
const readRoomV9Release=file=>beforeGuestHomes.get(file)??readGuestHomesRelease(file);
const roomV9=JSON.parse(readRoomV9Release('docs/qa/room-v9-scope.json'));
assert.equal(roomV9.baseCommit,'74ebd9588f0eacb8cd55553210c325d919fa05a6');
assert.deepEqual(Object.keys(roomV9.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(roomV9.sourceEdits),Object.keys(roomV9.changedSource));
const beforeRoomV9=new Map();
for(const [file,edge] of Object.entries(roomV9.changedSource)){
 let source=readRoomV9Release(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=roomV9.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeRoomV9.set(file,Buffer.from(source));
}
function afterRoomV9(file,prior){
 const edge=roomV9.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readRoomV9Release(file)),edge.after,file);
 return edge.after;
}
const readTapIdentityRelease=file=>beforeRoomV9.get(file)??readRoomV9Release(file);
const tapIdentity=JSON.parse(readTapIdentityRelease('docs/qa/tap-identity-scope.json'));
assert.equal(tapIdentity.baseCommit,'7fc3b61f7c96ffa849d1a0ff0046c188e4a7693c');
assert.deepEqual(Object.keys(tapIdentity.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(tapIdentity.sourceEdits),Object.keys(tapIdentity.changedSource));
const beforeTapIdentity=new Map();
for(const [file,edge] of Object.entries(tapIdentity.changedSource)){
 let source=readTapIdentityRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=tapIdentity.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeTapIdentity.set(file,Buffer.from(source));
}
function afterTapIdentity(file,prior){
 const edge=tapIdentity.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readTapIdentityRelease(file)),edge.after,file);
 return edge.after;
}
const readObservationInputRelease=file=>beforeTapIdentity.get(file)??readTapIdentityRelease(file);
const observationInput=JSON.parse(readObservationInputRelease('docs/qa/observation-input-scope.json'));
assert.equal(observationInput.baseCommit,'fadb074ec3977fd6a36ff002f348f2452bd28c4b');
assert.deepEqual(Object.keys(observationInput.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(observationInput.sourceEdits),Object.keys(observationInput.changedSource));
const beforeObservationInput=new Map();
for(const [file,edge] of Object.entries(observationInput.changedSource)){
 let source=readObservationInputRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=observationInput.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeObservationInput.set(file,Buffer.from(source));
}
function afterObservationInput(file,prior){
 const edge=observationInput.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readObservationInputRelease(file)),edge.after,file);
 return edge.after;
}
const readPartObservationRelease=file=>beforeObservationInput.get(file)??readObservationInputRelease(file);
const partObservation=JSON.parse(readPartObservationRelease('docs/qa/toy-part-observation-scope.json'));
assert.equal(partObservation.baseCommit,'26ef677358d5416d9802f40ac6045d3dfb0189bc');
assert.deepEqual(Object.keys(partObservation.changedSource),['src/game.js','scripts/build.mjs']);
assert.deepEqual(Object.keys(partObservation.sourceEdits),Object.keys(partObservation.changedSource));
const beforePartObservation=new Map();
for(const [file,edge] of Object.entries(partObservation.changedSource)){
 let source=readPartObservationRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=partObservation.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforePartObservation.set(file,Buffer.from(source));
}
function afterPartObservation(file,prior){
 const edge=partObservation.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readPartObservationRelease(file)),edge.after,file);
 return edge.after;
}
const readFurnitureToyGardenRelease=file=>beforePartObservation.get(file)??readPartObservationRelease(file);
const furnitureToyGarden=JSON.parse(readFurnitureToyGardenRelease('docs/qa/furniture-toy-garden-scope.json'));
assert.equal(furnitureToyGarden.baseCommit,'44c0b3147eb2687a3d7cf7887146ff3026c2e61d');
assert.deepEqual(Object.keys(furnitureToyGarden.changedSource),["src/game.js"]);
assert.deepEqual(Object.keys(furnitureToyGarden.sourceEdits),Object.keys(furnitureToyGarden.changedSource));
const beforeFurnitureToyGarden=new Map();
for(const [file,edge] of Object.entries(furnitureToyGarden.changedSource)){
 let source=readFurnitureToyGardenRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=furnitureToyGarden.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFurnitureToyGarden.set(file,Buffer.from(source));
}
function afterFurnitureToyGarden(file,prior){
 const edge=furnitureToyGarden.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readFurnitureToyGardenRelease(file)),edge.after,file);
 return edge.after;
}
const readFurnitureTapRelease=file=>beforeFurnitureToyGarden.get(file)??readFurnitureToyGardenRelease(file);
const furnitureTap=JSON.parse(readFurnitureTapRelease('docs/qa/furniture-tap-scope.json'));
assert.equal(furnitureTap.baseCommit,'da84bc8a67398c340a7711e56d21137a4d551948');
assert.deepEqual(Object.keys(furnitureTap.changedSource),["src/game.js"]);
assert.deepEqual(Object.keys(furnitureTap.sourceEdits),Object.keys(furnitureTap.changedSource));
const beforeFurnitureTap=new Map();
for(const [file,edge] of Object.entries(furnitureTap.changedSource)){
 let source=readFurnitureTapRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=furnitureTap.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFurnitureTap.set(file,Buffer.from(source));
}
function afterFurnitureTap(file,prior){
 const edge=furnitureTap.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readFurnitureTapRelease(file)),edge.after,file);
 return edge.after;
}
const readReunionFurnitureRelease=file=>beforeFurnitureTap.get(file)??readFurnitureTapRelease(file);
const reunionFurniture=JSON.parse(readReunionFurnitureRelease('docs/qa/reunion-furniture-scope.json'));
assert.equal(reunionFurniture.baseCommit,'e99a8f9d95c544651c554a64da15b24153030f49');
assert.deepEqual(Object.keys(reunionFurniture.changedSource),["src/game.js","src/home-care-response.js"]);
assert.deepEqual(Object.keys(reunionFurniture.sourceEdits),Object.keys(reunionFurniture.changedSource));
const beforeReunionFurniture=new Map();
for(const [file,edge] of Object.entries(reunionFurniture.changedSource)){
 let source=readReunionFurnitureRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=reunionFurniture.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeReunionFurniture.set(file,Buffer.from(source));
}
function afterReunionFurniture(file,prior){
 const edge=reunionFurniture.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readReunionFurnitureRelease(file)),edge.after,file);
 return edge.after;
}
const readSiblingWaterReunionRelease=file=>beforeReunionFurniture.get(file)??readReunionFurnitureRelease(file);
const siblingWaterReunion=JSON.parse(readSiblingWaterReunionRelease('docs/qa/sibling-water-reunion-scope.json'));
assert.equal(siblingWaterReunion.baseCommit,'e9fa00d4d33b088b2e920582c2c6be2d408d7aa8');
assert.deepEqual(Object.keys(siblingWaterReunion.changedSource),["src/game.js"]);
assert.deepEqual(Object.keys(siblingWaterReunion.sourceEdits),Object.keys(siblingWaterReunion.changedSource));
const beforeSiblingWaterReunion=new Map();
for(const [file,edge] of Object.entries(siblingWaterReunion.changedSource)){
 let source=readSiblingWaterReunionRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=siblingWaterReunion.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeSiblingWaterReunion.set(file,Buffer.from(source));
}
function afterSiblingWaterReunion(file,prior){
 const edge=siblingWaterReunion.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readSiblingWaterReunionRelease(file)),edge.after,file);
 return edge.after;
}
const readSiblingReunionRelease=file=>beforeSiblingWaterReunion.get(file)??readSiblingWaterReunionRelease(file);
const siblingReunion=JSON.parse(readSiblingReunionRelease('docs/qa/sibling-reunion-scope.json'));
assert.equal(siblingReunion.baseCommit,'1490e08519ee01f8ed397e2639ee36cfdb444a46');
assert.deepEqual(Object.keys(siblingReunion.changedSource),["src/game.js"]);
assert.deepEqual(Object.keys(siblingReunion.sourceEdits),Object.keys(siblingReunion.changedSource));
const beforeSiblingReunion=new Map();
for(const [file,edge] of Object.entries(siblingReunion.changedSource)){
 let source=readSiblingReunionRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=siblingReunion.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeSiblingReunion.set(file,Buffer.from(source));
}
function afterSiblingReunion(file,prior){
 const edge=siblingReunion.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readSiblingReunionRelease(file)),edge.after,file);
 return edge.after;
}
const readGrowthSiblingRelease=file=>beforeSiblingReunion.get(file)??readSiblingReunionRelease(file);
const growthSibling=JSON.parse(readGrowthSiblingRelease('docs/qa/growth-sibling-scope.json'));
assert.equal(growthSibling.baseCommit,'5c43d6b06c3cf69943ef2ebc49ed1c051f86e10e');
assert.deepEqual(Object.keys(growthSibling.changedSource),["src/game.js"]);
assert.deepEqual(Object.keys(growthSibling.sourceEdits),Object.keys(growthSibling.changedSource));
const beforeGrowthSibling=new Map();
for(const [file,edge] of Object.entries(growthSibling.changedSource)){
 let source=readGrowthSiblingRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=growthSibling.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeGrowthSibling.set(file,Buffer.from(source));
}
function afterGrowthSibling(file,prior){
 const edge=growthSibling.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readGrowthSiblingRelease(file)),edge.after,file);
 return edge.after;
}
const readDiaryGladeOutingRelease=file=>beforeGrowthSibling.get(file)??readGrowthSiblingRelease(file);
const diaryGladeOuting=JSON.parse(readDiaryGladeOutingRelease('docs/qa/diary-glade-outing-scope.json'));
assert.equal(diaryGladeOuting.baseCommit,'52af6b3cab4339d86ea764b2c5e8981dd4b793e6');
assert.deepEqual(Object.keys(diaryGladeOuting.changedSource),["src/game.js"]);
assert.deepEqual(Object.keys(diaryGladeOuting.sourceEdits),Object.keys(diaryGladeOuting.changedSource));
const beforeDiaryGladeOuting=new Map();
for(const [file,edge] of Object.entries(diaryGladeOuting.changedSource)){
 let source=readDiaryGladeOutingRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=diaryGladeOuting.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeDiaryGladeOuting.set(file,Buffer.from(source));
}
function afterDiaryGladeOuting(file,prior){
 const edge=diaryGladeOuting.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readDiaryGladeOutingRelease(file)),edge.after,file);
 return edge.after;
}
const readPairGladeHomeRelease=file=>beforeDiaryGladeOuting.get(file)??readDiaryGladeOutingRelease(file);
const pairGladeHome=JSON.parse(readPairGladeHomeRelease('docs/qa/pair-glade-home-scope.json'));
assert.equal(pairGladeHome.baseCommit,'d3cacc92b5c6995cf2a20a6339f067ae568769db');
assert.deepEqual(Object.keys(pairGladeHome.changedSource),["src/encounter-controller.js","src/game.js"]);
assert.deepEqual(Object.keys(pairGladeHome.sourceEdits),Object.keys(pairGladeHome.changedSource));
const beforePairGladeHome=new Map();
for(const [file,edge] of Object.entries(pairGladeHome.changedSource)){
 let source=readPairGladeHomeRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=pairGladeHome.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforePairGladeHome.set(file,Buffer.from(source));
}
function afterPairGladeHome(file,prior){
 const edge=pairGladeHome.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readPairGladeHomeRelease(file)),edge.after,file);
 return edge.after;
}
const readPairGladeRelease=file=>beforePairGladeHome.get(file)??readPairGladeHomeRelease(file);
const pairGlade=JSON.parse(readPairGladeRelease('docs/qa/pair-glade-observation-scope.json'));
assert.equal(pairGlade.baseCommit,'7498992d2b812067986b42844be9f50638de12a8');
assert.deepEqual(Object.keys(pairGlade.changedSource),["src/encounter-controller.js","src/encounter-ui.js","src/garden-companion-memory.js"]);
assert.deepEqual(Object.keys(pairGlade.sourceEdits),Object.keys(pairGlade.changedSource));
const beforePairGlade=new Map();
for(const [file,edge] of Object.entries(pairGlade.changedSource)){
 let source=readPairGladeRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=pairGlade.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforePairGlade.set(file,Buffer.from(source));
}
function afterPairGlade(file,prior){
 const edge=pairGlade.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readPairGladeRelease(file)),edge.after,file);
 return edge.after;
}
const readFamilyRelayGardenRelease=file=>beforePairGlade.get(file)??readPairGladeRelease(file);
const familyRelayGarden=JSON.parse(readFamilyRelayGardenRelease('docs/qa/family-relay-garden-scope.json'));
assert.equal(familyRelayGarden.baseCommit,'5bac45e52124d7d54a1886faaa96c92fa8d7f2d4');
assert.deepEqual(Object.keys(familyRelayGarden.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(familyRelayGarden.sourceEdits),Object.keys(familyRelayGarden.changedSource));
const beforeFamilyRelayGarden=new Map();
for(const [file,edge] of Object.entries(familyRelayGarden.changedSource)){
 let source=readFamilyRelayGardenRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=familyRelayGarden.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFamilyRelayGarden.set(file,Buffer.from(source));
}
function afterFamilyRelayGarden(file,prior){
 const edge=familyRelayGarden.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readFamilyRelayGardenRelease(file)),edge.after,file);
 return edge.after;
}
const readFurnitureGardenRelease=file=>beforeFamilyRelayGarden.get(file)??readFamilyRelayGardenRelease(file);
const furnitureGarden=JSON.parse(readFurnitureGardenRelease('docs/qa/home-furniture-garden-scope.json'));
assert.equal(furnitureGarden.baseCommit,'4960e1b923dd09ed6edf6be7685d207172e57186');
assert.deepEqual(Object.keys(furnitureGarden.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(furnitureGarden.sourceEdits),Object.keys(furnitureGarden.changedSource));
const beforeFurnitureGarden=new Map();
for(const [file,edge] of Object.entries(furnitureGarden.changedSource)){
 let source=readFurnitureGardenRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=furnitureGarden.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFurnitureGarden.set(file,Buffer.from(source));
}
function afterFurnitureGarden(file,prior){
 const edge=furnitureGarden.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readFurnitureGardenRelease(file)),edge.after,file);
 return edge.after;
}
const readFurniturePairRelease=file=>beforeFurnitureGarden.get(file)??readFurnitureGardenRelease(file);
const furniturePair=JSON.parse(readFurniturePairRelease('docs/qa/home-furniture-pair-scope.json'));
assert.equal(furniturePair.baseCommit,'76016b5023e1f31359d5945bc2da45861bafe2fc');
assert.deepEqual(Object.keys(furniturePair.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(furniturePair.sourceEdits),Object.keys(furniturePair.changedSource));
const beforeFurniturePair=new Map();
for(const [file,edge] of Object.entries(furniturePair.changedSource)){
 let source=readFurniturePairRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=furniturePair.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFurniturePair.set(file,Buffer.from(source));
}
function afterFurniturePair(file,prior){
 const edge=furniturePair.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readFurniturePairRelease(file)),edge.after,file);
 return edge.after;
}
const readFurnitureContinuationRelease=file=>beforeFurniturePair.get(file)??readFurniturePairRelease(file);
const furnitureContinuation=JSON.parse(readFurnitureContinuationRelease('docs/qa/home-furniture-continuation-scope.json'));
assert.equal(furnitureContinuation.baseCommit,'7881df4c933a6f2d091fb6f13c6f31a2261cca1d');
assert.deepEqual(Object.keys(furnitureContinuation.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(furnitureContinuation.sourceEdits),Object.keys(furnitureContinuation.changedSource));
const beforeFurnitureContinuation=new Map();
for(const [file,edge] of Object.entries(furnitureContinuation.changedSource)){
 let source=readFurnitureContinuationRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=furnitureContinuation.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFurnitureContinuation.set(file,Buffer.from(source));
}
function afterFurnitureContinuation(file,prior){
 const edge=furnitureContinuation.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readFurnitureContinuationRelease(file)),edge.after,file);
 return edge.after;
}
const readFurnitureChoiceRelease=file=>beforeFurnitureContinuation.get(file)??readFurnitureContinuationRelease(file);
const furnitureChoice=JSON.parse(readFurnitureChoiceRelease('docs/qa/home-furniture-choice-scope.json'));
assert.equal(furnitureChoice.baseCommit,'6a594ff68a49e1d907feb4c09576e0676839c39d');
assert.deepEqual(Object.keys(furnitureChoice.changedSource),['src/home-care-response.js','src/game.js']);
assert.deepEqual(Object.keys(furnitureChoice.sourceEdits),Object.keys(furnitureChoice.changedSource));
const beforeFurnitureChoice=new Map();
for(const [file,edge] of Object.entries(furnitureChoice.changedSource)){
 let source=readFurnitureChoiceRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=furnitureChoice.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFurnitureChoice.set(file,Buffer.from(source));
}
function afterFurnitureChoice(file,prior){
 const edge=furnitureChoice.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readFurnitureChoiceRelease(file)),edge.after,file);
 return edge.after;
}
const readGardenSignalRelease=file=>beforeFurnitureChoice.get(file)??readFurnitureChoiceRelease(file);
const gardenSignal=JSON.parse(readGardenSignalRelease('docs/qa/garden-friend-signal-scope.json'));
assert.equal(gardenSignal.baseCommit,'d3e90d77b9ef632cefd7060fe9971e0c97e2896c');
assert.deepEqual(Object.keys(gardenSignal.changedSource),['src/encounter-ui.js','src/garden-friend-cards.js','src/encounter-controller.js']);
assert.deepEqual(Object.keys(gardenSignal.sourceEdits),Object.keys(gardenSignal.changedSource));
const beforeGardenSignal=new Map();
for(const [file,edge] of Object.entries(gardenSignal.changedSource)){
 let source=readGardenSignalRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=gardenSignal.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeGardenSignal.set(file,Buffer.from(source));
}
function afterGardenSignal(file,prior){
 const edge=gardenSignal.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readGardenSignalRelease(file)),edge.after,file);
 return edge.after;
}
const readFamilyRelayRelease=file=>beforeGardenSignal.get(file)??readGardenSignalRelease(file);
const familyRelay=JSON.parse(readFamilyRelayRelease('docs/qa/family-relay-scope.json'));
assert.equal(familyRelay.baseCommit,'2b4214341009fe232ada2b04008659d7b7739dd8');
assert.deepEqual(Object.keys(familyRelay.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(familyRelay.sourceEdits),Object.keys(familyRelay.changedSource));
const beforeFamilyRelay=new Map();
for(const [file,edge] of Object.entries(familyRelay.changedSource)){
 let source=readFamilyRelayRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=familyRelay.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFamilyRelay.set(file,Buffer.from(source));
}
function afterFamilyRelay(file,prior){
 const edge=familyRelay.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readFamilyRelayRelease(file)),edge.after,file);
 return edge.after;
}
const readGrowthParentRelease=file=>beforeFamilyRelay.get(file)??readFamilyRelayRelease(file);
const growthParent=JSON.parse(readGrowthParentRelease('docs/qa/growth-parent-scope.json'));
assert.equal(growthParent.baseCommit,'e86666ce483302b87f8d5d11c79975a64c59b72f');
assert.deepEqual(Object.keys(growthParent.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(growthParent.sourceEdits),Object.keys(growthParent.changedSource));
const beforeGrowthParent=new Map();
for(const [file,edge] of Object.entries(growthParent.changedSource)){
 let source=readGrowthParentRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=growthParent.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeGrowthParent.set(file,Buffer.from(source));
}
function afterGrowthParent(file,prior){
 const edge=growthParent.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readGrowthParentRelease(file)),edge.after,file);
 return edge.after;
}
const readHomeWaterArtRelease=file=>beforeGrowthParent.get(file)??readGrowthParentRelease(file);
const homeWaterArt=JSON.parse(readHomeWaterArtRelease('docs/qa/home-water-art-scope.json'));
assert.equal(homeWaterArt.baseCommit,'542aee7fc28ea14005ac5cf391af16e7f8d0987c');
assert.deepEqual(Object.keys(homeWaterArt.changedSource),['src/game.js','src/home-care-response.js','src/diary-paper.js','src/garden-companion-memory.js','src/studio.js']);
assert.deepEqual(Object.keys(homeWaterArt.sourceEdits),Object.keys(homeWaterArt.changedSource));
const beforeHomeWaterArt=new Map();
for(const [file,edge] of Object.entries(homeWaterArt.changedSource)){
 let source=readHomeWaterArtRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=homeWaterArt.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeHomeWaterArt.set(file,Buffer.from(source));
}
function afterHomeWaterArt(file,prior){
 const edge=homeWaterArt.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readHomeWaterArtRelease(file)),edge.after,file);
 return edge.after;
}
const readHomeWaterRecallRelease=file=>beforeHomeWaterArt.get(file)??readHomeWaterArtRelease(file);
const homeWaterRecall=JSON.parse(readHomeWaterRecallRelease('docs/qa/home-water-recall-scope.json'));
assert.equal(homeWaterRecall.baseCommit,'1a147ca50ae2f18bca4784a7c77024da97dbb077');
assert.deepEqual(Object.keys(homeWaterRecall.changedSource),['src/game.js','src/home-care-response.js']);
assert.deepEqual(Object.keys(homeWaterRecall.sourceEdits),Object.keys(homeWaterRecall.changedSource));
const beforeHomeWaterRecall=new Map();
for(const [file,edge] of Object.entries(homeWaterRecall.changedSource)){
 let source=readHomeWaterRecallRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=homeWaterRecall.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeHomeWaterRecall.set(file,Buffer.from(source));
}
function afterHomeWaterRecall(file,prior){
 const edge=homeWaterRecall.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readHomeWaterRecallRelease(file)),edge.after,file);
 return edge.after;
}
const readHomeBathRelease=file=>beforeHomeWaterRecall.get(file)??readHomeWaterRecallRelease(file);
const homeBath=JSON.parse(readHomeBathRelease('docs/qa/home-bath-observation-scope.json'));
assert.equal(homeBath.baseCommit,'b5eb4c847febbbb61173b0db535ca18a7de1a8ba');
assert.deepEqual(Object.keys(homeBath.changedSource),['src/game.js','src/game.css']);
assert.deepEqual(Object.keys(homeBath.sourceEdits),Object.keys(homeBath.changedSource));
const beforeHomeBath=new Map();
for(const [file,edge] of Object.entries(homeBath.changedSource)){
 let source=readHomeBathRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=homeBath.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeHomeBath.set(file,Buffer.from(source));
}
const readHomeLadderRelease=file=>beforeHomeBath.get(file)??readHomeBathRelease(file);
function afterHomeBath(file,prior){
 const edge=homeBath.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readHomeBathRelease(file)),edge.after,file);
 return edge.after;
}
const homeLadder=JSON.parse(readHomeLadderRelease('docs/qa/home-ladder-scope.json'));
assert.equal(homeLadder.baseCommit,'c5df139cca417dc4a1b90c9bb1775ef52abd3e50');
assert.deepEqual(Object.keys(homeLadder.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(homeLadder.sourceEdits),Object.keys(homeLadder.changedSource));
const beforeHomeLadder=new Map();
for(const [file,edge] of Object.entries(homeLadder.changedSource)){
 let source=readHomeLadderRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=homeLadder.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeHomeLadder.set(file,Buffer.from(source));
}
const readHomeSwingRelease=file=>beforeHomeLadder.get(file)??readHomeLadderRelease(file);
function afterHomeLadder(file,prior){
 const edge=homeLadder.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readHomeLadderRelease(file)),edge.after,file);
 return edge.after;
}
const homeSwing=JSON.parse(readHomeSwingRelease('docs/qa/home-swing-scope.json'));
assert.equal(homeSwing.baseCommit,'838f401c4095b2b24e61ce68e6e837f3d63e24a3');
assert.deepEqual(Object.keys(homeSwing.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(homeSwing.sourceEdits),Object.keys(homeSwing.changedSource));
const beforeHomeSwing=new Map();
for(const [file,edge] of Object.entries(homeSwing.changedSource)){
 let source=readHomeSwingRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=homeSwing.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeHomeSwing.set(file,Buffer.from(source));
}
const readBeforeHomeSwing=file=>beforeHomeSwing.get(file)??readHomeSwingRelease(file);
function afterHomeSwing(file,prior){
 const edge=homeSwing.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readHomeSwingRelease(file)),edge.after,file);
 return edge.after;
}
const readPhotoFurnitureFallbackRelease=readBeforeHomeSwing;
const photoFurnitureFallback=JSON.parse(readPhotoFurnitureFallbackRelease('docs/qa/photo-furniture-fallback-scope.json'));
assert.equal(photoFurnitureFallback.baseCommit,'a04f4035a24ec4d774456a5676d965a136024df0');
assert.deepEqual(Object.keys(photoFurnitureFallback.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(photoFurnitureFallback.sourceEdits),Object.keys(photoFurnitureFallback.changedSource));
const beforePhotoFurnitureFallback=new Map();
for(const [file,edge] of Object.entries(photoFurnitureFallback.changedSource)){
 let source=readPhotoFurnitureFallbackRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=photoFurnitureFallback.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforePhotoFurnitureFallback.set(file,Buffer.from(source));
}
const readBeforePhotoFurnitureFallback=file=>beforePhotoFurnitureFallback.get(file)??readPhotoFurnitureFallbackRelease(file);
function afterPhotoFurnitureFallback(file,prior){
 const edge=photoFurnitureFallback.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readPhotoFurnitureFallbackRelease(file)),edge.after,file);
 return edge.after;
}
const readNaturalPerchCatalogRelease=readBeforePhotoFurnitureFallback;
const naturalPerchCatalog=JSON.parse(readNaturalPerchCatalogRelease('docs/qa/natural-perch-catalog-scope.json'));
assert.equal(naturalPerchCatalog.baseCommit,'83efe5ff325f8c013a73057fe92c63a804c80a87');
assert.deepEqual(Object.keys(naturalPerchCatalog.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(naturalPerchCatalog.sourceEdits),Object.keys(naturalPerchCatalog.changedSource));
const beforeNaturalPerchCatalog=new Map();
for(const [file,edge] of Object.entries(naturalPerchCatalog.changedSource)){
 let source=readNaturalPerchCatalogRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=naturalPerchCatalog.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeNaturalPerchCatalog.set(file,Buffer.from(source));
}
const readBeforeNaturalPerchCatalog=file=>beforeNaturalPerchCatalog.get(file)??readNaturalPerchCatalogRelease(file);
function afterNaturalPerchCatalog(file,prior){
 const edge=naturalPerchCatalog.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readNaturalPerchCatalogRelease(file)),edge.after,file);
 return edge.after;
}
const readNaturalPerchRelease=readBeforeNaturalPerchCatalog;
const naturalPerch=JSON.parse(readNaturalPerchRelease('docs/qa/natural-perch-scope.json'));
assert.equal(naturalPerch.baseCommit,'ada4f1eef54946919d8226ea048d26b49717dd71');
assert.deepEqual(Object.keys(naturalPerch.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(naturalPerch.sourceEdits),Object.keys(naturalPerch.changedSource));
const beforeNaturalPerch=new Map();
for(const [file,edge] of Object.entries(naturalPerch.changedSource)){
 let source=readNaturalPerchRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=naturalPerch.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeNaturalPerch.set(file,Buffer.from(source));
}
const readBeforeNaturalPerch=file=>beforeNaturalPerch.get(file)??readNaturalPerchRelease(file);
function afterNaturalPerch(file,prior){
 const edge=naturalPerch.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readNaturalPerchRelease(file)),edge.after,file);
 return edge.after;
}
const readFamilySwingRelease=readBeforeNaturalPerch;
const familySwing=JSON.parse(readFamilySwingRelease('docs/qa/family-swing-scope.json'));
assert.equal(familySwing.baseCommit,'f1e408fc394bb6a308a23b62d2b86ad47b388113');
assert.deepEqual(Object.keys(familySwing.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(familySwing.sourceEdits),Object.keys(familySwing.changedSource));
const beforeFamilySwing=new Map();
for(const [file,edge] of Object.entries(familySwing.changedSource)){
 let source=readFamilySwingRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=familySwing.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFamilySwing.set(file,Buffer.from(source));
}
const readBeforeFamilySwing=file=>beforeFamilySwing.get(file)??readFamilySwingRelease(file);
function afterFamilySwing(file,prior){
 const edge=familySwing.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readFamilySwingRelease(file)),edge.after,file);
 return edge.after;
}
const readSharedBranchRelease=readBeforeFamilySwing;
const sharedBranch=JSON.parse(readSharedBranchRelease('docs/qa/shared-branch-scope.json'));
assert.equal(sharedBranch.baseCommit,'2b48f9d11b746e1b0806f0314c09d97d62f43cb9');
assert.deepEqual(Object.keys(sharedBranch.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(sharedBranch.sourceEdits),Object.keys(sharedBranch.changedSource));
const beforeSharedBranch=new Map();
for(const [file,edge] of Object.entries(sharedBranch.changedSource)){
 let source=readSharedBranchRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=sharedBranch.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeSharedBranch.set(file,Buffer.from(source));
}
const readBeforeSharedBranch=file=>beforeSharedBranch.get(file)??readSharedBranchRelease(file);
function afterSharedBranch(file,prior){
 const edge=sharedBranch.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readSharedBranchRelease(file)),edge.after,file);
 return edge.after;
}
const readRoomReceiptRelease=readBeforeSharedBranch;
const roomReceipt=JSON.parse(readRoomReceiptRelease('docs/qa/room-receipt-scope.json'));
assert.equal(roomReceipt.baseCommit,'b46d9faaeadcc053432919c5e38fb62fb54ff8ff');
assert.deepEqual(Object.keys(roomReceipt.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(roomReceipt.sourceEdits),Object.keys(roomReceipt.changedSource));
const beforeRoomReceipt=new Map();
for(const [file,edge] of Object.entries(roomReceipt.changedSource)){
 let source=readRoomReceiptRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=roomReceipt.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeRoomReceipt.set(file,Buffer.from(source));
}
const readBeforeRoomReceipt=file=>beforeRoomReceipt.get(file)??readRoomReceiptRelease(file);
function afterRoomReceipt(file,prior){
 const edge=roomReceipt.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readRoomReceiptRelease(file)),edge.after,file);
 return edge.after;
}
const readRoomWishRelease=readBeforeRoomReceipt;
const roomWish=JSON.parse(readRoomWishRelease('docs/qa/room-wish-scope.json'));
assert.equal(roomWish.baseCommit,'a9b49c25f93c6595cfdd13a7c72414897f6b776b');
assert.deepEqual(Object.keys(roomWish.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(roomWish.sourceEdits),Object.keys(roomWish.changedSource));
const beforeRoomWish=new Map();
for(const [file,edge] of Object.entries(roomWish.changedSource)){
 let source=readRoomWishRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=roomWish.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeRoomWish.set(file,Buffer.from(source));
}
const readBeforeRoomWish=file=>beforeRoomWish.get(file)??readRoomWishRelease(file);
function afterRoomWish(file,prior){
 const edge=roomWish.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readRoomWishRelease(file)),edge.after,file);
 return edge.after;
}
const readRoomPairRelease=readBeforeRoomWish;
const roomPair=JSON.parse(readRoomPairRelease('docs/qa/room-pair-scope.json'));
assert.equal(roomPair.baseCommit,'abc199800ee24bb2f94abfc64883ed0394b58d8f');
assert.deepEqual(Object.keys(roomPair.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(roomPair.sourceEdits),Object.keys(roomPair.changedSource));
const beforeRoomPair=new Map();
for(const [file,edge] of Object.entries(roomPair.changedSource)){
 let source=readRoomPairRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=roomPair.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeRoomPair.set(file,Buffer.from(source));
}
const readBeforeRoomPair=file=>beforeRoomPair.get(file)??readRoomPairRelease(file);
function afterRoomPair(file,prior){
 const edge=roomPair.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readRoomPairRelease(file)),edge.after,file);
 return edge.after;
}
const readRainPlayRelease=readBeforeRoomPair;
const rainPlay=JSON.parse(readRainPlayRelease('docs/qa/rain-play-scope.json'));
assert.equal(rainPlay.baseCommit,'da6e95fd0c5366bc91b4793538408ae8cee93968');
assert.deepEqual(Object.keys(rainPlay.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(rainPlay.sourceEdits),Object.keys(rainPlay.changedSource));
const beforeRainPlay=new Map();
for(const [file,edge] of Object.entries(rainPlay.changedSource)){
 let source=readRainPlayRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=rainPlay.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeRainPlay.set(file,Buffer.from(source));
}
const readBeforeRainPlay=file=>beforeRainPlay.get(file)??readRainPlayRelease(file);
function afterRainPlay(file,prior){
 const edge=rainPlay.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readRainPlayRelease(file)),edge.after,file);
 return edge.after;
}
const readDewWindowRelease=readBeforeRainPlay;
const dewWindow=JSON.parse(readDewWindowRelease('docs/qa/dew-window-scope.json'));
assert.equal(dewWindow.baseCommit,'910e6d86b6ff6d337eeb632eb48a8c752fcdbce8');
assert.deepEqual(Object.keys(dewWindow.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(dewWindow.sourceEdits),Object.keys(dewWindow.changedSource));
const beforeDewWindow=new Map();
for(const [file,edge] of Object.entries(dewWindow.changedSource)){
 let source=readDewWindowRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=dewWindow.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeDewWindow.set(file,Buffer.from(source));
}
const readBeforeDewWindow=file=>beforeDewWindow.get(file)??readDewWindowRelease(file);
function afterDewWindow(file,prior){
 const edge=dewWindow.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readDewWindowRelease(file)),edge.after,file);
 return edge.after;
}
const readBoatBathRelease=readBeforeDewWindow;
const boatBath=JSON.parse(readBoatBathRelease('docs/qa/boat-bath-scope.json'));
assert.equal(boatBath.baseCommit,'fd4c096d02a80aa2c049109d051051b06dd85257');
assert.deepEqual(Object.keys(boatBath.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(boatBath.sourceEdits),Object.keys(boatBath.changedSource));
const beforeBoatBath=new Map();
for(const [file,edge] of Object.entries(boatBath.changedSource)){
 let source=readBoatBathRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=boatBath.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeBoatBath.set(file,Buffer.from(source));
}
const readBeforeBoatBath=file=>beforeBoatBath.get(file)??readBoatBathRelease(file);
function afterBoatBath(file,prior){
 const edge=boatBath.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBoatBathRelease(file)),edge.after,file);
 return edge.after;
}
const readBranchOrderRelease=readBeforeBoatBath;
const branchOrder=JSON.parse(readBranchOrderRelease('docs/qa/branch-order-scope.json'));
assert.equal(branchOrder.baseCommit,'10564afe66be8db18e9ef837ffb56a309319d689');
assert.deepEqual(Object.keys(branchOrder.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(branchOrder.sourceEdits),Object.keys(branchOrder.changedSource));
const beforeBranchOrder=new Map();
for(const [file,edge] of Object.entries(branchOrder.changedSource)){
 let source=readBranchOrderRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=branchOrder.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeBranchOrder.set(file,Buffer.from(source));
}
const readBeforeBranchOrder=file=>beforeBranchOrder.get(file)??readBranchOrderRelease(file);
function afterBranchOrder(file,prior){
 const edge=branchOrder.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBranchOrderRelease(file)),edge.after,file);
 return edge.after;
}
const readBranchAlbumRelease=readBeforeBranchOrder;
const branchAlbum=JSON.parse(readBranchAlbumRelease('docs/qa/branch-photo-scope.json'));
assert.equal(branchAlbum.baseCommit,'671b729646bf3d320a3d92d1c142ce9ef2357353');
assert.deepEqual(Object.keys(branchAlbum.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(branchAlbum.sourceEdits),Object.keys(branchAlbum.changedSource));
const beforeBranchAlbum=new Map();
for(const [file,edge] of Object.entries(branchAlbum.changedSource)){
 let source=readBranchAlbumRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=branchAlbum.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeBranchAlbum.set(file,Buffer.from(source));
}
const readBeforeBranchAlbum=file=>beforeBranchAlbum.get(file)??readBranchAlbumRelease(file);
function afterBranchAlbum(file,prior){
 const edge=branchAlbum.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBranchAlbumRelease(file)),edge.after,file);
 return edge.after;
}
const readWaterPaperRelease=readBeforeBranchAlbum;
const waterPaper=JSON.parse(readWaterPaperRelease('docs/qa/water-paper-scope.json'));
assert.equal(waterPaper.baseCommit,'e223484e36fc5f9188123653ffd9759277c4784d');
assert.deepEqual(Object.keys(waterPaper.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(waterPaper.sourceEdits),Object.keys(waterPaper.changedSource));
const beforeWaterPaper=new Map();
for(const [file,edge] of Object.entries(waterPaper.changedSource)){
 let source=readWaterPaperRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=waterPaper.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeWaterPaper.set(file,Buffer.from(source));
}
const readBeforeWaterPaper=file=>beforeWaterPaper.get(file)??readWaterPaperRelease(file);
function afterWaterPaper(file,prior){
 const edge=waterPaper.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readWaterPaperRelease(file)),edge.after,file);
 return edge.after;
}
const readCareMotionResumeRelease=readBeforeWaterPaper;
const careMotionResume=JSON.parse(readCareMotionResumeRelease('docs/qa/care-motion-resume-scope.json'));
assert.equal(careMotionResume.baseCommit,'2ca9abb80c27ce55db8123c3c91c32c292fe0334');
assert.deepEqual(Object.keys(careMotionResume.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(careMotionResume.sourceEdits),Object.keys(careMotionResume.changedSource));
const beforeCareMotionResume=new Map();
for(const [file,edge] of Object.entries(careMotionResume.changedSource)){
 let source=readCareMotionResumeRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=careMotionResume.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeCareMotionResume.set(file,Buffer.from(source));
}
const readBeforeCareMotionResume=file=>beforeCareMotionResume.get(file)??readCareMotionResumeRelease(file);
function afterCareMotionResume(file,prior){
 const edge=careMotionResume.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readCareMotionResumeRelease(file)),edge.after,file);
 return edge.after;
}
const readToyObservationRelease=readBeforeCareMotionResume;
const toyObservation=JSON.parse(readToyObservationRelease('docs/qa/toy-observation-scope.json'));
assert.equal(toyObservation.baseCommit,'76ac4cb140121175c9e3b2e017f930c68f0cc79e');
assert.deepEqual(Object.keys(toyObservation.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(toyObservation.sourceEdits),Object.keys(toyObservation.changedSource));
const beforeToyObservation=new Map();
for(const [file,edge] of Object.entries(toyObservation.changedSource)){
 let source=readToyObservationRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=toyObservation.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeToyObservation.set(file,Buffer.from(source));
}
const readBeforeToyObservation=file=>beforeToyObservation.get(file)??readToyObservationRelease(file);
function afterToyObservation(file,prior){
 const edge=toyObservation.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readToyObservationRelease(file)),edge.after,file);
 return edge.after;
}
const readToyTurnRelease=readBeforeToyObservation;
const toyTurn=JSON.parse(readToyTurnRelease('docs/qa/toy-turn-scope.json'));
assert.equal(toyTurn.baseCommit,'32fe3e94dba033289f7c174870b4848389f48a25');
assert.deepEqual(Object.keys(toyTurn.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(toyTurn.sourceEdits),Object.keys(toyTurn.changedSource));
const beforeToyTurn=new Map();
for(const [file,edge] of Object.entries(toyTurn.changedSource)){
 let source=readToyTurnRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=toyTurn.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeToyTurn.set(file,Buffer.from(source));
}
const readBeforeToyTurn=file=>beforeToyTurn.get(file)??readToyTurnRelease(file);
function afterToyTurn(file,prior){
 const edge=toyTurn.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readToyTurnRelease(file)),edge.after,file);
 return edge.after;
}
const readLeafDistanceRelease=readBeforeToyTurn;
const leafDistance=JSON.parse(readLeafDistanceRelease('docs/qa/leaf-distance-scope.json'));
assert.equal(leafDistance.baseCommit,'95d212bec4a8e1d129d564dab200acd6f226fb06');
assert.deepEqual(Object.keys(leafDistance.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(leafDistance.sourceEdits),Object.keys(leafDistance.changedSource));
const beforeLeafDistance=new Map();
for(const [file,edge] of Object.entries(leafDistance.changedSource)){
 let source=readLeafDistanceRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=leafDistance.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeLeafDistance.set(file,Buffer.from(source));
}
const readBeforeLeafDistance=file=>beforeLeafDistance.get(file)??readLeafDistanceRelease(file);
function afterLeafDistance(file,prior){
 const edge=leafDistance.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readLeafDistanceRelease(file)),edge.after,file);
 return edge.after;
}
const readRoomCompanionRelease=readBeforeLeafDistance;
const roomCompanion=JSON.parse(readRoomCompanionRelease('docs/qa/room-companion-scope.json'));
assert.equal(roomCompanion.baseCommit,'713ad036e514da3508c941525678ca5407e12a04');
assert.deepEqual(Object.keys(roomCompanion.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(roomCompanion.sourceEdits),Object.keys(roomCompanion.changedSource));
const beforeRoomCompanion=new Map();
for(const [file,edge] of Object.entries(roomCompanion.changedSource)){
 let source=readRoomCompanionRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=roomCompanion.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeRoomCompanion.set(file,Buffer.from(source));
}
const readBeforeRoomCompanion=file=>beforeRoomCompanion.get(file)??readRoomCompanionRelease(file);
function afterRoomCompanion(file,prior){
 const edge=roomCompanion.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readRoomCompanionRelease(file)),edge.after,file);
 return edge.after;
}
const readFamilyWaterHomeChoicesRelease=readBeforeRoomCompanion;
const familyWaterHomeChoices=JSON.parse(readFamilyWaterHomeChoicesRelease('docs/qa/family-water-home-choices-scope.json'));
assert.equal(familyWaterHomeChoices.baseCommit,'4f0e44f61acf2819e3d51964af5b9f6929e5a117');
assert.deepEqual(Object.keys(familyWaterHomeChoices.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(familyWaterHomeChoices.sourceEdits),Object.keys(familyWaterHomeChoices.changedSource));
const beforeFamilyWaterHomeChoices=new Map();
for(const [file,edge] of Object.entries(familyWaterHomeChoices.changedSource)){
 let source=readFamilyWaterHomeChoicesRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=familyWaterHomeChoices.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFamilyWaterHomeChoices.set(file,Buffer.from(source));
}
const readBeforeFamilyWaterHomeChoices=file=>beforeFamilyWaterHomeChoices.get(file)??readFamilyWaterHomeChoicesRelease(file);
function afterFamilyWaterHomeChoices(file,prior){
 const edge=familyWaterHomeChoices.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readFamilyWaterHomeChoicesRelease(file)),edge.after,file);
 return edge.after;
}
const readParentWaterTodayRelease=readBeforeFamilyWaterHomeChoices;
const parentWaterToday=JSON.parse(readParentWaterTodayRelease('docs/qa/parent-water-today-scope.json'));
assert.equal(parentWaterToday.baseCommit,'9a8a25cb98794f998795c72fed715d169850f730');
assert.deepEqual(Object.keys(parentWaterToday.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(parentWaterToday.sourceEdits),Object.keys(parentWaterToday.changedSource));
const beforeParentWaterToday=new Map();
for(const [file,edge] of Object.entries(parentWaterToday.changedSource)){
 let source=readParentWaterTodayRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=parentWaterToday.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeParentWaterToday.set(file,Buffer.from(source));
}
const readBeforeParentWaterToday=file=>beforeParentWaterToday.get(file)??readParentWaterTodayRelease(file);
function afterParentWaterToday(file,prior){
 const edge=parentWaterToday.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readParentWaterTodayRelease(file)),edge.after,file);
 return edge.after;
}
const readToyWatchSaveReadRelease=readBeforeParentWaterToday;
const toyWatchSaveRead=JSON.parse(readToyWatchSaveReadRelease('docs/qa/toy-watch-save-read-scope.json'));
assert.equal(toyWatchSaveRead.baseCommit,'285a9ec38120e8df78d373945b73e73ae4dcfd12');
assert.deepEqual(Object.keys(toyWatchSaveRead.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(toyWatchSaveRead.sourceEdits),Object.keys(toyWatchSaveRead.changedSource));
const beforeToyWatchSaveRead=new Map();
for(const [file,edge] of Object.entries(toyWatchSaveRead.changedSource)){
 let source=readToyWatchSaveReadRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=toyWatchSaveRead.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeToyWatchSaveRead.set(file,Buffer.from(source));
}
const readBeforeToyWatchSaveRead=file=>beforeToyWatchSaveRead.get(file)??readToyWatchSaveReadRelease(file);
function afterToyWatchSaveRead(file,prior){
 const edge=toyWatchSaveRead.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readToyWatchSaveReadRelease(file)),edge.after,file);
 return edge.after;
}
const readParentWaterDaysRelease=readBeforeToyWatchSaveRead;
const parentWaterDays=JSON.parse(readParentWaterDaysRelease('docs/qa/parent-water-days-scope.json'));
assert.equal(parentWaterDays.baseCommit,'507c5ca89fe72b87e6d9ca716a72167506e0d6df');
assert.deepEqual(Object.keys(parentWaterDays.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(parentWaterDays.sourceEdits),Object.keys(parentWaterDays.changedSource));
const beforeParentWaterDays=new Map();
for(const [file,edge] of Object.entries(parentWaterDays.changedSource)){
 let source=readParentWaterDaysRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=parentWaterDays.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeParentWaterDays.set(file,Buffer.from(source));
}
const readBeforeParentWaterDays=file=>beforeParentWaterDays.get(file)??readParentWaterDaysRelease(file);
function afterParentWaterDays(file,prior){
 const edge=parentWaterDays.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readParentWaterDaysRelease(file)),edge.after,file);
 return edge.after;
}
const readSoloGardenArrivalRelease=readBeforeParentWaterDays;
const soloGardenArrival=JSON.parse(readSoloGardenArrivalRelease('docs/qa/solo-garden-arrival-scope.json'));
assert.equal(soloGardenArrival.baseCommit,'71ad188d790c3b6147eb9101c7cca214f09df9ca');
assert.deepEqual(Object.keys(soloGardenArrival.changedSource),['src/encounter-controller.js', 'src/encounter-ui.js', 'src/game.js']);
assert.deepEqual(Object.keys(soloGardenArrival.sourceEdits),Object.keys(soloGardenArrival.changedSource));
const beforeSoloGardenArrival=new Map();
for(const [file,edge] of Object.entries(soloGardenArrival.changedSource)){
 let source=readSoloGardenArrivalRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=soloGardenArrival.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeSoloGardenArrival.set(file,Buffer.from(source));
}
const readBeforeSoloGardenArrival=file=>beforeSoloGardenArrival.get(file)??readSoloGardenArrivalRelease(file);
function afterSoloGardenArrival(file,prior){
 const edge=soloGardenArrival.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readSoloGardenArrivalRelease(file)),edge.after,file);
 return edge.after;
}
const readSoloGladeHomecomingRelease=readBeforeSoloGardenArrival;
const soloGladeHomecoming=JSON.parse(readSoloGladeHomecomingRelease('docs/qa/solo-glade-homecoming-scope.json'));
assert.equal(soloGladeHomecoming.baseCommit,'2d0d550817b57a67aa9441b6a1a8993f7b3b4c2c');
assert.deepEqual(Object.keys(soloGladeHomecoming.changedSource),['src/encounter-controller.js', 'src/game.js']);
assert.deepEqual(Object.keys(soloGladeHomecoming.sourceEdits),Object.keys(soloGladeHomecoming.changedSource));
const beforeSoloGladeHomecoming=new Map();
for(const [file,edge] of Object.entries(soloGladeHomecoming.changedSource)){
 let source=readSoloGladeHomecomingRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=soloGladeHomecoming.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeSoloGladeHomecoming.set(file,Buffer.from(source));
}
const readBeforeSoloGladeHomecoming=file=>beforeSoloGladeHomecoming.get(file)??readSoloGladeHomecomingRelease(file);
function afterSoloGladeHomecoming(file,prior){
 const edge=soloGladeHomecoming.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readSoloGladeHomecomingRelease(file)),edge.after,file);
 return edge.after;
}
const readHomePairGardenHomecomingRelease=readBeforeSoloGladeHomecoming;
const homePairGardenHomecoming=JSON.parse(readHomePairGardenHomecomingRelease('docs/qa/home-pair-garden-homecoming-scope.json'));
assert.equal(homePairGardenHomecoming.baseCommit,'155daad908c45b4d751037c84e7236c6ef482549');
assert.deepEqual(Object.keys(homePairGardenHomecoming.changedSource),['src/encounter-controller.js', 'src/game.js']);
assert.deepEqual(Object.keys(homePairGardenHomecoming.sourceEdits),Object.keys(homePairGardenHomecoming.changedSource));
const beforeHomePairGardenHomecoming=new Map();
for(const [file,edge] of Object.entries(homePairGardenHomecoming.changedSource)){
 let source=readHomePairGardenHomecomingRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=homePairGardenHomecoming.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeHomePairGardenHomecoming.set(file,Buffer.from(source));
}
const readBeforeHomePairGardenHomecoming=file=>beforeHomePairGardenHomecoming.get(file)??readHomePairGardenHomecomingRelease(file);
function afterHomePairGardenHomecoming(file,prior){
 const edge=homePairGardenHomecoming.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readHomePairGardenHomecomingRelease(file)),edge.after,file);
 return edge.after;
}
const readHomePairGardenGuideRelease=readBeforeHomePairGardenHomecoming;
const homePairGardenGuide=JSON.parse(readHomePairGardenGuideRelease('docs/qa/home-pair-garden-guide-scope.json'));
assert.equal(homePairGardenGuide.baseCommit,'22eb0048626b80cf5a9aeedc386b961f3e15a9ef');
assert.deepEqual(Object.keys(homePairGardenGuide.changedSource),['src/encounter-controller.js', 'src/encounter-ui.js', 'src/game.js']);
assert.deepEqual(Object.keys(homePairGardenGuide.sourceEdits),Object.keys(homePairGardenGuide.changedSource));
const beforeHomePairGardenGuide=new Map();
for(const [file,edge] of Object.entries(homePairGardenGuide.changedSource)){
 let source=readHomePairGardenGuideRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=homePairGardenGuide.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeHomePairGardenGuide.set(file,Buffer.from(source));
}
const readBeforeHomePairGardenGuide=file=>beforeHomePairGardenGuide.get(file)??readHomePairGardenGuideRelease(file);
function afterHomePairGardenGuide(file,prior){
 const edge=homePairGardenGuide.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readHomePairGardenGuideRelease(file)),edge.after,file);
 return edge.after;
}
const readHomePairDiarySafeRelease=readBeforeHomePairGardenGuide;
const homePairDiarySafe=JSON.parse(readHomePairDiarySafeRelease('docs/qa/home-pair-diary-safe-scope.json'));
assert.equal(homePairDiarySafe.baseCommit,'3bdf2f3b82f91b98932246a574614fca6bbacff6');
assert.deepEqual(Object.keys(homePairDiarySafe.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(homePairDiarySafe.sourceEdits),Object.keys(homePairDiarySafe.changedSource));
const beforeHomePairDiarySafe=new Map();
for(const [file,edge] of Object.entries(homePairDiarySafe.changedSource)){
 let source=readHomePairDiarySafeRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=homePairDiarySafe.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeHomePairDiarySafe.set(file,Buffer.from(source));
}
const readBeforeHomePairDiarySafe=file=>beforeHomePairDiarySafe.get(file)??readHomePairDiarySafeRelease(file);
function afterHomePairDiarySafe(file,prior){
 const edge=homePairDiarySafe.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readHomePairDiarySafeRelease(file)),edge.after,file);
 return edge.after;
}
const readHomePairCuesRelease=readBeforeHomePairDiarySafe;
const homePairCues=JSON.parse(readHomePairCuesRelease('docs/qa/home-pair-cues-scope.json'));
assert.equal(homePairCues.baseCommit,'1bde5043021ce231261e1c490ad5a208a077cf3d');
assert.deepEqual(Object.keys(homePairCues.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(homePairCues.sourceEdits),Object.keys(homePairCues.changedSource));
const beforeHomePairCues=new Map();
for(const [file,edge] of Object.entries(homePairCues.changedSource)){
 let source=readHomePairCuesRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=homePairCues.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeHomePairCues.set(file,Buffer.from(source));
}
const readBeforeHomePairCues=file=>beforeHomePairCues.get(file)??readHomePairCuesRelease(file);
function afterHomePairCues(file,prior){
 const edge=homePairCues.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readHomePairCuesRelease(file)),edge.after,file);
 return edge.after;
}
const readGrowthDiaryHomeRelease=readBeforeHomePairCues;
const growthDiaryHome=JSON.parse(readGrowthDiaryHomeRelease('docs/qa/growth-diary-home-scope.json'));
assert.equal(growthDiaryHome.baseCommit,'f405deb141b7bf8ac30e3d679ca0f30e8eae8ef0');
assert.deepEqual(Object.keys(growthDiaryHome.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(growthDiaryHome.sourceEdits),Object.keys(growthDiaryHome.changedSource));
const beforeGrowthDiaryHome=new Map();
for(const [file,edge] of Object.entries(growthDiaryHome.changedSource)){
 let source=readGrowthDiaryHomeRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=growthDiaryHome.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeGrowthDiaryHome.set(file,Buffer.from(source));
}
const readBeforeGrowthDiaryHome=file=>beforeGrowthDiaryHome.get(file)??readGrowthDiaryHomeRelease(file);
function afterGrowthDiaryHome(file,prior){
 const edge=growthDiaryHome.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readGrowthDiaryHomeRelease(file)),edge.after,file);
 return edge.after;
}
const readFamilyWatersideHomeRelease=readBeforeGrowthDiaryHome;
const familyWatersideHome=JSON.parse(readFamilyWatersideHomeRelease('docs/qa/family-waterside-home-scope.json'));
assert.equal(familyWatersideHome.baseCommit,'e3b68e386074174fd8d261034fc61e4b6ebf5fd9');
assert.deepEqual(Object.keys(familyWatersideHome.changedSource),['src/encounter-controller.js', 'src/game.js']);
assert.deepEqual(Object.keys(familyWatersideHome.sourceEdits),Object.keys(familyWatersideHome.changedSource));
const beforeFamilyWatersideHome=new Map();
for(const [file,edge] of Object.entries(familyWatersideHome.changedSource)){
 let source=readFamilyWatersideHomeRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=familyWatersideHome.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFamilyWatersideHome.set(file,Buffer.from(source));
}
const readBeforeFamilyWatersideHome=file=>beforeFamilyWatersideHome.get(file)??readFamilyWatersideHomeRelease(file);
function afterFamilyWatersideHome(file,prior){
 const edge=familyWatersideHome.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readFamilyWatersideHomeRelease(file)),edge.after,file);
 return edge.after;
}
const readSoloParentWaterRelease=readBeforeFamilyWatersideHome;
const soloParentWater=JSON.parse(readSoloParentWaterRelease('docs/qa/solo-parent-water-scope.json'));
assert.equal(soloParentWater.baseCommit,'cd3b5cc0095dc53f4d4f4058f2b9161d1b9ed06f');
assert.deepEqual(Object.keys(soloParentWater.changedSource),['src/encounter-controller.js', 'src/encounter-ui.js', 'src/game.js']);
assert.deepEqual(Object.keys(soloParentWater.sourceEdits),Object.keys(soloParentWater.changedSource));
const beforeSoloParentWater=new Map();
for(const [file,edge] of Object.entries(soloParentWater.changedSource)){
 let source=readSoloParentWaterRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=soloParentWater.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeSoloParentWater.set(file,Buffer.from(source));
}
const readBeforeSoloParentWater=file=>beforeSoloParentWater.get(file)??readSoloParentWaterRelease(file);
function afterSoloParentWater(file,prior){
 const edge=soloParentWater.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readSoloParentWaterRelease(file)),edge.after,file);
 return edge.after;
}
const readSoloWatersideRecallRelease=readBeforeSoloParentWater;
const soloWatersideRecall=JSON.parse(readSoloWatersideRecallRelease('docs/qa/solo-waterside-recall-scope.json'));
assert.equal(soloWatersideRecall.baseCommit,'7bf0f76a30b76c8c3d2576ca021d51503bf151d5');
assert.deepEqual(Object.keys(soloWatersideRecall.changedSource),['src/encounter-controller.js', 'src/encounter-ui.js', 'src/engine.js', 'src/game.js', 'src/garden-companion-memory.js']);
assert.deepEqual(Object.keys(soloWatersideRecall.sourceEdits),Object.keys(soloWatersideRecall.changedSource));
const beforeSoloWatersideRecall=new Map();
for(const [file,edge] of Object.entries(soloWatersideRecall.changedSource)){
 let source=readSoloWatersideRecallRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=soloWatersideRecall.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeSoloWatersideRecall.set(file,Buffer.from(source));
}
const readBeforeSoloWatersideRecall=file=>beforeSoloWatersideRecall.get(file)??readSoloWatersideRecallRelease(file);
function afterSoloWatersideRecall(file,prior){
 const edge=soloWatersideRecall.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readSoloWatersideRecallRelease(file)),edge.after,file);
 return edge.after;
}
const readSoloSignalOutingRelease=readBeforeSoloWatersideRecall;
const soloSignalOuting=JSON.parse(readSoloSignalOutingRelease('docs/qa/solo-signal-outing-scope.json'));
assert.equal(soloSignalOuting.baseCommit,'798237fd9cc170b8c97775a30409b97393017e8d');
assert.deepEqual(Object.keys(soloSignalOuting.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(soloSignalOuting.sourceEdits),Object.keys(soloSignalOuting.changedSource));
const beforeSoloSignalOuting=new Map();
for(const [file,edge] of Object.entries(soloSignalOuting.changedSource)){
 let source=readSoloSignalOutingRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=soloSignalOuting.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeSoloSignalOuting.set(file,Buffer.from(source));
}
const readBeforeSoloSignalOuting=file=>beforeSoloSignalOuting.get(file)??readSoloSignalOutingRelease(file);
function afterSoloSignalOuting(file,prior){
 const edge=soloSignalOuting.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readSoloSignalOutingRelease(file)),edge.after,file);
 return edge.after;
}
const readGladeReturnRelease=readBeforeSoloSignalOuting;
const gladeReturn=JSON.parse(readGladeReturnRelease('docs/qa/glade-return-scope.json'));
assert.equal(gladeReturn.baseCommit,'dd19ef47607f57a5486450978db1707a5616fd14');
assert.deepEqual(Object.keys(gladeReturn.changedSource),['src/encounter-controller.js', 'src/game.js']);
assert.deepEqual(Object.keys(gladeReturn.sourceEdits),Object.keys(gladeReturn.changedSource));
const beforeGladeReturn=new Map();
for(const [file,edge] of Object.entries(gladeReturn.changedSource)){
 let source=readGladeReturnRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=gladeReturn.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeGladeReturn.set(file,Buffer.from(source));
}
const readBeforeGladeReturn=file=>beforeGladeReturn.get(file)??readGladeReturnRelease(file);
function afterGladeReturn(file,prior){
 const edge=gladeReturn.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readGladeReturnRelease(file)),edge.after,file);
 return edge.after;
}
const readFamilyGladeRelease=readBeforeGladeReturn;
const familyGlade=JSON.parse(readFamilyGladeRelease('docs/qa/family-glade-scope.json'));
assert.equal(familyGlade.baseCommit,'933e3421bb3e0a3fa3867a0577c50fbeb4b72814');
assert.deepEqual(Object.keys(familyGlade.changedSource),['src/encounter-controller.js', 'src/encounter-ui.js', 'src/game.js']);
assert.deepEqual(Object.keys(familyGlade.sourceEdits),Object.keys(familyGlade.changedSource));
const beforeFamilyGlade=new Map();
for(const [file,edge] of Object.entries(familyGlade.changedSource)){
 let source=readFamilyGladeRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=familyGlade.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFamilyGlade.set(file,Buffer.from(source));
}
const readBeforeFamilyGlade=file=>beforeFamilyGlade.get(file)??readFamilyGladeRelease(file);
function afterFamilyGlade(file,prior){
 const edge=familyGlade.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readFamilyGladeRelease(file)),edge.after,file);
 return edge.after;
}
const readParentWaterCompareRelease=readBeforeFamilyGlade;
const parentWaterCompare=JSON.parse(readParentWaterCompareRelease('docs/qa/parent-water-compare-scope.json'));
assert.equal(parentWaterCompare.baseCommit,'a8963f4cc5b39263087271745fca62cf62706dda');
assert.deepEqual(Object.keys(parentWaterCompare.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(parentWaterCompare.sourceEdits),Object.keys(parentWaterCompare.changedSource));
const beforeParentWaterCompare=new Map();
for(const [file,edge] of Object.entries(parentWaterCompare.changedSource)){
 let source=readParentWaterCompareRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=parentWaterCompare.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeParentWaterCompare.set(file,Buffer.from(source));
}
const readBeforeParentWaterCompare=file=>beforeParentWaterCompare.get(file)??readParentWaterCompareRelease(file);
function afterParentWaterCompare(file,prior){
 const edge=parentWaterCompare.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readParentWaterCompareRelease(file)),edge.after,file);
 return edge.after;
}
const readParentWaterMemoryRelease=readBeforeParentWaterCompare;
const parentWaterMemory=JSON.parse(readParentWaterMemoryRelease('docs/qa/parent-water-memory-scope.json'));
assert.equal(parentWaterMemory.baseCommit,'d62e7f680831e8e805df248593662d4b5591cca6');
assert.deepEqual(Object.keys(parentWaterMemory.changedSource),['src/encounter-controller.js', 'src/encounter-ui.js', 'src/engine.js', 'src/game.js', 'src/garden-companion-memory.js']);
assert.deepEqual(Object.keys(parentWaterMemory.sourceEdits),Object.keys(parentWaterMemory.changedSource));
const beforeParentWaterMemory=new Map();
for(const [file,edge] of Object.entries(parentWaterMemory.changedSource)){
 let source=readParentWaterMemoryRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=parentWaterMemory.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeParentWaterMemory.set(file,Buffer.from(source));
}
const readBeforeParentWaterMemory=file=>beforeParentWaterMemory.get(file)??readParentWaterMemoryRelease(file);
function afterParentWaterMemory(file,prior){
 const edge=parentWaterMemory.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readParentWaterMemoryRelease(file)),edge.after,file);
 return edge.after;
}
const readParentWaterReplyRelease=readBeforeParentWaterMemory;
const parentWaterReply=JSON.parse(readParentWaterReplyRelease('docs/qa/parent-water-reply-scope.json'));
assert.equal(parentWaterReply.baseCommit,'a522080c96f58986f360693fbbc788b85e45431d');
assert.deepEqual(Object.keys(parentWaterReply.changedSource),['src/encounter-controller.js', 'src/encounter-ui.js']);
assert.deepEqual(Object.keys(parentWaterReply.sourceEdits),Object.keys(parentWaterReply.changedSource));
const beforeParentWaterReply=new Map();
for(const [file,edge] of Object.entries(parentWaterReply.changedSource)){
 let source=readParentWaterReplyRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=parentWaterReply.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeParentWaterReply.set(file,Buffer.from(source));
}
const readBeforeParentWaterReply=file=>beforeParentWaterReply.get(file)??readParentWaterReplyRelease(file);
function afterParentWaterReply(file,prior){
 const edge=parentWaterReply.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readParentWaterReplyRelease(file)),edge.after,file);
 return edge.after;
}
const readParentWaterOutingRelease=readBeforeParentWaterReply;
const parentWaterOuting=JSON.parse(readParentWaterOutingRelease('docs/qa/parent-water-outing-scope.json'));
assert.equal(parentWaterOuting.baseCommit,'7f50c84225623b4b83de3466ec8f4b2fc8a4b960');
assert.deepEqual(Object.keys(parentWaterOuting.changedSource),['src/encounter-controller.js', 'src/encounter-ui.js', 'src/game.js']);
assert.deepEqual(Object.keys(parentWaterOuting.sourceEdits),Object.keys(parentWaterOuting.changedSource));
const beforeParentWaterOuting=new Map();
for(const [file,edge] of Object.entries(parentWaterOuting.changedSource)){
 let source=readParentWaterOutingRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=parentWaterOuting.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeParentWaterOuting.set(file,Buffer.from(source));
}
const readBeforeParentWaterOuting=file=>beforeParentWaterOuting.get(file)??readParentWaterOutingRelease(file);
function afterParentWaterOuting(file,prior){
 const edge=parentWaterOuting.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readParentWaterOutingRelease(file)),edge.after,file);
 return edge.after;
}
const readFriendWaterHomeRelease=readBeforeParentWaterOuting;
const friendWaterHome=JSON.parse(readFriendWaterHomeRelease('docs/qa/friend-water-home-scope.json'));
assert.equal(friendWaterHome.baseCommit,'58d13e991b8647f6f7f321fbe12764235a3b5c57');
assert.deepEqual(Object.keys(friendWaterHome.changedSource),['src/encounter-controller.js', 'src/game.js']);
assert.deepEqual(Object.keys(friendWaterHome.sourceEdits),Object.keys(friendWaterHome.changedSource));
const beforeFriendWaterHome=new Map();
for(const [file,edge] of Object.entries(friendWaterHome.changedSource)){
 let source=readFriendWaterHomeRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=friendWaterHome.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFriendWaterHome.set(file,Buffer.from(source));
}
const readBeforeFriendWaterHome=file=>beforeFriendWaterHome.get(file)??readFriendWaterHomeRelease(file);
function afterFriendWaterHome(file,prior){
 const edge=friendWaterHome.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readFriendWaterHomeRelease(file)),edge.after,file);
 return edge.after;
}
const readWaterDiaryReunionRelease=readBeforeFriendWaterHome;
const waterDiaryReunion=JSON.parse(readWaterDiaryReunionRelease('docs/qa/water-diary-reunion-scope.json'));
assert.equal(waterDiaryReunion.baseCommit,'5a3e36e56b9e3bf99eecf564213a095005656495');
assert.deepEqual(Object.keys(waterDiaryReunion.changedSource),['src/encounter-controller.js', 'src/engine.js', 'src/game.js']);
assert.deepEqual(Object.keys(waterDiaryReunion.sourceEdits),Object.keys(waterDiaryReunion.changedSource));
const beforeWaterDiaryReunion=new Map();
for(const [file,edge] of Object.entries(waterDiaryReunion.changedSource)){
 let source=readWaterDiaryReunionRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=waterDiaryReunion.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeWaterDiaryReunion.set(file,Buffer.from(source));
}
const readBeforeWaterDiaryReunion=file=>beforeWaterDiaryReunion.get(file)??readWaterDiaryReunionRelease(file);
function afterWaterDiaryReunion(file,prior){
 const edge=waterDiaryReunion.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readWaterDiaryReunionRelease(file)),edge.after,file);
 return edge.after;
}
const readFriendWaterDiaryRelease=readBeforeWaterDiaryReunion;
const friendWaterDiary=JSON.parse(readFriendWaterDiaryRelease('docs/qa/friend-water-diary-scope.json'));
assert.equal(friendWaterDiary.baseCommit,'62efe928e195d594e548b2320657fff197b67a38');
assert.deepEqual(Object.keys(friendWaterDiary.changedSource),['src/encounter-controller.js', 'src/encounter-ui.js', 'src/engine.js', 'src/game.js']);
assert.deepEqual(Object.keys(friendWaterDiary.sourceEdits),Object.keys(friendWaterDiary.changedSource));
const beforeFriendWaterDiary=new Map();
for(const [file,edge] of Object.entries(friendWaterDiary.changedSource)){
 let source=readFriendWaterDiaryRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=friendWaterDiary.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFriendWaterDiary.set(file,Buffer.from(source));
}
const readBeforeFriendWaterDiary=file=>beforeFriendWaterDiary.get(file)??readFriendWaterDiaryRelease(file);
function afterFriendWaterDiary(file,prior){
 const edge=friendWaterDiary.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readFriendWaterDiaryRelease(file)),edge.after,file);
 return edge.after;
}
const readDiaryGrowthPlayRelease=readBeforeFriendWaterDiary;
const diaryGrowthPlay=JSON.parse(readDiaryGrowthPlayRelease('docs/qa/diary-growth-play-scope.json'));
assert.equal(diaryGrowthPlay.baseCommit,'53674fc662753dcab7aad0518d657ee5d5b6b5c2');
assert.deepEqual(Object.keys(diaryGrowthPlay.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(diaryGrowthPlay.sourceEdits),Object.keys(diaryGrowthPlay.changedSource));
const beforeDiaryGrowthPlay=new Map();
for(const [file,edge] of Object.entries(diaryGrowthPlay.changedSource)){
 let source=readDiaryGrowthPlayRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=diaryGrowthPlay.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeDiaryGrowthPlay.set(file,Buffer.from(source));
}
const readBeforeDiaryGrowthPlay=file=>beforeDiaryGrowthPlay.get(file)??readDiaryGrowthPlayRelease(file);
function afterDiaryGrowthPlay(file,prior){
 const edge=diaryGrowthPlay.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readDiaryGrowthPlayRelease(file)),edge.after,file);
 return edge.after;
}
const readFriendGardenObservationRelease=readBeforeDiaryGrowthPlay;
const friendGardenObservation=JSON.parse(readFriendGardenObservationRelease('docs/qa/friend-garden-observation-scope.json'));
assert.equal(friendGardenObservation.baseCommit,'316445091a2aee1e664dc7107374fbd8f151bfe7');
assert.deepEqual(Object.keys(friendGardenObservation.changedSource),['src/encounter-controller.js','src/encounter-ui.js','src/game.js']);
assert.deepEqual(Object.keys(friendGardenObservation.sourceEdits),Object.keys(friendGardenObservation.changedSource));
const beforeFriendGardenObservation=new Map();
for(const [file,edge] of Object.entries(friendGardenObservation.changedSource)){
 let source=readFriendGardenObservationRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=friendGardenObservation.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFriendGardenObservation.set(file,Buffer.from(source));
}
const readBeforeFriendGardenObservation=file=>beforeFriendGardenObservation.get(file)??readFriendGardenObservationRelease(file);
function afterFriendGardenObservation(file,prior){
 const edge=friendGardenObservation.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readFriendGardenObservationRelease(file)),edge.after,file);
 return edge.after;
}
const readFriendVisitDiaryRelease=readBeforeFriendGardenObservation;
const friendVisitDiary=JSON.parse(readFriendVisitDiaryRelease('docs/qa/friend-visit-diary-scope.json'));
assert.equal(friendVisitDiary.baseCommit,'984252ada90ce3265ea493694a274ba9c8e343f7');
assert.deepEqual(Object.keys(friendVisitDiary.changedSource),['src/engine.js','src/game.js']);
assert.deepEqual(Object.keys(friendVisitDiary.sourceEdits),Object.keys(friendVisitDiary.changedSource));
const beforeFriendVisitDiary=new Map();
for(const [file,edge] of Object.entries(friendVisitDiary.changedSource)){
 let source=readFriendVisitDiaryRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=friendVisitDiary.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFriendVisitDiary.set(file,Buffer.from(source));
}
const readBeforeFriendVisitDiary=file=>beforeFriendVisitDiary.get(file)??readFriendVisitDiaryRelease(file);
function afterFriendVisitDiary(file,prior){
 const edge=friendVisitDiary.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readFriendVisitDiaryRelease(file)),edge.after,file);
 return edge.after;
}
const readFriendWelcomeRelease=readBeforeFriendVisitDiary;
const friendHomeWelcome=JSON.parse(readFriendWelcomeRelease('docs/qa/friend-home-welcome-scope.json'));
assert.equal(friendHomeWelcome.baseCommit,'c458bf983d9aa614a7a2f90b6938ac1bce274917');
assert.deepEqual(Object.keys(friendHomeWelcome.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(friendHomeWelcome.sourceEdits),Object.keys(friendHomeWelcome.changedSource));
const beforeFriendHomeWelcome=new Map();
for(const [file,edge] of Object.entries(friendHomeWelcome.changedSource)){
 let source=readFriendWelcomeRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=friendHomeWelcome.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFriendHomeWelcome.set(file,Buffer.from(source));
}
const readBeforeFriendHomeWelcome=file=>beforeFriendHomeWelcome.get(file)??readFriendWelcomeRelease(file);
function afterFriendHomeWelcome(file,prior){
 const edge=friendHomeWelcome.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readFriendWelcomeRelease(file)),edge.after,file);
 return edge.after;
}
const readReunionWaterRelease=readBeforeFriendHomeWelcome;
const companionReunionWater=JSON.parse(readReunionWaterRelease('docs/qa/companion-reunion-water-scope.json'));
assert.equal(companionReunionWater.baseCommit,'aecef541e6d083ae712cb4257578eb5a649cb8c9');
assert.deepEqual(Object.keys(companionReunionWater.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(companionReunionWater.sourceEdits),Object.keys(companionReunionWater.changedSource));
const beforeCompanionReunionWater=new Map();
for(const [file,edge] of Object.entries(companionReunionWater.changedSource)){
 let source=readReunionWaterRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=companionReunionWater.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeCompanionReunionWater.set(file,Buffer.from(source));
}
const readBeforeCompanionReunionWater=file=>beforeCompanionReunionWater.get(file)??readReunionWaterRelease(file);
function afterCompanionReunionWater(file,prior){
 const edge=companionReunionWater.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readReunionWaterRelease(file)),edge.after,file);
 return edge.after;
}
const readFamilyWaterRelease=readBeforeCompanionReunionWater;
const companionFamilyWater=JSON.parse(readFamilyWaterRelease('docs/qa/companion-family-water-scope.json'));
assert.equal(companionFamilyWater.baseCommit,'aa0aec05a7d14d343360c8cc9d070ef770b0f8e8');
assert.deepEqual(Object.keys(companionFamilyWater.changedSource),['src/game.js', 'src/encounter-ui.js']);
assert.deepEqual(Object.keys(companionFamilyWater.sourceEdits),Object.keys(companionFamilyWater.changedSource));
const beforeCompanionFamilyWater=new Map();
for(const [file,edge] of Object.entries(companionFamilyWater.changedSource)){
 let source=readFamilyWaterRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=companionFamilyWater.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeCompanionFamilyWater.set(file,Buffer.from(source));
}
const readBeforeCompanionFamilyWater=file=>beforeCompanionFamilyWater.get(file)??readFamilyWaterRelease(file);
function afterCompanionFamilyWater(file,prior){
 const edge=companionFamilyWater.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readFamilyWaterRelease(file)),edge.after,file);
 return edge.after;
}
const readWaterDiaryRelease=readBeforeCompanionFamilyWater;
const companionWaterDiary=JSON.parse(readWaterDiaryRelease('docs/qa/companion-water-diary-scope.json'));
assert.equal(companionWaterDiary.baseCommit,'89520dbd722f1b0183b74b89d13b15900402ad70');
assert.deepEqual(Object.keys(companionWaterDiary.changedSource),['src/engine.js', 'src/game.js', 'src/encounter-controller.js', 'src/encounter-ui.js', 'src/garden-companion-memory.js']);
assert.deepEqual(Object.keys(companionWaterDiary.sourceEdits),Object.keys(companionWaterDiary.changedSource));
const beforeCompanionWaterDiary=new Map();
for(const [file,edge] of Object.entries(companionWaterDiary.changedSource)){
 let source=readWaterDiaryRelease(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=companionWaterDiary.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeCompanionWaterDiary.set(file,Buffer.from(source));
}
const readBeforeCompanionWaterDiary=file=>beforeCompanionWaterDiary.get(file)??readWaterDiaryRelease(file);
function afterCompanionWaterDiary(file,prior){
 const edge=companionWaterDiary.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readWaterDiaryRelease(file)),edge.after,file);
 return edge.after;
}
const readReleaseSource=readBeforeCompanionWaterDiary;
const companionDuoWater=JSON.parse(readReleaseSource('docs/qa/companion-duo-water-scope.json'));
assert.equal(companionDuoWater.baseCommit,'fea65eb814c886a5df81f5b7f0c8eceb9c7ee767');
assert.deepEqual(Object.keys(companionDuoWater.changedSource),['src/game.js', 'src/encounter-controller.js', 'src/encounter-ui.js', 'src/garden-companion-memory.js']);
assert.deepEqual(Object.keys(companionDuoWater.sourceEdits),Object.keys(companionDuoWater.changedSource));
const beforeCompanionDuoWater=new Map();
for(const [file,edge] of Object.entries(companionDuoWater.changedSource)){
 let source=readReleaseSource(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=companionDuoWater.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeCompanionDuoWater.set(file,Buffer.from(source));
}
const readBeforeCompanionDuoWater=file=>beforeCompanionDuoWater.get(file)??readReleaseSource(file);
function afterCompanionDuoWater(file,prior){
 const edge=companionDuoWater.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readReleaseSource(file)),edge.after,file);
 return edge.after;
}
const readDeploymentSource=readBeforeCompanionDuoWater;
const companionWaterReturn=JSON.parse(readDeploymentSource('docs/qa/companion-water-return-scope.json'));
assert.equal(companionWaterReturn.baseCommit,'6fa416517a7bc853ea05e8bc29fd4d57eac35afb');
assert.deepEqual(Object.keys(companionWaterReturn.changedSource),['src/game.js', 'src/encounter-controller.js']);
assert.deepEqual(Object.keys(companionWaterReturn.sourceEdits),Object.keys(companionWaterReturn.changedSource));
const beforeCompanionWaterReturn=new Map();
for(const [file,edge] of Object.entries(companionWaterReturn.changedSource)){
 let source=readDeploymentSource(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=companionWaterReturn.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeCompanionWaterReturn.set(file,Buffer.from(source));
}
const readBeforeCompanionWaterReturn=file=>beforeCompanionWaterReturn.get(file)??readDeploymentSource(file);
function afterCompanionWaterReturn(file,prior){
 const edge=companionWaterReturn.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readDeploymentSource(file)),edge.after,file);
 return edge.after;
}
const readLatest=readBeforeCompanionWaterReturn;
const companionWaterObservation=JSON.parse(readLatest('docs/qa/companion-water-observation-scope.json'));
assert.equal(companionWaterObservation.baseCommit,'e93d8b9e7d6b6adcdeac549eef37733d14daa87f');
assert.deepEqual(Object.keys(companionWaterObservation.changedSource),['src/encounter-controller.js', 'src/encounter-ui.js', 'src/garden-companion-memory.js', 'src/game.js']);
assert.deepEqual(Object.keys(companionWaterObservation.sourceEdits),Object.keys(companionWaterObservation.changedSource));
const beforeCompanionWaterObservation=new Map();
for(const [file,edge] of Object.entries(companionWaterObservation.changedSource)){
 let source=readLatest(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=companionWaterObservation.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeCompanionWaterObservation.set(file,Buffer.from(source));
}
const readBeforeCompanionWaterObservation=file=>beforeCompanionWaterObservation.get(file)??readLatest(file);
function afterCompanionWaterObservation(file,prior){
 const edge=companionWaterObservation.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readLatest(file)),edge.after,file);
 return edge.after;
}
const readCurrent=readBeforeCompanionWaterObservation;
const companionReunionGesture=JSON.parse(readCurrent('docs/qa/companion-reunion-gesture-scope.json'));
assert.equal(companionReunionGesture.baseCommit,'9f9d0b18b39969029991c5a60c98c172883bc683');
assert.deepEqual(Object.keys(companionReunionGesture.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(companionReunionGesture.sourceEdits),Object.keys(companionReunionGesture.changedSource));
const beforeCompanionReunionGesture=new Map();
for(const [file,edge] of Object.entries(companionReunionGesture.changedSource)){
 let source=readCurrent(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=companionReunionGesture.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeCompanionReunionGesture.set(file,Buffer.from(source));
}
const readBeforeCompanionReunionGesture=file=>beforeCompanionReunionGesture.get(file)??readCurrent(file);
function afterCompanionReunionGesture(file,prior){
 const edge=companionReunionGesture.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readCurrent(file)),edge.after,file);
 return edge.after;
}
const companionGestureSignal=JSON.parse(readCurrent('docs/qa/companion-gesture-signal-scope.json'));
assert.equal(companionGestureSignal.baseCommit,'c6ef25e5e090b8fd548ae59f5a34a796aa8aceeb');
assert.deepEqual(Object.keys(companionGestureSignal.changedSource),['src/game.js', 'src/garden-companion-memory.js', 'src/home-care-response.js']);
assert.deepEqual(Object.keys(companionGestureSignal.sourceEdits),Object.keys(companionGestureSignal.changedSource));
const beforeCompanionGestureSignal=new Map();
for(const [file,edge] of Object.entries(companionGestureSignal.changedSource)){
 let source=readBeforeCompanionReunionGesture(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=companionGestureSignal.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeCompanionGestureSignal.set(file,Buffer.from(source));
}
const readBeforeCompanionGestureSignal=file=>beforeCompanionGestureSignal.get(file)??readBeforeCompanionReunionGesture(file);
function afterCompanionGestureSignal(file,prior){
 const edge=companionGestureSignal.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBeforeCompanionReunionGesture(file)),edge.after,file);
 return edge.after;
}
const companionFamilyDiary=JSON.parse(readCurrent('docs/qa/companion-family-diary-scope.json'));
assert.equal(companionFamilyDiary.baseCommit,'96a9ac3aec0e285e2ba06fd5ee4d15004e167b5c');
assert.deepEqual(Object.keys(companionFamilyDiary.changedSource),['src/engine.js', 'src/game.js', 'src/garden-companion-memory.js']);
assert.deepEqual(Object.keys(companionFamilyDiary.sourceEdits),Object.keys(companionFamilyDiary.changedSource));
const beforeCompanionFamilyDiary=new Map();
for(const [file,edge] of Object.entries(companionFamilyDiary.changedSource)){
 let source=readBeforeCompanionGestureSignal(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=companionFamilyDiary.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeCompanionFamilyDiary.set(file,Buffer.from(source));
}
const readBeforeCompanionFamilyDiary=file=>beforeCompanionFamilyDiary.get(file)??readBeforeCompanionGestureSignal(file);
function afterCompanionFamilyDiary(file,prior){
 const edge=companionFamilyDiary.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBeforeCompanionGestureSignal(file)),edge.after,file);
 return edge.after;
}
const companionGardenDiary=JSON.parse(readCurrent('docs/qa/companion-garden-diary-scope.json'));
assert.equal(companionGardenDiary.baseCommit,'f468dec0b4f4b0d4ce7b651aa742f0a761d1267f');
assert.deepEqual(Object.keys(companionGardenDiary.changedSource),['scripts/build.mjs', 'src/diary-paper.js', 'src/encounter-controller.js', 'src/encounter-ui.js', 'src/engine.js', 'src/game.js']);
assert.deepEqual(Object.keys(companionGardenDiary.sourceEdits),Object.keys(companionGardenDiary.changedSource));
assert.deepEqual(Object.keys(companionGardenDiary.addedSource),['src/garden-companion-memory.js']);
assert.equal(sha(readBeforeCompanionFamilyDiary('src/garden-companion-memory.js')),companionGardenDiary.addedSource['src/garden-companion-memory.js']);
const beforeCompanionGardenDiary=new Map();
for(const [file,edge] of Object.entries(companionGardenDiary.changedSource)){
 let source=readBeforeCompanionFamilyDiary(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=companionGardenDiary.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeCompanionGardenDiary.set(file,Buffer.from(source));
}
const readBeforeCompanionGardenDiary=file=>beforeCompanionGardenDiary.get(file)??readBeforeCompanionFamilyDiary(file);
function afterCompanionGardenDiary(file,prior){
 const edge=companionGardenDiary.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBeforeCompanionFamilyDiary(file)),edge.after,file);
 return edge.after;
}
const firstGardenCompanion=JSON.parse(readCurrent('docs/qa/first-garden-companion-scope.json'));
assert.equal(firstGardenCompanion.baseCommit,'3bde27ca10b9c6c87cf00c27f17696fe6b12da67');
assert.deepEqual(Object.keys(firstGardenCompanion.changedSource),['src/encounter-controller.js', 'src/encounter-ui.js', 'src/encounters.js', 'src/game.js']);
assert.deepEqual(Object.keys(firstGardenCompanion.sourceEdits),Object.keys(firstGardenCompanion.changedSource));
const beforeFirstGardenCompanion=new Map();
for(const [file,edge] of Object.entries(firstGardenCompanion.changedSource)){
 let source=readBeforeCompanionGardenDiary(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=firstGardenCompanion.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFirstGardenCompanion.set(file,Buffer.from(source));
}
const readBeforeFirstGardenCompanion=file=>beforeFirstGardenCompanion.get(file)??readBeforeCompanionGardenDiary(file);
function afterFirstGardenCompanion(file,prior){
 const edge=firstGardenCompanion.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBeforeCompanionGardenDiary(file)),edge.after,file);
 return edge.after;
}
const firstCareFavorite=JSON.parse(readCurrent('docs/qa/first-care-favorite-scope.json'));
assert.equal(firstCareFavorite.baseCommit,'13aef0077eb35fc8e12e888d0da28e2d821ee900');
assert.deepEqual(Object.keys(firstCareFavorite.changedSource),['src/first-care-guide.js', 'src/game.js', 'src/home-care-response.js']);
assert.deepEqual(Object.keys(firstCareFavorite.sourceEdits),Object.keys(firstCareFavorite.changedSource));
const beforeFirstCareFavorite=new Map();
for(const [file,edge] of Object.entries(firstCareFavorite.changedSource)){
 let source=readBeforeFirstGardenCompanion(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=firstCareFavorite.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFirstCareFavorite.set(file,Buffer.from(source));
}
const readBeforeFirstCareFavorite=file=>beforeFirstCareFavorite.get(file)??readBeforeFirstGardenCompanion(file);
function afterFirstCareFavorite(file,prior){
 const edge=firstCareFavorite.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBeforeFirstGardenCompanion(file)),edge.after,file);
 return edge.after;
}
const homeFamilyExchange=JSON.parse(readCurrent('docs/qa/home-family-exchange-scope.json'));
assert.equal(homeFamilyExchange.baseCommit,'401562bab4741f9ce1f98bb8181f9a85466e4576');
assert.deepEqual(Object.keys(homeFamilyExchange.changedSource),['src/encounter-controller.js', 'src/game.js', 'src/garden-expedition-ui.js']);
assert.deepEqual(Object.keys(homeFamilyExchange.sourceEdits),Object.keys(homeFamilyExchange.changedSource));
const beforeHomeFamilyExchange=new Map();
for(const [file,edge] of Object.entries(homeFamilyExchange.changedSource)){
 let source=readBeforeFirstCareFavorite(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=homeFamilyExchange.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeHomeFamilyExchange.set(file,Buffer.from(source));
}
const readBeforeHomeFamilyExchange=file=>beforeHomeFamilyExchange.get(file)??readBeforeFirstCareFavorite(file);
function afterHomeFamilyExchange(file,prior){
 const edge=homeFamilyExchange.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBeforeFirstCareFavorite(file)),edge.after,file);
 return edge.after;
}
const gardenFamilyExchange=JSON.parse(readCurrent('docs/qa/garden-family-exchange-scope.json'));
assert.equal(gardenFamilyExchange.baseCommit,'362adde883b0e3ec69b9b9d6bf0fbe5a5f863cae');
assert.deepEqual(Object.keys(gardenFamilyExchange.changedSource),['src/encounter-controller.js', 'src/garden-expedition-ui.js']);
assert.deepEqual(Object.keys(gardenFamilyExchange.sourceEdits),Object.keys(gardenFamilyExchange.changedSource));
const beforeGardenFamilyExchange=new Map();
for(const [file,edge] of Object.entries(gardenFamilyExchange.changedSource)){
 let source=readBeforeHomeFamilyExchange(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=gardenFamilyExchange.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeGardenFamilyExchange.set(file,Buffer.from(source));
}
const readBeforeGardenFamilyExchange=file=>beforeGardenFamilyExchange.get(file)??readBeforeHomeFamilyExchange(file);
function afterGardenFamilyExchange(file,prior){
 const edge=gardenFamilyExchange.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBeforeHomeFamilyExchange(file)),edge.after,file);
 return edge.after;
}
const reunionFamilyMemory=JSON.parse(readCurrent('docs/qa/reunion-family-memory-scope.json'));
assert.equal(reunionFamilyMemory.baseCommit,'edb738e5d912242d1f2e063ccfe27e946549ff8d');
assert.deepEqual(Object.keys(reunionFamilyMemory.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(reunionFamilyMemory.sourceEdits),Object.keys(reunionFamilyMemory.changedSource));
const beforeReunionFamilyMemory=new Map();
for(const [file,edge] of Object.entries(reunionFamilyMemory.changedSource)){
 let source=readBeforeGardenFamilyExchange(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=reunionFamilyMemory.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeReunionFamilyMemory.set(file,Buffer.from(source));
}
const readBeforeReunionFamilyMemory=file=>beforeReunionFamilyMemory.get(file)??readBeforeGardenFamilyExchange(file);
function afterReunionFamilyMemory(file,prior){
 const edge=reunionFamilyMemory.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBeforeGardenFamilyExchange(file)),edge.after,file);
 return edge.after;
}
const familyGuideSiblings=JSON.parse(readCurrent('docs/qa/family-guide-siblings-scope.json'));
assert.equal(familyGuideSiblings.baseCommit,'74df909aaf4c46d25d3f948a4606bdd79c881f3e');
assert.deepEqual(Object.keys(familyGuideSiblings.changedSource),['src/encounter-controller.js', 'src/garden-expedition-ui.js']);
assert.deepEqual(Object.keys(familyGuideSiblings.sourceEdits),Object.keys(familyGuideSiblings.changedSource));
const beforeFamilyGuideSiblings=new Map();
for(const [file,edge] of Object.entries(familyGuideSiblings.changedSource)){
 let source=readBeforeReunionFamilyMemory(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=familyGuideSiblings.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFamilyGuideSiblings.set(file,Buffer.from(source));
}
const readBeforeFamilyGuideSiblings=file=>beforeFamilyGuideSiblings.get(file)??readBeforeReunionFamilyMemory(file);
function afterFamilyGuideSiblings(file,prior){
 const edge=familyGuideSiblings.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBeforeReunionFamilyMemory(file)),edge.after,file);
 return edge.after;
}
const familyGuideGesture=JSON.parse(readCurrent('docs/qa/family-guide-gesture-scope.json'));
assert.equal(familyGuideGesture.baseCommit,'7bd4d341355aa25d3b10573368df45a4d43160c3');
assert.deepEqual(Object.keys(familyGuideGesture.changedSource),['src/garden-expedition-ui.js']);
assert.deepEqual(Object.keys(familyGuideGesture.sourceEdits),Object.keys(familyGuideGesture.changedSource));
const beforeFamilyGuideGesture=new Map();
for(const [file,edge] of Object.entries(familyGuideGesture.changedSource)){
 let source=readBeforeFamilyGuideSiblings(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=familyGuideGesture.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFamilyGuideGesture.set(file,Buffer.from(source));
}
const readBeforeFamilyGuideGesture=file=>beforeFamilyGuideGesture.get(file)??readBeforeFamilyGuideSiblings(file);
function afterFamilyGuideGesture(file,prior){
 const edge=familyGuideGesture.changedSource[file];
 if(!edge)return afterCompanionReunionGesture(file,afterCompanionGestureSignal(file,afterCompanionFamilyDiary(file,afterCompanionGardenDiary(file,afterFirstGardenCompanion(file,afterFirstCareFavorite(file,afterHomeFamilyExchange(file,afterGardenFamilyExchange(file,afterReunionFamilyMemory(file,afterFamilyGuideSiblings(file,prior))))))))));
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBeforeFamilyGuideSiblings(file)),edge.after,file);
 return afterCompanionReunionGesture(file,afterCompanionGestureSignal(file,afterCompanionFamilyDiary(file,afterCompanionGardenDiary(file,afterFirstGardenCompanion(file,afterFirstCareFavorite(file,afterHomeFamilyExchange(file,afterGardenFamilyExchange(file,afterReunionFamilyMemory(file,afterFamilyGuideSiblings(file,edge.after))))))))));
}
const diaryFamilyHandoff=JSON.parse(readCurrent('docs/qa/diary-family-handoff-scope.json'));
assert.equal(diaryFamilyHandoff.baseCommit,'6f0604514ecf208988a77032daa3812075a55936');
assert.deepEqual(Object.keys(diaryFamilyHandoff.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(diaryFamilyHandoff.sourceEdits),Object.keys(diaryFamilyHandoff.changedSource));
const beforeDiaryFamilyHandoff=new Map();
for(const [file,edge] of Object.entries(diaryFamilyHandoff.changedSource)){
 let source=readBeforeFamilyGuideGesture(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=diaryFamilyHandoff.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeDiaryFamilyHandoff.set(file,Buffer.from(source));
}
const readBeforeDiaryFamilyHandoff=file=>beforeDiaryFamilyHandoff.get(file)??readBeforeFamilyGuideGesture(file);
function afterDiaryFamilyHandoff(file,prior){
 const edge=diaryFamilyHandoff.changedSource[file];
 if(!edge)return afterFamilyGuideGesture(file,prior);
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBeforeFamilyGuideGesture(file)),edge.after,file);
 return afterFamilyGuideGesture(file,edge.after);
}
const familyGuideMemoryChoice=JSON.parse(readCurrent('docs/qa/family-guide-memory-choice-scope.json'));
assert.equal(familyGuideMemoryChoice.baseCommit,'37a893f29e808181b3332404b76bac0e2be1597e');
assert.deepEqual(Object.keys(familyGuideMemoryChoice.changedSource),['src/encounter-controller.js', 'src/garden-expedition-ui.js']);
assert.deepEqual(Object.keys(familyGuideMemoryChoice.sourceEdits),Object.keys(familyGuideMemoryChoice.changedSource));
const beforeFamilyGuideMemoryChoice=new Map();
for(const [file,edge] of Object.entries(familyGuideMemoryChoice.changedSource)){
 let source=readBeforeDiaryFamilyHandoff(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=familyGuideMemoryChoice.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFamilyGuideMemoryChoice.set(file,Buffer.from(source));
}
const readBeforeFamilyGuideMemoryChoice=file=>beforeFamilyGuideMemoryChoice.get(file)??readBeforeDiaryFamilyHandoff(file);
function afterFamilyGuideMemoryChoice(file,prior){
 const edge=familyGuideMemoryChoice.changedSource[file];
 if(!edge)return afterDiaryFamilyHandoff(file,prior);
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBeforeDiaryFamilyHandoff(file)),edge.after,file);
 return afterDiaryFamilyHandoff(file,edge.after);
}
const diaryDiscoveryShare=JSON.parse(readCurrent('docs/qa/diary-discovery-share-scope.json'));
assert.equal(diaryDiscoveryShare.baseCommit,'9223aacde017eb8dba7c84d71b0db5d1e5b40d20');
assert.deepEqual(Object.keys(diaryDiscoveryShare.changedSource),['src/game.js', 'src/garden-expedition-ui.js']);
assert.deepEqual(Object.keys(diaryDiscoveryShare.sourceEdits),Object.keys(diaryDiscoveryShare.changedSource));
const beforeDiaryDiscoveryShare=new Map();
for(const [file,edge] of Object.entries(diaryDiscoveryShare.changedSource)){
 let source=readBeforeFamilyGuideMemoryChoice(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=diaryDiscoveryShare.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeDiaryDiscoveryShare.set(file,Buffer.from(source));
}
const readBeforeDiaryDiscoveryShare=file=>beforeDiaryDiscoveryShare.get(file)??readBeforeFamilyGuideMemoryChoice(file);
function afterDiaryDiscoveryShare(file,prior){
 const edge=diaryDiscoveryShare.changedSource[file];
 if(!edge)return afterFamilyGuideMemoryChoice(file,prior);
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBeforeFamilyGuideMemoryChoice(file)),edge.after,file);
 return afterFamilyGuideMemoryChoice(file,edge.after);
}
const familyGardenGuide=JSON.parse(readCurrent('docs/qa/family-garden-guide-scope.json'));
assert.equal(familyGardenGuide.baseCommit,'6090fcb40a5aed5b38af6157fe4a4e6c53af4ada');
assert.deepEqual(Object.keys(familyGardenGuide.changedSource),['src/encounter-controller.js', 'src/encounter-ui.js', 'src/garden-expedition-ui.js', 'src/garden-bird-motion.js']);
assert.deepEqual(Object.keys(familyGardenGuide.sourceEdits),Object.keys(familyGardenGuide.changedSource));
const beforeFamilyGardenGuide=new Map();
for(const [file,edge] of Object.entries(familyGardenGuide.changedSource)){
 let source=readBeforeDiaryDiscoveryShare(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=familyGardenGuide.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFamilyGardenGuide.set(file,Buffer.from(source));
}
const readBeforeFamilyGardenGuide=file=>beforeFamilyGardenGuide.get(file)??readBeforeDiaryDiscoveryShare(file);
function afterFamilyGardenGuide(file,prior){
 const edge=familyGardenGuide.changedSource[file];
 if(!edge)return afterDiaryDiscoveryShare(file,prior);
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBeforeDiaryDiscoveryShare(file)),edge.after,file);
 return afterDiaryDiscoveryShare(file,edge.after);
}
const memoryGardenExchange=JSON.parse(readCurrent('docs/qa/memory-garden-exchange-scope.json'));
assert.equal(memoryGardenExchange.baseCommit,'2ec02548301643af957c2426e0774fb616a514d2');
assert.deepEqual(Object.keys(memoryGardenExchange.changedSource),['src/game.js', 'src/home-care-response.js', 'src/garden-expedition-ui.js']);
assert.deepEqual(Object.keys(memoryGardenExchange.sourceEdits),Object.keys(memoryGardenExchange.changedSource));
const beforeMemoryGardenExchange=new Map();
for(const [file,edge] of Object.entries(memoryGardenExchange.changedSource)){
 let source=readBeforeFamilyGardenGuide(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=memoryGardenExchange.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeMemoryGardenExchange.set(file,Buffer.from(source));
}
const readBeforeMemoryGardenExchange=file=>beforeMemoryGardenExchange.get(file)??readBeforeFamilyGardenGuide(file);
function afterMemoryGardenExchange(file,prior){
 const edge=memoryGardenExchange.changedSource[file];
 if(!edge)return afterFamilyGardenGuide(file,prior);
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBeforeFamilyGardenGuide(file)),edge.after,file);
 return afterFamilyGardenGuide(file,edge.after);
}
const memoryGardenVisit=JSON.parse(readCurrent('docs/qa/memory-garden-visit-scope.json'));
assert.equal(memoryGardenVisit.baseCommit,'5b0682b841f05d61cac33cdeae562b5918467982');
assert.deepEqual(Object.keys(memoryGardenVisit.changedSource),['src/game.js', 'src/home-care-response.js', 'src/garden-expedition-ui.js']);
assert.deepEqual(Object.keys(memoryGardenVisit.sourceEdits),Object.keys(memoryGardenVisit.changedSource));
const beforeMemoryGardenVisit=new Map();
for(const [file,edge] of Object.entries(memoryGardenVisit.changedSource)){
 let source=readBeforeMemoryGardenExchange(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=memoryGardenVisit.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeMemoryGardenVisit.set(file,Buffer.from(source));
}
const readBeforeMemoryGardenVisit=file=>beforeMemoryGardenVisit.get(file)??readBeforeMemoryGardenExchange(file);
function afterMemoryGardenVisit(file,prior){
 const edge=memoryGardenVisit.changedSource[file];
 if(!edge)return afterMemoryGardenExchange(file,prior);
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBeforeMemoryGardenExchange(file)),edge.after,file);
 return afterMemoryGardenExchange(file,edge.after);
}
const roomMotionSettle=JSON.parse(readCurrent('docs/qa/room-motion-settle-scope.json'));
assert.equal(roomMotionSettle.baseCommit,'172fe5a2e73ccb23df962037d667879c72114b5f');
assert.deepEqual(Object.keys(roomMotionSettle.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(roomMotionSettle.sourceEdits),Object.keys(roomMotionSettle.changedSource));
const beforeRoomMotionSettle=new Map();
for(const [file,edge] of Object.entries(roomMotionSettle.changedSource)){
 let source=readBeforeMemoryGardenVisit(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=roomMotionSettle.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeRoomMotionSettle.set(file,Buffer.from(source));
}
const readBeforeRoomMotionSettle=file=>beforeRoomMotionSettle.get(file)??readBeforeMemoryGardenVisit(file);
function afterRoomMotionSettle(file,prior){
 const edge=roomMotionSettle.changedSource[file];
 if(!edge)return afterMemoryGardenVisit(file,prior);
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBeforeMemoryGardenVisit(file)),edge.after,file);
 return afterMemoryGardenVisit(file,edge.after);
}
const familyMemorySignal=JSON.parse(readCurrent('docs/qa/family-memory-signal-scope.json'));
assert.equal(familyMemorySignal.baseCommit,'014d041632caaaa92e077a6238da888e3cf86093');
assert.deepEqual(Object.keys(familyMemorySignal.changedSource),['src/game.js','src/home-care-response.js']);
assert.deepEqual(Object.keys(familyMemorySignal.sourceEdits),Object.keys(familyMemorySignal.changedSource));
const beforeFamilyMemorySignal=new Map();
for(const [file,edge] of Object.entries(familyMemorySignal.changedSource)){
 let source=readBeforeRoomMotionSettle(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=familyMemorySignal.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFamilyMemorySignal.set(file,Buffer.from(source));
}
const readBeforeFamilyMemorySignal=file=>beforeFamilyMemorySignal.get(file)??readBeforeRoomMotionSettle(file);
function afterFamilyMemorySignal(file,prior){
 const edge=familyMemorySignal.changedSource[file];
 if(!edge)return afterRoomMotionSettle(file,prior);
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBeforeRoomMotionSettle(file)),edge.after,file);
 return afterRoomMotionSettle(file,edge.after);
}
const homeMemorySignal=JSON.parse(readCurrent('docs/qa/home-memory-signal-scope.json'));
assert.equal(homeMemorySignal.baseCommit,'7fb90498711419c30bc258eecce162e35c9b1a11');
assert.deepEqual(Object.keys(homeMemorySignal.changedSource),['src/game.js','src/home-care-response.js']);
assert.deepEqual(Object.keys(homeMemorySignal.sourceEdits),Object.keys(homeMemorySignal.changedSource));
const beforeHomeMemorySignal=new Map();
for(const [file,edge] of Object.entries(homeMemorySignal.changedSource)){
 let source=readBeforeFamilyMemorySignal(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=homeMemorySignal.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeHomeMemorySignal.set(file,Buffer.from(source));
}
const readBeforeHomeMemorySignal=file=>beforeHomeMemorySignal.get(file)??readBeforeFamilyMemorySignal(file);
function afterHomeMemorySignal(file,prior){
 const edge=homeMemorySignal.changedSource[file];
 if(!edge)return afterFamilyMemorySignal(file,prior);
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBeforeFamilyMemorySignal(file)),edge.after,file);
 return afterFamilyMemorySignal(file,edge.after);
}
const welcomeVisit=JSON.parse(readCurrent('docs/qa/welcome-bird-visit-scope.json'));
assert.equal(welcomeVisit.baseCommit,'6f9318676bb27da9faa84e24614995db47c725b3');
const welcomeVisitFile='src/game.js';
assert.deepEqual(Object.keys(welcomeVisit.changedSource),[welcomeVisitFile]);
assert.deepEqual(Object.keys(welcomeVisit.sourceEdits),[welcomeVisitFile]);
const welcomeVisitEdge=welcomeVisit.changedSource[welcomeVisitFile];
assert.equal(sha(readBeforeHomeMemorySignal(welcomeVisitFile)),welcomeVisitEdge.after);
const beforeWelcomeVisit=(()=>{
 let source=readBeforeHomeMemorySignal(welcomeVisitFile).toString('utf8');
 const edits=welcomeVisit.sourceEdits[welcomeVisitFile];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),welcomeVisitEdge.before);
 return Buffer.from(source);
})();
const readBeforeWelcomeVisit=file=>file===welcomeVisitFile?beforeWelcomeVisit:readBeforeHomeMemorySignal(file);
const firstCareSignal=JSON.parse(readCurrent('docs/qa/first-care-signal-scope.json'));
assert.equal(firstCareSignal.baseCommit,'6a40d7f8b27c973c13cf301e580d1a127d507da2');
assert.deepEqual(Object.keys(firstCareSignal.changedSource),['src/home-care-response.js','src/first-care-guide.js','src/game.js']);
assert.deepEqual(Object.keys(firstCareSignal.sourceEdits),Object.keys(firstCareSignal.changedSource));
const beforeFirstCareSignal=new Map();
for(const [file,edge] of Object.entries(firstCareSignal.changedSource)){
 let source=readBeforeWelcomeVisit(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 const edits=firstCareSignal.sourceEdits[file];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFirstCareSignal.set(file,source);
}
const readBeforeFirstCareSignal=file=>beforeFirstCareSignal.get(file)??readBeforeWelcomeVisit(file);
function afterFirstCareSignal(file,prior){
 const edge=firstCareSignal.changedSource[file];
 if(!edge)return afterHomeMemorySignal(file,prior);
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBeforeWelcomeVisit(file)),edge.after,file);
 if(file!==welcomeVisitFile)return afterHomeMemorySignal(file,edge.after);
 assert.equal(welcomeVisitEdge.before,edge.after,file);
 assert.equal(sha(readBeforeHomeMemorySignal(file)),welcomeVisitEdge.after,file);
 return afterHomeMemorySignal(file,welcomeVisitEdge.after);
}
const discoveryPlay=JSON.parse(readCurrent('docs/qa/garden-discovery-play-scope.json'));
assert.equal(discoveryPlay.baseCommit,'cab23207738fb27b6bd0e20f9dd06e3a8e274b08');
const discoveryPlayFile='src/garden-expedition-ui.js';
assert.deepEqual(Object.keys(discoveryPlay.changedSource),[discoveryPlayFile]);
assert.deepEqual(Object.keys(discoveryPlay.sourceEdits),[discoveryPlayFile]);
const discoveryPlayEdge=discoveryPlay.changedSource[discoveryPlayFile];
assert.equal(sha(readBeforeMemoryGardenVisit(discoveryPlayFile)),discoveryPlayEdge.after);
const beforeDiscoveryPlay=(()=>{
 let source=readBeforeMemoryGardenVisit(discoveryPlayFile).toString('utf8');
 const edits=discoveryPlay.sourceEdits[discoveryPlayFile];
 assert.ok(edits.length);
 for(const edit of [...edits].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),discoveryPlayEdge.before);
 return Buffer.from(source);
})();
const readBeforeDiscoveryPlay=file=>file===discoveryPlayFile?beforeDiscoveryPlay:readBeforeFirstCareSignal(file);
const familySignal=JSON.parse(readCurrent('docs/qa/room-family-signal-scope.json'));
assert.equal(familySignal.baseCommit,'3ff64dddab4191f41e77cd00dc1623cf6f38a335');
assert.deepEqual(Object.keys(familySignal.changedSource),['src/home-care-response.js','src/game.js']);
assert.deepEqual(Object.keys(familySignal.sourceEdits),Object.keys(familySignal.changedSource));
const beforeFamilySignal=new Map();
for(const [file,edge] of Object.entries(familySignal.changedSource)){
 let source=readBeforeFirstCareSignal(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 assert.ok(familySignal.sourceEdits[file].length);
 for(const edit of [...familySignal.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeFamilySignal.set(file,source);
}
const readBeforeFamilySignal=file=>beforeFamilySignal.has(file)?Buffer.from(beforeFamilySignal.get(file)):readBeforeDiscoveryPlay(file);
const birdSignal=JSON.parse(readCurrent('docs/qa/room-bird-signal-scope.json'));
assert.equal(birdSignal.baseCommit,'8a652a132163aaf9718ef323ec6b0f7c7ef4241e');
assert.deepEqual(Object.keys(birdSignal.changedSource),["src/home-care-response.js","src/game.js"]);
assert.deepEqual(Object.keys(birdSignal.sourceEdits),Object.keys(birdSignal.changedSource));
const beforeBirdSignal=new Map();
for(const [file,edge] of Object.entries(birdSignal.changedSource)){
 let source=readBeforeFamilySignal(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 assert.ok(birdSignal.sourceEdits[file].length);
 for(const edit of [...birdSignal.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeBirdSignal.set(file,source);
}
const readBeforeBirdSignal=file=>beforeBirdSignal.has(file)?Buffer.from(beforeBirdSignal.get(file)):readBeforeDiscoveryPlay(file);
function afterBirdSignal(file,prior){
 const edge=birdSignal.changedSource[file];
 if(edge){
  assert.equal(edge.before,prior,file);
  assert.equal(sha(readBeforeFamilySignal(file)),edge.after,file);
 }
 const reviewed=familySignal.changedSource[file];
 const latest=edge?.after??prior;
 if(reviewed){
  assert.equal(reviewed.before,latest,file);
  assert.equal(sha(readBeforeDiscoveryPlay(file)),reviewed.after,file);
 }
 const previous=reviewed?.after??latest;
 if(file!==discoveryPlayFile)return afterFirstCareSignal(file,previous);
 assert.equal(discoveryPlayEdge.before,previous,file);
 assert.equal(sha(readBeforeMemoryGardenVisit(file)),discoveryPlayEdge.after,file);
 return afterFirstCareSignal(file,discoveryPlayEdge.after);
}
const toyInterest=JSON.parse(readBeforeBirdSignal('docs/qa/room-toy-interest-scope.json'));
assert.equal(toyInterest.baseCommit,'8aa5b7bcdaf481f598aeddde12986a160a479b10');
assert.deepEqual(Object.keys(toyInterest.changedSource),["src/home-care-response.js","src/home-autonomy.js","src/game.js"]);
assert.deepEqual(Object.keys(toyInterest.sourceEdits),Object.keys(toyInterest.changedSource));
const beforeToyInterest=new Map();
for(const [file,edge] of Object.entries(toyInterest.changedSource)){
 let source=readBeforeBirdSignal(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 assert.ok(toyInterest.sourceEdits[file].length);
 for(const edit of [...toyInterest.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeToyInterest.set(file,source);
}
const readBeforeToyInterest=file=>beforeToyInterest.has(file)?Buffer.from(beforeToyInterest.get(file)):readBeforeBirdSignal(file);
function afterToyInterest(file,prior){
 const edge=toyInterest.changedSource[file];
 if(!edge)return afterBirdSignal(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeBirdSignal(file)),edge.after,file);
 return afterBirdSignal(file,edge.after);
}
const artGazeInvitation=JSON.parse(readBeforeToyInterest('docs/qa/room-art-gaze-invitation-scope.json'));
assert.equal(artGazeInvitation.baseCommit,'7b2852b090cf16a5b1172b0ec49433ec5420a314');
assert.deepEqual(Object.keys(artGazeInvitation.changedSource),["src/home-care-response.js","src/game.js"]);
assert.deepEqual(Object.keys(artGazeInvitation.sourceEdits),Object.keys(artGazeInvitation.changedSource));
const beforeArtGazeInvitation=new Map();
for(const [file,edge] of Object.entries(artGazeInvitation.changedSource)){
 let source=readBeforeToyInterest(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 assert.ok(artGazeInvitation.sourceEdits[file].length);
 for(const edit of [...artGazeInvitation.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeArtGazeInvitation.set(file,source);
}
const readBeforeArtGazeInvitation=file=>beforeArtGazeInvitation.has(file)?Buffer.from(beforeArtGazeInvitation.get(file)):readBeforeToyInterest(file);
function afterArtGazeInvitation(file,prior){
 const edge=artGazeInvitation.changedSource[file];
 if(!edge)return afterToyInterest(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeToyInterest(file)),edge.after,file);
 return afterToyInterest(file,edge.after);
}
const artGestureReplay=JSON.parse(readBeforeArtGazeInvitation('docs/qa/room-art-gesture-replay-scope.json'));
assert.equal(artGestureReplay.baseCommit,'39c6d8674dd6be6fb26ed66ecc9026ccea61e46f');
assert.deepEqual(Object.keys(artGestureReplay.changedSource),["src/home-care-response.js","src/game.js","src/diary-paper.js"]);
assert.deepEqual(Object.keys(artGestureReplay.sourceEdits),Object.keys(artGestureReplay.changedSource));
const beforeArtGestureReplay=new Map();
for(const [file,edge] of Object.entries(artGestureReplay.changedSource)){
 let source=readBeforeArtGazeInvitation(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 assert.ok(artGestureReplay.sourceEdits[file].length);
 for(const edit of [...artGestureReplay.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeArtGestureReplay.set(file,source);
}
const readBeforeArtGestureReplay=file=>beforeArtGestureReplay.has(file)?Buffer.from(beforeArtGestureReplay.get(file)):readBeforeArtGazeInvitation(file);
function afterArtGestureReplay(file,prior){
 const edge=artGestureReplay.changedSource[file];
 if(!edge)return afterArtGazeInvitation(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeArtGazeInvitation(file)),edge.after,file);
 return afterArtGazeInvitation(file,edge.after);
}
const artGestureDiary=JSON.parse(readCurrent('docs/qa/room-art-gesture-diary-scope.json'));
assert.equal(artGestureDiary.baseCommit,'50fdeac121e2592de9dba0a0f9b70268da1c3b5d');
assert.deepEqual(Object.keys(artGestureDiary.changedSource),["src/engine.js","src/home-care-response.js","src/game.js","src/diary-paper.js"]);
assert.deepEqual(Object.keys(artGestureDiary.sourceEdits),Object.keys(artGestureDiary.changedSource));
const beforeArtGestureDiary=new Map();
for(const [file,edge] of Object.entries(artGestureDiary.changedSource)){
 let source=readBeforeArtGestureReplay(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 assert.ok(artGestureDiary.sourceEdits[file].length);
 for(const edit of [...artGestureDiary.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeArtGestureDiary.set(file,source);
}
const readBeforeArtGestureDiary=file=>beforeArtGestureDiary.has(file)?Buffer.from(beforeArtGestureDiary.get(file)):readBeforeArtGestureReplay(file);
function afterArtGestureDiary(file,prior){
 const edge=artGestureDiary.changedSource[file];
 if(!edge)return afterArtGestureReplay(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeArtGestureReplay(file)),edge.after,file);
 return afterArtGestureReplay(file,edge.after);
}
const soloArtComparison=JSON.parse(readCurrent('docs/qa/room-art-solo-compare-scope.json'));
assert.equal(soloArtComparison.baseCommit,'b62e7ffc70b2048f91e7b3f3d1a5025def4b9bed');
assert.deepEqual(Object.keys(soloArtComparison.changedSource),["src/home-care-response.js","src/game.js"]);
assert.deepEqual(Object.keys(soloArtComparison.sourceEdits),Object.keys(soloArtComparison.changedSource));
const beforeSoloArtComparison=new Map();
for(const [file,edge] of Object.entries(soloArtComparison.changedSource)){
 let source=readBeforeArtGestureDiary(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 assert.ok(soloArtComparison.sourceEdits[file].length);
 for(const edit of [...soloArtComparison.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeSoloArtComparison.set(file,source);
}
const readBeforeSoloArtComparison=file=>beforeSoloArtComparison.has(file)?Buffer.from(beforeSoloArtComparison.get(file)):readBeforeArtGestureDiary(file);
function afterSoloArtComparison(file,prior){
 const edge=soloArtComparison.changedSource[file];
 if(!edge)return afterArtGestureDiary(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeArtGestureDiary(file)),edge.after,file);
 return afterArtGestureDiary(file,edge.after);
}
const artComparison=JSON.parse(readCurrent('docs/qa/room-art-compare-scope.json'));
assert.equal(artComparison.baseCommit,'d5c0226346c6f0560500670b6d008a96addaecbe');
assert.deepEqual(Object.keys(artComparison.changedSource),["src/home-care-response.js","src/game.js"]);
assert.deepEqual(Object.keys(artComparison.sourceEdits),Object.keys(artComparison.changedSource));
const beforeArtComparison=new Map();
for(const [file,edge] of Object.entries(artComparison.changedSource)){
 let source=readBeforeSoloArtComparison(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 assert.ok(artComparison.sourceEdits[file].length);
 for(const edit of [...artComparison.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeArtComparison.set(file,source);
}
const readBeforeArtComparison=file=>beforeArtComparison.has(file)?Buffer.from(beforeArtComparison.get(file)):readBeforeSoloArtComparison(file);
function afterArtComparison(file,prior){
 const edge=artComparison.changedSource[file];
 if(!edge)return afterSoloArtComparison(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeSoloArtComparison(file)),edge.after,file);
 return afterSoloArtComparison(file,edge.after);
}
const secondObservation=JSON.parse(readCurrent('docs/qa/garden-second-observation-scope.json'));
assert.equal(secondObservation.baseCommit,'75e89970296a9d719df16d391d710e7148f6a483');
assert.deepEqual(Object.keys(secondObservation.changedSource),["src/garden-expedition-ui.js","src/encounter-controller.js"]);
assert.deepEqual(Object.keys(secondObservation.sourceEdits),Object.keys(secondObservation.changedSource));
const beforeSecondObservation=new Map();
for(const [file,edge] of Object.entries(secondObservation.changedSource)){
 const current=readBeforeArtComparison(file).toString('utf8');
 assert.equal(sha(current),edge.after,file);
 const [edit,...extra]=secondObservation.sourceEdits[file];
 assert.ok(edit.before&&edit.after&&edit.before!==edit.after&&!extra.length);
 assert.equal(current.split(edit.after).length,2,file);
 const previous=current.replace(edit.after,()=>edit.before);
 assert.equal(sha(previous),edge.before,file);
 beforeSecondObservation.set(file,previous);
}
const readBeforeSecondObservation=file=>beforeSecondObservation.has(file)?Buffer.from(beforeSecondObservation.get(file)):readBeforeArtComparison(file);
function afterSecondObservation(file,prior){
 const edge=secondObservation.changedSource[file];
 if(!edge)return afterArtComparison(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeArtComparison(file)),edge.after,file);
 return afterArtComparison(file,edge.after);
}
// The garden revisit edge keeps the first discovery intact while adding the
// other actual observation. Verify current and reversible previous bytes.
const gardenRevisit=JSON.parse(readCurrent('docs/qa/garden-revisit-scope.json'));
assert.equal(gardenRevisit.baseCommit,'b5e3ac890154d39a89c46dfc2ab38cfda689ac01');
assert.deepEqual(Object.keys(gardenRevisit.changedSource),['src/garden-expedition.js','src/garden-expedition-ui.js','src/encounter-controller.js','src/engine.js']);
assert.deepEqual(Object.keys(gardenRevisit.sourceEdits),Object.keys(gardenRevisit.changedSource));
const beforeGardenRevisit=new Map();
for(const [file,edge] of Object.entries(gardenRevisit.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);assert.notEqual(edge.before,edge.after,file);
 let source=readBeforeSecondObservation(file).toString('utf8');assert.equal(sha(source),edge.after,file);
 for(const edit of [...gardenRevisit.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);beforeGardenRevisit.set(file,source);
}
const readBeforeGardenRevisit=file=>beforeGardenRevisit.has(file)?Buffer.from(beforeGardenRevisit.get(file)):readBeforeSecondObservation(file);
function afterGardenRevisit(file,prior){
 const edge=gardenRevisit.changedSource[file];if(!edge)return afterSecondObservation(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeSecondObservation(file)),edge.after,file);return afterSecondObservation(file,edge.after);
}
// The room art bonds edge preserves earlier artwork and family memories. Verify both
// actual runtime and reversible old bytes, leaving every older digest intact.
const artBonds=JSON.parse(readCurrent('docs/qa/room-art-bonds-scope.json'));
assert.equal(artBonds.baseCommit,'70082b22c5b1ae5e2f38d52ff9a73614d8811bd6');
assert.deepEqual(Object.keys(artBonds.changedSource),['src/game.js', 'src/home-care-response.js', 'src/studio.js', 'src/room-art.js']);
assert.deepEqual(Object.keys(artBonds.sourceEdits),Object.keys(artBonds.changedSource));
const beforeArtBonds=new Map();
for(const [file,edge] of Object.entries(artBonds.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);assert.notEqual(edge.before,edge.after,file);
 let source=readBeforeGardenRevisit(file).toString('utf8');assert.equal(sha(source),edge.after,file);
 for(const edit of [...artBonds.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);beforeArtBonds.set(file,source);
}
const readBeforeArtBonds=file=>beforeArtBonds.has(file)?Buffer.from(beforeArtBonds.get(file)):readBeforeGardenRevisit(file);
function afterArtBonds(file,prior){
 const edge=artBonds.changedSource[file];if(!edge)return afterGardenRevisit(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeGardenRevisit(file)),edge.after,file);return afterGardenRevisit(file,edge.after);
}
// The room art memory edge preserves earlier artwork and game state. Verify both
// actual runtime and reversible old bytes, leaving every older digest intact.
const artMemory=JSON.parse(readCurrent('docs/qa/room-art-memory-scope.json'));
assert.equal(artMemory.baseCommit,'6208588df2883129551a163f54da4bdde9188426');
assert.deepEqual(Object.keys(artMemory.changedSource),['src/game.js', 'src/home-care-response.js', 'src/studio.js', 'src/room-art.js']);
assert.deepEqual(Object.keys(artMemory.sourceEdits),Object.keys(artMemory.changedSource));
const beforeArtMemory=new Map();
for(const [file,edge] of Object.entries(artMemory.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);assert.notEqual(edge.before,edge.after,file);
 let source=readBeforeArtBonds(file).toString('utf8');assert.equal(sha(source),edge.after,file);
 for(const edit of [...artMemory.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);beforeArtMemory.set(file,source);
}
const readBeforeArtMemory=file=>beforeArtMemory.has(file)?Buffer.from(beforeArtMemory.get(file)):readBeforeArtBonds(file);
function afterArtMemory(file,prior){
 const edge=artMemory.changedSource[file];if(!edge)return afterArtBonds(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeArtBonds(file)),edge.after,file);return afterArtBonds(file,edge.after);
}
// The room art autonomy edge preserves earlier room interactions. Verify both
// actual runtime and reversible old bytes, leaving every older digest intact.
const artAutonomy=JSON.parse(readCurrent('docs/qa/room-art-autonomy-scope.json'));
assert.equal(artAutonomy.baseCommit,'6a666f696569b67500e2ca2b9a268f1eb24226be');
assert.deepEqual(Object.keys(artAutonomy.changedSource),['src/game.js', 'src/home-care-response.js', 'src/home-autonomy.js']);
assert.deepEqual(Object.keys(artAutonomy.sourceEdits),Object.keys(artAutonomy.changedSource));
const beforeArtAutonomy=new Map();
for(const [file,edge] of Object.entries(artAutonomy.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);assert.notEqual(edge.before,edge.after,file);
 let source=readBeforeArtMemory(file).toString('utf8');assert.equal(sha(source),edge.after,file);
 for(const edit of [...artAutonomy.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);beforeArtAutonomy.set(file,source);
}
const readBeforeArtAutonomy=file=>beforeArtAutonomy.has(file)?Buffer.from(beforeArtAutonomy.get(file)):readBeforeArtMemory(file);
function afterArtAutonomy(file,prior){
 const edge=artAutonomy.changedSource[file];if(!edge)return afterArtMemory(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeArtMemory(file)),edge.after,file);return afterArtMemory(file,edge.after);
}
// The room art edge preserves earlier game and artwork bytes. Verify both
// actual runtime and reversible old bytes, leaving every older digest intact.
const roomArt=JSON.parse(readCurrent('docs/qa/room-art-scope.json'));
assert.equal(roomArt.baseCommit,'a4b22a10d6e75222a7cc4fe251d6be433b5f32ca');
assert.deepEqual(Object.keys(roomArt.changedSource),['src/studio.js', 'src/game.js', 'src/home-care-response.js', 'src/game.css']);
assert.deepEqual(Object.keys(roomArt.sourceEdits),Object.keys(roomArt.changedSource));
assert.deepEqual(Object.keys(roomArt.addedSource),['src/room-art.js']);
assert.equal(sha(readBeforeArtMemory('src/room-art.js')),roomArt.addedSource['src/room-art.js']);
const beforeRoomArt=new Map();
for(const [file,edge] of Object.entries(roomArt.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);assert.notEqual(edge.before,edge.after,file);
 let source=readBeforeArtAutonomy(file).toString('utf8');assert.equal(sha(source),edge.after,file);
 for(const edit of [...roomArt.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);beforeRoomArt.set(file,source);
}
const readBeforeRoomArt=file=>beforeRoomArt.has(file)?Buffer.from(beforeRoomArt.get(file)):readBeforeArtAutonomy(file);
function afterRoomArt(file,prior){
 const edge=roomArt.changedSource[file];if(!edge)return afterArtAutonomy(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeArtAutonomy(file)),edge.after,file);return afterArtAutonomy(file,edge.after);
}
// The family discovery edge preserves earlier memories and provenance. Verify both
// actual runtime and reversible old bytes, leaving every older digest intact.
const familyDiscovery=JSON.parse(readCurrent('docs/qa/family-discovery-scope.json'));
assert.equal(familyDiscovery.baseCommit,'1dfe9febd561bffc9d79a7b244e0fbaa50fef856');
assert.deepEqual(Object.keys(familyDiscovery.changedSource),['src/engine.js', 'src/game.js', 'src/diary-paper.js', 'src/studio.js', 'src/garden-expedition.js']);
assert.deepEqual(Object.keys(familyDiscovery.sourceEdits),Object.keys(familyDiscovery.changedSource));
const beforeFamilyDiscovery=new Map();
for(const [file,edge] of Object.entries(familyDiscovery.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);assert.notEqual(edge.before,edge.after,file);
 let source=readBeforeRoomArt(file).toString('utf8');assert.equal(sha(source),edge.after,file);
 for(const edit of [...familyDiscovery.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);beforeFamilyDiscovery.set(file,source);
}
const readBeforeFamilyDiscovery=file=>beforeFamilyDiscovery.has(file)?Buffer.from(beforeFamilyDiscovery.get(file)):readBeforeRoomArt(file);
function afterFamilyDiscovery(file,prior){
 const edge=familyDiscovery.changedSource[file];if(!edge)return afterRoomArt(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeRoomArt(file)),edge.after,file);return afterRoomArt(file,edge.after);
}
// The home discovery edge preserves previous saves and memories. Verify both
// actual runtime and reversible old bytes, leaving every older digest intact.
const homeDiscovery=JSON.parse(readCurrent('docs/qa/home-discovery-scope.json'));
assert.equal(homeDiscovery.baseCommit,'82b658f9bab282d0d983924c780cc43383243eea');
assert.deepEqual(Object.keys(homeDiscovery.changedSource),['src/engine.js', 'src/game.js', 'src/diary-paper.js', 'src/studio.js', 'src/garden-expedition.js']);
assert.deepEqual(Object.keys(homeDiscovery.sourceEdits),Object.keys(homeDiscovery.changedSource));
const beforeHomeDiscovery=new Map();
for(const [file,edge] of Object.entries(homeDiscovery.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);assert.notEqual(edge.before,edge.after,file);
 let source=readBeforeFamilyDiscovery(file).toString('utf8');assert.equal(sha(source),edge.after,file);
 for(const edit of [...homeDiscovery.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);beforeHomeDiscovery.set(file,source);
}
const readBeforeHomeDiscovery=file=>beforeHomeDiscovery.has(file)?Buffer.from(beforeHomeDiscovery.get(file)):readBeforeFamilyDiscovery(file);
function afterHomeDiscovery(file,prior){
 const edge=homeDiscovery.changedSource[file];if(!edge)return afterFamilyDiscovery(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeFamilyDiscovery(file)),edge.after,file);return afterFamilyDiscovery(file,edge.after);
}
// The allowance bank edge preserves unclaimed basic allowances. Verify both
// actual runtime and reversible old bytes, leaving every older digest intact.
const allowanceBank=JSON.parse(readCurrent('docs/qa/allowance-bank-scope.json'));
assert.equal(allowanceBank.baseCommit,'b36ffb85f8ffbbfa38e07a5095e04b6c579a4c8b');
assert.deepEqual(Object.keys(allowanceBank.changedSource),['src/engine.js', 'src/care-rules.js', 'src/care-schedule.js', 'src/economy.js', 'src/game.js', 'src/game-help.js', 'src/caretaker-recruitment-ui.js']);
assert.deepEqual(Object.keys(allowanceBank.sourceEdits),Object.keys(allowanceBank.changedSource));
const beforeAllowanceBank=new Map();
for(const [file,edge] of Object.entries(allowanceBank.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);assert.notEqual(edge.before,edge.after,file);
 let source=readBeforeHomeDiscovery(file).toString('utf8');assert.equal(sha(source),edge.after,file);
 for(const edit of [...allowanceBank.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);beforeAllowanceBank.set(file,source);
}
const readBeforeAllowanceBank=file=>beforeAllowanceBank.has(file)?Buffer.from(beforeAllowanceBank.get(file)):readBeforeHomeDiscovery(file);
function afterAllowanceBank(file,prior){
 const edge=allowanceBank.changedSource[file];if(!edge)return afterHomeDiscovery(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeHomeDiscovery(file)),edge.after,file);return afterHomeDiscovery(file,edge.after);
}
// The rest floor edge protects floor and pending exposure across absence. Verify both
// actual runtime and reversible old bytes, leaving every older digest intact.
const restFloor=JSON.parse(readCurrent('docs/qa/rest-floor-scope.json'));
assert.equal(restFloor.baseCommit,'6f50a9144bb9f237f94e443b63057789c2ff27c1');
assert.deepEqual(Object.keys(restFloor.changedSource),['src/engine.js', 'src/care-rules.js', 'src/game-help.js']);
assert.deepEqual(Object.keys(restFloor.sourceEdits),Object.keys(restFloor.changedSource));
const beforeRestFloor=new Map();
for(const [file,edge] of Object.entries(restFloor.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);assert.notEqual(edge.before,edge.after,file);
 let source=readBeforeAllowanceBank(file).toString('utf8');assert.equal(sha(source),edge.after,file);
 for(const edit of [...restFloor.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);beforeRestFloor.set(file,source);
}
const readBeforeRestFloor=file=>beforeRestFloor.has(file)?Buffer.from(beforeRestFloor.get(file)):readBeforeAllowanceBank(file);
function afterRestFloor(file,prior){
 const edge=restFloor.changedSource[file];if(!edge)return afterAllowanceBank(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeAllowanceBank(file)),edge.after,file);return afterAllowanceBank(file,edge.after);
}
// The rest care edge preserves bars across absence. Verify both
// actual runtime and reversible old bytes, leaving every older digest intact.
const restCare=JSON.parse(readCurrent('docs/qa/rest-care-scope.json'));
assert.equal(restCare.baseCommit,'acb78fef740bd77e04e8522b3c1909063668bfc8');
assert.deepEqual(Object.keys(restCare.changedSource),['src/engine.js', 'src/care-rules.js', 'src/care-schedule.js', 'src/game-help.js']);
assert.deepEqual(Object.keys(restCare.sourceEdits),Object.keys(restCare.changedSource));
const beforeRestCare=new Map();
for(const [file,edge] of Object.entries(restCare.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);assert.notEqual(edge.before,edge.after,file);
 let source=readBeforeRestFloor(file).toString('utf8');assert.equal(sha(source),edge.after,file);
 for(const edit of [...restCare.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);beforeRestCare.set(file,source);
}
const readBeforeRestCare=file=>beforeRestCare.has(file)?Buffer.from(beforeRestCare.get(file)):readBeforeRestFloor(file);
function afterRestCare(file,prior){
 const edge=restCare.changedSource[file];if(!edge)return afterRestFloor(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeRestFloor(file)),edge.after,file);return afterRestFloor(file,edge.after);
}
// The family reunion edge preserves identity and real shared play. Verify both
// actual runtime and reversible old bytes, leaving every older digest intact.
const familyReunion=JSON.parse(readCurrent('docs/qa/family-reunion-scope.json'));
assert.equal(familyReunion.baseCommit,'114979ce86b1951eec78b4b87ba120b1ea8e72c2');
assert.deepEqual(Object.keys(familyReunion.changedSource),['src/engine.js', 'src/game.js', 'src/diary-paper.js']);
assert.deepEqual(Object.keys(familyReunion.sourceEdits),Object.keys(familyReunion.changedSource));
const beforeFamilyReunion=new Map();
for(const [file,edge] of Object.entries(familyReunion.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);assert.notEqual(edge.before,edge.after,file);
 let source=readBeforeRestCare(file).toString('utf8');assert.equal(sha(source),edge.after,file);
 for(const edit of [...familyReunion.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);beforeFamilyReunion.set(file,source);
}
const readBeforeFamilyReunion=file=>beforeFamilyReunion.has(file)?Buffer.from(beforeFamilyReunion.get(file)):readBeforeRestCare(file);
function afterFamilyReunion(file,prior){
 const edge=familyReunion.changedSource[file];if(!edge)return afterRestCare(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeRestCare(file)),edge.after,file);return afterRestCare(file,edge.after);
}
// The family toy studio edge projects saved toys into art. Verify both
// actual runtime and reversible old bytes, leaving every older digest intact.
const familyToyStudio=JSON.parse(readCurrent('docs/qa/family-toy-studio-scope.json'));
assert.equal(familyToyStudio.baseCommit,'15ff64bda00e0736bb339254f95f2f0c415b47c9');
assert.deepEqual(Object.keys(familyToyStudio.changedSource),['src/diary-paper.js', 'src/studio.js']);
assert.deepEqual(Object.keys(familyToyStudio.sourceEdits),Object.keys(familyToyStudio.changedSource));
const beforeFamilyToyStudio=new Map();
for(const [file,edge] of Object.entries(familyToyStudio.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);assert.notEqual(edge.before,edge.after,file);
 let source=readBeforeFamilyReunion(file).toString('utf8');assert.equal(sha(source),edge.after,file);
 for(const edit of [...familyToyStudio.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);beforeFamilyToyStudio.set(file,source);
}
const readBeforeFamilyToyStudio=file=>beforeFamilyToyStudio.has(file)?Buffer.from(beforeFamilyToyStudio.get(file)):readBeforeFamilyReunion(file);
function afterFamilyToyStudio(file,prior){
 const edge=familyToyStudio.changedSource[file];if(!edge)return afterFamilyReunion(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeFamilyReunion(file)),edge.after,file);return afterFamilyReunion(file,edge.after);
}
// The family toy edge uses real individual actions in a shared turn. Verify both
// actual runtime and reversible old bytes, leaving every older digest intact.
const familyToy=JSON.parse(readCurrent('docs/qa/family-toy-scope.json'));
assert.equal(familyToy.baseCommit,'540123e07f0f5de717479747a650fe0a05f33bee');
assert.deepEqual(Object.keys(familyToy.changedSource),['src/game.js', 'src/engine.js', 'src/home-care-response.js', 'src/field-visuals.js']);
assert.deepEqual(Object.keys(familyToy.sourceEdits),Object.keys(familyToy.changedSource));
const beforeFamilyToy=new Map();
for(const [file,edge] of Object.entries(familyToy.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);assert.notEqual(edge.before,edge.after,file);
 let source=readBeforeFamilyToyStudio(file).toString('utf8');assert.equal(sha(source),edge.after,file);
 for(const edit of [...familyToy.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);beforeFamilyToy.set(file,source);
}
const readBeforeFamilyToy=file=>beforeFamilyToy.has(file)?Buffer.from(beforeFamilyToy.get(file)):readBeforeFamilyToyStudio(file);
function afterFamilyToy(file,prior){
 const edge=familyToy.changedSource[file];if(!edge)return afterFamilyToyStudio(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeFamilyToyStudio(file)),edge.after,file);return afterFamilyToyStudio(file,edge.after);
}
// The home toy edge uses existing care and autonomous motion. Verify both
// actual runtime and reversible old bytes, leaving every older digest intact.
const homeToy=JSON.parse(readCurrent('docs/qa/home-toy-scope.json'));
assert.equal(homeToy.baseCommit,'ae7661d72fc56f99c6b608d80d9e5c0174312189');
assert.deepEqual(Object.keys(homeToy.changedSource),['src/game.js', 'src/home-care-response.js', 'src/home-autonomy.js']);
assert.deepEqual(Object.keys(homeToy.sourceEdits),Object.keys(homeToy.changedSource));
const beforeHomeToy=new Map();
for(const [file,edge] of Object.entries(homeToy.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);assert.notEqual(edge.before,edge.after,file);
 let source=readBeforeFamilyToy(file).toString('utf8');assert.equal(sha(source),edge.after,file);
 for(const edit of [...homeToy.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);beforeHomeToy.set(file,source);
}
const readBeforeHomeToy=file=>beforeHomeToy.has(file)?Buffer.from(beforeHomeToy.get(file)):readBeforeFamilyToy(file);
function afterHomeToy(file,prior){
 const edge=homeToy.changedSource[file];if(!edge)return afterFamilyToy(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeFamilyToy(file)),edge.after,file);return afterFamilyToy(file,edge.after);
}
// The garden studio edge projects completed observations into editable art. Verify both
// actual runtime and reversible old bytes, leaving every older digest intact.
const gardenStudio=JSON.parse(readCurrent('docs/qa/garden-studio-scope.json'));
assert.equal(gardenStudio.baseCommit,'0b1ef6e09dd4b095bffff789bfde1da4a395af7c');
assert.deepEqual(Object.keys(gardenStudio.changedSource),['src/game.js', 'src/garden-expedition-ui.js', 'src/studio.js']);
assert.deepEqual(Object.keys(gardenStudio.sourceEdits),Object.keys(gardenStudio.changedSource));
const beforeGardenStudio=new Map();
for(const [file,edge] of Object.entries(gardenStudio.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);assert.notEqual(edge.before,edge.after,file);
 let source=readBeforeHomeToy(file).toString('utf8');assert.equal(sha(source),edge.after,file);
 for(const edit of [...gardenStudio.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);beforeGardenStudio.set(file,source);
}
const readBeforeGardenStudio=file=>beforeGardenStudio.has(file)?Buffer.from(beforeGardenStudio.get(file)):readBeforeHomeToy(file);
function afterGardenStudio(file,prior){
 const edge=gardenStudio.changedSource[file];if(!edge)return afterHomeToy(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeHomeToy(file)),edge.after,file);return afterHomeToy(file,edge.after);
}
// The garden observation edge uses existing expedition choice and memories. Verify both
// actual runtime and reversible old bytes, leaving every older digest intact.
const gardenObservation=JSON.parse(readCurrent('docs/qa/garden-observation-scope.json'));
assert.equal(gardenObservation.baseCommit,'2bad7ed09fa0b785ee9f5a20dc726cc0f8ca9495');
assert.deepEqual(Object.keys(gardenObservation.changedSource),['src/garden-expedition.js', 'src/garden-expedition-ui.js', 'src/game-keepsake-card.css']);
assert.deepEqual(Object.keys(gardenObservation.sourceEdits),Object.keys(gardenObservation.changedSource));
const beforeGardenObservation=new Map();
for(const [file,edge] of Object.entries(gardenObservation.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);assert.notEqual(edge.before,edge.after,file);
 let source=readBeforeGardenStudio(file).toString('utf8');assert.equal(sha(source),edge.after,file);
 for(const edit of [...gardenObservation.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);beforeGardenObservation.set(file,source);
}
const readBeforeGardenObservation=file=>beforeGardenObservation.has(file)?Buffer.from(beforeGardenObservation.get(file)):readBeforeGardenStudio(file);
function afterGardenObservation(file,prior){
 const edge=gardenObservation.changedSource[file];if(!edge)return afterGardenStudio(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeGardenStudio(file)),edge.after,file);return afterGardenStudio(file,edge.after);
}
// The shared memory artwork edge uses existing diary and studio state. Verify both
// actual runtime and reversible old bytes, leaving every older digest intact.
const sharedMemory=JSON.parse(readCurrent('docs/qa/shared-memory-card-scope.json'));
assert.equal(sharedMemory.baseCommit,'c4aea7b66b20bfcd635eaab0c698ee0f6442c5b3');
assert.deepEqual(Object.keys(sharedMemory.changedSource),['src/diary-paper.js','src/diary-paper.css','src/studio.js']);
assert.deepEqual(Object.keys(sharedMemory.sourceEdits),Object.keys(sharedMemory.changedSource));
const beforeSharedMemory=new Map();
for(const [file,edge] of Object.entries(sharedMemory.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);assert.notEqual(edge.before,edge.after,file);
 let source=readBeforeGardenObservation(file).toString('utf8');assert.equal(sha(source),edge.after,file);
 for(const edit of [...sharedMemory.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);beforeSharedMemory.set(file,source);
}
const readBeforeSharedMemory=file=>beforeSharedMemory.has(file)?Buffer.from(beforeSharedMemory.get(file)):readBeforeGardenObservation(file);
function afterSharedMemory(file,prior){
 const edge=sharedMemory.changedSource[file];if(!edge)return afterGardenObservation(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeGardenObservation(file)),edge.after,file);return afterGardenObservation(file,edge.after);
}
// The shared-play edge uses existing social action, relationship and memory fields. Verify both
// actual runtime and reversible old bytes, leaving every older digest intact.
const homeCompanion=JSON.parse(readCurrent('docs/qa/home-companion-scope.json'));
assert.equal(homeCompanion.baseCommit,'53c5ddc5533db532a3667c0db04e68542412afcb');
assert.deepEqual(Object.keys(homeCompanion.changedSource),['src/engine.js','src/game.js']);
assert.deepEqual(Object.keys(homeCompanion.sourceEdits),Object.keys(homeCompanion.changedSource));
const beforeHomeCompanion=new Map();
for(const [file,edge] of Object.entries(homeCompanion.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);assert.notEqual(edge.before,edge.after,file);
 let source=readBeforeSharedMemory(file).toString('utf8');assert.equal(sha(source),edge.after,file);
 for(const edit of [...homeCompanion.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);beforeHomeCompanion.set(file,source);
}
const readBeforeHomeCompanion=file=>beforeHomeCompanion.has(file)?Buffer.from(beforeHomeCompanion.get(file)):readBeforeSharedMemory(file);
function afterHomeCompanion(file,prior){
 const edge=homeCompanion.changedSource[file];if(!edge)return afterSharedMemory(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeSharedMemory(file)),edge.after,file);return afterSharedMemory(file,edge.after);
}
// The recall edge uses the existing conversation memories. Verify both
// actual runtime and reversible old bytes, leaving every older digest intact.
const homeRecall=JSON.parse(readCurrent('docs/qa/home-play-recall-scope.json'));
assert.equal(homeRecall.baseCommit,'093d0a0a7fc8744055e880d89cd419079818b580');
assert.deepEqual(Object.keys(homeRecall.changedSource),['src/game.js','src/home-care-response.js']);
assert.deepEqual(Object.keys(homeRecall.sourceEdits),Object.keys(homeRecall.changedSource));
const beforeHomeRecall=new Map();
for(const [file,edge] of Object.entries(homeRecall.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);assert.notEqual(edge.before,edge.after,file);
 let source=readBeforeHomeCompanion(file).toString('utf8');assert.equal(sha(source),edge.after,file);
 for(const edit of [...homeRecall.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);beforeHomeRecall.set(file,source);
}
const readBeforeHomeRecall=file=>beforeHomeRecall.has(file)?Buffer.from(beforeHomeRecall.get(file)):readBeforeHomeCompanion(file);
function afterHomeRecall(file,prior){
 const edge=homeRecall.changedSource[file];if(!edge)return afterHomeCompanion(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeHomeCompanion(file)),edge.after,file);return afterHomeCompanion(file,edge.after);
}
// The home invitation edge uses existing action/memory fields. Verify both
// actual runtime and reversible old bytes, leaving every older digest intact.
const homePlay=JSON.parse(readCurrent('docs/qa/home-play-invitations-scope.json'));
assert.equal(homePlay.baseCommit,'6c3c89ff567392f71beadde5018ad93a76dc0a0c');
assert.deepEqual(Object.keys(homePlay.changedSource),['src/game.js','src/home-care-response.js']);
assert.deepEqual(Object.keys(homePlay.sourceEdits),Object.keys(homePlay.changedSource));
const beforeHomePlay=new Map();
for(const [file,edge] of Object.entries(homePlay.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);assert.notEqual(edge.before,edge.after,file);
 let source=readBeforeHomeRecall(file).toString('utf8');assert.equal(sha(source),edge.after,file);
 for(const edit of [...homePlay.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);beforeHomePlay.set(file,source);
}
const readBeforeHomePlay=file=>beforeHomePlay.has(file)?Buffer.from(beforeHomePlay.get(file)):readBeforeHomeRecall(file);
function afterHomePlay(file,prior){
 const edge=homePlay.changedSource[file];if(!edge)return afterHomeRecall(file,prior);
 assert.equal(edge.before,prior,file);assert.equal(sha(readBeforeHomeRecall(file)),edge.after,file);return afterHomeRecall(file,edge.after);
}
// Certify the quiet garden navigation edge on the actual runtime bytes.
// Reconstruct the exact prior presentation before replaying the older edges.
const welcomeFold=JSON.parse(readCurrent('docs/qa/welcome-away-presentation-scope.json'));
assert.equal(welcomeFold.baseCommit,'d9639de7a0f704413bbd0570959faee8aab7ef2f');
assert.deepEqual(Object.keys(welcomeFold.changedSource),['src/game.js','src/game.css']);
assert.deepEqual(Object.keys(welcomeFold.sourceEdits),['src/game.js']);
const beforeWelcomeFold=new Map();
for(const [file,edge] of Object.entries(welcomeFold.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);assert.notEqual(edge.before,edge.after,file);
 let source=readBeforeHomePlay(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 if(file==='src/game.css'){
  assert.ok(welcomeFold.cssAppend.length&&source.endsWith(welcomeFold.cssAppend));
  source=source.slice(0,-welcomeFold.cssAppend.length);
 }else for(const edit of [...welcomeFold.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeWelcomeFold.set(file,source);
}
const readBeforeWelcomeFold=file=>beforeWelcomeFold.has(file)?Buffer.from(beforeWelcomeFold.get(file)):readBeforeHomePlay(file);
function afterWelcomeFold(file,prior){
 const edge=welcomeFold.changedSource[file];
 if(!edge)return afterHomePlay(file,prior);
 assert.equal(edge.before,prior,file);
 assert.equal(sha(readBeforeHomePlay(file)),edge.after,file);
 return afterHomePlay(file,edge.after);
}
const wideOutbound=JSON.parse(readCurrent('docs/qa/wide-quiet-home-outbound-scope.json'));
assert.equal(wideOutbound.baseCommit,'ca5af6f91d86001be8f203decc515d41bb87f2f5');
assert.deepEqual(Object.keys(wideOutbound.changedSource),['src/game.css']);
const wideOutboundFile='src/game.css',wideOutboundEdge=wideOutbound.changedSource[wideOutboundFile];
const wideOutboundCurrent=readBeforeWelcomeFold(wideOutboundFile).toString('utf8');
assert.equal(sha(wideOutboundCurrent),wideOutboundEdge.after);
assert.ok(wideOutbound.cssAppend.length&&wideOutboundCurrent.endsWith(wideOutbound.cssAppend));
const wideOutboundBefore=wideOutboundCurrent.slice(0,-wideOutbound.cssAppend.length);
assert.equal(sha(wideOutboundBefore),wideOutboundEdge.before);
const readBeforeWide=file=>file===wideOutboundFile?Buffer.from(wideOutboundBefore):readBeforeWelcomeFold(file);
const outbound=JSON.parse(readCurrent('docs/qa/quiet-home-outbound-scope.json'));
assert.equal(outbound.baseCommit,'b1bfbcd5dba0f00ed991ef730f425543508c9066');
assert.deepEqual(Object.keys(outbound.changedSource),['src/game.css']);
const outboundFile='src/game.css',outboundEdge=outbound.changedSource[outboundFile];
const outboundCurrent=readBeforeWide(outboundFile).toString('utf8');
assert.equal(sha(outboundCurrent),outboundEdge.after);
assert.ok(outbound.cssAppend.length&&outboundCurrent.endsWith(outbound.cssAppend));
const outboundBefore=outboundCurrent.slice(0,-outbound.cssAppend.length);
assert.equal(sha(outboundBefore),outboundEdge.before);
const readBeforeOutbound=file=>file===outboundFile?Buffer.from(outboundBefore):readBeforeWide(file);
const gardenReturn=JSON.parse(readCurrent('docs/qa/quiet-garden-return-scope.json'));
assert.equal(gardenReturn.baseCommit,'3a256354895a5a49270b9a9896bb3bbc313899df');
assert.deepEqual(Object.keys(gardenReturn.changedSource),['src/game.css']);
const gardenReturnFile='src/game.css',gardenReturnEdge=gardenReturn.changedSource[gardenReturnFile];
const gardenReturnCurrent=readBeforeOutbound(gardenReturnFile).toString('utf8');
assert.equal(sha(gardenReturnCurrent),gardenReturnEdge.after);
assert.ok(gardenReturn.cssAppend.length&&gardenReturnCurrent.endsWith(gardenReturn.cssAppend));
const gardenReturnBefore=gardenReturnCurrent.slice(0,-gardenReturn.cssAppend.length);
assert.equal(sha(gardenReturnBefore),gardenReturnEdge.before);
const readBeforeGardenReturn=file=>file===gardenReturnFile?Buffer.from(gardenReturnBefore):readBeforeOutbound(file);
// Verify the previous exact CSS edge, then replay the unchanged older ledger
// against its genuine prior bytes. No prior hash or source history is replaced.
const homeSelection=JSON.parse(readCurrent('docs/qa/home-selected-name-scope.json'));
assert.equal(homeSelection.baseCommit,'262270e9b3d0e64f40dd9659b241dd840ef09767');
assert.deepEqual(Object.keys(homeSelection.changedSource),['src/game.css']);
const homeSelectionFile='src/game.css',homeSelectionEdge=homeSelection.changedSource[homeSelectionFile];
const homeSelectionCurrent=readBeforeGardenReturn(homeSelectionFile).toString('utf8');
assert.equal(sha(homeSelectionCurrent),homeSelectionEdge.after);
assert.ok(homeSelection.cssAppend.length&&homeSelectionCurrent.endsWith(homeSelection.cssAppend));
const homeSelectionBefore=homeSelectionCurrent.slice(0,-homeSelection.cssAppend.length);
assert.equal(sha(homeSelectionBefore),homeSelectionEdge.before);
const read=file=>file===homeSelectionFile?Buffer.from(homeSelectionBefore):readBeforeWelcomeFold(file);
const scope=JSON.parse(read('docs/qa/mobile-care-scope.json'));
assert.equal(scope.baseCommit,'1dbb5ca1b7c364d1d1611b19b5c890081a6aa3bf');
const letter=JSON.parse(read('docs/qa/home-letter-scope.json'));
assert.equal(letter.baseCommit,'809ea54971d744ff6e43917a40bb19cdcc7630fb');
const retry=JSON.parse(read('docs/qa/talk-retry-scope.json'));
assert.equal(retry.baseCommit,'5f5d28b5643deff93a0df2ee18c9646e749c3622');
const title=JSON.parse(read('docs/qa/single-title-scope.json'));
assert.equal(title.baseCommit,'8868a93354af23bcb0d679111016b4d42614e54a');
assert.deepEqual(Object.keys(title.changedSource),['src/game-chrome.js']);
const startup=JSON.parse(read('docs/qa/room-startup-scope.json'));
assert.equal(startup.baseCommit,'ed69001b15eccbdb00eb6e953ccada98654d45f8');
assert.equal(startup.sourceCommit,'1e903cbbc31d2f76d89108a33a8b83e04f52d07c');
assert.deepEqual(Object.keys(startup.changedSource),['src/app.js']);
const titleWebp=JSON.parse(read('docs/qa/title-webp-scope.json'));
assert.equal(titleWebp.baseCommit,'969a6a3d069546d3860b1445901a8542134d355a');
assert.deepEqual(Object.keys(titleWebp.changedSource),['src/app.js','src/game-chrome.js']);
const placement=JSON.parse(read('docs/qa/room-garden-spacing-scope.json'));
assert.equal(placement.baseCommit,'0469e7b98f8756b1b8009c0e6d2b9d7563c9a72d');
assert.equal(placement.sourceCommit,'6a57624091281d34e57b85d7d50e04070205a25e');
assert.deepEqual(Object.keys(placement.changedSource),['src/game.js','src/garden-actor-motion.js']);
const petPose=JSON.parse(read('docs/qa/pet-personality-pose-scope.json'));
assert.equal(petPose.baseCommit,'6bae276c55d83b9282cd36de47312f0cc3981795');
assert.deepEqual(Object.keys(petPose.changedSource),['src/home-care-response.js']);
assert.deepEqual(Object.keys(petPose.sourceEdits),Object.keys(petPose.changedSource));
const beforePetPose=new Map();
for(const [file,edge] of Object.entries(petPose.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 let source=read(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 for(const edit of [...petPose.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforePetPose.set(file,source);
}
function afterPetPose(file,prior){
 const edge=petPose.changedSource[file];
 if(!edge)return prior;
 assert.equal(edge.before,prior,file);
 assert.equal(sha(read(file)),edge.after,file);
 return edge.after;
}
const petReply=JSON.parse(read('docs/qa/pet-personality-reply-scope.json'));
assert.equal(petReply.baseCommit,'a63b4ab906bd43d18d74356d3c3f16993c5ba117');
assert.deepEqual(Object.keys(petReply.changedSource),['src/game.js','src/home-care-response.js']);
assert.deepEqual(Object.keys(petReply.sourceEdits),Object.keys(petReply.changedSource));
const beforePetReply=new Map();
for(const [file,edge] of Object.entries(petReply.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 let source=beforePetPose.get(file)??read(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 for(const edit of [...petReply.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforePetReply.set(file,source);
}
function afterPetReply(file,prior){
 const edge=petReply.changedSource[file];
 if(!edge)return afterPetPose(file,prior);
 assert.equal(edge.before,prior,file);
 assert.equal(sha(beforePetPose.get(file)??read(file)),edge.after,file);
 return afterPetPose(file,edge.after);
}
const mountRetry=JSON.parse(read('docs/qa/game-mount-retry-scope.json'));
assert.equal(mountRetry.baseCommit,'53cba4147fc704b15e626710e5e4d1c4e14f1380');
assert.deepEqual(Object.keys(mountRetry.changedSource),['src/app.js','src/game.js']);
assert.deepEqual(Object.keys(mountRetry.sourceEdits),Object.keys(mountRetry.changedSource));
const beforeMountRetry=new Map();
for(const [file,edge] of Object.entries(mountRetry.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 let source=beforePetReply.get(file)??read(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 for(const edit of [...mountRetry.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeMountRetry.set(file,source);
}
function afterMountRetry(file,prior){
 const edge=mountRetry.changedSource[file];
 if(!edge)return afterPetReply(file,prior);
 assert.equal(edge.before,prior,file);
 assert.equal(sha(beforePetReply.get(file)??read(file)),edge.after,file);
 return afterPetReply(file,edge.after);
}
const startRetry=JSON.parse(read('docs/qa/initial-open-retry-scope.json'));
assert.equal(startRetry.baseCommit,'1da0687d52864e885f15361f5cf04e6455586294');
assert.deepEqual(Object.keys(startRetry.changedSource),['src/game.js','src/game.css']);
assert.deepEqual(Object.keys(startRetry.sourceEdits),['src/game.js']);
const beforeStartRetry=new Map();
for(const [file,edge] of Object.entries(startRetry.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 let source=beforeMountRetry.get(file)??read(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 if(file==='src/game.css'){
  assert.ok(startRetry.cssAppend&&source.endsWith(startRetry.cssAppend));
  source=source.slice(0,-startRetry.cssAppend.length);
 }else{
  for(const edit of [...startRetry.sourceEdits[file]].reverse()){
   assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
   assert.equal(source.split(edit.after).length,2,file);
   source=source.replace(edit.after,edit.before);
  }
 }
 assert.equal(sha(source),edge.before,file);
 beforeStartRetry.set(file,source);
}
function afterStartRetry(file,prior){
 const edge=startRetry.changedSource[file];
 if(!edge)return afterMountRetry(file,prior);
 assert.equal(edge.before,prior,file);
 assert.equal(sha(beforeMountRetry.get(file)??read(file)),edge.after,file);
 return afterMountRetry(file,edge.after);
}
const rosterSearch=JSON.parse(read('docs/qa/roster-search-scope.json'));
assert.equal(rosterSearch.baseCommit,'9d9c7a2071deb58772f4783f44d8e367c42661f6');
assert.deepEqual(Object.keys(rosterSearch.changedSource),['src/game.js','src/game.css']);
assert.deepEqual(Object.keys(rosterSearch.sourceEdits),Object.keys(rosterSearch.changedSource));
const beforeRosterSearch=new Map();
for(const [file,edge] of Object.entries(rosterSearch.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 let source=beforeStartRetry.get(file)??read(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 for(const edit of [...rosterSearch.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeRosterSearch.set(file,source);
}
function afterRosterSearch(file,prior){
 const edge=rosterSearch.changedSource[file];
 if(!edge)return afterStartRetry(file,prior);
 assert.equal(edge.before,prior,file);
 assert.equal(sha(beforeStartRetry.get(file)??read(file)),edge.after,file);
 return afterStartRetry(file,edge.after);
}
const diaryFocus=JSON.parse(read('docs/qa/bird-diary-focus-scope.json'));
assert.equal(diaryFocus.baseCommit,'162c4bcc08074aa012a378ca9d4fb1ea44155f2c');
assert.deepEqual(Object.keys(diaryFocus.changedSource),['src/game.js','src/diary-paper.js','src/diary-paper.css']);
assert.deepEqual(Object.keys(diaryFocus.sourceEdits),Object.keys(diaryFocus.changedSource));
const beforeDiaryFocus=new Map();
for(const [file,edge] of Object.entries(diaryFocus.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 let source=beforeRosterSearch.get(file)??read(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 for(const edit of [...diaryFocus.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeDiaryFocus.set(file,source);
}
function afterDiaryFocus(file,prior){
 const edge=diaryFocus.changedSource[file];
 if(!edge)return afterRosterSearch(file,prior);
 assert.equal(edge.before,prior,file);
 assert.equal(sha(beforeRosterSearch.get(file)??read(file)),edge.after,file);
 return afterRosterSearch(file,edge.after);
}
const decorOwned=JSON.parse(read('docs/qa/decor-owned-first-scope.json'));
assert.equal(decorOwned.baseCommit,'95f27cf57cee96d9cbf910650c35e3187913c170');
assert.deepEqual(Object.keys(decorOwned.changedSource),['src/game.js','src/game.css']);
assert.deepEqual(Object.keys(decorOwned.sourceEdits),['src/game.js']);
const beforeDecor=new Map();
for(const [file,edge] of Object.entries(decorOwned.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 let source=beforeDiaryFocus.get(file)??beforeRosterSearch.get(file)??read(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 if(file==='src/game.css'){
  assert.ok(decorOwned.cssAppend&&source.endsWith(decorOwned.cssAppend));
  source=source.slice(0,-decorOwned.cssAppend.length);
 }else{
  for(const edit of [...decorOwned.sourceEdits[file]].reverse()){
   assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
   assert.equal(source.split(edit.after).length,2,file);
   source=source.replace(edit.after,edit.before);
  }
 }
 assert.equal(sha(source),edge.before,file);
 beforeDecor.set(file,source);
}
function afterDecor(file,prior){
 const edge=decorOwned.changedSource[file];
 if(!edge)return afterDiaryFocus(file,prior);
 assert.equal(edge.before,prior,file);
 assert.equal(sha(beforeDiaryFocus.get(file)??beforeRosterSearch.get(file)??read(file)),edge.after,file);
 return afterDiaryFocus(file,edge.after);
}
const saveRecovery=JSON.parse(read('docs/qa/save-recovery-scope.json'));
assert.equal(saveRecovery.baseCommit,'243fa1c18ddc568abca82808d5332e6423693cd2');
assert.deepEqual(Object.keys(saveRecovery.changedSource),['src/game.js','src/preservation-box.js','src/preservation-box.css']);
assert.deepEqual(Object.keys(saveRecovery.sourceEdits),Object.keys(saveRecovery.changedSource));
const beforeRecovery=new Map();
for(const [file,edge] of Object.entries(saveRecovery.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 let source=beforeDecor.get(file)??read(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 for(const edit of [...saveRecovery.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeRecovery.set(file,source);
}
function afterSaveRecovery(file,prior){
 const edge=saveRecovery.changedSource[file];
 if(!edge)return afterDecor(file,prior);
 assert.equal(edge.before,prior,file);
 assert.equal(sha(beforeDecor.get(file)??read(file)),edge.after,file);
 return afterDecor(file,edge.after);
}
const roomNameClearance=JSON.parse(read('docs/qa/room-name-clearance-scope.json'));
assert.equal(roomNameClearance.baseCommit,'a0825d25618cf3584c11516e36c9c428a746b282');
assert.deepEqual(Object.keys(roomNameClearance.changedSource),['src/game.css']);
const roomNameFile='src/game.css',roomNameEdge=roomNameClearance.changedSource[roomNameFile];
const roomNameSource=beforeDecor.get(roomNameFile)??read(roomNameFile).toString('utf8');
assert.equal(sha(roomNameSource),roomNameEdge.after);
assert.ok(roomNameClearance.cssAppend&&roomNameSource.endsWith(roomNameClearance.cssAppend));
const beforeRoomName=roomNameSource.slice(0,-roomNameClearance.cssAppend.length);
assert.equal(sha(beforeRoomName),roomNameEdge.before);
function afterRoomNameClearance(file,prior){
 if(file!==roomNameFile)return afterSaveRecovery(file,prior);
 assert.equal(prior,roomNameEdge.before);
 assert.equal(sha(beforeDecor.get(file)??read(file)),roomNameEdge.after);
 return afterDecor(file,roomNameEdge.after);
}
const guideClearance=JSON.parse(read('docs/qa/first-care-clearance-scope.json'));
assert.equal(guideClearance.baseCommit,'6d6a91926ed3af06418216681acde9abdcc463d4');
assert.deepEqual(Object.keys(guideClearance.changedSource),['src/game.js', 'src/game.css', 'src/home-autonomy.js']);
assert.deepEqual(Object.keys(guideClearance.sourceEdits),Object.keys(guideClearance.changedSource));
const beforeGuideClearance=new Map();
for(const [file,edge] of Object.entries(guideClearance.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 let source=file===roomNameFile?beforeRoomName:(beforeRecovery.get(file)??read(file).toString('utf8'));
 assert.equal(sha(source),edge.after,file);
 for(const edit of [...guideClearance.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeGuideClearance.set(file,source);
}
function afterGuideClearance(file,prior){
 const edge=guideClearance.changedSource[file];
 if(!edge)return afterRoomNameClearance(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterRoomNameClearance(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const nestWatch=JSON.parse(read('docs/qa/nestling-watch-scope.json'));
assert.equal(nestWatch.baseCommit,'4aff4aaa1e9c34e91bd59cbc7ba227e620f628ce');
assert.deepEqual(Object.keys(nestWatch.changedSource),['src/game.js', 'src/game.css']);
assert.deepEqual(Object.keys(nestWatch.sourceEdits),Object.keys(nestWatch.changedSource));
const beforeNestWatch=new Map(beforeGuideClearance);
for(const [file,edge] of Object.entries(nestWatch.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 let source=beforeGuideClearance.get(file)??read(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 for(const edit of [...nestWatch.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeNestWatch.set(file,source);
}
function afterNestWatch(file,prior){
 const edge=nestWatch.changedSource[file];
 if(!edge)return afterGuideClearance(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterGuideClearance(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const nestMealContact=JSON.parse(read('docs/qa/home-nest-meal-contact-scope.json'));
assert.equal(nestMealContact.baseCommit,'ac4a2173091e5dd89d16725b18bfb93c7bda8d5f');
assert.deepEqual(Object.keys(nestMealContact.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(nestMealContact.sourceEdits),Object.keys(nestMealContact.changedSource));
const beforeNestMeal=new Map(beforeNestWatch);
for(const [file,edge] of Object.entries(nestMealContact.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 let source=beforeNestWatch.get(file)??read(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 for(const edit of [...nestMealContact.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeNestMeal.set(file,source);
}
function afterNestMealContact(file,prior){
 const edge=nestMealContact.changedSource[file];
 if(!edge)return afterNestWatch(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterNestWatch(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const juvenileMealContact=JSON.parse(read('docs/qa/home-juvenile-meal-contact-scope.json'));
assert.equal(juvenileMealContact.baseCommit,'c474254ade6ef80d6dd89dbcaee662514294881a');
assert.deepEqual(Object.keys(juvenileMealContact.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(juvenileMealContact.sourceEdits),Object.keys(juvenileMealContact.changedSource));
const beforeJuvenileMeal=new Map(beforeNestMeal);
for(const [file,edge] of Object.entries(juvenileMealContact.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 let source=beforeNestMeal.get(file)??read(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 for(const edit of [...juvenileMealContact.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeJuvenileMeal.set(file,source);
}
function afterJuvenileMealContact(file,prior){
 const edge=juvenileMealContact.changedSource[file];
 if(!edge)return afterNestMealContact(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterNestMealContact(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const groupMealContact=JSON.parse(read('docs/qa/home-group-meal-contact-scope.json'));
assert.equal(groupMealContact.baseCommit,'caef4c536d8a5082fc10895a5bd9e23355dec983');
assert.deepEqual(Object.keys(groupMealContact.changedSource),['src/game.js']);
assert.deepEqual(Object.keys(groupMealContact.sourceEdits),Object.keys(groupMealContact.changedSource));
const beforeGroupMeal=new Map(beforeJuvenileMeal);
for(const [file,edge] of Object.entries(groupMealContact.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 let source=beforeJuvenileMeal.get(file)??read(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 for(const edit of [...groupMealContact.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeGroupMeal.set(file,source);
}
function afterGroupMealContact(file,prior){
 const edge=groupMealContact.changedSource[file];
 if(!edge)return afterJuvenileMealContact(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterJuvenileMealContact(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const mealContact=JSON.parse(read('docs/qa/home-meal-contact-scope.json'));
assert.equal(mealContact.baseCommit,'470b0b757c7b4e7c2d7e766ff9e61a549eccfa99');
assert.deepEqual(Object.keys(mealContact.changedSource),['src/game.js', 'src/game.css']);
assert.deepEqual(Object.keys(mealContact.sourceEdits),Object.keys(mealContact.changedSource));
const beforeMeal=new Map(beforeGroupMeal);
for(const [file,edge] of Object.entries(mealContact.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 let source=beforeGroupMeal.get(file)??read(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 for(const edit of [...mealContact.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeMeal.set(file,source);
}
function afterMealContact(file,prior){
 const edge=mealContact.changedSource[file];
 if(!edge)return afterGroupMealContact(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterGroupMealContact(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const bathContact=JSON.parse(read('docs/qa/home-bath-contact-scope.json'));
assert.equal(bathContact.baseCommit,'eaedfb83f36976c2f39bd64d84432604a7d88b90');
assert.deepEqual(Object.keys(bathContact.changedSource),['src/game.js', 'src/game.css', 'src/field-visuals.js']);
assert.deepEqual(Object.keys(bathContact.sourceEdits),Object.keys(bathContact.changedSource));
const beforeBath=new Map(beforeMeal);
for(const [file,edge] of Object.entries(bathContact.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 let source=beforeMeal.get(file)??read(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 for(const edit of [...bathContact.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeBath.set(file,source);
}
function afterBathContact(file,prior){
 const edge=bathContact.changedSource[file];
 if(!edge)return afterMealContact(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterMealContact(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const selfNameRoom=JSON.parse(read('docs/qa/self-name-room-scope.json'));
assert.equal(selfNameRoom.baseCommit,'ef0f52d27a1a6d320068a9168464382a49dd65db');
assert.deepEqual(Object.keys(selfNameRoom.changedSource),['src/game.js', 'src/game.css']);
assert.deepEqual(Object.keys(selfNameRoom.sourceEdits),Object.keys(selfNameRoom.changedSource));
const beforeSelfNameRoom=new Map(beforeBath);
for(const [file,edge] of Object.entries(selfNameRoom.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 let source=beforeBath.get(file)??read(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 for(const edit of [...selfNameRoom.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeSelfNameRoom.set(file,source);
}
function afterSelfNameRoom(file,prior){
 const edge=selfNameRoom.changedSource[file];
 if(!edge)return afterBathContact(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterBathContact(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const homeEventNotices=JSON.parse(read('docs/qa/home-event-notices-scope.json'));
assert.equal(homeEventNotices.baseCommit,'265934d832750e72d8859d452c7ef7834b0c01df');
assert.deepEqual(Object.keys(homeEventNotices.changedSource),['src/game.js', 'src/game.css', 'src/home-autonomy.js']);
assert.deepEqual(Object.keys(homeEventNotices.sourceEdits),Object.keys(homeEventNotices.changedSource));
const beforeHomeEventNotices=new Map();
for(const [file,edge] of Object.entries(homeEventNotices.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 let source=beforeSelfNameRoom.get(file)??read(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 for(const edit of [...homeEventNotices.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeHomeEventNotices.set(file,source);
}
function afterHomeEventNotices(file,prior){
 const edge=homeEventNotices.changedSource[file];
 if(!edge)return afterSelfNameRoom(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterSelfNameRoom(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const packedSocial=JSON.parse(read('docs/qa/packed-social-scope.json'));
assert.equal(packedSocial.baseCommit,'119ec1d1e9851e94cc748b13083400b8f486fb5b');
assert.deepEqual(Object.keys(packedSocial.changedSource),['src/game.js', 'src/field-visuals.js']);
assert.deepEqual(Object.keys(packedSocial.sourceEdits),Object.keys(packedSocial.changedSource));
const beforeSocial=new Map();
for(const [file,edge] of Object.entries(packedSocial.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 let source=beforeHomeEventNotices.get(file)??beforeBath.get(file)??read(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 for(const edit of [...packedSocial.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 beforeSocial.set(file,source);
}
function afterPackedSocial(file,prior){
 const edge=packedSocial.changedSource[file];
 if(!edge)return afterHomeEventNotices(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterHomeEventNotices(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const backupFirst=JSON.parse(read('docs/qa/backup-first-scope.json'));
assert.equal(backupFirst.baseCommit,'a950fb7518b787d2c60428689eec86f81092eb88');
assert.deepEqual(Object.keys(backupFirst.changedSource),['src/preservation-box.js', 'src/preservation-box.css']);
assert.deepEqual(Object.keys(backupFirst.sourceEdits),Object.keys(backupFirst.changedSource));
for(const [file,edge] of Object.entries(backupFirst.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 let source=beforeRecovery.get(file)??read(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 for(const edit of [...backupFirst.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);
 if(file==='src/preservation-box.js'){
  const marker='export function renderPreservationBox';
  assert.equal(source.split(marker)[0],read(file).toString('utf8').split(marker)[0]);
 }
}
function afterBackupFirst(file,prior){
 const edge=backupFirst.changedSource[file];
 if(!edge)return afterPackedSocial(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterPackedSocial(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const returnClearance=JSON.parse(read('docs/qa/return-clearance-scope.json'));
assert.equal(returnClearance.baseCommit,'7ef39a43a938cb5ebaf900ebaefb8535c9f2b9e5');
assert.deepEqual(Object.keys(returnClearance.changedSource),['src/game.js', 'src/game.css', 'src/home-autonomy.js']);
for(const [file,edge] of Object.entries(returnClearance.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterBackupFirst(file,edge.after),file);
}
let beforeReturnClearance=beforeSocial.get('src/game.js');
for(const edit of [...returnClearance.jsEdits].reverse()){
 assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
 assert.equal(beforeReturnClearance.split(edit.after).length,2);
 beforeReturnClearance=beforeReturnClearance.replace(edit.after,edit.before);
}
assert.equal(sha(beforeReturnClearance),returnClearance.changedSource['src/game.js'].before);
const autonomy=beforeHomeEventNotices.get('src/home-autonomy.js'),autonomyEdit=returnClearance.autonomyEdit;
assert.equal(autonomy.split(autonomyEdit.after).length,2);
assert.equal(sha(autonomy.replace(autonomyEdit.after,autonomyEdit.before)),returnClearance.changedSource['src/home-autonomy.js'].before);
function afterReturnClearance(file,prior){
 const edge=returnClearance.changedSource[file];
 if(!edge)return afterBackupFirst(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterBackupFirst(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const microPortrait=JSON.parse(read('docs/qa/micro-portrait-scope.json'));
assert.equal(microPortrait.baseCommit,'eba140cbe8d7cd9cdb18526a7657922034a68cd8');
assert.deepEqual(Object.keys(microPortrait.changedSource),['src/game.js', 'src/game.css']);
for(const [file,edge] of Object.entries(microPortrait.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterReturnClearance(file,edge.after),file);
}
let beforeMicroPortrait=beforeReturnClearance;
for(const edit of [...microPortrait.jsEdits].reverse()){
 assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
 assert.equal(beforeMicroPortrait.split(edit.after).length,2);
 beforeMicroPortrait=beforeMicroPortrait.replace(edit.after,edit.before);
}
assert.equal(sha(beforeMicroPortrait),microPortrait.changedSource['src/game.js'].before);
function afterMicroPortrait(file,prior){
 const edge=microPortrait.changedSource[file];
 if(!edge)return afterReturnClearance(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterReturnClearance(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const packedPortrait=JSON.parse(read('docs/qa/packed-portrait-scope.json'));
assert.equal(packedPortrait.baseCommit,'c3b3894378fcb8e8f831de130f98c346f65a5646');
assert.deepEqual(Object.keys(packedPortrait.changedSource),['src/game.js', 'src/game.css']);
for(const [file,edge] of Object.entries(packedPortrait.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterMicroPortrait(file,edge.after),file);
}
let beforePackedPortrait=beforeMicroPortrait;
for(const edit of [...packedPortrait.jsEdits].reverse()){
 assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
 assert.equal(beforePackedPortrait.split(edit.after).length,2);
 beforePackedPortrait=beforePackedPortrait.replace(edit.after,edit.before);
}
assert.equal(sha(beforePackedPortrait),packedPortrait.changedSource['src/game.js'].before);
function afterPackedPortrait(file,prior){
 const edge=packedPortrait.changedSource[file];
 if(!edge)return afterMicroPortrait(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterMicroPortrait(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const denseRepair=JSON.parse(read('docs/qa/dense-portrait-repair-scope.json'));
assert.equal(denseRepair.baseCommit,'7a8d0c9d40b6713f34999faf7e955b83c54c98ed');
assert.deepEqual(Object.keys(denseRepair.changedSource),['src/game.js', 'src/game.css']);
for(const [file,edge] of Object.entries(denseRepair.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterPackedPortrait(file,edge.after),file);
}
let beforeDenseRepair=beforePackedPortrait;
for(const edit of [...denseRepair.jsEdits].reverse()){
 assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
 assert.equal(beforeDenseRepair.split(edit.after).length,2);
 beforeDenseRepair=beforeDenseRepair.replace(edit.after,edit.before);
}
assert.equal(sha(beforeDenseRepair),denseRepair.changedSource['src/game.js'].before);
function afterDenseRepair(file,prior){
 const edge=denseRepair.changedSource[file];
 if(!edge)return afterPackedPortrait(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterPackedPortrait(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const densePortrait=JSON.parse(read('docs/qa/dense-portrait-scope.json'));
assert.equal(densePortrait.baseCommit,'97e07591cfa6fdff5583d191bff7ac818e58398d');
assert.deepEqual(Object.keys(densePortrait.changedSource),['src/game.js', 'src/game.css']);
for(const [file,edge] of Object.entries(densePortrait.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterDenseRepair(file,edge.after),file);
}
let beforeDensePortrait=beforeDenseRepair;
for(const edit of [...densePortrait.jsEdits].reverse()){
 assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
 assert.equal(beforeDensePortrait.split(edit.after).length,2);
 beforeDensePortrait=beforeDensePortrait.replace(edit.after,edit.before);
}
assert.equal(sha(beforeDensePortrait),densePortrait.changedSource['src/game.js'].before);
function afterDensePortrait(file,prior){
 const edge=densePortrait.changedSource[file];
 if(!edge)return afterDenseRepair(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterDenseRepair(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const midPortrait=JSON.parse(read('docs/qa/mid-portrait-scope.json'));
assert.equal(midPortrait.baseCommit,'b5d39526873155c8a9ff80c5a5058511835921a5');
assert.deepEqual(Object.keys(midPortrait.changedSource),['src/game.js', 'src/game.css']);
for(const [file,edge] of Object.entries(midPortrait.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterDensePortrait(file,edge.after),file);
}
let beforeMidPortrait=beforeDensePortrait;
for(const edit of [...midPortrait.jsEdits].reverse()){
 assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
 assert.equal(beforeMidPortrait.split(edit.after).length,2);
 beforeMidPortrait=beforeMidPortrait.replace(edit.after,edit.before);
}
assert.equal(sha(beforeMidPortrait),midPortrait.changedSource['src/game.js'].before);
function afterMidPortrait(file,prior){
 const edge=midPortrait.changedSource[file];
 if(!edge)return afterDensePortrait(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterDensePortrait(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const healthHome=JSON.parse(read('docs/qa/health-home-scope.json'));
assert.equal(healthHome.baseCommit,'13957ca31b03135fdcb1240390d65f870619a41e');
assert.deepEqual(Object.keys(healthHome.changedSource),['src/game.js', 'src/game.css']);
for(const [file,edge] of Object.entries(healthHome.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterMidPortrait(file,edge.after),file);
}
let beforeHealthHome=beforeMidPortrait;
for(const edit of [...healthHome.jsEdits].reverse()){
 assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
 assert.equal(beforeHealthHome.split(edit.after).length,2);
 beforeHealthHome=beforeHealthHome.replace(edit.after,edit.before);
}
assert.equal(sha(beforeHealthHome),healthHome.changedSource['src/game.js'].before);
function afterHealthHome(file,prior){
 const edge=healthHome.changedSource[file];
 if(!edge)return afterMidPortrait(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterMidPortrait(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const tightFamily=JSON.parse(read('docs/qa/tight-family-scope.json'));
assert.equal(tightFamily.baseCommit,'5252931b1b7c78f23b95cc360823f4bf3155491a');
assert.deepEqual(Object.keys(tightFamily.changedSource),['src/game.js', 'src/game.css']);
for(const [file,edge] of Object.entries(tightFamily.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterHealthHome(file,edge.after),file);
}
let beforeTightFamily=beforeHealthHome;
for(const edit of [...tightFamily.jsEdits].reverse()){
 assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
 assert.equal(beforeTightFamily.split(edit.after).length,2);
 beforeTightFamily=beforeTightFamily.replace(edit.after,edit.before);
}
assert.equal(sha(beforeTightFamily),tightFamily.changedSource['src/game.js'].before);
function afterTightFamily(file,prior){
 const edge=tightFamily.changedSource[file];
 if(!edge)return afterHealthHome(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterHealthHome(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const shortHome=JSON.parse(read('docs/qa/short-home-scope.json'));
assert.equal(shortHome.baseCommit,'c8d5b359edb61e10d59bd066bef820b04667bbe8');
assert.deepEqual(Object.keys(shortHome.changedSource),['src/game.css']);
for(const [file,edge] of Object.entries(shortHome.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterTightFamily(file,edge.after),file);
}
function afterShortHome(file,prior){
 const edge=shortHome.changedSource[file];
 if(!edge)return afterTightFamily(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterTightFamily(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const dropRouting=JSON.parse(read('docs/qa/drop-routing-scope.json'));
assert.equal(dropRouting.baseCommit,'7e9e27d38939582d1bb52d2eb1e3881b9dab47d9');
assert.deepEqual(Object.keys(dropRouting.changedSource),['src/game.js', 'src/game.css']);
for(const [file,edge] of Object.entries(dropRouting.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterShortHome(file,edge.after),file);
}
function afterDropRouting(file,prior){
 const edge=dropRouting.changedSource[file];
 if(!edge)return afterShortHome(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterShortHome(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const profileReadable=JSON.parse(read('docs/qa/profile-readable-scope.json'));
assert.equal(profileReadable.baseCommit,'52339f5eee3d29532502a088235823bf31069991');
assert.deepEqual(Object.keys(profileReadable.changedSource),['src/game.js', 'src/game.css']);
for(const [file,edge] of Object.entries(profileReadable.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterDropRouting(file,edge.after),file);
}
function afterProfileReadable(file,prior){
 const edge=profileReadable.changedSource[file];
 if(!edge)return afterDropRouting(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterDropRouting(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const familyReadable=JSON.parse(read('docs/qa/family-readable-scope.json'));
assert.equal(familyReadable.baseCommit,'5a6f4944f3cb1a9a5ad404c086fc45810e33b928');
assert.deepEqual(Object.keys(familyReadable.changedSource),['src/game.js', 'src/game.css']);
for(const [file,edge] of Object.entries(familyReadable.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterProfileReadable(file,edge.after),file);
}
function afterFamilyReadable(file,prior){
 const edge=familyReadable.changedSource[file];
 if(!edge)return afterProfileReadable(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterProfileReadable(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const homeGoodbyePoll=JSON.parse(read('docs/qa/home-goodbye-poll-scope.json'));
assert.equal(homeGoodbyePoll.baseCommit,'b1bcf1129d3302250d18f4f183258edba054a049');
assert.deepEqual(Object.keys(homeGoodbyePoll.changedSource),['src/game.js']);
for(const [file,edge] of Object.entries(homeGoodbyePoll.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterFamilyReadable(file,edge.after),file);
}
function afterHomeGoodbyePoll(file,prior){
 const edge=homeGoodbyePoll.changedSource[file];
 if(!edge)return afterFamilyReadable(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterFamilyReadable(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const homeUpperPerch=JSON.parse(read('docs/qa/home-upper-perch-controls-scope.json'));
assert.equal(homeUpperPerch.baseCommit,'54f793b0bc8d64c33f01f60fbf130dcb72fb5ddf');
assert.deepEqual(Object.keys(homeUpperPerch.changedSource),['src/game.css']);
for(const [file,edge] of Object.entries(homeUpperPerch.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterHomeGoodbyePoll(file,edge.after),file);
}
function afterHomeUpperPerch(file,prior){
 const edge=homeUpperPerch.changedSource[file];
 if(!edge)return afterHomeGoodbyePoll(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterHomeGoodbyePoll(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const lifeMenuFirst=JSON.parse(read('docs/qa/life-menu-memory-first-scope.json'));
assert.equal(lifeMenuFirst.baseCommit,'61e21975360d5f328604711a198b38d63128eb9f');
assert.deepEqual(Object.keys(lifeMenuFirst.changedSource),['src/game.js', 'src/game.css', 'src/life-menu-icons.js']);
for(const [file,edge] of Object.entries(lifeMenuFirst.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterHomeUpperPerch(file,edge.after),file);
}
function afterLifeMenuFirst(file,prior){
 const edge=lifeMenuFirst.changedSource[file];
 if(!edge)return afterHomeUpperPerch(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterHomeUpperPerch(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const studioDraftGuard=JSON.parse(read('docs/qa/studio-draft-guard-scope.json'));
assert.equal(studioDraftGuard.baseCommit,'491caedd010a35f178dc92e070720f91889b8bfe');
assert.deepEqual(Object.keys(studioDraftGuard.changedSource),['src/studio.js']);
assert.deepEqual(Object.keys(studioDraftGuard.sourceEdits),Object.keys(studioDraftGuard.changedSource));
for(const [file,edge] of Object.entries(studioDraftGuard.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 let source=read(file).toString('utf8');
 assert.equal(sha(source),edge.after,file);
 for(const edit of [...studioDraftGuard.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),edge.before,file);
}
function afterStudioDraftGuard(file,prior){
 const edge=studioDraftGuard.changedSource[file];
 if(!edge)return afterLifeMenuFirst(file,prior);
 assert.equal(edge.before,prior,file);
 assert.equal(sha(read(file)),edge.after,file);
 return edge.after;
}
const studioFirstWork=JSON.parse(read('docs/qa/studio-first-work-scope.json'));
assert.equal(studioFirstWork.baseCommit,'877d564362e64b0ab5cba1aba671fd3cf7d11175');
assert.deepEqual(Object.keys(studioFirstWork.changedSource),['src/app.js', 'src/studio.js', 'src/studio.css']);
for(const [file,edge] of Object.entries(studioFirstWork.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterStudioDraftGuard(file,edge.after),file);
}
function afterStudioFirstWork(file,prior){
 const edge=studioFirstWork.changedSource[file];
 if(!edge)return afterStudioDraftGuard(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterStudioDraftGuard(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const gardenDock=JSON.parse(read('docs/qa/garden-dock-readable-scope.json'));
assert.equal(gardenDock.baseCommit,'d5252f610ae8505d61f647aa6a416361c11b8111');
assert.deepEqual(Object.keys(gardenDock.changedSource),['src/encounter-ui.js', 'src/encounter-ui.css', 'src/garden-friend-cards.js', 'src/garden-about-booklet.js', 'src/garden-companion-ui.js']);
for(const [file,edge] of Object.entries(gardenDock.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterStudioFirstWork(file,edge.after),file);
}
function afterGardenDock(file,prior){
 const edge=gardenDock.changedSource[file];
 if(!edge)return afterStudioFirstWork(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterStudioFirstWork(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const observationClue=JSON.parse(read('docs/qa/garden-observation-clue-scope.json'));
assert.equal(observationClue.baseCommit,'c2d99e517bc684b5132026cc4ffd9df6bcf347e7');
assert.deepEqual(Object.keys(observationClue.changedSource),['src/encounter-ui.js','src/encounter-ui.css']);
for(const [file,edge] of Object.entries(observationClue.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterGardenDock(file,edge.after),file);
}
function afterObservationClue(file,prior){
 const edge=observationClue.changedSource[file];
 if(!edge)return afterGardenDock(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterGardenDock(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const homeNames=JSON.parse(read('docs/qa/home-identity-labels-scope.json'));
assert.equal(homeNames.baseCommit,'89678011c4ef7391a9ce32649e52aa1cd22f47f1');
assert.deepEqual(Object.keys(homeNames.changedSource),['src/game.js','src/game.css']);
for(const [file,edge] of Object.entries(homeNames.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterObservationClue(file,edge.after),file);
}
function afterHomeNames(file,prior){
 const edge=homeNames.changedSource[file];
 if(!edge)return afterObservationClue(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterObservationClue(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const solitaryIdle=JSON.parse(read('docs/qa/home-idle-solitary-scope.json'));
assert.equal(solitaryIdle.baseCommit,'cb8eeb7feb5322f0c03f65b84be755257757042e');
assert.deepEqual(Object.keys(solitaryIdle.changedSource),['src/home-atmosphere.js']);
for(const [file,edge] of Object.entries(solitaryIdle.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterHomeNames(file,edge.after),file);
}
function afterSolitaryIdle(file,prior){
 const edge=solitaryIdle.changedSource[file];
 if(!edge)return afterHomeNames(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterHomeNames(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const personalityIdle=JSON.parse(read('docs/qa/home-idle-personality-scope.json'));
assert.equal(personalityIdle.baseCommit,'f74d91aa65e2acfa142eef4cd6a0f4d1434e4cd7');
assert.deepEqual(Object.keys(personalityIdle.changedSource),['src/game.js','src/home-atmosphere.js']);
for(const [file,edge] of Object.entries(personalityIdle.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterSolitaryIdle(file,edge.after),file);
}
function afterPersonalityIdle(file,prior){
 const edge=personalityIdle.changedSource[file];
 if(!edge)return afterSolitaryIdle(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterSolitaryIdle(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const diaryAccess=JSON.parse(read('docs/qa/diary-access-scope.json'));
assert.equal(diaryAccess.baseCommit,'d54549890c014af9b6fa9ca916c005542c88fa32');
assert.deepEqual(Object.keys(diaryAccess.changedSource),['src/game.js','src/diary-paper.js','src/diary-paper.css']);
for(const [file,edge] of Object.entries(diaryAccess.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterPersonalityIdle(file,edge.after),file);
}
function afterDiaryAccess(file,prior){
 const edge=diaryAccess.changedSource[file];
 if(!edge)return afterPersonalityIdle(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterPersonalityIdle(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const compactSibling=JSON.parse(read('docs/qa/compact-room-sibling-scope.json'));
assert.equal(compactSibling.baseCommit,'4bc9f000867879e7e5838cbd4283b53bf959447e');
assert.deepEqual(Object.keys(compactSibling.changedSource),['src/game.css']);
for(const [file,edge] of Object.entries(compactSibling.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterDiaryAccess(file,edge.after),file);
}
function afterCompactSibling(file,prior){
 const edge=compactSibling.changedSource[file];
 if(!edge)return afterDiaryAccess(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterDiaryAccess(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const navigationReading=JSON.parse(read('docs/qa/home-navigation-reading-scope.json'));
assert.equal(navigationReading.baseCommit,'c6f44b2d1b74fda202ca4b8c6dc50dbe8d63981f');
assert.deepEqual(Object.keys(navigationReading.changedSource),['src/game.js','src/game.css']);
for(const [file,edge] of Object.entries(navigationReading.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterCompactSibling(file,edge.after),file);
}
function afterNavigationReading(file,prior){
 const edge=navigationReading.changedSource[file];
 if(!edge)return afterCompactSibling(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterCompactSibling(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const diaryDeferred=JSON.parse(read('docs/qa/diary-deferred-scope.json'));
assert.equal(diaryDeferred.baseCommit,'69f35c35382c6d9e1eb2f9bd76c9f16cdab1b416');
assert.deepEqual(Object.keys(diaryDeferred.changedSource),['src/game.js','src/diary-paper.js']);
for(const [file,edge] of Object.entries(diaryDeferred.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterNavigationReading(file,edge.after),file);
}
function afterDiaryDeferred(file,prior){
 const edge=diaryDeferred.changedSource[file];
 if(!edge)return afterNavigationReading(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterNavigationReading(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const guidePlacement=JSON.parse(read('docs/qa/first-care-placement-scope.json'));
assert.equal(guidePlacement.baseCommit,'6647621c70e7f01d0ee9bbede5bc8de260c4dd19');
assert.deepEqual(Object.keys(guidePlacement.changedSource),['src/first-care-guide.js','src/game.js','src/game-chrome.js','src/game.css']);
for(const [file,edge] of Object.entries(guidePlacement.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterDiaryDeferred(file,edge.after),file);
}
function afterGuidePlacement(file,prior){
 const edge=guidePlacement.changedSource[file];
 if(!edge)return afterDiaryDeferred(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterDiaryDeferred(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
const gathering=JSON.parse(read('docs/qa/garden-gathering-touch-scope.json'));
assert.equal(gathering.baseCommit,'01cdba3acb248606144fe10529dfccd6bfddca8a');
assert.deepEqual(Object.keys(gathering.changedSource),['src/garden-actor-motion.js']);
for(const [file,edge] of Object.entries(gathering.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),edge.after,file);
}
function afterGathering(file,prior){
 const edge=gathering.changedSource[file];
 if(!edge)return afterGuidePlacement(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterGuidePlacement(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
for(const [file,edge] of Object.entries(placement.changedSource)){
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterGathering(file,edge.after),file);
}
function afterPlacement(file,prior){
 const edge=placement.changedSource[file];
 if(!edge)return afterGathering(file,prior);
 assert.equal(edge.before,prior,file);
 const final=afterGathering(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
function afterTitleWebp(file,prior){
 const edge=titleWebp.changedSource[file];
 if(!edge)return afterPlacement(file,prior);
 assert.equal(edge.before,prior,file);
 assert.notEqual(edge.before,edge.after,file);
 const final=afterPlacement(file,edge.after);
 assert.equal(sha(read(file)),final,file);
 return final;
}
function afterStartup(file,prior){
 const edge=startup.changedSource[file];
 if(!edge)return afterTitleWebp(file,prior);
 assert.equal(edge.before,prior,file);
 assert.notEqual(edge.before,edge.after,file);
 return afterTitleWebp(file,edge.after);
}
function afterTitle(file,prior){
 const edge=title.changedSource[file];
 if(edge){
  assert.equal(edge.before,prior,file);
  assert.notEqual(edge.before,edge.after,file);
  assert.equal(sha(read(file)),afterTitleWebp(file,edge.after),file);
 }
 return afterStartup(file,edge?.after??prior);
}
function afterRetry(file,prior){
 const edge=retry.changedSource[file];
 if(edge)assert.equal(edge.before,prior,file);
 return afterTitle(file,edge?.after??prior);
}
for(const [file,edge] of Object.entries(retry.changedSource)){
 assert.match(file,/^src\/[a-z0-9-]+\.(js|css)$/);
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterTitle(file,edge.after),file);
}
const choices=JSON.parse(read('docs/qa/play-choices-scope.json'));
assert.equal(choices.baseCommit,'c713a44dcae97ba133d4894a0dd32c511bfb5965');
function afterChoices(file,prior){
 const edge=choices.changedSource[file];
 if(edge)assert.equal(edge.before,prior,file);
 return afterRetry(file,edge?.after??prior);
}
for(const [file,edge] of Object.entries(choices.changedSource)){
 assert.match(file,/^src\/[a-z0-9-]+\.(js|css)$/);
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterRetry(file,edge.after),file);
}
const voice=JSON.parse(read('docs/qa/bird-voice-scope.json'));
assert.equal(voice.baseCommit,'c262cab2ede52768695f51954a17be4dcb37de90');
function afterVoice(file,prior){
 const edge=voice.changedSource[file];
 if(edge)assert.equal(edge.before,prior,file);
 return afterChoices(file,edge?.after??prior);
}
for(const [file,edge] of Object.entries(voice.changedSource)){
 assert.match(file,/^src\/[a-z0-9-]+\.(js|css)$/);
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterChoices(file,edge.after),file);
}
const guide=JSON.parse(read('docs/qa/first-meeting-scope.json'));
assert.equal(guide.baseCommit,'06dd6d07350dea9dfd98c5dc8c15cc582ddfa5d3');
function afterGuide(file,prior){
 const edge=guide.changedSource[file];
 if(edge)assert.equal(edge.before,prior,file);
 return afterVoice(file,edge?.after??prior);
}
for(const [file,edge] of Object.entries(guide.changedSource)){
 assert.match(file,/^src\/[a-z0-9-]+\.(js|css)$/);
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterVoice(file,edge.after),file);
}
function afterLetter(file,prior){
 const edge=letter.changedSource[file];
 if(edge)assert.equal(edge.before,prior,file);
 return afterGuide(file,edge?.after??prior);
}
for(const [file,edge] of Object.entries(letter.changedSource)){
 assert.match(file,/^src\/[a-z0-9-]+\.(js|css)$/);
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterGuide(file,edge.after),file);
}
// Retain every older ledger. Only an exact prior digest may advance to the
// reviewed mobile release and the new runtime bytes must also match exactly.
for(const [file,edge] of Object.entries(scope.changedSource)){
 assert.match(file,/^src\/[a-z0-9-]+\.(js|css)$/);
 assert.match(edge.before,/^[0-9a-f]{64}$/);
 assert.notEqual(edge.before,edge.after,file);
 assert.equal(sha(read(file)),afterLetter(file,edge.after),file);
}
export function afterMobileCare(file,prior){
 const edge=scope.changedSource[file];
 if(edge)assert.equal(edge.before,prior,file);
 const latest=afterLetter(file,edge?.after??prior);
 if(file!==homeSelectionFile)return afterGuestHomes(file,afterRoomV9(file,afterTapIdentity(file,afterObservationInput(file,afterPartObservation(file,afterFurnitureToyGarden(file,afterFurnitureTap(file,afterReunionFurniture(file,afterSiblingWaterReunion(file,afterSiblingReunion(file,afterGrowthSibling(file,afterDiaryGladeOuting(file,afterPairGladeHome(file,afterPairGlade(file,afterFamilyRelayGarden(file,afterFurnitureGarden(file,afterFurniturePair(file,afterFurnitureContinuation(file,afterFurnitureChoice(file,afterGardenSignal(file,afterFamilyRelay(file,afterGrowthParent(file,afterHomeWaterArt(file,afterHomeWaterRecall(file,afterHomeBath(file,afterHomeLadder(file,afterHomeSwing(file,afterPhotoFurnitureFallback(file,afterNaturalPerchCatalog(file,afterNaturalPerch(file,afterFamilySwing(file,afterSharedBranch(file,afterRoomReceipt(file,afterRoomWish(file,afterRoomPair(file,afterRainPlay(file,afterDewWindow(file,afterBoatBath(file,afterBranchOrder(file,afterBranchAlbum(file,afterWaterPaper(file,afterCareMotionResume(file,afterToyObservation(file,afterToyTurn(file,afterLeafDistance(file,afterRoomCompanion(file,afterFamilyWaterHomeChoices(file,afterParentWaterToday(file,afterToyWatchSaveRead(file,afterParentWaterDays(file,afterSoloGardenArrival(file,afterSoloGladeHomecoming(file,afterHomePairGardenHomecoming(file,afterHomePairGardenGuide(file,afterHomePairDiarySafe(file,afterHomePairCues(file,afterGrowthDiaryHome(file,afterFamilyWatersideHome(file,afterSoloParentWater(file,afterSoloWatersideRecall(file,afterSoloSignalOuting(file,afterGladeReturn(file,afterFamilyGlade(file,afterParentWaterCompare(file,afterParentWaterMemory(file,afterParentWaterReply(file,afterParentWaterOuting(file,afterFriendWaterHome(file,afterWaterDiaryReunion(file,afterFriendWaterDiary(file,afterDiaryGrowthPlay(file,afterFriendGardenObservation(file,afterFriendVisitDiary(file,afterFriendHomeWelcome(file,afterCompanionReunionWater(file,afterCompanionFamilyWater(file,afterCompanionWaterDiary(file,afterCompanionDuoWater(file,afterCompanionWaterReturn(file,afterCompanionWaterObservation(file,afterWelcomeFold(file,latest)))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))));
 assert.equal(latest,homeSelectionEdge.before,file);
 assert.equal(sha(readBeforeGardenReturn(file)),homeSelectionEdge.after,file);
 assert.equal(homeSelectionEdge.after,gardenReturnEdge.before,file);
 assert.equal(sha(readBeforeOutbound(file)),gardenReturnEdge.after,file);
 assert.equal(gardenReturnEdge.after,outboundEdge.before,file);
 assert.equal(sha(readBeforeWide(file)),outboundEdge.after,file);
 assert.equal(outboundEdge.after,wideOutboundEdge.before,file);
 assert.equal(sha(readBeforeWelcomeFold(file)),wideOutboundEdge.after,file);
 return afterGuestHomes(file,afterRoomV9(file,afterTapIdentity(file,afterObservationInput(file,afterPartObservation(file,afterFurnitureToyGarden(file,afterFurnitureTap(file,afterReunionFurniture(file,afterSiblingWaterReunion(file,afterSiblingReunion(file,afterGrowthSibling(file,afterDiaryGladeOuting(file,afterPairGladeHome(file,afterPairGlade(file,afterFamilyRelayGarden(file,afterFurnitureGarden(file,afterFurniturePair(file,afterFurnitureContinuation(file,afterFurnitureChoice(file,afterGardenSignal(file,afterFamilyRelay(file,afterGrowthParent(file,afterHomeWaterArt(file,afterHomeWaterRecall(file,afterHomeBath(file,afterWelcomeFold(file,wideOutboundEdge.after))))))))))))))))))))))))));
}
export function previousMobileCss(file,source){
 if(file!=='src/game.css')return source;
 source=previousDecorShelfCss(source);
 // Undo only the new, measured short-nest CSS edge before checking every
 // older release; its previous hash must equal the prior room-art edge.
 const latestEdge=homeBath.changedSource[file];
 assert.equal(sha(source),latestEdge.after,file);
 for(const edit of [...homeBath.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after,file);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,()=>edit.before);
 }
 assert.equal(sha(source),latestEdge.before,file);
 assert.equal(sha(source),roomArt.changedSource[file].after);
 assert.ok(roomArt.cssAppend&&source.endsWith(roomArt.cssAppend));
 source=source.slice(0,-roomArt.cssAppend.length);
 assert.equal(sha(source),roomArt.changedSource[file].before);
 assert.equal(sha(source),welcomeFold.changedSource[file].after);
 assert.ok(source.endsWith(welcomeFold.cssAppend));
 source=source.slice(0,-welcomeFold.cssAppend.length);
 assert.equal(sha(source),welcomeFold.changedSource[file].before);
 assert.equal(sha(source),wideOutboundEdge.after);
 assert.ok(source.endsWith(wideOutbound.cssAppend));
 source=source.slice(0,-wideOutbound.cssAppend.length);
 assert.equal(sha(source),wideOutboundEdge.before);
 assert.equal(sha(source),outboundEdge.after);
 assert.ok(source.endsWith(outbound.cssAppend));
 source=source.slice(0,-outbound.cssAppend.length);
 assert.equal(sha(source),outboundEdge.before);
 assert.equal(sha(source),gardenReturnEdge.after);
 assert.ok(source.endsWith(gardenReturn.cssAppend));
 source=source.slice(0,-gardenReturn.cssAppend.length);
 assert.equal(sha(source),gardenReturnEdge.before);
 assert.equal(sha(source),homeSelectionEdge.after);
 assert.ok(source.endsWith(homeSelection.cssAppend));
 source=source.slice(0,-homeSelection.cssAppend.length);
 assert.equal(sha(source),homeSelectionEdge.before);
 // Undo the initial save retry before the older reviewed rules.
 assert.equal(sha(source),startRetry.changedSource[file].after);
 source=beforeStartRetry.get(file);
 assert.equal(sha(source),startRetry.changedSource[file].before);
 assert.equal(sha(source),rosterSearch.changedSource[file].after);
 source=beforeRosterSearch.get(file);
 assert.equal(sha(source),rosterSearch.changedSource[file].before);
 // Undo the latest verified decoration edge, then the name, guide and watch edges.
 assert.equal(sha(source),decorOwned.changedSource[file].after);
 assert.ok(source.endsWith(decorOwned.cssAppend));
 source=source.slice(0,-decorOwned.cssAppend.length);
 assert.equal(sha(source),decorOwned.changedSource[file].before);
 assert.equal(sha(source),roomNameEdge.after);
 assert.ok(source.endsWith(roomNameClearance.cssAppend));
 source=source.slice(0,-roomNameClearance.cssAppend.length);
 assert.equal(sha(source),roomNameEdge.before);
 assert.equal(sha(source),guideClearance.changedSource[file].after);
 source=beforeGuideClearance.get(file);
 assert.equal(sha(source),guideClearance.changedSource[file].before);
 assert.equal(sha(source),nestWatch.changedSource[file].after);
 source=beforeNestWatch.get(file);
 assert.equal(sha(source),nestWatch.changedSource[file].before);
 assert.equal(sha(source),mealContact.changedSource[file].after);
 for(const edit of [...mealContact.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),mealContact.changedSource[file].before);
 assert.equal(sha(source),bathContact.changedSource[file].after);
 for(const edit of [...bathContact.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),bathContact.changedSource[file].before);
 assert.equal(sha(source),selfNameRoom.changedSource[file].after);
 for(const edit of [...selfNameRoom.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),selfNameRoom.changedSource[file].before);
 assert.equal(sha(source),homeEventNotices.changedSource[file].after);
 for(const edit of [...homeEventNotices.sourceEdits[file]].reverse()){
  assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
  assert.equal(source.split(edit.after).length,2,file);
  source=source.replace(edit.after,edit.before);
 }
 assert.equal(sha(source),homeEventNotices.changedSource[file].before);
 assert.equal(sha(source),returnClearance.changedSource[file].after);
 assert.ok(returnClearance.cssAppend.length&&source.endsWith(returnClearance.cssAppend));
 source=source.slice(0,-returnClearance.cssAppend.length);
 assert.equal(sha(source),returnClearance.changedSource[file].before);
 assert.equal(sha(source),microPortrait.changedSource[file].after);
 assert.ok(microPortrait.cssAppend.length&&source.endsWith(microPortrait.cssAppend));
 source=source.slice(0,-microPortrait.cssAppend.length);
 assert.equal(sha(source),microPortrait.changedSource[file].before);
 assert.equal(sha(source),packedPortrait.changedSource[file].after);
 assert.ok(packedPortrait.cssAppend.length&&source.endsWith(packedPortrait.cssAppend));
 source=source.slice(0,-packedPortrait.cssAppend.length);
 assert.equal(sha(source),packedPortrait.changedSource[file].before);
 assert.equal(sha(source),denseRepair.changedSource[file].after);
 assert.ok(denseRepair.cssAppend.length&&source.endsWith(denseRepair.cssAppend));
 source=source.slice(0,-denseRepair.cssAppend.length);
 assert.equal(sha(source),denseRepair.changedSource[file].before);
 assert.equal(sha(source),densePortrait.changedSource[file].after);
 assert.ok(densePortrait.cssAppend.length&&source.endsWith(densePortrait.cssAppend));
 source=source.slice(0,-densePortrait.cssAppend.length);
 assert.equal(sha(source),densePortrait.changedSource[file].before);
 assert.equal(sha(source),midPortrait.changedSource[file].after);
 assert.ok(midPortrait.cssAppend.length&&source.endsWith(midPortrait.cssAppend));
 source=source.slice(0,-midPortrait.cssAppend.length);
 assert.equal(sha(source),midPortrait.changedSource[file].before);
 assert.equal(sha(source),healthHome.changedSource[file].after);
 assert.ok(healthHome.cssAppend.length&&source.endsWith(healthHome.cssAppend));
 source=source.slice(0,-healthHome.cssAppend.length);
 assert.equal(sha(source),healthHome.changedSource[file].before);
 assert.equal(sha(source),tightFamily.changedSource[file].after);
 assert.ok(tightFamily.cssAppend.length&&source.endsWith(tightFamily.cssAppend));
 source=source.slice(0,-tightFamily.cssAppend.length);
 assert.equal(sha(source),tightFamily.changedSource[file].before);
 assert.equal(sha(source),shortHome.changedSource[file].after);
 assert.ok(shortHome.cssAppend.length&&source.endsWith(shortHome.cssAppend));
 source=source.slice(0,-shortHome.cssAppend.length);
 assert.equal(sha(source),shortHome.changedSource[file].before);
 assert.equal(sha(source),dropRouting.changedSource[file].after);
 assert.ok(dropRouting.cssAppend.length&&source.endsWith(dropRouting.cssAppend));
 source=source.slice(0,-dropRouting.cssAppend.length);
 assert.equal(sha(source),dropRouting.changedSource[file].before);
 assert.equal(sha(source),profileReadable.changedSource[file].after);
 assert.ok(profileReadable.cssAppend.length&&source.endsWith(profileReadable.cssAppend));
 source=source.slice(0,-profileReadable.cssAppend.length);
 assert.equal(sha(source),profileReadable.changedSource[file].before);
 assert.equal(sha(source),familyReadable.changedSource[file].after);
 assert.ok(familyReadable.cssAppend.length&&source.endsWith(familyReadable.cssAppend));
 source=source.slice(0,-familyReadable.cssAppend.length);
 assert.equal(sha(source),familyReadable.changedSource[file].before);
 assert.equal(sha(source),homeUpperPerch.changedSource[file].after);
 assert.ok(homeUpperPerch.cssAppend.length&&source.endsWith(homeUpperPerch.cssAppend));
 source=source.slice(0,-homeUpperPerch.cssAppend.length);
 assert.equal(sha(source),homeUpperPerch.changedSource[file].before);
 assert.equal(sha(source),lifeMenuFirst.changedSource[file].after);
 assert.ok(lifeMenuFirst.cssAppend.length&&source.endsWith(lifeMenuFirst.cssAppend));
 source=source.slice(0,-lifeMenuFirst.cssAppend.length);
 assert.equal(sha(source),lifeMenuFirst.changedSource[file].before);
 assert.equal(sha(source),homeNames.changedSource[file].after);
 assert.ok(homeNames.cssAppend.length&&source.endsWith(homeNames.cssAppend));
 source=source.slice(0,-homeNames.cssAppend.length);
 assert.equal(sha(source),homeNames.changedSource[file].before);
 assert.equal(sha(source),compactSibling.changedSource[file].after);
 assert.equal(source.split(compactSibling.selector.after).length,compactSibling.selector.count+1);
 source=source.replaceAll(compactSibling.selector.after,compactSibling.selector.before);
 assert.equal(sha(source),compactSibling.changedSource[file].before);
 assert.equal(sha(source),navigationReading.changedSource[file].after);
 assert.ok(navigationReading.cssAppend.length&&source.endsWith(navigationReading.cssAppend));
 source=source.slice(0,-navigationReading.cssAppend.length);
 assert.equal(sha(source),navigationReading.changedSource[file].before);
 assert.equal(sha(source),guidePlacement.changedSource[file].after);
 assert.ok(guidePlacement.cssAppend.length&&source.endsWith(guidePlacement.cssAppend));
 source=source.slice(0,-guidePlacement.cssAppend.length);
 assert.equal(sha(source),guidePlacement.changedSource[file].before);
 assert.equal(sha(source),retry.changedSource[file].after);
 assert.equal(source.split(retry.cssInsert).length,2);
 source=source.replace(retry.cssInsert,'');
 assert.equal(sha(source),guide.changedSource[file].after);
 assert.equal(source.split(guide.cssInsert).length,2);
 source=source.replace(guide.cssInsert,'');
 assert.equal(sha(source),letter.changedSource[file].after);
 assert.equal(source.split(letter.cssInsert).length,2);
 source=source.replace(letter.cssInsert,'');
 assert.equal(sha(source),scope.changedSource[file].after);
 for(const part of scope.insertions){
   assert.equal(source.split(part).length,2);
   source=source.replace(part,'');
 }
 assert.ok(scope.cssAppend.length&&source.endsWith(scope.cssAppend));
 source=source.slice(0,-scope.cssAppend.length);
 assert.equal(sha(source),scope.changedSource[file].before);
 return source;
}

