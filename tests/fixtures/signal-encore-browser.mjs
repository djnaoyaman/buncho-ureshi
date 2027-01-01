// Synthetic-only fixtures and browser helpers for B08. No production URL or save.
import assert from 'node:assert/strict';
import {createWorld,createBird,validateWorld,serializeWorld,parseSave,economyToken,bumpRevision} from '../../src/engine.js';
import {homeSignal,homeFamilySignal} from '../../src/home-care-response.js';

export const NOW=Date.UTC(2026,11,31,5);
export const PROFILES={
 quiet:{preference:'静かな枝',personality:{curiosity:40,sociability:35,caution:90}},
 explorer:{preference:'探検',personality:{curiosity:85,sociability:40,caution:18}},
 water:{preference:'水浴び',personality:{curiosity:35,sociability:32,caution:25}},
 social:{preference:'おしゃべり',personality:{curiosity:44,sociability:85,caution:20}}
};
const colors=['white','sakura','silver','cinnamon'];
export const matrix=Object.keys(PROFILES).flatMap((profile,p)=>
 ['copy','stay'].flatMap((first,f)=>['join','rest'].flatMap((answer,a)=>[320,390].map((width,i)=>({
  profile,first,answer,width,height:width===320?568:844,
  stage:(p+f+a+i)%2?'juvenile':'adult',color:colors[(p+f+2*a+i)%4]
 })))));
