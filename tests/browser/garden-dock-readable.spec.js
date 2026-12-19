import {test,expect} from '@playwright/test';
import {setup} from '../fixtures/garden-terrain-browser.js';
test.use({hasTouch:true});
const saved=page=>page.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('buncho-ureshi-garden-v1',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,t=db.transaction('world','readonly'),q=t.objectStore('world').get('current');t.oncomplete=()=>{db.close();resolve(q.result)};t.onerror=()=>reject(t.error)}}));
const labels={observe:'さがす',friends:'友だち',companions:'おとも',about:'庭の本'};
const dock=page=>page.locator('.finch-garden-dock');
async function layout(page){return page.evaluate(()=>{
 const R=n=>{const r=n.getBoundingClientRect();return {l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,h:r.height}};
 const summaries=[...document.querySelectorAll('.finch-garden-dock>details:not([open])>summary')].map(n=>{const range=document.createRange();range.selectNodeContents(n);const box=R(n);const hit=document.elementFromPoint((box.l+box.r)/2,(box.t+box.b)/2);return {id:n.parentNode.dataset.gardenDetails,text:n.innerText,font:parseFloat(getComputedStyle(n).fontSize),box,hit:n.contains(hit),textBoxes:[...range.getClientRects()].filter(r=>r.width>0&&r.height>0).map(r=>({l:r.left,r:r.right,t:r.top,b:r.bottom}))}});
 const stage=document.querySelector('.finch-garden-stage');const birds=[...stage.querySelectorAll('.finch-garden-image-plane>button')].map(n=>{const box=R(n),label=n.querySelector(':scope>.finch-friend-name,:scope>span:not(.garden-bird-sprite)');return {box,label:label?R(label):null,hit:n.contains(document.elementFromPoint((box.l+box.r)/2,(box.t+box.b)/2))}});
 const stories=[...document.querySelectorAll('.finch-garden>details[name="garden-story"]:not([open])>summary')].map(n=>{const label=n.querySelector('.garden-story-label'),range=document.createRange();range.selectNodeContents(label);const box=R(n),hit=document.elementFromPoint((box.l+box.r)/2,(box.t+box.b)/2);return {id:n.parentNode.dataset.gardenDetails,text:label.textContent,font:parseFloat(getComputedStyle(label).fontSize),box,hit:n.contains(hit),textBoxes:[...range.getClientRects()].filter(r=>r.width>0&&r.height>0).map(r=>({l:r.left,r:r.right,t:r.top,b:r.bottom}))}});
 return {summaries,birds,stories};
 });}
