import {test,expect} from '@playwright/test';
import {validateWorld,createWorld,createBird,renameBird,feedBird,advanceTo,homeReunion,inviteHomeReunion,economyToken} from '../../src/engine.js';
import {encounterSystem} from '../../src/encounters.js';
import {lifeStatus} from '../../src/life-care.js';
import {acknowledgeAway} from '../../src/away-reports.js';
import {COLOR_PLAY_NOW as NOW} from '../fixtures/color-play.js';
const GUIDE_KEY='buncho.first-care-guide.v1';
const state=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),GUIDE_KEY);
async function ready(page){await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');}
async function saveWorld(page,w){
 return page.evaluate(w=>new Promise((resolve,reject)=>{
  const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('world');
  q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,tx=db.transaction('world',w?'readwrite':'readonly'),s=tx.objectStore('world'),row=w?s.put(w,'current'):s.get('current');tx.oncomplete=()=>{resolve(row.result);db.close();};tx.onerror=()=>reject(tx.error);};
 }),w);
}
async function start(page, gap){
 await page.setViewportSize({width:375,height:667});
 await page.addInitScript(now=>{ Date.now=()=>now;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false})); },NOW+gap);
 await page.goto('');
 const w=createWorld(NOW);
 await saveWorld(page,w);await page.goto('game/');await ready(page);return w;
}
test('a saved meal appears once, with its own date and safely displayed bird name',async({page},info)=>{
 await page.setViewportSize({width:320,height:568});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));},NOW+86400000);
 await page.goto('');
 const w=createWorld(NOW);
 renameBird(w,'b1','<b>おもち</b>');
 expect(feedBird(w,'b1',NOW).changed).toBe(true);
 await saveWorld(page,w);await page.goto('game/');await ready(page);
 const note=page.locator('.game-return-memory');
 await expect(note).toBeVisible();
 const letter=page.locator('.game-welcome');
 await expect.poll(()=>letter.locator('.game-letter-portrait img').evaluate(el=>el.naturalWidth)).toBeGreaterThan(0);
 const rect=await letter.boundingBox();
 const bird=page.locator('button.game-room-bird.is-selected');
 const perch=await bird.boundingBox();
 expect(rect.y+rect.height<=perch.y||rect.y>=perch.y+perch.height).toBe(true);
 expect(rect.y).toBeGreaterThanOrEqual(48);
 await info.attach('one-bird-letter',{body:await page.screenshot(),contentType:'image/png'});
 expect(rect.y+rect.height).toBeLessThanOrEqual(568);
 expect(await letter.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1)).toBe(true);
 await expect(page.locator('#game-welcome-close')).toBeInViewport();
 const handle=page.locator('.game-scene-controls-toggle');
 if(await handle.isVisible()){
  const h=await handle.boundingBox();
  expect(h.x+h.width<=rect.x||rect.x+rect.width<=h.x||h.y+h.height<=rect.y||rect.y+rect.height<=h.y).toBe(true);
 }
 await expect(note.locator('time')).toHaveText('きのうのこと');
 await expect(note).toContainText('<b>おもち</b>「ごはん、ありがとう。ぴっ♪」');
 await expect(note.locator('b')).toHaveCount(0);
 await expect(page.locator('[data-reunion="first"]')).toBeVisible();
 if(await handle.getAttribute('aria-expanded')==='false')await handle.click();
 const menu=page.locator('[data-game-open-menu]');
 await expect(menu).toBeVisible();
 const raised=await letter.boundingBox(),dock=await menu.boundingBox();
 expect(raised.y+raised.height).toBeLessThanOrEqual(dock.y);
 await menu.click();
 await expect(page.locator('.game-secondary-menu')).toHaveAttribute('open','');
 await expect(letter).toBeHidden();
 await page.locator('[data-game-close-menu]').click();
 await expect(letter).toBeVisible();
 await handle.click();
 const reports=page.locator('.game-away-fold');
 await expect(reports.locator('ul')).toBeHidden();
 await reports.locator('summary').click();
 await expect(reports.locator('li').first()).toBeVisible();
 await reports.locator('summary').click();
 await page.locator('#game-welcome-close').click();
 await expect(note).toHaveCount(0);
 await page.reload();await ready(page);await expect(note).toHaveCount(0);
});
test('two birds keep their upper perch and the note stays below them',async({page},info)=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));},NOW+35*60000);
 await page.goto('');
 const w=createWorld(NOW);
 w.settings.motion=false;
 createBird(w,{home:'resident',stage:'adult',name:'こゆき'});
 await saveWorld(page,w);await page.goto('game/');await ready(page);
 const letter=page.locator('.game-welcome'),birds=page.locator('button.game-room-bird');
 await expect(letter).toBeVisible();
 expect(await birds.count()).toBeGreaterThanOrEqual(2);
 const rect=await letter.boundingBox();
 expect(rect.y).toBeGreaterThan(844/2);
 for(const b of (await birds.all()).slice(0,2)){
   const perch=await b.boundingBox();
   expect(rect.y).toBeGreaterThan(perch.y+perch.height);
 }
 await info.attach('two-bird-letter',{body:await page.screenshot(),contentType:'image/png'});
 await page.locator('#game-welcome-close').click();
 await expect(letter).toHaveCount(0);
});
test('a missed first guest can be invited from the return card once',async({page})=>{
 const w=await start(page,86400000);
 const invite=page.locator('[data-reunion="first"]');
 await expect(invite).toBeVisible();
 await invite.click();
 await expect(invite).toHaveCount(0);
 const saved=await saveWorld(page);validateWorld(saved);
 expect(saved.birds.filter(b=>b.home==='visitor').map(b=>b.id)).toEqual(['b2']);
 expect(saved.worldId).toBe(w.worldId);
});
test('time confirmation is durable without a silent family loss',async({page})=>{
 const w=await start(page,61*86400000);
 const clock=page.locator('.game-family-clock');
 await expect(clock).toBeVisible();
 const held=await saveWorld(page);validateWorld(held);
 expect(held.tick).toBe(w.tick);
 await page.reload();await ready(page);
 await expect(clock).toBeVisible();
 await clock.getByRole('button',{name:'日付をたしかめたよ'}).click();
 await expect(clock).toHaveCount(0);
 const confirmed=await saveWorld(page);validateWorld(confirmed);
 expect(confirmed.tick).toBe(w.tick);
 expect(confirmed.birds[0].id).toBe(w.birds[0].id);
 expect(confirmed.birds[0].home).toBe('resident');
});

