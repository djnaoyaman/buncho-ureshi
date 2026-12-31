import {test,expect} from '@playwright/test';
import {createWorld,bumpRevision,validateWorld} from '../../src/engine.js';
const NOW=Date.UTC(2026,11,18,0);
test.use({hasTouch:true,isMobile:true,deviceScaleFactor:1});
async function record(page,world){return page.evaluate(w=>new Promise((resolve,reject)=>{
 const open=indexedDB.open('buncho-ureshi-garden-v1',1);
 open.onupgradeneeded=()=>open.result.createObjectStore('world');open.onerror=()=>reject(open.error);
 open.onsuccess=()=>{const db=open.result,tx=db.transaction('world',w?'readwrite':'readonly'),q=w?tx.objectStore('world').put(w,'current'):tx.objectStore('world').get('current');tx.oncomplete=()=>{db.close();resolve(q.result);};tx.onerror=()=>reject(tx.error);};
}),world);}
async function openRoom(page,width,height,quiet=false,energy=80){
 await page.setViewportSize({width,height});
 await page.addInitScript(n=>{Date.now=()=>n;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},NOW);
 const w=createWorld(NOW);w.paused=true;w.settings.motion=false;
 const bird=w.birds[0];bird.needs.energy=energy;bird.preference='探検';
 bird.personality={curiosity:75,sociability:65,caution:quiet?91:20};
 validateWorld(w);
 await page.goto('');await record(page,w);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const toggle=page.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();
 await page.locator('.game-bottom-dock [data-game-panel=decorate]').tap();
 const before=await record(page);expect(before.economy.gold).toBe(0);
 return before;
}
function furnished(before,...ids){
 const w=structuredClone(before);
 for(const id of ids){
  const [slot,color,tier]=id.split('-');
  if(!w.decor.inventory.some(i=>i.id===id))w.decor.inventory.push({id,slot,color,tier});
  w.decor.equipped[slot]=id;
 }
 bumpRevision(w);validateWorld(w);return w;
}
for(const [width,height,quiet] of [[320,568,true],[390,844,false]])test('free room choices, personality and exact save at '+width,async({page},info)=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const before=await openRoom(page,width,height,quiet);
 const pick=k=>page.locator('[data-room-try='+k+']').tap(),place=page.locator('[data-room-place]');
 await pick('branch');
 await expect(page.locator('[data-room-pose]')).toHaveAttribute('data-room-pose',quiet?'preen':'right');
 await expect(place).toBeInViewport({ratio:.95});
 await pick('leaf');await pick('bell');await expect(place).toBeDisabled();
 await pick('shelf');await pick('dusk');
 await expect(page.locator('[data-room-scene] [data-room-print=dusk]')).toHaveCount(1);
 await page.locator('[data-room-undo]').tap();
 await expect(page.locator('[data-room-scene]')).toHaveCount(0);
 expect(await record(page)).toEqual(before);
 await pick('leaf');await pick('both');await pick('sun');
 await expect(page.locator('[data-room-play] [role=status]')).toHaveText(quiet?'ぺたん。ここで まんまる。':'木のはの そばへ ぴょん！');
 await expect(page.locator('[data-room-pose]')).toHaveAttribute('data-room-pose',quiet?'rest':'tilt');
 expect(await record(page)).toEqual(before);
 await info.attach('try-both',{body:await page.screenshot(),contentType:'image/png'});
 const expected=furnished(before,'perch-lavender-cozy','toy-peach-cozy','paper-peach-cozy');
 await place.evaluate(el=>{el.click();el.click();});
 await expect.poll(()=>record(page)).toEqual(expected);
 await expect(place).toHaveCount(0);
 await pick('branch');await page.locator('[data-game-close-panel]').tap();
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await expect(page.locator('.game-room [data-equipped-item="paper-peach-cozy"] [data-room-print=sun]')).toHaveCount(1);
 expect(await record(page)).toEqual(expected);expect(errors).toEqual([]);
});
test('a concurrent change to the perch cancels the whole set',async({page})=>{
 const before=await openRoom(page,390,844);
 await page.locator('[data-room-try=branch]').tap();await page.locator('[data-room-try=both]').tap();
 const other=furnished(before,'perch-rose-cozy');await record(page,other);
 await page.locator('[data-room-place]').tap();
 await expect(page.locator('.game-overlay-message')).toContainText('もう一度');
 expect(await record(page)).toEqual(other);
});
test('a sleepy bird rests and a free floor can be chosen on its own from the shop',async({page})=>{
 const before=await openRoom(page,390,844,false,45);
 await page.locator('[data-room-try=branch]').tap();
 await expect(page.locator('[data-room-play] [role=status]')).toHaveText('いまは ひとやすみ。');
 await page.locator('[data-decor-filter=all]').tap();
 await page.locator('[data-decor-slot=paper]').tap();
 await page.locator('[data-decor-preview=paper-lavender-cozy]').tap();
 await expect(page.locator('[data-gold-buy]')).toHaveCount(0);
 await page.locator('[data-room-try=dusk]').tap();
 await expect(page.locator('[data-room-scene=floor] [data-room-print=dusk]')).toHaveCount(1);
 expect(await record(page)).toEqual(before);
 await page.locator('[data-room-place]').tap();
 await expect.poll(()=>record(page)).toEqual(furnished(before,'paper-lavender-cozy'));
});

