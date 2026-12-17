import {test,expect} from '@playwright/test';
import {createWorld,advanceTicks,fieldBirds,validateWorld,claimAutomaticGift,economyToken,findBird,createBird,renameBird,collectDropping,feedBird} from '../../src/engine.js';

import {lifeStatus} from '../../src/life-care.js';

const NOW=Date.UTC(2026,11,17,1);
test.use({hasTouch:true});
const noticeSelector='[data-adoption-open],.game-auto-gift';
async function record(page,w){return page.evaluate(value=>new Promise((resolve,reject)=>{const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('world');q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,t=db.transaction('world',value?'readwrite':'readonly'),s=t.objectStore('world'),r=value?s.put(value,'current'):s.get('current');t.oncomplete=()=>{db.close();resolve(r.result)};t.onerror=t.onabort=()=>reject(t.error);};}),w);}
function fixture(seed,tick,dense=false){
 const w=createWorld(NOW,seed);advanceTicks(w,tick);
 if(dense){
  renameBird(w,w.adoption.pending.birdId,'ながいなまえのしろいことりさん');
  w.tick-=2;for(let i=fieldBirds(w).length;i<10;i++)createBird(w,{name:'なかま'+i,home:'resident',stage:'adult'});w.tick+=2;
  w.gems.droppings=fieldBirds(w).map((b,i)=>{b.gemCare.lastDropTick=w.tick;return {id:'drop-'+(i+1),birdId:b.id,createdTick:w.tick,location:'home'};});
  w.gems.nextDropId=w.gems.droppings.length+1;
 }
 w.paused=true;w.lastUpdated=NOW;w.settings.motion=false;w.settings.careSound=false;return validateWorld(w);
}
async function start(page,w,width,height,reduce=true){
 await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:reduce?'reduce':'no-preference'});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},NOW);
 await page.goto('');await record(page,w);await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').tap();
}
async function fontSize(page,font){
 await page.evaluate(font=>{document.documentElement.style.fontSize=font+'px';dispatchEvent(new Event('resize'));},font);
 await expect.poll(()=>page.evaluate(()=>getComputedStyle(document.documentElement).fontSize)).toBe(font+'px');
}
async function controls(page,open){
 const toggle=page.locator('.game-scene-controls-toggle');if((await toggle.getAttribute('aria-expanded')==='true')!==open)await toggle.tap();
 await expect(toggle).toHaveAttribute('aria-expanded',String(open));
}
async function roomClear(page,w,open){
 const young=fieldBirds(w).filter(b=>['egg','chick'].includes(b.stage)).map(b=>b.id);
 const expected=fieldBirds(w).filter(b=>!['egg','chick'].includes(b.stage)).map(b=>b.id);
 await expect.poll(()=>page.evaluate(async({expected,young,open,noticeSelector,hasAdoption,hasGift,dropCount})=>{
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const main=document.querySelector('.game-main'),room=main?.querySelector('.game-room[data-field="home"]'),list=main?.querySelector('.game-menu-notices');
  if(!room||!list)return ['room missing'];
  const failure=[],visible=e=>e?.getClientRects().length&&getComputedStyle(e).visibility!=='hidden',bounds=r=>r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;
  const hit=(e,edge=true)=>{const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return r.width>=44&&r.height>=44&&bounds(r)&&(edge?[[0,0],[18,0],[-18,0],[0,18],[0,-18]]:[[0,0]]).every(([dx,dy])=>e.contains(document.elementFromPoint(x+dx,y+dy)));};
  const birds=[...room.querySelectorAll('button[data-game-scene-select]')].filter(visible),compact=room.dataset.compact==='true';
  if(birds.length!==(compact?1:expected.length))failure.push('actor count '+birds.length);
  for(const e of birds)if(!hit(e)||!expected.includes(e.dataset.birdId))failure.push('bird '+e.dataset.birdId);
  const buttons=[...document.querySelectorAll('.game-scene-controls-toggle,.game-world-exit,.game-scene-toolbar button,.game-field-nav button,.game-bottom-dock button,#game-nav-open')].filter(visible);
  for(const e of buttons)if(!hit(e,false))failure.push('control '+(e.id||e.dataset.gamePanel||e.textContent));
  const notices=[...main.querySelectorAll(noticeSelector)];
  const direct=notices.filter(e=>e.parentElement===main&&visible(e));
  const overlap=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
  if(!compact)for(const id of young){const e=room.querySelector('[data-bird-id="'+id+'"]');if(!visible(e)||!bounds(e.getBoundingClientRect())||direct.some(n=>overlap(e.getBoundingClientRect(),n.getBoundingClientRect())>1))failure.push('nestling '+id);}
  for(const e of [...main.querySelectorAll('.life-game-notice,.game-save-strip,.game-main>.game-welcome')].filter(visible))if(direct.some(n=>overlap(e.getBoundingClientRect(),n.getBoundingClientRect())>1))failure.push('notice overlap '+e.className);
  if(notices.filter(e=>e.hasAttribute('data-adoption-open')).length!==Number(hasAdoption)||notices.filter(e=>e.hasAttribute('data-auto-gift')).length!==Number(hasGift))failure.push('notice identity/count');
  for(const e of notices){
   if(e.parentElement===main){if(!visible(e)||!hit(e))failure.push('direct notice '+e.id);}
   else if(e.parentElement!==list||visible(e))failure.push('notice lost or visible in closed menu '+e.id);
  }
  const overflow=list.children.length>0,nav=main.querySelector('#game-nav-open'),toggle=document.querySelector('.game-scene-controls-toggle');
  if(overflow!==nav.hasAttribute('data-notice-overflow')||overflow===list.hidden)failure.push('notice cue invalid');
  if(overflow&&open&&(!visible(nav)||!hit(nav,false)||!nav.textContent.includes('おしらせ')||!nav.getAttribute('aria-label')?.includes('おしらせ')))failure.push('notice menu not reachable');
  if(overflow&&!open&&(!hit(toggle,false)||!toggle.getAttribute('aria-label')?.includes('おしらせ')||getComputedStyle(toggle,'::after').content==='none'))failure.push('notice hand cue not reachable');
  const drops=[...main.querySelectorAll('[data-gem-collect]')];
  if(drops.length!==dropCount||new Set(drops.map(e=>e.dataset.gemCollect)).size!==dropCount)failure.push('drop count/identity');
  for(const e of drops.filter(visible))if(!hit(e))failure.push('drop '+e.dataset.gemCollect);
  if(nav.hasAttribute('data-drop-overflow')&&!nav.getAttribute('aria-label')?.includes('落としものを拾う'))failure.push('drop clue lost');
  if(document.documentElement.scrollWidth>innerWidth+1)failure.push('horizontal overflow');
  return failure;
 },{expected,young,open,noticeSelector,hasAdoption:!!w.adoption.pending,hasGift:!!w.economy.pending,dropCount:w.gems.droppings.length}),{timeout:5000}).toEqual([]);
}
for(const [seed,tick] of [[1,2],[1,30],[4401,84],[1,261],[842911,261]])for(const [width,height] of [[320,501],[390,844],[430,650]])test(`natural pending events keep birds and controls separate ${seed}/${tick} ${width}×${height}`,async({page})=>{
 const w=fixture(seed,tick);expect(w.economy.pending).toBeTruthy();await start(page,w,width,height);
 for(const size of [16,32]){await fontSize(page,size);for(const open of [false,true]){await controls(page,open);await roomClear(page,w,open);}}
 expect(await record(page)).toEqual(w);
});
for(const [width,height] of [[320,501],[320,568],[320,480],[320,240],[844,390]])test(`ten birds, long invitation and ten drops have one route each ${width}×${height}`,async({page})=>{
 const w=fixture(1,261,true);expect(fieldBirds(w)).toHaveLength(10);await start(page,w,width,height);
 for(const size of [16,32]){await fontSize(page,size);for(const open of [false,true]){await controls(page,open);await roomClear(page,w,open);}}
 expect(await record(page)).toEqual(w);
});
test('dense menu fallback: touch the real invitation and gift, rotate, collect once and reload',async({page},info)=>{
 const w=fixture(1,261,true);await start(page,w,320,501);await fontSize(page,32);await controls(page,false);await roomClear(page,w,false);
 const list=page.locator('.game-menu-notices'),nav=page.locator('#game-nav-open'),toggle=page.locator('.game-scene-controls-toggle'),inv=page.locator('#game-adoption-open'),gift=page.locator('#game-auto-gift');
 await expect(list.locator(noticeSelector)).not.toHaveCount(0);await expect(toggle).toHaveAccessibleName(/おしらせ/);
 await toggle.tap();await expect(nav).toHaveAccessibleName(/おしらせ/);await nav.tap();await expect(page.locator('.game-secondary-menu')).toHaveAttribute('open','');
 await expect(list.locator(noticeSelector)).toHaveCount(2);await expect(inv).toContainText(findBird(w,w.adoption.pending.birdId).name);await expect(gift.locator('.game-gift-menu-label')).toBeVisible();
 await expect(gift).toHaveAccessibleName(`みんなからの贈り物 ${w.economy.pending.amount} Gemsを受け取る`);
 for(const button of [inv,gift]){await button.scrollIntoViewIfNeeded();expect(await button.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})).toBe(true);}
 await info.attach('menu-notices',{body:await page.screenshot(),contentType:'image/png'});
 await inv.tap();const dialog=page.locator('.game-adoption-dialog');await expect(dialog).toBeVisible();await expect(dialog.locator('h2')).toHaveText(findBird(w,w.adoption.pending.birdId).name+'と暮らす？');
 await dialog.locator('[data-adoption-cancel]').tap();await expect(dialog).not.toBeVisible();await expect(inv).toBeFocused();expect(await record(page)).toEqual(w);
 await page.setViewportSize({width:844,height:390});await expect(list.locator(noticeSelector)).toHaveCount(2);
 await page.setViewportSize({width:320,height:501});await expect(list.locator(noticeSelector)).toHaveCount(2);
 await page.locator('[data-game-close-menu]').tap();await roomClear(page,w,true);await nav.tap();await expect(list.locator(noticeSelector)).toHaveCount(2);
 const expected=structuredClone(w),outcome=claimAutomaticGift(expected,w.economy.pending.id,economyToken(expected),NOW);expect(outcome.gemAward).toBeGreaterThan(0);
 await gift.tap();await expect(gift).toHaveCount(0);await expect.poll(()=>record(page)).toEqual(expected);
 await expect(inv).toHaveCount(1);await expect(inv).toBeVisible();await page.locator('[data-game-close-menu]').tap();await roomClear(page,expected,true);
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');await expect(gift).toHaveCount(0);await expect(inv).toHaveCount(1);
 expect(await record(page)).toEqual(expected);
 await controls(page,true);await nav.tap();
 const disclosure=page.locator('.game-menu-drops');await expect(disclosure).toBeVisible();
 if(await disclosure.getAttribute('open')===null)await disclosure.locator('summary').tap();
 const dropId=expected.gems.droppings[0].id,drop=disclosure.locator('[data-gem-collect="'+dropId+'"]');
 await expect(drop).toBeVisible();collectDropping(expected,dropId,expected.revision,NOW);await drop.tap();
 await expect.poll(()=>record(page)).toEqual(expected);await expect(drop).toHaveCount(0);await expect(inv).toHaveCount(1);
});
test('health, nestlings and large wallet take precedence over optional event notices',async({page})=>{
 const w=fixture(1,261),self=w.birds[0],other=createBird(w,{name:'おとも',home:'resident',stage:'adult',sex:self.sex==='male'?'female':'male'});
 for(const stage of ['egg','chick'])createBird(w,{name:'こども'+stage,parents:[self.id,other.id],generation:1,home:'resident',stage});
 lifeStatus(w,self.id).condition={kind:'injury',sinceAt:NOW,deadlineAt:NOW+86400000};
 w.decor.points=w.decor.lifetimePoints=999999999;w.economy.gold=w.economy.lifetimeGold=999999999;validateWorld(w);
 await start(page,w,320,501);
 for(const size of [16,32]){await fontSize(page,size);for(const open of [false,true]){await controls(page,open);await roomClear(page,w,open);}}
 await expect(page.locator('.life-game-notice')).toBeVisible();expect(await record(page)).toEqual(w);
});
for(const [seed,tick,width,height] of [[1,30,320,501],[4401,84,430,650]])test(`direct real adoption cancel and gift receipt at 32px ${width}×${height}`,async({page})=>{
 const w=fixture(seed,tick);await start(page,w,width,height);await fontSize(page,32);
 const invitation=page.locator('.game-main > [data-adoption-open]'),gift=page.locator('.game-main > .game-auto-gift'),dialog=page.locator('.game-adoption-dialog');
 await expect(invitation).toBeVisible();await expect(gift).toBeVisible();await invitation.tap();await expect(dialog.locator('h2')).toHaveText(findBird(w,w.adoption.pending.birdId).name+'と暮らす？');
 await dialog.locator('[data-adoption-cancel]').tap();await expect(dialog).not.toBeVisible();expect(await record(page)).toEqual(w);
 const expected=structuredClone(w);expect(claimAutomaticGift(expected,w.economy.pending.id,economyToken(expected),NOW).gemAward).toBeGreaterThan(0);
 await gift.tap();await expect(page.locator('.game-auto-gift')).toHaveCount(0);await expect.poll(()=>record(page)).toEqual(expected);
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');await expect(page.locator('.game-auto-gift')).toHaveCount(0);expect(await record(page)).toEqual(expected);
});


