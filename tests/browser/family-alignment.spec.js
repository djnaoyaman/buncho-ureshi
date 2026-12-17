import {test,expect} from '@playwright/test';
import {createWorld,createBird,validateWorld,renameBird} from '../../src/engine.js';
import {familyLayout} from '../../src/family-layout.js';
const now=Date.UTC(2026,10,3,12),dbName='buncho-ureshi-garden-v1';
async function record(page,world){return page.evaluate(({dbName,world})=>new Promise((resolve,reject)=>{const open=indexedDB.open(dbName,1);open.onupgradeneeded=()=>open.result.createObjectStore('world');open.onerror=()=>reject(open.error);open.onsuccess=()=>{const db=open.result,tx=db.transaction('world',world?'readwrite':'readonly'),store=tx.objectStore('world'),req=world?store.put(world,'current'):store.get('current');tx.oncomplete=()=>{db.close();resolve(req.result)};tx.onerror=()=>{db.close();reject(tx.error)}}}),{dbName,world});}
function fixture(kind){
 const w=createWorld(now);w.paused=true;w.settings.motion=false;
 if(kind!=='single'){
  const a=w.birds[0],b=createBird(w,{name:'ぴすたちお',sex:'male',color:'white',home:'resident'});a.partner=b.id;b.partner=a.id;a.pairTick=b.pairTick=0;
  if(kind==='generations')for(const child of [a,b]){const p=createBird(w,{name:'親１',sex:'female',home:'departed'}),q=createBird(w,{name:'親２',sex:'male',home:'departed'});p.partner=q.id;q.partner=p.id;p.pairTick=q.pairTick=0;child.parents=[p.id,q.id];child.generation=1;}
  for(let i=0;i<(kind==='generations'?12:2);i++)createBird(w,{name:'こども'+(i+1),parents:[a.id,b.id],generation:a.generation+1,home:i<2?'resident':'departed'});
 }
 expect(validateWorld(w).worldId).toBe(w.worldId);return w;
}
async function openFamily(page){await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');await page.locator('.game-scene-controls-toggle').click();await page.locator('.game-bottom-dock [data-game-panel="family"]').click();await expect(page.locator('.game-family-canvas')).toBeVisible();}
async function geometry(page){return page.evaluate(()=>{
 const pan=document.querySelector('.game-family-pan'),stage=document.querySelector('.game-family-stage'),canvas=document.querySelector('.game-family-canvas'),panel=document.querySelector('.game-panel-overlay > .game-panel'),pr=pan.getBoundingClientRect(),sr=stage.getBoundingClientRect(),cr=canvas.getBoundingClientRect(),nodes=[...canvas.querySelectorAll('.game-family-node')].map(n=>n.getBoundingClientRect());
 const top=Math.min(...nodes.map(n=>n.top)),bottom=Math.max(...nodes.map(n=>n.bottom)),left=Math.min(...nodes.map(n=>n.left)),right=Math.max(...nodes.map(n=>n.right));
 return {contentWidth:right-left,leftGap:left-pr.left-pan.clientLeft,rightGap:pr.left+pan.clientLeft+pan.clientWidth-right,topGap:top-cr.top,bottomGap:cr.bottom-bottom,centerError:Math.abs(sr.left+sr.width/2-(pr.left+pr.width/2)),scale:cr.width/parseFloat(canvas.style.width),panWidth:pan.clientWidth,panScrollWidth:pan.scrollWidth,stageWidth:sr.width,panScroll:pan.scrollLeft,canvasHeight:cr.height,panelTop:panel.scrollTop,firstVisible:top<innerHeight,docWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth};
});}
async function balanced(page,expectedHeight){
 // Resizes are delivered on a later rendering frame in mobile WebKit.
 // Check the settled graph, allowing the browser to round scrollLeft to pixels.
 await expect.poll(async()=>(await geometry(page)).centerError).toBeLessThanOrEqual(1);
 await expect.poll(async()=>Math.abs((await geometry(page)).topGap-(await geometry(page)).bottomGap)).toBeLessThanOrEqual(1);
 const g=await geometry(page);expect(g.topGap).toBeCloseTo(24*g.scale,0);expect(g.bottomGap).toBeCloseTo(24*g.scale,0);expect(g.canvasHeight).toBeCloseTo(expectedHeight*g.scale,0);
 if(g.stageWidth<=g.panWidth)expect(g.centerError).toBeLessThanOrEqual(1);
 else expect(Math.abs(g.panScroll-(g.stageWidth-g.panWidth)/2)).toBeLessThanOrEqual(1);
 if(g.contentWidth<=g.panWidth){expect(g.leftGap).toBeGreaterThanOrEqual(-1);expect(g.rightGap).toBeGreaterThanOrEqual(-1);}
 expect(g.panScrollWidth).toBeLessThanOrEqual(Math.max(g.panWidth,g.stageWidth)+1);expect(g.docWidth).toBeLessThanOrEqual(g.viewportWidth+1);return g;
}
async function zoom(page,value){while(Number((await page.locator('.game-family-zoom output').textContent()).replace('%',''))!==value){const current=Number((await page.locator('.game-family-zoom output').textContent()).replace('%',''));await page.locator(`[data-family-zoom="${current<value?1:-1}"]`).click();}}
for(const kind of ['single','pair-children','generations'])test(`${kind}: compact balanced graph, responsive zoom, focus and save integrity`,async({page},info)=>{
 await page.addInitScript(n=>{Date.now=()=>n;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},now);
 await page.setViewportSize({width:320,height:568});await page.goto('');const original=fixture(kind);await record(page,original);await page.goto('game/');await openFamily(page);const baseline=await record(page);
 const graph=familyLayout(original,'b1');
 await expect(page.locator('.game-family-node[aria-pressed="true"]')).toHaveCount(1);await expect(page.locator('.game-family-node[aria-pressed="true"]')).toHaveCSS('background-color','rgb(247, 220, 141)');await expect(page.locator('.game-family-selected')).toHaveText('✓');
 expect(await page.locator('.game-family-cards-a').evaluate(el=>el.querySelector('.game-family-zoom').getBoundingClientRect().top>=el.querySelector('.game-family-pan').getBoundingClientRect().bottom)).toBe(true);
 for(const size of [{width:320,height:568},{width:390,height:680},{width:844,height:390},{width:768,height:1024},{width:1440,height:900}]){
  await page.setViewportSize(size);
  if(size.width>size.height&&await page.locator('body').getAttribute('data-game-device')==='touch'){
   // Supported phones now intentionally show an orientation notice. Verify that
   // transition and the unchanged save, then exercise the same graph in portrait.
   // Desktop continuation still exercises every original landscape geometry.
   const notice=page.locator('.game-environment-notice');
   await expect(notice).toBeVisible();await expect(notice).toHaveAttribute('data-reason','orientation');
   expect(await record(page)).toEqual(baseline);
   await expect(page.locator('.game-family-canvas')).toBeAttached();
   const shot=info.outputPath(`${kind}-${size.width}x${size.height}-orientation.png`);await page.screenshot({path:shot});await info.attach(`${kind}-${size.width}x${size.height}-orientation`,{path:shot,contentType:'image/png'});
   await page.setViewportSize({width:size.height,height:size.width});await expect(notice).not.toBeVisible();
  }
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));await zoom(page,100);await page.locator('.game-family-heading').scrollIntoViewIfNeeded();const g=await balanced(page,graph.height);expect(g.firstVisible).toBe(true);if(g.panScrollWidth>g.panWidth+1)await expect(page.locator('[data-family-pan-hint]')).toBeVisible();else await expect(page.locator('[data-family-pan-hint]')).toBeHidden();
  const shot=info.outputPath(`${kind}-${size.width}x${size.height}-100.png`);await page.screenshot({path:shot});await info.attach(`${kind}-${size.width}x${size.height}-100`,{path:shot,contentType:'image/png'});
  for(const z of [70,120,100]){await zoom(page,z);await balanced(page,graph.height);}
 }
 if(kind==='generations'){
  // Wide diagrams intentionally pan, but neither end card may be stranded.
  for(const id of [graph.children[0],graph.children.at(-1)]){const card=page.locator(`.game-family-node[data-family-focus="${id}"]`);await card.scrollIntoViewIfNeeded();expect(await card.evaluate(el=>{const r=el.getBoundingClientRect(),p=el.closest('.game-family-pan'),b=p.getBoundingClientRect();return r.left>=b.left+p.clientLeft-1&&r.right<=b.left+p.clientLeft+p.clientWidth+1})).toBe(true);}
  await zoom(page,90);await zoom(page,100);await balanced(page,graph.height);
 }
 if(kind!=='single'){
  const child=original.birds.find(b=>b.parents.includes('b1'));
  await page.locator(`.game-family-node[data-family-focus="${child.id}"]`).focus();await page.keyboard.press('Enter');await expect(page.locator(`.game-family-node[data-family-focus="${child.id}"]`)).toBeFocused();await expect(page.locator('.game-family-node[aria-pressed="true"]')).toHaveAttribute('data-family-focus',child.id);await expect(page.locator('.game-family-heading h3')).toHaveText(`${child.name}の家系図`);await balanced(page,360);
  await page.locator('.game-family-node[data-family-focus="b1"]').click();await expect(page.locator('.game-family-heading h3')).toHaveText('エドの家系図');await balanced(page,graph.height);
 }
 // A real periodic redraw of this test-only record preserves scroll and zoom.
 if(kind==='generations'){
  await page.setViewportSize({width:390,height:680});await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));await zoom(page,100);await balanced(page,graph.height);await page.evaluate(()=>document.querySelector('.game-family-pan').scrollLeft=30);
  const before=await page.locator('.game-family-canvas').elementHandle(),peer=await record(page);peer.revision++;await record(page,peer);
  await expect.poll(()=>before.evaluate(e=>e.isConnected),{timeout:10000}).toBe(false);expect((await geometry(page)).panScroll).toBeCloseTo(30,0);
 }
 const after=await record(page);expect(after.birds).toEqual(baseline.birds);expect(after.decor).toEqual(baseline.decor);expect(after.economy).toEqual(baseline.economy);expect(after.worldId).toBe(baseline.worldId);const expected=structuredClone(baseline);if(kind==='generations')expected.revision++;expect(after).toEqual(expected);
 await page.locator('[data-game-close-panel]').click();await page.locator('.game-bottom-dock [data-game-panel="family"]').click();await balanced(page,graph.height);
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');expect((await record(page)).birds).toEqual(baseline.birds);
});


