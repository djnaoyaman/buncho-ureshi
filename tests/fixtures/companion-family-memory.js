import assert from 'node:assert/strict';
import {colorPlayWorld} from './color-play.js';
import {createBird,economyToken,rememberCompanionGarden,validateWorld} from '../../src/engine.js';
import {encounterSystem} from '../../src/encounters.js';
import {companionGardenObservation} from '../../src/garden-companion-memory.js';

export function companionFamilyWorld(){
 const world=colorPlayWorld(),parent=world.birds[0];
 const other=createBird(world,{home:'resident',sex:parent.sex==='female'?'male':'female'});
 const parents=parent.sex==='female'?[parent.id,other.id]:[other.id,parent.id];
 const child=createBird(world,{home:'resident',stage:'juvenile',name:'そら',parents,generation:1});
 const stranger=createBird(world,{home:'resident',name:'そら'});
 parent.preference='静かな枝';child.preference='おしゃべり';
 assert.equal(encounterSystem.enterGarden(world,economyToken(world),parent.id).changed,true);
 const observation=companionGardenObservation(world,{selectedBirdId:parent.id});
 assert.equal(observation.bird.id,parent.id);
 const memories=Object.fromEntries(['listen','look'].map(choice=>[choice,rememberCompanionGarden(world,parent.id,choice,observation.key,economyToken(world))]));
 assert.ok(memories.listen&&memories.look);
 assert.equal(encounterSystem.leaveGarden(world,economyToken(world)).changed,true);
 validateWorld(world);
 return {world,parent,child,stranger,memories};
}
