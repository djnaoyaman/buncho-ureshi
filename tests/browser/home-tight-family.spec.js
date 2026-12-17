import {test,expect} from '@playwright/test';
import {createWorld,createBird,validateWorld,economyToken,renameBird,advanceTicks,fieldBirds} from '../../src/engine.js';
import {encounterSystem} from '../../src/encounters.js';
import {lifeStatus} from '../../src/life-care.js';
const NOW=Date.UTC(2026,11,17,1,0),room='.game-main .game-room[data-field="home"]';
test.use({hasTouch:true});
async function record(page,w){return page.evaluate(value=>new Promise((resolve,reject)=>{const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('world');q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,t=db.transaction('world',value?'readwrite':'readonly'),s=t.objectStore('world'),r=value?s.put(value,'current'):s.get('current');t.oncomplete=()=>{db.close();resolve(r.result)};t.onerror=t.onabort=()=>reject(t.error)};}),w);}
function fixture(young,guests,longNames=false,notice,adults=2,largeWallet=false,nativeVisitors=0){
 const w=createWorld(NOW,708),self=w.birds[0];renameBird(w,self.id,'ながいなまえのことりさん');
 const other=createBird(w,{home:'resident',stage:'adult',sex:self.sex==='female'?'male':'female',name:self.name});
 for(let i=2;i<adults;i++)createBird(w,{home:'resident',stage:'adult',name:'ことり'+(i+1)});
 for(let i=0;i<young;i++)createBird(w,{home:'resident',stage:i%2?'egg':'chick',name:`こども${i+1}`,parents:[self.id,other.id],generation:1});
 for(let i=0;i<nativeVisitors;i++)createBird(w,{home:'visitor',stage:'adult',name:'ながいなまえのおともだち'+(i+1)});
 for(const e of (longNames?[...encounterSystem.catalog].sort((a,b)=>b.name.length-a.name.length):encounterSystem.catalog).slice(0,guests-nativeVisitors)){w.encounters.discoveries.push({id:e.id,firstTick:0,lastTick:0,visits:10,instanceId:w.encounters.nextId++});encounterSystem.inviteCage(w,e.id,economyToken(w));}
 w.tick=2;w.paused=true;w.settings.motion=false;w.settings.careSound=false;
 if(notice==='health'||notice==='both')lifeStatus(w,self.id).condition={kind:'injury',sinceAt:NOW,deadlineAt:NOW+86400000};
 if(notice==='memorial'||notice==='both'){const departed=createBird(w,{home:'departed'});lifeStatus(w,departed).death={cause:'illness',at:NOW,tick:w.tick};}
 if(largeWallet){w.decor.points=999999999;w.decor.lifetimePoints=999999999;w.economy.gold=999999999;w.economy.lifetimeGold=999999999;}
 return validateWorld(w);
}
async function setup(page,width,height,young,guests,font=16,longNames=false,notice,adults=2,largeWallet=false,nativeVisitors=0,prepare=null){
 const w=fixture(young,guests,longNames,notice,adults,largeWallet,nativeVisitors);
 if(prepare){prepare(w);validateWorld(w);}
 await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},NOW);
 await page.goto('');await record(page,w);await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').tap();
 if(font!==16)await page.evaluate(value=>{document.documentElement.style.fontSize=value+'px';window.dispatchEvent(new Event('resize'));},font);
 return w;
}
async function controls(page,open){
 const toggle=page.locator('.game-scene-controls-toggle');if((await toggle.getAttribute('aria-expanded')==='true')!==open)await toggle.tap();
 await expect(toggle).toHaveAttribute('aria-expanded',String(open));
}
async function geometry(page,w,{tight,selected=w.birds[0].id,open=true,notice=false,floor=false,dense=false}={}){
 const young=w.birds.filter(b=>['egg','chick'].includes(b.stage)),foreign=w.encounters.cageVisitors.map(v=>v.id);
 await expect(page.locator(room)).toHaveAttribute('data-tight-family',String(tight));
 const selectedBird=w.birds.find(b=>b.id===selected);
 const adultIDs=w.birds.filter(b=>b.home!=='departed'&&!['egg','chick'].includes(b.stage)).map(b=>b.id);
 const compact=await page.locator(room).getAttribute('data-compact')==='true';
 const active=compact?(['egg','chick'].includes(selectedBird.stage)?[]:[selected]):adultIDs;
 const expected=[...active,...foreign].sort();
 await expect.poll(async()=>page.evaluate(async({expected,youngIDs,open,guestNames,checkGuestNames,notice,tight,floor,dense})=>{
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const qs=s=>[...document.querySelectorAll(s)],visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
  const bounds=b=>b.x>=-1&&b.y>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1;
  const miss=(e,points)=>{const b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;return points.some(([dx,dy])=>!e.contains(document.elementFromPoint(x+dx,y+dy)));};
  const adults=qs('.game-room[data-field="home"] .game-room-bird:not(.game-nestling)').filter(visible);
  const failures=[];
  if(JSON.stringify(adults.map(e=>e.dataset.birdId||e.dataset.cageGuest).sort())!==JSON.stringify(expected))failures.push('actor IDs');
  for(const e of adults){const r=e.getBoundingClientRect(),id=e.dataset.birdId||e.dataset.cageGuest;if(r.width<44||r.height<44||!bounds(r)||miss(e,[[0,0],[18,0],[-18,0],[0,18],[0,-18]]))failures.push('actor '+id+(dense?' '+JSON.stringify(r.toJSON()):''));}
  if(document.querySelector('.game-room[data-portrait-packing]:not([data-portrait-packing="normal"])')){
   const minimum=Math.max(12,parseFloat(getComputedStyle(document.documentElement).fontSize)*.75);
   for(const e of adults){const label=e.querySelector('.game-home-role[data-home-name] .game-home-role-label');if(label&&parseFloat(getComputedStyle(label).fontSize)+.01<minimum)failures.push('family name text zoom '+e.dataset.birdId);}
  }
  if(dense||(checkGuestNames&&document.querySelector('.game-room[data-tight-family="true"][data-many-guests="true"]')&&innerWidth<480)){
   for(const e of adults.filter(e=>e.dataset.cageGuest)){
    const label=e.querySelector(':scope>span:not(.game-home-role,.finch-media)');
    if(!label||!visible(label)||label.textContent!==guestNames[e.dataset.cageGuest]||label.scrollWidth>label.clientWidth+1||label.scrollHeight>label.clientHeight+1||!bounds(label.getBoundingClientRect()))failures.push('guest label '+e.dataset.cageGuest);
   }
  }
  if(dense||(checkGuestNames&&innerWidth<480&&document.querySelector('.game-room[data-tight-family="true"][data-many-guests="true"]'))){
   const boxes=adults.map(e=>{const rs=[e,...e.querySelectorAll(':scope>span')].filter(visible).map(n=>n.getBoundingClientRect());return {id:e.dataset.birdId||e.dataset.cageGuest,left:Math.min(...rs.map(r=>r.left)),right:Math.max(...rs.map(r=>r.right)),top:Math.min(...rs.map(r=>r.top)),bottom:Math.max(...rs.map(r=>r.bottom))};});
   for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
    const a=boxes[i],b=boxes[j],area=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
    if(area>1)failures.push('overlapping actors and labels '+a.id+'/'+b.id+' '+JSON.stringify([a,b]));
   }
  }
  const y=qs('.game-room[data-field="home"] .game-nestling').filter(visible);
  if(JSON.stringify(y.map(n=>n.dataset.birdId).sort())!==JSON.stringify(youngIDs.slice().sort()))failures.push('young IDs');
  for(const e of y){const r=e.querySelector('.game-sprite').getBoundingClientRect();if(!bounds(r)||r.width<=0||r.height<=0)failures.push('young bounds '+e.dataset.birdId);
   for(const [fx,fy] of [[.5,.5],[.2,.2],[.8,.2],[.2,.8],[.8,.8]]){const h=document.elementFromPoint(r.x+r.width*fx,r.y+r.height*fy);if(!h||h.closest('button,.game-scene-toolbar,.game-field-nav,.game-bottom-dock,.game-owner-companion,.life-game-notice,.game-heading,.game-world-exit'))failures.push('young covered '+e.dataset.birdId);}
  }
  const selector='.game-scene-toolbar button:not(:disabled),.game-field-nav button,.game-bottom-dock button,.game-scene-controls-toggle,.game-main>.game-heading button,.game-world-exit'+(notice?',.life-game-notice button':'');
  const buttons=qs(selector).filter(visible);
  if(buttons.length!==(open?(notice&&!tight?14:13):(notice?3:2)))failures.push('control count '+buttons.length);
  if(notice){
   const link=document.querySelector('.life-game-notice button'),r=link?.getBoundingClientRect();
   if(!link||!visible(link)||miss(link,[[0,0],[18,0],[-18,0],[0,16],[0,-16]]))failures.push('notice target');
   else for(const e of [...buttons.filter(e=>e!==link),...qs('.game-world-title').filter(visible)]){
    const b=e.getBoundingClientRect(),area=Math.max(0,Math.min(r.right,b.right)-Math.max(r.left,b.left))*Math.max(0,Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top));if(area>1)failures.push('notice overlaps '+(e.className||e.id));
   }
   if(open){
    const nav=qs('.game-field-nav button').filter(visible);
    if(nav.length!==(tight?2:3)||!nav.some(e=>e.dataset.gamePanel==='outdoors')||!nav.some(e=>e.dataset.gamePanel==='friends'))failures.push('travel destinations');
    if(tight&&nav.some(e=>e.dataset.fieldTravel==='home'))failures.push('redundant current home slot');
    if(!tight&&!nav.some(e=>e.dataset.fieldTravel==='home'))failures.push('current home route');
   }
  }
  for(const e of buttons){const r=e.getBoundingClientRect();if(r.width<44||r.height<44||!bounds(r)||miss(e,[[0,0]]))failures.push('control '+(e.id||e.dataset.gamePanel||e.dataset.gameCare||e.dataset.birdStep||e.textContent));}
  if(dense){
   const overlap=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
   for(const e of adults)for(const label of [e,...e.querySelectorAll(':scope>span:not(.finch-media)')].filter(visible)){
    const r=label.getBoundingClientRect();
    if(!bounds(r)||buttons.some(b=>overlap(r,b.getBoundingClientRect())>1))failures.push('actor/control overlap '+(e.dataset.birdId||e.dataset.cageGuest));
   }
   for(const e of buttons)if(miss(e,[[0,0],[16,0],[-16,0],[0,16],[0,-16]]))failures.push('control edge '+(e.id||e.textContent));
   const wallet=document.querySelector('.game-field-bar .game-wallet');
   if(open&&(!wallet||!bounds(wallet.getBoundingClientRect())||wallet.scrollWidth>wallet.clientWidth+1||buttons.some(b=>overlap(wallet.getBoundingClientRect(),b.getBoundingClientRect())>1)))failures.push('wallet layout '+JSON.stringify({rect:wallet?.getBoundingClientRect().toJSON(),scroll:wallet?.scrollWidth,client:wallet?.clientWidth,overlap:buttons.filter(b=>wallet&&overlap(wallet.getBoundingClientRect(),b.getBoundingClientRect())>1).map(b=>b.className||b.id||b.textContent)}));
  }
  if(document.documentElement.scrollWidth>innerWidth+1)failures.push('horizontal overflow');
  return failures;
 },{expected,youngIDs:young.map(b=>b.id),open,notice,tight,floor,dense,checkGuestNames:tight,guestNames:Object.fromEntries(encounterSystem.catalog.map(e=>[e.id,e.name]))}),{timeout:5000,message:'All exposed actors and every existing control have a real, independent touch target; all nestlings stay visible'}).toEqual([]);
}
async function choose(page,id){
 const face=page.locator('.game-scene-toolbar .game-bird-carousel-face');
 for(let i=0;i<16&&await face.getAttribute('data-bird-id')!==id;i++)await page.locator('.game-scene-toolbar [data-bird-step="1"]').tap();
 await expect(face).toHaveAttribute('data-bird-id',id);
}
async function visit(page,id){
 await page.locator(`[data-cage-guest="${id}"]`).tap();
 await expect(page.locator(`[data-encounter-dismiss-cage="${id}"]`)).toBeVisible();
 await page.locator('[data-game-close-panel]').tap();
 await controls(page,true);
}
for(const [width,height] of [[320,240],[390,260],[480,280],[568,320]])for(const [young,guests] of [[3,0],[0,2],[0,6],[3,6]])test(`tight home ${width}×${height}: ${young} young and ${guests} guests retain individual touch targets and names`,async({page},info)=>{
 const w=await setup(page,width,height,young,guests);
 await controls(page,false);await geometry(page,w,{tight:true,open:false});
 await controls(page,true);await geometry(page,w,{tight:true});
 const self=w.birds[0];await page.locator(room+` [data-game-scene-select][data-bird-id="${self.id}"]`).tap();await expect(page.locator('#game-sheet-title')).toHaveText(self.name);
 await expect(page.locator('.game-care-pet-bird')).toHaveAttribute('data-care-bird-id',self.id);
 await page.locator('#game-sheet-close').tap();await controls(page,true);
 if(young){const target=w.birds.find(b=>b.stage==='chick');await choose(page,target.id);await geometry(page,w,{tight:true,selected:target.id});await page.locator('#game-open-bird').tap();await expect(page.locator('#game-sheet-title')).toHaveText(target.name);await page.locator('#game-sheet-close').tap();await controls(page,true);await choose(page,self.id);}
 for(const v of w.encounters.cageVisitors)await visit(page,v.id);
 await geometry(page,w,{tight:true});await info.attach('tight-family',{body:await page.screenshot(),contentType:'image/png'});
 expect(await record(page)).toEqual(w);
});
for(const [width,height] of [[320,230],[479,280],[600,340]])test(`dense home at layout boundary ${width}×${height}`,async({page},info)=>{
 const w=await setup(page,width,height,3,6);await controls(page,false);await geometry(page,w,{tight:true,open:false});await controls(page,true);await geometry(page,w,{tight:true});await info.attach('tight-family-boundary',{body:await page.screenshot(),contentType:'image/png'});expect(await record(page)).toEqual(w);
});
test('the six longest guest names stay visible at the shortest dense family home',async({page},info)=>{
 const w=await setup(page,320,230,3,6,16,true);await controls(page,false);await geometry(page,w,{tight:true,open:false});await controls(page,true);await geometry(page,w,{tight:true});
 const target=w.birds.find(b=>b.stage==='chick');await choose(page,target.id);await geometry(page,w,{tight:true,selected:target.id});for(const v of w.encounters.cageVisitors)await visit(page,v.id);await geometry(page,w,{tight:true,selected:target.id});
 await info.attach('long-guest-names',{body:await page.screenshot(),contentType:'image/png'});expect(await record(page)).toEqual(w);
});
for(const [width,height] of [[320,240],[390,260]])test(`large text and rotation retain all guest IDs, exact wallet and selected family name ${width}×${height}`,async({page},info)=>{
 const w=await setup(page,width,height,3,6,32);await controls(page,true);await geometry(page,w,{tight:true});
 const target=w.birds[1];await choose(page,target.id);await geometry(page,w,{tight:true,selected:target.id});
 await page.locator('#game-nav-open').tap();const menu=page.locator('.game-secondary-menu[open]');await expect(menu.locator('.game-tight-wallet')).toBeVisible();await expect(menu.locator('.game-tight-wallet')).toHaveAccessibleName(`${w.decor.points.toLocaleString('ja-JP')} Gems、${w.economy.gold.toLocaleString('ja-JP')} Gold`);
 await menu.locator('.game-menu-close').tap();await geometry(page,w,{tight:true,selected:target.id});
 await page.setViewportSize({width:390,height:844});await geometry(page,w,{tight:false,selected:target.id});
 await page.setViewportSize({width,height});await geometry(page,w,{tight:true,selected:target.id});
 await page.locator(room+` [data-game-scene-select][data-bird-id="${target.id}"]`).tap();await expect(page.locator('#game-sheet-title')).toHaveText(target.name);await expect(page.locator('.game-care-pet-bird')).toHaveAttribute('data-care-bird-id',target.id);await page.locator('#game-sheet-close').tap();
 await info.attach('tight-large-text',{body:await page.screenshot(),contentType:'image/png'});expect(await record(page)).toEqual(w);
});
for(const [young,guests] of [[3,0],[0,2],[3,6]])test(`short portrait 320×480 keeps the cleaning and family targets inside the viewport, ${young}/${guests}`,async({page})=>{
 const w=await setup(page,320,480,young,guests);await controls(page,false);await geometry(page,w,{tight:false,open:false});await controls(page,true);await geometry(page,w,{tight:false});expect(await record(page)).toEqual(w);
});

