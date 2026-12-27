import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createBird,economyToken,inviteHomeCompanion,inviteHomeDiscovery,rememberCompanionFamily,validateWorld} from '../src/engine.js';
import {colorPlayWorld} from './fixtures/color-play.js';
import {companionFamilyWorld} from './fixtures/companion-family-memory.js';
import {companionFamilyReply} from '../src/garden-companion-memory.js';
import {homeSignal,firstCarePlaySignal,homeFamilySignal,homeMemorySignal,homeMemoryGarden} from '../src/home-care-response.js';
import {encounterSystem} from '../src/encounters.js';
import {startExpedition,chooseExpedition,completeExpedition,revisitExpedition,expeditionToken} from '../src/garden-expedition.js';

function pair(){
 const world=colorPlayWorld(),a=world.birds[0],b=createBird(world,{home:'resident',name:'ゆき'});
 a.personality={curiosity:30,sociability:80,caution:20};
 b.personality={curiosity:30,sociability:40,caution:75};
 validateWorld(world);
 return {world,a,b};
}

test('only the recorded child leads with the diary gesture, and its recorded parent copies or watches without saving',()=>{
 for(const cue of ['listen','look'])for(const approach of ['copy','own']){
  const {world,parent,child,stranger,memories}=companionFamilyWorld();
  assert.equal(homeMemorySignal(world,child),null);
  const original=companionFamilyReply(memories[cue],child,approach);
  const event=rememberCompanionFamily(world,memories[cue].id,child.id,approach,economyToken(world));
  assert.ok(event);
  child.preference='水浴び';
  const before=structuredClone(world),lead=homeMemorySignal(world,child);
  assert.equal(lead.memoryId,event.id);
  assert.equal(lead.pose,original.childPose);
  assert.equal(homeMemorySignal(world,stranger),null);
  assert.equal(homeMemorySignal(world,parent),null);
  assert.equal(homeMemoryGarden(world,child,lead),null);
  assert.equal(homeMemorySignal(world,child,'copy',{...lead,revision:world.revision+1}),null);
  assert.equal(homeMemorySignal(world,child,'copy',{...lead,parentId:stranger.id}),null);
  assert.equal(homeMemorySignal(world,child,null,null,new Set([lead.memoryId])),null);
  const join=homeMemorySignal(world,child,'copy',lead);
  const watch=homeMemorySignal(world,child,'stay',join);
  assert.equal(join.pose,lead.pose);
  assert.notEqual(watch.pose,join.pose);
  assert.equal(homeFamilySignal(world,child,join).peer,parent);
  assert.equal(homeFamilySignal(world,child,join).pose,join.pose);
  assert.match(homeFamilySignal(world,child,watch).line,/そっと 見ていた/);
  assert.deepEqual(world,before);
  const restored=structuredClone(before),c=restored.birds.find(b=>b.id===child.id),p=restored.birds.find(b=>b.id===parent.id);
  restored.lifecycle.seenAt+=30*86400000;
  assert.equal(homeMemorySignal(restored,c).memoryId,event.id);
  p.needs.energy=30;
  assert.equal(homeMemorySignal(restored,c),null);
  assert.equal(homeMemorySignal(restored,c,'copy',lead),null);
 }
});

function discovered(){
 const {world,a,b}=pair();
 world.paused=false;
 encounterSystem.selectGarden(world,'komorebi',expeditionToken(world));
 const actors=world.encounters.gardenFriends.regulars.slice(0,2);
 for(const actor of actors)actor.lastInteractionTick=world.tick;
 assert.ok(startExpedition(world,'brook',actors.map(actor=>actor.id),expeditionToken(world)).changed);
 assert.ok(chooseExpedition(world,'listen',expeditionToken(world)).changed);
 assert.ok(completeExpedition(world,expeditionToken(world)).changed);
 assert.ok(revisitExpedition(world,'expedition-brook',expeditionToken(world)).changed);
 encounterSystem.leaveGarden(world,expeditionToken(world));
 for(const bird of [a,b]){
  bird.needs.food=bird.needs.energy=90;
  bird.action={kind:'rest',target:null,startedTick:world.tick};
 }
 return {world,a,b};
}