test('same-name relatives remain distinct through keyboard, roster and zoom limits',async({page},info)=>{
 await page.addInitScript(n=>{Date.now=()=>n;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},now);
 await page.setViewportSize({width:390,height:680});await page.goto('');const original=fixture('pair-children');renameBird(original,'b2',original.birds[0].name);expect(validateWorld(original).worldId).toBe(original.worldId);await record(page,original);await page.goto('game/');await openFamily(page);const baseline=await record(page);
 const selected=()=>page.locator('.game-family-node[aria-pressed="true"]');
 await expect(selected()).toHaveAttribute('data-family-focus','b1');
 const partner=page.locator('.game-family-node[data-family-focus="b2"]');await partner.focus();await page.keyboard.press('Space');await expect(selected()).toHaveAttribute('data-family-focus','b2');await expect(partner).toBeFocused();
 await zoom(page,70);await expect(page.locator('[data-family-zoom="-1"]')).toBeDisabled();await zoom(page,120);await expect(page.locator('[data-family-zoom="1"]')).toBeDisabled();await zoom(page,100);
 await page.locator('[data-game-details="family-text"] > summary').click();await page.locator('[data-game-details="family-text"] [data-family-focus="b1"]').focus();await page.keyboard.press('Enter');await expect(selected()).toHaveAttribute('data-family-focus','b1');await expect(selected()).toBeFocused();
 await page.locator('.game-profile-actions [data-game-panel="profile"]').click();await expect(page.locator('.game-family-cards-a')).toHaveCount(0);await page.locator('[data-game-close-panel]').click();await page.locator('.game-bottom-dock [data-game-panel="family"]').click();await expect(selected()).toHaveAttribute('data-family-focus','b1');
 expect(await record(page)).toEqual(baseline);const shot=info.outputPath('same-name-keyboard.png');await page.screenshot({path:shot});await info.attach('same-name-keyboard',{path:shot,contentType:'image/png'});
});
