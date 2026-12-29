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
const bird=(page,id='b1')=>page.locator('.game-room[data-field=home] button[data-bird-id='+id+']');
const toggle=page=>page.locator('.game-scene-controls-toggle');
async function open(page,value){if((await toggle(page).getAttribute('aria-expanded')==='true')!==value)await toggle(page).tap();await expect(toggle(page)).toHaveAttribute('aria-expanded',String(value));}
async function controls(page){
 return page.evaluate(()=>[...document.querySelectorAll('.game-scene-controls-toggle,.game-scene-toolbar button,.game-field-nav button,.game-bottom-dock button')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>{const r=e.getBoundingClientRect();return [e.id||e.dataset.gamePanel||e.dataset.birdStep||e.dataset.gameField||e.className,...[r.x,r.y,r.width,r.height].map(x=>Math.round(x*10)/10)];}));
}
async function feed(page,id){
 await open(page,true);const before=await record(page),next=structuredClone(before);
 expect(feedBird(next,id,NOW,economyToken(next)).changed).toBe(true);
 await bird(page,id).tap();await expect(page.locator('#game-sheet-title')).toHaveText(before.birds.find(b=>b.id===id).name);
 await page.locator('#game-care-feed').tap();await expect.poll(()=>record(page)).toEqual(next);
 await page.locator('#game-sheet-close').tap();await expect(bird(page,id)).toHaveAttribute('data-action','eat');
 return next;
}
async function measure(page,id){
 const photo=page.locator('.game-room[data-field=home] .furnishing-feed image[data-photo-image]');
 if(await photo.count())await expect(photo).toHaveAttribute('data-photo-image','ready');
 return bird(page,id).evaluate(e=>{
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
  const young=e.querySelector('.game-sprite').dataset.stage==='juvenile',beakX=sr.x+sr.width*(young?.94:.14),beakY=sr.y+sr.height*(young?.93:.89);
  const distance=Math.min(...grain.map(g=>Math.hypot(beakX-g.x-g.width/2,beakY-g.y-g.height/2)));
  const otherLabels=[...room.querySelectorAll('button[data-bird-id]')].filter(o=>o!==e).map(o=>o.querySelector('.game-home-role').getBoundingClientRect());
  const labelsClear=otherLabels.every(o=>!overlap(label,o));
  return {labelsClear,hit,clear,nameFirst,nameFull,aligned,form,pose:e.querySelector('.game-sprite').dataset.pose,anchor:matchMedia('(max-width:600px)').matches?e.dataset.tallAnchor:e.dataset.anchor,nearRim:!!chosen&&fx>=chosen.left-2&&fx<=chosen.right+2&&fy>=chosen.top-3&&fy<=chosen.bottom+3,nearGrain:!!chosen&&distance<=Math.max(7,chosen.width*.33)};
 });
}

for(const count of [1,2,5])for(const [width,height] of [[320,501],[390,844],[430,650],[1440,900]])test(`each mixed-age meal reaches the real feeder in a ${count}-bird room ${width}×${height}`,async({page})=>{
 const w=createWorld(NOW,1);renameBird(w,'b1','おもち');if(count===1)w.birds[0].stage='juvenile';
 for(let i=1;i<count;i++)createBird(w,{home:'resident',stage:i%2?'juvenile':'adult',name:['','まめ','こめ','しお','もち'][i]});
 for(const b of w.birds)b.needs.food=40;
 w.paused=true;w.lastUpdated=NOW;w.settings.motion=false;w.settings.careSound=false;
 await start(page,w,width,height);await open(page,true);
 const rail=await controls(page);
 for(const b of w.birds){
  const expected=await feed(page,b.id);
  for(const font of [16,32]){
   await page.evaluate(font=>{document.documentElement.style.fontSize=font+'px';dispatchEvent(new Event('resize'));},font);
   for(const mode of [true,false]){
    await open(page,mode);
    await expect.poll(async()=>{
     const a=await measure(page,b.id);
     return {labelsClear:a.labelsClear,hit:a.hit,clear:a.clear,nameFirst:a.nameFirst,nameFull:font===16?a.nameFull:true,aligned:a.aligned,anchor:a.anchor,nearRim:a.nearRim,nearGrain:a.nearGrain};
    }).toEqual({labelsClear:true,hit:true,clear:true,nameFirst:true,nameFull:true,aligned:true,anchor:'home-meal-contact',nearRim:true,nearGrain:true});
    for(const other of w.birds.filter(o=>o.id!==b.id)){
     const d=await measure(page,other.id);
     expect(d.hit&&d.clear&&d.labelsClear&&d.nameFirst&&(font===32||d.nameFull),other.id).toBe(true);
     expect(d.anchor).not.toBe('home-meal-contact');
     if((await bird(page,other.id).getAttribute('data-action'))==='eat')expect(d.pose).not.toBe('peck');
    }
    expect(await record(page)).toEqual(expected);
   }
  }
  await page.evaluate(()=>{document.documentElement.style.fontSize='16px';dispatchEvent(new Event('resize'));});await open(page,true);
  expect(await controls(page)).toEqual(rail);
 }
 const saved=await record(page),last=w.birds.at(-1).id;
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').tap();
 await expect(bird(page,last)).toHaveAttribute(width<=600?'data-tall-anchor':'data-anchor','home-meal-contact');
 expect(await record(page)).toEqual(saved);
});