async function returnToDecor(page){
 const toggle=page.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();
 await page.locator('.game-bottom-dock [data-game-panel=decorate]').tap();
}
for(const [width,height,quiet] of [[320,568,true],[390,844,false]])test('leaf distance changes the real seat without rewriting the save at '+width,async({page},info)=>{
 const before=await openRoom(page,width,height,quiet);
 const key='buncho.leaf-gap.v1.'+before.worldId,readGap=()=>page.evaluate(k=>localStorage.getItem(k),key);
 const leaf=page.locator('[data-room-try=leaf]'),near=page.locator('[data-leaf-gap=near]'),far=page.locator('[data-leaf-gap=far]');
 const place=page.locator('[data-room-place]'),close=page.locator('[data-game-close-panel]');
 const toy=page.locator('.game-room .furnishing-toy'),bird=page.locator('.game-room-bird');
 await leaf.tap();await near.tap();
 await expect(place).toBeInViewport({ratio:.95});
 await expect(page.locator('[data-room-pose]')).toHaveAttribute('data-room-pose',quiet?'right':'tilt');
 expect(await readGap()).toBeNull();expect(await record(page)).toEqual(before);
 await place.tap();await expect(place).toHaveCount(0);
 const expected=furnished(before,'toy-peach-cozy');
 await close.tap();await expect(toy).toHaveAttribute('data-leaf-placement','near');
 await expect(bird).toHaveAttribute('data-home-toy-look','watch');
 const start=await toy.boundingBox(),seat=await bird.boundingBox();
 expect(quiet?seat.x+seat.width/2<start.x:start.x+start.width<seat.x+seat.width/2).toBe(true);
 await info.attach('near',{body:await page.screenshot(),contentType:'image/png'});
 await bird.tap();
 const offer=page.locator('[data-home-toy-invitation]');
 await expect(offer).toContainText(quiet?'ちらっ':'こてん');
 await offer.locator('[data-game-toy-invitation=watch]').tap();
 await expect(offer).toHaveCount(0);
 await page.locator('#game-sheet-close').tap();
 await returnToDecor(page);await leaf.tap();await expect(near).toHaveAttribute('aria-pressed','true');
 await expect(place).toBeDisabled();await far.tap();await expect(place).toBeEnabled();
 expect(await readGap()).toBe('near');expect(await record(page)).toEqual(expected);
 await place.tap();await expect(place).toHaveCount(0);expect(await readGap()).toBe('far');
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await expect(toy).toHaveAttribute('data-leaf-placement','far');
 await expect(bird).toHaveAttribute('data-home-toy-look','watch');
 expect((await toy.boundingBox()).x-start.x).toBeGreaterThan(width*.16);
 const change=(await bird.boundingBox()).x-seat.x;
 expect(quiet?change>5:change< -10).toBe(true);
 expect(await record(page)).toEqual(expected);
 await info.attach('far',{body:await page.screenshot(),contentType:'image/png'});
});
test('a competing layout cancels the leaf and swing together',async({page})=>{
 const before=await openRoom(page,390,844);
 await page.locator('[data-room-try=leaf]').tap();
 await page.locator('[data-leaf-gap=near]').tap();
 await page.locator('[data-room-try=berry]').tap();
 const key='buncho.leaf-gap.v1.'+before.worldId;
 await page.evaluate(k=>localStorage.setItem(k,'far'),key);
 await page.locator('[data-room-place]').tap();
 await expect(page.locator('.game-overlay-message')).toContainText('もう一度');
 expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe('far');
 expect(await record(page)).toEqual(before);
});
test('four hanging designs, feeding during a trial, cancel and keep one swing at large text',async({page})=>{
 const before=await openRoom(page,320,568,false,45);
 await page.addStyleTag({content:'html{font-size:200%!important}'});
 const pick=k=>page.locator('[data-room-try='+k+']').tap();
 await pick('leaf');await page.locator('[data-leaf-gap=far]').tap();
 await expect(page.locator('[data-room-pose]')).toHaveAttribute('data-room-pose','rest');
 for(const key of ['berry','lamp','weave','cloth']){
  await pick(key);
  await expect(page.locator('[data-room-scene] [data-room-motif='+key+']')).toHaveCount(1);
 }
 expect(await page.locator('[data-room-play]').evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
 await page.locator('[data-game-close-panel]').tap();
 await page.locator('.game-room-bird').tap();await page.locator('#game-care-feed').tap();
 await expect.poll(async()=>(await record(page)).birds[0].needs.food).toBeGreaterThan(before.birds[0].needs.food);
 await page.locator('#game-sheet-close').tap();await returnToDecor(page);
 const fed=await record(page);await page.locator('[data-room-undo]').tap();
 expect(await record(page)).toEqual(fed);
 await pick('berry');await expect(page.locator('[data-room-scene=swing]')).toHaveCount(1);await pick('branch');
 await page.locator('[data-room-place]').tap();
 await expect.poll(()=>record(page)).toEqual(furnished(fed,'perch-sky-cozy','swing-peach-cozy'));
 await page.reload();await expect(page.locator('.game-room .furnishing-swing [data-room-motif=berry]')).toHaveCount(1);
});

for(const [kind,id,count,quiet] of [['twig','toy-sky-cozy',2,false],['rings','toy-rose-cozy',3,true],['bell','toy-mint-cozy',2,false]]){
 test('a bird leads a silent turn with '+kind+' and only the previous answer leaves a trace',async({page},info)=>{
  const before=await openRoom(page,quiet?390:320,quiet?844:568,quiet);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const expected=kind==='bell'?before:furnished(before,id);
  if(kind!=='bell'){
   await page.locator('[data-room-try='+kind+']').tap();
   await expect(page.locator('[data-room-scene] [data-room-motif='+kind+']')).toHaveCount(1);
   await page.locator('[data-room-place]').tap();
   await expect(page.locator('[data-room-place]')).toHaveCount(0);
  }
  await page.locator('[data-game-close-panel]').tap();
  const bird=page.locator('.game-room-bird'),game=page.locator('[data-tap-toy]'),spot=n=>game.locator('[data-tap-spot="'+n+'"]');
  const key='buncho.toy-seat.v1.'+before.worldId+'.'+before.birds[0].id;
  const mark=()=>page.evaluate(k=>localStorage.getItem(k),key);
  const first=quiet?count-1:0,other=quiet?0:1,seat=quiet?first:other;
  await expect(bird).toHaveAttribute('data-home-toy-look',/watch|approach/);await bird.tap();
  await expect(game).toHaveAttribute('data-tap-toy',id);
  await expect(game.locator('button')).toHaveCount(count);
  await expect(spot(first)).toHaveAccessibleName(/コツン/);
  for(let i=0;i<count;i++){
   await expect(spot(i)).toBeInViewport({ratio:.95});
   const box=await spot(i).boundingBox();expect(Math.min(box.width,box.height)).toBeGreaterThanOrEqual(44);
  }
  await info.attach('call-'+kind,{body:await page.screenshot(),contentType:'image/png'});
  expect(await mark()).toBeNull();await spot(other).tap();
  await expect(game).toHaveAttribute('data-tap-seat',String(seat));
  await expect(game.locator('[data-tap-pose]')).toHaveAttribute('data-tap-pose',quiet?'tilt':'right');
  await expect(game).toContainText(quiet?'こてん':'ぴょん');
  expect(await mark()).toBe(id+'.'+seat);
  await spot('again').tap();await expect(spot(seat)).toHaveAccessibleName(/コツン/);
  await expect(game.locator('[data-last-seat]')).toHaveCount(0);
  await spot(seat).evaluate(el=>{el.click();el.click();});
  await expect(game).toContainText('もういちど');
  await expect(game.locator('[data-last-seat]')).toHaveCount(1);
  await info.attach('reply-'+kind,{body:await page.screenshot(),contentType:'image/png'});
  expect(await record(page)).toEqual(expected);
  await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
  await expect(bird).toHaveAttribute('data-home-toy-look',/watch|approach/);await bird.tap();
  await expect(game).toHaveAttribute('data-tap-phase','call');
  await expect(game.locator('[data-last-seat]')).toHaveCount(0);
  await spot(first).tap();await expect(game.locator('[data-last-seat]')).toHaveCount(1);
  await page.locator('[data-game-toy-invitation=watch]').tap();
  await expect(game).toHaveCount(0);
  await page.locator('#game-sheet-close').tap();
  const bounds=await bird.boundingBox(),width=page.viewportSize().width;
  const center=(bounds.x+bounds.width/2)/width;
  expect(quiet?center>.47:center<.4).toBe(true);
  expect(await record(page)).toEqual(expected);expect(errors).toEqual([]);
 });
}
test('a tired resident has no toy turn',async({page})=>{
 const before=await openRoom(page,320,568,false,45);
 await page.locator('[data-game-close-panel]').tap();await page.locator('.game-room-bird').tap();
 await expect(page.locator('.game-bird-sheet')).toBeVisible();
 await expect(page.locator('[data-tap-toy]')).toHaveCount(0);
 expect(await record(page)).toEqual(before);
});

test('branch album keeps the real juvenile room and brings its adult back without touching the world',async({page},info)=>{
 const {advanceTicks,growthDuration}=await import('../../src/engine.js');
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const seed=await openRoom(page,320,568);
 const young=furnished(seed,'paper-aqua-cozy','perch-sky-cozy','toy-peach-cozy');
 const bird=young.birds[0];bird.stage='juvenile';bird.growthPace='legacy';validateWorld(young);
 const reload=async w=>{
  await page.goto('');await record(page,w);await page.goto('game/');
  await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
  const toggle=page.locator('.game-scene-controls-toggle');
  if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();
 };
 const decor=()=>page.locator('.game-bottom-dock [data-game-panel=decorate]').tap();
 const action=k=>page.locator('[data-branch-photo='+k+']');
 const shot=page.locator('[data-photo-frame]'),view=page.locator('[data-photo-view]');
 await reload(young);await decor();
 const before=await record(page);
 await page.locator('[data-room-try=branch]').tap();
 await expect(action('open')).toHaveCount(0);
 await page.locator('[data-room-undo]').tap();
 await action('open').tap();
 await expect(shot).toHaveAttribute('data-photo-frame','juvenile');
 await action('call').tap();
 await expect(view).toContainText('くびを かしげる');
 await shot.locator("img").evaluate(img=>img.decode());
 const small=await shot.locator('.game-sprite').boundingBox();
 const photo=await shot.innerHTML();
 await action('keep').evaluate(el=>{el.click();el.click();});
 await expect(view).toContainText('写真を のこしたよ');
 await expect(action('keep')).toHaveCount(0);
 await page.screenshot({path:info.outputPath('branch-young.png')});
 expect(await record(page)).toEqual(before);
 const grown=furnished(before,'paper-sky-cozy','perch-lavender-cozy','toy-rose-cozy');
 grown.paused=false;advanceTicks(grown,growthDuration(grown.birds[0]));grown.paused=true;
 expect(grown.birds[0].stage).toBe('adult');validateWorld(grown);
 await reload(grown);
 const later=await record(page);
 await page.locator('[data-game-open-menu]').click();
 await page.locator('.game-secondary-menu [data-game-panel=roster]').click();
 await page.locator('.game-roster-card[data-game-select="'+bird.id+'"]').click();
 await page.locator('.game-profile-actions [data-diary-bird="'+bird.id+'"]').click();
 await action('open').tap();
 await expect(view).toHaveAttribute('data-photo-view','then');
 expect(await shot.innerHTML()).toBe(photo);
 await action('now').tap();
 await expect(shot.locator('[data-room-print=mirror]')).toHaveCount(1);
 await action('visit').tap();
  await expect(view).toContainText('くびを かしげる');
  await action('wait').tap();
 await expect(shot.locator('[data-room-print=ripple]')).toHaveCount(1);
 await expect(shot).toHaveAttribute('data-photo-frame','adult');
 await expect(view).toContainText('えだの さきを のぞく');
 await expect(action('keep')).toHaveCount(0);
 await shot.locator("img").evaluate(img=>img.decode());
 await page.screenshot({path:info.outputPath('branch-visit.png')});
 await action('juvenile').tap();
 expect(await shot.innerHTML()).toBe(photo);
 const previous=await shot.locator('.game-sprite').boundingBox();
 await action('visit').tap();
 const adult=await shot.locator('.game-sprite').boundingBox();
 expect(adult.width).toBeGreaterThan(previous.width);
 expect(small.width).toBeGreaterThan(40);
 await action('now').tap();await action('keep').tap();
 await expect(action('adult')).toBeVisible();
 await action('juvenile').tap();
 expect(await shot.innerHTML()).toBe(photo);
 expect(await record(page)).toEqual(later);
 expect(errors).toEqual([]);
});

test('branch album handles denied storage without reporting a saved picture',async({page})=>{
 const before=await openRoom(page,390,700);
 await page.evaluate(()=>{
  const open=IDBFactory.prototype.open;
  IDBFactory.prototype.open=function(name,...args){
   if(name==='buncho-room-photos-v1')throw new DOMException('Denied','SecurityError');
   return open.call(this,name,...args);
  };
 });
 await page.locator('[data-branch-photo=open]').tap();
 await expect(page.locator('[data-photo-owner]')).toContainText('ひらけなかった');
 await expect(page.locator('[data-branch-photo=keep]')).toHaveCount(0);
 await page.locator('[data-branch-photo=close]').tap();
 await page.locator('[data-room-try=leaf]').tap();
 await expect(page.locator('[data-room-scene=leaf]')).toBeVisible();
 expect(await record(page)).toEqual(before);
});

test('branch album is isolated by world and keeps only one portrait per stage even across tabs',async({page,context})=>{
 const before=await openRoom(page,390,700);
 const peer=await context.newPage();
 await peer.setViewportSize({width:320,height:568});
 await peer.addInitScript(n=>{Date.now=()=>n;},NOW);
 await peer.goto('game/');
 await expect(peer.locator('body')).toHaveAttribute('data-game-intro','done');
 const toggle=peer.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();
 await peer.locator('.game-bottom-dock [data-game-panel=decorate]').tap();
 const act=(tab,key)=>tab.locator('[data-branch-photo='+key+']').tap();
 await act(peer,'open');await act(peer,'wait');
 await page.bringToFront();
 await act(page,'open');await act(page,'call');await act(page,'keep');
 await expect(page.locator('[data-photo-view]')).toContainText('写真を のこしたよ');
 await peer.bringToFront();
 await act(peer,'keep');
 await expect(peer.locator('[data-photo-owner]')).toContainText('のこせなかった');
 await act(peer,'close');await act(peer,'open');
 await expect(peer.locator('[data-photo-view]')).toContainText('こえを かけた とき');
 await peer.close();
 await page.bringToFront();
 expect(await record(page)).toEqual(before);
 const other=createWorld(NOW-1000);other.paused=true;other.settings.motion=false;
 expect(other.worldId).not.toBe(before.worldId);
 expect(other.birds[0].id).toBe(before.birds[0].id);
 await page.goto('');await record(page,other);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const controls=page.locator('.game-scene-controls-toggle');
 if(await controls.getAttribute('aria-expanded')==='false')await controls.tap();
 await page.locator('.game-bottom-dock [data-game-panel=decorate]').tap();
 await page.bringToFront();
 await act(page,'open');
 await expect(page.locator('[data-photo-view]')).toHaveAttribute('data-photo-view','now');
 await expect(page.locator('[data-branch-photo=adult]')).toHaveCount(0);
});

test('boat bath lets a bird return the same boat in the trial and at home, equipping only the bath',async({page},info)=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const before=await openRoom(page,320,568);
 const pick=k=>page.locator('[data-room-try='+k+']').tap();
 const play=page.locator('[data-boat-play]'),button=k=>page.locator('[data-boat-action='+k+']');
 const act=k=>button(k).tap(),shore=play.locator('[data-boat-shore]');
 await pick('berry');await pick('sun');await pick('boat');
 await expect(play.locator('[data-room-scene=boat]')).toHaveAttribute('data-boat-surface','plain');
 for(const k of ['wait','push']){
  await expect(button(k)).toBeInViewport({ratio:1});
  expect((await button(k).boundingBox()).height).toBeGreaterThanOrEqual(44);
 }
 await act('wait');await expect(play.locator('[data-room-pose=tilt]')).toHaveCount(1);
 await act('push');await act('push');await expect(shore).toHaveAttribute('data-boat-shore','bird');
 await page.screenshot({path:info.outputPath('boat-send.png')});
 await act('wait');await expect(shore).toHaveAttribute('data-boat-shore','child');
 await expect(play.locator('[data-boat-reply=tap]')).toHaveCount(1);
 await page.screenshot({path:info.outputPath('boat-return.png')});
 await pick('dusk');await expect(play).toHaveCount(0);
 await page.locator('[data-room-undo]').tap();
 expect(await record(page)).toEqual(before);
 await pick('berry');await pick('ripple');await pick('boat');
 const expected=furnished(before,'bath-cream-cozy');
 await page.locator('[data-room-place]').evaluate(el=>{el.click();el.click();});
 await expect(page.locator('[data-room-place]')).toHaveCount(0);
 expect(await record(page)).toEqual(expected);
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await expect(page.locator('.game-room .furnishing-bath [data-room-motif=boat]')).toHaveCount(1);
 await page.locator('.game-room-bird').tap();
 await page.locator('.game-sheet-talk>summary').tap();
 await act('open');await expect(play).toHaveAttribute('data-boat-turn','start');
 await act('push');await act('wait');
 await expect(play.locator('[data-boat-reply=tap]')).toHaveCount(1);
 await page.screenshot({path:info.outputPath('boat-home.png')});
 await act('close');await expect(play).toHaveCount(0);
 await expect(page.locator('[data-home-play=bath]')).toBeVisible();
 expect(await record(page)).toEqual(expected);expect(errors).toEqual([]);
});

