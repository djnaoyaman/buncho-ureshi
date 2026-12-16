import {test,expect} from '@playwright/test';
import {createWorld,createBird,validateWorld,renameBird} from '../../src/engine.js';
const NOW=Date.UTC(2026,10,8,12);
// A deliberately short desktop preview after the existing continue choice.
// Chrome uses native touch, desktop WebKit a real click. The companion dock
// tests independently use actual portrait device taps in both engines.
// Physical phones keep their real portrait-only orientation policy.
test.use({hasTouch:true,isMobile:false});
const save=(page,w)=>page.evaluate(w=>new Promise((resolve,reject)=>{
 const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('world');
 q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,tx=db.transaction('world',w?'readwrite':'readonly'),s=tx.objectStore('world'),row=w?s.put(w,'current'):s.get('current');tx.oncomplete=()=>{resolve(row.result);db.close();};tx.onerror=()=>reject(tx.error);};
}),w);
const activate=(browserName,locator,options)=>browserName==='chromium'?locator.tap(options):locator.click(options);
async function setup(page,width,height,browserName){
 await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},NOW);
 await page.goto('');
 const w=createWorld(NOW,1720);w.paused=true;w.settings.motion=false;w.settings.careSound=false;
 renameBird(w,'b1','おもち');const other=createBird(w,{home:'resident',stage:'adult',name:'つむぎとあずき'});
 await save(page,validateWorld(w));await page.goto('game/');await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await expect(page.locator('body')).toHaveAttribute('data-game-device','other');
 await expect(page.locator('.game-environment-notice')).not.toBeVisible();
 if(browserName==='chromium')expect(await page.evaluate(()=>navigator.maxTouchPoints)).toBeGreaterThan(0);
 if(await page.locator('#game-welcome-close').isVisible())await page.locator('#game-welcome-close').click();
 const toggle=page.locator('.game-scene-controls-toggle');if(await toggle.getAttribute('aria-expanded')==='false')await activate(browserName,toggle);return other.id;
}
async function assertNative(page,id,browserName){
 const bird=page.locator('.game-room-bird[data-game-scene-select][data-bird-id="'+id+'"]');
 await expect(bird).toBeInViewport({ratio:.99});
 const data=await bird.evaluate(bird=>{
  const r=bird.getBoundingClientRect(),role=bird.querySelector('.game-home-role')?.getBoundingClientRect();
  const controls=[...document.querySelectorAll('.game-scene-toolbar .game-bird-carousel,.game-scene-toolbar .game-garden-care,.game-field-nav,.game-bottom-dock,.game-scene-controls-toggle')].filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');
  const overlaps=(a,b)=>a&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>.001&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.001;
  const samples=[.25,.5,.75].flatMap(x=>[.25,.5,.75].map(y=>bird.contains(document.elementFromPoint(r.left+x*r.width,r.top+y*r.height))));
  return {blocked:controls.filter(el=>{const c=el.getBoundingClientRect();return overlaps(r,c)||overlaps(role,c);}).map(el=>el.className),samples};
 });
 expect(data.blocked).toEqual([]);expect(data.samples.every(Boolean)).toBe(true);
 for(const q of ['.game-scene-toolbar [data-bird-step="-1"]','.game-scene-toolbar [data-bird-step="1"]','.game-garden-care button','.game-field-nav [data-game-panel=outdoors]','#game-open-bird','#game-nav-open']){
  const el=page.locator(q);await expect(el).toBeInViewport({ratio:.99});const r=await el.boundingBox();expect(r.width).toBeGreaterThanOrEqual(44-.001);expect(r.height).toBeGreaterThanOrEqual(44-.001);await activate(browserName,el,{trial:true});
 }
 return bird;
}
for(const [width,height] of [[320,300],[390,300],[480,320],[568,320],[600,350],[667,375],[720,400],[844,390]])test(`short view shows native adult and all existing controls ${width}x${height}`,async({page,browserName},info)=>{
 const other=await setup(page,width,height,browserName),before=await save(page);
 await assertNative(page,'b1',browserName);
 await activate(browserName,page.locator('.game-scene-toolbar [data-bird-step="1"]'));
 const bird=await assertNative(page,other,browserName);
 await info.attach('room-open-controls',{body:await page.screenshot({path:info.outputPath('room.png'),scale:'css'}),contentType:'image/png'});
 await activate(browserName,bird);const sheet=page.locator('.game-bird-sheet[open]');await expect(sheet).toBeVisible();
 await expect(sheet).toContainText('つむぎとあずき');await activate(browserName,sheet.locator('#game-sheet-close'));
 expect(await save(page)).toEqual(before);
});
test('short landscape left and right notch insets keep both controls clear of the adult',async({page,browserName})=>{
 const other=await setup(page,667,375,browserName),before=await save(page);
 await page.addStyleTag({content:'.game-scene-toolbar { --compact-left:112px!important; --compact-right:56px!important; }'});
 await page.evaluate(()=>window.dispatchEvent(new Event('resize')));
 await assertNative(page,'b1',browserName);
 await activate(browserName,page.locator('.game-scene-toolbar [data-bird-step="1"]'));
 const bird=await assertNative(page,other,browserName);
 await activate(browserName,bird);await expect(page.locator('.game-bird-sheet[open]')).toContainText('つむぎとあずき');
 await activate(browserName,page.locator('#game-sheet-close'));
 expect(await save(page)).toEqual(before);
});