test('a 45-second visitor can invite the same guest and choose to live together without waiting for a tick',async({page})=>{
 const day=86400000,t=NOW+day;
 await page.setViewportSize({width:375,height:667});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));},t+day);
 await page.goto('');
 const w=createWorld(NOW);advanceTo(w,NOW+45000);advanceTo(w,t);
 const offer=homeReunion(w,t);
 expect(inviteHomeReunion(w,offer.id,economyToken(w),t).changed).toBe(true);
 advanceTo(w,t+45000);validateWorld(w);await saveWorld(page,w);
 await page.goto('game/');await ready(page);
 await page.locator('[data-reunion="b2"]').click();
 const profile=page.locator('[data-reunion-profile]');
 await expect(profile).toBeVisible();
 await profile.click();
 const guest=await saveWorld(page);
 expect(guest.birds.find(b=>b.id==='b2').home).toBe('visitor');
 await page.locator('[data-game-action="adopt"]').click();
 await expect.poll(async()=>(await saveWorld(page)).birds.find(b=>b.id==='b2').home).toBe('resident');
 const home=await saveWorld(page);validateWorld(home);
 expect(home.birds.filter(b=>b.id==='b2')).toHaveLength(1);
 expect(home.tick).toBe(guest.tick);
});


// Returning must expose both the bird and the controls, not trade one
// for the letter. These are real saved-return fixtures with frozen time.
test.describe('touch return options',()=>{
 test.use({hasTouch:true});
for(const [width,height,adults,young,guests,font,notice] of [
 [320,568,1,0,0,16,false],[320,568,1,0,0,32,false],[390,844,1,0,0,32,false],
 [320,568,4,0,2,32,false],[390,844,7,3,6,16,true],[320,501,7,3,6,32,true],
 [568,320,4,3,2,32,true],[320,230,4,3,2,32,true]
])test(`optional return letter leaves the family and every route reachable ${width}×${height}, ${adults}+${young}+${guests}, ${font}px`,async({page},info)=>{
 const from=NOW-35*60000;
 const w=createWorld(from,708),self=w.birds[0];
 if(adults>1){
  renameBird(w,self.id,'ながいなまえのことりさん');
  const other=createBird(w,{home:'resident',stage:'adult',sex:self.sex==='female'?'male':'female',name:self.name});
  for(let i=2;i<adults;i++)createBird(w,{home:'resident',stage:'adult',name:'ことり'+(i+1)});
  for(let i=0;i<young;i++)createBird(w,{home:'resident',stage:i%2?'egg':'chick',name:'こども'+(i+1),parents:[self.id,other.id],generation:1});
 }
 for(const e of encounterSystem.catalog.slice(0,guests)){
  w.encounters.discoveries.push({id:e.id,firstTick:0,lastTick:0,visits:10,instanceId:w.encounters.nextId++});encounterSystem.inviteCage(w,e.id,economyToken(w));
 }
 w.settings.motion=false;w.settings.careSound=false;
 if(notice)lifeStatus(w,self.id).condition={kind:'injury',sinceAt:from,deadlineAt:from+86400000};
 expect(feedBird(w,self.id,from).changed).toBe(true);validateWorld(w);
 await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},NOW);
 await page.goto('');await saveWorld(page,w);await page.goto('game/');await ready(page);
 const letter=page.locator('.game-welcome'),toggle=page.locator('.game-scene-controls-toggle');
 await expect(letter).toHaveCount(1);
 if(width===568)await page.addStyleTag({content:'body[data-world="buncho"] .game-app .game-main > .game-welcome{--letter-safe-left:50px;--letter-safe-right:40px;--letter-safe-top:10px;--letter-safe-bottom:10px}'});
 if(font===32)await page.evaluate(()=>{document.documentElement.style.fontSize='32px';window.dispatchEvent(new Event('resize'));});
 const before=await saveWorld(page);validateWorld(before);
 const open=async(value)=>{if((await toggle.getAttribute('aria-expanded')==='true')!==value)await toggle.click();await expect(toggle).toHaveAttribute('aria-expanded',String(value));};
 const inspect=async(value)=>{
  await open(value);
  await expect.poll(()=>page.evaluate(async()=>{
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   const visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
   const qs=s=>[...document.querySelectorAll(s)].filter(visible);
   const note=document.querySelector('.game-welcome'),r=note.getBoundingClientRect(),fail=[];
   if(note.hasAttribute('data-welcome-reading'))fail.push('unexpected full reading view');
   if(innerWidth===568&&visible(note)&&(r.left<49||r.right>innerWidth-39||r.top<9||r.bottom>innerHeight-9))fail.push('safe area');
   const overlap=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
   const actors=qs('.game-room-bird,.game-home-role,.finch-cage-guest>span,.game-nestling .game-sprite');
   const controls=qs('.game-scene-toolbar button:not(:disabled),.game-field-nav button,.game-bottom-dock button,.game-scene-controls-toggle,.game-main>.game-heading button,.game-world-exit,.life-game-notice button');
   for(const el of [...actors,...controls])if(visible(note)&&overlap(el.getBoundingClientRect(),r)>1)fail.push('letter covers '+(el.dataset.birdId||el.dataset.cageGuest||el.id||el.textContent));
   for(const el of [...qs('.game-room-bird:not(.game-nestling)'),...controls,...qs('.game-welcome button,.game-welcome summary')]){
    const b=el.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
    if(!el.contains(document.elementFromPoint(x,y)))fail.push('center blocked '+(el.dataset.birdId||el.dataset.cageGuest||el.id||el.textContent));
    if(el.closest('.game-welcome')&&(b.width<44||b.height<44||b.x<0||b.right>innerWidth||b.y<0||b.bottom>innerHeight))fail.push('letter action bounds '+el.id);
   }
   for(const el of qs('.game-nestling .game-sprite')){const b=el.getBoundingClientRect();if(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('.game-welcome'))fail.push('nest blocked');}
   if(!visible(note)&&!note.hasAttribute('data-welcome-no-space'))fail.push('unreachable note');
   return fail;
  }),{timeout:5000,message:'No return letter covers any bird, nest, label or exposed control'}).toEqual([]);
 };
 await inspect(false);await inspect(true);
 // Opening a care sheet is not a reading acknowledgement.
 const bird=page.locator('.game-room[data-field="home"] button[data-game-scene-select]').first();
 const id=await bird.getAttribute('data-bird-id');await bird.tap();
 await expect(page.locator('.game-care-pet-bird')).toHaveAttribute('data-care-bird-id',id);await page.locator('#game-sheet-close').tap();
 await inspect(true);expect(await saveWorld(page)).toEqual(before);
 // Keep the unread letter through rotation and back.
 if(font===32){await page.setViewportSize({width:390,height:844});await inspect(true);await page.setViewportSize({width,height});await inspect(true);}
 await info.attach('return-clearance',{body:await page.screenshot(),contentType:'image/png'});
 const read=page.locator('#game-welcome-read'),summary=page.locator('#game-away-summary'),close=page.locator('#game-welcome-close');
 if(await letter.getAttribute('data-welcome-no-space')!==null){await page.locator('#game-nav-open').tap();await page.locator('.game-menu-letter').tap();}
 else if(await read.isVisible())await read.tap();
 // Full automatic letters can directly expand the existing report list.
 await summary.tap();
 await expect(letter).toHaveAttribute('data-welcome-reading','');
 const last=letter.locator('.game-away-reports li').last();
 await expect(last).toBeVisible();await last.scrollIntoViewIfNeeded();
 const assertTarget=async(target)=>{const rect=await target.boundingBox();expect(rect.width).toBeGreaterThanOrEqual(44);expect(rect.height).toBeGreaterThanOrEqual(44);expect(rect.y).toBeGreaterThanOrEqual(0);expect(rect.y+rect.height).toBeLessThanOrEqual(height+1);expect(await target.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})).toBe(true);};
 await assertTarget(close);
 if(width===568){const r=await letter.boundingBox();expect(r.x).toBeGreaterThanOrEqual(49);expect(r.x+r.width).toBeLessThanOrEqual(width-39);expect(r.y).toBeGreaterThanOrEqual(9);expect(r.y+r.height).toBeLessThanOrEqual(height-9);}
 const invite=letter.locator('[data-reunion]');if(await invite.isVisible())await assertTarget(invite);
 await info.attach('return-reading',{body:await page.screenshot(),contentType:'image/png'});
 expect(await saveWorld(page)).toEqual(before);
 // Reloading an unread letter changes neither its data nor its unread status.
 await page.reload();await ready(page);await expect(letter).toHaveCount(1);expect(await saveWorld(page)).toEqual(before);
 if(await letter.getAttribute('data-welcome-no-space')!==null){await open(true);await page.locator('#game-nav-open').tap();await page.locator('.game-menu-letter').tap();}
 else if(!await close.isVisible())await read.tap();
 await close.tap();await expect(letter).toHaveCount(0);
 const after=await saveWorld(page);expect(after.offlineSummary).toBeNull();expect(after.away.readDay).toBe(before.away.lastDay);expect(after.revision).toBe(before.revision+1);
 expect({...after,offlineSummary:before.offlineSummary,away:{...after.away,readDay:before.away.readDay},revision:before.revision}).toEqual(before);
 await page.reload();await ready(page);await expect(letter).toHaveCount(0);
});

