import { test, expect } from '@playwright/test';
import legacyWorld from '../fixtures/v1-world.json' with {type:'json'};
import { createWorld, advanceTicks, adoptBird, validateWorld, SAVE_VERSION, prepareWorldReplacement, serializeWorld } from '../../src/engine.js';
const DB='buncho-ureshi-garden-v1',now=Date.UTC(2026,10,2,12);
function fixture({stage='adult',home='resident',sound=false}={}){
  const w=createWorld(now,5402);advanceTicks(w,1);adoptBird(w,'b2','こめ');w.paused=true;w.lastUpdated=now;w.care.cleanliness=15;w.settings.careSound=sound;w.birds[0].needs.food=40;w.birds[0].mood=60;w.birds[0].stage=stage;w.birds[0].home=home;return validateWorld(w);
}
async function record(page,value){return page.evaluate(({dbName,value})=>new Promise((resolve,reject)=>{const open=indexedDB.open(dbName,1);open.onupgradeneeded=()=>open.result.createObjectStore('world');open.onerror=()=>reject(open.error);open.onsuccess=()=>{const db=open.result,tx=db.transaction('world',value?'readwrite':'readonly'),store=tx.objectStore('world'),request=value?store.put(value,'current'):store.get('current');tx.oncomplete=()=>{db.close();resolve(value||request.result);};tx.onerror=()=>{db.close();reject(tx.error);};};}),{dbName:DB,value});}
async function seed(page,w=fixture()){await page.goto('');await page.evaluate(sound=>{localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));if(typeof sound==='boolean')localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:sound}));},w.settings.careSound);await record(page,w);await page.goto('game/');await expect(page.locator('.game-app')).toBeVisible();if(w.birds[0].home!=='departed')await openCare(page);}
async function openCare(page){const profile=page.locator('.game-panel-overlay[open] [data-game-open-bird]');if(await profile.count())await profile.click();else{if(await page.locator('.game-panel-overlay').isVisible())await page.locator('[data-game-close-panel]').click();if(!await page.locator('.game-bottom-dock [data-game-open-bird]').isVisible())await page.locator('.game-scene-controls-toggle').click();await page.locator('.game-bottom-dock [data-game-open-bird]').click();}await expect(page.locator('.game-bird-sheet')).toBeVisible();}
async function closeCare(page){if(await page.locator('.game-bird-sheet').isVisible()){await page.locator('[data-game-close-bird]').click();await expect(page.locator('.game-bird-sheet')).not.toBeVisible();}}
async function chooseBird(page,id){
  const face=page.locator('.game-bird-carousel-face');
  for(let i=0;i<128;i++){
    if(await face.getAttribute('data-bird-id')===id)return;
    await page.locator('.game-bird-carousel [data-bird-step="1"]').click();
  }
  throw new Error(`Bird ${id} was not reachable through the visible carousel`);
}

