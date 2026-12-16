import {test,expect} from '@playwright/test';
async function setup(page,kind='normal',sound=true){
 await page.goto('');const base=new URL('./',page.url()).href;
 await page.setContent(`<link rel="stylesheet" href="${base}src/encounter-ui.css"><style>body{margin:0}#fixture{height:100vh;overflow:auto;padding:12px;box-sizing:border-box}</style><main id="fixture"></main>`);
 await page.evaluate(async({base,kind,sound})=>{
  const Native=window.AudioContext||window.webkitAudioContext;window.petSounds=[];if(Native)window.AudioContext=class extends Native{createBufferSource(){const osc=super.createBufferSource(),start=osc.start.bind(osc),stop=osc.stop.bind(osc);const record={starts:0,stops:0,ended:false};osc.start=(...a)=>{if(osc.buffer?.length===60000&&osc.buffer?.sampleRate===48000){record.pcm=osc.buffer.getChannelData(0).slice();window.petSounds.push(record);}record.starts++;return start(...a)};osc.stop=(...a)=>{record.stops++;return stop(...a)};osc.addEventListener('ended',()=>record.ended=true);return osc;}};
  const {createWorld}=await import(base+'src/engine.js'),{encounterSystem:system}=await import(base+'src/encounters.js'),{openGameStore}=await import(base+'src/game-store.js'),{mountEncounterPanel}=await import(base+'src/encounter-controller.js'),{arriveGardenCrow}=await import(base+'src/garden-crows.js'),{arriveGardenRaptor}=await import(base+'src/garden-raptors.js');
  let w=createWorld(Date.now());w.settings.motion=true;const ids=system.catalog.slice(0,2).map(e=>e.id),token=()=>({worldId:w.worldId,revision:w.revision,gardenId:w.encounters.garden.id});
  for(const id of ids){system.enterGarden(w,token());w.encounters.queue=[id];w.encounters.garden.guestGardenId=w.encounters.garden.id;system.open(w,id,token());for(const step of system.catalog.find(e=>e.id===id).steps)system.act(w,w.encounters.active.instanceId,step.action,token());}
  arriveGardenCrow(w,'large-billed-crow',Date.now()-700000,token());arriveGardenRaptor(w,'black-kite',Date.now()-200000,token());w.encounters.raptor.active=null;w.encounters.garden.open=false;
  const store=await openGameStore();w=await store.transact(()=>w);let now=0,fail=false,release=null,hold=false;const records=[];
  const original=Element.prototype.animate;Element.prototype.animate=function(...args){const a=original.apply(this,args);if(this.matches('[data-pet-portrait]')){const record={id:this.closest('[data-encounter-rub]').dataset.encounterRub,animation:a,points:points(),reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,visible:document.visibilityState,frames:[],samples:[],cancels:[]};records.push(record);const cancel=a.cancel.bind(a);a.cancel=()=>{record.cancels.push({time:performance.now(),stack:new Error().stack});return cancel();};const sample=()=>{record.samples.push({time:performance.now(),state:a.playState,currentTime:a.currentTime,connected:this.isConnected,transform:getComputedStyle(this).transform,hidden:document.hidden});if(this.isConnected)record.frames.push(getComputedStyle(this).transform);if(a.playState==='running')requestAnimationFrame(sample);};requestAnimationFrame(sample);}return a;};
  const id=kind==='normal'?ids[0]:kind==='crow'?'large-billed-crow':'black-kite';
  const points=()=> (kind==='normal'?w.encounters.friendship:kind==='crow'?w.encounters.crow.visits:w.encounters.raptor.visits).find(v=>v.id===id)?.petPoints||0;
  const panel=mountEncounterPanel(document.querySelector('#fixture'),{base,getWorld:()=>w,getSound:()=>window.petQA?.sound!==false,petNow:()=>window.petQA?.realTime?performance.now():now,transact:async fn=>{if(hold)await new Promise(r=>release=r);if(fail){const next=structuredClone(w);fn(next);throw Error('injected save failure after mutation');}w=await store.transact(fn);if(window.petQA?.holdDelivery)await new Promise(r=>release=r);return w;}});
  window.petQA={panel,id,ids,sound,world:()=>structuredClone(w),points,records,advance:()=>now+=1001,fail:v=>fail=v,hold:v=>hold=v,release:()=>{hold=false;window.petQA.holdDelivery=false;release?.();},waiting:()=>!!release,set:async fn=>{w=await store.transact(x=>{const result=fn(x);result.revision++;return result;});panel.refresh();}};
  if(kind==='normal')panel.entry(id);else{panel.notebook();document.querySelector('[data-crow-notebook]').click();document.querySelector(`[data-${kind==='crow'?'crow':'raptor'}-entry="${id}"]`).click();}
 },{base,kind,sound});
 await page.locator('[data-encounter-rub] img').evaluate(i=>i.decode());
 // A person cannot rub an image before its first painted frame. WebKit CI can
 // defer its initial rendering clock even after decoding and DOM input are ready.
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve())));
}
async function reducedMotion(page,value){await page.emulateMedia({reducedMotion:value?'reduce':'no-preference'});await expect.poll(()=>page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(value);await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve())));}
async function gain(page){const target=page.locator('[data-encounter-rub]');await target.press('Enter');await page.evaluate(()=>petQA.advance());await target.press('Enter');}
for(const kind of ['normal','crow','raptor']){
 test(`${kind}: only committed points shake, no burst banking or save side effects`,async({page})=>{
  await setup(page,kind);const before=await page.evaluate(()=>petQA.world());await gain(page);await expect.poll(()=>page.evaluate(()=>petQA.records.length)).toBe(1);expect(await page.evaluate(()=>petQA.points())).toBe(1);
  const after=await page.evaluate(()=>petQA.world());for(const key of ['birds','economy','seed','tick','events','lifecycle','field','collectionEndings'])expect(after[key]).toEqual(before[key]);
  expect(await page.evaluate(()=>petQA.records[0].animation.effect.getTiming().duration)).toBe(540);await expect.poll(()=>page.evaluate(()=>petQA.records[0].frames.some(value=>value!=='none'&&value!=='matrix(1, 0, 0, 1, 0, 0)'))).toBe(true);for(let i=0;i<8;i++)await page.locator('[data-encounter-rub]').press('Enter');expect(await page.evaluate(()=>petQA.points())).toBe(1);expect(await page.evaluate(()=>petQA.records.length)).toBe(1);
  await page.evaluate(()=>petQA.advance());await page.locator('[data-encounter-rub]').press('Enter');await expect.poll(()=>page.evaluate(()=>petQA.records.length)).toBe(2);expect(await page.evaluate(()=>petQA.records.filter(r=>r.animation.playState==='running').length)).toBeLessThanOrEqual(1);expect(await page.evaluate(()=>petSounds.length)).toBe(2);expect(await page.evaluate(()=>petSounds.filter(s=>s.starts&&!s.ended&&s.stops<2).length)).toBeLessThanOrEqual(1);
  await page.waitForTimeout(600);expect(await page.locator('[data-encounter-rub] img').evaluate(i=>getComputedStyle(i).transform)).toBe('none');const committed=await page.evaluate(()=>petQA.world());await page.reload();const stored=await page.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('buncho-ureshi-garden-v1',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,q=db.transaction('world').objectStore('world').get('current');q.onsuccess=()=>{resolve(q.result);db.close();};};}));expect(stored).toEqual(committed);
 });
 test(`${kind}: failed save, cap, reduced motion, setting and page departure`,async({page})=>{
  await setup(page,kind);const original=await page.evaluate(()=>petQA.world());await page.evaluate(()=>petQA.fail(true));await gain(page);await page.waitForTimeout(50);expect(await page.evaluate(()=>petQA.world())).toEqual(original);expect(await page.evaluate(()=>petSounds.length)).toBe(0);expect(await page.evaluate(()=>petQA.records.length)).toBe(0);
  await page.evaluate(()=>petQA.fail(false));await reducedMotion(page,true);await gain(page);await expect.poll(()=>page.evaluate(()=>petQA.points())).toBe(1);expect(await page.evaluate(()=>petQA.records.length)).toBe(0);
  await reducedMotion(page,false);await page.evaluate(()=>petQA.set(w=>{w.settings.motion=false;return w;}));await gain(page);await expect.poll(()=>page.evaluate(()=>petQA.points())).toBe(2);expect(await page.evaluate(()=>petQA.records.length)).toBe(0);
  await page.evaluate(()=>petQA.set(w=>{w.settings.motion=true;for(const a of [w.encounters.friendship,w.encounters.crow.visits,w.encounters.raptor.visits]){const v=a.find(v=>v.id===petQA.id);if(v)v.petPoints=1000000;}return w;}));await gain(page);await page.waitForTimeout(50);expect(await page.evaluate(()=>petQA.points())).toBe(1000000);expect(await page.evaluate(()=>petSounds.length)).toBe(2);expect(await page.evaluate(()=>petQA.records.length)).toBe(0);
 });
 test(`${kind}: delayed transaction cannot reward or animate a departed target`,async({page})=>{
  await setup(page,kind);const before=await page.evaluate(()=>petQA.world());await page.evaluate(()=>petQA.hold(true));await gain(page);await expect.poll(()=>page.evaluate(()=>petQA.waiting())).toBe(true);await page.evaluate(()=>petQA.panel.entry(petQA.ids[1]));await page.evaluate(()=>petQA.release());await page.waitForTimeout(80);expect(await page.evaluate(()=>petQA.world())).toEqual(before);expect(await page.evaluate(()=>petSounds.length)).toBe(0);expect(await page.evaluate(()=>petQA.records.length)).toBe(0);
 });
}
for(const width of [320,375,402])test(`real pointer input and re-render at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:844});await setup(page);const img=page.locator('[data-encounter-rub] img');const before=await img.boundingBox();const b=await page.locator('[data-encounter-rub]').boundingBox();await page.evaluate(()=>petQA.realTime=true);await page.mouse.move(b.x+b.width*.4,b.y+b.height*.4);await page.mouse.down();for(let i=0;i<60&&await page.evaluate(()=>petQA.points())===0;i++){await page.mouse.move(b.x+b.width*(i%2?.4:.6),b.y+b.height*.4);await page.waitForTimeout(100);}await page.mouse.up();await expect.poll(()=>page.evaluate(()=>petQA.records.length)).toBe(1);expect(await page.evaluate(()=>petQA.points())).toBe(1);await expect(page.locator('[data-pet-note]')).toHaveCount(3);expect(await page.evaluate(()=>petSounds.length)).toBe(1);const notes=await page.locator('[data-pet-note]').evaluateAll(ns=>ns.map(n=>n.getBoundingClientRect().toJSON()));expect(notes.every((r,i)=>r.left>=0&&r.right<=width&&(!i||r.left>notes[i-1].right))).toBe(true);await page.evaluate(()=>petQA.panel.refresh());await expect(page.locator('[data-pet-note]')).toHaveCount(0);expect(await page.evaluate(()=>petQA.records[0].animation.playState)).not.toBe('running');expect(await page.evaluate(()=>petQA.records.length)).toBe(1);expect(await img.boundingBox()).toEqual(before);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test('in-flight burst cannot duplicate points, and changing motion preference cancels the response',async({page})=>{
 await setup(page);await page.evaluate(()=>petQA.hold(true));await gain(page);await expect.poll(()=>page.evaluate(()=>petQA.waiting())).toBe(true);for(let i=0;i<8;i++){await page.evaluate(()=>petQA.advance());await page.locator('[data-encounter-rub]').press('Enter');}expect(await page.evaluate(()=>petQA.points())).toBe(0);await page.evaluate(()=>petQA.release());await expect.poll(()=>page.evaluate(()=>petQA.records.length)).toBe(1);expect(await page.evaluate(()=>petQA.points())).toBe(1);await reducedMotion(page,true);await expect.poll(()=>page.evaluate(()=>petQA.records[0].animation.playState)).toBe('idle');
});

test('already committed pet remains on its original bird when delivery follows navigation',async({page})=>{
 await setup(page);await page.evaluate(()=>petQA.holdDelivery=true);await gain(page);await expect.poll(()=>page.evaluate(()=>petQA.waiting())).toBe(true);expect(await page.evaluate(()=>petQA.points())).toBe(1);await page.evaluate(()=>petQA.panel.entry(petQA.ids[1]));await page.evaluate(()=>petQA.release());await page.waitForTimeout(80);expect(await page.evaluate(()=>petQA.points())).toBe(1);expect(await page.evaluate(()=>petQA.world().encounters.friendship.find(v=>v.id===petQA.ids[1])?.petPoints||0)).toBe(0);expect(await page.evaluate(()=>petQA.records.length)).toBe(0);
});

test('protected photo image transform remains intact while its portrait responds',async({page})=>{
 await setup(page);await page.addStyleTag({content:'[data-encounter-rub] img{transform:none!important}'});await gain(page);await expect.poll(()=>page.evaluate(()=>petQA.records.length)).toBe(1);await expect.poll(()=>page.evaluate(()=>petQA.records[0].frames.some(v=>v!=='none'&&v!=='matrix(1, 0, 0, 1, 0, 0)'))).toBe(true);expect(await page.locator('[data-encounter-rub] img').evaluate(i=>getComputedStyle(i).transform)).toBe('none');expect(await page.evaluate(()=>petQA.points())).toBe(1);
});

test.afterEach(async({page},info)=>{if(info.status!==info.expectedStatus){const records=await page.evaluate(()=>window.petQA?.records.map(({animation,...record})=>({...record,state:animation.playState,currentTime:animation.currentTime}))).catch(()=>null);await info.attach('pet-animation-observations',{body:JSON.stringify(records,null,2),contentType:'application/json'});}});

for(const kind of ['normal','crow','raptor'])test(`${kind}: three fan hearts and one sound after durable gain; mute independent of motion`,async({page})=>{
 await setup(page,kind);await gain(page);await expect.poll(()=>page.evaluate(()=>petQA.points())).toBe(1);await expect.poll(()=>page.evaluate(()=>petSounds.filter(s=>s.starts).length)).toBe(1);await expect(page.locator('[data-pet-note]')).toHaveCount(3);expect(await page.locator('[data-pet-note]').allTextContents()).toEqual(['♥','♥','♥']);
 const frames=await page.evaluate(()=>new Promise(resolve=>{const out=[],end=performance.now()+500;function frame(){const ns=[...document.querySelectorAll('[data-pet-note]')],img=document.querySelector('[data-pet-portrait]'),ir=img.getBoundingClientRect(),rs=ns.map(n=>n.getBoundingClientRect());out.push({positions:rs.map(r=>[r.x,r.y]),overlap:rs.some((r,i)=>r.bottom>ir.top||rs.some((o,j)=>j>i&&r.left<o.right&&r.right>o.left&&r.top<o.bottom&&r.bottom>o.top))});if(performance.now()<end)requestAnimationFrame(frame);else resolve(out);}requestAnimationFrame(frame);}));
 expect(frames.every(f=>!f.overlap)).toBe(true);expect(frames.some(f=>f.positions.length===3&&f.positions[0][0]<f.positions[1][0]&&f.positions[1][0]<f.positions[2][0])).toBe(true);await expect(page.locator('[data-pet-note]')).toHaveCount(0);await expect.poll(()=>page.evaluate(()=>petSounds.every(s=>s.ended))).toBe(true);
 await page.evaluate(()=>petQA.sound=false);await gain(page);await expect.poll(()=>page.evaluate(()=>petQA.points())).toBe(2);expect(await page.evaluate(()=>petSounds.length)).toBe(1);await expect(page.locator('[data-pet-note]')).toHaveCount(3);
 await page.evaluate(()=>petQA.sound=true);await reducedMotion(page,true);await gain(page);await expect.poll(()=>page.evaluate(()=>petQA.points())).toBe(3);await expect.poll(()=>page.evaluate(()=>petSounds.length)).toBe(2);await expect(page.locator('[data-pet-note]')).toHaveCount(0);
 await reducedMotion(page,false);await page.evaluate(()=>petQA.set(w=>{w.settings.motion=false;return w;}));await gain(page);await expect.poll(()=>page.evaluate(()=>petSounds.length)).toBe(3);await expect(page.locator('[data-pet-note]')).toHaveCount(0);
 await page.evaluate(()=>petQA.fail(true));await gain(page);await page.waitForTimeout(100);expect(await page.evaluate(()=>petSounds.length)).toBe(3);
});

test('one saved pet sound leaves an independently playing music element uninterrupted',async({page})=>{
 await setup(page);await page.evaluate(()=>{const audio=document.createElement('audio');audio.src=new URL('audio/01_meadow_morning.wav',location.href).href;audio.loop=true;audio.volume=.12;document.body.append(audio);window.backgroundMusic=audio;const button=document.createElement('button');button.textContent='play music';button.id='music-test';button.onclick=()=>audio.play();document.body.append(button);});await page.locator('#music-test').click();await expect.poll(()=>page.evaluate(()=>backgroundMusic.currentTime)).toBeGreaterThan(0);const before=await page.evaluate(()=>({time:backgroundMusic.currentTime,volume:backgroundMusic.volume}));await gain(page);await expect.poll(()=>page.evaluate(()=>petSounds.length)).toBe(1);await page.waitForTimeout(300);const state=await page.evaluate(()=>({time:backgroundMusic.currentTime,paused:backgroundMusic.paused,volume:backgroundMusic.volume}));expect(state.time).toBeGreaterThan(before.time);expect(state.paused).toBe(false);expect(state.volume).toBe(before.volume);
});

test('a slow successful save on the same visible target still sounds exactly once',async({page})=>{
 await setup(page);await page.evaluate(()=>petQA.hold(true));await gain(page);await expect.poll(()=>page.evaluate(()=>petQA.waiting())).toBe(true);await page.waitForTimeout(1600);expect(await page.evaluate(()=>petSounds.length)).toBe(0);await page.evaluate(()=>petQA.release());await expect.poll(()=>page.evaluate(()=>petQA.points())).toBe(1);await expect.poll(()=>page.evaluate(()=>petSounds.length)).toBe(1);await expect(page.locator('[data-pet-note]')).toHaveCount(3);
});

test('actual game music source and volume continue through saved pet feedback',async({page})=>{
 await setup(page);await page.evaluate(async()=>{const {createGameMusic}=await import(new URL('src/game-music.js',location.href));const Native=window.AudioContext||window.webkitAudioContext;window.musicProbe={starts:0,stops:0};class Context extends Native{constructor(){super();musicProbe.context=this;}createBufferSource(){const source=super.createBufferSource(),start=source.start.bind(source),stop=source.stop.bind(source);source.start=(...args)=>{musicProbe.starts++;return start(...args)};source.stop=(...args)=>{musicProbe.stops++;return stop(...args)};return source;}}window.realMusic=createGameMusic({base:new URL('.',location.href).href,Context});realMusic.setVolume(.12);const b=document.createElement('button');b.id='native-music';b.textContent='play native music';b.onclick=()=>realMusic.playCurrentFromGesture();document.body.append(b);});await page.locator('#native-music').click();await expect.poll(()=>page.evaluate(()=>realMusic.state().status)).toBe('playing');const before=await page.evaluate(()=>({time:musicProbe.context.currentTime,state:realMusic.state()}));await gain(page);await expect.poll(()=>page.evaluate(()=>petSounds.length)).toBe(1);await page.waitForTimeout(300);const after=await page.evaluate(()=>({time:musicProbe.context.currentTime,state:realMusic.state(),starts:musicProbe.starts,stops:musicProbe.stops}));expect(after.state).toEqual(before.state);expect(after.time).toBeGreaterThan(before.time);expect(after.starts).toBe(1);expect(after.stops).toBe(0);await page.evaluate(()=>realMusic.dispose());
});

for(const kind of ['normal','crow','raptor'])test(`${kind}: all four exact approved sounds are independent of bird kind and game RNG`,async({page})=>{
 await setup(page,kind);const before=await page.evaluate(()=>{window.originalGameplayRandom=Math.random;Math.random=()=>{throw Error('pet feedback advanced gameplay RNG');};return petQA.world();});
 for(let i=0;i<4;i++){
  await page.evaluate(i=>{window.originalPetEntropy??=crypto.getRandomValues.bind(crypto);crypto.getRandomValues=array=>{array[0]=(i+.5)/4*4294967296;return array;};},i);await gain(page);await expect.poll(()=>page.evaluate(()=>petSounds.length)).toBe(i+1);
  const exact=await page.evaluate(async i=>{const {getPetSound}=await import(new URL('src/pet-sounds.js',location.href));const expected=getPetSound(i),actual=petSounds.at(-1).pcm;return actual.length===expected.length&&actual.every((v,j)=>v===expected[j]);},i);expect(exact).toBe(true);await expect(page.locator('[data-pet-note]')).toHaveCount(3);expect(await page.locator('[data-pet-note]').allTextContents()).toEqual(['♥','♥','♥']);
 }
 const after=await page.evaluate(()=>{crypto.getRandomValues=originalPetEntropy;Math.random=originalGameplayRandom;return petQA.world();});expect(await page.evaluate(()=>petQA.points())).toBe(4);for(const key of ['seed','birds','economy','events','tick','collectionEndings'])expect(after[key]).toEqual(before[key]);
});

test('muted visits skip audio and a missing bank never blocks a saved pet',async({page})=>{
 const requests=[],errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/src/data/pet-sound-pcm.js*',route=>{
  requests.push(route.request().url());
  return route.abort();
 });
 await setup(page,'normal',false);
 await gain(page);
 await expect.poll(()=>page.evaluate(()=>petQA.records.length)).toBe(1);
 expect(await page.evaluate(()=>petQA.points())).toBe(1);
 expect(requests).toEqual([]);
 await page.evaluate(()=>petQA.sound=true);
 await gain(page);
 await expect.poll(()=>requests.length).toBe(1);
 await expect.poll(()=>page.evaluate(()=>petQA.records.length)).toBe(2);
 expect(await page.evaluate(()=>petQA.points())).toBe(2);
 expect(await page.evaluate(()=>petSounds.length)).toBe(0);
 expect(errors).toEqual([]);
});

test('leaving a bird before its sound arrives prevents a late chime',async({page})=>{
 let release;
 const gate=new Promise(resolve=>{release=resolve;});
 const requested=page.waitForRequest('**/src/data/pet-sound-pcm.js*');
 await page.route('**/src/data/pet-sound-pcm.js*',async route=>{
  await gate;
  await route.continue();
 });
 let pcm;
 try{
  await setup(page);
  pcm=(await requested).url();
  await gain(page);
  await expect.poll(()=>page.evaluate(()=>petQA.records.length)).toBe(1);
  expect(await page.evaluate(()=>petQA.points())).toBe(1);
  await page.evaluate(()=>petQA.panel.entry(petQA.ids[1]));
 }finally{release();}
 await page.evaluate(async url=>{
  await import(url);
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
 },pcm);
 expect(await page.evaluate(()=>petSounds.length)).toBe(0);
});