test('a large-text compact return can invite the exact same first visitor without a second award',async({page},info)=>{
 await start(page,86400000);await page.setViewportSize({width:320,height:568});await page.emulateMedia({reducedMotion:'reduce'});
 await page.evaluate(()=>{document.documentElement.style.fontSize='32px';window.dispatchEvent(new Event('resize'));});
 const letter=page.locator('.game-welcome'),read=page.locator('#game-welcome-read');
 await expect(read).toBeVisible();const before=await saveWorld(page);await read.tap();
 await expect(letter).toHaveAttribute('data-welcome-reading','');
 const invite=letter.locator('[data-reunion="first"]');await expect(invite).toBeInViewport({ratio:1});
 const close=page.locator('#game-welcome-close');await expect(close).toBeInViewport({ratio:1});
 expect(await saveWorld(page)).toEqual(before);
 await page.screenshot({path:info.outputPath('large-text-compact-letter.png')});
 const expected=structuredClone(before),offer=homeReunion(expected,NOW+86400000);
 expect(offer.id).toBe('first');
 expect(inviteHomeReunion(expected,offer.id,economyToken(expected),NOW+86400000).changed).toBe(true);
 expected.offlineSummary=null;acknowledgeAway(expected,expected.away.reports.at(-1)?.day??null);validateWorld(expected);
 await invite.tap();await expect(letter).toHaveCount(0);
 expect(await saveWorld(page)).toEqual(expected);
 await page.reload();await ready(page);await expect(letter).toHaveCount(0);
 expect(await saveWorld(page)).toEqual(expected);
});