test('boat bath respects a tired bird and a concurrent choice of a different bath',async({page})=>{
 const before=await openRoom(page,390,700,false,45);
 await page.locator('[data-room-try=boat]').tap();
 await page.locator('[data-boat-action=push]').tap();
 await expect(page.locator('[data-boat-shore=bird]')).toHaveCount(1);
 await page.locator('[data-boat-action=wait]').tap();
 await expect(page.locator('[data-boat-shore=child]')).toHaveCount(1);
 await expect(page.locator('[data-boat-play] [data-room-pose=rest]')).toHaveCount(1);
 await expect(page.locator('[data-boat-reply]')).toHaveCount(0);
 expect(await record(page)).toEqual(before);
 const other=furnished(before,'bath-rose-cozy');await record(page,other);
 await page.locator('[data-room-place]').tap();
 await expect(page.locator('.game-overlay-message')).toContainText('もう一度');
 expect(await record(page)).toEqual(other);
});

for(const [preference,mark,floor] of [['水浴び','splash','ripple'],['静かな枝','soft','mirror'],['おしゃべり','song','ripple']])test('boat bath returns with '+mark+' on '+floor+' without altering the save',async({page},info)=>{
  const seed=await openRoom(page,320,568);
  const w=furnished(seed,floor==='mirror'?'paper-sky-cozy':'paper-aqua-cozy');
  w.birds[0].preference=preference;w.birds[0].stage='juvenile';w.decor.points=0;validateWorld(w);
  await page.goto('');await record(page,w);await page.goto('game/');
  await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
  const toggle=page.locator('.game-scene-controls-toggle');
  if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();
  await page.locator('.game-bottom-dock [data-game-panel=decorate]').tap();
  const before=await record(page);
  await page.locator('[data-room-try=boat]').tap();
  const play=page.locator('[data-boat-play]');
  await expect(play.locator('[data-room-scene=boat]')).toHaveAttribute('data-boat-surface',floor);
  await expect(play.locator('[data-boat-reflection]')).toHaveCount(floor==='mirror'?1:0);
  await page.locator('[data-boat-action=push]').tap();
  await page.locator('[data-boat-action=wait]').tap();
  await expect(play.locator('[data-boat-reply='+mark+']')).toHaveCount(1);
  await play.locator('img').evaluate(img=>img.decode());
  await page.screenshot({path:info.outputPath('boat-'+mark+'.png')});
  await page.locator('[data-room-undo]').tap();
  expect(await record(page)).toEqual(before);
});

for(const first of ['leaf','water'])test('dew window compares both garden lenses starting with '+first,async({page},info)=>{
 const before=await openRoom(page,320,568,first==='leaf');
 const pick=k=>page.locator('[data-room-try='+k+']').tap();
 await pick('leaf');await pick('berry');await pick('dew');
 await expect(page.locator('[data-dew-play=trial]')).toHaveCount(1);
 await expect(page.locator('[data-dew-action=watch],[data-dew-action=ask-bird]')).toHaveCount(0);
 const play=page.locator('[data-dew-play]'),lens=k=>play.locator('[data-dew-action='+k+']');
 const other=first==='leaf'?'water':'leaf';
 await expect(play.locator('[data-room-pose]')).toHaveAttribute('data-room-pose',first==='leaf'?'left':'right');
 for(const k of [first,other]){
  await expect(lens(k)).toBeInViewport({ratio:1});
  expect((await lens(k).boundingBox()).width).toBeGreaterThanOrEqual(44);
  await lens(k).tap();
  await expect(lens(k)).toHaveAttribute('data-dew-stage','1');
  await expect(play.locator('[data-room-pose]')).toHaveAttribute('data-room-pose',k==='leaf'?'left':'right');
 }
 await expect(play.locator('[data-dew-stage="1"]')).toHaveCount(2);
 await page.screenshot({path:info.outputPath('pair.png')});
 await lens(first).tap();
 await expect(lens(first)).toHaveAttribute('data-dew-stage','2');
 await expect(lens(other)).toHaveAttribute('data-dew-stage','1');
 await page.screenshot({path:info.outputPath('repeat.png')});
 await pick('sun');await expect(play).toHaveCount(0);
 await page.locator('[data-room-undo]').tap();
 expect(await record(page)).toEqual(before);
});
test('dew window equips just the round swing, and shares the home with the boat',async({page})=>{
 await page.setViewportSize({width:320,height:568});
 await page.addInitScript(n=>{Date.now=()=>n;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));},NOW);
 const seed=createWorld(NOW);seed.paused=true;seed.settings.motion=false;
 Object.assign(seed.birds[0],{preference:'探検',personality:{curiosity:75,sociability:65,caution:20}});
 seed.birds[0].needs.energy=80;seed.birds[0].needs.food=80;
 const withBoat=furnished(seed,'bath-cream-cozy');
 await page.goto('');await record(page,withBoat);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const toggle=page.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();
 await page.locator('.game-bottom-dock [data-game-panel=decorate]').tap();
 const before=await record(page),expected=furnished(before,'swing-sky-cozy');
 expect(before.economy.gold).toBe(0);
 for(const key of ['branch','shelf','dusk','dew'])await page.locator('[data-room-try='+key+']').tap();
 const look=k=>page.locator('[data-dew-action='+k+']').tap();
 const boat=k=>page.locator('[data-boat-action='+k+']').tap();
 await look('water');await look('leaf');
 await page.locator('[data-room-place]').evaluate(el=>{el.click();el.click();});
 await expect.poll(()=>record(page)).toEqual(expected);
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await expect(page.locator('.game-room .furnishing-swing [data-room-motif=dew]')).toHaveCount(1);
 await page.locator('.game-room-bird').tap();await page.locator('.game-sheet-talk>summary').tap();
 await look('open');await expect(page.locator('[data-dew-stage="0"]')).toHaveCount(2);
 await look('leaf');await boat('open');await expect(page.locator('[data-dew-play]')).toHaveCount(0);
 await boat('push');await boat('wait');await boat('wait');
 await expect(page.locator('[data-boat-reply=tap]')).toHaveCount(1);
 await look('open');await expect(page.locator('[data-boat-play]')).toHaveCount(0);
 await look('water');await expect(page.locator('[data-dew-action=water]')).toHaveAttribute('data-dew-stage','1');
 await look('close');expect(await record(page)).toEqual(expected);
});
test('dew window leaves resting bird and concurrent swing choice alone',async({page})=>{
 const before=await openRoom(page,320,568,false,44);
 await page.locator('[data-room-try=dew]').tap();
 await page.locator('[data-dew-action=water]').tap();
 await expect(page.locator('[data-dew-play] [data-room-pose=rest]')).toHaveCount(1);
 expect(await record(page)).toEqual(before);
 const other=furnished(before,'swing-peach-cozy');await record(page,other);
 await page.locator('[data-room-place]').tap();
 await expect(page.locator('.game-overlay-message')).toContainText('もう一度');
 expect(await record(page)).toEqual(other);
});

const rainIds={pitcher:'water-aqua-cozy',lily:'bath-lemon-cozy',shell:'greens-cream-cozy'};
const rainPick=(page,k)=>page.locator('[data-room-try='+k+']').tap();
const rainTap=(page,k)=>page.locator('[data-rain-action='+k+']').tap();
for(const combo of [['lily'],['pitcher'],['shell'],['lily','pitcher'],['shell','pitcher'],['shell','lily'],['pitcher','lily','shell']]){
 test('rain play with '+combo.join('+'),async({page},info)=>{
  const before=await openRoom(page,320,568);
  const play=page.locator('[data-rain-play]'),act=k=>rainTap(page,k);
  for(const k of combo)await rainPick(page,k);
  await expect(play).toHaveAttribute('data-rain-result','start');
  for(const k of combo){
   const target=play.locator('[data-rain-action='+k+']');
   await expect(target).toBeInViewport({ratio:1});
   const box=await target.boundingBox();expect(Math.min(box.width,box.height)).toBeGreaterThanOrEqual(44);
  }
  if(combo.includes('shell')){
   await act('shell');await expect(play).toHaveAttribute('data-rain-leaf','up');
  }
  if(combo.includes('pitcher')){
   await act('pitcher');await expect(play).toHaveAttribute('data-rain-size','big');
  }
  const launch=combo.includes('lily')?'lily':combo.includes('pitcher')?'pitcher':'shell';
  await act(launch);
  const result=launch==='shell'?'lower':combo.includes('shell')?'catch':'splash';
  await expect(play).toHaveAttribute('data-rain-result',result);
  await page.screenshot({path:info.outputPath('result.png')});
  await act(launch);
  await expect(play).not.toHaveAttribute('data-rain-result',result);
  await page.locator('[data-room-undo]').tap();
  expect(await record(page)).toEqual(before);
 });
}
test('rain choices keep the drop, change its destination and reopen at home',async({page})=>{
 const before=await openRoom(page,320,568);
 const play=page.locator('[data-rain-play]'),act=k=>rainTap(page,k);
 for(const key of ['leaf','sun','pitcher'])await rainPick(page,key);
 await act('pitcher');
 for(const key of ['lily','shell'])await rainPick(page,key);
 await expect(play).toHaveAttribute('data-rain-size','big');
 await act('lily');await expect(play).toHaveAttribute('data-rain-result','splash');
 await expect(play).toContainText('ざぶん');
 await act('lily');await act('shell');await act('pitcher');await act('lily');
 await expect(play).toHaveAttribute('data-rain-result','catch');
 await expect(play).toContainText('大つぶを キャッチ');
 expect(await record(page)).toEqual(before);
 const expected=furnished(before,...Object.values(rainIds));
 await page.locator('[data-room-place]').evaluate(el=>{el.click();el.click();});
 await expect.poll(()=>record(page)).toEqual(expected);
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await page.locator('.game-room-bird').tap();await page.locator('.game-sheet-talk>summary').tap();
 await act('open');await expect(play).toHaveAttribute('data-rain-play','home');
 await act('shell');await act('lily');await expect(play).toHaveAttribute('data-rain-result','catch');
 await expect(play).toHaveAttribute('data-rain-size','small');
 await act('close');await expect(play).toHaveCount(0);
 expect(await record(page)).toEqual(expected);
});
test('rain choices respect rest and a concurrent bath change',async({page})=>{
 const before=await openRoom(page,320,568,false,44);
 for(const key of ['lily','pitcher','shell','pitcher'])await rainPick(page,key);
 await expect(page.locator('[data-rain-action=pitcher]')).toHaveCount(0);
 await rainTap(page,'lily');
 await expect(page.locator('[data-rain-play] [data-room-pose=rest]')).toHaveCount(1);
 expect(await record(page)).toEqual(before);
 const other=furnished(before,'bath-cream-cozy');await record(page,other);
 await page.locator('[data-room-place]').tap();
 await expect(page.locator('.game-overlay-message')).toContainText('もう一度');
 expect(await record(page)).toEqual(other);
});
test('rain choices return the boat to inventory and keep equipped pieces',async({page})=>{
 const before=await openRoom(page,390,844,true);
 const start=furnished(before,'bath-cream-cozy',rainIds.shell,rainIds.pitcher);
 await record(page,start);await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const toggle=page.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();
 await page.locator('.game-bottom-dock [data-game-panel=decorate]').tap();
 await rainPick(page,'lily');
 await expect(page.locator('[data-room-play]')).toContainText('こぶねは 手もちに もどるよ');
 await expect(page.locator('[data-room-place]')).toHaveText('1つ かざる');
 await rainTap(page,'shell');await rainTap(page,'lily');
 await expect(page.locator('[data-rain-play] [data-room-pose=tilt]')).toHaveCount(1);
 await page.locator('[data-room-place]').tap();
 await expect.poll(()=>record(page)).toEqual(furnished(start,rainIds.lily));
});