// Real taps and full synthetic saves through both notice destinations. No
// health transition, treatment, clock advancement or memorial action occurs.
for(const [width,height,kind,font] of [[320,230,'both',16],[390,260,'health',32],[479,280,'memorial',16],[600,340,'both',16],[320,480,'memorial',16],[320,568,'both',16],[390,844,'health',32],[430,932,'memorial',16]])test(`health and memorial have independent touch targets among family, nest and guests ${width}×${height} ${kind}`,async({page},info)=>{
 const w=await setup(page,width,height,3,6,font,true,kind),tight=height<=340,notice=page.locator('.life-game-notice button'),target=kind==='memorial'?'memorial':'health';
 const check=async(open)=>{await controls(page,open);await geometry(page,w,{tight,open,notice:true});await expect(notice).toHaveAttribute('data-life-notice',target);await expect(notice).toHaveAccessibleName(target==='health'?'1羽に体調の変化。病院へ':'思い出の庭。1羽');};
 const inspect=async()=>{await notice.tap();if(target==='health'){await expect(page.locator('.life-care-panel')).toBeVisible();await expect(page.locator('.life-bird-card.is-unwell')).toHaveCount(1);}else{await expect(page.locator('.life-memorial-panel')).toBeVisible();await expect(page.locator('.life-grave')).toHaveCount(1);}await page.locator('[data-game-close-panel]').tap();};
 await check(false);await inspect();await check(true);await info.attach('family-notice',{body:await page.screenshot(),contentType:'image/png'});await inspect();await check(true);
 if(kind==='both'){await page.locator('#game-nav-open').tap();await page.locator('#game-menu-memorial').tap();await expect(page.locator('.life-memorial-panel .life-grave')).toHaveCount(1);await page.locator('[data-game-close-panel]').tap();await check(true);}
 if(font===32&&tight){await page.setViewportSize({width:390,height:844});await geometry(page,w,{tight:false,notice:true});await page.setViewportSize({width,height});await check(true);}
 for(const v of w.encounters.cageVisitors)await visit(page,v.id);
 await check(true);expect(await record(page)).toEqual(w);
});