test('only a shared personal discovery can start a fresh signal, and answering never writes the world',()=>{
 const {world,a,b}=discovered();
 assert.equal(homeMemorySignal(world,a),null);
 assert.equal(inviteHomeDiscovery(world,a.id,'discovery:expedition-brook',economyToken(world)).topic,'play');
 a.action={kind:'rest',target:null,startedTick:world.tick};
 validateWorld(world);
 const saved=JSON.stringify(world),lead=homeMemorySignal(world,a);
 assert.match(lead.line,/みずの リズム/);
 assert.equal(homeMemorySignal(world,b),null);
 assert.equal(homeMemorySignal(world,b,'copy',lead),null);
 assert.equal(homeMemorySignal(world,a,'copy',{...lead,birdId:b.id}),null);
 assert.equal(homeMemorySignal(world,a,'copy',{...lead,memoryId:'e0'}),null);
 assert.equal(homeMemorySignal(world,a,'copy',{...lead,worldId:'foreign'}),null);
 assert.equal(homeMemorySignal(world,a,'copy',{...lead,revision:world.revision+1}),null);
 assert.equal(homeSignal(world,a).memoryId,undefined);
 for(let i=0;i<3;i++){
  const copy=homeMemorySignal(world,a,'copy',lead),stay=homeMemorySignal(world,a,'stay',copy);
  assert.equal(copy.pose,'preen');
  assert.match(copy.line,/ぴっ、ぴぴっ/);
  assert.equal(stay.pose,'rest');
  assert.equal(homeFamilySignal(world,a,copy),null);
 }
 assert.equal(JSON.stringify(world),saved);
 for(const update of [
  (w,bird)=>{bird.needs.energy=59;},(w,bird)=>{bird.needs.food=59;},
  (w,bird)=>{bird.action.kind='nest';},(w,bird)=>{bird.home='departed';},
  w=>{w.field.place='friend';},w=>{w.expedition.entries[0].approach='look';},
  w=>{w.expedition.entries[0].completedTick=null;}
 ]){
  const copy=JSON.parse(saved),bird=copy.birds[0];
  update(copy,bird);
  assert.equal(homeMemorySignal(copy,bird),null);
  assert.equal(homeMemorySignal(copy,bird,'copy',lead),null);
 }
});

test('a younger bird recalls the shape it played with using its own sprite',()=>{
 const {world,b}=discovered();
 b.stage='juvenile';
 assert.equal(inviteHomeDiscovery(world,b.id,'discovery:expedition-brook:look',economyToken(world)).topic,'play');
 b.action={kind:'rest',target:null,startedTick:world.tick};
 const lead=homeMemorySignal(world,b);
 assert.match(lead.line,/そらの うつった なみ/);
 assert.equal(homeMemorySignal(world,b,'copy',lead).pose,'right');
 assert.equal(homeMemorySignal(world,b,'stay',lead).pose,'rest');
});

test('a memory outing keeps its original place and lets each bird look or listen without writing',()=>{
 const {world,a,b}=discovered();
 delete world.expedition.entries[0].revisitApproach;
 b.preference='静かな枝';
 for(const bird of [a,b]){
  assert.equal(inviteHomeDiscovery(world,bird.id,'discovery:expedition-brook',economyToken(world)).topic,'play');
  bird.action={kind:'rest',target:null,startedTick:world.tick};
 }
 world.paused=true;
 validateWorld(world);
 const before=JSON.stringify(world),lead=homeMemorySignal(world,a),quiet=homeMemorySignal(world,b);
 const look=homeMemoryGarden(world,a,lead,'look'),listen=homeMemoryGarden(world,a,lead,'listen');
 assert.equal(look.bird,a);
 assert.equal(look.gardenId,'komorebi');
 assert.equal(look.path,'brook');
 assert.equal(look.known,'');
 assert.equal(listen.known,'みずの リズム');
 assert.equal(listen.pose,'preen');
 assert.equal(look.pose,'tilt');
 assert.equal(homeMemoryGarden(world,b,quiet,'listen').pose,'left');
 assert.equal(homeMemoryGarden(world,b,quiet,'look').pose,'rest');
 assert.equal(homeMemoryGarden(world,b,lead,'listen'),null);
 assert.equal(homeMemoryGarden(world,a,{...lead,revision:world.revision+1},'listen'),null);
 assert.equal(homeMemoryGarden(world,a,{...lead,worldId:'other'},'listen'),null);
 assert.equal(homeMemoryGarden(world,a,{...lead,memoryId:'e0'},'listen'),null);
 assert.equal(homeMemoryGarden(world,a,lead,'invalid'),null);
 assert.equal(JSON.stringify(world),before);
 a.needs.energy=40;
 assert.equal(homeMemoryGarden(world,a,lead,'look'),null);
 a.action.kind='explore';
 world.revision++;
 const ongoing={...lead,revision:world.revision};
 assert.equal(homeMemoryGarden(world,a,ongoing,'look',{alreadyOpen:true}).bird,a);
 a.home='departed';
 assert.equal(homeMemoryGarden(world,a,ongoing,'look',{alreadyOpen:true}),null);
});