for(const [i,color] of DECOR_COLORS.entries())for(const [j,plumage] of ['white','sakura','cinnamon','silver'].entries())test(`young ${plumage} eats at actual ${color.id} bowl`,async({page},info)=>{
 const w=createWorld(NOW,1);w.birds[0].stage='juvenile';w.birds[0].color=plumage;renameBird(w,'b1','おもち');w.birds[0].needs.food=40;
 w.paused=true;w.lastUpdated=NOW;w.settings.motion=false;w.settings.careSound=false;w.decor.lifetimePoints=400;
 const tier=DECOR_TIERS[(i+j)%3],item={id:`feed-${color.id}-${tier.id}`,slot:'feed',color:color.id,tier:tier.id};
 if(!w.decor.inventory.some(x=>x.id===item.id))w.decor.inventory.push(item);equipDecoration(w,item.id);
 const [width,height]=[[320,501],[390,844],[430,650],[1440,900]][(i+j)%4];
 await start(page,w,width,height);await expect(page.locator('.furnishing-feed svg')).toHaveAttribute('data-form',String(i));
 const expected=await feed(page,'b1');const a=await measure(page,'b1');
 expect(a.hit&&a.clear&&a.labelsClear&&a.nameFull&&a.aligned&&a.nearRim&&a.nearGrain,a.anchor+' '+a.pose).toBe(true);
 expect(a.anchor).toBe('home-meal-contact');
 expect(await record(page)).toEqual(expected);
 if(j===0)await page.screenshot({path:info.outputPath('juvenile-'+color.id+'.png'),animations:'disabled'});
});
test('mixed-age feeder holds its latest young diner in motion and respects reduced motion',async({page},info)=>{
 const w=createWorld(NOW,1);renameBird(w,'b1','おもち');createBird(w,{home:'resident',name:'まめ'});createBird(w,{home:'resident',stage:'juvenile',name:'こめ'});
 for(const b of w.birds)b.needs.food=40;
 w.paused=false;w.lastUpdated=NOW;w.settings.motion=true;w.settings.careSound=false;
 await start(page,w,390,844,true);await open(page,true);const rail=await controls(page);
 for(const id of ['b1','b2']){
  await feed(page,id);
  await expect.poll(async()=>{const a=await measure(page,id);return a.hit&&a.clear&&a.nearRim&&a.nearGrain;},{timeout:1200}).toBe(true);
  expect(await controls(page)).toEqual(rail);
 }
 const expected=await feed(page,'b3');expect(await controls(page)).toEqual(rail);
 await expect(bird(page,'b3')).toHaveAttribute('data-tall-anchor','home-meal-contact');
 await expect.poll(async()=>{const a=await measure(page,'b3');return a.hit&&a.clear&&a.nearRim&&a.nearGrain;},{timeout:1200}).toBe(true);
 const startBox=await bird(page,'b3').boundingBox();
 const sample=await page.evaluate(()=>new Promise(resolve=>{
  const start=performance.now(),poses=new Set(),bad=new Set(),first=document.querySelector('[data-bird-id=b3].game-room-bird').getBoundingClientRect();let moved=false;
  function tick(){
   for(const e of document.querySelectorAll('.game-room[data-field=home] button[data-bird-id]')){
    const pose=e.querySelector('.game-sprite').dataset.pose,r=e.getBoundingClientRect();
    if(e.dataset.birdId==='b3'){poses.add(pose);moved||=Math.abs(r.x-first.x)>1||Math.abs(r.y-first.y)>1;}
    else if(pose==='peck')bad.add(e.dataset.birdId);
   }
   if(performance.now()-start>=8000)return resolve({moved,poses:[...poses],bad:[...bad]});
   requestAnimationFrame(tick);
  }tick();
 }));
 expect(sample.moved).toBe(false);expect(sample.bad).toEqual([]);expect(sample.poses).toContain('peck');
 await page.emulateMedia({reducedMotion:'reduce'});await expect.poll(()=>bird(page,'b3').boundingBox()).toEqual(startBox);
 await expect.poll(async()=>{const a=await measure(page,'b3');return a.hit&&a.clear&&a.nearRim&&a.nearGrain;}).toBe(true);
 expect(await record(page)).toEqual(expected);expect(await controls(page)).toEqual(rail);
 await page.screenshot({path:info.outputPath('young-shared-feeder.png'),animations:'disabled'});
});