async function tab(page, name) {
  if(await page.locator('.game-bird-sheet').isVisible())await page.locator('[data-game-close-bird]').click();
  if(await page.locator('.game-panel-overlay').isVisible())await page.locator('[data-game-close-panel]').click();
  if(!await page.locator('.game-bottom-dock [data-game-open-menu]').isVisible())await page.locator('.game-scene-controls-toggle').click();
  const direct = name==='garden' ? '.game-field-nav [data-field-travel="home"]'
    : ['decorate','family'].includes(name) ? `.game-bottom-dock [data-game-panel="${name}"]`
    : ['friends','outdoors'].includes(name) ? `.game-field-nav [data-game-panel="${name}"]` : null;
  if(direct)await page.locator(direct).click();
  else {
    const menu=page.locator('.game-secondary-menu');
    if(!await menu.evaluate(el=>el.open))await page.locator('.game-bottom-dock [data-game-open-menu]').click();
    await menu.locator(`[data-game-panel="${name}"]`).click();
    await expect(menu).not.toHaveAttribute('open','');
  }
}
async function openManagement(page) {
  const details=page.locator('[data-game-details="management"]');
  if(!await details.evaluate(el=>el.open))await details.locator(':scope > summary').click();
}
async function sound(page,enabled){await tab(page,'settings');await page.locator('[data-game-care-sound]').setChecked(enabled);await openCare(page);}
async function expectMuted(page){await tab(page,'settings');await expect(page.locator('[data-game-care-sound]')).not.toBeChecked();await openCare(page);}
async function downloadText(download){const stream=await download.createReadStream();if(!stream)throw Error('No download stream');const chunks=[];for await(const chunk of stream)chunks.push(Buffer.from(chunk));return Buffer.concat(chunks).toString('utf8');}
async function trackNativeAudio(page){await page.addInitScript(()=>{
  const Native=window.AudioContext||window.webkitAudioContext;window.__careAudio={contexts:0,starts:0,active:0,closed:0,resumes:0,resolved:0,resumeErrors:[],states:[]};
  if(!Native){window.__careAudio.unavailable=true;return;}
  // Observe real native instances, as in the studio audit. Do not rely on
  // WebIDL constructors preserving a JavaScript subclass's method overrides.
  const Tracked=new Proxy(Native,{construct(Target,args){
    const audio=Reflect.construct(Target,args);window.__careAudio.contexts++;window.__careNativeContext=audio;window.__careAudio.states.push(audio.state);audio.addEventListener('statechange',()=>window.__careAudio.states.push(audio.state));
    const resume=audio.resume.bind(audio);audio.resume=()=>{window.__careAudio.resumes++;return resume().then(value=>{window.__careAudio.resolved++;return value;},error=>{window.__careAudio.resumeErrors.push(String(error));throw error;});};
    const create=audio.createOscillator.bind(audio),close=audio.close.bind(audio);
    audio.createOscillator=()=>{const osc=create(),start=osc.start.bind(osc);osc.start=(...args)=>{window.__careAudio.starts++;window.__careAudio.active++;return start(...args);};osc.addEventListener('ended',()=>window.__careAudio.active--);return osc;};
    audio.close=()=>{window.__careAudio.closed++;return close();};return audio;
  }});
  Object.defineProperty(window,'AudioContext',{configurable:true,value:Tracked});
});}
async function holdAudio(page){await page.addInitScript(()=>{
  window.__careStarts=0;const gates=[];window.__releaseCareAudio=()=>gates.splice(0).forEach(release=>release());
  class Param{setValueAtTime(){}linearRampToValueAtTime(){}exponentialRampToValueAtTime(){}cancelScheduledValues(){}}
  class HeldContext{constructor(){this.state='suspended';this.currentTime=0;this.destination={};}resume(){return new Promise(resolve=>gates.push(()=>{if(this.state!=='closed')this.state='running';resolve();}));}createOscillator(){return{frequency:new Param(),connect(){},disconnect(){},start(){window.__careStarts++;},stop(){}};}createGain(){return{gain:new Param(),connect(){},disconnect(){}};}close(){this.state='closed';return Promise.resolve();}}
  Object.defineProperty(window,'AudioContext',{configurable:true,value:HeldContext});
});}
test.beforeEach(async({page})=>{await page.addInitScript(value=>{Date.now=()=>value;},now);await page.route(/youtube|youtu\.be|googlevideo|ytimg/i,r=>r.abort());});

