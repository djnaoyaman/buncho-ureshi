import {test,expect} from '@playwright/test';
import {createBird,validateWorld,serializeWorld,parseSave,economyToken,travelTo,rememberCompanionGarden,acceptIndependence,inviteIndependentFamily,dismissHomeFriend} from '../../src/engine.js';
import {encounterSystem} from '../../src/encounters.js';
import {colorPlayWorld,COLOR_PLAY_NOW as NOW} from '../fixtures/color-play.js';
import {homeFurnitureOptions,homeFurnitureChoice} from '../../src/home-care-response.js';
import {companionGardenObservation} from '../../src/garden-companion-memory.js';
function fixture(tired=false){
 const w=colorPlayWorld(),first=w.birds[0];
 const second=createBird(w,{home:'resident',stage:'adult',name:first.name,color:'silver'});
 for(const b of [first,second]){
  b.needs.food=85;b.needs.energy=85;b.action={kind:'rest',target:null,startedTick:w.tick};
 }
 first.preference='水浴び';first.personality={curiosity:75,sociability:60,caution:20};
 second.preference='静かな枝';second.personality={curiosity:40,sociability:35,caution:90};
 if(tired)first.needs.energy=30;
 const toy='toy-sky-cozy';
 if(!w.decor.inventory.some(i=>i.id===toy))w.decor.inventory.push({id:toy,slot:'toy',color:'sky',tier:'cozy'});
 w.decor.equipped.toy=toy;
 validateWorld(w);
 return {w,first,second,bath:w.decor.equipped.bath,perch:w.decor.equipped.perch,toy};
}
async function record(page,value){
 return page.evaluate(value=>new Promise((resolve,reject)=>{
  const r=indexedDB.open('buncho-ureshi-garden-v1',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('world');r.onerror=()=>reject(r.error);
  r.onsuccess=()=>{const db=r.result,tx=db.transaction('world',value?'readwrite':'readonly'),q=value?tx.objectStore('world').put(value,'current'):tx.objectStore('world').get('current');tx.oncomplete=()=>{db.close();resolve(q.result);};tx.onerror=()=>reject(tx.error);};
 }),value);
}
async function openTalk(page){
 const details=page.locator('.game-bird-sheet[open] .game-sheet-talk');
 if(!await details.evaluate(el=>el.open))await details.locator(':scope > summary').click();
 const box=details.locator('[data-home-furniture-key]');await expect(box).toBeVisible();return box;
}
async function open(page,w,width){
 await page.setViewportSize({width,height:width===320?568:844});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{
  Date.now=()=>now;Math.random=()=>.99;
  localStorage.setItem('buncho.music.v1','{"enabled":false}');
  localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');
  window.furnitureChoiceWrites=0;const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='world'&&key==='current'){
    if(window.furnitureChoiceFailVisit&&value.encounters?.garden?.open){window.furnitureChoiceFailVisit=false;throw new DOMException('Synthetic failure','QuotaExceededError');}
    window.furnitureChoiceWrites++;
   }
   return put.apply(this,arguments);
  };
 },NOW);
 await page.goto('');await record(page,w);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const toggle=page.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
 await page.locator('#game-open-bird').click();return openTalk(page);
}
const openButton=box=>box.locator('[data-home-furniture-action=open]');
const pick=(box,id)=>box.locator('[data-home-furniture-item="'+id+'"]');
async function choose(box,a,b){
 await openButton(box).click();await pick(box,a).click();await expect(pick(box,a)).toHaveAttribute('aria-pressed','true');await pick(box,b).click();
 return box.locator('[data-home-furniture-result]');
}
test('only current own objects, real individual preferences, rest and unchanged serialized world',()=>{
 const {w,first,second,bath,perch,toy}=fixture();
 const before=serializeWorld(w);
 expect(serializeWorld(parseSave(before))).toBe(before);
 expect(homeFurnitureOptions(w,first).map(i=>i.id)).toEqual([bath,toy,perch]);
 expect(homeFurnitureChoice(w,first,[bath,perch])).toMatchObject({slot:'bath',itemId:bath,pose:'preen'});
 expect(homeFurnitureChoice(w,second,[bath,perch])).toMatchObject({slot:'perch',itemId:perch,pose:'rest'});
 expect(homeFurnitureChoice(w,first,[perch,bath])).toEqual(homeFurnitureChoice(w,first,[bath,perch]));
 expect(homeFurnitureChoice(w,{...first},[bath,perch])).toBeNull();
 for(const picks of [[bath,bath],[bath,'toy-unowned'],[bath],[bath,toy,perch]])
  expect(homeFurnitureChoice(w,first,picks)).toBeNull();
 expect(serializeWorld(w)).toBe(before);
 const changed=structuredClone(w),replacement='toy-mint-cozy';
 if(!changed.decor.inventory.some(i=>i.id===replacement))changed.decor.inventory.push({id:replacement,slot:'toy',color:'mint',tier:'cozy'});
 changed.decor.equipped.toy=replacement;validateWorld(changed);
 expect(homeFurnitureChoice(changed,changed.birds[0],[toy,perch])).toBeNull();
 expect(homeFurnitureOptions(changed,changed.birds[0]).map(i=>i.id)).toEqual([bath,replacement,perch]);
 first.preference='探検';
 expect(homeFurnitureChoice(w,first,[bath,toy])).toMatchObject({slot:'toy',itemId:toy});
 first.needs.energy=30;
 expect(homeFurnitureChoice(w,first,[bath,perch])).toMatchObject({slot:null,pose:'rest'});
 first.needs.food=30;
 expect(homeFurnitureOptions(w,first)).toEqual([]);
 first.needs.food=85;first.action={kind:'nest',target:null,startedTick:w.tick};
 expect(homeFurnitureOptions(w,first)).toEqual([]);
 first.action={kind:'rest',target:null,startedTick:w.tick};
 w.encounters.garden.open=true;
 expect(homeFurnitureOptions(w,first)).toEqual([]);
});
for(const width of [320,390])test('same furniture pair shows the actual selected bird and no save '+width,async({page},info)=>{
 const {w,first,second,bath,perch,toy}=fixture(),box=await open(page,w,width);
 const before=await record(page),count=await page.evaluate(()=>window.furnitureChoiceWrites);
 expect(before).toEqual(w);
 await expect(openButton(box)).toBeEnabled();await openButton(box).click();
 await expect(box.locator('[data-home-furniture-item]')).toHaveCount(3);
 for(const id of [bath,perch,toy]){
  const btn=pick(box,id);await btn.scrollIntoViewIfNeeded();
  const bounds=await btn.boundingBox();expect(bounds.height).toBeGreaterThanOrEqual(44);expect(bounds.width).toBeGreaterThanOrEqual(44);
 }
 // Stale markup and a forged item cannot choose a real furnishing.
 await pick(box,bath).evaluate(el=>{const box=el.closest('[data-home-furniture-key]'),old=box.dataset.homeFurnitureKey;box.dataset.homeFurnitureKey='stale';el.click();box.dataset.homeFurnitureKey=old;});
 await expect(pick(box,bath)).toHaveAttribute('aria-pressed','false');
 await pick(box,bath).evaluate(el=>{const old=el.dataset.homeFurnitureItem;el.dataset.homeFurnitureItem='unknown';el.click();el.dataset.homeFurnitureItem=old;});
 await expect(pick(box,bath)).toHaveAttribute('aria-pressed','false');
 await pick(box,bath).click();await pick(box,perch).click();
 const result=box.locator('[data-home-furniture-result=bath]');await expect(result).toBeVisible();await expect(result).toBeFocused();
 await expect(result.locator('[data-home-furniture-shown="'+bath+'"] [data-home-furniture-bird]')).toHaveAttribute('data-home-furniture-bird',first.id);
 await expect(result.locator('[data-home-furniture-bird]')).toHaveAttribute('data-home-furniture-pose','preen');
 await expect(result.locator('[data-home-furniture-shown="'+perch+'"]')).toBeVisible();
 await result.locator('img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
 expect(await result.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 expect(await record(page)).toEqual(before);
 await box.locator('[data-home-furniture-action=again]').click();
 await pick(box,toy).click();await pick(box,perch).click();
 const alternative=box.locator('[data-home-furniture-result=toy]');
 await expect(alternative.locator('[data-home-furniture-action=follow]')).toHaveAttribute('data-home-furniture-play','tap');
 await expect(alternative.locator('[data-home-furniture-action=follow]')).toHaveAttribute('data-home-furniture-destination',toy);
 await expect(alternative.locator('[data-home-furniture-shown="'+toy+'"] [data-home-furniture-bird]')).toHaveAttribute('data-home-furniture-bird',first.id);
 await page.locator('.game-bird-sheet [data-bird-step="1"]').click();
 await expect(page.locator('#game-care-pet')).toHaveAttribute('data-care-bird-id',second.id);
 const other=await openTalk(page);
 await expect(other.locator('[data-home-furniture-result]')).toHaveCount(0);
 const next=await choose(other,bath,perch);
 await expect(next).toHaveAttribute('data-home-furniture-result','perch');
 await expect(next.locator('[data-home-furniture-shown="'+perch+'"] [data-home-furniture-bird]')).toHaveAttribute('data-home-furniture-bird',second.id);
 await expect(next.locator('[data-home-furniture-bird]')).toHaveAttribute('data-home-furniture-pose','rest');
 await info.attach('individual-furniture-choice',{body:await page.screenshot(),contentType:'image/png'});
 await other.locator('[data-home-furniture-action=close]').click();
 await expect(other.locator('[data-home-furniture-result]')).toHaveCount(0);
 expect(await record(page)).toEqual(before);expect(await page.evaluate(()=>window.furnitureChoiceWrites)).toBe(count);
});
test('a tired resident rests between the actual objects and can leave without writing',async({page})=>{
 const {w,bath,toy,first}=fixture(true),box=await open(page,w,390);
 const before=await record(page),count=await page.evaluate(()=>window.furnitureChoiceWrites);
 const result=await choose(box,bath,toy);
 await expect(result).toHaveAttribute('data-home-furniture-result','rest');
 await expect(result.locator('[data-home-furniture-action=follow]')).toHaveCount(0);
 await expect(result.locator('[data-home-furniture-bird]')).toHaveAttribute('data-home-furniture-bird',first.id);
 await expect(result.locator('[data-home-furniture-bird]')).toHaveAttribute('data-home-furniture-pose','rest');
 await expect(result.locator('[data-home-furniture-shown] [data-home-furniture-bird]')).toHaveCount(0);
 await page.locator('#game-sheet-close').click();
 await page.locator('#game-open-bird').click();
 const reopened=await openTalk(page);await expect(openButton(reopened)).toBeVisible();
 expect(await record(page)).toEqual(before);expect(await page.evaluate(()=>window.furnitureChoiceWrites)).toBe(count);
});

function equipped(w,id){
 const [slot,color,tier]=id.split('-');
 if(!w.decor.inventory.some(item=>item.id===id))w.decor.inventory.push({id,slot,color,tier});
 w.decor.equipped[slot]=id;
}
for(const width of [320,390])test('follow only the furniture this bird chose, then actually play '+width,async({page},info)=>{
 const {w,first,second}=fixture();
 w.decor.lifetimePoints=160;
 const bath='bath-rose-cozy',toy='toy-sky-lovely',perch='perch-mint-cozy';
 for(const id of [bath,toy,perch])equipped(w,id);
 validateWorld(w);
 const serialized=serializeWorld(w);
 expect(serializeWorld(parseSave(serialized))).toBe(serialized);
 const box=await open(page,w,width),before=await record(page),count=await page.evaluate(()=>window.furnitureChoiceWrites);
 const talk=page.locator('.game-bird-sheet[open] .game-sheet-talk'),follow=box.locator('[data-home-furniture-action=follow]');
 const action=key=>box.locator('[data-home-furniture-action="'+key+'"]');
 const rest=()=>expect(openButton(box)).toBeVisible();
 const exact=async()=>{expect(await record(page)).toEqual(before);expect(await page.evaluate(()=>window.furnitureChoiceWrites)).toBe(count);};
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await choose(box,bath,perch);await expect(follow).toHaveAttribute('data-home-furniture-play','bath');
 await expect(follow).toHaveAttribute('data-home-furniture-destination',bath);
 await follow.scrollIntoViewIfNeeded();expect((await follow.boundingBox()).height).toBeGreaterThanOrEqual(44);
 // Forged destination, type, and stale view cannot open another activity.
 for(const [attr,wrong] of [['data-home-furniture-destination',toy],['data-home-furniture-play','ladder']]){
  await follow.evaluate((el,{attr,wrong})=>{const old=el.getAttribute(attr);el.setAttribute(attr,wrong);el.click();el.setAttribute(attr,old);},{attr,wrong});
  await expect(talk.locator('[data-bath-play],[data-ladder-play]')).toHaveCount(0);
 }
 await follow.evaluate(el=>{const box=el.closest('[data-home-furniture-key]'),old=box.dataset.homeFurnitureKey;box.dataset.homeFurnitureKey='stale';el.click();box.dataset.homeFurnitureKey=old;});
 await expect(talk.locator('[data-bath-play]')).toHaveCount(0);
 await follow.click();
 const bathPlay=talk.locator('[data-bath-play]'),bathBird=bathPlay.locator('[data-bath-bird]'),bathAct=k=>talk.locator('[data-home-bath-action="'+k+'"]');
 await expect(bathPlay).toBeVisible();await expect(bathAct('near')).toBeFocused();
 await expect(bathBird).toHaveAttribute('data-bath-bird',first.id);
 await expect(bathPlay.locator('image[href$="bath-oval-rose-v8.webp"]')).toHaveAttribute('data-photo-image','ready');
 await bathAct('near').click();await expect(bathPlay.locator('[data-bath-splash]')).toHaveCount(1);
 expect(await bathBird.evaluate(el=>el.style.left)).toBe('50%');
 await bathAct('far').click();await expect(bathPlay.locator('[data-bath-splash]')).toHaveCount(0);
 expect(await bathBird.evaluate(el=>el.style.left)).toBe('76%');
 expect(await bathBird.evaluate(el=>el.getAnimations().length)).toBe(0);
 await bathAct('close').click();await rest();await exact();
 // Pick a different pair: the very same bird chooses the ladder when water isn't offered.
 await choose(box,toy,perch);await expect(follow).toHaveAttribute('data-home-furniture-play','ladder');
 await expect(follow).toHaveAttribute('data-home-furniture-destination',toy);
 await follow.click();const ladder=talk.locator('[data-ladder-play]'),ladderAct=k=>talk.locator('[data-home-ladder-action="'+k+'"]');
 await expect(ladderAct('invite')).toBeFocused();
 await expect(ladder.locator('[data-ladder-bird]')).toHaveAttribute('data-ladder-bird',first.id);
 await expect(ladder.locator('image[href$="ladder-v6.webp"]')).toHaveAttribute('data-photo-image','ready');
 await ladderAct('invite').click();await expect(ladder.locator('[data-ladder-scene]')).toHaveAttribute('data-ladder-scene','1');
 await ladderAct('wait').click();await expect(ladder.locator('[data-ladder-bird]')).toHaveAttribute('data-room-pose','preen');
 await ladderAct('close').click();await exact();
 // Same name, another ID: the quiet bird actually chooses and uses its branch.
 await page.locator('.game-bird-sheet [data-bird-step="1"]').click();
 await expect(page.locator('#game-care-pet')).toHaveAttribute('data-care-bird-id',second.id);
 await openTalk(page);await choose(box,bath,perch);
 await expect(follow).toHaveAttribute('data-home-furniture-play','branch');
 await expect(follow).toHaveAttribute('data-home-furniture-destination',perch);
 await follow.click();const branch=box.locator('[data-home-furniture-natural]');
 await expect(branch).toHaveAttribute('data-home-furniture-natural',perch);
 await expect(branch).toHaveAttribute('data-home-furniture-natural-bird',second.id);
 await expect(action('tip')).toBeFocused();
 await expect(branch.locator('[data-natural-frame]')).toHaveAttribute('data-natural-frame','root');
 await expect(branch.locator('[data-natural-bird]')).toHaveAttribute('data-natural-pose','preen');
 await action('tip').click();await expect(branch.locator('[data-natural-frame]')).toHaveAttribute('data-natural-frame','tip');
 await expect(branch.locator('[data-natural-bird]')).toHaveAttribute('data-natural-pose','tilt');
 await expect(action('tip')).toHaveAttribute('aria-pressed','true');
 expect(await branch.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 await info.attach('chosen-branch-play',{body:await page.screenshot(),contentType:'image/png'});
 await action('back').click();await expect(follow).toBeVisible();await expect(box.locator('[data-home-furniture-result]')).toBeFocused();
 await follow.click();await expect(branch).toBeVisible();
 // Closing the disclosure clears even a live branch turn, not just its DOM.
 await talk.locator(':scope > summary').click();await expect(talk).not.toHaveAttribute('open','');
 await openTalk(page);await rest();await expect(branch).toHaveCount(0);
 await exact();expect(errors).toEqual([]);
});

test('new equipment invalidates the old choice, and unimplemented perches do not borrow another game',async({page})=>{
 const {w,first,second}=fixture();
 const bath='bath-rose-cozy',perch='perch-mint-cozy',replacement='perch-sky-cozy';
 w.decor.lifetimePoints=160;for(const id of [bath,perch,replacement])equipped(w,id);
 equipped(w,perch);validateWorld(w);
 const box=await open(page,w,390);
 await page.locator('.game-bird-sheet [data-bird-step="1"]').click();
 await expect(page.locator('#game-care-pet')).toHaveAttribute('data-care-bird-id',second.id);
 await openTalk(page);await choose(box,bath,perch);
 const follow=box.locator('[data-home-furniture-action=follow]');
 await expect(follow).toHaveAttribute('data-home-furniture-destination',perch);
 const newer=structuredClone(w);equipped(newer,replacement);newer.revision++;
 validateWorld(newer);await record(page,newer);
 await expect(follow).toHaveCount(0);
 const count=await page.evaluate(()=>window.furnitureChoiceWrites);
 await openTalk(page);await expect(openButton(box)).toBeEnabled();await choose(box,bath,replacement);
 await expect(box.locator('[data-home-furniture-result=perch]')).toBeVisible();
 await expect(follow).toHaveCount(0);
 await expect(box.locator('[data-home-furniture-natural]')).toHaveCount(0);
 expect(await record(page)).toEqual(newer);
 expect(await page.evaluate(()=>window.furnitureChoiceWrites)).toBe(count);
});

const pairAction=(box,key)=>box.locator('[data-home-furniture-action="'+key+'"]');
const pairActors=(box,id)=>box.locator('[data-home-pair-actor="'+id+'"]');
async function joinFurniturePair(box,a,b){
 await choose(box,a,b);await expect(pairAction(box,'pair')).toHaveCount(1);
 await pairAction(box,'pair').click();
 return box.locator('[data-home-furniture-pair]');
}
for(const width of [320,390])test('two birds independently choose actual furnishings and the child changes their shared activity '+width,async({page},info)=>{
 const {w,first,second,bath,toy,perch}=fixture();
 second.preference='探検';second.personality={curiosity:90,sociability:60,caution:15};
 validateWorld(w);
 expect(homeFurnitureChoice(w,first,[bath,toy]).itemId).toBe(bath);
 expect(homeFurnitureChoice(w,second,[bath,toy]).itemId).toBe(toy);
 expect(homeFurnitureChoice(w,first,[toy,perch]).itemId).toBe(toy);
 expect(homeFurnitureChoice(w,second,[toy,perch]).itemId).toBe(toy);
 const box=await open(page,w,width),before=await record(page),count=await page.evaluate(()=>window.furnitureChoiceWrites);
 expect(before).toEqual(w);const problems=[];page.on('pageerror',error=>problems.push(error.message));
 await choose(box,bath,toy);
 const join=pairAction(box,'pair');
 await expect(join).toBeVisible();await expect(join).toContainText(second.name);await expect(join).toContainText('番号 '+second.id.slice(1));
 // Forged participant, stale key and detached button cannot start a pair.
 await join.evaluate(el=>{const old=el.dataset.homeFurniturePeer;el.dataset.homeFurniturePeer='unknown';el.click();el.dataset.homeFurniturePeer=old;});
 await expect(box.locator('[data-home-furniture-pair]')).toHaveCount(0);
 await join.click();
 const pair=box.locator('[data-home-furniture-pair]');await expect(pair).toHaveAttribute('data-home-furniture-pair','different');
 const a=pairActors(pair,first.id),b=pairActors(pair,second.id);
 await expect(pair).toContainText('番号 '+first.id.slice(1));await expect(pair).toContainText('番号 '+second.id.slice(1));
 await expect(pair.locator('[data-home-pair-item="'+bath+'"] [data-home-pair-actor]')).toHaveAttribute('data-home-pair-actor',first.id);
 await expect(pair.locator('[data-home-pair-item="'+toy+'"] [data-home-pair-actor]')).toHaveAttribute('data-home-pair-actor',second.id);
 await expect(pairAction(pair,'pair-wait')).toHaveCount(0);
 // colorPlayWorld deliberately has a visiting crow in komorebi.
 // Keep the water offer but never send the toy-loving bird to that blocked garden.
 await expect(pairAction(pair,'pair-garden')).toHaveCount(1);
 const bathGuide=pair.locator('[data-home-furniture-guide="'+first.id+'"]'),toyGuide=pair.locator('[data-home-furniture-guide="'+second.id+'"]');
 await expect(bathGuide).toHaveAttribute('data-home-furniture-place','mizukagami');
 await expect(bathGuide).toHaveAttribute('data-home-furniture-observation','ripple');
 await expect(toyGuide).toHaveCount(0);
 const watch=pair.locator('[data-home-furniture-watch="'+second.id+'"]'),original=await b.getAttribute('data-home-pair-pose');
 await watch.click();await expect(b).not.toHaveAttribute('data-home-pair-pose',original);await expect(watch).toHaveAttribute('aria-pressed','true');
 await expect(a).toHaveAttribute('data-home-pair-role','bath');
 expect(await pair.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 for(const btn of await pair.locator('button').all()){const size=await btn.boundingBox();expect(size.height).toBeGreaterThanOrEqual(44);expect(size.width).toBeGreaterThanOrEqual(44);}
 await pairAction(pair,'again').click();await pick(box,perch).click();await pick(box,toy).click();await pairAction(box,'pair').click();
 await expect(pair).toHaveAttribute('data-home-furniture-pair','same');
 await expect(pair.locator('[data-home-pair-item="'+toy+'"] [data-home-pair-actor]')).toHaveCount(2);
 await expect(pair.locator('[data-home-pair-item="'+perch+'"] [data-home-pair-actor]')).toHaveCount(0);
 // Both choices would lead to the blocked woodland; no unsafe guide.
 await expect(pairAction(pair,'pair-garden')).toHaveCount(0);
 await info.attach('family-shared-choice',{body:await page.screenshot(),contentType:'image/png'});
 await pairAction(pair,'pair-back').click();await expect(pair).toHaveCount(0);
 await expect(box.locator('[data-home-furniture-result=toy] [data-home-furniture-bird]')).toHaveAttribute('data-home-furniture-bird',first.id);
 await pairAction(box,'pair').click();await expect(pair).toBeVisible();
 await page.locator('.game-bird-sheet [data-bird-step="1"]').click();
 await expect(page.locator('#game-care-pet')).toHaveAttribute('data-care-bird-id',second.id);
 await openTalk(page);await expect(pair).toHaveCount(0);await expect(openButton(box)).toBeVisible();
 expect(await record(page)).toEqual(before);expect(await page.evaluate(()=>window.furnitureChoiceWrites)).toBe(count);expect(problems).toEqual([]);
});
for(const width of [320,390])test('two willing water lovers take turns waiting at the one equipped basin '+width,async({page},info)=>{
 const {w,first,second,perch}=fixture(),bath='bath-rose-cozy';
 equipped(w,bath);second.preference='水浴び';second.personality={curiosity:70,sociability:75,caution:20};validateWorld(w);
 const box=await open(page,w,width),before=await record(page),count=await page.evaluate(()=>window.furnitureChoiceWrites);
 const pair=await joinFurniturePair(box,bath,perch),water=pair.locator('[data-home-pair-water]');
 await expect(pair).toHaveAttribute('data-home-furniture-pair','water');await expect(water).toHaveAttribute('data-home-pair-water',bath);
 await expect(water.locator('image[href$="bath-oval-rose-v8.webp"]')).toHaveAttribute('data-photo-image','ready');
 const a=pairActors(pair,first.id),b=pairActors(pair,second.id),wait=pairAction(pair,'pair-wait');
 await expect(a).toHaveAttribute('data-home-pair-role','water');await expect(b).toHaveAttribute('data-home-pair-role','wait');
 await expect(water.locator('[data-home-pair-splash]')).toHaveCount(1);
 const original=await a.evaluate(el=>el.style.left);
 await wait.evaluate(el=>{const old=el.dataset.homeFurniturePeer;el.dataset.homeFurniturePeer='stale';el.click();el.dataset.homeFurniturePeer=old;});
 await expect(a).toHaveAttribute('data-home-pair-role','water');
 await wait.click();await expect(a).toHaveAttribute('data-home-pair-role','wait');await expect(b).toHaveAttribute('data-home-pair-role','water');
 expect(await a.evaluate(el=>el.style.left)).not.toBe(original);
 expect(await b.evaluate(el=>el.style.left)).toBe(original);
 expect(await b.evaluate(el=>el.getAnimations().length)).toBe(0);
 await info.attach('family-water-turn',{body:await page.screenshot(),contentType:'image/png'});
 await wait.click();await expect(a).toHaveAttribute('data-home-pair-role','water');
 await pairAction(pair,'pair-back').click();await expect(box.locator('[data-home-furniture-action=follow]')).toHaveAttribute('data-home-furniture-destination',bath);
 await pairAction(box,'pair').click();await expect(pair).toBeVisible();
 const talk=page.locator('.game-bird-sheet[open] .game-sheet-talk');
 await talk.locator(':scope > summary').click();await expect(talk).not.toHaveAttribute('open','');
 await openTalk(page);await expect(pair).toHaveCount(0);await expect(openButton(box)).toBeVisible();
 expect(await record(page)).toEqual(before);expect(await page.evaluate(()=>window.furnitureChoiceWrites)).toBe(count);
});
test('rest is not a turn to switch, and a revised unavailable companion drops the pair',async({page})=>{
 const {w,first,second,bath,perch}=fixture();second.needs.energy=30;validateWorld(w);
 const box=await open(page,w,390),before=await record(page),count=await page.evaluate(()=>window.furnitureChoiceWrites);
 const pair=await joinFurniturePair(box,bath,perch);
 await expect(pair).toHaveAttribute('data-home-furniture-pair','rest');
 await expect(pair.locator('[data-home-pair-rest] [data-home-pair-actor]')).toHaveAttribute('data-home-pair-actor',second.id);
 await expect(pairActors(pair,second.id)).toHaveAttribute('data-home-pair-pose','rest');
 await expect(pairAction(pair,'pair-wait')).toHaveCount(0);
 await expect(pairAction(pair,'pair-garden')).toHaveCount(0);
 await expect(pair.locator('[data-home-furniture-watch="'+second.id+'"]')).toHaveCount(0);
 await pair.locator('[data-home-furniture-watch="'+first.id+'"]').click();
 await expect(pairActors(pair,second.id)).toHaveAttribute('data-home-pair-pose','rest');
 expect(await record(page)).toEqual(before);expect(await page.evaluate(()=>window.furnitureChoiceWrites)).toBe(count);
 // Simulate a concurrent action, not a medical transition: lowered food
 // would legitimately start the existing low-health timer during the read poll.
 const newer=structuredClone(w);newer.birds.find(b=>b.id===second.id).action={kind:'talk',target:null,startedTick:newer.tick};newer.revision++;validateWorld(newer);
 await record(page,newer);await expect(pair).toHaveCount(0);await openTalk(page);await expect(openButton(box)).toBeEnabled();
 const after=await page.evaluate(()=>window.furnitureChoiceWrites);expect(await record(page)).toEqual(newer);
 await choose(box,bath,perch);await expect(pairAction(box,'pair')).toHaveCount(0);
 expect(await record(page)).toEqual(newer);expect(await page.evaluate(()=>window.furnitureChoiceWrites)).toBe(after);
});

test('a cautious bird can choose the same basin without being pressed into a shared turn',async({page})=>{
 const {w,first,second,bath,perch}=fixture();
 second.preference='水浴び';second.personality={curiosity:40,sociability:35,caution:90};
 validateWorld(w);expect(homeFurnitureChoice(w,second,[bath,perch]).itemId).toBe(bath);
 const box=await open(page,w,390),before=await record(page),count=await page.evaluate(()=>window.furnitureChoiceWrites);
 const pair=await joinFurniturePair(box,bath,perch);
 await expect(pair).toHaveAttribute('data-home-furniture-pair','space');
 await expect(pair.locator('[data-home-pair-item="'+bath+'"] [data-home-pair-actor]')).toHaveAttribute('data-home-pair-actor',first.id);
 await expect(pair.locator('[data-home-pair-space] [data-home-pair-actor]')).toHaveAttribute('data-home-pair-actor',second.id);
 await expect(pairActors(pair,second.id)).toHaveAttribute('data-home-pair-role','space');
 await expect(pair).toContainText('すこし はなれて みてる。');await expect(pairAction(pair,'pair-wait')).toHaveCount(0);
 await expect(pairAction(pair,'pair-garden')).toHaveCount(0);
 await expect(pair.locator('[data-home-furniture-watch="'+second.id+'"]')).toHaveCount(0);
 await pair.locator('[data-home-furniture-watch="'+first.id+'"]').click();
 await expect(pairActors(pair,second.id)).toHaveAttribute('data-home-pair-role','space');
 expect(await record(page)).toEqual(before);expect(await page.evaluate(()=>window.furnitureChoiceWrites)).toBe(count);
});

for(const width of [320,390])test('same birds and guide choose a different garden from actual furniture '+width,async({page},info)=>{
 test.setTimeout(90000);
 const {w,first,second}=fixture(),bath='bath-rose-cozy',perch='perch-mint-cozy',toy='toy-peach-cozy';
 for(const id of [bath,perch,toy])equipped(w,id);
 w.decor.lifetimePoints=160;
 second.preference='静かな枝';second.personality={curiosity:40,sociability:60,caution:20};
 w.encounters.crow.lastArrivalAt=NOW-60000;
 w.paused=true;w.settings.motion=false;
 validateWorld(w);
 expect(homeFurnitureChoice(w,first,[bath,perch]).itemId).toBe(bath);
 expect(homeFurnitureChoice(w,first,[toy,perch]).itemId).toBe(perch);
 let box=await open(page,w,width);
 const garden=page.locator('.finch-garden'),details=garden.locator('details[data-garden-details=observe]');
 const writes=()=>page.evaluate(()=>window.furnitureChoiceWrites);
 for(const [picks,place,choice] of [[[bath,perch],'mizukagami','ripple'],[[toy,perch],'komorebi','listen']]){
  const before=await record(page),count=await writes();
  const pair=await joinFurniturePair(box,...picks);
  const guide=pair.locator('[data-home-furniture-guide="'+first.id+'"]');
  await expect(guide).toHaveAttribute('data-home-furniture-place',place);
  await expect(guide).toHaveAttribute('data-home-furniture-observation',choice);
  expect((await guide.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
  await guide.evaluate(el=>{const old=el.dataset.homeFurniturePlace;el.dataset.homeFurniturePlace='wrong';el.click();el.dataset.homeFurniturePlace=old;});
  await expect(garden).toHaveCount(0);expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
  await guide.evaluate(el=>{const old=el.dataset.homeFurnitureObservation;el.dataset.homeFurnitureObservation='wrong';el.click();el.dataset.homeFurnitureObservation=old;});
  await guide.evaluate(el=>{const old=el.dataset.homeFurniturePeer;el.dataset.homeFurniturePeer='stale';el.click();el.dataset.homeFurniturePeer=old;});
  await expect(garden).toHaveCount(0);expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
  if(place==='mizukagami'){
   await page.evaluate(()=>{window.furnitureChoiceFailVisit=true;});
   await guide.click();
   await expect(page.locator('.game-bird-sheet .game-warning[role=alert]')).toContainText('保存できませんでした');
   await expect(guide).toBeEnabled();
   await expect(garden).toHaveCount(0);expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
  }
  await guide.click();
  await expect(garden.locator('.finch-garden-stage[data-garden-id="'+place+'"]')).toBeVisible();
  await expect(details).toHaveAttribute('open','');
  const names=details.locator('[data-pair-guide]'),birds=names.locator('[data-guide-bird]');
  await expect(names).toBeFocused();
  await expect(birds.first()).toHaveAttribute('data-guide-bird',first.id);
  await expect(birds.last()).toHaveAttribute('data-guide-bird',second.id);
  const observation=details.locator('[data-companion-observation-key]');
  await expect(observation.locator('[data-companion-observe="'+choice+'"]')).toHaveAttribute('aria-pressed','true');
  if(place==='mizukagami')await expect(observation.locator('[data-companion-water-art]')).toHaveAttribute('data-companion-water-art',choice);
  else await expect(observation.locator('[data-companion-observation-result]')).toHaveAttribute('data-companion-observation-result',choice);
  await info.attach('furniture-garden-'+place,{body:await page.screenshot(),contentType:'image/png'});
  const expected=structuredClone(before);
  expect(encounterSystem.selectGarden(expected,place,economyToken(expected)).changed).toBe(true);
  expected.encounters.gardenFriends.attendees=[first.id,second.id];
  expect(await record(page)).toEqual(expected);expect(await writes()).toBe(count+1);
  travelTo(expected,'home');expect(encounterSystem.leaveGarden(expected,economyToken(expected)).changed).toBe(true);
  await page.locator('[data-game-close-panel][data-home-icon]').click();
  await expect(page.locator('.game-room[data-field=home]')).toBeVisible();
  expect(await record(page)).toEqual(expected);expect(await writes()).toBe(count+2);
  await page.locator('#game-open-bird').click();
  const continuation=page.locator('.game-bird-sheet [data-pair-home]');
  await expect(continuation).toHaveAttribute('data-pair-home-choice',choice);
  const homeBirds=continuation.locator('[data-pair-home-bird]');
  await expect(homeBirds.first()).toHaveAttribute('data-pair-home-bird',first.id);
  await expect(homeBirds.last()).toHaveAttribute('data-pair-home-bird',second.id);
  expect(await record(page)).toEqual(expected);expect(await writes()).toBe(count+2);
  await page.locator('#game-sheet-close').click();
  if(place==='mizukagami'){await page.locator('#game-open-bird').click();box=await openTalk(page);}
 }
});


const toyGardenRoutes=[
 ['toy-sky-cozy','komorebi','look','実の おもちゃ'],
 ['toy-peach-cozy','komorebi','listen','木の は'],
 ['toy-rose-cozy','mizukagami','ripple','三つの リング']
];
for(const width of [320,390])for(const [toy,place,choice,label] of toyGardenRoutes)test('chosen toy garden '+toy+' '+width,async({page},info)=>{
 test.setTimeout(90000);
 const {w,first,second}=fixture(),bath='bath-rose-cozy',perch='perch-mint-cozy';
 for(const item of [toy,bath,perch])equipped(w,item);
 w.decor.lifetimePoints=160;
 first.preference='探検';first.personality={curiosity:85,sociability:60,caution:20};
 second.preference='水浴び';second.personality={curiosity:45,sociability:35,caution:20};
 w.encounters.crow.lastArrivalAt=NOW-60000;w.paused=true;w.settings.motion=false;
 validateWorld(w);
 expect(homeFurnitureChoice(w,first,[bath,toy]).itemId).toBe(toy);
 expect(homeFurnitureChoice(w,second,[bath,toy]).itemId).toBe(bath);
 const box=await open(page,w,width),before=await record(page);
 expect(before).toEqual(w);
 const writes=()=>page.evaluate(()=>window.furnitureChoiceWrites),count=await writes();
 const garden=page.locator('.finch-garden'),details=garden.locator('details[data-garden-details=observe]');
 const pair=await joinFurniturePair(box,bath,toy);
 const guide=pair.locator('[data-home-furniture-guide="'+first.id+'"]');
 await expect(pair.locator('[data-home-pair-item="'+toy+'"] [data-home-pair-actor]')).toHaveAttribute('data-home-pair-actor',first.id);
 await expect(pair.locator('[data-home-pair-item="'+bath+'"] [data-home-pair-actor]')).toHaveAttribute('data-home-pair-actor',second.id);
 await expect(guide).toHaveAttribute('data-home-furniture-place',place);
 await expect(guide).toHaveAttribute('data-home-furniture-observation',choice);
 await expect(guide).toContainText(label);await expect(guide).toContainText(first.name);
 await expect(pairAction(pair,'pair-garden')).toHaveCount(place==='mizukagami'?1:2);
 const otherGuide=pair.locator('[data-home-furniture-guide="'+second.id+'"]');
 if(place==='mizukagami')await expect(otherGuide).toHaveCount(0);
 else{
  await expect(otherGuide).toHaveAttribute('data-home-furniture-place','mizukagami');
  await expect(otherGuide).toHaveAttribute('data-home-furniture-observation','ripple');
 }
 expect(await pair.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 const bounds=await guide.boundingBox();expect(bounds.height).toBeGreaterThanOrEqual(44);expect(bounds.width).toBeGreaterThanOrEqual(44);
 // All three toy routes reject forged destination, observation and stale pair.
 for(const [attr,value] of [['data-home-furniture-place','wrong'],['data-home-furniture-observation','wrong'],['data-home-furniture-peer','stale'],['data-home-furniture-guide','unknown']]){
  await guide.evaluate((el,[attr,value])=>{const old=el.getAttribute(attr);el.setAttribute(attr,value);el.click();el.setAttribute(attr,old);},[attr,value]);
  await expect(garden).toHaveCount(0);expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
 }
 await page.evaluate(()=>{window.furnitureChoiceFailVisit=true;});await guide.click();
 await expect(page.locator('.game-bird-sheet .game-warning[role=alert]')).toContainText('保存できませんでした');
 await expect(guide).toBeEnabled();await expect(garden).toHaveCount(0);
 expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);
 await guide.click();
 await expect(garden.locator('.finch-garden-stage[data-garden-id="'+place+'"]')).toBeVisible();
 await expect(details).toHaveAttribute('open','');
 const names=details.locator('[data-pair-guide]'),birds=names.locator('[data-guide-bird]');
 await expect(names).toBeFocused();
 await expect(birds.first()).toHaveAttribute('data-guide-bird',first.id);
 await expect(birds.last()).toHaveAttribute('data-guide-bird',second.id);
 const observation=details.locator('[data-companion-observation-key]');
 await expect(observation.locator('[data-companion-observe="'+choice+'"]')).toHaveAttribute('aria-pressed','true');
 if(place==='mizukagami')await expect(observation.locator('[data-companion-water-art]')).toHaveAttribute('data-companion-water-art',choice);
 else await expect(observation.locator('[data-companion-observation-result]')).toHaveAttribute('data-companion-observation-result',choice);
 await info.attach('toy-garden-'+choice,{body:await page.screenshot(),contentType:'image/png'});
 const expected=structuredClone(before);
 expect(encounterSystem.selectGarden(expected,place,economyToken(expected)).changed).toBe(true);
 expected.encounters.gardenFriends.attendees=[first.id,second.id];
 expect(await record(page)).toEqual(expected);expect(await writes()).toBe(count+1);
 let diaryWrites=0;
 // The existing individual diary is optional; arrival alone never writes it.
 if(place==='komorebi'&&width===390){
  const bird=observation.locator('[data-companion-glade-bird="'+first.id+'"]');
  const save=bird.locator('[data-companion-glade-save]'),read=bird.locator('[data-companion-glade-diary]');
  const peer=observation.locator('[data-companion-glade-bird="'+second.id+'"] [data-companion-glade-save]');
  await expect(save).toBeEnabled();await expect(peer).toBeEnabled();
  const entry=rememberCompanionGarden(expected,first.id,choice,companionGardenObservation(expected,{selectedBirdId:first.id}).key,economyToken(expected));
  expect(entry?.id).toBeTruthy();
  await save.click();await expect(read).toBeFocused();await expect(save).toHaveCount(0);await expect(peer).toBeEnabled();
  diaryWrites=1;expect(await record(page)).toEqual(expected);expect(await writes()).toBe(count+1+diaryWrites);
 }
 travelTo(expected,'home');expect(encounterSystem.leaveGarden(expected,economyToken(expected)).changed).toBe(true);
 await page.locator('[data-game-close-panel][data-home-icon]').click();
 await expect(page.locator('.game-room[data-field=home]')).toBeVisible();
 expect(await record(page)).toEqual(expected);expect(await writes()).toBe(count+2+diaryWrites);
 await page.locator('#game-open-bird').click();
 const home=page.locator('.game-bird-sheet [data-pair-home]');
 await expect(home).toHaveAttribute('data-pair-home-choice',choice);
 const homeBirds=home.locator('[data-pair-home-bird]');
 await expect(homeBirds.first()).toHaveAttribute('data-pair-home-bird',first.id);
 await expect(homeBirds.last()).toHaveAttribute('data-pair-home-bird',second.id);
 await home.locator('[data-pair-home-answer=copy]').click();
 expect(await record(page)).toEqual(expected);expect(await writes()).toBe(count+2+diaryWrites);
});
test('chosen toy garden deduplicates the same safe destination',async({page})=>{
 const {w,first,second,perch,toy}=fixture();
 w.encounters.crow.lastArrivalAt=NOW-60000;w.decor.lifetimePoints=160;
 first.preference='探検';first.personality={curiosity:85,sociability:60,caution:20};
 second.preference='探検';second.personality={curiosity:90,sociability:60,caution:20};
 validateWorld(w);
 for(const b of [first,second])expect(homeFurnitureChoice(w,b,[toy,perch]).itemId).toBe(toy);
 const box=await open(page,w,390),before=await record(page),count=await page.evaluate(()=>window.furnitureChoiceWrites);
 const pair=await joinFurniturePair(box,toy,perch);
 await expect(pair.locator('[data-home-pair-item="'+toy+'"] [data-home-pair-actor]')).toHaveCount(2);
 await expect(pairAction(pair,'pair-garden')).toHaveCount(1);
 await expect(pairAction(pair,'pair-garden')).toHaveAttribute('data-home-furniture-guide',first.id);
 await expect(pairAction(pair,'pair-garden')).toHaveAttribute('data-home-furniture-place','komorebi');
 await expect(pairAction(pair,'pair-garden')).toHaveAttribute('data-home-furniture-observation','look');
 expect(await record(page)).toEqual(before);expect(await page.evaluate(()=>window.furnitureChoiceWrites)).toBe(count);
});
test('unsupported or unchosen toy garden is not offered',async({page})=>{
 const {w,first,second}=fixture(),toy='toy-mint-cozy',bath='bath-rose-cozy',perch='perch-mint-cozy';
 for(const item of [toy,bath,perch])equipped(w,item);
 w.decor.lifetimePoints=160;w.paused=true;w.settings.motion=false;
 w.encounters.crow.lastArrivalAt=NOW-60000;
 first.preference='探検';first.personality={curiosity:85,sociability:60,caution:20};
 second.preference='水浴び';second.personality={curiosity:45,sociability:35,caution:20};
 validateWorld(w);expect(homeFurnitureChoice(w,first,[bath,toy]).itemId).toBe(toy);
 const box=await open(page,w,390),before=await record(page),count=await page.evaluate(()=>window.furnitureChoiceWrites);
 const pair=await joinFurniturePair(box,bath,toy);
 await expect(pair.locator('[data-home-pair-item="'+toy+'"] [data-home-pair-actor]')).toHaveAttribute('data-home-pair-actor',first.id);
 await expect(pair.locator('[data-home-furniture-guide="'+first.id+'"]')).toHaveCount(0);
 await expect(pairAction(pair,'pair-garden')).toHaveCount(1);
 await expect(pairAction(pair,'pair-garden')).toHaveAttribute('data-home-furniture-guide',second.id);
 await expect(pairAction(pair,'pair-garden')).toHaveAttribute('data-home-furniture-observation','ripple');
 await pairAction(pair,'again').click();await pick(box,bath).click();await pick(box,perch).click();await pairAction(box,'pair').click();
 await expect(pair.locator('[data-home-pair-item="'+toy+'"]')).toHaveCount(0);
 expect(await record(page)).toEqual(before);expect(await page.evaluate(()=>window.furnitureChoiceWrites)).toBe(count);
});

function reunionFurnitureFixture(){
 const {w,first,second,bath,perch,toy}=fixture();
 // Use the actual six-resident independence rule, not a forged depart row.
 const fillers=Array.from({length:4},(_,i)=>createBird(w,{home:'resident',stage:'adult',name:'おるすばん'+i}));
 for(const b of fillers){
  b.needs.food=85;b.needs.energy=85;
  b.action={kind:'talk',target:null,startedTick:w.tick};
 }
 second.preference='水浴び';second.personality={curiosity:40,sociability:35,caution:50};
 expect(acceptIndependence(w,[second.id],economyToken(w),NOW).changed).toBe(true);
 expect(inviteIndependentFamily(w,second.id,economyToken(w)).ready).toBe(true);
 expect(second.home).toBe('visitor');expect(second.action.kind).toBe('visit');
 const ordinary=createBird(w,{home:'visitor',stage:'adult',name:second.name,color:second.color});
 ordinary.needs.food=85;ordinary.needs.energy=85;
 ordinary.action={kind:'visit',target:null,startedTick:w.tick};
 validateWorld(w);
 return {w,first,guest:second,ordinary,bath,perch,toy};
}
test('returning former resident is only eligible with a ready real resident anchor',()=>{
 const {w,first,guest,ordinary,bath,perch,toy}=reunionFurnitureFixture();
 const before=serializeWorld(w);
 expect(homeFurnitureOptions(w,guest)).toEqual([]);
 expect(homeFurnitureChoice(w,guest,[bath,perch])).toBeNull();
 expect(homeFurnitureChoice(w,ordinary,[bath,perch],first)).toBeNull();
 expect(homeFurnitureChoice(w,guest,[bath,perch],ordinary)).toBeNull();
 expect(homeFurnitureChoice(w,guest,[bath,perch],{...first})).toBeNull();
 expect(homeFurnitureChoice(w,{...guest},[bath,perch],first)).toBeNull();
 expect(homeFurnitureChoice(w,guest,[bath,perch],first)).toMatchObject({slot:'bath',itemId:bath,pose:'preen'});
 expect(homeFurnitureChoice(w,guest,[toy,perch],first)).toMatchObject({slot:'perch',itemId:perch,pose:'rest'});
 expect(serializeWorld(w)).toBe(before);
 const copy=structuredClone(w),resident=copy.birds.find(b=>b.id===first.id),visitor=copy.birds.find(b=>b.id===guest.id);
 visitor.needs.energy=30;
 expect(homeFurnitureChoice(copy,visitor,[bath,perch],resident)).toMatchObject({slot:null,pose:'rest'});
 visitor.needs.food=30;
 expect(homeFurnitureChoice(copy,visitor,[bath,perch],resident)).toBeNull();
 visitor.needs.food=85;visitor.action={kind:'visit',target:resident.id,startedTick:copy.tick};
 expect(homeFurnitureChoice(copy,visitor,[bath,perch],resident)).toBeNull();
 visitor.action={kind:'talk',target:null,startedTick:copy.tick};
 expect(homeFurnitureChoice(copy,visitor,[bath,perch],resident)).toBeNull();
 visitor.action={kind:'rest',target:null,startedTick:copy.tick};
 expect(homeFurnitureChoice(copy,visitor,[bath,perch],resident)).toMatchObject({slot:null});
 expect(dismissHomeFriend(copy,visitor.id,economyToken(copy),NOW).changed).toBe(true);
 expect(homeFurnitureChoice(copy,visitor,[bath,perch],resident)).toBeNull();
});
for(const width of [320,390])test('returning former resident actually chooses and takes turns without changing the save '+width,async({page},info)=>{
 test.setTimeout(90000);
 const {w,first,guest,ordinary,bath,perch,toy}=reunionFurnitureFixture();
 const box=await open(page,w,width),before=await record(page),writes=()=>page.evaluate(()=>window.furnitureChoiceWrites);
 const count=await writes();expect(before).toEqual(w);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const exact=async()=>{expect(await record(page)).toEqual(before);expect(await writes()).toBe(count);};
 await choose(box,bath,perch);
 const join=pairAction(box,'pair');
 await expect(join).toHaveCount(1);await expect(join).toContainText('あそびに 来た子');
 const key=JSON.parse(await join.getAttribute('data-home-furniture-peer'));
 expect(key).toContainEqual([guest.id,guest.bornTick,guest.stage,guest.home,guest.arrivedTick]);
 expect(key.flat()).not.toContain(ordinary.id);
 await join.evaluate(el=>{const old=el.dataset.homeFurniturePeer;el.dataset.homeFurniturePeer='stale';el.click();el.dataset.homeFurniturePeer=old;});
 await expect(box.locator('[data-home-furniture-pair]')).toHaveCount(0);
 await join.click();
 const pair=box.locator('[data-home-furniture-pair]'),a=pairActors(pair,first.id),b=pairActors(pair,guest.id);
 await expect(pair).toHaveAttribute('data-home-furniture-pair','water');
 await expect(pair.locator('[data-home-pair-water]')).toHaveAttribute('data-home-pair-water',bath);
 await expect(a).toHaveAttribute('data-home-pair-role','water');await expect(b).toHaveAttribute('data-home-pair-role','wait');
 await expect(pairActors(pair,ordinary.id)).toHaveCount(0);
 await expect(pairAction(pair,'pair-garden')).toHaveCount(0);
 // Even a forged garden command on a live, correctly keyed pair must not
 // turn a visiting former resident into a garden attendee or save a trip.
 await pairAction(pair,'pair-wait').evaluate((el,id)=>{
  const old=el.dataset.homeFurnitureAction;
  Object.assign(el.dataset,{homeFurnitureAction:'pair-garden',homeFurnitureGuide:id,homeFurniturePlace:'mizukagami',homeFurnitureObservation:'ripple'});
  el.click();el.dataset.homeFurnitureAction=old;
  for(const key of ['homeFurnitureGuide','homeFurniturePlace','homeFurnitureObservation'])delete el.dataset[key];
 },first.id);
 await expect(page.locator('.finch-garden')).toHaveCount(0);await exact();
 await pairAction(pair,'pair-wait').click();
 await expect(a).toHaveAttribute('data-home-pair-role','wait');await expect(b).toHaveAttribute('data-home-pair-role','water');
 expect(await b.evaluate(el=>el.getAnimations().length)).toBe(0);await exact();
 await pairAction(pair,'again').click();await pick(box,toy).click();await pick(box,perch).click();await join.click();
 await expect(pair).toHaveAttribute('data-home-furniture-pair','different');
 await expect(pair.locator('[data-home-pair-item="'+toy+'"] [data-home-pair-actor]')).toHaveAttribute('data-home-pair-actor',first.id);
 await expect(pair.locator('[data-home-pair-item="'+perch+'"] [data-home-pair-actor]')).toHaveAttribute('data-home-pair-actor',guest.id);
 const original=await b.getAttribute('data-home-pair-pose');
 await pair.locator('[data-home-furniture-watch="'+guest.id+'"]').click();
 await expect(b).not.toHaveAttribute('data-home-pair-pose',original);
 await expect(pairAction(pair,'pair-garden')).toHaveCount(0);
 expect(await pair.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 for(const btn of await pair.locator('button').all()){const size=await btn.boundingBox();expect(size.height).toBeGreaterThanOrEqual(44);expect(size.width).toBeGreaterThanOrEqual(44);}
 await info.attach('real-reunion-furniture',{body:await page.screenshot(),contentType:'image/png'});await exact();
 const tired=structuredClone(before);tired.birds.find(x=>x.id===guest.id).needs.energy=30;tired.revision++;
 validateWorld(tired);await record(page,tired);await expect(pair).toHaveCount(0);
 await openTalk(page);await choose(box,bath,perch);await join.click();
 await expect(pair).toHaveAttribute('data-home-furniture-pair','rest');
 await expect(b).toHaveAttribute('data-home-pair-role','rest');await expect(pairAction(pair,'pair-wait')).toHaveCount(0);
 await expect(pairAction(pair,'pair-garden')).toHaveCount(0);
 expect(await record(page)).toEqual(tired);expect(await writes()).toBe(count+1);
 const departed=structuredClone(tired);
 expect(dismissHomeFriend(departed,guest.id,economyToken(departed),NOW).changed).toBe(true);
 await record(page,departed);await expect(pair).toHaveCount(0);
 await openTalk(page);await choose(box,bath,perch);await expect(join).toHaveCount(0);
 expect(await record(page)).toEqual(departed);expect(await writes()).toBe(count+2);expect(errors).toEqual([]);
});


// An exact continuation of the comparison, not the autonomous noticed/trace
// scene or the shop practice. Each supported toy and both small widths use an
// actual chosen furnishing and show a different place/pose without a save.
const furnitureTapLabels={
 'toy-mint-cozy':['木の玉','ベル'],
 'toy-sky-cozy':['大きな実','小さな実'],
 'toy-rose-cozy':['あかい輪','きいろの輪','みどりの輪'],
 'toy-peach-cozy':['みどりの葉','きいろの葉']
};
const tapView=box=>box.locator('[data-home-furniture-tap]');
const tapSpot=(box,i)=>tapView(box).locator('[data-home-furniture-tap-spot="'+i+'"]');
const localState=page=>page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
for(const [toy,labels] of Object.entries(furnitureTapLabels))for(const width of [320,390])test('chosen toy has two meaningful replies '+toy+' '+width,async({page},info)=>{
 const {w,first,bath}=fixture();
 first.preference='探検';first.personality={curiosity:85,sociability:60,caution:20};
 equipped(w,toy);validateWorld(w);
 expect(homeFurnitureChoice(w,first,[bath,toy])).toMatchObject({slot:'toy',itemId:toy});
 const box=await open(page,w,width),before=await record(page),count=await page.evaluate(()=>window.furnitureChoiceWrites);
 await page.evaluate(({key,toy})=>localStorage.setItem(key,toy+'.1'),{key:'buncho.toy-seat.v1.'+w.worldId+'.'+first.id,toy});
 const local=await localState(page),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const result=await choose(box,bath,toy),follow=result.locator('[data-home-furniture-action=follow]');
 await expect(follow).toHaveAttribute('data-home-furniture-play','tap');
 await expect(follow).toHaveAttribute('data-home-furniture-destination',toy);
 await follow.click();const scene=tapView(box);
 await expect(scene).toHaveAttribute('data-home-furniture-tap',toy);
 await expect(scene).toHaveAttribute('data-home-furniture-tap-bird',first.id);
 await expect(scene).toHaveAttribute('data-tap-seat','0');
 await expect(tapSpot(box,0)).toBeFocused();
 await expect(scene.locator('[data-home-furniture-tap-spot]')).toHaveCount(labels.length);
 await expect(scene.locator('[data-tap-call-marker]').first()).toHaveText('コツン！');
 for(let i=0;i<labels.length;i++){
  const spot=tapSpot(box,i);await expect(spot).toContainText(labels[i]);
  const bounds=await spot.boundingBox();expect(bounds.height).toBeGreaterThanOrEqual(44);expect(bounds.width).toBeGreaterThanOrEqual(44);
 }
 expect(await scene.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 // Furniture mode never reuses autonomous/practice selectors or their trace.
 await expect(scene.locator('[data-tap-spot],[data-ring-spot],[data-last-seat]')).toHaveCount(0);
 await tapSpot(box,0).click();
 await expect(scene).toHaveAttribute('data-tap-phase','reply');
 await expect(scene).toHaveAttribute('data-tap-seat','0');
 await expect(scene.locator('[data-tap-pose]')).toHaveAttribute('data-tap-pose','preen');
 await expect(scene.locator('[role=status]')).toBeFocused();
 await expect(scene.locator('[role=status]')).toContainText('もういちど コツン');
 await tapSpot(box,'again').click();
 await expect(tapSpot(box,0)).toBeFocused();
 const target=labels.length-1;
 await tapSpot(box,target).click();
 await expect(scene).toHaveAttribute('data-tap-seat',String(target));
 await expect(scene.locator('[data-tap-pose]')).toHaveAttribute('data-tap-pose','right');
 await expect(scene.locator('[role=status]')).toContainText('そっちへ');
 expect(await scene.locator('[data-tap-pose]').evaluate(el=>el.getAnimations().length)).toBe(0);
 await info.attach('chosen-toy-reply',{body:await page.screenshot(),contentType:'image/png'});
 await box.locator('[data-home-furniture-action=tap-back]').click();
 await expect(result).toBeFocused();await expect(result.locator('[data-home-furniture-shown]')).toHaveCount(2);
 await expect(result.locator('[data-home-furniture-shown="'+toy+'"] [data-home-furniture-bird]')).toHaveAttribute('data-home-furniture-bird',first.id);
 await follow.click();await expect(scene).toBeVisible();
 await box.locator('[data-home-furniture-action=close]').click();await expect(scene).toHaveCount(0);
 await expect(openButton(box)).toBeVisible();
 expect(await record(page)).toEqual(before);expect(await page.evaluate(()=>window.furnitureChoiceWrites)).toBe(count);
 expect(await localState(page)).toEqual(local);expect(errors).toEqual([]);
});
test('chosen toy respects a quiet reply and rejects stale or forged operations',async({page})=>{
 const {w,first,bath}=fixture(),toy='toy-mint-cozy',replacement='toy-lemon-cozy';
 first.preference='静かな枝';first.personality={curiosity:75,sociability:60,caution:20};
 equipped(w,toy);validateWorld(w);
 expect(homeFurnitureChoice(w,first,[bath,toy])).toMatchObject({slot:'toy',itemId:toy});
 const box=await open(page,w,390),before=await record(page),count=await page.evaluate(()=>window.furnitureChoiceWrites),local=await localState(page);
 const result=await choose(box,bath,toy),follow=result.locator('[data-home-furniture-action=follow]');
 await follow.click();const scene=tapView(box);
 await expect(scene).toHaveAttribute('data-tap-seat','1');
 for(const [attr,value] of [['data-home-furniture-tap-spot',''],['data-home-furniture-tap-spot','99'],['data-home-furniture-tap-spot','again'],['data-home-furniture-destination',replacement]]){
  await tapSpot(box,0).evaluate((el,{attr,value})=>{const old=el.getAttribute(attr);el.setAttribute(attr,value);el.click();el.setAttribute(attr,old);},{attr,value});
  await expect(scene).toHaveAttribute('data-tap-phase','call');
 }
 for(const [attr,value] of [['data-tap-seat','0'],['data-tap-phase','reply'],['data-home-furniture-tap-bird','other']]){
  await tapSpot(box,0).evaluate((el,{attr,value})=>{const scene=el.closest('[data-home-furniture-tap]'),old=scene.getAttribute(attr);scene.setAttribute(attr,value);el.click();scene.setAttribute(attr,old);},{attr,value});
  await expect(scene).toHaveAttribute('data-tap-phase','call');
 }
 await tapSpot(box,0).evaluate(el=>{const key=el.closest('[data-home-furniture-key]'),old=key.dataset.homeFurnitureKey;key.dataset.homeFurnitureKey='stale';el.click();key.dataset.homeFurnitureKey=old;});
 await expect(scene).toHaveAttribute('data-tap-phase','call');
 await tapSpot(box,0).click();
 await expect(scene).toHaveAttribute('data-tap-seat','1');
 await expect(scene.locator('[role=status]')).toContainText('ここから こてん');
 expect(await scene.locator('[data-tap-pose]').evaluate(el=>el.style.width)).toBe('35px');
 expect(await record(page)).toEqual(before);expect(await page.evaluate(()=>window.furnitureChoiceWrites)).toBe(count);
 expect(await localState(page)).toEqual(local);
 // A changed actual furnishing invalidates the old turn, not just the label.
 const newer=structuredClone(w);newer.birds[0].preference='探検';equipped(newer,replacement);newer.revision++;
 validateWorld(newer);await record(page,newer);
 await expect(scene).toHaveCount(0);const newCount=await page.evaluate(()=>window.furnitureChoiceWrites);
 await openTalk(page);await expect(openButton(box)).toBeEnabled();await choose(box,bath,replacement);
 await expect(box.locator('[data-home-furniture-result=toy]')).toBeVisible();
 const nextFollow=box.locator('[data-home-furniture-action=follow]');
 await expect(nextFollow).toHaveAttribute('data-home-furniture-play','observation');
 await expect(nextFollow).toHaveAttribute('data-home-furniture-destination',replacement);
 await expect(box.locator('[data-home-furniture-play=tap]')).toHaveCount(0);
 expect(await record(page)).toEqual(newer);expect(await page.evaluate(()=>window.furnitureChoiceWrites)).toBe(newCount);
});

// Exact object part, physical pose, visible photo focus, read-only save.
// These eight cases use actual equipped IDs, not a synthetic DOM-only button.
const observationCases={
 'toy-lemon-cozy':{file:'flower-mobile-v7.webp',choices:['flower','bead'],poses:['right','right'],seats:['near','lower']},
 'toy-lavender-cozy':{file:'loops-mobile-v7.webp',choices:['hole','whole'],poses:['right','right'],seats:['lower','side']},
 'toy-cream-cozy':{file:'blocks-mobile-v7.webp',choices:['corner','grain'],poses:['right','right'],seats:['near','lower']},
 'toy-aqua-cozy':{file:'rattan-mobile-v7.webp',choices:['weave','two'],poses:['right','right'],seats:['near','lower']}
};
for(const [toy,plan] of Object.entries(observationCases))for(const width of [320,390])test('actual chosen toy parts '+toy+' '+width,async({page},info)=>{
 const {w,first,bath}=fixture();
 first.preference='探検';first.personality={curiosity:85,sociability:60,caution:20};
 equipped(w,toy);validateWorld(w);
 expect(homeFurnitureChoice(w,first,[bath,toy])).toMatchObject({slot:'toy',itemId:toy});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const failed=width===390;
 if(failed)await page.route('**/'+plan.file,route=>route.fulfill({status:404,body:'Synthetic unavailable photo'}));
 const box=await open(page,w,width),before=await record(page),count=await page.evaluate(()=>window.furnitureChoiceWrites),local=await localState(page);
 const result=await choose(box,bath,toy),follow=result.locator('[data-home-furniture-action=follow]');
 await expect(follow).toHaveAttribute('data-home-furniture-play','observation');
 await expect(follow).toHaveAttribute('data-home-furniture-destination',toy);
 await follow.click();
 const scene=box.locator('[data-toy-observation][data-observation-source=furniture]'),pose=scene.locator('[data-observation-pose]'),status=scene.locator('[role=status]');
 const image=scene.locator('svg > image[href$="'+plan.file+'"]').last();
 await expect(scene).toHaveAttribute('data-toy-observation',toy);await expect(status).toBeFocused();
 await expect(image).toHaveAttribute('data-photo-image',failed?'failed':'ready');
 const choices=scene.locator('[data-observation-choice]');await expect(choices).toHaveCount(2);
 for(const id of plan.choices){
  const btn=scene.locator('[data-observation-choice="'+id+'"]');
  await btn.scrollIntoViewIfNeeded();const bounds=await btn.boundingBox();
  expect(bounds.height).toBeGreaterThanOrEqual(44);expect(bounds.width).toBeGreaterThanOrEqual(44);
 }
 const initial=await status.innerText();
 await choices.first().evaluate(el=>{const old=el.dataset.observationChoice;el.dataset.observationChoice='forged';el.click();el.dataset.observationChoice=old;});
 await expect(status).toHaveText(initial);
 await choices.first().evaluate(el=>{const scene=el.closest('[data-toy-observation]'),old=scene.dataset.observationKey;scene.dataset.observationKey='stale';el.click();scene.dataset.observationKey=old;});
 await expect(status).toHaveText(initial);
 const responses=[];
 for(let i=0;i<2;i++){
  const btn=scene.locator('[data-observation-choice="'+plan.choices[i]+'"]');
  await btn.focus();await btn.press('Enter');
  await expect(pose).toHaveAttribute('data-observation-pose',plan.poses[i]);
  await expect(pose).toHaveAttribute('data-observation-seat',plan.seats[i]);
  await expect(btn).toHaveAttribute('aria-pressed','true');
  await expect(status).toBeFocused();
  await expect(image).toHaveAttribute('data-photo-image',failed?'failed':'ready');
  await expect(scene.locator('[data-observation-focus]')).toHaveCount(1);
  await expect(scene.locator('[data-observation-focus]')).toHaveJSProperty('tagName','ellipse');
  const photo=scene.locator('svg > g[data-photo-active]');
  await expect(photo).toHaveAttribute('display',failed?'none':'inline');
  const seen=await pose.evaluate(el=>{
   const panel=el.parentElement.getBoundingClientRect(),bird=el.getBoundingClientRect();
   return [(bird.x+bird.width/2-panel.x)/panel.width,(bird.y+bird.height*.76-panel.y)/panel.height];
  });
  const expected=toy==='toy-lavender-cozy'?(i===0?[.34,.83]:[.30,.64]):(i===0?[.39,.48]:[toy==='toy-aqua-cozy'?.37:.40,.80]);
  expect(seen[0]).toBeCloseTo(expected[0],2);
  expect(seen[1]).toBeCloseTo(expected[1],2);
  expect(await status.innerText()).toContain(first.name);
  responses.push(await status.innerText());
  expect(await scene.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  expect(await pose.evaluate(el=>el.getAnimations().length)).toBe(0);
 }
 expect(responses[0]).not.toBe(responses[1]);await info.attach('observation-'+toy+'-'+width,{body:await page.screenshot(),contentType:'image/png'});
 await scene.locator('[data-home-furniture-action=observe-back]').click();await expect(result).toBeFocused();await expect(scene).toHaveCount(0);
 await follow.click();await expect(scene).toBeVisible();
 await box.locator('[data-home-furniture-action=close]').click();await expect(scene).toHaveCount(0);
 expect(await record(page)).toEqual(before);expect(await page.evaluate(()=>window.furnitureChoiceWrites)).toBe(count);
 expect(await localState(page)).toEqual(local);expect(errors).toEqual([]);
});
test('actual noticed cautious toy observation stays distant and does not survive a view or save change',async({page})=>{
 const {w,second}=fixture(),toy='toy-lemon-cozy';
 second.personality={curiosity:20,sociability:30,caution:90};second.preference='静かな枝';
 equipped(w,toy);validateWorld(w);
 await open(page,w,390);await page.locator('#game-sheet-close').click();
 const bird=page.locator('.game-room-bird[data-bird-id="'+second.id+'"]');
 await expect(bird).toHaveAttribute('data-home-toy-look','watch');
 await bird.click();
 const notice=page.locator('[data-home-toy-invitation]'),start=notice.locator('[data-notice-observation=open]'),scene=notice.locator('[data-toy-observation]');
 await expect(start).toBeVisible();
 const before=await record(page),count=await page.evaluate(()=>window.furnitureChoiceWrites),local=await localState(page);
 await start.click();await expect(scene).toHaveAttribute('data-observation-source','noticed');
 for(const [choice,pose] of [['flower','right'],['bead','rest']]){
  await scene.locator('[data-observation-choice="'+choice+'"]').click();
  await expect(scene.locator('[data-observation-pose]')).toHaveAttribute('data-observation-seat','perch');
  await expect(scene.locator('[data-observation-pose]')).toHaveAttribute('data-observation-pose',pose);
 }
 await scene.locator('[data-notice-observation=close]').click();await expect(start).toBeVisible();
 await start.click();await page.locator('#game-sheet-close').click();await bird.click();
 await expect(start).toBeVisible();await expect(scene).toHaveCount(0);
 expect(await record(page)).toEqual(before);expect(await page.evaluate(()=>window.furnitureChoiceWrites)).toBe(count);
 expect(await localState(page)).toEqual(local);
 await start.click();
 const after=structuredClone(w);equipped(after,'toy-sky-cozy');after.revision++;validateWorld(after);await record(page,after);
 await expect(scene).toHaveCount(0);await expect(start).toHaveCount(0);
 expect(await record(page)).toEqual(after);
});

for(const [toy,plan] of Object.entries(observationCases))for(const noticed of [false,true])
test('actual fitted toy remains readable across five clock updates '+toy+' '+(noticed?'noticed':'furniture'),async({page})=>{
 const {advanceObservedWorld}=await import('../../src/away-session.js');
 const {syncCollectionEndings}=await import('../../src/collection-endings.js');
 const {w,first,second,bath}=fixture();
 first.preference='探検';first.personality={curiosity:85,sociability:60,caution:20};
 second.preference='静かな枝';second.personality={curiosity:20,sociability:30,caution:90};
 equipped(w,toy);w.paused=false;validateWorld(w);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 if(noticed)await page.route('**/'+plan.file,r=>r.fulfill({status:404,body:''}));
 const box=await open(page,w,noticed?390:320);
 if(noticed){
   await page.locator('#game-sheet-close').click();
   const bird=page.locator('.game-room-bird[data-bird-id="'+second.id+'"]');
   await expect(bird).toHaveAttribute('data-home-toy-look','watch');
   await bird.click();await page.locator('[data-notice-observation=open]').click();
 }else{
   const result=await choose(box,bath,toy);
   await result.locator('[data-home-furniture-action=follow]').click();
 }
 const scene=page.locator('[data-toy-observation]'),status=scene.locator('[role=status]');
 const part=i=>scene.locator('[data-observation-choice="'+plan.choices[i]+'"]');
 await part(0).click();
 const firstLine=await status.innerText(),expected=await record(page);
 expect(expected).toEqual(w);
 for(let i=1;i<=5;i++){
  const instant=NOW+i*3000,old=await scene.getAttribute('data-observation-key');
  const revision=expected.revision;
  advanceObservedWorld(expected,instant,{active:true,observedAt:instant});syncCollectionEndings(expected);
  expect(expected.revision).toBeGreaterThan(revision);
  await page.evaluate(now=>{Date.now=()=>now;const bc=new BroadcastChannel('buncho-garden-updates');bc.postMessage('refresh');bc.close()},instant);
  await expect.poll(()=>record(page)).toEqual(expected);
  await expect(scene).toHaveAttribute('data-toy-observation',toy);
  await expect(scene).not.toHaveAttribute('data-observation-key',old);
  await expect(part(0)).toHaveAttribute('aria-pressed','true');
  expect(await status.innerText()).toBe(firstLine);
 }
 await part(1).press('Enter');await expect(part(1)).toHaveAttribute('aria-pressed','true');
 expect(await status.innerText()).not.toBe(firstLine);
 expect(await record(page)).toEqual(expected);
 const next=structuredClone(expected);equipped(next,'toy-sky-cozy');next.revision++;validateWorld(next);
 await record(page,next);
 await page.evaluate(()=>{const bc=new BroadcastChannel('buncho-garden-updates');bc.postMessage('refresh');bc.close()});
 await expect(scene).toHaveCount(0);
 expect(await record(page)).toEqual(next);
 expect(errors).toEqual([]);
});