for(const [width,height,kind,font,floor] of [[320,501,'both',32,true],[390,550,null,16,true],[430,568,'memorial',32,true],[480,600,null,16,true],[600,650,'health',16,true],[390,551,null,16,true],[430,650,null,16,true]])test(`portrait floor opens the room, family and nest ${width}×${height} ${kind||'healthy'}`,async({page},info)=>{
 const w=await setup(page,width,height,3,6,font,true,kind),notice=!!kind,tight=false;
 await controls(page,false);await geometry(page,w,{tight,open:false,notice,floor});
 await controls(page,true);await geometry(page,w,{tight,notice,floor});
 if(floor){
  const rows=await page.locator('.game-field-nav,.game-scene-toolbar,.game-bottom-dock').evaluateAll(ns=>ns.map(n=>n.getBoundingClientRect().toJSON()));
  expect(rows[0].bottom).toBeLessThanOrEqual(rows[1].top+1);expect(rows[1].bottom).toBeLessThanOrEqual(rows[2].top+1);
  expect(rows[2].bottom).toBeLessThanOrEqual(height+1);
 }
 for(const bird of w.birds.filter(b=>b.home==='resident'&&b.stage==='adult')){await page.locator(room+` [data-game-scene-select][data-bird-id="${bird.id}"]`).tap();await expect(page.locator('.game-care-pet-bird')).toHaveAttribute('data-care-bird-id',bird.id);await page.locator('#game-sheet-close').tap();await controls(page,true);}
 for(const v of w.encounters.cageVisitors)await visit(page,v.id);
 if(notice){await page.locator('.life-game-notice button').tap();await expect(page.locator(kind==='memorial'?'.life-memorial-panel .life-grave':'.life-care-panel .life-bird-card.is-unwell')).toHaveCount(1);await page.locator('[data-game-close-panel]').tap();await controls(page,true);}
 await geometry(page,w,{tight,notice,floor,selected:w.birds[1].id});
 if(font===32){await page.setViewportSize({width:390,height:844});await geometry(page,w,{tight:false,notice,selected:w.birds[1].id});await page.setViewportSize({width,height});await geometry(page,w,{tight,notice,floor,selected:w.birds[1].id});}
 await info.attach('short-portrait-floor',{body:await page.screenshot(),contentType:'image/png'});expect(await record(page)).toEqual(w);
});
for(const [width,height,kind] of [[320,550,'both'],[390,501,'memorial']])test(`split portrait keeps the third adult row, nest and notice ${width}×${height}`,async({page},info)=>{
 const w=await setup(page,width,height,3,6,16,true,kind,6);
 await expect(page.locator(room)).toHaveAttribute('data-portrait-controls','split');
 await controls(page,false);await geometry(page,w,{tight:false,open:false,notice:true});
 await controls(page,true);await geometry(page,w,{tight:false,notice:true});
 await page.locator('.life-game-notice button').tap();await expect(page.locator(kind==='both'?'.life-care-panel .life-bird-card.is-unwell':'.life-memorial-panel .life-grave')).toHaveCount(1);
 await page.locator('[data-game-close-panel]').tap();await controls(page,true);await geometry(page,w,{tight:false,notice:true});
 await info.attach('split-portrait',{body:await page.screenshot(),contentType:'image/png'});expect(await record(page)).toEqual(w);
});


