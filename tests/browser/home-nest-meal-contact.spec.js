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
async function open(page,value){const wanted=String(value),current=await toggle(page).getAttribute('aria-expanded');if(current!==wanted){await toggle(page).tap();await expect(toggle(page)).toHaveAttribute('aria-expanded',wanted);}else expect(current).toBe(wanted);}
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
async function measureBirds(page,ids,includeNest=false){
 const photo=page.locator('.game-room[data-field=home] .furnishing-feed image[data-photo-image]');
 if(await photo.count())await expect(photo).toHaveAttribute('data-photo-image','ready');
 // Layout reads for the same unchanged room are one snapshot, not a separate
 // browser round trip (and repeated photo-ready wait) for every sibling.
 return page.locator('.game-room[data-field=home]').evaluate((room,{ids,includeNest})=>{
  const svg=room.querySelector('.furnishing-feed svg'),nodes=[...room.querySelectorAll('button[data-bird-id]')];
  for(const image of room.querySelectorAll('.furnishing-feed image[data-photo-image]')){
   if(image.getAttribute('data-photo-image')!=='ready')throw new Error('Feeder photo not ready during measurement');
  }
  // Find the actual glazed rim and grains in the equipped SVG, after its
  // tier/form transforms. The double vessel uses its right-hand rim.
  const visible=n=>n.getClientRects().length&&n.getBoundingClientRect().width>0&&n.closest('[data-photo-fallback]')?.getAttribute('display')!=='none'&&n.closest('[data-photo-active]')?.getAttribute('display')!=='none';
  const rims=[...svg.querySelectorAll('[data-photo-care-rim], [data-furniture-style] ellipse[fill$="-rim)"]')].filter(visible).map(n=>n.getBoundingClientRect()).sort((a,b)=>b.width-a.width||b.x-a.x);
  const rim=rims[0],form=Number(svg.dataset.form);
  const chosen=form===6?rims.filter(a=>Math.abs(a.width-rim.width)<1).sort((a,b)=>b.x-a.x)[0]:rim;
  const obstacles=[...document.querySelectorAll('.game-scene-toolbar button,.game-field-nav button,.game-bottom-dock button,.game-scene-controls-toggle,.game-main > .game-auto-gift,.game-main > [data-adoption-open],.game-main > .game-welcome')].filter(o=>o.getClientRects().length&&getComputedStyle(o).visibility!=='hidden').map(o=>o.getBoundingClientRect());
  const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
  const labels=new Map(nodes.map(e=>[e,e.querySelector('.game-home-role').getBoundingClientRect()]));
  const grain=[...svg.querySelectorAll('ellipse[fill="#b89355"],ellipse[fill="#f5e4b6"],ellipse[fill="#c7aa71"],ellipse[fill="#968151"],ellipse[fill="#f7edce"],ellipse[fill="#b8a072"]')].filter(visible).map(n=>n.getBoundingClientRect());
  const narrow=matchMedia('(max-width:600px)').matches;
  const birds=ids.map(id=>{
   const matches=nodes.filter(e=>e.dataset.birdId===id);
   if(matches.length!==1)throw new Error('Expected one scene bird '+id+', found '+matches.length);
   const e=matches[0],r=e.getBoundingClientRect(),label=labels.get(e);
   const fx=r.x+r.width*.54,fy=r.y+r.height*.975;
   const hit=r.width>=44&&r.height>=44&&r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&[[0,0],[18,0],[-18,0],[0,18],[0,-18]].every(([dx,dy])=>e.contains(document.elementFromPoint(r.x+r.width/2+dx,r.y+r.height/2+dy)));
   const clear=label.width>0&&label.height>0&&label.left>=0&&label.right<=innerWidth+1&&label.top>=0&&label.bottom<=innerHeight+1&&!obstacles.some(o=>overlap(label,o));
   const text=e.querySelector('.game-home-role-label'),name=text.lastChild,textBox=text.getBoundingClientRect(),range=document.createRange();
   range.setStart(name,0);range.setEnd(name,1);const first=range.getBoundingClientRect();range.setEnd(name,name.length);const full=range.getBoundingClientRect();
   const nameFirst=first.left>=textBox.left-1&&first.right<=textBox.right+1, nameFull=full.left>=textBox.left-1&&full.right<=textBox.right+1;
   const sprite=e.querySelector('.game-sprite'),sr=sprite.getBoundingClientRect();
   const aligned=Math.abs(fx-sr.x-sr.width*.54)<1&&Math.abs(fy-sr.y-sr.height*.975)<1;
   const young=sprite.dataset.stage==='juvenile',beakX=sr.x+sr.width*(young?.94:.14),beakY=sr.y+sr.height*(young?.93:.89);
   const distance=Math.min(...grain.map(g=>Math.hypot(beakX-g.x-g.width/2,beakY-g.y-g.height/2)));
   const labelsClear=nodes.filter(o=>o!==e).every(o=>!overlap(label,labels.get(o)));
   return {id,action:e.dataset.action,labelsClear,hit,clear,nameFirst,nameFull,aligned,form,pose:sprite.dataset.pose,anchor:narrow?e.dataset.tallAnchor:e.dataset.anchor,nearRim:!!chosen&&fx>=chosen.left-2&&fx<=chosen.right+2&&fy>=chosen.top-3&&fy<=chosen.bottom+3,nearGrain:!!chosen&&distance<=Math.max(7,chosen.width*.33)};
  });
  if(!includeNest)return birds;
  const nest=[...room.querySelectorAll('.game-nestling')].map(n=>{
   const r=n.getBoundingClientRect(),sprite=n.querySelector('.game-sprite'),sr=sprite.getBoundingClientRect();
   return {id:n.dataset.birdId,stage:sprite.dataset.stage,anchor:narrow?n.dataset.tallAnchor:n.dataset.anchor,pos:[r.x,r.y,r.width,r.height].map(x=>Math.round(x*10)/10),visible:sr.width>0&&sr.height>0&&sr.left>=-1&&sr.right<=innerWidth+1&&sr.top>=-1&&sr.bottom<=innerHeight+1&&!nodes.some(b=>overlap(sr,b.getBoundingClientRect())||overlap(sr,labels.get(b))),labelHidden:!n.querySelector('.game-home-role').getClientRects().length};
  });
  return {birds,nest};
 },{ids,includeNest});
}
async function measure(page,id){return (await measureBirds(page,[id]))[0];}