// Sample the real native rectangles every painted frame; do not freeze
// motion or emulate an animation by modifying CSS in the test.
async function observe(page,kind,nextRevision){
  return page.evaluate(({kind,nextRevision})=>new Promise(resolve=>{
   const began=performance.now();let active=false,first=0,frames=0,noticeFrames=0;const failures=new Set();
   let channel;
   if(kind==='peer'){channel=new BroadcastChannel('buncho-garden-updates');channel.postMessage({revision:nextRevision});channel.close();}
   const sample=()=>{
    const main=document.querySelector('.game-main'),birds=[...main.querySelectorAll('.game-room button[data-game-scene-select]')],notices=[...main.querySelectorAll(':scope > :is([data-adoption-open],.game-auto-gift)')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');
    if(kind==='autonomy'?birds.some(e=>!!e.dataset.homeAutonomy):birds.some(e=>e.getAnimations().some(a=>a.constructor.name==='Animation'&&a.playState==='running'&&[220,420].includes(a.effect?.getTiming().duration)))){active=true;if(!first)first=performance.now();}
    if(active)frames++;if(notices.length)noticeFrames++;
    for(const bird of birds)for(const notice of notices){const a=bird.getBoundingClientRect(),b=notice.getBoundingClientRect(),area=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));if(area>1)failures.add(bird.dataset.birdId+'/'+notice.id);}
    if(first&&performance.now()-first>900||performance.now()-began>16000)return resolve({active,frames,noticeFrames,failures:[...failures]});
    requestAnimationFrame(sample);
   };requestAnimationFrame(sample);
  }),{kind,nextRevision});
 }
