import test from 'node:test';
import assert from 'node:assert/strict';
import {colorPlayWorld} from './fixtures/color-play.js';
import {createBird,economyToken,validateWorld} from '../src/engine.js';
import {makeStudioTemplate} from '../src/studio.js';
import {ROOM_ART_KEY,studioRoomTheme,validRoomArt,readRoomArt,writeRoomArt,clearRoomArt} from '../src/studio-transfer.js';
import {homeArtPlan,inviteHomeArt} from '../src/home-care-response.js';
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/Xl8AAAAASUVORK5CYII=';
const art=theme=>({version:1,id:'synthetic-art-'+theme,theme,image});
test('the editable composition chooses a theme; the frame stays separate from the draft',()=>{
 assert.equal(studioRoomTheme(makeStudioTemplate(0)),'nature');
 assert.equal(studioRoomTheme(makeStudioTemplate(4)),'friends');
 assert.equal(studioRoomTheme({items:[{kind:'text',w:900}]}),'quiet');
 const state=makeStudioTemplate(0);state.items.find(o=>o.kind==='bird').w=900;
 assert.equal(studioRoomTheme(state),'friends');
 const map=new Map([['buncho-ureshi-studio-v1','synthetic draft'],['world','synthetic save']]);
 const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 assert.equal(writeRoomArt(storage,art('nature')),true);
 assert.deepEqual(readRoomArt(storage),art('nature'));
 assert.equal(writeRoomArt(storage,{...art('friends'),image:'data:image/svg+xml,<svg/>'}),false);
 const huge=Buffer.from(image.slice(22),'base64');huge.writeUInt32BE(257,16);
 for(const bad of [{...art('nature'),id:'"><script>'},{...art('nature'),image:image+'A'.repeat(360000)},{...art('nature'),image:'data:image/png;base64,'+huge.toString('base64')}]){
  assert.equal(validRoomArt(bad),false);
 }
 assert.equal(writeRoomArt({...storage,setItem(){throw Error('quota');}},art('quiet')),false);
 assert.deepEqual(readRoomArt(storage),art('nature'));
 assert.equal(writeRoomArt(storage,art('friends')),true);
 assert.equal(clearRoomArt(storage),true);assert.equal(readRoomArt(storage),null);
 assert.deepEqual([...map],[['buncho-ureshi-studio-v1','synthetic draft'],['world','synthetic save']]);
 map.set(ROOM_ART_KEY,'{');assert.equal(readRoomArt(storage),null);
});
test('the same individual responds to different actual themes; the same frame differs by personality without other save changes',()=>{
 const w=colorPlayWorld(),b=w.birds[0];
 const second=createBird(w,{home:'resident'});for(const bird of [b,second]){bird.needs.energy=80;bird.needs.food=80;bird.preference='静かな枝';bird.action={kind:'rest',target:null,startedTick:w.tick};}
 Object.assign(b.personality,{curiosity:20,sociability:85,caution:10});
 Object.assign(second.personality,{curiosity:85,sociability:20,caution:10});
 for(const [bird,theme,kind] of [[b,'friends','talk'],[second,'friends','explore'],[b,'nature','rest'],[second,'nature','explore'],[b,'quiet','rest'],[second,'quiet','rest']]){
  const frame=art(theme),before=structuredClone(w),result=inviteHomeArt(w,bird.id,frame,economyToken(w));
  assert.equal(result.topic,'play');assert.equal(result.gemAward,0);assert.equal(result.goldAward,0);assert.equal(result.careChanged,false);
  before.birds.find(x=>x.id===bird.id).action={kind,target:null,startedTick:w.tick};before.revision++;
  assert.deepEqual(w,before);validateWorld(w);
 }
 second.personality.caution=99;assert.equal(homeArtPlan(w,second,art('friends')).action,'rest');
 b.needs.energy=20;assert.equal(homeArtPlan(w,b,art('nature')).action,'rest');
 b.action={kind:'nest',target:null,startedTick:w.tick};
 const before=structuredClone(w);assert.equal(inviteHomeArt(w,b.id,art('nature'),economyToken(w)).reason,'unavailable');
 assert.equal(inviteHomeArt(w,second.id,art('friends'),{...economyToken(w),revision:w.revision-1}).reason,'stale');
 assert.deepEqual(w,before);
});