// In a broad short portrait, do not trade away any individual to fit the
// movement and care controls. Test the legacy ten-resident/six-guest maximum.
for(const [width,height,adults,young,guests,kind,font] of [
 [401,501,10,0,6,'both',16],[430,501,7,3,6,'memorial',32],
 [430,568,10,0,0,null,16],[480,501,10,0,0,null,16],
 [480,600,7,3,6,'health',16],[600,601,10,0,6,'health',16],
 [600,650,10,0,0,null,16],[600,700,10,0,6,null,32],
])test(`crowded short portrait keeps each bird and two low control rows ${width}×${height} ${adults}+${young}+${guests}`,async({page},info)=>{
 const w=await setup(page,width,height,young,guests,font,true,kind,adults,width===401),notice=!!kind;
 const check=async(open)=>{await controls(page,open);await expect(page.locator(room)).toHaveAttribute('data-portrait-controls','dense');await geometry(page,w,{tight:false,open,notice,dense:true});};
 await check(false);
 const boxes=()=>page.locator(room+' .game-room-bird').evaluateAll(ns=>ns.map(e=>e.getBoundingClientRect().toJSON()));
 const watching=await boxes();await check(true);expect(await boxes()).toEqual(watching);
 await expect(page.locator("[data-decor-points]")).toHaveAttribute("data-full-amount",String(w.decor.points));await expect(page.locator("[data-gold-balance]")).toHaveAttribute("data-full-amount",String(w.economy.gold));
 // Reproduce the four-line label seen with the official Chrome font.
 // Wider glyph metrics must never obscure the next row or truncate a name.
 if(width===401){
  const label=page.locator('[data-cage-guest="diamond-firetail"]>span:not(.game-home-role,.finch-media)');
  await label.evaluate(e=>e.style.letterSpacing='2px');
  await expect.poll(()=>label.evaluate(e=>e.getBoundingClientRect().height)).toBeGreaterThanOrEqual(48);
  await check(true);
  await label.evaluate(e=>e.style.letterSpacing='');
 }

 for(const bird of w.birds.filter(b=>b.home==='resident'&&b.stage==='adult')){
  const target=page.locator(room+` [data-game-scene-select][data-bird-id="${bird.id}"]`);
  await expect(target).toHaveAccessibleName(new RegExp(bird.name));
  await target.tap();await expect(page.locator('.game-care-pet-bird')).toHaveAttribute('data-care-bird-id',bird.id);
  await expect(page.locator('#game-sheet-title')).toHaveText(bird.name);
  await page.locator('#game-sheet-close').tap();await controls(page,true);
 }
 for(const v of w.encounters.cageVisitors)await visit(page,v.id);
 if(notice){await page.locator('.life-game-notice button').tap();await expect(page.locator(kind==='memorial'?'.life-memorial-panel .life-grave':'.life-care-panel .life-bird-card.is-unwell')).toHaveCount(1);await page.locator('[data-game-close-panel]').tap();}
 await check(true);
 if(font===32){await page.setViewportSize({width:390,height:844});await expect(page.locator(room)).toHaveAttribute('data-portrait-controls','normal');await page.setViewportSize({width,height});await check(true);}
 await info.attach('dense-portrait',{body:await page.screenshot(),contentType:'image/png'});expect(await record(page)).toEqual(w);
});