const bookButton=(page,id)=>page.locator('[data-book="'+id+'"]');
const bookTap=(page,id)=>bookButton(page,id).tap();
const pocketKey=(w,n)=>'buncho.room-set.v1.'+w.worldId+'.'+n;
const readPocket=(page,w,n)=>page.evaluate(key=>localStorage.getItem(key),pocketKey(w,n));
async function bookReload(page){
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const toggle=page.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();
 await page.locator('.game-bottom-dock [data-game-panel=decorate]').tap();
 await bookTap(page,'open');
}
test('two room pockets let one bird try a reflected boat and a lily before choosing',async({page},info)=>{
 const before=await openRoom(page,320,568),tap=id=>bookTap(page,id);
 const boat=furnished(before,'bath-cream-cozy','paper-sky-cozy','toy-peach-cozy');
 const gap='buncho.leaf-gap.v1.'+boat.worldId;
 await page.evaluate(key=>localStorage.setItem(key,'far'),gap);
 await record(page,boat);await bookReload(page);
 await tap('1');await tap('save');
 const saved=await readPocket(page,boat,1);
 expect(JSON.parse(saved).items).toHaveLength(9);expect(JSON.parse(saved).gap).toBe('far');
 expect(await record(page)).toEqual(boat);
 const pond=furnished(boat,...Object.values(rainIds),'paper-peach-cozy');
 await page.evaluate(key=>localStorage.setItem(key,'near'),gap);
 await record(page,pond);await bookReload(page);
 await tap('2');await tap('save');await tap('1');
 const book=page.locator('[data-room-book]');
 await expect(book.locator('[data-equipped-item="bath-cream-cozy"]')).toHaveCount(1);
 await expect(book.locator('[data-leaf-placement=far]')).toHaveCount(1);
 await expect(book.locator('[data-equipped-slot]')).toHaveCount(9);
 await info.attach('before-choosing',{body:await page.screenshot(),contentType:'image/png'});
 await tap('boat');await page.locator('[data-boat-action=push]').tap();
 await page.locator('[data-boat-action=wait]').tap();
 await expect(book.locator('[data-boat-reflection]')).toHaveCount(1);
 await expect(book.locator('[data-boat-reply=tap]')).toHaveCount(1);
 await tap('2');await expect(book.locator('[data-boat-play]')).toHaveCount(0);
 await tap('rain');await rainTap(page,'shell');await rainTap(page,'lily');
 await expect(book.locator('[data-rain-play]')).toHaveAttribute('data-rain-result','catch');
 await expect(book.locator('[data-room-try]')).toHaveCount(0);
 await tap('stop');await tap('1');await tap('replace');await tap('cancel');await tap('exit');
 expect(await readPocket(page,boat,1)).toBe(saved);expect(await record(page)).toEqual(pond);
 await tap('open');await tap('1');
 await bookButton(page,'apply').evaluate(el=>{el.click();el.click();});
 const expected=structuredClone(pond);expected.decor.equipped=boat.decor.equipped;bumpRevision(expected);validateWorld(expected);
 await expect.poll(()=>record(page)).toEqual(expected);
 await expect(book).toHaveCount(0);
 expect(await page.evaluate(key=>localStorage.getItem(key),gap)).toBe('far');
 await bookReload(page);await tap('2');await tap('apply');
 const again=structuredClone(pond);bumpRevision(again);bumpRevision(again);
 await expect.poll(()=>record(page)).toEqual(again);
 expect(await page.evaluate(key=>localStorage.getItem(key),gap)).toBe('near');
});
test('room pockets reject missing items, stale tabs and an unavailable device store',async({page})=>{
 const before=await openRoom(page,320,568),tap=id=>bookTap(page,id),key=pocketKey(before,1);
 await tap('open');await tap('1');await tap('save');await tap('exit');
 const raw=await readPocket(page,before,1),bad=JSON.parse(raw);
 bad.items[0]='perch-lavender-cozy';
 await page.evaluate(([k,v])=>localStorage.setItem(k,v),[key,JSON.stringify(bad)]);
 await tap('open');await tap('1');await expect(bookButton(page,'apply')).toHaveCount(0);
 await tap('replace');await page.evaluate(([k,v])=>localStorage.setItem(k,v),[key,raw]);await tap('save');
 await expect(page.locator('.game-overlay-message')).toContainText('もう一度');
 expect(await readPocket(page,before,1)).toBe(raw);
 await tap('open');await tap('2');
 await page.evaluate(()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){
  if(k.startsWith('buncho.room-set.'))throw new DOMException('full','QuotaExceededError');
  return set.call(this,k,v);
 };});
 await tap('save');await expect(page.locator('.game-overlay-message')).toContainText('のこせなかった');
 expect(await readPocket(page,before,2)).toBeNull();expect(await record(page)).toEqual(before);
});
test('room pockets never mix a stale arrangement with a newer save',async({page})=>{
 const before=await openRoom(page,390,844),tap=id=>bookTap(page,id);
 await tap('open');await tap('1');await tap('save');await tap('exit');
 const next=furnished(before,'bath-cream-cozy','paper-sky-cozy');
 await record(page,next);await bookReload(page);await tap('1');
 const newer=furnished(next,rainIds.pitcher);await record(page,newer);await tap('apply');
 await expect(page.locator('.game-overlay-message')).toContainText('もう一度');
 expect(await record(page)).toEqual(newer);
});
test('room pockets restore only the leaf distance without ticking the world',async({page})=>{
 const start=furnished(await openRoom(page,320,568),'toy-peach-cozy');
 const key='buncho.leaf-gap.v1.'+start.worldId,tap=id=>bookTap(page,id);
 await record(page,start);await bookReload(page);await tap('1');await tap('save');await tap('exit');
 await page.evaluate(k=>localStorage.setItem(k,'near'),key);
 await tap('open');await tap('1');await tap('apply');
 await expect(page.locator('[data-room-book]')).toHaveCount(0);
 expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBeNull();expect(await record(page)).toEqual(start);
});

import {buyOrdinaryFurniture} from '../../src/engine.js';
const wishTap=(page,key,id)=>page.locator('[data-wish="'+key+'"]'+(id?'[data-item="'+id+'"]':'')).tap();
async function wishReload(page){
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 const toggle=page.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();
 await page.locator('.game-bottom-dock [data-game-panel=decorate]').tap();
 await wishTap(page,'open');
}
test('wish list compares two pieces for free and returns from allowance',async({page},info)=>{
 const before=await openRoom(page,320,568),tap=(k,id)=>wishTap(page,k,id);
 const key='buncho.wishes.v1.'+before.worldId;
 await tap('open');
 const scene=page.locator('[data-wish-scene]'),box=page.locator('[data-wish-list]');
 await expect(box).toContainText('あと 16 Gold');
 await expect(box.locator('[data-gold-buy],[data-wish=review],[data-item=perch-sky-cozy],[data-item=perch-lavender-cozy]')).toHaveCount(0);
 await tap('slot','toy');
 await tap('pick','toy-lemon-cozy');await tap('watch');
 await expect(scene).toHaveAttribute('data-pose','peck');await tap('pin');
 await tap('pick','toy-lavender-cozy');await expect(scene).toHaveAttribute('data-pose','tilt');
 await tap('pin');await tap('call');await expect(scene).toHaveAttribute('data-pose','right');
 await tap('watch');await page.locator('[data-wish-pins] [data-item=toy-lemon-cozy]').tap();
 await expect(scene).toHaveAttribute('data-pose','peck');
 await expect.poll(()=>box.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 await page.screenshot({path:info.outputPath('wishlist.png')});
 await tap('slot','perch');await expect(box.locator('[data-wish=pin]')).toHaveCount(0);
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)).toEqual(['toy-lemon-cozy','toy-lavender-cozy']);
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 if(!await page.locator('[data-game-open-menu]').isVisible())await page.locator('.game-scene-controls-toggle').tap();
 await page.locator('[data-game-open-menu]').tap();
 const receipt=page.locator('.game-secondary-menu [data-game-details=household-rewards]');
 if(!await receipt.evaluate(el=>el.open))await receipt.locator(':scope > summary').tap();
 await tap('recall','toy-lavender-cozy');await expect(scene).toHaveAttribute('data-wish-scene','toy-lavender-cozy');
 await tap('remove');await tap('exit');
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)).toEqual(['toy-lemon-cozy']);
 expect(await record(page)).toEqual(before);
});
test('wish purchase is explicit, one transaction and separate from placement',async({page})=>{
 const start=await openRoom(page,390,844,true),tap=(k,id)=>wishTap(page,k,id);
 start.economy.gold=start.economy.lifetimeGold=30;bumpRevision(start);validateWorld(start);
 await record(page,start);await wishReload(page);
 const id='perch-rose-cozy',box=page.locator('[data-wish-list]');
 await tap('pick',id);await tap('call');
 await expect(page.locator('[data-wish-scene]')).toHaveAttribute('data-pose','tilt');
 await tap('pin');await tap('review');await expect(box).toContainText('30 Gold → 14 Gold');
 await tap('cancel');expect(await record(page)).toEqual(start);
 await tap('review');
 await box.locator('[data-gold-buy]').evaluate(el=>{el.click();el.click();});
 await expect(box.locator('[data-wish=owned]')).toBeVisible();
 const expected=structuredClone(start);
 expect(buyOrdinaryFurniture(expected,id,{worldId:start.worldId,revision:start.revision},NOW).changed).toBe(true);
 expect(await record(page)).toEqual(expected);
 await expect(box.locator('[data-wish-pins]')).toHaveCount(0);
 await tap('owned');await expect(page.locator('[data-decor-equip="'+id+'"]')).toBeVisible();
 expect(await record(page)).toEqual(expected);
});
test('wish ignores forged free pieces, respects rest and rejects stale purchases',async({page})=>{
 const start=await openRoom(page,320,568,false,42);
 start.economy.gold=start.economy.lifetimeGold=30;bumpRevision(start);validateWorld(start);
 await page.evaluate(k=>localStorage.setItem(k,'["toy-peach-cozy","invalid"]'),'buncho.wishes.v1.'+start.worldId);
 await record(page,start);await wishReload(page);
 const box=page.locator('[data-wish-list]');
 await expect(box.locator('[data-wish-pins],[data-wish=call],[data-wish=watch]')).toHaveCount(0);
 await expect(box.locator('[data-wish-scene]')).toHaveAttribute('data-pose','rest');
 await wishTap(page,'review');const fresh=structuredClone(start);bumpRevision(fresh);await record(page,fresh);
 await box.locator('[data-gold-buy]').tap();
 await expect(box.locator('[data-gold-buy]')).toHaveCount(0);
 expect(await record(page)).toEqual(fresh);
});
test('wish review stays open across the local clock tick without spending',async({page})=>{
 const start=await openRoom(page,390,844);
 start.economy.gold=start.economy.lifetimeGold=16;bumpRevision(start);validateWorld(start);
 await record(page,start);await wishReload(page);
 const box=page.locator('[data-wish-list]'),buy=box.locator('[data-gold-buy]');
 const offered=await box.evaluate(el=>{
   const choices=[];
   for(const slot of [...el.querySelectorAll('[data-wish=slot]')].map(b=>b.dataset.item)){
     document.querySelector('[data-wish=slot][data-item="'+slot+'"]').click();
     choices.push(...[...document.querySelectorAll('[data-wish-options] [data-item]')].map(b=>b.dataset.item));
   }
   return choices;
 });
 const free=['perch-sky','perch-lavender','toy-peach','toy-mint','toy-sky','toy-rose','swing-peach','swing-rose','swing-lavender','swing-lemon','swing-sky','bath-lemon','water-aqua','greens-cream','bath-cream','paper-aqua','paper-sky','paper-peach','paper-lavender'];
 expect(new Set(offered).size).toBe(53);
 expect(offered).toContain('perch-mint-cozy');
 expect(offered.filter(id=>free.includes(id.replace(/-cozy$/,'')))).toEqual([]);
 await wishTap(page,'review');
 const token=await buy.getAttribute('data-economy-revision');
 await page.evaluate(n=>{Date.now=()=>n;},NOW+1000);
 await expect.poll(async()=>(await record(page)).revision,{timeout:15000}).toBeGreaterThan(Number(token));
 const current=await record(page);
 await expect(buy).toHaveAttribute('data-economy-revision',String(current.revision));
 await expect(box).toContainText('16 Gold → 0 Gold');
 await wishTap(page,'cancel');expect(await record(page)).toEqual(current);
});