test('an existing v1 device save migrates in place without advancing paused family history',async({page})=>{
  const legacy=structuredClone(legacyWorld);legacy.paused=true;legacy.lastUpdated=now;
  await seed(page,legacy);const migrated=await record(page);
  expect(migrated.version).toBe(SAVE_VERSION);expect(migrated.worldId).toBe(legacy.worldId);expect(migrated.tick).toBe(legacy.tick);
  for(const key of ['seed','epoch','lastUpdated','nextId','nextEvent','paused'])expect(migrated[key]).toEqual(legacy[key]);
  expect(migrated.birds.every(b=>b.growthPace==='legacy')).toBe(true);expect(migrated.birds.map(({care,gemCare,naming,growthPace,foodGrowth,...bird})=>bird)).toEqual(legacy.birds);expect(migrated.events).toEqual(legacy.events);
  expect(migrated.care).toEqual({cleanliness:100,lastCleanTick:null});expect(migrated.settings.careSound).toBe(true);
  expect(migrated.birds.every(b=>b.care.lastFedTick===null&&b.care.lastPetTick===null)).toBe(true);expect(migrated.birds.every(b=>Object.values(b.gemCare).every(value=>value===null))).toBe(true);expect(migrated.gems).toEqual({droppings:[],nextDropId:1});
  expect(migrated.birds.every(b=>JSON.stringify(b.foodGrowth)===JSON.stringify({bonusTicks:0,lastBonusAt:null,lastFood:null}))).toBe(true);
  expect(migrated.careRules.extraUsed).toBe(0);expect(migrated.careRules.lastBaseDay).toBeNull();validateWorld(migrated);
  await page.reload();await expect(page.locator('.game-app')).toBeVisible();expect(await record(page)).toEqual(migrated);
});

test('care feed increases displayed fullness and free cleaning resets the floor without duplicate same-tick changes',async({page})=>{
  await seed(page);await expect(page.locator('[data-game-fullness]')).toHaveText('40 / 100');await expectMuted(page);
  await page.locator('[data-game-care="feed"]').click();await expect(page.locator('[data-game-fullness]')).toHaveText('60 / 100');const fed=await record(page);
  await page.locator('[data-game-care="feed"]').click();await expect(page.locator('[data-game-fullness]')).toHaveText('80 / 100');await page.locator('[data-game-care="feed"]').click();await expect(page.locator('[data-game-fullness]')).toHaveText('100 / 100');await expect(page.locator('[data-game-care="feed"]')).toBeDisabled();
  await closeCare(page);await page.locator('[data-game-care="clean"]').click();await expect(page.locator('[data-game-cleanliness-value]')).toHaveText('100 / 100');await expect(page.locator('.game-floor-soil')).toHaveCSS('opacity','0');
  await expect.poll(async()=>(await record(page)).lifecycle.birds.every(b=>b.dirtySinceAt===null)).toBe(true);
  const clean=await record(page);await closeCare(page);await page.locator('[data-game-care="clean"]').click();expect(await record(page)).toEqual(clean);expect(clean.birds[0].color).toBe('white');
  await page.reload();await expect(page.locator('.game-app')).toBeVisible();await openCare(page);await expect(page.locator('[data-game-fullness]')).toHaveText('100 / 100');await expect(page.locator('[data-game-cleanliness-value]')).toHaveText('100 / 100');
});