// Normal portrait crowding must not cover anyone in the nest or the four
// existing destinations. Use the largest legacy family and all six guests.
for(const [width,height,adults,young,kind,font,nativeVisitors=0] of [
 [320,568,10,0,'both',16],[360,640,10,0,null,16],[390,551,7,3,'memorial',16],
 [320,667,7,3,'health',32],[375,667,7,3,'both',16],
 [390,844,7,3,'health',16],[430,932,7,3,'memorial',32],[768,1024,7,3,'both',16],
 [320,601,9,1,'both',16],[320,568,7,3,'both',16],
 [320,551,10,0,'both',32],[390,741,7,3,'health',32],[400,830,7,3,'both',16],[390,831,7,3,'health',32],[600,851,7,3,null,16],
 [401,650,7,3,'both',32],[430,701,7,3,'health',32],[390,844,10,0,'both',32],[320,900,7,3,'both',16],[768,800,7,3,'both',32],
 [320,568,10,0,'both',32,6],[390,667,7,3,'health',16,3],
 // The shortest split home previously covered the entire nest with a
 // fourth row or left a mature bird untappable in watching mode.
 [320,501,10,0,'both',32],[320,501,7,3,'both',32],[320,501,8,2,'both',32],[320,501,9,1,'both',32],[320,520,7,3,'health',16],
 [320,550,7,3,'memorial',32],[390,501,10,0,'both',16],[390,501,7,3,'both',32],
 [390,550,7,3,'memorial',16],[400,550,9,1,'both',32],
 [320,501,10,0,'both',32,6],[390,520,7,3,'both',32,3],
])test(`packed portrait protects the occupied nest and every bird ${width}×${height} ${adults}+${young} native guests ${nativeVisitors}`,async({page},info)=>{
 const w=await setup(page,width,height,young,6,font,true,kind,adults,width===320,nativeVisitors),notice=!!kind;
 const check=async(open)=>{
  await controls(page,open);await expect(page.locator(room)).toHaveAttribute('data-portrait-packing',height<=550&&width<=400?'micro':width<=600?(height<=740?'rail-short':'rail'):'nest');
  await geometry(page,w,{tight:false,open,notice,dense:true});
  if(open&&width<=600){
   const bad=await page.evaluate(()=>{
    const wallet=document.querySelector('.game-field-bar .game-wallet')?.getBoundingClientRect(),title=document.querySelector('.game-world-title img')?.getBoundingClientRect(),bad=[];
    if(wallet&&title&&Math.max(0,Math.min(wallet.right,title.right)-Math.max(wallet.left,title.left))*Math.max(0,Math.min(wallet.bottom,title.bottom)-Math.max(wallet.top,title.top))>1)bad.push('wallet/title');
    for(const button of document.querySelectorAll('.game-bottom-dock[data-home-dock="true"]>button')){
     const label=button.querySelector('span'),r=label?.getBoundingClientRect(),b=button.getBoundingClientRect();
     if(!r||!r.width||!r.height||label.scrollWidth>label.clientWidth+1||label.scrollHeight>label.clientHeight+1||r.left<b.left-1||r.right>b.right+1||r.top<b.top-1||r.bottom>b.bottom+1)bad.push(button.textContent.trim());
    }
    return bad;
   });
   expect(bad).toEqual([]);
  }
 };
 await check(false);
 const boxes=()=>page.locator(room+' .game-room-bird').evaluateAll(ns=>ns.map(e=>e.getBoundingClientRect().toJSON()));
 const watching=await boxes();await check(true);expect(await boxes()).toEqual(watching);
 await expect(page.locator("[data-decor-points]")).toHaveAttribute("data-full-amount",String(w.decor.points));await expect(page.locator("[data-gold-balance]")).toHaveAttribute("data-full-amount",String(w.economy.gold));
 // Exercise the actual wide Japanese glyph metrics that previously caused
 // two official browsers to fail; no target may rely on a clipped label.
 if(width===320&&(height===551||height===501)&&nativeVisitors===0){
  const label=page.locator('[data-cage-guest="diamond-firetail"]>span:not(.game-home-role,.finch-media)');
  await label.evaluate(e=>e.style.letterSpacing='2px');
  await expect.poll(()=>label.evaluate(e=>e.getBoundingClientRect().height)).toBeGreaterThanOrEqual(height===501?25:37);
  await check(true);
  await label.evaluate(e=>e.style.letterSpacing='');
 }
 for(const bird of w.birds.filter(b=>b.home!=='departed'&&b.stage==='adult')){
  const target=page.locator(room+` [data-game-scene-select][data-bird-id="${bird.id}"]`);
  await expect(target).toHaveAccessibleName(new RegExp(bird.name));
  await target.tap();await expect(page.locator('.game-care-pet-bird')).toHaveAttribute('data-care-bird-id',bird.id);
  await expect(page.locator('#game-sheet-title')).toHaveText(bird.name);
  await page.locator('#game-sheet-close').tap();await controls(page,true);
 }
 for(const v of w.encounters.cageVisitors)await visit(page,v.id);
 if(young){const target=w.birds.find(b=>b.stage==='chick');await choose(page,target.id);await page.locator('#game-open-bird').tap();await expect(page.locator('#game-sheet-title')).toHaveText(target.name);await page.locator('#game-sheet-close').tap();await controls(page,true);}
 if(notice){await page.locator('.life-game-notice button').tap();await expect(page.locator(kind==='memorial'?'.life-memorial-panel .life-grave':'.life-care-panel .life-bird-card.is-unwell')).toHaveCount(1);await page.locator('[data-game-close-panel]').tap();}
 await check(true);
 if(font===32){
  await page.setViewportSize({width:390,height:844});await geometry(page,w,{tight:false,notice,dense:true});
  await page.setViewportSize({width,height});await check(true);
 }
 await info.attach('packed-portrait',{body:await page.screenshot(),contentType:'image/png'});
 expect(await record(page)).toEqual(w);
});


