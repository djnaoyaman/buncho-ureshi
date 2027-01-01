// Integration regression: run in repo with B04 modules installed, or in a
// private exact-baseline overlay. All saves below are synthetic createWorld().
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,createBird,serializeWorld,parseSave} from '../src/engine.js';
import {homeToyInterest,homeFurnitureChoice} from '../src/home-care-response.js';
import {lifeStatus} from '../src/life-care.js';
import {TOY_DISCOVERY_IDS as ids,openToyDiscovery as open,advanceToyDiscovery as advance,
 presentToyDiscovery as present,currentToyDiscovery as current} from '../src/home-toy-discovery.js';
import {TOY_DISCOVERY_TARGETS as targets} from '../src/home-toy-discovery-targets.js';
import {profiles} from '../fixtures/toy-discovery-fixture.js';
const gates={homeToyInterest,homeFurnitureChoice};
function game(id,profile,stage='adult'){
 const w=createWorld(1798640000000,4711);
 const b=stage==='adult'?w.birds[0]:createBird(w,{home:'resident',stage,name:'エド',color:'white'});
 Object.assign(b,structuredClone(profiles[profile]));
 b.needs.energy=90;b.needs.food=90;
 w.decor.lifetimePoints=500;const [,color,tier]=id.split('-');
 w.decor.inventory.push({id,slot:'toy',color,tier});w.decor.equipped.toy=id;
 w.settings.motion=false;w.settings.careSound=false;
 const ctx={source:'ask',alive:true,open:true,visible:true,tabCurrent:true,pending:false,moving:false,
  selectedId:b.id,viewKey:'actual-sheet',tabKey:'actual-tab',turnKey:'actual-new-turn',
  noticed:true,askOpen:true,picks:[id,'bath-mint-cozy']};
 return {w,b,ctx};
}
const opened=(f,ctx=f.ctx)=>open(f.w,f.b,ctx,gates);
for(const id of ids)for(const profile of Object.keys(profiles))for(const stage of ['adult','juvenile']){
 test('real main gates/save '+[id,profile,stage].join(' '),()=>{
  const f=game(id,profile,stage), before=serializeWorld(f.w), raw=JSON.stringify(f.w);
  // The true engine (not mocked gate or fabricated saved record) remains valid.
  assert.equal(parseSave(before).decor.equipped.toy,id);
  const interest=homeToyInterest(f.w,f.b);assert.ok(interest);
  const target=targets[id],decoded={ready:true,asset:target.asset,width:target.size[0],height:target.size[1]};
  for(const source of ['ask','noticed','furniture']){
   const ctx={...f.ctx,source};
   const t=opened(f,ctx);
   if(source==='furniture'&&homeFurnitureChoice(f.w,f.b,ctx.picks)?.itemId!==id){assert.equal(t,null);continue}
   assert.ok(t,'live '+source+' gate');
   const choices=['part-1','part-2','bird-choice'];
   for(const choice of choices){
    const a=advance(f.w,f.b,ctx,gates,t,t.token,choice);assert.ok(a);
    const view=present(f.w,f.b,ctx,gates,a,decoded);assert.ok(view);
    assert.ok(view.layout.marker);assert.ok(view.line);
    if(profile==='quiet')assert.equal(view.distance,'far');
    const end=advance(f.w,f.b,ctx,gates,a,a.token,'close');assert.equal(end.stage,'closed');
    assert.equal(present(f.w,f.b,ctx,gates,end,decoded),null);
   }
  }
  assert.equal(serializeWorld(f.w),before);
  assert.equal(JSON.stringify(f.w),raw);
 });
}
test('existing names and fixed NPC identity cannot authorize a new resident turn',()=>{
 const f=game(ids[0],'quiet','juvenile');
 // Preserve the saved pre-change same-name Ed pair and fixed NPC identity challenge.
 const founder=f.w.birds[0];founder.name=founder.naming.assignedName='エド';
 const t=opened(f);assert.ok(t);assert.equal(founder.name,f.b.name);
 assert.equal(current(f.w,founder,{...f.ctx,selectedId:founder.id},gates,t),null);
 assert.equal(open(f.w,{...f.b,id:'edo-cockatiel'},f.ctx,gates),null);
});
test('actual lifeStatus guard and room illness stop view, no saved changes',()=>{
 const f=game(ids[0],'curious','juvenile'),s=opened(f);assert.ok(s);
 const founder=f.w.birds[0];
 lifeStatus(f.w,founder).condition={kind:'respiratory',sinceAt:f.w.epoch,deadlineAt:f.w.epoch+86400000};
 const raw=JSON.stringify(f.w);
 assert.equal(homeToyInterest(f.w,f.b),null);
 assert.equal(current(f.w,f.b,f.ctx,gates,s),null);
 assert.equal(advance(f.w,f.b,f.ctx,gates,s,s.token,'part-1'),null);
 assert.equal(JSON.stringify(f.w),raw);
});

import {POSE_ATLASES} from '../src/data/pose-atlases.js';
import {fitToyDiscoveryFrame} from '../src/home-toy-discovery.js';
for(const id of ids)test('actual atlas contacts/facing all colors/stages '+id,()=>{
 let frames=0;
 for(const mood of Object.keys(profiles))for(const stage of ['adult','juvenile'])for(const color of ['white','sakura','silver','cinnamon']){
  const f=game(id,mood,stage);f.b.color=color;
  const s=opened(f);assert.ok(s);
  for(const part of ['part-1','part-2']){
   const a=advance(f.w,f.b,f.ctx,gates,s,s.token,part),view=present(f.w,f.b,f.ctx,gates,a);
   const atlas=POSE_ATLASES[stage==='juvenile'?'juvenile-'+color:color],pose=view.layout.bird.pose,frame=atlas.poses[pose];
   const fitted=fitToyDiscoveryFrame(view.layout,pose,frame);assert.ok(fitted,[id,mood,stage,color,pose].join(' '));
   const [left,top]=frame.crop,[footX,footY]=frame.foot;
   assert.ok(Math.abs(fitted.box.x+(footX-left)*fitted.scale-fitted.foot[0])<1e-7);
   assert.ok(Math.abs(fitted.box.y+(footY-top)*fitted.scale-view.layout.perchY)<1e-7);
   assert.ok(fitted.box.x>=0&&fitted.box.x+fitted.box.width<=320);
   assert.ok(view.layout.bird.side==='left'?fitted.box.x+fitted.box.width<view.layout.photo.x:
    fitted.box.x>view.layout.photo.x+view.layout.photo.width);
   assert.equal(fitToyDiscoveryFrame(view.layout,pose==='left'?'right':'left',frame),null);
   frames++;
  }
 }
 assert.equal(frames,64);
});