// Nest geometry is immutable within each display mode, including all hatchlings.
async function nestGeometry(page){
 return page.evaluate(()=>{
  const room=document.querySelector('.game-room[data-field=home]'),nests=[...room.querySelectorAll('.game-nestling')],grown=[...room.querySelectorAll('button[data-bird-id]')];
  const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
  return nests.map(n=>{
   const r=n.getBoundingClientRect(),sprite=n.querySelector('.game-sprite'),sr=sprite.getBoundingClientRect();
   return {id:n.dataset.birdId,stage:sprite.dataset.stage,anchor:matchMedia('(max-width:600px)').matches?n.dataset.tallAnchor:n.dataset.anchor,pos:[r.x,r.y,r.width,r.height].map(x=>Math.round(x*10)/10),visible:sr.width>0&&sr.height>0&&sr.left>=-1&&sr.right<=innerWidth+1&&sr.top>=-1&&sr.bottom<=innerHeight+1&&!grown.some(b=>overlap(sr,b.getBoundingClientRect())||overlap(sr,b.querySelector('.game-home-role').getBoundingClientRect())),labelHidden:!n.querySelector('.game-home-role').getClientRects().length};
  });
 });
}
async function select(page,id){
 await open(page,true);const face=page.locator('.game-scene-toolbar .game-bird-carousel-face');
 for(let i=0;i<12&&await face.getAttribute('data-bird-id')!==id;i++)await page.locator('.game-scene-toolbar [data-bird-step="1"]').tap();
 await expect(face).toHaveAttribute('data-bird-id',id);
}
for(const [count,nestCount] of [[1,1],[2,2],[3,3],[4,4],[5,5]])for(const [width,height] of [[320,501],[390,844],[430,650],[1440,900]])test(`real feeder while ${nestCount} young stay in their nest with ${count} grown birds ${width}×${height}`,async({page},info)=>{
 const w=createWorld(NOW,1);renameBird(w,'b1','おもち');
 for(let i=1;i<count;i++)createBird(w,{home:'resident',stage:i===2||i===4?'juvenile':'adult',sex:i===1?'male':'female',name:['','まめ','こめ','しお','もち'][i]});
 const grown=w.birds.slice();
 const nest=Array.from({length:nestCount},(_,i)=>createBird(w,{home:'resident',stage:i%2?'egg':'chick',name:'ひな'+(i+1),parents:count>1?grown.slice(0,2).map(b=>b.id):[],generation:1}));
 for(const b of grown)b.needs.food=40;
 w.paused=true;w.lastUpdated=NOW;w.settings.motion=false;w.settings.careSound=false;
 await start(page,w,width,height);await open(page,true);
 const rail=await controls(page), baseline=new Map(),fallback=width===320&&count>=4;
 const modes=[16,32];
 async function font(size){await page.evaluate(size=>{document.documentElement.style.fontSize=size+'px';dispatchEvent(new Event('resize'));},size);}
 for(const size of modes){await font(size);for(const mode of [true,false]){
  await open(page,mode);const g=await nestGeometry(page);expect(g.map(x=>x.id)).toEqual(nest.map(x=>x.id));expect(g.every(x=>x.visible&&x.labelHidden)).toBe(true);baseline.set(size+':'+mode,g);
 }}
 await font(16);await open(page,true);
 for(const b of grown){
  const expected=await feed(page,b.id);
  for(const size of modes){await font(size);for(const mode of [true,false]){
   await open(page,mode);
   const ids=grown.map(o=>o.id);
   let snapshot;
   await expect.poll(async()=>{
    snapshot=await measureBirds(page,ids,true);
    const a=snapshot.birds.find(d=>d.id===b.id);
    return {active:{labelsClear:a.labelsClear,hit:a.hit,clear:a.clear,nameFirst:a.nameFirst,nameFull:size===16?a.nameFull:true,aligned:a.aligned,anchor:fallback?a.anchor!=='home-meal-contact':a.anchor==='home-meal-contact',nearRim:fallback||a.nearRim,nearGrain:fallback||a.nearGrain},nest:snapshot.nest};
   }).toEqual({active:{labelsClear:true,hit:true,clear:true,nameFirst:true,nameFull:true,aligned:true,anchor:true,nearRim:true,nearGrain:true},nest:baseline.get(size+':'+mode)});
   expect(snapshot.birds.map(d=>d.id)).toEqual(ids);
   const others=ids.filter(id=>id!==b.id);
   if(others.length){
    const measured=snapshot.birds.filter(d=>d.id!==b.id);
    expect(measured.map(d=>d.id)).toEqual(others);
    for(const d of measured){
     expect(d.hit&&d.clear&&d.labelsClear&&d.nameFirst&&(size===32||d.nameFull),d.id).toBe(true);
     expect(d.anchor).not.toBe('home-meal-contact');
     if(!fallback&&d.action==='eat')expect(d.pose).not.toBe('peck');
    }
   }
   expect(await record(page)).toEqual(expected);
  }}
  await font(16);await open(page,true);expect(await controls(page)).toEqual(rail);
 }
 const saved=await record(page),last=grown.at(-1).id;
 // Nestling identities remain available through the same picker, even while a parent or sibling eats.
 for(const n of nest){await select(page,n.id);await expect(page.locator('.game-bird-carousel-face strong')).toHaveText(n.name);expect(await nestGeometry(page)).toEqual(baseline.get('16:true'));expect(await record(page)).toEqual(saved);}
 await select(page,last);
 await page.screenshot({path:info.outputPath('nest-feeder.png'),animations:'disabled'});
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').tap();await open(page,true);
 if(fallback)await expect(bird(page,last)).not.toHaveAttribute(width<=600?'data-tall-anchor':'data-anchor','home-meal-contact');
 else await expect(bird(page,last)).toHaveAttribute(width<=600?'data-tall-anchor':'data-anchor','home-meal-contact');
 expect(await nestGeometry(page)).toEqual(baseline.get('16:true'));expect(await record(page)).toEqual(saved);
});

for(const [width,height] of [[320,501],[390,844]])test(`nest stays visible while the shared feeder holds its latest young diner in motion ${width}×${height}`,async({page},info)=>{
 const w=createWorld(NOW,1);renameBird(w,'b1','おもち');createBird(w,{home:'resident',name:'まめ',sex:'male'});createBird(w,{home:'resident',stage:'juvenile',name:'こめ'});
 for(const b of w.birds)b.needs.food=40;
 createBird(w,{home:'resident',stage:'chick',name:'ひな',parents:['b1','b2'],generation:1});createBird(w,{home:'resident',stage:'egg',name:'たまご',parents:['b1','b2'],generation:1});
 w.paused=false;w.lastUpdated=NOW;w.settings.motion=true;w.settings.careSound=false;
 await start(page,w,width,height,true);await open(page,true);const rail=await controls(page),nest=await nestGeometry(page);expect(nest.every(n=>n.visible&&n.labelHidden)).toBe(true);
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
 expect(await record(page)).toEqual(expected);expect(await controls(page)).toEqual(rail);expect(await nestGeometry(page)).toEqual(nest);
 await page.screenshot({path:info.outputPath('young-shared-feeder.png'),animations:'disabled'});
});
