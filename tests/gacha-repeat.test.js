import test from 'node:test';
import assert from 'node:assert/strict';
import {IDBFactory} from 'fake-indexeddb';
import {createWorld,drawDecoration,economyToken,parseSave,serializeWorld,validateWorld,DECOR_COLORS,DECOR_TIERS} from '../src/engine.js';
import {openGameStore} from '../src/game-store.js';
import {fixture,rawWorld,until} from './caretaker-mounted-fixture.mjs';
const ready=()=>{const w=createWorld(Date.now(),123);w.paused=true;w.decor.points=w.decor.lifetimePoints=1000;return w;};

test('same tick, paused, different machines/categories and save reload allow fresh paid draws',()=>{
 let w=ready(),paid=0;
 for(const [slot,machine] of [['perch','house'],['perch','house'],['swing','cloud'],['toy','round']]){
  const result=drawDecoration(w,slot,machine,economyToken(w));assert.equal(result.changed,true);
  paid+=result.cost-result.refund;assert.equal(w.decor.points,1000-paid);assert.equal(w.tick,0);
  w=parseSave(serializeWorld(w));validateWorld(w);
 }
 assert.equal(w.decor.draws,4);
});
for(const mode of ['idb','local'])test(mode+': concurrent tabs spend once; refreshed offer immediately spends once again',async()=>{
 const data=new Map();let tail=Promise.resolve();
 const platform=mode==='idb'?{indexedDB:new IDBFactory()}:{localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},navigator:{locks:{request(_k,fn){const p=tail.then(fn);tail=p.catch(()=>{});return p;}}}};
 const a=await openGameStore(platform),b=await openGameStore(platform);
 try{
  assert.equal(a.mode,mode==='idb'?'device':'locked-local');
  const initial=await a.transact(()=>ready()),token=economyToken(initial),results=[];
  await Promise.all([a,b].map(s=>s.transact(w=>{results.push(drawDecoration(w,'perch','house',token));return w;})));
  assert.equal(results.filter(r=>r.changed).length,1);assert.equal(results.filter(r=>r.reason==='stale').length,1);
  const current=await a.transact(w=>w),success=results.find(r=>r.changed);
  assert.equal(current.decor.points,1000-success.cost+success.refund);assert.equal(current.decor.draws,1);
  const saved=serializeWorld(current);
  await b.transact(w=>{assert.equal(drawDecoration(w,'toy','round',token).changed,false);return w;});
  assert.equal(serializeWorld(await a.transact(w=>w)),saved);
  await a.transact(w=>{assert.equal(drawDecoration(w,'perch','house',economyToken(current)).changed,true);return w;});
  assert.equal((await b.transact(w=>w)).decor.draws,2);
 }finally{a.close();b.close();}
});
test('mountGame double press, result close/cancel, stale offer, preview and reload',async t=>{
 const h=await fixture(t),world=h.initial;world.decor.points=world.decor.lifetimePoints=1000;
 await rawWorld(h.indexedDB,world);await h.mount();
 const read=()=>rawWorld(h.indexedDB);
 h.root.querySelector('[data-game-panel="decorate"]').click();h.root.querySelector('[data-decor-filter=all]').click();
 const draw=()=>h.root.querySelector('[data-decor-draw]');
 assert.equal(draw().disabled,false);
 draw().click();draw().click();
 await until(()=>h.root.querySelector('[data-draw-result-close]'),'first result');
 assert.equal((await read()).decor.draws,1);assert.equal(draw().disabled,true);
 h.root.querySelector('[data-draw-result-close]').click();
 assert.equal(draw().disabled,false);
 draw().click();await until(()=>h.root.querySelector('[data-draw-result-close]'),'second result');
 assert.equal((await read()).decor.draws,2);
 h.root.querySelector('.game-draw-result').dispatchEvent(new h.window.Event('cancel',{bubbles:false,cancelable:true}));
 assert.equal(draw().disabled,false);
 // Another tab spends against the visible offer. Its outdated button cannot charge again.
 const other=await h.otherTab();
 await other.transact(w=>{drawDecoration(w,'toy','house',economyToken(w));return w;});
 draw().click();await until(()=>!draw().disabled,'stale button refreshed');
 assert.equal((await read()).decor.draws,3);assert.equal(h.root.querySelector('.game-draw-result'),null);
 draw().click();await until(()=>h.root.querySelector('[data-draw-result-preview]'),'refreshed draw');
 assert.equal((await read()).decor.draws,4);
 h.root.querySelector('[data-draw-result-preview]').click();
 await until(()=>!h.root.querySelector('.game-draw-result'),'preview dismisses result');
 assert.equal(draw(),null,'preview returns to owned furnishings');h.root.querySelector('[data-decor-filter=all]').click();assert.equal(draw().disabled,false);
 h.stop();await h.mount();h.root.querySelector('[data-game-panel="decorate"]').click();h.root.querySelector('[data-decor-filter=all]').click();
 assert.equal(draw().disabled,false);validateWorld(await read());
});

