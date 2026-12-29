import {test,expect} from '@playwright/test';
import {createWorld,createBird,renameBird,advanceTicks,feedBird,economyToken,validateWorld,DECOR_COLORS,DECOR_TIERS,equipDecoration} from '../../src/engine.js';
const NOW=Date.UTC(2026,11,17,1);
test.use({hasTouch:true});
async function record(page,w){return page.evaluate(value=>new Promise((resolve,reject)=>{const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('world');q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,t=db.transaction('world',value?'readwrite':'readonly'),s=t.objectStore('world'),r=value?s.put(value,'current'):s.get('current');t.oncomplete=()=>{db.close();resolve(r.result)};t.onerror=t.onabort=()=>reject(t.error);};}),w);}
async function start(page,w,width,height,motion=false){
 validateWorld(w);await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:motion?'no-preference':'reduce'});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.analytics.disabled','1');localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},NOW);
 await page.goto('');await record(page,w);await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').tap();
 await expect(page.locator('.game-room[data-field=home]')).toBeVisible();
}
const bird=page=>page.locator('.game-room[data-field=home] button[data-bird-id=b1]');
const toggle=page=>page.locator('.game-scene-controls-toggle');
async function open(page,value){if((await toggle(page).getAttribute('aria-expanded')==='true')!==value)await toggle(page).tap();await expect(toggle(page)).toHaveAttribute('aria-expanded',String(value));}
async function controls(page){
 return page.evaluate(()=>[...document.querySelectorAll('.game-scene-controls-toggle,.game-scene-toolbar button,.game-field-nav button,.game-bottom-dock button')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>{const r=e.getBoundingClientRect();return [e.id||e.dataset.gamePanel||e.dataset.birdStep||e.dataset.gameField||e.className,...[r.x,r.y,r.width,r.height].map(x=>Math.round(x*10)/10)];}));
}
async function feed(page){
 await open(page,true);const before=await record(page),next=structuredClone(before);
 expect(feedBird(next,'b1',NOW,economyToken(next)).changed).toBe(true);
 await bird(page).tap();await expect(page.locator('#game-sheet-title')).toHaveText(before.birds[0].name);
 await page.locator('#game-care-feed').tap();await expect.poll(()=>record(page)).toEqual(next);
 await page.locator('#game-sheet-close').tap();await expect(bird(page)).toHaveAttribute('data-action','eat');
 return next;
}
async function measure(page){
 const photo=page.locator('.game-room[data-field=home] .furnishing-feed image[data-photo-image]');
 if(await photo.count())await expect(photo).toHaveAttribute('data-photo-image','ready');
 return bird(page).evaluate(e=>{
  const room=e.closest('.game-room'),svg=room.querySelector('.furnishing-feed svg'),r=e.getBoundingClientRect(),label=e.querySelector('.game-home-role').getBoundingClientRect();
  // Find the actual glazed rim and grains in the equipped SVG, after its
  // tier/form transforms. The double vessel uses its right-hand rim.
  const visible=n=>n.getClientRects().length&&n.getBoundingClientRect().width>0&&n.closest('[data-photo-fallback]')?.getAttribute('display')!=='none'&&n.closest('[data-photo-active]')?.getAttribute('display')!=='none';
  const rims=[...svg.querySelectorAll('[data-photo-care-rim], [data-furniture-style] ellipse[fill$="-rim)"]')].filter(visible).map(n=>n.getBoundingClientRect()).sort((a,b)=>b.width-a.width||b.x-a.x);
  const rim=rims[0],form=Number(svg.dataset.form);
  const chosen=form===6?rims.filter(a=>Math.abs(a.width-rim.width)<1).sort((a,b)=>b.x-a.x)[0]:rim;
  const fx=r.x+r.width*.54,fy=r.y+r.height*.975;
  const hit=r.width>=44&&r.height>=44&&r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&[[0,0],[18,0],[-18,0],[0,18],[0,-18]].every(([dx,dy])=>e.contains(document.elementFromPoint(r.x+r.width/2+dx,r.y+r.height/2+dy)));
  const obstacles=[...document.querySelectorAll('.game-scene-toolbar button,.game-field-nav button,.game-bottom-dock button,.game-scene-controls-toggle,.game-main > .game-auto-gift,.game-main > [data-adoption-open],.game-main > .game-welcome')].filter(o=>o.getClientRects().length&&getComputedStyle(o).visibility!=='hidden');
  const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
  const clear=label.width>0&&label.height>0&&label.left>=0&&label.right<=innerWidth+1&&label.top>=0&&label.bottom<=innerHeight+1&&!obstacles.some(o=>overlap(label,o.getBoundingClientRect()));
  const text=e.querySelector('.game-home-role-label'),name=text.lastChild,textBox=text.getBoundingClientRect(),range=document.createRange();
  range.setStart(name,0);range.setEnd(name,1);const first=range.getBoundingClientRect();range.setEnd(name,name.length);const full=range.getBoundingClientRect();
  const nameFirst=first.left>=textBox.left-1&&first.right<=textBox.right+1, nameFull=full.left>=textBox.left-1&&full.right<=textBox.right+1;
  const grain=[...svg.querySelectorAll('ellipse[fill="#b89355"],ellipse[fill="#f5e4b6"],ellipse[fill="#c7aa71"],ellipse[fill="#968151"],ellipse[fill="#f7edce"],ellipse[fill="#b8a072"]')].filter(visible).map(n=>n.getBoundingClientRect());
  const sr=e.querySelector('.game-sprite').getBoundingClientRect();
  const aligned=Math.abs(fx-sr.x-sr.width*.54)<1&&Math.abs(fy-sr.y-sr.height*.975)<1;
  const beakX=sr.x+sr.width*.14,beakY=sr.y+sr.height*.89;
  const distance=Math.min(...grain.map(g=>Math.hypot(beakX-g.x-g.width/2,beakY-g.y-g.height/2)));
  return {hit,clear,nameFirst,nameFull,aligned,form,pose:e.querySelector('.game-sprite').dataset.pose,anchor:matchMedia('(max-width:600px)').matches?e.dataset.tallAnchor:e.dataset.anchor,nearRim:!!chosen&&fx>=chosen.left-2&&fx<=chosen.right+2&&fy>=chosen.top-3&&fy<=chosen.bottom+3,nearGrain:!!chosen&&distance<=Math.max(7,chosen.width*.33)};
 });
}
const sizes=[[320,501],[320,568],[390,550],[390,844],[430,650],[600,850],[768,1024],[1440,900]];
for(const [i,color] of DECOR_COLORS.entries())for(const [j,tier] of DECOR_TIERS.entries())test(`ordinary feed reaches equipped ${color.id}/${tier.id} rim`,async({page},info)=>{
 const [width,height]=sizes[(i+j*3)%sizes.length],w=createWorld(NOW,1);
 // All fixture shapes and finishes are owned and equipped synthetically.
 w.birds[0].needs.food=40;renameBird(w,'b1','おもち');w.paused=true;w.lastUpdated=NOW;w.settings.motion=false;w.settings.careSound=false;
 w.decor.lifetimePoints=400;
 const item={id:`feed-${color.id}-${tier.id}`,slot:'feed',color:color.id,tier:tier.id};if(!w.decor.inventory.some(x=>x.id===item.id))w.decor.inventory.push(item);equipDecoration(w,item.id);
 await start(page,w,width,height);await open(page,true);
 const before=await controls(page),expected=await feed(page);await expect(page.locator('.furnishing-feed svg')).toHaveAttribute('data-form',String(i));
 await expect.poll(()=>controls(page)).toEqual(before);
 for(const font of [16,32]){
  await page.evaluate(font=>{document.documentElement.style.fontSize=font+'px';dispatchEvent(new Event('resize'));},font);
  for(const mode of [true,false]){
   await open(page,mode);
   await expect.poll(()=>measure(page)).toEqual({hit:true,clear:true,nameFirst:true,nameFull:font===16?true:expect.any(Boolean),aligned:true,form:i,pose:expect.stringMatching(/^(peck|left)$/),anchor:'home-meal-contact',nearRim:true,nearGrain:true});
  }
 }
 await page.screenshot({path:info.outputPath('meal.png'),animations:'disabled'});
 await bird(page).tap();await expect(page.locator('#game-sheet-title')).toHaveText('おもち');
 expect(await record(page)).toEqual(expected);
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').tap();
 await expect(bird(page)).toHaveAttribute(width<=600?'data-tall-anchor':'data-anchor','home-meal-contact');
 expect(await record(page)).toEqual(expected);
});
for(const [width,height] of [[320,501],[390,844]])test(`meal stays on the real rim with motion on at ${width}`,async({page})=>{
 const w=createWorld(NOW,1);w.birds[0].needs.food=40;w.paused=false;w.lastUpdated=NOW;w.settings.motion=true;w.settings.careSound=false;
 await start(page,w,width,height,true);const expected=await feed(page);
 await expect(bird(page)).toHaveAttribute(width<=600?'data-tall-anchor':'data-anchor','home-meal-contact');const initial=await bird(page).boundingBox();
 const samples=await bird(page).evaluate(e=>new Promise(resolve=>{const start=performance.now(),first=e.getBoundingClientRect(),poses=new Set();let moved=false;function check(){const node=document.querySelector('.game-room[data-field=home] button[data-bird-id=b1]'),r=node.getBoundingClientRect();poses.add(node.querySelector('.game-sprite').dataset.pose);moved||=Math.abs(r.x-first.x)>1||Math.abs(r.y-first.y)>1;if(performance.now()-start>=8000)return resolve({moved,poses:[...poses]});requestAnimationFrame(check);}check();}));
 expect(samples.moved).toBe(false);expect(samples.poses.every(p=>['peck','left','rest'].includes(p))).toBe(true);expect(samples.poses).toContain('peck');
 await page.emulateMedia({reducedMotion:'reduce'});await expect.poll(()=>bird(page).boundingBox()).toEqual(initial);
 expect(await record(page)).toEqual(expected);
});
for(const kind of ['compact','family','nest'])test(`feeding preserves ${kind} access and uses the bowl when the family fits`,async({page})=>{
 const w=createWorld(NOW,1);w.birds[0].needs.food=40;w.paused=true;w.lastUpdated=NOW;w.settings.motion=false;w.settings.careSound=false;
 if(kind==='family')createBird(w,{home:'resident'});
 if(kind==='nest')createBird(w,{home:'resident',stage:'chick'});
 await start(page,w,kind==='compact'?844:390,kind==='compact'?390:844);
 const expected=await feed(page);
 if(kind==='family'||kind==='nest'){
  await expect(bird(page)).toHaveAttribute('data-tall-anchor','home-meal-contact');
  await expect.poll(async()=>{const a=await measure(page);return {hit:a.hit,clear:a.clear,nameFirst:a.nameFirst,nearRim:a.nearRim,nearGrain:a.nearGrain,aligned:a.aligned};}).toEqual({hit:true,clear:true,nameFirst:true,nearRim:true,nearGrain:true,aligned:true});
  if(kind==='family'){
   const other=page.locator('.game-room[data-field=home] button[data-bird-id=b2]'),r=await other.boundingBox();
   expect(r.width).toBeGreaterThanOrEqual(44);expect(r.height).toBeGreaterThanOrEqual(44);
   await other.tap();await expect(page.locator('#game-sheet-title')).toHaveText(expected.birds[1].name);await page.locator('#game-sheet-close').tap();
  }else{
   const chick=page.locator('.game-room[data-field=home] .game-nestling[data-bird-id=b2]');await expect(chick).toBeVisible();
   await expect(chick.locator('.game-sprite')).toHaveAttribute('data-stage','chick');
  }
 }else await expect(bird(page)).not.toHaveAttribute('data-anchor','home-meal-contact');
 await bird(page).tap();await expect(page.locator('#game-sheet-title')).toHaveText(expected.birds[0].name);expect(await record(page)).toEqual(expected);
});
for(const [width,height] of [[360,501],[430,501],[480,501],[600,650],[601,650],[844,501],[1024,600],[1024,768],[1280,720]])test(`meal remains reachable across room boundary ${width}x${height}`,async({page})=>{
 const w=createWorld(NOW,1);w.birds[0].needs.food=40;renameBird(w,'b1','おもち');w.paused=true;w.lastUpdated=NOW;w.settings.motion=false;w.settings.careSound=false;
 await start(page,w,width,height);const expected=await feed(page);
 const fallback=[[430,501],[480,501],[844,501],[1024,600]].some(([w,h])=>w===width&&h===height);
 const attribute=width<=600?'data-tall-anchor':'data-anchor';
 if(fallback)await expect(bird(page)).not.toHaveAttribute(attribute,'home-meal-contact');
 else await expect(bird(page)).toHaveAttribute(attribute,'home-meal-contact');
 for(const font of [16,32]){
  await page.evaluate(font=>{document.documentElement.style.fontSize=font+'px';dispatchEvent(new Event('resize'));},font);
  for(const mode of [true,false]){
   await open(page,mode);
   await expect.poll(async()=>{const result=await measure(page);return {hit:result.hit,clear:result.clear,nameFirst:result.nameFirst,nameFull:font===16?result.nameFull:true,grounded:fallback||result.nearRim&&result.nearGrain&&result.aligned};}).toEqual({hit:true,clear:true,nameFirst:true,nameFull:true,grounded:true});
  }
 }
 await bird(page).tap();await expect(page.locator('#game-sheet-title')).toHaveText('おもち');expect(await record(page)).toEqual(expected);
});

