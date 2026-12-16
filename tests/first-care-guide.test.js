import test from 'node:test';
import assert from 'node:assert/strict';
import {createFirstCareGuide,firstCareGuideMarkup,FIRST_CARE_GUIDE_KEY} from '../src/first-care-guide.js';
const storage=()=>{const values=new Map();return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};};
test('only a genuinely new save is offered a guide; a different world never inherits it',()=>{
 const s=storage(),start=w=>createFirstCareGuide({storage:s,worldId:w});
 assert.equal(start('old').step,null);
 const fresh=createFirstCareGuide({storage:s,worldId:'new',newSave:true});
 assert.equal(fresh.step,'offer');assert.equal(start('new').step,'offer');assert.equal(start('old').step,null);
});
test('pause restores the same step, completed and skipped steps do not reopen',()=>{
 const s=storage(),start=()=>createFirstCareGuide({storage:s,worldId:'new'});
 let a=createFirstCareGuide({storage:s,worldId:'new',newSave:true});
 a.begin();a.observe();a.hide();a=start();assert.equal(a.step,null);assert.equal(a.canResume,true);
 a.resume();assert.equal(a.step,'care');a.complete();assert.equal(a.step,'done');assert.equal(start().step,null);
 a=start();a.replay();a.dismiss();assert.equal(a.step,null);
 assert.equal(JSON.parse(s.getItem(FIRST_CARE_GUIDE_KEY)).step,'done');
 const b=createFirstCareGuide({storage:s,worldId:'b',newSave:true});b.dismiss();
 assert.equal(createFirstCareGuide({storage:s,worldId:'b'}).step,null);
});
test('a voluntary replay on an existing world never writes the tutorial or game save',()=>{
 const s=storage(),a=createFirstCareGuide({storage:s,worldId:'existing'});
 a.replay();a.observe();a.complete();a.dismiss();
 assert.equal(s.getItem(FIRST_CARE_GUIDE_KEY),null);
});
test('instructions adapt to fullness and escape an imported bird name',()=>{
 assert.match(firstCareGuideMarkup({step:'care',name:'エド',sheetOpen:true,food:false}),/なまえを よんで/);
 assert.match(firstCareGuideMarkup({step:'care',name:'エド',sheetOpen:true,food:true}),/ごはん/);
 assert.doesNotMatch(firstCareGuideMarkup({step:'look',name:'<img>'}),/<img>/);
});

test('store reports actual world creation exactly once across competing initial opens',async()=>{
 const {IDBFactory}=await import('fake-indexeddb');
 const {openGameStore}=await import('../src/game-store.js');
 const indexedDB=new IDBFactory(),a=await openGameStore({indexedDB}),b=await openGameStore({indexedDB});
 const rows=[];
 const both=await Promise.all([a,b].map(store=>store.transact((w,meta)=>{rows.push(meta.created);return w;})));
 assert.deepEqual(rows,[true,false]);
 assert.deepEqual(both[0],both[1]);
 a.close();b.close();
});

test('only the two home prompts show one named route to care, with an escaped name',()=>{
 for(const step of ['offer','look','care','done','skip']){
  for(const sheetOpen of [false,true]){
   const show=!sheetOpen&&['look','care'].includes(step);
   const html=firstCareGuideMarkup({step,sheetOpen,name:'<エド>&',portrait:()=>'<span class="vignette"></span>'});
   assert.equal((html.match(/data-first-care="meet"/g)||[]).length,show?1:0);
   assert.equal(html.includes('vignette'),show);
   if(show)assert.match(html,/&lt;エド&gt;&amp;と ふれあう/);
   assert.doesNotMatch(html,/<エド>|undefined/);
  }
 }
});

test('only completed care offers a choice of games, inside the sheet or back in the room',()=>{
 for(const sheetOpen of [true,false]){
  for(const step of ['offer','look','care','done','skip']){
   const markup=firstCareGuideMarkup({step,sheetOpen,name:'エド'});
   assert.equal(markup.includes('data-first-care="finish">あそびを えらぶ</button>'),step==='done');
  }
 }
});