async function lastPerch(t,points,choice='round',streak=2,missing=1){
 const h=await fixture(t),w=h.initial;
 w.decor.points=points;w.decor.lifetimePoints=1000;w.decor.duplicateStreaks.perch=streak;
 const absent=['perch-aqua-special','perch-rose-special'].slice(0,missing);
 for(const {id:tier} of DECOR_TIERS)for(const {id:color} of DECOR_COLORS){
  const id='perch-'+color+'-'+tier;
  if(!absent.includes(id)&&!w.decor.inventory.some(i=>i.id===id))w.decor.inventory.push({id,slot:'perch',tier,color});
 }
 validateWorld(w);await rawWorld(h.indexedDB,w);
 h.window.localStorage.setItem('buncho.gacha-machine.v1',choice);await h.mount();
 const find=s=>h.root.querySelector(s);
 find('[data-game-panel="decorate"]').click();find('[data-decor-filter=all]').click();
 return {h,find,read:()=>rawWorld(h.indexedDB),draw:()=>find('[data-decor-draw]')};
}
for(const choice of ['house','cloud','round'])test('a guaranteed last item costs 20 without replacing the saved '+choice+' preference',async t=>{
 const {h,find,read,draw}=await lastPerch(t,20,choice);
 assert.equal(draw().dataset.drawMachine,'house');
 assert.match(find('.game-gacha-cost').textContent,/20 Gems/);
 assert.match(find('[data-decor-guarantee]').textContent,/アクア/);
 assert.equal(draw().disabled,false);
 find('[data-decor-slot="toy"]').click();assert.equal(draw().dataset.drawMachine,choice);
 find('[data-decor-slot="perch"]').click();assert.equal(draw().dataset.drawMachine,'house');
 const before=await read(),control=structuredClone(before);
 drawDecoration(control,'perch','house',economyToken(control));
 draw().click();draw().click();
 await until(()=>find('[data-draw-result-close]'),'single guaranteed result');
 const saved=await read();validateWorld(saved);
 assert.equal(saved.decor.points,0);assert.equal(saved.decor.draws,before.decor.draws+1);
 assert.equal(saved.seed,control.seed);assert.deepEqual(saved.decor,control.decor);
 assert.equal(h.window.localStorage.getItem('buncho.gacha-machine.v1'),choice);
 find('[data-draw-result-close]').click();assert.equal(draw().disabled,true);
 assert.equal(find('[data-decor-guarantee]').dataset.decorGuarantee,'complete');
});
test('19 Gems are not enough for the last item',async t=>{
 const {read,draw}=await lastPerch(t,19);
 const before=await read();assert.equal(draw().disabled,true);draw().click();
 const after=await read();assert.deepEqual(after.decor,before.decor);assert.equal(after.seed,before.seed);
});
for(const [streak,missing] of [[0,1],[1,1],[2,2]])test('non-unique draw keeps the chosen price '+streak+'/'+missing,async t=>{
 const {find,draw}=await lastPerch(t,20,'round',streak,missing);
 assert.equal(draw().dataset.drawMachine,'round');assert.match(find('.game-gacha-cost').textContent,/100 Gems/);assert.equal(draw().disabled,true);
});
test('a stale 20 Gem last-item offer cannot spend after another tab draws',async t=>{
 const {h,read,draw,find}=await lastPerch(t,200);
 const other=await h.otherTab();
 await other.transact(w=>{drawDecoration(w,'perch','house',economyToken(w));return w;});
 const before=await read();draw().click();
 await until(()=>find('[data-decor-guarantee]').dataset.decorGuarantee==='complete','stale offer refreshed');
 const after=await read();assert.equal(after.seed,before.seed);assert.deepEqual(after.decor,before.decor);
 assert.equal(find('.game-draw-result'),null);
});