test('a known garden clue becomes a two-bird exchange with the chosen leader',()=>{
 const {world,a}=discovered();
 const entry=world.expedition.entries[0],regulars=world.encounters.gardenFriends.regulars;
 const [first,second]=regulars.filter(r=>!entry.actorIds.includes(r.id));
 first.memories.push({kind:'watch',tick:world.tick,gardenId:'mizukagami',text:'合成の記録'});
 second.memories.push({kind:'play',tick:world.tick,gardenId:entry.gardenId,text:'合成の記録'});
 for(const friend of [first,second])friend.lastInteractionTick=world.tick;
 assert.equal(inviteHomeDiscovery(world,a.id,'discovery:expedition-brook',economyToken(world)).topic,'play');
 a.action={kind:'rest',target:null,startedTick:world.tick};
 const lead=homeMemorySignal(world,a);
 const play=(first,friendId,choice='listen')=>homeMemoryGarden(world,a,lead,choice,{exchange:{first,friendId}});
 validateWorld(world);
 let before=JSON.stringify(world);
 const home=play('home',second.id),guest=play('friend',second.id);
 assert.deepEqual(home.exchange.map(m=>m.id),[a.id,second.id]);
 assert.deepEqual(guest.exchange.map(m=>m.id),[second.id,a.id]);
 assert.notEqual(home.exchange[1].pose,guest.exchange[0].pose);
 assert.notEqual(home.exchange[0].pose,guest.exchange[1].pose);
 assert.notEqual(home.exchange[1].line,play('home',second.id,'look').exchange[1].line);
 assert.equal(play('home',first.id),null);
 assert.equal(play('other',second.id),null);
 assert.equal(JSON.stringify(world),before);
 delete entry.revisitApproach;
 assert.equal(play('home',second.id,'look'),null);
 second.memories=[];
 before=JSON.stringify(world);
 assert.equal(play('home',second.id),null);
 const fallback=homeMemoryGarden(world,a,lead,'listen').friend;
 assert.ok(entry.actorIds.includes(fallback.id));
 assert.notEqual(play('home',fallback.id).exchange[1].pose,home.exchange[1].pose);
 assert.equal(JSON.stringify(world),before);
});

