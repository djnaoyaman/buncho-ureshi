const project=process.argv[4],engine=require('@playwright/test')[project==='chrome'?'chromium':'webkit'],fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
const browser=await engine.launch(project==='chrome'?{channel:'chrome'}:{});
try{
const width=+(process.argv[2]||320),page=await browser.newPage({viewport:{width,height:width===320?568:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',deviceScaleFactor:1});
const w=JSON.parse(fs.readFileSync('world.json'));
page.setDefaultTimeout(10000);
const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('ERR',e.stack.slice(0,400))});
await page.route('**/*',async r=>{
 const url=new URL(r.request().url()),p=url.pathname;
 if(url.hostname!=='synthetic.invalid')return r.abort();
 if(p==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/style.css"><link rel="stylesheet" href="/src/game.css"><body data-world="buncho" data-game-intro="done"><main class="game-app" id="root"></main></body></html>'});
 if(/^\/src\/(?:[\w-]+\/)*[\w.-]+\.(js|css)$/.test(p)&&fs.existsSync('.'+p))return r.fulfill({path:'.'+p});
 if(/^\/game-art\/(?:[\w-]+\/)*[\w.-]+\.(png|webp|svg|jpg)$/.test(p)&&fs.existsSync('public'+p))return r.fulfill({path:'public'+p});
 if(/\.js$/.test(p))console.error('MISSING',p);
 return r.fulfill({status:404,body:''});
});
await page.clock.setFixedTime(new Date(w.lastUpdated));
await page.addInitScript(now=>{Date.now=()=>now;Math.random=()=>.99;localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},w.lastUpdated);
await page.goto('https://synthetic.invalid/');
await page.evaluate(async w=>{
 await new Promise((ok,fail)=>{const req=indexedDB.open('buncho-ureshi-garden-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('world');req.onsuccess=()=>{const tx=req.result.transaction('world','readwrite');tx.objectStore('world').add(w,'current');tx.oncomplete=ok;tx.onabort=fail;}});
 await (await import('./src/game.js')).mountGame(document.querySelector('#root'));
},w);
const save=()=>page.evaluate(()=>new Promise((ok,fail)=>{const req=indexedDB.open('buncho-ureshi-garden-v1',1);req.onsuccess=()=>{const r=req.result.transaction('world').objectStore('world').get('current');r.onsuccess=()=>ok(r.result);r.onerror=fail;};}));
const t=async s=>{await page.locator(s).first().tap();};
try{
 if(await page.locator('.game-scene-controls-toggle').count()&&await page.locator('.game-scene-controls-toggle').getAttribute('aria-expanded')==='false')await t('.game-scene-controls-toggle');
 await t('#game-open-bird');await t('[data-game-panel="profile"]:visible');await t('[data-diary-bird="b1"][data-game-panel="diary"]');
 await t('[data-trail] summary');
 const before=await save();
 for(const id of ['e3','clear','e2','e3'])await t('[data-trail-pick='+id+']');
 const body=page.locator('[data-trail-body]');
 console.log(await body.innerText());
 assert.equal(await body.locator('button').count(),4);
 assert.equal(await body.locator('[data-trail-pick="diary/e3"]').count(),1);
 assert.equal(await body.locator('[data-trail-pick="diary/e2"]').count(),0);
 assert.ok(await body.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&[...e.querySelectorAll('button')].every(b=>b.getBoundingClientRect().height>=44)));
 assert.deepEqual(await save(),before);
 await t('[data-trail-pick="diary/e3"]');
 const water=page.locator('#game-water-diary-e3');
 await water.locator('[data-water-diary-past]').waitFor({state:'visible'});
 assert.equal(await water.evaluate(x=>x.open),true);
 assert.equal(await page.evaluate(()=>document.activeElement?.closest('[data-water-diary-card]')?.dataset.waterDiaryCard),'e3');
 assert.equal(await water.locator('[data-water-focus]').count(),2);
 assert.deepEqual(await save(),before);
 await t('#game-water-diary-e3 [data-trail-return="e3"]');
 assert.equal(await page.evaluate(()=>document.activeElement?.hasAttribute('data-trail-body')),true);
 assert.equal(await body.locator('[data-trail-pick="diary/e3"]').count(),1);
 assert.deepEqual(await save(),before);assert.deepEqual(errors,[]);
 await body.scrollIntoViewIfNeeded();await page.screenshot({path:'panel'+width+process.argv[3]+'.png'});
 await t('[data-trail-pick="go/'+(process.argv[3]||'e3')+'/b2"]');
 await page.waitForFunction(()=>document.querySelector('#finch-garden-title'));
 const after=await save();
 console.log(after.encounters.garden.id,after.encounters.gardenFriends.attendees);
 assert.equal(after.encounters.garden.id,process.argv[3]==='e2'?'komorebi':'mizukagami');
 assert.deepEqual(after.encounters.gardenFriends.attendees,['b1','b2']);
 assert.deepEqual(after.journal,before.journal);
 for(const k of ['worldId','gems','guestFriendships','tick'])assert.deepEqual(after[k],before[k]);
 assert.ok(after.encounters.garden.open);console.log('PASSED',width,process.argv[3],project);
}catch(e){await page.screenshot({path:'error'+width+process.argv[3]+'.png'});console.log((await page.locator('body').innerText()).slice(-350));throw e}
}finally{await browser.close()}
})()