for(const color of ['sakura','cinnamon','silver'])test(`native ${color} peck art reaches the same actual bowl`,async({page},info)=>{
 const w=createWorld(NOW,1);w.birds[0].color=color;w.birds[0].needs.food=40;renameBird(w,'b1','おもち');w.paused=true;w.lastUpdated=NOW;w.settings.motion=false;w.settings.careSound=false;
 await start(page,w,320,501);const expected=await feed(page);
 await expect(bird(page).locator('.game-sprite')).toHaveAttribute('data-color',color);
 await expect.poll(()=>measure(page)).toEqual({hit:true,clear:true,nameFirst:true,nameFull:true,aligned:true,form:0,pose:expect.stringMatching(/^(peck|left)$/),anchor:'home-meal-contact',nearRim:true,nearGrain:true});
 await page.screenshot({path:info.outputPath('color-meal.png'),animations:'disabled'});
 await bird(page).tap();await expect(page.locator('#game-sheet-title')).toHaveText('おもち');expect(await record(page)).toEqual(expected);
});
test('ordinary next story tick ends the meal without moving the controls or rewriting the save',async({page})=>{
 const w=createWorld(NOW,1);w.birds[0].needs.food=40;w.paused=false;w.lastUpdated=NOW;w.settings.motion=false;w.settings.careSound=false;
 await start(page,w,390,844);const expected=await feed(page);
 await expect(bird(page)).toHaveAttribute('data-tall-anchor','home-meal-contact');
 await page.evaluate(()=>{document.documentElement.style.fontSize='32px';dispatchEvent(new Event('resize'));});
 const controlBoxes=await controls(page),next=structuredClone(expected);
 for(let i=0;i<8&&next.birds[0].action.kind==='eat';i++)advanceTicks(next,1);
 expect(next.birds[0].action.kind).not.toBe('eat');validateWorld(next);
 await record(page,next);await expect(bird(page)).toHaveAttribute('data-action',next.birds[0].action.kind,{timeout:12000});
 await expect(bird(page)).not.toHaveAttribute('data-tall-anchor','home-meal-contact');
 await expect.poll(()=>controls(page)).toEqual(controlBoxes);
 expect(await record(page)).toEqual(next);
 await bird(page).tap();await expect(page.locator('#game-sheet-title')).toHaveText(next.birds[0].name);
});