test('care sound opt-in schedules a short native synthetic chirp or reports unavailable native output; mute and reload stay silent',async({page},info)=>{
  await trackNativeAudio(page);await seed(page);expect(await page.evaluate(()=>window.__careAudio.contexts)).toBe(0);
  await sound(page,true);await expect.poll(async()=> (await record(page)).settings.careSound).toBe(true);expect(await page.evaluate(()=>window.__careAudio.starts)).toBe(0);
  await expect.poll(()=>page.evaluate(()=>window.__careNativeContext?.state),{timeout:10000}).toBe('running');
  await page.locator('[data-game-care="pet"]').press('Enter');await expect(page.locator('.game-care-feedback')).toContainText('ぴっ');
  // No false audible claim: missing browser audio must retain explicit text fallback.
  const unavailable=await page.evaluate(()=>window.__careAudio.unavailable);
  if(unavailable)await expect(page.locator('.game-message')).toContainText('合成音を鳴らせません');
  else {
    await expect.poll(()=>page.evaluate(()=>window.__careAudio.starts===2||document.querySelector('.game-message')?.textContent.includes('合成音を鳴らせません')),{timeout:4000}).toBe(true);
    const native=await page.evaluate(()=>({audit:window.__careAudio,state:window.__careNativeContext?.state,time:window.__careNativeContext?.currentTime,hidden:document.hidden,message:document.querySelector('.game-message')?.textContent}));
    if(native.audit.starts===0){
      // This is a verified capability boundary, not a skipped sound assertion:
      // an actually running native graph must still produce exactly two notes.
      expect(native.state).toBe('suspended');expect(native.time).toBe(0);expect(native.hidden).toBe(false);
      expect(native.audit.resumes).toBeGreaterThan(0);expect(native.audit.resolved).toBe(0);expect(native.audit.states).not.toContain('running');
      await expect(page.locator('.game-message')).toContainText('合成音を鳴らせません');
      info.annotations.push({type:'native-audio-output-unavailable',description:'Real context stayed suspended at time 0; unresolved resume produced bounded explicit silent fallback, not audible acceptance.'});
    }else {expect(native.audit.starts).toBe(2);expect(native.state).toBe('running');}
    console.log('NATIVE_CARE_AUDIO_RESULT',JSON.stringify(native));
  }
  await sound(page,false);await expect.poll(()=>page.evaluate(()=>window.__careAudio.active)).toBe(0);await expect.poll(async()=> (await record(page)).settings.careSound).toBe(false);
  const starts=await page.evaluate(()=>window.__careAudio.starts);await expect(page.locator('[data-game-care="pet"]')).toBeEnabled();expect(await page.evaluate(()=>window.__careAudio.starts)).toBe(starts);
  await page.reload();await expect(page.locator('.game-app')).toBeVisible();expect(await page.evaluate(()=>window.__careAudio.starts)).toBe(0);expect(await page.evaluate(()=>window.__careAudio.contexts)).toBe(0);
});

for(const cancel of ['selection','route','mute','close'])test(`care pending audio is discarded after ${cancel}`,async({page})=>{
  await holdAudio(page);await seed(page,fixture({sound:true}));await page.locator('[data-game-care="pet"]').press('Enter');await expect.poll(async()=> (await record(page)).birds[0].mood).toBe(64);expect(await page.evaluate(()=>window.__careStarts)).toBe(0);
  if(cancel==='selection'){await closeCare(page);await chooseBird(page,'b2');await openCare(page);}if(cancel==='close')await closeCare(page);
  if(cancel==='route'){await closeCare(page);await page.locator('.game-world-exit').click();await expect(page.locator('#article-grid')).toBeVisible();}
  if(cancel==='mute')await sound(page,false);
  await page.evaluate(()=>window.__releaseCareAudio());await page.waitForTimeout(50);expect(await page.evaluate(()=>window.__careStarts)).toBe(0);
});

test('care unavailable stages retain natural artwork and cannot present unavailable actions',async({page})=>{
  for(const options of [{stage:'egg'},{stage:'chick'},{home:'departed'}]){
    await seed(page,fixture(options));if(options.home){await tab(page,'roster');await page.locator('[data-game-select="b1"]').click();await openCare(page);}
    const before=await record(page);
    if(options.stage){
      await expect(page.locator('.game-bird-sheet [data-game-care],.game-bird-sheet [data-game-talk]')).toHaveCount(0);
      await expect(page.locator('.game-sheet-heading')).toContainText('巣で育つ時間');
      await expect(page.locator('.game-nest-watch-art .game-sprite')).toHaveAttribute('data-stage',options.stage);
      await expect(page.locator('.game-nest-watch-next strong')).toHaveText(options.stage==='egg'?'ひな':'幼鳥');
      await expect(page.locator('.game-bird-sheet [data-game-panel="profile"]')).toBeEnabled();
      await expect(page.locator('.game-bird-sheet [data-game-panel="family"]')).toBeEnabled();
    }else{
      await expect(page.locator('[data-game-care="feed"]')).toBeDisabled();await expect(page.locator('[data-game-care="pet"]')).toBeDisabled();
      await expect(page.locator('#game-care-explanation')).toContainText('別の庭に巣立った');
    }
    expect(await record(page)).toEqual(before);
  }
});