test('a taught child leads, only the recorded parent answers, and both kinds of memory can be played',()=>{
 const {world,a,b}=discovered();
 b.name='ゆき';
 b.sex=a.sex==='male'?'female':'male';
 b.personality={curiosity:40,sociability:85,caution:10};b.preference='おしゃべり';
 const child=createBird(world,{home:'resident',stage:'juvenile',name:'そら',parents:[a.id,b.id],generation:1});
 const sibling=createBird(world,{home:'resident',stage:'juvenile',name:'そら',parents:[a.id,b.id],generation:1});
 child.preference='静かな枝';
 const settle=(...birds)=>birds.forEach(bird=>{
  bird.needs.energy=bird.needs.food=90;
  bird.action={kind:'rest',target:null,startedTick:world.tick};
 });
 settle(b,child,sibling);
 assert.equal(inviteHomeDiscovery(world,child.id,'discovery:expedition-brook:look',economyToken(world)).topic,'play');
 assert.equal(inviteHomeDiscovery(world,b.id,'discovery:expedition-brook',economyToken(world)).topic,'play');
 assert.equal(inviteHomeCompanion(world,b.id,child.id,economyToken(world),'family-discovery:expedition-brook').topic,'play');
 settle(a,b,child,sibling);
 validateWorld(world);
 const saved=JSON.stringify(world);
 const intro=homeMemorySignal(world,child);
 assert.match(intro.line,/ゆきが おしえてくれた「みずの リズム」/);
 assert.equal(homeMemorySignal(world,sibling),null);
 assert.equal(homeMemorySignal(world,a),null);
 assert.match(homeMemorySignal(world,b).line,/まえに あそんだ/);
 const played=new Set([intro.memoryId]);
 const personal=homeMemorySignal(world,child,null,null,played);
 assert.match(personal.line,/そらの うつった なみ/);
 assert.equal(homeMemorySignal(world,child,null,null,new Set([intro.memoryId,personal.memoryId])),null);
 for(let i=0;i<3;i++){
  const copy=homeMemorySignal(world,child,'copy',intro,played),stay=homeMemorySignal(world,child,'stay',copy,played);
  assert.equal(copy.pose,'right');
  assert.equal(stay.pose,'rest');
  assert.equal(homeFamilySignal(world,child,copy).peer,b);
  assert.equal(homeFamilySignal(world,child,copy).pose,'preen');
  assert.equal(homeFamilySignal(world,child,stay).pose,'rest');
  assert.equal(homeFamilySignal(world,child,{...copy,revision:world.revision+1}),null);
 }
 assert.equal(JSON.stringify(world),saved);
 const copy=homeMemorySignal(world,child,'copy',intro);
 for(const change of [
  parent=>{parent.needs.energy=59;},
  parent=>{parent.action.kind='nest';},
  parent=>{parent.home='departed';},
 ]){
  const variant=JSON.parse(saved),c=variant.birds.find(x=>x.id===child.id);
  change(variant.birds.find(x=>x.id===b.id));
  assert.equal(homeMemorySignal(variant,c,'copy',intro).pose,'right');
  assert.equal(homeFamilySignal(variant,c,copy),null);
 }
 const grown=JSON.parse(saved),adult=grown.birds.find(x=>x.id===child.id);
 adult.stage='adult';
 assert.equal(homeMemorySignal(grown,adult,'copy',homeMemorySignal(grown,adult)).pose,'tilt');
 const partner=createBird(grown,{home:'resident',sex:adult.sex==='male'?'female':'male'});
 const parents=adult.sex==='female'?[adult.id,partner.id]:[partner.id,adult.id];
 const grandchild=createBird(grown,{home:'resident',stage:'juvenile',name:'あさ',parents,generation:2});
 settle(adult,partner,grandchild);
 assert.equal(inviteHomeCompanion(grown,adult.id,grandchild.id,economyToken(grown),'family-discovery:expedition-brook').topic,'play');
 settle(adult,partner,grandchild);
 validateWorld(grown);
 const third=homeMemorySignal(grown,grandchild);
 assert.match(third.line,/そらが おしえてくれた「みずの リズム」/);
 assert.equal(homeFamilySignal(grown,grandchild,homeMemorySignal(grown,grandchild,'copy',third)).peer,adult);
});
test('same greeting, different distance, and a new game once on the finger',()=>{
 const {world,a,b}=pair(),before=structuredClone(world);
 assert.equal(homeSignal(world,a).pose,'tilt');
 assert.equal(homeSignal(world,b).pose,'left');
 const social=homeSignal(world,a,'copy'),quiet=homeSignal(world,b,'stay');
 assert.ok(social.perched&&quiet.perched);
 assert.equal(homeSignal(world,b,'copy').perched,false);
 assert.equal(homeSignal(world,a,'stay').perched,false);
 assert.equal(homeSignal(world,b,'copy',quiet).pose,'tilt');
 assert.equal(homeSignal(world,a,'stay',social).pose,'rest');
 assert.equal(homeSignal(world,a,'copy',social).pose,'preen');
 assert.equal(homeSignal(world,b,'copy',social).perched,false);
 assert.equal(homeSignal(world,b,'copy',{...quiet,revision:world.revision+1}).perched,false);
 assert.equal(homeSignal(world,b,'copy',{...quiet,worldId:'other'}).perched,false);
 assert.deepEqual(world,before);
});
test('a resting juvenile uses its own atlas and low energy never implies a jump',()=>{
 const {world}=pair(),young=createBird(world,{stage:'juvenile',home:'resident'});
 young.personality={curiosity:80,sociability:55,caution:30};
 const before=structuredClone(world);
 assert.equal(homeSignal(world,young,'copy').pose,'right');
 assert.deepEqual(world,before);
 young.needs.energy=59;
 assert.equal(homeSignal(world,young).pose,'rest');
 const tired=structuredClone(world);
 for(const choice of ['stay','copy'])assert.equal(homeSignal(world,young,choice).perched,false);
 assert.deepEqual(world,tired);
});
test('the signal yields to care, other actions, illness, visitors and changes of scene',()=>{
 for(const update of [
  (w,b)=>{b.needs.food=59;},(w,b)=>{b.home='visitor';},(w,b)=>{b.stage='egg';},
  (w,b)=>{b.action.kind='eat';},(w,b)=>{b.action.target=w.birds[1].id;},
  w=>{w.field.place='friend';},w=>{w.encounters.raptor.active={hostile:true};},
  w=>{w.lifecycle.birds.find(s=>s.birdId===w.birds[1].id).condition={kind:'synthetic'};}
 ]){
  const {world,a}=pair();update(world,a);
  const before=structuredClone(world);
  for(const choice of [null,'copy','stay'])assert.equal(homeSignal(world,a,choice),null);
  assert.deepEqual(world,before);
 }
 const {world,a}=pair();
 assert.equal(homeSignal(world,a,'invalid'),null);
 assert.equal(homeSignal(world,structuredClone(a),'stay'),null);
});

