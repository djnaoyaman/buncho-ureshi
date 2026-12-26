import test from 'node:test';
import assert from 'node:assert/strict';
import {colorPlayWorld} from './fixtures/color-play.js';
import {createBird,economyToken,validateWorld,equipDecoration} from '../src/engine.js';
import {makeStudioTemplate} from '../src/studio.js';
import {ROOM_ART_KEY,studioRoomTheme,validRoomArt,readRoomArt,writeRoomArt,clearRoomArt} from '../src/room-art.js';
import {homeArtPlan,inviteHomeArt,inviteHomeArtFromGaze,homeToyInterest,inviteHomeToyFromInterest} from '../src/home-care-response.js';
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

test('art interest is an individual, stationary, optional observation and does not write the world',async()=>{
 const {homeArtGaze}=await import('../src/home-care-response.js'),{homeFrame}=await import('../src/home-autonomy.js');
 const w=colorPlayWorld(),a=w.birds[0],b=createBird(w,{home:'resident',stage:'juvenile'});
 for(const x of [a,b]){x.needs.food=x.needs.energy=85;x.action={kind:'rest',target:null,startedTick:w.tick};x.preference='水浴び';}
 a.personality={curiosity:85,sociability:20,caution:10};
 b.personality={curiosity:20,sociability:85,caution:10};
 const before=structuredClone(w),clip={left:0,right:320,top:0,bottom:660},bird={left:150,right:190,top:400,bottom:480};
 const left={left:70,right:100,top:180,bottom:220},right={left:210,right:260,top:180,bottom:220},above={left:150,right:190,top:180,bottom:220};
 assert.deepEqual(homeArtGaze(w,a,'nature',bird,left,clip),{pose:'left',duration:2200});
 assert.deepEqual(homeArtGaze(w,a,'nature',bird,right,clip),{pose:'right',duration:2200});
 assert.deepEqual(homeArtGaze(w,a,'nature',bird,above,clip),{pose:'back',duration:2200});
 assert.equal(homeArtGaze(w,b,'nature',bird,left,clip),null);
 assert.equal(homeArtGaze(w,a,'friends',bird,left,clip),null);
 assert.deepEqual(homeArtGaze(w,b,'friends',bird,left,clip),{pose:'left',duration:2500});
 assert.equal(homeArtGaze(w,a,'quiet',bird,left,clip),null);
 assert.equal(homeArtGaze(w,a,'nature',bird,{...left,left:-1},clip),null);
 assert.equal(homeArtGaze(w,a,'nature',{...bird,top:-1},left,clip),null);
 assert.equal(homeArtGaze(w,a,null,bird,left,clip),null);
 assert.deepEqual(homeFrame('gaze',.5,0,'right'),{progress:0,height:0,phase:'ground',pose:'right'});
 assert.equal(homeFrame('gaze',1,0,'right').pose,null);
 assert.deepEqual(w,before);validateWorld(w);
 for(const mutate of [x=>x.needs.food=50,x=>x.needs.energy=50,x=>x.action.kind='eat',x=>x.action.kind='bath',x=>x.action.target=b.id,x=>x.home='departed',x=>x.personality.caution=99]){
  const v=structuredClone(w);mutate(v.birds[0]);assert.equal(homeArtGaze(v,v.birds[0],'nature',bird,left,clip),null);
 }
 const cautious=structuredClone(w);cautious.birds[0].personality.caution=99;
 assert.deepEqual(homeArtGaze(cautious,cautious.birds[0],'quiet',bird,left,clip),{pose:'left',duration:2600});
});

test('joining a self-initiated look rechecks the current bird and frame, and uses the ordinary response',()=>{
 const w=colorPlayWorld(),a=w.birds[0];
 a.needs.food=a.needs.energy=85;
 a.action={kind:'rest',target:null,startedTick:w.tick};
 a.personality={curiosity:85,sociability:20,caution:10};
 a.preference='水浴び';
 const before=structuredClone(w),token=economyToken(w);
 assert.equal(inviteHomeArtFromGaze(w,a.id,null,token).reason,'unavailable');
 assert.equal(inviteHomeArtFromGaze(w,a.id,art('friends'),token).reason,'unavailable');
 assert.equal(inviteHomeArtFromGaze(w,a.id,art('nature'),{...token,revision:w.revision-1}).reason,'stale');
 assert.deepEqual(w,before);
 const hungry=structuredClone(w);hungry.birds[0].needs.food=59;
 const hungryBefore=structuredClone(hungry);
 assert.equal(inviteHomeArtFromGaze(hungry,a.id,art('nature'),economyToken(hungry)).reason,'unavailable');
 assert.deepEqual(hungry,hungryBefore);
 const expected=structuredClone(w),ordinary=inviteHomeArt(expected,a.id,art('nature'),token);
 assert.deepEqual(inviteHomeArtFromGaze(w,a.id,art('nature'),token),ordinary);
 assert.deepEqual(w,expected);
 assert.equal(w.birds[0].action.kind,'explore');
});

test('an equipped toy attracts individual birds and joining only records their current action',()=>{
 const w=colorPlayWorld(),a=w.birds[0],b=createBird(w,{home:'resident',name:'ゆき'});
 for(const bird of [a,b]){
  bird.action={kind:'rest',target:null,startedTick:w.tick};
  bird.needs.energy=bird.needs.food=90;
 }
 a.personality={curiosity:85,sociability:20,caution:10};a.preference='探検';
 b.personality={curiosity:20,sociability:30,caution:90};b.preference='静かな枝';
 w.decor.inventory.push({id:'toy-sky-cozy',slot:'toy',color:'sky',tier:'cozy'});
 equipDecoration(w,'toy-sky-cozy');
 const before=structuredClone(w),toy='toy:toy-sky-cozy';
 assert.equal(homeToyInterest(w,a).interest,'approach');
 assert.equal(homeToyInterest(w,b).interest,'watch');
 assert.deepEqual(w,before);
 assert.equal(inviteHomeToyFromInterest(w,a.id,'toy:old',economyToken(w)).reason,'unavailable');
 assert.equal(inviteHomeToyFromInterest(w,a.id,toy,{...economyToken(w),revision:w.revision-1}).reason,'stale');
 assert.deepEqual(w,before);
 b.needs.energy=59;
 assert.equal(homeToyInterest(w,b),null);
 const tired=structuredClone(w);
 assert.equal(inviteHomeToyFromInterest(w,b.id,toy,economyToken(w)).reason,'unavailable');
 assert.deepEqual(w,tired);
 const result=inviteHomeToyFromInterest(w,a.id,toy,economyToken(w));
 assert.equal(result.topic,'play');
 tired.revision++;tired.birds[0].action={kind:'explore',target:null,startedTick:w.tick};
 assert.deepEqual(w,tired);validateWorld(w);
});