test('care export preserves current values, cancelled import is exact, confirmed import with sound preference never autoplays',async({page})=>{
  await trackNativeAudio(page);await seed(page);await page.locator('[data-game-care="feed"]').click();await expect(page.locator('[data-game-fullness]')).toHaveText('60 / 100');await tab(page,'settings');
  await openManagement(page);const savedBeforeExport=await record(page),downloadEvent=page.waitForEvent('download');await page.locator('[data-game-action="export"]').click();const json=await downloadText(await downloadEvent);expect(json).toBe(serializeWorld(savedBeforeExport));const exported=validateWorld(JSON.parse(json));expect(exported.version).toBe(SAVE_VERSION);expect(await record(page)).toEqual(savedBeforeExport);expect(exported.birds[0].needs.food).toBe(60);expect(exported.care.cleanliness).toBe(15);expect(exported.settings.careSound).toBe(false);
  const next=fixture({sound:true});next.worldId+='-import';next.birds[0].needs.food=73;next.care.cleanliness=44;
  const file={name:'care.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(next))},before=await record(page);
  await openManagement(page);page.once('dialog',dialog=>dialog.dismiss());await page.locator('#game-import').setInputFiles(file);await expect(page.locator('#game-import')).toHaveValue('');expect(await record(page)).toEqual(before);
  await openManagement(page);page.once('dialog',dialog=>dialog.accept());await page.locator('#game-import').setInputFiles(file);await expect(page.locator('.game-message')).toContainText('復元');const restored=await record(page);expect(restored.worldId).not.toBe(before.worldId);expect(restored.worldId).not.toBe(next.worldId);expect(restored).toEqual(prepareWorldReplacement(before,next,now,restored.worldId));expect(restored.birds).toEqual(next.birds);expect(restored.care).toEqual(next.care);expect(restored.economy.gold).toBe(next.economy.gold);expect(await page.evaluate(()=>window.__careAudio.starts)).toBe(0);
  await tab(page,'garden');await openCare(page);await expect(page.locator('[data-game-fullness]')).toHaveText('73 / 100');await expect(page.locator('[data-game-cleanliness-value]')).toHaveText('44 / 100');await expectMuted(page);
});

for(const width of [320,768,1440])test(`care controls and floor-only tint fit ${width}px without changing bird contacts`,async({page},info)=>{
  await page.setViewportSize({width,height:950});await page.emulateMedia({reducedMotion:'reduce'});await seed(page);await closeCare(page);
  await page.locator('.game-room img').evaluateAll(async images=>{await Promise.all(images.map(image=>image.decode()));await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));});
  // Read the live document in one synchronous task. A locator.evaluateAll
  // can hand WebKit a detached snapshot just as the care receipt redraws.
  // Never accept an empty computed filter as equivalent to 'none'.
  const contacts=()=>page.evaluate(()=>[...document.querySelectorAll('.game-room-bird')].map(node=>{
    const img=node.querySelector('img');return {id:node.dataset.birdId,style:node.getAttribute('style'),src:img.src,filter:getComputedStyle(img).filter};
  }));
  let before;
  await expect.poll(async()=>{before=await contacts();return before.length===2&&before.every(b=>b.filter==='none');}).toBe(true);
  expect(before.every(b=>b.filter==='none')).toBe(true);const floor=page.locator('.game-floor-soil');expect(Number(await floor.evaluate(node=>getComputedStyle(node).opacity))).toBeGreaterThan(0);expect(Number(await floor.evaluate(node=>getComputedStyle(node).opacity))).toBeLessThanOrEqual(.22);await expect(floor).toHaveAttribute('aria-hidden','true');await expect(floor).toHaveCSS('pointer-events','none');await expect(floor).toHaveCSS('z-index','1');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  if(info.project.name==='chrome')await page.locator('.game-room').screenshot({path:info.outputPath(`care-floor-dirty-${width}.png`),animations:'disabled'});
  await closeCare(page);await page.locator('[data-game-care="clean"]').click();await expect(floor).toHaveCSS('opacity','0');
  await expect.poll(contacts).toEqual(before);
  await openCare(page);await page.locator('[data-game-care="pet"]').press('Enter');await expect(page.locator('.game-app')).toHaveAttribute('data-care-motion','off');await expect(page.locator('.game-care-feedback').last()).toContainText('ぴっ');
  await page.locator('.game-room img').evaluateAll(async images=>{await Promise.all(images.map(image=>image.decode()));await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));});
  if(info.project.name==='chrome'){await page.locator('.game-care').screenshot({path:info.outputPath(`care-controls-${width}.png`),animations:'disabled'});await closeCare(page);await page.locator('.game-room').screenshot({path:info.outputPath(`care-floor-clean-${width}.png`),animations:'disabled'});}
});