test('moving birds never pass underneath an optional notice',async({page})=>{
 const w=fixture(1,30);w.paused=false;w.settings.motion=true;
 for(const b of fieldBirds(w)){b.action.kind='rest';b.action.target=null;}
 validateWorld(w);await start(page,w,390,844,false);await fontSize(page,32);
 await expect(page.locator('.game-main > [data-adoption-open]')).toBeVisible();
 await expect(page.locator('.game-main > .game-auto-gift')).toBeVisible();
 const autonomous=await observe(page,'autonomy');expect(autonomous.active).toBe(true);expect(autonomous.frames).toBeGreaterThan(1);expect(autonomous.noticeFrames).toBeGreaterThan(1);expect(autonomous.failures).toEqual([]);
 await page.emulateMedia({reducedMotion:'reduce'});await roomClear(page,w,false);expect(await record(page)).toEqual(w);
});
test('a real peer tick keeps the visible gift and invitation outside the full FLIP route',async({page})=>{
 const w=fixture(842911,260);w.paused=false;w.settings.motion=true;validateWorld(w);
 await start(page,w,390,844,false);await fontSize(page,32);
 const before=await record(page);expect(before).toEqual(w);
 const next=structuredClone(before);advanceTicks(next,1);validateWorld(next);expect(next.revision).toBeGreaterThan(before.revision);await record(page,next);
 const peer=await observe(page,'peer',next.revision);expect(peer.active).toBe(true);expect(peer.frames).toBeGreaterThan(1);expect(peer.noticeFrames).toBeGreaterThan(1);expect(peer.failures).toEqual([]);
 await page.emulateMedia({reducedMotion:'reduce'});await roomClear(page,next,false);
 expect(await record(page)).toEqual(next);
});

