import {test,expect,devices} from '@playwright/test';
const NOW=Date.UTC(2026,10,8,12);
const record=page=>page.evaluate(()=>new Promise((resolve,reject)=>{
 const q=indexedDB.open('buncho-ureshi-garden-v1',1);q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,tx=db.transaction('world'),r=tx.objectStore('world').get('current');tx.oncomplete=()=>{resolve(r.result);db.close();};tx.onabort=tx.onerror=()=>reject(tx.error);};
}));
for(const [width,height] of [[320,568],[360,640],[390,844],[430,932]])test(`home destinations have readable native touch labels at ${width}px with default and enlarged text`,async({browser,browserName,baseURL},info)=>{
 const device=devices[browserName==='webkit'?'iPhone 13':'Pixel 7'];
 const context=await browser.newContext({...device,viewport:{width,height},screen:{width,height},baseURL,storageState:{cookies:[],origins:[]}});
 try{const page=await context.newPage();await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(now=>{Date.now=()=>now;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},NOW);
 await page.goto('game/');await expect(page.locator('.game-app')).toBeVisible();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await expect(page.locator('body')).toHaveAttribute('data-game-device','touch');
 await expect(page.locator('.game-environment-notice')).not.toBeVisible();
 const skip=page.locator('[data-first-care=skip]');if(await skip.isVisible())await skip.tap();
 const before=await record(page);
 const toggle=page.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();
 const dock=page.locator('.game-bottom-dock[data-home-dock=true]');
 for(const size of [16,32]){
  await page.addStyleTag({content:`html {font-size:${size}px!important}`});
  await expect(dock.locator(':scope > button')).toHaveCount(4);
  await expect.poll(()=>dock.evaluate((el,size)=>[...el.querySelectorAll(':scope > button')].map(b=>{
   const label=b.querySelector('span'),r=document.createRange();r.selectNodeContents(label);
   const bounds=b.getBoundingClientRect(),lines=[...r.getClientRects()];
   return {label:label.textContent,font:parseFloat(getComputedStyle(label).fontSize),size:Math.min(bounds.width,bounds.height),
    fitted:lines.length>0&&lines.every(l=>l.left>=bounds.left-.5&&l.right<=bounds.right+.5&&l.top>=bounds.top-.5&&l.bottom<=bounds.bottom+.5),visible:bounds.left>=0&&bounds.right<=innerWidth+1&&bounds.top>=0&&bounds.bottom<=innerHeight+1};
  }).filter(x=>!(x.font>=size*.9375&&x.size>=44&&x.fitted&&x.visible)),size),{message:'Every destination must retain enlarged text, touch size and full containment'}).toEqual([]);
  await expect(dock.locator('[data-game-panel="decorate"]')).toHaveAccessibleName('おかざり');
  for(const button of await dock.locator(':scope > button').all())await button.tap({trial:true});
  await info.attach('room-labels-'+size,{body:await page.screenshot({path:info.outputPath('room-'+size+'.png'),scale:'css'}),contentType:'image/png'});
 }
 await dock.locator('[data-game-panel=decorate]').tap();await expect(page.locator('.game-decoration h3')).toHaveText('おうちをかざる');await page.locator('[data-decor-filter=all]').tap();await expect(page.locator('.game-decoration h3')).toHaveText('お飾りガチャ');
 await page.locator('[data-game-close-panel]').tap();await dock.locator('[data-game-panel=family]').tap();await expect(page.locator('.game-family-tree')).toBeVisible();
 await page.locator('[data-game-close-panel]').tap();await dock.locator('#game-nav-open').tap();await expect(page.locator('.game-secondary-menu')).toHaveAttribute('open','');
 expect(await record(page)).toEqual(before);
 }finally{await context.close();}
});