// Packed perches have no safe extra flight lane. Keep the quiet native
// gestures alive without translating a resident across a neighbor or nest.
test('packed portrait keeps quiet living gestures without displacing any bird',async({page})=>{
 const w=fixture(0,4,true,null,5);
 w.paused=false;w.settings.motion=true;for(const bird of w.birds){bird.action.kind='rest';bird.action.target=null;}
 validateWorld(w);
 await page.setViewportSize({width:320,height:667});await page.emulateMedia({reducedMotion:'no-preference'});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},NOW);
 await page.goto('');await record(page,w);await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').tap();
 await controls(page,true);await expect(page.locator(room)).toHaveAttribute('data-portrait-packing','rail-short');
 await geometry(page,w,{tight:false,dense:true});
 const native=page.locator(room+' [data-game-scene-select]');
 const boxes=()=>native.evaluateAll(ns=>ns.map(e=>({id:e.dataset.birdId,rect:e.getBoundingClientRect().toJSON(),translate:e.style.translate})));
 const initial=await boxes(),before=await record(page);
 await expect.poll(()=>page.locator(room+' [data-game-scene-select][data-home-autonomy="peck"]').count(),{timeout:12000}).toBeGreaterThan(0);
 await geometry(page,w,{tight:false,dense:true});
 expect(await boxes()).toEqual(initial);
 expect(await record(page)).toEqual(before);
});