test('an unread letter stays out of living bird motion; reading and resizing do not spend the save',async({page})=>{
 const from=NOW-35*60000,w=createWorld(from,708);w.settings.motion=true;w.settings.careSound=false;w.birds[0].action.kind='rest';w.birds[0].action.target=null;validateWorld(w);
 await page.setViewportSize({width:320,height:568});await page.emulateMedia({reducedMotion:'no-preference'});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},NOW);
 await page.goto('');await saveWorld(page,w);await page.goto('game/');await ready(page);
 const before=await saveWorld(page),toggle=page.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();
 await expect(page.locator('.game-welcome')).toBeVisible();
 // Sample actual painted bird motion, rather than asserting only a static CSS box.
 const measured=await page.evaluate(()=>new Promise(resolve=>{
  const begin=performance.now(),seen=new Set();let blocked=false,frames=0;
  const sample=()=>{const letter=document.querySelector('.game-welcome'),bird=document.querySelector('.game-room-bird[data-bird-id=b1]');
   if(letter&&bird){const a=letter.getBoundingClientRect(),b=bird.getBoundingClientRect();
    if(a.width&&a.height&&Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top))>1)blocked=true;
    if(bird.dataset.homeAutonomy)seen.add(bird.dataset.homeAutonomy);
    frames++;
   }
   if(performance.now()-begin>=6500)return resolve({blocked,seen:[...seen],frames});requestAnimationFrame(sample);
  };sample();
 }));
 expect(measured.frames).toBeGreaterThan(60);expect(measured.seen.length).toBeGreaterThan(0);expect(measured.blocked).toBe(false);
 await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:390,height:844});
 await expect(page.locator('.game-welcome')).toHaveCount(1);expect(await saveWorld(page)).toEqual(before);
});

});