import {createBird} from '../../src/engine.js';
const swingAction=(page,key)=>page.locator('[data-swing-act='+key+']');
test('swing turns start with the initial single bird, stop and repeat without changing furniture',async({page},info)=>{
 const before=await openRoom(page,320,568);
 await page.locator('[data-room-try=currentSwing]').tap();
 await expect(page.locator('[data-room-place]')).toBeDisabled();
 await expect(swingAction(page,'swap')).toHaveCount(0);
 await swingAction(page,'start').tap();
 const pivot=page.locator('[data-swing-pivot]');
 await expect(pivot).toHaveAttribute('data-swing-pivot','16');
 expect(await pivot.evaluate(el=>el.getAnimations().length)).toBe(0);
 await page.screenshot({path:info.outputPath('solo15.png')});
 await swingAction(page,'stop').tap();
 // The swing scene includes a hidden name badge which is revealed if the
 // sprite fails. Assert the existing visible command and exact accessible
 // name separately; neither the fallback name nor the command is optional.
 const repeat=swingAction(page,'start');
 const command=repeat.locator(':scope > span:last-child');
 await expect(command).toBeVisible();
 await expect(command).toHaveText('もういちど');
 await expect(repeat).toHaveAccessibleName(before.birds[0].name+'の ブランコ、もういちど');
 await expect(pivot).toHaveAttribute('data-swing-pivot','0');
 await expect(pivot.locator('[data-swing-bird]')).toHaveAttribute('data-room-pose','preen');
 await repeat.tap();
 await expect(pivot).toHaveAttribute('data-swing-pivot','16');
 await swingAction(page,'stop').tap();
 await expect(pivot).toHaveAttribute('data-swing-pivot','0');
 await page.locator('[data-room-undo]').tap();
 expect(await record(page)).toEqual(before);
});
test('swing turns let same-name family choose who goes next and how far they swing',async({page},info)=>{
 const w=await openRoom(page,320,568);
 const other=createBird(w,{home:'resident',color:'sakura',name:w.birds[0].name});
 other.personality={caution:90,curiosity:30,sociability:55};
 bumpRevision(w);validateWorld(w);await record(page,w);await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');await returnToDecor(page);
 await page.locator('[data-room-try=berry]').tap();
 const pivot=page.locator('[data-swing-pivot]');
 await swingAction(page,'start').tap();
 await expect(swingAction(page,'swap')).toHaveCount(0);
 await expect(pivot).toHaveAttribute('data-swing-pivot','16');
 await expect(page.locator('[data-swing-wait] [data-swing-bird=b2]')).toHaveAttribute('data-room-pose','tilt');
 await page.screenshot({path:info.outputPath('pair15.png')});
 await swingAction(page,'stop').tap();
 await expect(pivot.locator('[data-swing-bird=b1]')).toHaveAttribute('data-room-pose','preen');
 await swingAction(page,'swap').evaluate(el=>{el.click();el.click();});
 await expect(pivot.locator('[data-swing-bird=b2]')).toBeVisible();
 await swingAction(page,'start').tap();await expect(pivot).toHaveAttribute('data-swing-pivot','7');
 await page.screenshot({path:info.outputPath('other15.png')});
 await swingAction(page,'stop').tap();
 await page.addStyleTag({content:'html{font-size:200%!important}'});
 expect(await page.locator('[data-room-play]').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toEqual(true);
 await swingAction(page,'swap').tap();
 await expect(pivot.locator('[data-swing-bird=b1]')).toBeVisible();
 expect(await record(page)).toEqual(w);
 await page.locator('[data-room-place]').tap();
 await expect.poll(()=>record(page)).toEqual(furnished(w,'swing-peach-cozy'));
});
test('swing turns leave tired birds resting and release a turn on a competing decoration change',async({page})=>{
 const w=await openRoom(page,390,844,true,45);
 await expect(page.locator('[data-room-try=currentSwing]')).toHaveCount(0);
 await page.locator('[data-room-try=lamp]').tap();
 await expect(page.locator('[data-swing-play]')).toHaveCount(0);
 await expect(page.locator('[data-room-pose]')).toHaveAttribute('data-room-pose','rest');
 expect(await record(page)).toEqual(w);
 w.birds[0].needs.energy=88;bumpRevision(w);validateWorld(w);await record(page,w);
 await expect(swingAction(page,'start')).toBeVisible();
 await swingAction(page,'start').tap();
 const updated=furnished(w,'swing-peach-cozy');await record(page,updated);
 await expect(page.locator('[data-swing-play]')).toHaveCount(0);
 await page.locator('[data-room-undo]').tap();expect(await record(page)).toEqual(updated);
});
test('swing turns respect reduced motion with the same tap controls and no automatic swap',async({page})=>{
 const w=await openRoom(page,390,844);
 w.paused=false;w.settings.motion=true;bumpRevision(w);validateWorld(w);
 await record(page,w);await page.emulateMedia({reducedMotion:'reduce'});
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');await returnToDecor(page);
 const before=await record(page);
 await page.locator('[data-room-try=currentSwing]').tap();
 await swingAction(page,'start').tap();
 const pivot=page.locator('[data-swing-pivot]');
 await expect(pivot).toHaveAttribute('data-swing-pivot','16');
 expect(await pivot.evaluate(el=>el.getAnimations().length)).toBe(0);
 await swingAction(page,'stop').tap();
 await page.emulateMedia({reducedMotion:'no-preference'});
 await swingAction(page,'start').tap();
 await expect(swingAction(page,'stop')).toBeEnabled();
 await swingAction(page,'stop').tap();
 await expect(pivot).toHaveAttribute('data-swing-pivot','0');
 expect(await record(page)).toEqual(before);
});

for(const [width,height,quiet] of [[320,568,true],[390,844,false]])test('natural wood is shared with the home and branch positions respect individuality at '+width,async({page},info)=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const before=await openRoom(page,width,height,quiet);
 const item=page.locator('.game-room [data-equipped-item="perch-mint-cozy"] [data-natural-wood]');
 await expect(item).toHaveCount(1);
 const url=await item.locator('image').getAttribute('href');
 expect(url).toContain('furniture/natural-wood-v1.webp');
 const response=await page.request.get(url);
 expect(response.ok()).toBe(true);expect(response.headers()['content-type']).toContain('image/webp');
 await page.locator('[data-room-try=natural]').tap();
 const frame=page.locator('[data-natural-frame]'),bird=frame.locator('[data-natural-bird]');
 const root=page.locator('[data-natural-spot=root]'),tip=page.locator('[data-natural-spot=tip]');
 await expect(frame).toHaveAttribute('data-natural-frame','root');
 await expect(frame.locator('image')).toHaveAttribute('href',url);
 const a=await bird.boundingBox();
 await tip.tap();
 await expect(frame).toHaveAttribute('data-natural-frame','tip');
 await expect(bird).toHaveAttribute('data-natural-pose',quiet?'tilt':before.birds[0].stage==='juvenile'?'tilt':'right');
 const b=await bird.boundingBox();
 expect(b.x).toBeLessThan(a.x-20);expect(b.y).toBeLessThan(a.y-10);
 await expect(tip).toHaveAttribute('aria-pressed','true');
 await frame.locator('img').evaluate(img=>img.decode());
 await frame.screenshot({path:info.outputPath('natural-perch-tip.png')});
 await root.tap();
 await expect(frame).toHaveAttribute('data-natural-frame','root');
 await root.tap();
 expect(await record(page)).toEqual(before);
 await expect(page.locator('[data-room-place]')).toBeDisabled();
 await page.locator('[data-room-undo]').tap();
 await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 expect(await record(page)).toEqual(before);expect(errors).toEqual([]);
});