// Packed layouts must not split visibly social birds to opposite rails.
// The same physical contacts, guest order, touch surface and saved world
// remain intact when actual reciprocal partners meet.
for(const [width,height,adults,young,guests] of [[320,551,8,2,6],[320,501,10,0,6],[430,568,6,2,6],[390,844,6,0,5]])test(`packed play and bath partners stay together without losing touch contacts ${width}×${height}`,async({page})=>{
 const pairs=[];
 const w=await setup(page,width,height,young,guests,32,true,undefined,adults,false,0,world=>{
  const grown=world.birds.filter(b=>b.stage==='adult');
  for(const [i,kind] of [[0,'play'],[1,'bath']]){
   const a=grown[i],b=grown[grown.length-1-i];
   a.action={kind,target:b.id,startedTick:world.tick};b.action={kind,target:a.id,startedTick:world.tick};
   pairs.push([a.id,b.id]);
  }
 });
 const stored=await record(page);
 for(const open of [false,true]){
  await controls(page,open);await geometry(page,w,{tight:false,open,dense:true});
  const points=await page.locator(room).evaluate((r,pairs)=>{
   const width=r.getBoundingClientRect().width;
   const p=id=>{const b=r.querySelector('[data-bird-id="'+id+'"]').getBoundingClientRect();return [b.x+b.width/2,b.bottom];};
   return pairs.map(([a,b])=>{const [x,y]=p(a),[u,v]=p(b);return {distance:Math.hypot(x-u,y-v)/width,vertical:Math.abs(y-v)};});
  },pairs);
  for(const p of points){expect(p.distance).toBeLessThan(.35);expect(p.vertical).toBeLessThan(2);}
 }
 expect(await record(page)).toEqual(stored);
});


