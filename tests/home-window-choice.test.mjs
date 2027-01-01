import test from 'node:test';
import assert from 'node:assert/strict';
import {openWindowChoice as open,currentWindowChoice as current,advanceWindowChoice as advance,refreshOwnWindowPoll as refresh} from '../src/home-window-choice.js';
import {fixture,cases,stages,colors,freezeTree} from './fixtures/window-choice.mjs';
const start=f=>open(f.w,f.b,f.c);
const go=(f,t,a,token=t.token)=>advance(f.w,f.b,f.c,t,token,a);
function paths(depth){
 return depth===0?[[]]:paths(depth-1).flatMap(p=>['leaf','water'].map(a=>[...p,a]));
}
// Exact original legacy dewPlay/useDew (healthy home branch) reference.
function legacy(s,a){
 if(a)return {...s,[a]:s[a]===1?2:1,last:a};
 return s;
}
function oldScene(b,s){
 const shy=b.personality.caution>Math.max(b.personality.curiosity,b.personality.sociability);
 const likesLeaf=shy||b.preference==='静かな枝'||b.preference==='おしゃべり';
 const left=s.last?s.last==='leaf':likesLeaf;
 const caption=!s.last?'あかい てん。なにかな？':s.last==='leaf'?
   (s.leaf===2?'はねが ひらいた！':'てんとうむしだ！'):(s.water===2?'くるりと ふりむいた！':'きんぎょだ！');
 return {target:left?'leaf':'water',pose:left?'left':'right',marginLeft:shy?(left?29:46):(left?14:61),
   caption:caption+(s.last&&s.leaf<2&&s.water<2?' もういちど おすと？':'')};
}
for(const profile of Object.keys(cases))for(const stage of stages)for(const color of colors){
 test('legacy 64 paths, exact stages, gaze and caption '+[profile,stage,color].join('/'),()=>{
   const f=fixture(profile,stage,color),bytes=JSON.stringify(f.w);freezeTree(f);
   for(const p of paths(6)){
     let t=start(f),s={leaf:0,water:0,last:null};
     assert.ok(t);
     for(const a of [null,...p]){
       if(a){const old=t;s=legacy(s,a);t=go(f,t,a);assert.equal(go(f,t,a,old.token),null);}
       assert.deepEqual(t.scene.lensStages,{leaf:s.leaf,water:s.water});
       assert.equal(t.scene.last,s.last);
       for(const [k,v] of Object.entries(oldScene(f.b,s)))assert.equal(t.scene[k],v);
       assert.ok(Object.isFrozen(t.frame));assert.ok(Object.isFrozen(t.scene.lensStages));
     }
   }
   assert.equal(JSON.stringify(f.w),bytes);
 });
 test('two new actions are distinct; no pressure; stop '+[profile,stage,color].join('/'),()=>{
   const f=fixture(profile,stage,color),bytes=JSON.stringify(f.w);freezeTree(f);
   const t0=start(f),t=go(f,t0,'ask-bird');
   const quiet=profile.startsWith('quiet'),target=quiet||profile==='social'?'leaf':'water';
   assert.ok(t);assert.equal(t.scene.target,target);
   assert.equal(t.scene.pose,target==='leaf'?'left':'right');
   assert.equal(t.scene.distance,quiet?'far':'near');
   assert.equal(t.frame[target],quiet?0:1);
   assert.equal(t.frame[target==='leaf'?'water':'leaf'],0);
   assert.equal(go(f,t,'ask-bird'),null);
   assert.equal(t.options.some(x=>x.id==='ask-bird'),false);
   let w=t;
   for(let i=0;i<20;i++){
     const before=w,other=target==='leaf'?'water':'leaf';w=go(f,w,'watch');
     assert.equal(w.frame.focus,target);assert.equal(w.scene.target,target);
     assert.equal(w.frame[other],before.frame[other]);
     assert.equal(w.frame[target],Math.min(2,before.frame[target]+1));
     assert.equal(w.scene.distance,quiet?'far':'near');
     assert.equal(go(f,w,'watch',before.token),null);
   }
   // The explicit lens-select remains freely available.
   const other=target==='leaf'?'water':'leaf',changed=go(f,w,other);
   assert.equal(changed.scene.target,other);
   assert.equal(changed.frame[target],2);
   const keep=go(f,changed,'watch');assert.equal(keep.scene.target,other);
   for(const p of [t0,t,w,changed,keep]){
     const ended=go(f,p,'close');assert.equal(ended.closed,true);assert.deepEqual(ended.options,[]);
     assert.equal(go(f,ended,'watch'),null);
   }
   assert.equal(JSON.stringify(f.w),bytes);
 });
}
for(const profile of Object.keys(cases)){
 test('watch before choosing uses bird preference and holds lens '+profile,()=>{
   const f=fixture(profile),t=start(f),w=go(f,t,'watch');
   assert.equal(w.frame[w.frame.focus],1);
   assert.equal(w.frame[w.frame.focus==='leaf'?'water':'leaf'],0);
   const w2=go(f,w,'watch');assert.equal(w2.frame.focus,w.frame.focus);assert.equal(w2.frame[w2.frame.focus],2);
   assert.equal(w2.asked,false);
 });
 test('ask after both lenses, report actual chosen focus '+profile,()=>{
   const f=fixture(profile);let t=start(f);
   t=go(f,t,'leaf');t=go(f,t,'water');const before=t.frame;
   t=go(f,t,'ask-bird');assert.equal(t.scene.target,t.frame.focus);
   assert.equal(t.frame.leaf,before.leaf);assert.equal(t.frame.water,before.water);
   assert.match(t.scene.caption,t.scene.target==='leaf'?/木のは/:/水べ/);
 });
}
const changes=[
 ['same name other bird',f=>{f.b=f.other;f.c.selectedId=f.b.id}],
 ['same id newer birth',f=>f.b.bornTick++],['duplicate id',f=>f.other.id=f.b.id],
 ['no live tab',f=>f.c.tabCurrent=false],['new tab',f=>f.c.tabKey='new-tab'],
 ['new view',f=>f.c.viewKey='new-view'],['new open',f=>f.c.turnKey='new-turn'],
 ['pending',f=>f.c.pending=true],['hidden',f=>f.c.visible=false],
 ['disposed',f=>f.c.alive=false],['native guard',f=>f.c.nativeReady=false],
 ['moving',f=>f.c.moving=true],['sheet closed',f=>f.c.sheetOpen=false],
 ['other panel',f=>f.c.panel='diary'],['garden',f=>f.w.encounters.garden.open=true],
 ['raptor',f=>f.w.encounters.raptor.active={}],['encounter',f=>f.w.encounters.active={}],
 ['queue',f=>f.w.encounters.queue.push({id:'q'})],
 ['guest home',f=>f.w.guestFriendships.active={household:'finches'}],
 ['legacy home',f=>{f.w.field.place='friend';f.w.field.hostId='some-peer'}],
 ['condition',f=>f.w.lifecycle.birds[0].condition={kind:'injury'}],
 ['resident condition',f=>f.w.lifecycle.birds[1].condition={kind:'injury'}],
 ['death',f=>f.w.lifecycle.birds[0].death={}],['nest',f=>f.b.action.kind='nest'],
 ['energy',f=>f.b.needs.energy=59],['food',f=>f.b.needs.food=59],
 ['changed stage',f=>f.b.stage='juvenile'],['changed color',f=>f.b.color='sakura'],
 ['changed personality',f=>f.b.personality.caution--],['changed preference',f=>f.b.preference='探検'],
 ['item unequipped',f=>f.w.decor.equipped.swing='swing-mint-cozy'],
 ['item absent',f=>f.w.decor.inventory=[]],['duplicate item',f=>f.w.decor.inventory.push(f.w.decor.inventory[0])],
 ['incorrect item color',f=>f.w.decor.inventory[0].color='mint'],
 ['world changed',f=>f.w.worldId='another'],['revision changed',f=>f.w.revision++]
];
for(const [name,mutate] of changes)test('reject stale turn: '+name,()=>{
 const f=fixture(),t=start(f);assert.ok(t);mutate(f);freezeTree(f);
 assert.equal(current(f.w,f.b,f.c,t),null);assert.equal(go(f,t,'watch'),null);
});
for(const [name,mutate] of changes.filter(x=>x[0]!=='revision changed'))test('own poll cannot carry changed context: '+name,()=>{
 const f=fixture(),t=go(f,start(f),'watch'),previous=f.w.revision;f.w.revision++;
 mutate(f);const c={...f.c,sameOwnerPoll:true};freezeTree(f);
 assert.equal(refresh(f.w,f.b,c,t,previous),null);
});
for(const profile of Object.keys(cases))test('verified own poll preserves selected lens and invalidates stale token '+profile,()=>{
 const f=fixture(profile);let t=go(f,go(f,start(f),'ask-bird'),'watch');
 const past=f.w.revision;f.w.revision++;f.b.needs.food=81;f.b.needs.energy=76;
 // Ordinary activity can change, but readiness and observation stay the same.
 f.b.action={kind:'sing',target:null,startedTick:21};
 const bytes=JSON.stringify(f.w);freezeTree(f);
 assert.equal(refresh(f.w,f.b,{...f.c,sameOwnerPoll:false},t,past),null);
 assert.equal(refresh(f.w,f.b,{...f.c,sameOwnerPoll:true},t,past-1),null);
 const next=refresh(f.w,f.b,{...f.c,sameOwnerPoll:true},t,past);
 assert.ok(next);assert.deepEqual(next.frame,t.frame);assert.deepEqual(next.scene,t.scene);
 assert.equal(go(f,next,'watch',t.token),null);assert.equal(current(f.w,f.b,f.c,t),null);
 assert.equal(refresh(f.w,f.b,{...f.c,sameOwnerPoll:true},next,f.w.revision),null);
 assert.equal(JSON.stringify(f.w),bytes);
});
test('malformed or external data cannot open; no coercion or default trust',()=>{
 const f=fixture();const t=start(f);
 for(const c of [{},null,{...f.c,viewKey:''},{...f.c,pending:0},{...f.c,sheetOpen:1}])assert.equal(open(f.w,f.b,c),null);
 assert.equal(open(f.w,{...f.b},f.c),null);
 for(const altered of [{...t,token:''},{...t,frame:{...t.frame,leaf:3}},{...t,seq:-1},
  {...t,frame:{...t.frame,focus:'leaf'}},{...t,frame:{...t.frame,style:'ask'},asked:false}])
  assert.equal(current(f.w,f.b,f.c,altered),null);
 assert.equal(go(f,t,'reward'),null);
});
for(const width of [280,320,335])for(const profile of Object.keys(cases))test('static native geometry, lens and bird facing agree '+width+'/'+profile,()=>{
 const f=fixture(profile);let t=start(f);
 for(const a of ['ask-bird','watch','leaf','watch','water','watch']){
   t=go(f,t,a);const {target,pose,marginLeft,distance}=t.scene;
   const birdWidth=0.25*width,birdCenter=(marginLeft/100)*width+birdWidth/2;
   // Existing two equal grid columns with 4 px gap; lens centered in each.
   const lensCenter=target==='leaf'?(width-4)/4:(width+4)/2+(width-4)/4;
   assert.ok(marginLeft>=0&&marginLeft+25<=100);
   assert.equal(Math.sign(lensCenter-birdCenter),pose==='left'?-1:1);
   if(distance==='far')assert.ok(Math.abs(lensCenter-birdCenter)>width*.15);
 }
});