test('an original branch photograph remains the original while revisiting its branch',async({page})=>{
 const before=await openRoom(page,390,844);
 const bird=before.birds[0],key=JSON.stringify([before.worldId,bird.id,bird.bornTick]);
 expect(bird.stage).toBe('adult');
 const old={bird:key,stage:'juvenile',color:bird.color,pose:'right',action:null,tick:before.tick,gap:null,
   ...Object.fromEntries(['perch','toy','paper','swing'].map(s=>[s,before.decor.equipped[s]]))};
 const read=async write=>page.evaluate(({key,old,write})=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('buncho-room-photos-v1',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('branch');
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{const db=req.result,tx=db.transaction('branch',write?'readwrite':'readonly'),store=tx.objectStore('branch');
   const k=key+'/'+old.stage;
   const query=write?store.add(old,k):store.get(k);
   tx.oncomplete=()=>{db.close();resolve(query.result);};tx.onerror=tx.onabort=()=>reject(tx.error);};
 }),{key,old,write});
 await read(true);
 const act=k=>page.locator('[data-branch-photo='+k+']');
 const shot=page.locator('[data-photo-frame]');
 await act('open').tap();
 await expect(shot.locator('[data-natural-wood]')).toHaveCount(0);
 const original=await shot.innerHTML();
 await act('visit').tap();await act('tip').tap();
 await expect(page.locator('[data-natural-frame=tip] [data-natural-wood]')).toHaveCount(1);
 await act('root').tap();await expect(page.locator('[data-natural-frame=root]')).toHaveCount(1);
 await act(old.stage).tap();expect(await shot.innerHTML()).toBe(original);
 expect(await read(false)).toEqual(old);
 await act('now').tap();await expect(shot.locator('[data-natural-wood]')).toHaveCount(1);
 expect(await record(page)).toEqual(before);
});

test('a tired resident is not asked to move along the natural branch',async({page})=>{
 const before=await openRoom(page,320,568,false,45);
 await page.locator('[data-room-try=natural]').tap();
 await expect(page.locator('[data-natural-spot=tip]')).toBeDisabled();
 await expect(page.locator('[data-natural-play] [role=status]')).toHaveText('いまは ひとやすみ。');
 expect(await record(page)).toEqual(before);
});

test('natural branch play cannot grant an unowned starter branch',async({page})=>{
 const start=await openRoom(page,390,844);
 const before=furnished(start,'perch-sky-cozy');
 before.decor.inventory=before.decor.inventory.filter(i=>i.id!=='perch-mint-cozy');
 validateWorld(before);
 await page.goto('');await record(page,before);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await returnToDecor(page);
 await expect(page.locator('[data-room-try=natural]')).toHaveCount(0);
 await page.locator('[data-room-play]').evaluate(el=>{
   const fake=document.createElement('button');fake.dataset.roomTry='natural';el.append(fake);fake.click();fake.remove();
 });
 await expect(page.locator('[data-natural-play]')).toHaveCount(0);
 expect(await record(page)).toEqual(before);
});


// The shop game is now a real home activity with the selected, owned swing.
const homeSwingEntry=(page,key)=>page.locator('[data-home-swing-action='+key+']');
const homeSwingAct=(page,key)=>page.locator('[data-home-swing] [data-swing-act='+key+']');
async function openHomeSwingBird(page,id='b1'){
 await page.locator('.game-room-bird[data-bird-id='+id+']').tap();
 await page.locator('.game-sheet-talk>summary').tap();
}
for(const [width,height] of [[320,568],[390,844]])test('home swing uses the equipped image and same-name family with different turns at '+width,async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await openRoom(page,width,height);
 const w=await record(page);
 const parent=w.birds[0],other=createBird(w,{home:'resident',sex:'male',color:'sakura',name:parent.name});
 other.needs.energy=45;
 const child=createBird(w,{home:'resident',stage:'juvenile',parents:[parent.id,other.id],generation:1,color:'white',name:parent.name});
 child.preference='静かな枝';child.personality={curiosity:30,sociability:40,caution:90};
 bumpRevision(w);validateWorld(w);await record(page,w);await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');await returnToDecor(page);
 await page.locator('[data-room-try=berry]').tap();await page.locator('[data-room-place]').tap();
 const before=furnished(w,'swing-peach-cozy');await expect.poll(()=>record(page)).toEqual(before);
 await page.locator('[data-game-close-panel]').tap();
 await openHomeSwingBird(page,parent.id);
 await homeSwingEntry(page,'open').tap();
 const play=page.locator('[data-home-swing] [data-swing-play]'),pivot=play.locator('[data-swing-pivot]');
 await expect(pivot.locator('image[href$="berry-swing-v6.webp"]')).toHaveCount(1);
 await expect(pivot.locator('[data-swing-bird='+parent.id+']')).toBeVisible();
 await expect(play.locator('[data-swing-wait] [data-swing-bird='+child.id+']')).toBeVisible();
 await expect(play.locator('[data-swing-bird='+other.id+']')).toHaveCount(0);
 await homeSwingAct(page,'start').tap();await expect(pivot).toHaveAttribute('data-swing-pivot','16');
 await expect(homeSwingAct(page,'swap')).toHaveCount(0);
 await expect(play.locator('[data-swing-wait] [data-swing-bird='+child.id+']')).toHaveAttribute('data-room-pose','tilt');
 expect(await pivot.evaluate(el=>el.getAnimations().length)).toBe(0);
 await homeSwingAct(page,'stop').tap();await homeSwingAct(page,'swap').evaluate(el=>{el.click();el.click();});
 await expect(pivot.locator('[data-swing-bird='+child.id+']')).toBeVisible();
 await homeSwingAct(page,'start').tap();await expect(pivot).toHaveAttribute('data-swing-pivot','7');
 await expect(pivot.locator('[data-swing-bird='+child.id+']')).toHaveAttribute('data-room-pose','tilt');
 await homeSwingAct(page,'stop').tap();await page.addStyleTag({content:'html{font-size:200%!important}'});
 expect(await play.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 await homeSwingEntry(page,'close').tap();await expect(play).toHaveCount(0);
 await expect(homeSwingEntry(page,'open')).toBeVisible();
 expect(await record(page)).toEqual(before);expect(errors).toEqual([]);
});
test('home swing solo play and stale equipment, fatigue and changed selection end only the view',async({page})=>{
 const before=await openRoom(page,390,844);
 await page.locator('[data-game-close-panel]').tap();await openHomeSwingBird(page);
 await homeSwingEntry(page,'open').tap();await expect(homeSwingAct(page,'swap')).toHaveCount(0);
 await homeSwingAct(page,'start').tap();await expect(homeSwingAct(page,'stop')).toBeVisible();
 await page.locator('[data-game-close-bird]').tap();await openHomeSwingBird(page);
 await expect(homeSwingEntry(page,'open')).toBeVisible();await homeSwingEntry(page,'open').tap();
 await homeSwingAct(page,'start').tap();
 const changed=furnished(before,'swing-rose-cozy');await record(page,changed);
 await expect(page.locator('[data-home-swing] [data-swing-play]')).toHaveCount(0);
 await homeSwingEntry(page,'open').tap();
 await expect(page.locator('[data-home-swing] [data-swing-pivot] image[href$="lantern-swing-v6.webp"]')).toHaveCount(1);
 const tired=structuredClone(changed);tired.birds[0].needs.energy=30;bumpRevision(tired);validateWorld(tired);await record(page,tired);
 await expect(page.locator('[data-home-swing]')).toHaveCount(0);expect(await record(page)).toEqual(tired);
 const dew=furnished(changed,'swing-sky-cozy');bumpRevision(dew);await record(page,dew);
 await expect(page.locator('[data-dew-action=open]')).toBeVisible();await expect(page.locator('[data-home-swing]')).toHaveCount(0);
 expect(await record(page)).toEqual(dew);
});

