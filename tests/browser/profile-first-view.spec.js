import {test,expect} from '@playwright/test';
import {createWorld,createBird,renameBird,bumpRevision,validateWorld} from '../../src/engine.js';
import {legacyNaming,suggestLegacyNumberedNames} from '../../src/bird-names.js';
import {gameCardSeed} from '../../src/diary-paper.js';
import {makeStudioTemplate,validateStudioState} from '../../src/studio.js';

test.use({hasTouch:true});
const NOW=Date.UTC(2026,11,17,9);
const profile=page=>page.locator('.game-profile-card-screen'),nameField=page=>profile(page).locator('#game-name');
async function saved(page,w){return page.evaluate(value=>new Promise((resolve,reject)=>{
 const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('world');q.onerror=()=>reject(q.error);
 q.onsuccess=()=>{const db=q.result,t=db.transaction('world',value?'readwrite':'readonly'),s=t.objectStore('world'),r=value?s.put(value,'current'):s.get('current');t.oncomplete=()=>{db.close();resolve(r.result)};t.onerror=t.onabort=()=>reject(t.error)};
}),w);}
function fixture(count){
 const w=createWorld(NOW,309);w.paused=true;w.settings.motion=false;w.settings.careSound=false;renameBird(w,w.birds[0].id,'おもち');
 for(let i=1;i<count;i++)createBird(w,{name:i===1?'おもち':['こむぎ','あずき','しらたま','はな'][i-2],home:'resident',color:i===1?'sakura':'white'});
 w.economy.gold=137;w.economy.lifetimeGold=211;return validateWorld(w);
}
async function start(page,width,height,font,w){
 await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(n=>{Date.now=()=>n;localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho-game-device-choice-v1','continue');localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},NOW);
 await page.goto('');await saved(page,w);await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(font===32)await page.addStyleTag({content:'html{font-size:32px!important}'});
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').tap();
 await page.locator('.game-scene-controls-toggle').tap();await page.locator('#game-nav-open').tap();await page.locator('#game-menu-profile').tap();
 await expect(profile(page)).toBeVisible();expect(await saved(page)).toEqual(w);
}
async function initialHit(el){
 await expect(el).toBeInViewport({ratio:1});
 const g=await el.evaluate(e=>{const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {width:r.width,height:r.height,hit:hit===e||e.contains(hit)}});
 expect(g.width).toBeGreaterThanOrEqual(44);expect(g.height).toBeGreaterThanOrEqual(44);expect(g.hit).toBe(true);
}
for(const [width,height,font,count] of [[320,568,16,1],[320,568,16,6],[320,568,32,1],[320,568,32,6],[390,844,16,6],[390,844,32,6],[1440,900,16,6]])test(`name and the bird's real actions are in the first view ${width}x${height} text ${font} household ${count}`,async({page},info)=>{
 const w=fixture(count);await start(page,width,height,font,w);
 const p=profile(page),portrait=p.locator('.game-profile-portrait'),title=p.locator('.game-profile-heading h3');
 await expect(portrait).toBeInViewport({ratio:1});await expect(title).toBeInViewport({ratio:1});await expect(title).toHaveText('おもち');
 await expect(portrait.locator('img').first()).toBeVisible();
 // Keep the previously approved two-column face-visible portrait geometry.
 const placement=await p.locator('.game-profile-heading').evaluate(h=>{
  const portrait=h.querySelector('.game-profile-portrait'),b=portrait.getBoundingClientRect(),r=h.getBoundingClientRect(),identity=h.querySelector('.game-profile-identity').getBoundingClientRect(),card=h.closest('.game-profile-card').getBoundingClientRect(),frame=(portrait.querySelector('.game-pose-window')||portrait.querySelector('.game-sprite')).getBoundingClientRect();
  return {portraitShare:b.width/r.width,identityShare:identity.width/r.width,sideBySide:b.right<=identity.left+1,aligned:Math.abs((b.top+b.bottom-identity.top-identity.bottom)/2),frameShare:frame.width/b.width,frameContained:frame.left>=b.left-1&&frame.right<=b.right+1&&frame.top>=b.top-1&&frame.bottom<=b.bottom+1,cardContained:b.left>=card.left&&identity.right<=card.right};
 });
 expect(placement.portraitShare).toBeGreaterThanOrEqual(.32);expect(placement.portraitShare).toBeLessThanOrEqual(.5);expect(placement.identityShare).toBeGreaterThanOrEqual(.4);expect(placement.identityShare).toBeLessThanOrEqual(.5);expect(placement.sideBySide).toBe(true);expect(placement.aligned).toBeLessThan(2);expect(placement.frameShare).toBeGreaterThanOrEqual(.75);expect(placement.frameContained).toBe(true);expect(placement.cardContained).toBe(true);
 await expect.poll(()=>portrait.locator('img').evaluateAll(images=>images.length>0&&images.every(image=>image.complete&&image.naturalWidth>0))).toBe(true);
 await expect(portrait.locator('.game-sprite')).toHaveAttribute('data-pose','left');

 expect(await title.evaluate(e=>parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(font);
 for(const el of [p.locator('#game-profile-open-bird'),p.locator('[data-game-art]'),nameField(page),p.locator('button[type=submit]')])await initialHit(el);
 await expect(nameField(page)).toHaveValue('おもち');
 if(count===1)await expect(p.locator('.game-bird-switch')).toHaveCount(0);
 else for(const b of await p.locator('.game-bird-switch button').all())await initialHit(b);
 await info.attach('profile-first-view',{body:await page.screenshot(),contentType:'image/png'});
 await p.locator('#game-profile-open-bird').tap();await expect(page.locator('.game-bird-sheet')).toBeVisible();
 await expect(page.locator('#game-sheet-title')).toHaveText('おもち');await page.locator('#game-sheet-close').tap();
 expect(await saved(page)).toEqual(w);
});
test('same name, draft switch and explicit save preserve every other field',async({page})=>{
 const w=fixture(6);await start(page,320,568,32,w);const p=profile(page),a=w.birds[0],b=w.birds[1];
 await expect(nameField(page)).toHaveAttribute('data-game-draft-bird',a.id);
 const draft='あいうえおかきくけこさしすせそた';await nameField(page).fill(draft);
 await p.locator('[data-bird-step="1"]').tap();await expect(nameField(page)).toHaveAttribute('data-game-draft-bird',b.id);await expect(nameField(page)).toHaveValue('おもち');expect(await saved(page)).toEqual(w);
 await p.locator('[data-bird-step="-1"]').tap();await expect(nameField(page)).toHaveAttribute('data-game-draft-bird',a.id);await expect(nameField(page)).toHaveValue(draft);expect(await saved(page)).toEqual(w);
 const expected=structuredClone(w);renameBird(expected,a.id,draft);bumpRevision(expected); // renameBird plus the existing mutate transaction bump.
 await p.locator('button[type=submit]').tap();await expect.poll(()=>saved(page)).toEqual(expected);
 await expect(p.locator('.game-profile-heading h3')).toHaveText(draft);await expect(p.locator('[data-game-art]')).toHaveAttribute('data-game-art',a.id);
 await expect(p.locator('.game-name-feedback')).toHaveText('名前を保存しました。');
 const clipping=await p.locator('.game-profile-heading h3').evaluate(el=>{const r=el.getBoundingClientRect(),b=el.closest('.game-profile-card').getBoundingClientRect();return {left:r.left>=b.left,right:r.right<=b.right,top:r.top>=b.top,bottom:r.bottom<=b.bottom,overflow:document.documentElement.scrollWidth>innerWidth+1}});
 expect(clipping).toEqual({left:true,right:true,top:true,bottom:true,overflow:false});
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');expect(await saved(page)).toEqual(expected);
});


test('legacy visiting bird name remains explicit and a stale suggestion cannot overwrite a peer',async({page,context})=>{
 const w=fixture(1),visitor=createBird(w,{name:'こはく2',home:'visitor',color:'sakura'});visitor.naming=legacyNaming(visitor.name);
 const baseline=validateWorld(w),proposal=suggestLegacyNumberedNames(baseline).find(b=>b.birdId===visitor.id);expect(proposal).toBeTruthy();
 await start(page,320,568,32,baseline);const p=profile(page);
 await p.locator('[data-bird-step="1"]').tap();await expect(nameField(page)).toHaveAttribute('data-game-draft-bird',visitor.id);
 await expect(p.getByText('名前をつける',{exact:true})).toBeVisible();await expect(p.locator('[data-game-action=adopt]')).toBeVisible();
 const suggest=p.locator('[data-game-name-suggest]'),cancel=p.locator('[data-game-name-cancel]');
 await suggest.tap();await expect(nameField(page)).toHaveValue(proposal.newSuggestion);expect(await saved(page)).toEqual(baseline);
 await cancel.tap();await expect(nameField(page)).toHaveValue(visitor.name);expect(await saved(page)).toEqual(baseline);
 await suggest.tap();await expect(nameField(page)).toHaveValue(proposal.newSuggestion);
 const other=await context.newPage();await other.goto('');
 await other.evaluate(async id=>{const {openGameStore}=await import('/buncho-ureshi/src/game-store.js'),{renameBird}=await import('/buncho-ureshi/src/engine.js');const store=await openGameStore();try{const w=await store.transact(w=>{renameBird(w,id,'となりの庭の名前');return w;});const channel=new BroadcastChannel('buncho-garden-updates');channel.postMessage({revision:w.revision});channel.close()}finally{store.close()}},visitor.id);
 const peer=await saved(other),expected=structuredClone(baseline);renameBird(expected,visitor.id,'となりの庭の名前');expect(peer).toEqual(expected);await other.close();await page.bringToFront();
 // The pending input can legitimately defer the local redraw; submit must
 // still check the captured old name against the peer's exact committed world.
 await expect(nameField(page)).toHaveValue(proposal.newSuggestion);
 await p.locator('button[type=submit]').tap();
 await expect(page.locator('.game-overlay-message')).toContainText('名前が変わったよ。');
 await expect(p.locator('.game-profile-heading h3')).toHaveText('となりの庭の名前');
 await expect(p.locator('.game-name-feedback')).toHaveCount(0);
 await expect(nameField(page)).toHaveValue('となりの庭の名前');expect(await saved(page)).toEqual(peer);
});

test('portrait swipe and native arrows retain the selected bird draft without saving',async({page})=>{
 const w=fixture(6);await start(page,390,844,16,w);const p=profile(page),a=w.birds[0],b=w.birds[1];
 // A real pointer swipe uses a progressing gesture clock. Keep the
 // synthetic world clock fixed for background saves, including WebKit's
 // periodic polling, rather than advancing the whole simulated world.
 await page.evaluate(()=>{
  const base=Date.now(),start=performance.now();let inputEvent=false;
  for(const type of ['pointerdown','pointerup','pointercancel','click']){
   window.addEventListener(type,()=>{inputEvent=true;},true);
   window.addEventListener(type,()=>{inputEvent=false;});
  }
  Date.now=()=>inputEvent?base+Math.floor(performance.now()-start):base;
 });

 await nameField(page).fill('保存していない名前');
 const gesture=async(dx,dy)=>{const portrait=p.locator('.game-profile-portrait');await portrait.scrollIntoViewIfNeeded();const r=await portrait.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:8});await page.mouse.up();await page.waitForTimeout(450);};
 await gesture(-80,2);await expect(nameField(page)).toHaveAttribute('data-game-draft-bird',b.id);await expect(nameField(page)).toHaveValue(b.name);
 await gesture(4,-80);await expect(nameField(page)).toHaveAttribute('data-game-draft-bird',b.id);
 await p.locator('[data-bird-step="-1"]').focus();await page.keyboard.press('Enter');
 await expect(nameField(page)).toHaveAttribute('data-game-draft-bird',a.id);await expect(nameField(page)).toHaveValue('保存していない名前');
 // Also cross a real background polling interval with the world clock frozen.
 await page.waitForTimeout(3200);
 expect(await page.evaluate(()=>Date.now())).toBe(NOW);
 await expect(nameField(page)).toHaveValue('保存していない名前');
 expect(await saved(page)).toEqual(w);
});


test('profile memorial uses the selected individual even when names match',async({page})=>{
 const key='buncho-ureshi-studio-v1',w=fixture(6),selected=w.birds[1];await start(page,320,568,32,w);const p=profile(page);
 const previous=makeStudioTemplate(0);previous.title='前の作品';expect(validateStudioState(previous)).toBe(true);
 await page.evaluate(({key,previous})=>localStorage.setItem(key,JSON.stringify(previous)),{key,previous});
 await p.locator('[data-bird-step="1"]').tap();await expect(nameField(page)).toHaveAttribute('data-game-draft-bird',selected.id);
 const action=p.locator('[data-game-art]');await expect(action).toHaveAttribute('data-game-art',selected.id);await initialHit(action);await action.tap();
 await expect(page).toHaveURL(/\/studio\/$/);await expect(page.locator('[data-studio=canvas]')).toBeVisible();
 const art=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
 const withoutArtIds=state=>({...state,items:state.items.map(({id,...item})=>item)});
 expect(withoutArtIds(await art())).toEqual(withoutArtIds(makeStudioTemplate(2,gameCardSeed(w,selected))));
 expect(await saved(page)).toEqual(w);await page.locator('[data-action=undo]').tap();expect(await art()).toEqual(previous);expect(await saved(page)).toEqual(w);
});