const overlap=(a,b)=>a&&b&&Math.min(a.r,b.r)-Math.max(a.l,b.l)>.25&&Math.min(a.b,b.b)-Math.max(a.t,b.t)>.25;
for(const [width,height,root,id,roster] of [[320,568,16,'komorebi',false],[320,568,32,'komorebi',false],[320,568,32,'mizukagami','maximum'],[390,844,32,'mizukagami','maximum'],[430,932,32,'komorebi','maximum'],[667,375,32,'komorebi',false]])test(`four garden tools remain readable ${width}x${height}, ${root}px ${id} ${roster}`,async({page},info)=>{
 await page.emulateMedia({reducedMotion:'reduce'});await setup(page,id,width,false,roster,{nativeSource:true,height,prepareWorld:w=>{w.paused=true}});await page.evaluate(px=>document.documentElement.style.fontSize=px+'px',root);await page.clock.runFor(350);
 const world=await saved(page),snapshot=await layout(page);expect(snapshot.summaries).toHaveLength(4);expect(snapshot.birds.length).toBe(roster==='maximum'?10:5);
 for(const s of snapshot.summaries){expect(s.text.trim()).toBe((root===32&&width<600?{observe:'みる',friends:'友達',companions:'お供',about:'案内'}:labels)[s.id]);expect(s.font).toBeGreaterThanOrEqual(root===32?30:15);expect(s.hit).toBe(true);expect(s.box.w).toBeGreaterThanOrEqual(44);expect(s.box.h).toBeGreaterThanOrEqual(44);expect(s.box.l).toBeGreaterThanOrEqual(0);expect(s.box.r).toBeLessThanOrEqual(width);
  expect(s.textBoxes.length).toBeGreaterThan(0);for(const t of s.textBoxes){expect(t.l).toBeGreaterThanOrEqual(s.box.l-.5);expect(t.r).toBeLessThanOrEqual(s.box.r+.5);expect(t.t).toBeGreaterThanOrEqual(s.box.t-.5);expect(t.b).toBeLessThanOrEqual(s.box.b+.5);}
  for(const b of snapshot.birds){expect(b.hit).toBe(true);expect(overlap(s.box,b.box),JSON.stringify({s,b})).toBe(false);expect(overlap(s.box,b.label),JSON.stringify({s,b})).toBe(false);}
 }
 for(const a of snapshot.summaries)for(const b of snapshot.summaries)if(a.id!==b.id)expect(overlap(a.box,b.box)).toBe(false);
 // The three existing story entry hit targets remain in their original control band.
 expect(snapshot.stories.map(s=>s.text)).toEqual(['はっぱ','たんけん','発表会']);
 for(const s of snapshot.stories){expect(s.hit,JSON.stringify(s)).toBe(true);expect(s.font).toBeGreaterThanOrEqual(root===32?25:12);expect(s.box.w).toBeGreaterThanOrEqual(44);expect(s.box.h).toBeGreaterThanOrEqual(44);expect(s.box.w).toBeLessThanOrEqual(56);expect(s.box.h).toBeLessThanOrEqual(56);expect(s.box.l).toBeGreaterThanOrEqual(0);expect(s.box.r).toBeLessThanOrEqual(width);
  expect(s.textBoxes.length).toBeGreaterThan(0);for(const t of s.textBoxes){expect(t.l).toBeGreaterThanOrEqual(s.box.l-.5);expect(t.r).toBeLessThanOrEqual(s.box.r+.5);expect(t.t).toBeGreaterThanOrEqual(s.box.t-.5);expect(t.b).toBeLessThanOrEqual(s.box.b+.5);}
  for(const b of snapshot.birds){expect(overlap(s.box,b.box),JSON.stringify({s,b})).toBe(false);expect(overlap(s.box,b.label),JSON.stringify({s,b})).toBe(false);}
  for(const d of snapshot.summaries)expect(overlap(s.box,d.box),JSON.stringify({s,d})).toBe(false);
  for(const d of snapshot.stories)if(s.id!==d.id)expect(overlap(s.box,d.box)).toBe(false);
 }

 await page.screenshot({path:info.outputPath('readable-dock.png')});
 for(const id of Object.keys(labels)){
  const d=dock(page).locator(`:scope>details[data-garden-details=${id}]`),s=d.locator(':scope>summary');await s.tap();await expect(d).toHaveJSProperty('open',true);await expect(s).toBeVisible();await s.tap();await expect(d).toHaveJSProperty('open',false);
 }
 expect(await saved(page)).toEqual(world);
});

// Large-text navigation must not trade away living birds or consume the family RNG.
for(const id of ['komorebi','mizukagami'])test(`large labels stay clear through voluntary movement ${id}`,async({page})=>{
 const {engine}=await import('../fixtures/garden-about-world.js');
 await setup(page,id,320,true,false,{height:568,nativeSource:false});
 await page.evaluate(()=>document.documentElement.style.fontSize='32px');
 const wall=await page.evaluate(()=>{const now=Date.now();Date.now=()=>now;return now;});
 await page.clock.runFor(6000);await expect.poll(async()=>(await saved(page)).away.seenAt).toBe(wall);
 const before=engine.serializeWorld(await saved(page)),positions=new Set();
 for(let t=0;t<30000;t+=500){await page.clock.runFor(500);const s=await layout(page);expect(s.summaries).toHaveLength(4);expect(s.birds).toHaveLength(5);for(const b of s.birds){expect(b.hit).toBe(true);for(const x of s.summaries){expect(overlap(x.box,b.box),JSON.stringify({x,b})).toBe(false);expect(overlap(x.box,b.label),JSON.stringify({x,b})).toBe(false);}}positions.add(JSON.stringify(s.birds.map(b=>[b.box.l,b.box.t])));}
 expect(positions.size).toBeGreaterThan(1);expect(engine.serializeWorld(await saved(page))).toBe(before);
});
