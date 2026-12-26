import assert from 'node:assert/strict';
import {colorPlayWorld} from './color-play.js';
import {createBird,economyToken,inviteHomeDiscovery,inviteHomeCompanion,validateWorld} from '../../src/engine.js';
import {encounterSystem} from '../../src/encounters.js';
import {startExpedition,chooseExpedition,completeExpedition,revisitExpedition,expeditionToken} from '../../src/garden-expedition.js';

export function familyGuideWorld(approach='listen',{both=false,childPreference=null,siblingPreference=null}={}){
 const world=colorPlayWorld(),parent=world.birds[0];
 const other=createBird(world,{home:'resident',sex:parent.sex==='female'?'male':'female'});
 const parents=parent.sex==='female'?[parent.id,other.id]:[other.id,parent.id];
 const child=createBird(world,{home:'resident',stage:'juvenile',name:'そら',parents,generation:1});
 const sibling=createBird(world,{home:'resident',stage:'juvenile',name:'そら',parents,generation:1});
 world.paused=false;
 assert.ok(encounterSystem.selectGarden(world,'komorebi',expeditionToken(world)).changed);
 const friends=world.encounters.gardenFriends;
 const cast=friends.regulars.slice(0,2);
 for(const friend of cast)friend.lastInteractionTick=world.tick;
 assert.ok(startExpedition(world,'brook',cast.map(friend=>friend.id),expeditionToken(world)).changed);
 assert.ok(chooseExpedition(world,approach,expeditionToken(world)).changed);
 assert.ok(completeExpedition(world,expeditionToken(world)).changed);
 if(both)assert.ok(revisitExpedition(world,'expedition-brook',expeditionToken(world)).changed);
 assert.ok(encounterSystem.leaveGarden(world,expeditionToken(world)).changed);
 for(const bird of [parent,child]){
  bird.needs.food=bird.needs.energy=90;
  bird.action={kind:'rest',target:null,startedTick:world.tick};
 }
 if(childPreference){
  child.preference=childPreference;
  child.personality={curiosity:80,sociability:45,caution:30};
 }
 assert.equal(inviteHomeDiscovery(world,parent.id,'discovery:expedition-brook',economyToken(world)).topic,'play');
 if(siblingPreference){
  sibling.preference=siblingPreference;
  sibling.needs.food=sibling.needs.energy=90;
  sibling.action={kind:'rest',target:null,startedTick:world.tick};
  assert.equal(inviteHomeCompanion(world,parent.id,sibling.id,economyToken(world),'family-discovery:expedition-brook').topic,'play');
  parent.action={kind:'rest',target:null,startedTick:world.tick};
 }
 assert.equal(inviteHomeCompanion(world,parent.id,child.id,economyToken(world),'family-discovery:expedition-brook').topic,'play');
 if(both){
  const alternate=approach==='listen'?'look':'listen';
  parent.action={kind:'rest',target:null,startedTick:world.tick};
  assert.equal(inviteHomeDiscovery(world,parent.id,'discovery:expedition-brook:'+alternate,economyToken(world)).topic,'play');
  assert.equal(inviteHomeCompanion(world,parent.id,child.id,economyToken(world),'family-discovery:expedition-brook:'+alternate).topic,'play');
 }
 friends.accompany=true;
 friends.companions=[parent.id,child.id,sibling.id];
 assert.ok(encounterSystem.selectGarden(world,'komorebi',expeditionToken(world)).changed);
 world.paused=true;
 validateWorld(world);
 return {world,parent,other,child,sibling};
}