export function syntheticWorld({profile='quiet',stage='adult',color='white',pair=false,family=false,energy=90,food=90,paused=true,motion=false,seed=621}={}){
 const w=createWorld(NOW,seed);w.paused=paused;w.settings.motion=motion;w.settings.careSound=false;
 const p=PROFILES[profile],b=w.birds[0];Object.assign(b,{stage,color,preference:p.preference,personality:{...p.personality}});
 b.needs.energy=energy;b.needs.food=food;
 // Another independent resident or a validated parent-child family.
 if(pair||family){ const other=createBird(w,{stage:'adult',color:'silver',name:b.name,home:'resident',sex:b.sex==='female'?'male':'female'});
  other.needs.energy=90;other.needs.food=90;
  Object.assign(other,{preference:PROFILES.social.preference,personality:{...PROFILES.social.personality}});
  if(family){const child=createBird(w,{stage:'juvenile',color:'cinnamon',name:b.name,home:'resident',parents:[b.id,other.id],generation:1});
   child.needs.energy=90;child.needs.food=90;
  }
 }
 validateWorld(w);assert.deepEqual(parseSave(serializeWorld(w)),w);return w;
}
// Independent expected follow-up chart, deliberately not imported from B08.
export function expectedEncore(profile,stage,first,answer){
 const copy=first==='copy';
 const [cue,joined,mark,joinedMark,label]={
  quiet:copy?['left','preen',null,null,'そっと まねする']:['left','right',null,null,'となりで 見る'],
  explorer:copy&&stage==='juvenile'?['left','right',null,null,'同じ ほうを 見る']:['right','left',null,null,'同じ ほうを 見る'],
  water:copy?['preen','left',null,null,'羽の まねを する']:['right','preen',null,null,'羽を みる'],
  social:copy?['left','right','ピッ ピピッ','ピピッ','ピッ、ピピッ']:['right','left','ピッ','ピッ ピッ','ピッ、と かえす']
 }[profile];
 return {cue,joined,mark,joinedMark,label,pose:answer==='rest'?'rest':joined};
}
export function nativeReceipt(w,birdId,first,previous=null){
 const b=w.birds.find(x=>x.id===birdId),lead=homeSignal(w,b);
 assert.ok(lead,'native ordinary lead must exist');
 const reply=homeSignal(w,b,first,previous??lead);
 assert.ok(reply,'native ordinary reply must exist');
 return {lead,reply,family:homeFamilySignal(w,b,reply)};
}
export async function readSave(page){
 return page.evaluate(()=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('buncho-ureshi-garden-v1',1);
  req.onerror=()=>reject(req.error);req.onupgradeneeded=()=>{req.transaction.abort();reject(new Error('synthetic save missing'));};
  req.onsuccess=()=>{const db=req.result,tx=db.transaction('world','readonly'),q=tx.objectStore('world').get('current');
   tx.oncomplete=()=>{db.close();resolve(q.result);};tx.onabort=tx.onerror=()=>{db.close();reject(tx.error);};};
 }));
}
export async function writeSyntheticSave(page,w,{notify=false,clickAfter=null}={}){
 validateWorld(w);
 // For test isolation: never seed or alter an actual hosted origin.
 assert.ok(['127.0.0.1','localhost','synthetic.invalid'].includes(new URL(page.url()).hostname),'synthetic local origin only');
 return await page.evaluate(({w,notify,clickAfter})=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('buncho-ureshi-garden-v1',1);
  req.onerror=()=>reject(req.error);
  req.onupgradeneeded=()=>req.result.createObjectStore('world');
  req.onsuccess=()=>{const db=req.result,tx=db.transaction('world','readwrite');tx.objectStore('world').put(w,'current');
   tx.oncomplete=()=>{db.close();if(notify){const ch=new BroadcastChannel('buncho-garden-updates');ch.postMessage('refresh');ch.close();}
    const button=clickAfter?document.querySelector(clickAfter):null;if(button)button.click();resolve(!!button);};
   tx.onabort=tx.onerror=()=>{db.close();reject(tx.error);};};
 }),{w,notify,clickAfter});
}
export async function expectSaveBytes(page,expected){
 const current=await readSave(page);assert.ok(current,'synthetic IDB record must exist');
 // Verify exact JSON bytes as well as game validation, no picking of fields.
 assert.equal(JSON.stringify(current),JSON.stringify(expected));
 assert.equal(serializeWorld(current),serializeWorld(expected));
}
export async function setupBrowser(page,w,{width=390,height=844,firstCare=false}={}){
 await page.setViewportSize({width,height});await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(({now,id,firstCare})=>{
  Date.now=()=>now;
  localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));
  localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));
  localStorage.setItem('buncho.first-care-guide.v1',JSON.stringify({worldId:id,step:firstCare?'look':'skip',shown:firstCare}));
  // Observe actual new audio attempts, not merely the settings label.
  window.__b08SoundStarts=0;window.__b08WorldWrites=0;
  for(const fn of ['put','add','delete','clear']){
   const orig=IDBObjectStore.prototype[fn];IDBObjectStore.prototype[fn]=function(...args){
    if(this.transaction.db.name==='buncho-ureshi-garden-v1'&&this.name==='world')window.__b08WorldWrites++;
    return orig.apply(this,args);
   };
  }
  for(const [prototype,fn] of [[window.HTMLMediaElement?.prototype,'play'],[window.AudioScheduledSourceNode?.prototype,'start']]){
   if(!prototype?.[fn])continue;const orig=prototype[fn];prototype[fn]=function(...args){window.__b08SoundStarts++;return orig.apply(this,args);};
  }
 },{now:NOW,id:w.worldId,firstCare});
}
export async function openBuiltGame(page,w,options={}){
 await setupBrowser(page,w,options);
 // Existing Playwright baseURL must be a local build. Abort any outside request,
 // including optional telemetry/remote assets. No real save can be reached.
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());
  return ['localhost','127.0.0.1'].includes(url.hostname)?route.continue():route.abort();
 });
 await page.goto('');await writeSyntheticSave(page,w);await page.goto('game/');
 await page.locator('body[data-game-intro=done]').waitFor();
}
// Native room-toy observation has priority with motion reduced. Finish it
// using the existing read-only 'watch' choice; never forge a signal.
export async function reachOrdinarySignal(page){
 const panel=page.locator('.game-bird-sheet[open]');
 const ordinary=panel.locator('[data-home-signal-offer]:not([data-first-play]):not([data-home-memory-signal]):not([data-companion-signal]):not([data-water-signal])');
 const watch=panel.locator('[data-home-toy-invitation] [data-game-toy-invitation=watch]');
 await ordinary.or(watch).first().waitFor({state:'visible'});
 if(!await ordinary.isVisible()&&await watch.isVisible())await watch.tap();
 await ordinary.waitFor({state:'visible'});return ordinary;
}
export async function openBird(page,id){
 const toggle=page.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();
 const picked=page.locator('.game-room-bird[data-bird-id="'+id+'"]');
 await picked.tap();
 const sheet=page.locator('.game-bird-sheet[open][data-bird-id="'+id+'"]');await sheet.waitFor();
 return sheet;
}
// One pure helper for both preflight and integration. It checks the footprint via
// the actual native image and actual finger SVG path's contact anchor (140,10).
export async function inspectFingerContact(sprite,perch){
 const img=sprite.locator('.game-pose-window img');
 await img.evaluate(el=>el.decode());
 const foot=await img.evaluate(el=>{const s=el.closest('.game-sprite'),r=el.getBoundingClientRect();
   return {x:r.left+r.width*Number(s.dataset.footX)/el.naturalWidth,y:r.top+r.height*Number(s.dataset.footY)/el.naturalHeight};});
 const top=await perch.evaluate(svg=>{const m=svg.getScreenCTM();if(!m)throw Error('finger not drawn');
   const p=new DOMPoint(140,10).matrixTransform(m);return {x:p.x,y:p.y,w:svg.getBoundingClientRect().width};});
 return {dx:Math.abs(foot.x-top.x),dy:Math.abs(foot.y-top.y),tolerance:Math.max(2,top.w*.035)};
}

