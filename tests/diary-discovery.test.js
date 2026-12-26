import assert from 'node:assert/strict';
import {test} from 'node:test';
import {familyGuideWorld} from './fixtures/family-garden-guide.js';
import {diaryDiscovery,gardenFamilyGuide,renderExpeditionDiary} from '../src/garden-expedition-ui.js';
import {expeditionToken,revisitExpedition} from '../src/garden-expedition.js';
import {encounterSystem} from '../src/encounters.js';
import {economyToken,inviteHomeDiscovery,inviteHomeCompanion,serializeWorld} from '../src/engine.js';

test('diary shares only completed and actually recorded observations',()=>{
 const {world}=familyGuideWorld();
 assert.equal(diaryDiscovery(world,'expedition-brook:look'),null);
 assert.equal(diaryDiscovery(world,'expedition-brook:listen'),null);
 assert.deepEqual(diaryDiscovery(world,'expedition-brook'),{key:'expedition-brook',label:'みずの リズム',choice:'discovery:expedition-brook'});
 world.paused=false;
 assert.equal(revisitExpedition(world,'expedition-brook',expeditionToken(world)).changed,true);
 const before=serializeWorld(world),shown=[];
 renderExpeditionDiary(world,{shareDiscovery:key=>{shown.push(key);return '';}});
 assert.deepEqual(shown,['expedition-brook','expedition-brook:look']);
 assert.equal(diaryDiscovery(world,shown[1]).label,'そらの うつった なみ');
 assert.equal(serializeWorld(world),before);
 world.expedition.entries[0].completedTick=null;
 assert.equal(diaryDiscovery(world,shown[0]),null);
 assert.equal(diaryDiscovery(world,shown[1]),null);
 const unfinished=[];
 renderExpeditionDiary(world,{shareDiscovery:key=>{unfinished.push(key);return '';}});
 assert.deepEqual(unfinished,[]);
});

test('a revisited diary observation can be passed from the parent and guide the next outing',()=>{
 const {world,parent,child}=familyGuideWorld();
 world.paused=false;
 assert.equal(revisitExpedition(world,'expedition-brook',expeditionToken(world)).changed,true);
 assert.equal(encounterSystem.leaveGarden(world,expeditionToken(world)).changed,true);
 for(const bird of [parent,child])bird.action={kind:'rest',target:null,startedTick:world.tick};
 const note=diaryDiscovery(world,'expedition-brook:look');
 assert.equal(inviteHomeDiscovery(world,parent.id,note.choice,economyToken(world)).topic,'play');
 assert.equal(inviteHomeCompanion(world,parent.id,child.id,economyToken(world),'family-'+note.choice).topic,'play');
 assert.equal(encounterSystem.selectGarden(world,'komorebi',expeditionToken(world)).changed,true);
 const guide=gardenFamilyGuide(world);
 assert.equal(guide.child.id,child.id);
 assert.equal(guide.parent.id,parent.id);
 assert.equal(guide.memory.observation,note.label);
});