test('a pair on a two-contact floor moves to a near rail without losing the saved family',async({page})=>{
 const pair=[];
 const w=await setup(page,320,844,0,0,32,true,undefined,10,false,0,world=>{
  const [a,b]=world.birds.slice(-2);
  a.action={kind:'play',target:b.id,startedTick:world.tick};b.action={kind:'play',target:a.id,startedTick:world.tick};
  pair.push(a.id,b.id);
 });
 const before=await record(page);
 await controls(page,true);await geometry(page,w,{tight:false,open:true,dense:true});
 const distance=await page.locator(room).evaluate((r,pair)=>{
  const point=id=>{const b=r.querySelector('[data-bird-id="'+id+'"]').getBoundingClientRect();return [b.x+b.width/2,b.bottom];};
  const [x,y]=point(pair[0]),[u,v]=point(pair[1]);return Math.hypot(x-u,y-v)/r.getBoundingClientRect().width;
 },pair);
 expect(distance).toBeLessThan(.35);expect(await record(page)).toEqual(before);
});

// The pre-existing broad game check exposed the actual regression. Keep
// its synthetic engine seed in the focused room suite as well so both
// official browsers verify the original pair, caption and distance.
test('the original naturally generated social exchange stays nearby after rotation and resize',async({page})=>{
 const stamp=Date.UTC(2026,10,2,12),w=createWorld(stamp,842911);
 w.settings.adoptionMode='auto';advanceTicks(w,261);w.paused=true;validateWorld(w);
 const active=fieldBirds(w);
 const a=active.find(b=>['play','bath'].includes(b.action.kind)&&active.some(o=>o.id===b.action.target&&o.action.target===b.id&&o.action.kind===b.action.kind&&o.action.startedTick===b.action.startedTick));
 expect(a,'fixture contains a reciprocal active social pair').toBeTruthy();
 const b=active.find(o=>o.id===a.action.target),pair=[a.id,b.id];
 expect(active).toHaveLength(11);
 await page.setViewportSize({width:320,height:1000});await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},stamp);
 await page.goto('');await record(page,w);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').tap();
 await controls(page,true);await choose(page,a.id);const stored=await record(page);
 for(const width of [320,375,390,430,1440,320]){
  await page.setViewportSize({width,height:1000});
  await expect(page.locator('.game-scene-caption .game-bubble')).toHaveText('いっしょに♪');
  await expect.poll(()=>page.evaluate(async({room,pair})=>{
   // Resize can replace the room between animation frames in WebKit.
   // Measure only the live room after both frames, not a retained node.
   await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
   const r=document.querySelector(room),captionNode=r?.closest('.game-main')?.querySelector(':scope > .game-scene-caption');
   const nodes=pair.map(id=>r?.querySelector('[data-bird-id="'+id+'"] .game-sprite'));
   if(!r?.isConnected||!captionNode?.isConnected||nodes.some(node=>!node?.isConnected))return {near:false,captionInside:false,captionHeight:false};
   const f=e=>{const b=e.getBoundingClientRect();return [b.left+b.width*.54,b.top+b.height*.975];};
   const [x,y]=f(nodes[0]),[u,v]=f(nodes[1]),caption=captionNode.getBoundingClientRect(),width=r.getBoundingClientRect().width;
   return {near:width>0&&Math.hypot(x-u,y-v)/width<.35,captionInside:caption.width>0&&caption.height>0&&caption.left>=0&&caption.top>=0&&caption.right<=innerWidth&&caption.bottom<=innerHeight,captionHeight:caption.height>0&&caption.height<60};
  },{room,pair})).toEqual({near:true,captionInside:true,captionHeight:true});
 }
 expect(await record(page)).toEqual(stored);
});
