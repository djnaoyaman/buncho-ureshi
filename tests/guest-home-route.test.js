import {createLegacyEdWorld as createWorld} from './fixtures/legacy-ed-world.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {serializeWorld,parseSave,friendHomeHost,travelTo,createBird} from '../src/engine.js';
import {guestCard,guestRoute} from '../src/guest-home-route.js';
import {GARDENS} from '../src/data/gardens.js';
const make=()=>createWorld(Date.UTC(2026,11,30),42);
const ui={panel:'friends',selected:'b1',busy:false,view:8,pendingReturn:false};
for(const [key,hosts,garden,name] of [['finches',['kibi','awa'],'komugi','栗いろの実り庭'],['cockatiel',['edo-cockatiel'],'kazaguruma','紅の丘の庭']]){
 for(const invited of [false,true])test(key+' invited='+invited,()=>{
  const w=make(),save=serializeWorld(w),card=guestCard(key,invited);
  assert.equal(GARDENS.length,35);assert.equal(card.gardenName,name);assert.deepEqual(card.hosts,hosts);
  const token={key,action:card.action,view:8,worldId:w.worldId,revision:w.revision,birdId:'b1'};
  const route=guestRoute(w,token,invited,ui);
  assert.deepEqual(route,invited?{kind:'guest-home',key,birdId:'b1'}:{kind:'select-garden',key,gardenId:garden,birdId:'b1'});
  assert.equal(guestRoute(w,token,!invited,ui),null);
  for(const change of [{view:9},{selected:'awa'},{pendingReturn:true},{panel:'outdoors'},{busy:true}])
    assert.equal(guestRoute(w,token,invited,{...ui,...change}),null);
  for(const change of [{worldId:'other'},{revision:w.revision+1},{key:'__proto__'},{key:'b1'},{key:[key]},{birdId:'edo-cockatiel'}])
    assert.equal(guestRoute(w,{...token,...change},invited,ui),null);
  for(const guard of [c=>c.encounters.raptor.active={},c=>c.encounters.garden.open=true,c=>c.encounters.active={},c=>c.birds[0].action.kind='nest',c=>c.field.place='friend']){
   const c=structuredClone(w);guard(c);assert.equal(guestRoute(c,token,invited,ui),null);
  }
  assert.equal(serializeWorld(w),save);assert.deepEqual(parseSave(save),w);
 });
}
test('three hosts and two addresses never alias a real sparrow named Edo',()=>{
 const w=make(),friend=createBird(w,{name:'エド',stage:'adult',home:'visitor'});
 assert.equal(w.birds[0].name,friend.name);assert.notEqual(w.birds[0].id,friend.id);
 assert.equal(guestCard('cockatiel',true).subtitle,'オカメインコ');
 const original=serializeWorld(w);
 for(const id of ['kibi','awa','edo-cockatiel','finches','cockatiel']){
  assert.equal(friendHomeHost(w,id),null);assert.throws(()=>travelTo(w,'friend',id));
 }
 assert.equal(serializeWorld(w),original);assert.ok(travelTo(w,'friend',friend.id).changed);
 assert.equal(w.field.hostId,friend.id);assert.ok(travelTo(w,'home').changed);
 assert.deepEqual(parseSave(serializeWorld(w)),w);
});
import {guestHouseCards} from '../src/guest-home-route.js';
test('one shared household plus one cockatiel destination in existing carousel',()=>{
 for(const finches of [false,true])for(const cockatiel of [false,true]){
  const html=guestHouseCards({finches,cockatiel});
  assert.equal(html.match(/class="game-friend-house"/g).length,2);
  assert.equal(html.match(/<image /g).length,3);
  assert.ok(html.includes('data-guest-destination="finches" data-guest-action="'+(finches?'visit':'meet')+'"'));
  assert.ok(html.includes('data-guest-destination="cockatiel" data-guest-action="'+(cockatiel?'visit':'meet')+'"'));
  assert.ok(html.includes('オカメインコ・エドのおうち'));
  assert.doesNotMatch(html,/data-field-host|data-field-invite|data-field-travel|data-friend-card|data-bird-id/);
 }
 assert.equal(guestHouseCards({finches:1,cockatiel:'true'}),'');
});

test('front view of Edo has its own source and room for both crest and toes',()=>{
 const html=guestHouseCards({finches:false,cockatiel:false});
 assert.doesNotMatch(html,/awa-kibi-edo/);
 assert.equal(html.match(/awa-idle[.]webp/g).length,1);
 assert.equal(html.match(/kibi-listen[.]webp/g).length,1);
 assert.equal(html.match(/edo-cockatiel-front[.]webp/g).length,1);
 assert.ok(html.includes('viewBox="-12 -30 432 748"'));
 assert.ok(html.includes('width="408" height="688"'));
 assert.doesNotMatch(html,/jpeg|exif|libfile|IMG_|[0-9]{16}/i);
});

