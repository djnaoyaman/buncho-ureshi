// Read-only synthetic source-mount, copied by supervisor into exact assembled QA root.
// node hanging-browser-diagnostic.cjs chrome --width=390 --tier=lovely --mode=normal
// No real URL, save, production files, or workflow edits.
const {chromium,webkit}=require('@playwright/test');
const sharp=require('sharp');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const project=process.argv.includes('webkit')?'webkit':'chrome';
const opts=Object.fromEntries(process.argv.slice(2).filter(x=>/^--[^=]+=/.test(x)).map(x=>x.slice(2).split('=')));
const root=path.resolve(opts.root||'.'),out=path.resolve(opts.out||'hanging-evidence');
const items=JSON.parse(fs.readFileSync(path.join(__dirname,'hanging-48.json')));
const byId=new Map(items.map(x=>[x.id,x]));
const dir=path.join(root,'public/game-art/furniture');
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const source=p=>pathToFileURL(path.join(root,p)).href;
const widths=opts.width?[Number(opts.width)]:[320,390,414];
const modes=opts.mode?[opts.mode]:['normal','missing'];
const colors=['mint','rose','sky','lemon','lavender','peach','cream','aqua'].filter(x=>!opts.color||opts.color===x);
const tiers=['cozy','lovely','special'].filter(x=>!opts.tier||opts.tier===x);
assert(widths.length&&widths.every(x=>[320,390,414].includes(x)));
assert(modes.length&&modes.every(x=>['normal','missing'].includes(x)));
assert(colors.length&&tiers.length);
fs.mkdirSync(out,{recursive:true});
const fixtureHtml='<!doctype html><html lang="ja"><base href="/"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/style.css"><link rel="stylesheet" href="/src/game.css"><body data-world="buncho" data-game-intro="done"><header class="site-header"><a id="brand"></a><button id="menu-toggle"></button><nav id="menu" hidden></nav></header><header class="game-world-title" data-game-title-slot></header><main class="game-app" id="root"></main><footer class="site-footer"></footer></body></html>';
function difference(a,b){return Math.max(...['left','top','right','bottom'].map(k=>Math.abs(a[k]-b[k])))}
async function run(){
 const {validateWorld}=await import(source('src/engine.js'));
 const {colorPlayWorld}=await import(source('tests/fixtures/color-play.js'));
 const targets=JSON.parse(fs.readFileSync(path.join(root,'targets.json')));
 const browser=await (project==='chrome'?chromium:webkit).launch(project==='chrome'?{channel:'chrome'}:{});
 const rows=[];let failures=0;
 try{
 for(const color of colors)for(const tier of tiers)for(const width of widths)for(const mode of modes){
   const key=[project,color,tier,width,mode].join('-');
   const context=await browser.newContext({viewport:{width,height:width===320?568:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',deviceScaleFactor:1});
   const page=await context.newPage();let rec={key,color,tier,width,mode,phases:[]},errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   try{
     const w=colorPlayWorld(); w.decor.lifetimePoints=480;
     const pair=['swing','toy'].map(slot=>{
       const e=byId.get(slot+'-'+color+'-'+tier);assert(e);
       assert(fs.existsSync(path.join(dir,e.file)),'asset file missing '+e.file);
       if(e.sha256){assert.equal(targets[e.id],e.sha256);assert.equal(hash(path.join(dir,e.file)),e.sha256)}
       if(!w.decor.inventory.some(i=>i.id===e.id))w.decor.inventory.push({id:e.id,slot,color,tier});
       w.decor.equipped[slot]=e.id;
       return {slot,id:e.id,file:e.file};
     });
     validateWorld(w);
     await page.route('**/*',async r=>{
       const u=new URL(r.request().url()),p=u.pathname;
       if(u.hostname!=='synthetic.invalid')return r.abort();
       if(mode==='missing'&&pair.some(e=>p.endsWith('/'+e.file)))return r.fulfill({status:404,body:''});
       if(p==='/')return r.fulfill({contentType:'text/html',body:fixtureHtml});
       if(/^\/src\/(?:[\w-]+\/)*[\w.-]+\.(js|css)$/.test(p)&&fs.existsSync(root+p))return r.fulfill({path:root+p});
       if(/^\/game-art\/(?:[\w-]+\/)*[\w.-]+\.(png|webp|svg|jpg)$/.test(p)&&fs.existsSync(root+'/public'+p))return r.fulfill({path:root+'/public'+p});
       return r.fulfill({status:404,body:''});
     });
     await page.clock.setFixedTime(new Date(w.lastUpdated));
     await page.addInitScript(now=>{Date.now=()=>now;Math.random=()=>.99;localStorage.setItem('buncho.music.v1','{"enabled":false}');localStorage.setItem('buncho.care-sound-choice.v1','{"explicit":true,"enabled":false}');},w.lastUpdated);
     await page.goto('https://synthetic.invalid/');
     await page.evaluate(async w=>{
       await new Promise((ok,fail)=>{const req=indexedDB.open('buncho-ureshi-garden-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('world');req.onsuccess=()=>{const tx=req.result.transaction('world','readwrite');tx.objectStore('world').add(w,'current');tx.oncomplete=ok;tx.onabort=fail;}});
       (await import('./src/game-chrome.js')).createWorldChrome(document).set(true);
       await (await import('./src/game.js')).mountGame(document.querySelector('#root'));
     },w);
     const settled=async()=>{
       await page.waitForFunction(({pair,mode})=>pair.every(e=>{
         const el=document.querySelector('.game-main .game-room [data-equipped-item="'+e.id+'"]');
         const im=[...(el?.querySelectorAll('image[data-photo-image]')||[])].find(i=>i.getAttribute('href')?.endsWith('/'+e.file));
         return im?.dataset.photoImage===(mode==='missing'?'failed':'ready')
       }),{pair,mode},{timeout:10000});
       await page.locator('.game-main .game-room .game-habitat img').evaluate(i=>i.decode());
       await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
     };
     const inspect=()=>page.evaluate(({pair,mode})=>{
       const rect=e=>{if(!e?.getClientRects().length)return null;let {left,top,right,bottom}=e.getBoundingClientRect();return {left,top,right,bottom}};
       const visible=e=>{
         if(!e||!e.getClientRects().length)return false;
         for(let n=e;n;n=n.parentElement){
           const c=getComputedStyle(n);
           if(c.display==='none'||c.visibility==='hidden'||Number(c.opacity)===0)return false;
         }
         return true;
       };
       const overlays=[...document.querySelectorAll('.game-field-nav button,.game-field-bar,.game-scene-toolbar button,.game-scene-controls-toggle,.game-dock button')].filter(visible).map(rect).filter(Boolean);
       const results=pair.map(e=>{
         const el=document.querySelector('.game-main .game-room [data-equipped-item="'+e.id+'"]');
         const im=[...(el?.querySelectorAll('image[data-photo-image]')||[])].find(i=>i.getAttribute('href')?.endsWith('/'+e.file));
         const fallback=im?.previousElementSibling;
         const art=mode==='missing'?fallback:im;
         const r=rect(art),span=rect(el);
         const overlaps=r?overlays.map(x=>Math.max(0,Math.min(r.right,x.right)-Math.max(r.left,x.left))*Math.max(0,Math.min(r.bottom,x.bottom)-Math.max(r.top,x.top))):[];
         return {id:e.id,file:e.file,render:im?.dataset.photoImage,visible:visible(art),span,art:r,maxOverlayIntersection:Math.max(0,...overlaps)};
       });
       return {controls:document.body.dataset.sceneControls,viewport:{width:innerWidth,height:innerHeight},results}
     },{pair,mode});
     for(const phase of ['initial','open1','closed1','open2','closed2']){
       if(phase!=='initial')await page.locator('.game-scene-controls-toggle').tap({timeout:5000});
       await settled();
       const s=await inspect();
       rec.phases.push({phase,...s});
       const open=phase.startsWith('open');
       assert.equal(s.controls,open?'open':'closed');
       for(const item of s.results){
         assert(item.visible&&item.span&&item.art,item.id+' rendered box missing');
         assert(item.span.right>item.span.left&&item.span.bottom>item.span.top,item.id);
         assert(item.art.right>item.art.left&&item.art.bottom>item.art.top,item.id);
         if(!open){
           const first=rec.phases[0].results.find(x=>x.id===item.id);
           assert(difference(first.span,item.span)<=1,item.id+' span moved');
           assert(difference(first.art,item.art)<=1,item.id+' image moved');
           // Record any clipping/overlay but do not treat a rectangular overlap as visible opacity.
         }
       }
       if(open){
         await page.locator('.game-field-nav button[data-game-panel=outdoors]').tap({trial:true,timeout:4000});
       } else {
         await page.locator('.game-scene-controls-toggle').tap({trial:true,timeout:4000});
       }
       if(phase==='initial'||phase==='open2'||phase==='closed2')await page.screenshot({path:path.join(out,key+'-'+phase+'.png')});
     }
     // Compare each item's bounded viewport ROI in real screenshot bytes, not
     // just its SVG rectangle. Bird/controls may also overlap the ROI, so flag
     // changed regions for manual QA instead of treating bounds as opacity.
     const initial=rec.phases[0],final=rec.phases.at(-1);
     const p0=path.join(out,key+'-initial.png'),p1=path.join(out,key+'-closed2.png');
     const dimensions=await sharp(p0).metadata();
     rec.restorationPixels=[];
     for(const item of initial.results){
       const r=item.art,left=Math.max(0,Math.ceil(r.left)),top=Math.max(0,Math.ceil(r.top));
       const right=Math.min(dimensions.width,Math.floor(r.right)),bottom=Math.min(dimensions.height,Math.floor(r.bottom));
       if(right<=left||bottom<=top){rec.restorationPixels.push({id:item.id,requiresReview:true,reason:'empty viewport crop'});continue;}
       const extract={left,top,width:right-left,height:bottom-top};
       const [a,b]=await Promise.all([p0,p1].map(p=>sharp(p).extract(extract).removeAlpha().raw().toBuffer()));
       assert.equal(a.length,b.length);
       let sum=0,changed=0;
       for(let i=0;i<a.length;i+=3){
         const d=[0,1,2].map(c=>Math.abs(a[i+c]-b[i+c]));
         sum+=d[0]+d[1]+d[2];if(Math.max(...d)>12)changed++;
       }
       const mean=sum/a.length,fraction=changed/(a.length/3);
       rec.restorationPixels.push({id:item.id,extract,mean,fraction,requiresReview:mean>.05||fraction>.002});
     }
     assert.deepEqual(errors,[]);
     const save=await page.evaluate(()=>new Promise((ok,fail)=>{const req=indexedDB.open('buncho-ureshi-garden-v1',1);req.onsuccess=()=>{const r=req.result.transaction('world').objectStore('world').get('current');r.onsuccess=()=>ok(r.result);r.onerror=fail}}));
     assert.deepEqual(save,w,'open/close changed synthetic world');
     rec.result='checked';
   }catch(error){failures++;rec.result='failed';rec.error=String(error);try{await page.screenshot({path:path.join(out,key+'-error.png')})}catch{}}
   rows.push(rec);console.log(key,rec.result,rec.error||'');await context.close();
 }
 } finally{await browser.close()}
 fs.writeFileSync(path.join(out,[project,opts.width||'all',opts.color||'all',opts.tier||'all',opts.mode||'all'].join('-')+'.json'),JSON.stringify({project,rows,failures},null,2));
 if(failures)process.exitCode=1;
}
run().catch(e=>{console.error(e);process.exitCode=1});