// A real return letter and both pending events can coexist without forcing
// the child to acknowledge the letter or spend any saved progress.
const FROM=NOW-35*60000;
for(const size of [{width:320,height:501},{width:390,height:844},{width:844,height:390}])test(`return letter with pending adoption gift ${size.width}x${size.height}`,async({page})=>{
 const w=createWorld(FROM,1);advanceTicks(w,30,FROM);w.paused=false;w.settings.motion=false;w.settings.careSound=false;expect(feedBird(w,w.birds[0].id,FROM).changed).toBe(true);validateWorld(w);
 await page.setViewportSize(size);await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},NOW);
 await page.goto('');await record(page,w);await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await expect(page.locator('.game-welcome')).toHaveCount(1);await expect(page.locator('[data-adoption-open]')).toHaveCount(1);await expect(page.locator('.game-auto-gift')).toHaveCount(1);
 const before=await record(page);validateWorld(before);
 await page.evaluate(()=>{document.documentElement.style.fontSize='32px';dispatchEvent(new Event('resize'));});
 const toggle=page.locator('.game-scene-controls-toggle');
 for(const open of [false,true]){
  if((await toggle.getAttribute('aria-expanded')==='true')!==open)await toggle.tap();await expect(toggle).toHaveAttribute('aria-expanded',String(open));
  await expect.poll(()=>page.evaluate(async()=>{
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   const main=document.querySelector('.game-main'),vis=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden',overlap=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)),fail=[];
   const notices=[...main.querySelectorAll(':scope > :is([data-adoption-open],.game-auto-gift)')].filter(vis);
   const letters=[...main.querySelectorAll(':scope > .game-welcome')].filter(vis);
   for(const n of notices){const a=n.getBoundingClientRect();if(letters.some(e=>overlap(a,e.getBoundingClientRect())>1))fail.push('return letter vs '+n.id);}
   for(const b of [...main.querySelectorAll('.game-room button[data-game-scene-select]')].filter(vis)){
    const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
    if([[0,0],[18,0],[-18,0],[0,18],[0,-18]].some(([dx,dy])=>!b.contains(document.elementFromPoint(x+dx,y+dy))))fail.push('bird '+b.dataset.birdId);
   }
   return fail;
  }),{timeout:4000}).toEqual([]);
 }
 const nav=page.locator('#game-nav-open');await nav.tap();await expect(page.locator('.game-menu-notices button')).toHaveCount(2);await page.locator('[data-game-close-menu]').tap();
 const letter=page.locator('.game-welcome');
 if(await letter.getAttribute('data-welcome-no-space')!==null){
  await nav.tap();await expect(page.locator('.game-menu-letter')).toBeVisible();await page.locator('.game-menu-letter').tap();await expect(letter).toHaveAttribute('data-welcome-reading','');
 }else{
  const read=letter.locator('#game-welcome-read'),close=letter.locator('#game-welcome-close');
  if(await read.isVisible()){await read.tap();await expect(letter).toHaveAttribute('data-welcome-reading','');}
  else{await expect(close).toBeVisible();expect(await close.evaluate(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})).toBe(true);}
 }
 expect(await record(page)).toEqual(before);
});