test('a parent and child answer in either order, with a different response to quiet company',()=>{
 const {world,a,b}=pair();
 b.sex=a.sex==='male'?'female':'male';
 const child=createBird(world,{home:'resident',stage:'juvenile',name:'そら',parents:[a.id,b.id],generation:1});
 child.personality={curiosity:20,sociability:30,caution:85};
 b.needs.energy=30;
 validateWorld(world);
 const before=structuredClone(world);
 const say=(bird,choice)=>homeFamilySignal(world,bird,homeSignal(world,bird,choice));
 assert.equal(say(a,'copy').peer,child);
 assert.equal(say(a,'copy').pose,'left');
 assert.equal(say(child,'copy').peer,a);
 assert.equal(say(child,'copy').pose,'tilt');
 assert.equal(say(child,'stay').pose,'rest');
 const close=homeSignal(world,child,'stay');
 const look=homeSignal(world,child,'copy',close);
 const change=homeSignal(world,child,'copy',look);
 assert.equal(change.pose,'preen');
 assert.equal(homeFamilySignal(world,child,change).pose,'preen');
 assert.equal(say(child,null),null);
 assert.deepEqual(world,before);
 const old=homeSignal(world,a,'copy');
 world.revision++;
 assert.equal(homeFamilySignal(world,a,old),null);
 for(const home of ['departed','visitor']){
  child.home=home;assert.equal(say(a,'copy'),null);
 }
 child.home='resident';child.needs.energy=59;
 assert.equal(say(a,'stay'),null);
 assert.equal(say(child,'stay'),null);
 child.needs.energy=85;child.needs.food=59;
 assert.equal(say(a,'copy'),null);
 child.needs.food=85;child.action.kind='eat';
 assert.equal(say(a,'copy'),null);
});

test('recent first care alone allows a signal during the matching saved action',()=>{
 const {world,a,b}=pair();
 for(const [kind,action] of [['feed','eat'],['pet','talk']]){
  a.action.kind=action;
  const first={worldId:world.worldId,revision:world.revision,birdId:a.id,kind};
  const before=structuredClone(world);
  assert.equal(homeSignal(world,a),null);
  assert.ok(homeSignal(world,a,'copy',null,first)?.perched);
  assert.equal(homeSignal(world,a,'copy',null,{...first,kind:'name'}),null);
  assert.equal(homeSignal(world,a,'copy',null,{...first,revision:world.revision+1}),null);
  assert.equal(homeSignal(world,a,'copy',null,{...first,birdId:b.id}),null);
  assert.deepEqual(world,before);
 }
 a.action.target=b.id;
 assert.equal(homeSignal(world,a,'copy',null,{worldId:world.worldId,revision:world.revision,birdId:a.id,kind:'pet'}),null);
});

test('first care reveals the saved favorite and both choices respect the bird’s distance without writes',()=>{
 const {world,a,b}=pair();
 a.preference='水浴び';b.preference='おしゃべり';b.stage='juvenile';
 a.action.kind='eat';b.action.kind='talk';
 const receipt=(bird,kind)=>({worldId:world.worldId,birdId:bird.id,kind});
 const fed=receipt(a,'feed'),petted=receipt(b,'pet');
 const before=structuredClone(world);
 assert.match(firstCarePlaySignal(world,a,fed).line,/ぱしゃっ/);
 assert.match(firstCarePlaySignal(world,b,petted).line,/ピッ、ピピッ/);
 assert.equal(firstCarePlaySignal(world,a,fed,'copy').pose,'preen');
 assert.equal(firstCarePlaySignal(world,b,petted,'copy').pose,'left');
 assert.equal(firstCarePlaySignal(world,a,fed,'copy').perched,true);
 assert.equal(firstCarePlaySignal(world,b,petted,'copy').perched,false);
 assert.equal(firstCarePlaySignal(world,b,petted,'stay').perched,true);
 assert.equal(firstCarePlaySignal(world,b,fed,'copy'),null);
 assert.equal(firstCarePlaySignal(world,b,{...petted,worldId:'another'},'stay'),null);
 assert.deepEqual(world,before);
 // An ordinary observed revision does not expire a completed receipt.
 world.revision++;
 assert.ok(firstCarePlaySignal(world,b,petted));
 b.needs.energy=59;
 assert.equal(firstCarePlaySignal(world,b,petted,'copy').perched,false);
 assert.equal(firstCarePlaySignal(world,b,petted,'stay').pose,'preen');
 b.action.target=a.id;
 assert.equal(firstCarePlaySignal(world,b,petted),null);
});