// F3 fixture is built through the actual story and encounter transitions.
// Load dynamically so the ordinary test fixture remains reusable on pre-F3
// main. The F3 tests themselves must run after the supervisor's F3 merge.
export async function syntheticGuestVisit(key){
 const {GUEST_HOMES}=await import('../../src/guest-friend-story-data.js');
 const {initialGuestFriendships,guestStoryTransition,validateGuestFriendships}=await import('../../src/guest-friend-story.js');
 const {encounterSystem}=await import('../../src/encounters.js');
 const w=syntheticWorld({profile:'social',paused:false});
 const b=w.birds[0],h=GUEST_HOMES[key],cue=h.cues[0];
 assert.ok(h);let state=initialGuestFriendships(w);
 const act=(panel,action,extra={})=>{
  const ui={panel,selected:b.id,view:12,busy:false,pendingReturn:false,crowPending:false,now:NOW};
  const token={worldId:w.worldId,revision:w.revision,seq:state.seq,view:ui.view,key,action,birdId:b.id,...extra};
  const r=guestStoryTransition(w,state,token,ui);assert.equal(r.changed,true,JSON.stringify(r));state=r.state;validateGuestFriendships(state,w);
 };
 assert.equal(encounterSystem.enterGarden(w,economyToken(w),b.id).changed,true);
 if(w.encounters.garden.id!==h.gardenId)assert.equal(encounterSystem.selectGarden(w,h.gardenId,economyToken(w)).changed,true);
 const gardenVisit=w.encounters.garden.visits[h.gardenId];
 act('outdoors','meet',{cueId:cue.id,gardenVisit});
 act('outdoors','garden-play',{cueId:cue.id,gardenVisit,choice:'watch'});
 assert.equal(encounterSystem.leaveGarden(w,economyToken(w)).changed,true);
 w.guestFriendships=state;b.action={kind:'rest',target:null,startedTick:w.tick};b.needs.food=85;b.needs.energy=85;
 validateWorld(w);act('friends','start-visit');w.guestFriendships=state;bumpRevision(w);validateWorld(w);
 assert.deepEqual(parseSave(serializeWorld(w)),w);assert.equal(w.guestFriendships.active.key,key);
 return w;
}

// Order an empty read/write transaction after any already-started readonly
// save lookups, then allow rendering to settle. This makes forged/stale click
// assertions observe asynchronous completion rather than a transient cue.
// No object-store put/delete/clear and no production origin permitted.
export async function settleSyntheticReads(page){
 assert.ok(['localhost','127.0.0.1','synthetic.invalid'].includes(new URL(page.url()).hostname));
 await page.evaluate(()=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('buncho-ureshi-garden-v1',1);req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{const db=req.result,tx=db.transaction('world','readwrite');tx.objectStore('world').get('current');
   tx.oncomplete=()=>{db.close();requestAnimationFrame(()=>requestAnimationFrame(resolve));};
   tx.onabort=tx.onerror=()=>{db.close();reject(tx.error);};};
 }));
}