test('care Gems share the daily cap, but full birds still respond; reload never replays rewards and only elapsed time reduces bars',async({page})=>{
 const w=fixture();w.birds[0].needs.food=80;w.birds[0].needs.energy=60;await seed(page,w);const before=(await record(page)).decor.points,day=24*60*60*1000;
 await page.locator('[data-game-care="feed"]').click();await expect.poll(async()=>(await record(page)).decor.points).toBe(before+6);await expect(page.locator('.game-gem-reward')).toContainText('+6 Gem');await expect(page.locator('[data-game-care="feed"]')).toBeDisabled();
 await page.locator('[data-game-care="pet"]').press('Enter');await expect.poll(async()=>(await record(page)).decor.points).toBe(before+10);await expect(page.locator('.game-gem-reward')).toContainText('+4 Gem');await expect(page.locator('[data-game-energy]')).toHaveText('80 / 100');
 await page.locator('[data-game-talk="名前を呼ぶ"]').click();await expect(page.locator('[data-game-energy]')).toHaveText('100 / 100');await expect.poll(async()=>(await record(page)).decor.points).toBe(before+10);await expect(page.locator('[data-game-talk="名前を呼ぶ"]')).toBeEnabled();await expect(page.locator('[data-game-care="pet"]')).toBeEnabled();
 await page.locator('[data-game-talk="名前を呼ぶ"]').click();expect((await record(page)).decor.points).toBe(before+10);expect((await record(page)).careRules.extraUsed).toBe(10);
 const full=await record(page);await page.reload();await expect(page.locator('.game-app')).toBeVisible();expect(await record(page)).toEqual(full);await expect(page.locator('.game-gem-reward')).toHaveCount(0);await openCare(page);await expect(page.locator('[data-next-care]')).toHaveCount(0);
 await page.evaluate(time=>{Date.now=()=>time;},now+day);await expect(page.locator('[data-game-energy]')).toHaveText('70 / 100',{timeout:10000});await expect(page.locator('[data-game-fullness]')).toHaveText('70 / 100');await expect(page.locator('[data-game-care="pet"]')).toBeEnabled();const next=await record(page);expect(next.paused).toBe(true);expect(next.tick).toBe(full.tick);expect(next.seed).toBe(full.seed);expect(next.decor.points).toBe(full.decor.points);expect(next.careRules.extraUsed).toBe(0);
 await page.locator('[data-game-care="pet"]').press('Enter');await expect(page.locator('[data-game-energy]')).toHaveText('90 / 100');await expect.poll(async()=>(await record(page)).decor.points).toBe(before+15);expect((await record(page)).economy.gold).toBe(w.economy.gold);
});