const ladderEntry=(page,key)=>page.locator('[data-home-ladder-action='+key+']');
for(const [width,height,quiet] of [[320,568,true],[390,844,false]])test('home ladder listens to its bird without changing the save at '+width,async({page},info)=>{
 const initial=await openRoom(page,width,height,quiet);initial.decor.lifetimePoints=160;
 const before=furnished(initial,'toy-sky-lovely');await record(page,before);await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');await openHomeSwingBird(page);
 await ladderEntry(page,'open').tap();
 const play=page.locator('[data-ladder-play]'),scene=play.locator('[data-ladder-scene]'),bird=play.locator('[data-ladder-bird]');
 await expect(scene.locator('image[href$="ladder-v6.webp"]')).toHaveAttribute('data-photo-image','ready');
 await expect(scene).toHaveAttribute('data-ladder-scene','0');
 await expect(bird).toHaveAttribute('data-ladder-bird',before.birds[0].id);
 await ladderEntry(page,'invite').tap();await expect(scene).toHaveAttribute('data-ladder-scene',quiet?'0':'1');
 await expect(bird).toHaveAttribute('data-room-pose',quiet?'tilt':'right');
 await ladderEntry(page,'wait').tap();await expect(bird).toHaveAttribute('data-room-pose','preen');
 await ladderEntry(page,'invite').tap();await expect(scene).toHaveAttribute('data-ladder-scene',quiet?'1':'2');
 await expect(scene.locator('image[data-photo-image]')).toHaveAttribute('data-photo-image','ready');
 expect(await bird.evaluate(el=>el.getAnimations().length)).toBe(0);
 await info.attach('ladder-turn',{body:await page.screenshot(),contentType:'image/png'});
 await page.addStyleTag({content:'html{font-size:200%!important}'});
 expect(await play.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
 await ladderEntry(page,'close').tap();await expect(play).toHaveCount(0);expect(await record(page)).toEqual(before);
});
test('home ladder fallback and stale equipment end only the view',async({page})=>{
 const initial=await openRoom(page,390,844);initial.decor.lifetimePoints=160;const before=furnished(initial,'toy-sky-lovely');
 await page.route('**/ladder-v6.webp',r=>r.abort());await record(page,before);await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');await openHomeSwingBird(page);
 await ladderEntry(page,'open').tap();const play=page.locator('[data-ladder-play]');
 await expect(play.locator('image[data-photo-image]')).toHaveAttribute('data-photo-image','failed');
 await expect(play.locator('[data-photo-fallback]')).toHaveAttribute('display','inline');
 await ladderEntry(page,'invite').tap();await expect(play.locator('[data-ladder-scene]')).toHaveAttribute('data-ladder-scene','1');
 await page.locator('[data-game-close-bird]').tap();await openHomeSwingBird(page);
 await ladderEntry(page,'open').tap();
 await homeSwingEntry(page,'open').tap();await expect(play).toHaveCount(0);
 await homeSwingEntry(page,'close').tap();await ladderEntry(page,'open').tap();
 const changed=furnished(before,'toy-rose-cozy');await record(page,changed);
 await expect(page.locator('[data-home-ladder]')).toHaveCount(0);
 expect(await record(page)).toEqual(changed);
});

test('v7 fresh branch photo and v6 album keep their respective furnishings',async({page})=>{
 const initial=await openRoom(page,390,844);
 const before=furnished(initial,'perch-cream-cozy','toy-lemon-cozy');
 await record(page,before);await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');await returnToDecor(page);
 const bird=before.birds[0],key=JSON.stringify([before.worldId,bird.id,bird.bornTick]);
 const old={bird:key,stage:'juvenile',color:bird.color,pose:'right',action:null,tick:before.tick,gap:null,finishVersion:6,
   ...Object.fromEntries(['perch','toy','paper','swing'].map(s=>[s,before.decor.equipped[s]]))};
 const read=async(write,stage)=>page.evaluate(({key,old,write,stage})=>new Promise((resolve,reject)=>{
  const req=indexedDB.open('buncho-room-photos-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('branch');req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{const db=req.result,tx=db.transaction('branch',write?'readwrite':'readonly'),store=tx.objectStore('branch'),k=key+'/'+stage;
   const query=write?store.add(old,k):store.get(k);tx.oncomplete=()=>{db.close();resolve(query.result);};tx.onerror=tx.onabort=()=>reject(tx.error);};
 }),{key,old,write,stage});
 await read(true,'juvenile');const act=k=>page.locator('[data-branch-photo='+k+']'),shot=page.locator('[data-photo-frame]');
 await act('open').tap();await expect(shot.locator('[data-photo-furniture=v7]')).toHaveCount(0);
 await act('now').tap();await expect(shot.locator('[data-photo-furniture=v7] image[data-photo-image=ready]')).toHaveCount(2);
 await act('keep').tap();await expect.poll(async()=>(await read(false,'adult'))?.finishVersion).toBe(7);
 await act('juvenile').tap();await expect(shot.locator('[data-photo-furniture=v7]')).toHaveCount(0);
 expect(await read(false,'juvenile')).toEqual(old);expect(await record(page)).toEqual(before);
});

const bathEntry=(page,key)=>page.locator('[data-home-bath-action='+key+']');
for(const [mood,width,height,quiet,energy,nearPose,farPose,nearX,farX] of [
 ['water',390,844,false,80,'preen','preen','50%','76%'],
 ['shy',320,568,true,80,'tilt','tilt','22%','42%'],
 ['rest',390,844,false,35,'preen','rest','22%','19%']
])test('home bath observes '+mood+' without a care transaction',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const initial=await openRoom(page,width,height,quiet,energy);initial.decor.lifetimePoints=160;
 initial.birds[0].preference=mood==='water'?'水浴び':'探検';
 const before=furnished(initial,'bath-rose-cozy');await record(page,before);await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await openHomeSwingBird(page);await bathEntry(page,'open').tap();
 const play=page.locator('[data-bath-play]'),scene=play.locator('[data-bath-scene]'),bird=play.locator('[data-bath-bird]');
 await expect(scene.locator('image[href$="bath-oval-rose-v8.webp"]')).toHaveAttribute('data-photo-image','ready');
 await expect(scene).toHaveAttribute('data-bath-scene','start');await expect(bird).toHaveAttribute('data-bath-bird',before.birds[0].id);
 await bathEntry(page,'near').tap();await expect(scene).toHaveAttribute('data-bath-scene','near');await expect(bird).toHaveAttribute('data-room-pose',nearPose);
 expect(await bird.evaluate(el=>el.style.left)).toBe(nearX);
 await expect(scene.locator('[data-bath-splash]')).toHaveCount(mood==='water'?1:0);
 const nearText=await play.locator('[role=status]').textContent();
 await bathEntry(page,'far').tap();await expect(bird).toHaveAttribute('data-room-pose',farPose);
 expect(await bird.evaluate(el=>el.style.left)).toBe(farX);expect(await play.locator('[role=status]').textContent()).not.toBe(nearText);
 expect(await bird.evaluate(el=>el.getAnimations().length)).toBe(0);
 expect(await bathEntry(page,'near').evaluate(el=>el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
 await page.addStyleTag({content:'html{font-size:200%!important}'});expect(await play.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 await bathEntry(page,'close').tap();await expect(play).toHaveCount(0);await expect(bathEntry(page,'open')).toBeVisible();
 expect(await record(page)).toEqual(before);expect(errors).toEqual([]);
});
test('home bath fallback and changed equipment end only observation',async({page})=>{
 const initial=await openRoom(page,390,844);initial.decor.lifetimePoints=160;
 const before=furnished(initial,'bath-rose-cozy');await page.route('**/bath-oval-rose-v8.webp',r=>r.abort());
 await record(page,before);await page.reload();await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await openHomeSwingBird(page);await bathEntry(page,'open').tap();const play=page.locator('[data-bath-play]');
 await expect(play.locator('image[data-photo-image]')).toHaveAttribute('data-photo-image','failed');
 await expect(play.locator('[data-photo-fallback]')).toHaveAttribute('display','inline');
 await bathEntry(page,'near').tap();await expect(play.locator('[data-bath-scene]')).toHaveAttribute('data-bath-scene','near');
 await page.locator('[data-game-close-bird]').tap();await openHomeSwingBird(page);await bathEntry(page,'open').tap();
 const changed=furnished(before,'bath-sky-cozy');await record(page,changed);await expect(play).toHaveCount(0);
 await bathEntry(page,'open').tap();await expect(play.locator('image[href$="bath-square-sky-v8.webp"]')).toHaveAttribute('data-photo-image','ready');
 await bathEntry(page,'close').tap();expect(await record(page)).toEqual(changed);
});

for(const [profile,preference,curiosity,sociability,caution,pose,step,reply] of [
 ['quiet','静かな枝',40,35,90,'preen',0,'ひとやすみ'],
 ['curious','探検',85,40,18,'right',1,'自分から'],
 ['social','おしゃべり',44,85,20,'left',0,'ぴぴっ'],
 ['calm','水浴び',35,32,25,'rest',0,'ゆっくり']
])for(const missing of [false,true])test('home ladder gives the bird a turn and a way down '+profile+' '+(missing?'fallback':'photo'),async({page},info)=>{
 const width=missing?320:390,initial=await openRoom(page,width,missing?568:844);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 initial.decor.lifetimePoints=160;
 const b=initial.birds[0];b.personality={curiosity,sociability,caution};b.preference=preference;
 b.needs.energy=b.needs.food=90;b.action={kind:'rest',target:null,startedTick:initial.tick};
 const before=furnished(initial,'toy-sky-lovely');
 if(missing)await page.route('**/ladder-v6.webp',r=>r.fulfill({status:404,body:''}));
 await record(page,before);await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await openHomeSwingBird(page);
 const act=k=>ladderEntry(page,k),play=page.locator('[data-ladder-play]'),scene=play.locator('[data-ladder-scene]');
 const status=play.locator('[role=status]'),bird=play.locator('[data-ladder-bird]');
 await act('open').tap();await expect(act('invite')).toBeFocused();
 await expect(scene.locator('image[href$="ladder-v6.webp"]')).toHaveAttribute('data-photo-image',missing?'failed':'ready');
 await expect(act('down')).toHaveCount(0);
 await expect(act('bird-choice')).toHaveText('この子に まかせる');
 const old=await act('bird-choice').elementHandle();
 await act('bird-choice').tap();
 await expect(act('bird-choice')).toHaveCount(0);await expect(status).toBeFocused();
 await expect(status).toContainText(reply);await expect(bird).toHaveAttribute('data-room-pose',pose);
 await expect(scene).toHaveAttribute('data-ladder-scene',String(step));
 await old.evaluate(el=>el.click());await page.keyboard.press('Enter');
 await expect(status).toContainText(reply);
 if(!step){
   await act('wait').tap();await expect(bird).toHaveAttribute('data-room-pose',profile==='quiet'?'preen':'tilt');
   await act('invite').tap();await expect(scene).toHaveAttribute('data-ladder-scene','1');
 }
 if(profile==='quiet'){
   await act('down').tap();await expect(status).toContainText('いまは この 段で');
   await expect(scene).toHaveAttribute('data-ladder-scene','1');
   await act('wait').tap();await expect(bird).toHaveAttribute('data-room-pose','preen');
 }
 await expect(act('bird-choice')).toHaveCount(0);
 await act('down').tap();await expect(scene).toHaveAttribute('data-ladder-scene','0');
 await expect(act('down')).toHaveCount(0);await expect(status).toBeFocused();
 await expect(bird).toHaveAttribute('data-room-pose','left');
 await expect(status).toContainText('一段 したへ');
 await act('close').tap();await expect(act('open')).toBeFocused();
 await act('open').tap();await expect(act('bird-choice')).toBeVisible();
 await act('wait').tap();await expect(bird).toHaveAttribute('data-room-pose',profile==='quiet'?'preen':'tilt');
 await act('bird-choice').tap();await expect(status).toBeFocused();
 if(profile==='quiet')await expect(scene).toHaveAttribute('data-ladder-scene','1');
 await page.addStyleTag({content:'html{font-size:200%!important}'});
 const checkLayout=async()=>expect(await play.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&[...el.querySelectorAll('button')].every(b=>b.getBoundingClientRect().height>=43.99))).toBe(true);
 // Firmly check 200% in the supported portrait view before changing direction.
 await checkLayout();
 if(profile==='calm'){
   const oldWait=await act('wait').elementHandle(),oldReply=await status.textContent(),oldStep=await scene.getAttribute('data-ladder-scene');
   await page.setViewportSize({width:568,height:320});
   // A mobile viewport resize can change physical screen orientation in Chrome,
   // whereas WebKit may retain a portrait physical screen. Determine the
   // expected native guard from the screen API, not from whether ladder exists.
   const physicalLandscape=await page.evaluate(()=>{
     const t=screen.orientation?.type;
     if(/^(portrait|landscape)-/.test(t||''))return t.startsWith('landscape');
     if(typeof window.orientation==='number')return Math.abs(window.orientation)===90;
     return screen.width>0&&screen.height>0?screen.width>screen.height:matchMedia('(orientation: landscape)').matches;
   });
   const body=page.locator('body'),notice=page.locator('.game-environment-notice');
   const touchDevice=await page.evaluate(()=>{
     const ua=navigator.userAgent;
     return /iPhone|iPad|iPod/i.test(ua)||
       /Android/i.test(ua)&&(navigator.maxTouchPoints>0||/Mobile|Tablet/i.test(ua))||
       /Mac/i.test(ua+' '+navigator.platform)&&navigator.maxTouchPoints>1||
       navigator.userAgentData?.mobile===true;
   });
   await expect(body).toHaveAttribute('data-game-device',touchDevice?'touch':'other');
   console.log('device and screen',touchDevice,physicalLandscape);
   if(touchDevice&&physicalLandscape){
     await expect(body).toHaveAttribute('data-game-view-blocked','orientation');
     await expect(notice).toBeVisible();
     await expect(notice.getByRole('heading')).toHaveText('端末を縦に戻してください');
     await expect(notice.getByRole('heading')).toBeFocused();
     // A stale hidden/removed action must do nothing, including to the save.
     await oldWait.evaluate(el=>el.click());
     expect(await record(page)).toEqual(before);
     const exitLink=notice.locator('[data-game-device-exit]');
     await exitLink.scrollIntoViewIfNeeded();await expect(exitLink).toBeInViewport();
     await info.attach('ladder-orientation-guard',{body:await page.screenshot(),contentType:'image/png'});
     await page.setViewportSize({width,height:missing?568:844});
     await expect(notice).not.toBeVisible();
     await expect(body).not.toHaveAttribute('data-game-view-blocked','orientation');
     await expect(page.locator('.game-bird-sheet[open]')).toBeVisible();
     await expect(page.locator('.game-bird-sheet[open]')).toHaveAttribute('data-bird-id',b.id);
     await expect(play).toHaveCount(0);
     await expect(act('open')).toBeVisible();
     await act('open').tap();
     await expect(act('invite')).toBeFocused();
     await expect(scene).toHaveAttribute('data-ladder-scene','0');
     await oldWait.evaluate(el=>el.click());
     await expect(status).toContainText('下の 段に');
     await act('invite').tap();
     await expect(scene).toHaveAttribute('data-ladder-scene','1');
     await expect(scene.locator('image[href$="ladder-v6.webp"]')).toHaveAttribute('data-photo-image',missing?'failed':'ready');
     await checkLayout();
     if(info.project.name==='chrome'){
       // A landscape-shaped browser on a portrait display must still fit.
       const cdp=await page.context().newCDPSession(page);
       await cdp.send('Emulation.setDeviceMetricsOverride',{mobile:true,width:568,height:320,deviceScaleFactor:1,screenWidth:568,screenHeight:844,screenOrientation:{type:'portraitPrimary',angle:0}});
       await expect.poll(()=>page.evaluate(()=>[innerWidth,innerHeight])).toEqual([568,320]);
       await expect(body).not.toHaveAttribute('data-game-view-blocked','orientation');
       await expect(scene).toHaveAttribute('data-ladder-scene','1');
       await checkLayout();
     }
   }else{
     // Desktop opt-in or a portrait display with a wide viewport: keep the original
     // width/height/44px assertion in this independently determined case.
     await expect(status).toHaveText(oldReply);await expect(scene).toHaveAttribute('data-ladder-scene',oldStep);
     await expect(body).not.toHaveAttribute('data-game-view-blocked','orientation');
     await checkLayout();
   }
   expect(await record(page)).toEqual(before);
 }
 // The 3 second render loop may replace the original element during screenshot.
 // Capture the actual whole viewport, then re-check the choice and interaction.
 await expect(play).toBeVisible();
 const capturedStep=await scene.getAttribute('data-ladder-scene'),capturedReply=await status.textContent();
 await info.attach('ladder-choice',{body:await page.screenshot({fullPage:true}),contentType:'image/png'});
 await expect(play).toBeVisible();
 await expect(scene).toHaveAttribute('data-ladder-scene',capturedStep);
 await expect(status).toHaveText(capturedReply);
 await checkLayout();
 await act('close').tap();await expect(play).toHaveCount(0);expect(await record(page)).toEqual(before);
 expect(errors).toEqual([]);
});

for(const [pref,target,pose,word] of [
 ['静かな枝','leaf','left','はなれて'],['探検','water','right','きょうみ'],
 ['水浴び','water','right','のぞき'],['おしゃべり','leaf','left','ピピッ']
])for(const missing of [false,true])test('round window follows the bird '+pref+' '+(missing?'fallback':'photo'),async({page},info)=>{
 const initial=await openRoom(page,missing?320:390,missing?568:844),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 initial.decor.lifetimePoints=160;
 const b=initial.birds[0];b.preference=pref;b.personality={curiosity:78,sociability:65,caution:pref==='静かな枝'?90:20};
 b.needs.energy=b.needs.food=90;b.action={kind:'rest',target:null,startedTick:initial.tick};
 const before=furnished(initial,'swing-sky-cozy');
 if(missing)await page.route(/(dew-swing-v6|bird-garden-0[35])\.webp(?:\?.*)?$/,r=>r.fulfill({status:404,body:''}));
 await record(page,before);await page.reload();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await openHomeSwingBird(page);
 const key=k=>page.locator('[data-dew-action='+k+']'),play=page.locator('[data-dew-play=home]'),status=play.locator('[role=status]');
 // A saturated stage can have the same text and focus before and after
 // the snapshot read. Prove that the trusted tap committed a new render.
 const press=async k=>{
   const held=await key(k).elementHandle();
   await key(k).tap();
   await page.waitForFunction(node=>!node.isConnected,held);
   await held.dispose();
 };
 const other=target==='water'?'leaf':'water';
 await press('open');await expect(key('leaf')).toBeFocused();
 await page.addStyleTag({content:'html{font-size:200%!important}'});
 const old=await key('ask-bird').elementHandle();
 await press('ask-bird');await expect(status).toBeFocused();
 await expect(status).toContainText(word);await expect(key('ask-bird')).toHaveCount(0);
 await expect(play.locator('[data-room-pose]')).toHaveAttribute('data-room-pose',pose);
 await expect(key(target)).toHaveAttribute('data-dew-stage',pref==='静かな枝'?'0':'1');
 const text=await status.innerText();
 await old.evaluate(el=>el.click());await page.keyboard.press('Enter');await expect(status).toHaveText(text);
 for(const stage of [pref==='静かな枝'?'1':'2','2','2']){
   await press('watch');await expect(key('watch')).toBeFocused();
   await expect(key(target)).toHaveAttribute('data-dew-stage',stage);
   await expect(key(other)).toHaveAttribute('data-dew-stage','0');
   await expect(status).toContainText(target==='leaf'?'木のは':'水べ');
 }
 await expect(status).toContainText(target==='leaf'?'はねが':'ふりむいた');
 expect(await play.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&[...el.querySelectorAll('button')].every(b=>b.getBoundingClientRect().height>=43.99))).toBe(true);
 await expect(play.locator('[data-room-pose]')).toBeInViewport();
 await expect(status).toBeInViewport();
 await expect(key('watch')).toBeInViewport();
 await info.attach('bird-window',{body:await play.screenshot(),contentType:'image/png'});
 await press(other);await expect(key(other)).toHaveAttribute('data-dew-stage','1');
 await press('close');await expect(key('open')).toBeFocused();
 await expect(play).toHaveCount(0);expect(await record(page)).toEqual(before);expect(errors).toEqual([]);
});

for(const [width,height] of [[320,568],[390,844]])for(const [preference,mark,pose,target,word] of [
 ['静かな枝','', 'preen','self','羽づくろい'],['探検','','left','boat','ちかく'],
 ['水浴び','','left','wake','水の わ'],['おしゃべり','song','left','boat','ピピッ']
])for(const missing of [false,true])test('home boat midpoint listens to '+preference+' '+width+' '+(missing?'missing':'photo'),async({page},info)=>{
 test.setTimeout(90000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width,height});
 await page.addInitScript(n=>{Date.now=()=>n;localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled:false}));},NOW);
 if(missing)await page.route('**/boat-bath-v6.webp*',r=>r.fulfill({status:404,body:''}));
 const initial=createWorld(NOW);initial.paused=true;initial.settings.motion=false;initial.settings.careSound=false;
 const b=initial.birds[0];b.preference=preference;b.personality={curiosity:85,sociability:65,caution:preference==='静かな枝'?95:20};
 b.needs.energy=b.needs.food=90;b.action={kind:'rest',target:null,startedTick:initial.tick};
 if(width===390)b.stage='juvenile';
 initial.decor.lifetimePoints=480;
 const paper=preference==='水浴び'?'paper-aqua-cozy':preference==='探検'?'paper-sky-cozy':'paper-mint-cozy';
 const before=furnished(initial,'bath-cream-cozy',paper);validateWorld(before);
 await page.goto('');await record(page,before);await page.goto('game/');
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await expect(page.locator('.game-room .furnishing-bath image[href$="boat-bath-v6.webp"]')).toHaveAttribute('data-photo-image',missing?'failed':'ready');
 await page.locator('.game-room-bird').tap();
 const details=page.locator('.game-bird-sheet[open] .game-sheet-talk');if(!await details.evaluate(d=>d.open))await details.locator('summary').tap();
 const action=key=>page.locator('.game-bird-sheet[open] [data-boat-action="'+key+'"]');
 const box=page.locator('[data-boat-play=home]'),status=box.locator('[role=status]'),shore=box.locator('[data-boat-shore]');
 const tap=async(key,turn)=>{await action(key).tap();if(turn)await expect(box).toHaveAttribute('data-boat-turn',turn)};
 let expectedSave=structuredClone(before);
 const unchanged=()=>expect.poll(()=>record(page)).toEqual(expectedSave);
 await tap('open','start');await tap('mid','mid');
 await expect(shore).toHaveAttribute('data-boat-shore','middle');await expect(status).toBeFocused();
 const stale=await action('wait').elementHandle();
 await tap('wait','mid-watch');await expect(status).toContainText(word);
 await expect(box.locator('[data-room-pose]')).toHaveAttribute('data-room-pose',pose);
 await expect(box.locator('[data-room-pose]')).toHaveAttribute('data-boat-target',target);
 await expect(box.locator('[data-boat-reply]')).toHaveCount(mark?1:0);
 const answer=await status.innerText(),position=await shore.getAttribute('transform');
 await stale.evaluate(node=>node.click());await expect(status).toHaveText(answer);
 await tap('wait','mid-watch');await expect(shore).toHaveAttribute('transform',position);await expect(status).toHaveText(answer);
 await unchanged();
 if(preference==='探検'){
   const {advanceObservedWorld}=await import('../../src/away-session.js');
   const {syncCollectionEndings}=await import('../../src/collection-endings.js');
   const originalRevision=expectedSave.revision;
   for(const seconds of [3,6,9,12,15]){
     const instant=NOW+seconds*1000;
     advanceObservedWorld(expectedSave,instant,{observedAt:instant,active:true});
     syncCollectionEndings(expectedSave);
     // Let the game's actual interval perform the read/write; do not send a
     // BroadcastChannel message that would be an external tab notification.
     await page.evaluate(n=>{Date.now=()=>n},instant);
     await expect.poll(()=>record(page),{timeout:8000}).toEqual(expectedSave);
     await expect(box).toHaveAttribute('data-boat-turn','mid-watch');
     await expect(status).toHaveText(answer);
     await expect(shore).toHaveAttribute('transform',position);
   }
   expect(expectedSave.revision).toBeGreaterThan(originalRevision);
 }
 await page.addStyleTag({content:'html{font-size:200%!important}'});
 await expect.poll(()=>box.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&[...el.querySelectorAll('button')].every(b=>b.getBoundingClientRect().height>=43.99))).toBe(true);
 await info.attach('boat-midpoint',{body:await page.screenshot({fullPage:true}),contentType:'image/png'});
 await tap('return-child','child-return');await expect(status).toBeFocused();await expect(shore).toHaveAttribute('data-boat-shore','child');
 await expect(box.locator('[data-boat-reply]')).toHaveCount(0);await unchanged();
 await tap('push','send');await tap('wait','return');await tap('close');
 await expect(box).toHaveCount(0);await expect(action('open')).toBeFocused();await unchanged();
 if(preference==='水浴び'){
   await tap('open','start');
   const changed=furnished(expectedSave,'bath-rose-cozy');
   // External write begins at the trusted click, before the source snapshot.
   await page.evaluate(w=>new Promise((ok,fail)=>{
     const req=indexedDB.open('buncho-ureshi-garden-v1',1);req.onerror=()=>fail(req.error);
     req.onsuccess=()=>{const db=req.result;
       document.addEventListener('click',event=>{
         if(!event.isTrusted||!event.target.closest('[data-boat-action=mid]'))return;
         const tx=db.transaction('world','readwrite');tx.objectStore('world').put(w,'current');
         tx.oncomplete=()=>{window.testBoatExternalWrite=true;db.close();};
       },{capture:true,once:true});ok();
     };
   }),changed);
   await action('mid').tap();await expect.poll(()=>page.evaluate(()=>window.testBoatExternalWrite)).toBe(true);
   await expect(box).toHaveCount(0);await expect(action('open')).toHaveCount(0);
   expect(await record(page)).toEqual(changed);
 }
 expect(errors).toEqual([]);
});
