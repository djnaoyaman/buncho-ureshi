// B08 proposed browser gates. Run ONLY after the supervisor connects B08.
// Missing/hidden feature = fail, not skip. Do not publish the tests alone.
import {test,expect} from '@playwright/test';
import {bumpRevision,validateWorld} from '../../src/engine.js';
import {firstCarePlaySignal} from '../../src/home-care-response.js';
import {advanceObservedWorld} from '../../src/away-session.js';
import {syncCollectionEndings} from '../../src/collection-endings.js';
import {
 NOW,matrix,syntheticWorld,syntheticGuestVisit,expectedEncore,nativeReceipt,readSave,writeSyntheticSave,
 expectSaveBytes,openBuiltGame,openBird,reachOrdinarySignal,inspectFingerContact,settleSyntheticReads
} from '../fixtures/signal-encore-browser.mjs';
test.use({hasTouch:true,isMobile:true,deviceScaleFactor:1});
const sheet=page=>page.locator('.game-bird-sheet[open]');
const offer=page=>sheet(page).locator('[data-home-signal-offer]');
const nativeLine=page=>offer(page).locator(':scope > p[role=status]').first();
const nativeButton=(page,choice)=>offer(page).locator('[data-signal-answer="'+choice+'"]');
const cue=page=>sheet(page).locator('[data-home-signal-encore]');
const action=(page,id)=>cue(page).locator('button[data-encore-action="'+id+'"]');
const status=page=>cue(page).locator('[data-encore-status][role=status]');
const sprite=page=>cue(page).locator('[data-encore-portrait] .game-sprite');
const finger=page=>cue(page).locator('[data-encore-portrait] svg.game-finger-perch');

async function assertNative(page,reply){
 await expect(nativeLine(page)).toHaveText(reply.line);
 await expect(sheet(page).locator('#game-care-pet')).toHaveAttribute('data-signal-pose',reply.pose);
 await expect(sheet(page).locator('#game-care-pet > svg.game-finger-perch')).toHaveCount(reply.perched?1:0);
 await expect(nativeButton(page,'copy')).toBeVisible();await expect(nativeButton(page,'stay')).toBeVisible();
}
async function chooseNative(page,w,id,first){
 await reachOrdinarySignal(page);
 const expected=nativeReceipt(w,id,first);
 await expect(nativeLine(page)).toHaveText(expected.lead.line);
 await nativeButton(page,first).tap();
 await assertNative(page,expected.reply);
 return expected;
}
async function assertEncore(page,{bird,pose,perched,phase,mark,label}){
 const box=cue(page);
 await expect(box).toHaveCount(1);await expect(box).toHaveAttribute('data-home-signal-encore',bird.id);
 await expect(box).toHaveAttribute('data-encore-phase',phase);
 await expect(status(page)).toBeVisible();await expect(status(page)).not.toHaveText('');
 await expect(sprite(page)).toHaveAttribute('data-pose',pose);
 await expect(sprite(page)).toHaveAttribute('data-color',bird.color);
 await expect(sprite(page)).toHaveAttribute('data-stage',bird.stage);
 const image=sprite(page).locator('.game-pose-window img');
 await expect(image).toHaveAttribute('src',new RegExp((bird.stage==='juvenile'?'juvenile-':'')+bird.color+'-poses\\.webp(?:\\?.*)?$'));
 await image.evaluate(el=>el.decode());
 expect(await image.evaluate(el=>el.complete&&el.naturalWidth>0)).toBe(true);
 await expect(finger(page)).toHaveCount(perched?1:0);
 if(perched){const contact=await inspectFingerContact(sprite(page),finger(page));expect(contact.dx).toBeLessThanOrEqual(contact.tolerance);expect(contact.dy).toBeLessThanOrEqual(contact.tolerance);}
 const glyph=box.locator('[data-encore-mark]');
 if(mark){await expect(glyph).toHaveText(mark);await expect(glyph).toBeVisible();}
 else await expect(glyph).toHaveCount(0);
 if(mark)await expect(glyph).toHaveAttribute('aria-hidden','true');
 if(phase==='cue'){
  await expect(action(page,'join')).toHaveText(label);
  await expect(action(page,'rest')).toHaveText('ひとやすみ');
  await expect(action(page,'join')).toBeEnabled();await expect(action(page,'rest')).toBeEnabled();
 }else{await expect(action(page,'join')).toHaveCount(0);await expect(action(page,'rest')).toHaveCount(0);}
 const layout=await box.evaluate(el=>{
  const frame=el.querySelector('[data-encore-portrait]'),crop=frame?.querySelector('.game-pose-window'),word=el.querySelector('[data-encore-status]');
  if(!frame||!crop||!word)return false;
  const a=frame.getBoundingClientRect(),b=crop.getBoundingClientRect(),c=word.getBoundingClientRect();
  const overlap=Math.min(b.right,c.right)-Math.max(b.left,c.left)>1&&Math.min(b.bottom,c.bottom)-Math.max(b.top,c.top)>1;
  return a.width>0&&a.height>0&&b.width>0&&b.height>0&&b.left>=a.left-1&&b.right<=a.right+1&&b.top>=a.top-1&&b.bottom<=a.bottom+1&&!overlap&&
   el.scrollWidth<=el.clientWidth+1&&[...el.querySelectorAll('button')].every(x=>{
    const r=x.getBoundingClientRect(),style=getComputedStyle(x),content=r.width-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)-parseFloat(style.borderLeftWidth)-parseFloat(style.borderRightWidth);
    return r.height>=43.99&&content>=3.8*parseFloat(style.fontSize);
   })&&
   el.getAnimations({subtree:true}).filter(x=>x.playState==='running').length===0;
 });expect(layout).toBe(true);
}
for(const c of matrix)test('B08 '+[c.profile,c.stage,c.color,c.first,c.answer,c.width].join('/'),async({page},info)=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const w=syntheticWorld(c),bird=w.birds[0];await openBuiltGame(page,w,c);await openBird(page,bird.id);
 const before=await readSave(page);const sound=await page.evaluate(()=>window.__b08SoundStarts);
 const writes=await page.evaluate(()=>window.__b08WorldWrites);
 const {reply}=await chooseNative(page,before,bird.id,c.first);
 const expected=expectedEncore(c.profile,c.stage,c.first,c.answer);
 await assertEncore(page,{bird,pose:expected.cue,perched:reply.perched,phase:'cue',mark:expected.mark,label:expected.label});
 // Check layout and real photo contact after enlarging the text, not at the
 // normal size only. Take screenshots using the page, not a stale element.
 await page.addStyleTag({content:'html{font-size:200%!important}'});
 await assertEncore(page,{bird,pose:expected.cue,perched:reply.perched,phase:'cue',mark:expected.mark,label:expected.label});
 await info.attach('cue-200pct',{body:await page.screenshot(),contentType:'image/png'});
 await action(page,c.answer).tap();
 await assertEncore(page,{bird,pose:expected.pose,perched:reply.perched,phase:c.answer==='rest'?'rested':'joined',mark:c.answer==='rest'?null:expected.joinedMark});
 await expect(status(page)).toBeFocused();
 await assertNative(page,reply);
 await expectSaveBytes(page,before);
 expect(await page.evaluate(()=>window.__b08SoundStarts)).toBe(sound);
 expect(await page.evaluate(()=>window.__b08WorldWrites)).toBe(writes);
 await info.attach('answer-200pct',{body:await page.screenshot(),contentType:'image/png'});
 // A second old reply retains its native semantics but cannot generate
 // another bird-led invitation in the same sheet.
 const next=c.first==='copy'?'stay':'copy',nativeNext=nativeReceipt(before,bird.id,next,reply).reply;
 await nativeButton(page,next).tap();await assertNative(page,nativeNext);await expect(cue(page)).toHaveCount(0);
 await nativeButton(page,c.first).tap();await expect(cue(page)).toHaveCount(0);
 await expectSaveBytes(page,before);
 await sheet(page).locator('#game-sheet-close').tap();await expect(sheet(page)).toHaveCount(0);
 expect(errors).toEqual([]);
});

test('B08 a forged clone, disabled button, competing double input and old reattached DOM cannot consume a turn',async({page})=>{
 const w=syntheticWorld({profile:'social'});await openBuiltGame(page,w);await openBird(page,w.birds[0].id);
 const before=await readSave(page);await chooseNative(page,before,w.birds[0].id,'copy');await expect(action(page,'join')).toBeVisible();
 // A clone really reaches root delegation; a detached .click alone does not.
 await action(page,'join').evaluate(el=>{const fake=el.cloneNode(true);fake.id='b08-test-forged';el.parentElement.append(fake);fake.click();fake.remove();});
 await settleSyntheticReads(page);
 await expect(cue(page)).toHaveAttribute('data-encore-phase','cue');
 await action(page,'join').evaluate(el=>{el.disabled=true;el.dispatchEvent(new MouseEvent('click',{bubbles:true}));el.disabled=false;});
 await settleSyntheticReads(page);
 await expect(cue(page)).toHaveAttribute('data-encore-phase','cue');
 const stale=await action(page,'join').elementHandle();
 await action(page,'join').evaluate(el=>{const rest=el.closest('[data-home-signal-encore]').querySelector('[data-encore-action="rest"]');el.click();rest.click();el.click();});
 await expect(cue(page)).toHaveAttribute('data-encore-phase','joined');await expectSaveBytes(page,before);
 await sheet(page).locator('#game-sheet-close').tap();
 await openBird(page,w.birds[0].id);await chooseNative(page,before,w.birds[0].id,'stay');
 // Encore is asynchronous: require a new authentic cue before attacking its DOM.
 await expect(action(page,'join')).toBeVisible();
 await stale.evaluate(el=>{const fresh=document.querySelector('[data-encore-action="join"]');fresh.parentElement.append(el);el.click();el.remove();});
 await settleSyntheticReads(page);
 await expect(cue(page)).toHaveAttribute('data-encore-phase','cue');await action(page,'rest').tap();
 await expect(cue(page)).toHaveAttribute('data-encore-phase','rested');await expectSaveBytes(page,before);
});

test('B08 same revision external save without notification is rejected at click, not just on poll',async({page})=>{
 const w=syntheticWorld({profile:'water'});await openBuiltGame(page,w);await openBird(page,w.birds[0].id);
 const before=await readSave(page);await chooseNative(page,before,w.birds[0].id,'copy');await expect(action(page,'join')).toBeVisible();
 const other=structuredClone(before);other.birds[0].needs.energy=89;validateWorld(other);
 expect(other.revision).toBe(before.revision);expect(other.worldId).toBe(before.worldId);
 // Click the real cue in the external IDB transaction's completion callback.
 // This proves the click path saw an already committed same-revision save.
 const clicked=await writeSyntheticSave(page,other,{clickAfter:'[data-home-signal-encore] [data-encore-action=join]'});
 expect(clicked).toBe(true); // cannot pass vacuously if ordinary poll invalidated first.
 await expect(cue(page)).toHaveCount(0);await expectSaveBytes(page,other);
 await expect(nativeButton(page,'copy')).toBeVisible();
 await nativeButton(page,'stay').tap();await expect(cue(page)).toHaveCount(0);await expectSaveBytes(page,other);
});

test('B08 external notification with identical revision and no saved-field changes invalidates current cue',async({page})=>{
 const w=syntheticWorld({profile:'explorer'});await openBuiltGame(page,w);await openBird(page,w.birds[0].id);
 const before=await readSave(page);await chooseNative(page,before,w.birds[0].id,'stay');
 const old=await action(page,'join').elementHandle();
 await page.evaluate(()=>{const ch=new BroadcastChannel('buncho-garden-updates');ch.postMessage('refresh');ch.close();});
 await expect(cue(page)).toHaveCount(0);
 await old.evaluate(el=>{document.querySelector('.game-bird-sheet[open]').append(el);el.click();el.remove();});
 await settleSyntheticReads(page);
 await expect(cue(page)).toHaveCount(0);await expectSaveBytes(page,before);
});

test('B08 genuine own clock poll retains scene, while old DOM cannot answer a new revision',async({page})=>{
 // Clock is advanced only by the local interval, with NO external BroadcastChannel.
 const w=syntheticWorld({profile:'social',paused:false});
 await openBuiltGame(page,w);await openBird(page,w.birds[0].id);
 const before=await readSave(page);await chooseNative(page,before,w.birds[0].id,'stay');await expect(action(page,'join')).toBeVisible();
 const old=await action(page,'join').elementHandle(),line=await status(page).textContent();
 const next=structuredClone(before);const now=NOW+1000;
 advanceObservedWorld(next,now,{observedAt:now,active:true});syncCollectionEndings(next);
 expect(next.revision).toBeGreaterThan(before.revision);
 await page.evaluate(now=>{Date.now=()=>now;},now);
 await expect.poll(async()=>(await readSave(page)).revision,{timeout:15000}).toBe(next.revision);
 await expect(cue(page)).toHaveAttribute('data-encore-phase','cue');await expect(status(page)).toHaveText(line);
 await expectSaveBytes(page,next);
 await old.evaluate(el=>{const live=document.querySelector('[data-encore-action="join"]');if(el===live)throw Error('old DOM was not invalidated');live.parentElement.append(el);el.click();el.remove();});
 await settleSyntheticReads(page);
 await expect(cue(page)).toHaveAttribute('data-encore-phase','cue');await action(page,'rest').tap();
 await expect(cue(page)).toHaveAttribute('data-encore-phase','rested');await expectSaveBytes(page,next);
});

test('B08 well-rested same-name unrelated residents keep owner identity; a family echo stays native',async({page})=>{
 const w=syntheticWorld({profile:'quiet',pair:true});
 await openBuiltGame(page,w);
 let id=w.birds[0].id;await openBird(page,id);const before=await readSave(page);
 await chooseNative(page,before,id,'stay');await expect(cue(page)).toHaveAttribute('data-home-signal-encore',id);
 const old=await action(page,'join').elementHandle();await sheet(page).locator('#game-sheet-close').tap();
 // Select another real resident who has the identical displayed name.
 const next=w.birds[1].id;expect(w.birds[0].name).toBe(w.birds[1].name);
 // Select the exact other ID. The existing room toy can have priority;
 // chooseNative -> reachOrdinarySignal uses its actual watch action before
 // validating the ordinary lead, not a forced data-home-signal attribute.
 const step=page.locator('[data-bird-step="1"]').first();await step.tap();
 await expect(page.locator('.game-room-bird[data-bird-id="'+next+'"]')).toHaveAttribute('aria-pressed','true');
 await openBird(page,next);await chooseNative(page,before,next,'copy');
 await expect(cue(page)).toHaveAttribute('data-home-signal-encore',next);
 await old.evaluate(el=>{const target=document.querySelector('[data-encore-action="join"]');target.parentElement.append(el);el.click();el.remove();});
 await settleSyntheticReads(page);
 await expect(cue(page)).toHaveAttribute('data-encore-phase','cue');
 await action(page,'join').tap();await expect(cue(page)).toHaveAttribute('data-home-signal-encore',next);await expectSaveBytes(page,before);
 const family=syntheticWorld({profile:'quiet',family:true,seed:622});
 await writeSyntheticSave(page,family);await page.reload();await page.locator('body[data-game-intro=done]').waitFor();
 await openBird(page,family.birds[0].id);
 const fw=await readSave(page);const receipt=await chooseNative(page,fw,family.birds[0].id,'stay');
 expect(receipt.family).not.toBeNull();
 await expect(offer(page).locator('[data-home-family-signal]')).toHaveAttribute('data-home-family-signal',receipt.family.peer.id);
 await expect(offer(page).locator('[data-home-family-signal]')).toContainText(receipt.family.line);
 await expect(cue(page)).toHaveCount(0);await expectSaveBytes(page,fw);
});

test('B08 firstCare guided reply does not become an ordinary encore',async({page})=>{
 const w=syntheticWorld({profile:'social',food:75});await openBuiltGame(page,w,{firstCare:true});
 await openBird(page,w.birds[0].id);
 await expect(sheet(page).locator('[data-first-care-step="care"]')).toBeVisible();
 // Existing real feed is intentionally allowed to save once; capture the
 // post-care bytes, not the pre-feed bytes, before testing presentation only.
 await sheet(page).locator('#game-care-feed').tap();
 const first=sheet(page).locator('[data-first-care="signal"][data-first-care-choice="copy"]');
 await expect(first).toBeVisible();const cared=await readSave(page);
 const b=cared.birds.find(x=>x.id===w.birds[0].id),receipt={worldId:cared.worldId,birdId:b.id,kind:'feed'};
 await first.tap();await expect(offer(page)).toHaveAttribute('data-first-play',/.+/);
 await assertNative(page,firstCarePlaySignal(cared,b,receipt,'copy'));await expect(cue(page)).toHaveCount(0);
 await nativeButton(page,'stay').tap();await expect(offer(page)).toHaveAttribute('data-first-play',/.+/);
 await assertNative(page,firstCarePlaySignal(cared,b,receipt,'stay'));await expect(cue(page)).toHaveCount(0);
 await expectSaveBytes(page,cared);
});

for(const [profile,energy] of [['quiet',55],['water',59]])test('B08 tired native response is preserved '+profile,async({page})=>{
 const w=syntheticWorld({profile,energy});await openBuiltGame(page,w);await openBird(page,w.birds[0].id);const before=await readSave(page);
 await chooseNative(page,before,w.birds[0].id,'stay');await expect(cue(page)).toHaveCount(0);
 await expectSaveBytes(page,before);
});

test('B08 immediately closing with an async reply queued stops it; reopening is a new voluntary flow',async({page})=>{
 const w=syntheticWorld({profile:'social'});await openBuiltGame(page,w);await openBird(page,w.birds[0].id);
 const before=await readSave(page);await chooseNative(page,before,w.birds[0].id,'copy');await expect(action(page,'join')).toBeVisible();
 await action(page,'join').evaluate(el=>{const close=el.closest('.game-bird-sheet').querySelector('#game-sheet-close');el.click();close.click();});
 await settleSyntheticReads(page);
 await expect(sheet(page)).toHaveCount(0);await expectSaveBytes(page,before);
 await openBird(page,w.birds[0].id);await expect(cue(page)).toHaveCount(0);
 await chooseNative(page,before,w.birds[0].id,'stay');await action(page,'rest').tap();
 await expect(cue(page)).toHaveAttribute('data-encore-phase','rested');
 await expectSaveBytes(page,before);
});

test('B08 external health change wins, preserving the new health record',async({page})=>{
 const w=syntheticWorld({profile:'quiet'});await openBuiltGame(page,w);await openBird(page,w.birds[0].id);
 const before=await readSave(page);await chooseNative(page,before,w.birds[0].id,'stay');
 await expect(action(page,'join')).toBeVisible();
 const other=structuredClone(before);
 other.lifecycle.birds.find(x=>x.birdId===w.birds[0].id).condition={kind:'injury',sinceAt:NOW,deadlineAt:NOW+86400000};
 bumpRevision(other);validateWorld(other);
 await writeSyntheticSave(page,other,{notify:true});
 await expect(cue(page)).toHaveCount(0);
 await expect(offer(page)).toHaveCount(0);
 await expectSaveBytes(page,other);
});

test('B08 synthetic page visibility transition clears cue, restores neither old action nor invitation',async({page})=>{
 const w=syntheticWorld({profile:'water'});await openBuiltGame(page,w);await openBird(page,w.birds[0].id);
 const before=await readSave(page);await chooseNative(page,before,w.birds[0].id,'stay');
 const old=await action(page,'join').elementHandle();
 // Deliberately synthetic visibility transition, deterministic in both headless engines.
 // It is not a claim of OS suspend or real-device tab behavior.
 await page.evaluate(()=>{
  Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});
  document.dispatchEvent(new Event('visibilitychange'));
  window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
 });
 await page.evaluate(()=>{
  delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));
  window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
 });
 await expect(cue(page)).toHaveCount(0);
 await old.evaluate(el=>{const sh=document.querySelector('.game-bird-sheet[open]');if(sh){sh.append(el);el.click();el.remove();}});
 await expect(cue(page)).toHaveCount(0);await expectSaveBytes(page,before);
});

test('B08 existing swing or decor trial is not an encore, including stale reattached buttons',async({page})=>{
 const w=syntheticWorld({profile:'explorer'});await openBuiltGame(page,w);await openBird(page,w.birds[0].id);
 const before=await readSave(page);await chooseNative(page,before,w.birds[0].id,'copy');
 const old=await action(page,'join').elementHandle();
 const summary=sheet(page).locator('.game-sheet-talk>summary');await summary.tap();
 // Existing home swing on the initial installed swing. It is unrelated to B08.
 await sheet(page).locator('[data-home-swing-action=open]').tap();
 const swing=sheet(page).locator('[data-home-swing] [data-swing-play]');
 await expect(swing).toBeVisible();await expect(cue(page)).toHaveCount(0);
 await old.evaluate(el=>{const target=document.querySelector('.game-bird-sheet[open] [data-swing-play]');target.append(el);el.click();el.remove();});
 await settleSyntheticReads(page);
 await expect(swing).toBeVisible();await expect(cue(page)).toHaveCount(0);
 await sheet(page).locator('[data-home-swing-action=close]').tap();
 await sheet(page).locator('#game-sheet-close').tap();
 const toggle=page.locator('.game-scene-controls-toggle');
 if(await toggle.getAttribute('aria-expanded')==='false')await toggle.tap();
 await page.locator('.game-bottom-dock [data-game-panel=decorate]').tap();
 await page.locator('[data-room-try=branch]').tap();await expect(page.locator('[data-room-play]')).toBeVisible();
 await expect(page.locator('[data-home-signal-encore]')).toHaveCount(0);
 await page.locator('[data-room-undo]').tap();
 await expectSaveBytes(page,before);
});

for(const home of ['finches','cockatiel'])test('B08 F3 actual visit keeps the fixed NPC and existing home play '+home,async({page})=>{
 const w=await syntheticGuestVisit(home);await openBuiltGame(page,w);
 const visit=page.locator('[data-guest-visit="'+home+'"]');await expect(visit).toBeVisible();
 await expect(page.locator('[data-home-signal-encore]')).toHaveCount(0);
 const before=await readSave(page);expect(before.guestFriendships.active.key).toBe(home);
 const actor=visit.locator('img[data-guest-actor="'+(home==='finches'?'awa':'edo-cockatiel')+'"]');await expect(actor).toBeVisible();
 await actor.evaluate(img=>img.decode());expect(await actor.evaluate(img=>img.naturalWidth>0)).toBe(true);
 await expect(visit.locator('[data-guest-action=return]')).toBeVisible();
 await expectSaveBytes(page,before);
 // This is an existing legitimate write, unlike encore. Assert real visit
 // state/individual still belongs to the F3 path, not an ordinary gesture.
 await visit.locator('[data-guest-action=home-play][data-guest-choice=watch]').first().tap();
 await expect(visit).toHaveAttribute('data-guest-stage','spent');
 const during=await readSave(page);expect(during.guestFriendships.active.key).toBe(home);
 expect(during.guestFriendships.active.birdId).toBe(before.guestFriendships.active.birdId);
 expect(during.birds.map(b=>[b.id,b.name,b.color,b.stage])).toEqual(before.birds.map(b=>[b.id,b.name,b.color,b.stage]));
 await expect(page.locator('[data-home-signal-encore]')).toHaveCount(0);
 await visit.locator('[data-guest-action=return]').tap();await expect(visit).toHaveCount(0);
 await expect.poll(async()=>(await readSave(page)).guestFriendships.active).toBeNull();
 await expect(page.locator('[data-home-signal-encore]')).toHaveCount(0);
});

// A genuine first ordinary reply is necessary, not merely a delegated event
// carrying the same dataset. Preserve the original reply itself.
test('B08 cloned first native button cannot mint a new encore',async({page})=>{
 const w=syntheticWorld({profile:'social'});await openBuiltGame(page,w);const id=w.birds[0].id;await openBird(page,id);
 const before=await readSave(page),expected=nativeReceipt(before,id,'copy');
 await reachOrdinarySignal(page);
 await nativeButton(page,'copy').evaluate(el=>{const clone=el.cloneNode(true);clone.id='synthetic-first-copy';el.parentElement.append(clone);clone.click();clone.remove();});
 await assertNative(page,expected.reply);await settleSyntheticReads(page);await expect(cue(page)).toHaveCount(0);
 await nativeButton(page,'stay').tap();await expect(cue(page)).toHaveCount(0);
 await sheet(page).locator('#game-sheet-close').tap();await openBird(page,id);
 await chooseNative(page,before,id,'copy');await expect(cue(page)).toHaveAttribute('data-encore-phase','cue');
 await action(page,'rest').tap();await expect(cue(page)).toHaveAttribute('data-encore-phase','rested');
 await expectSaveBytes(page,before);
});

// A normal same-byte poll may begin in the room between two explicit sheet
// visits. Hold its native IndexedDB completion while opening the second sheet,
// then prove a genuine newly-rendered receipt survives; old buttons stay invalid.
for(const when of ['after-completion','while-pending'])test('B08 room poll begun with sheet closed preserves fresh first reply '+when,async({page})=>{
 const w=syntheticWorld({profile:'social'});await openBuiltGame(page,w);const id=w.birds[0].id;
 await openBird(page,id);await reachOrdinarySignal(page);
 const before=await readSave(page),expected=nativeReceipt(before,id,'copy');
 await sheet(page).locator('#game-sheet-close').tap();await expect(sheet(page)).toHaveCount(0);
 const writes=await page.evaluate(()=>window.__b08WorldWrites);
 await page.evaluate(()=>{
  const p=IDBTransaction.prototype,d=Object.getOwnPropertyDescriptor(p,'oncomplete');
  if(!d?.set||!d.configurable)throw Error('cannot hold native poll completion');
  window.__b08ClosedPollHeld=false;window.__b08ClosedPollRelease=null;window.__b08FreshTap=false;
  Object.defineProperty(p,'oncomplete',{...d,set(fn){
   if(this.mode==='readwrite'&&this.objectStoreNames.contains('world')&&this.db.name==='buncho-ureshi-garden-v1'&&!document.querySelector('.game-bird-sheet[open]')){
    Object.defineProperty(p,'oncomplete',d);
    return d.set.call(this,function(e){window.__b08ClosedPollHeld=true;window.__b08ClosedPollRelease=()=>fn.call(this,e);});
   }return d.set.call(this,fn);
  }});
  document.addEventListener('click',e=>{
   if(e.isTrusted&&e.target.closest?.('.game-bird-sheet[open] [data-signal-answer=copy]'))window.__b08FreshTap=true;
  },true);
 });
 await page.waitForFunction(()=>window.__b08ClosedPollHeld===true);
 await openBird(page,id);await expect(nativeLine(page)).toHaveText(expected.lead.line);
 await expect(cue(page)).toHaveCount(0);
 if(when==='after-completion'){
  await page.evaluate(()=>window.__b08ClosedPollRelease());
  await settleSyntheticReads(page);
  await nativeButton(page,'copy').tap();
 }else{
  await nativeButton(page,'copy').tap();
  await page.waitForFunction(()=>window.__b08FreshTap===true);
  await page.evaluate(()=>window.__b08ClosedPollRelease());
 }
 await assertNative(page,expected.reply);
 await expect(cue(page)).toHaveAttribute('data-encore-phase','cue');
 await action(page,'rest').tap();await expect(cue(page)).toHaveAttribute('data-encore-phase','rested');
 await expectSaveBytes(page,before);
 expect(await page.evaluate(()=>window.__b08WorldWrites)).toBe(writes);
});


// Delay the genuine read completion, redraw with a real native control, then
// reattach the exact old target. A matching owner/token alone is insufficient.
for(const [profile,stage,width] of [['social','adult',320],['explorer','juvenile',390]])test('B08 deferred read rejects same-revision reattached receipt '+stage,async({page})=>{
 const w=syntheticWorld({profile,stage,color:stage==='juvenile'?'silver':'white'});await openBuiltGame(page,w,{width});await openBird(page,w.birds[0].id);
 const before=await readSave(page);await chooseNative(page,before,w.birds[0].id,'copy');await expect(action(page,'join')).toBeVisible();
 const writes=await page.evaluate(()=>window.__b08WorldWrites);
 await page.evaluate(()=>{
  const proto=IDBTransaction.prototype,desc=Object.getOwnPropertyDescriptor(proto,'oncomplete');
  if(!desc?.set||!desc.configurable)throw Error('cannot hook synthetic read completion');
  window.__b08Held=false;window.__b08Stale=null;window.__b08Release=null;
  Object.defineProperty(proto,'oncomplete',{...desc,set(fn){
   if(this.mode==='readonly'&&this.objectStoreNames.contains('world')&&this.db.name==='buncho-ureshi-garden-v1'){
    Object.defineProperty(proto,'oncomplete',desc);
    return desc.set.call(this,function(e){window.__b08Held=true;window.__b08Release=()=>fn.call(this,e);});
   }return desc.set.call(this,fn);
  }});
 });
 await action(page,'join').evaluate(el=>{window.__b08Stale=el;el.click();});
 await page.waitForFunction(()=>window.__b08Held===true);
 await page.evaluate(()=>{
  const old=window.__b08Stale,select=document.querySelector('[data-game-food-choice]');
  if(!select)throw Error('native food selector not found');
  select.value=select.value==='pellet'?'seed':'pellet';select.dispatchEvent(new Event('change',{bubbles:true}));
  const fresh=document.querySelector('[data-home-signal-encore] [data-encore-action=join]');
  if(!fresh||fresh===old||old.isConnected)throw Error('native redraw did not replace target');
  fresh.parentElement.append(old);
  window.__b08Release();
 });
 await settleSyntheticReads(page);
 await expect(cue(page)).toHaveAttribute('data-encore-phase','cue');
 await page.evaluate(()=>window.__b08Stale.remove());
 await action(page,'rest').tap();await expect(cue(page)).toHaveAttribute('data-encore-phase','rested');
 await expectSaveBytes(page,before);expect(await page.evaluate(()=>window.__b08WorldWrites)).toBe(writes);
 expect(await page.evaluate(()=>window.__b08SoundStarts)).toBe(0);
});

// Verify the actual existing still photo and the final name fallback rather
// than a mock image. Both choices remain available at child-size and 200%.
for(const stage of ['adult','juvenile'])for(const width of [320,390])for(const mode of ['atlas404','all404'])test('B08 photo fallback '+[stage,width,mode].join('/'),async({page})=>{
 const color=stage==='juvenile'?'silver':'white',w=syntheticWorld({profile:'social',stage,color}),bird=w.birds[0];
 const still=stage==='juvenile'?'juvenile-silver.webp':'white.webp',atlas=still.replace('.webp','-poses.webp');
 await openBuiltGame(page,w,{width});
 // Register the selective failure before a fresh navigation, including the
 // initial picture. The general local-only network guard remains in place.
 await page.route(url=>url.pathname.endsWith('/game-art/'+atlas)||(mode==='all404'&&url.pathname.endsWith('/game-art/'+still)),route=>route.fulfill({status:404,body:''}));
 await page.reload();await page.locator('body[data-game-intro=done]').waitFor();
 await openBird(page,bird.id);const before=await readSave(page),writes=await page.evaluate(()=>window.__b08WorldWrites);
 await chooseNative(page,before,bird.id,'copy');await expect(action(page,'join')).toBeVisible();
 const portrait=cue(page).locator('[data-encore-portrait]');
 const verify=async()=>{
  await expect(portrait).toHaveAttribute('data-encore-art',mode==='atlas404'?'fallback':'name');
  await expect(portrait.locator('.game-pose-window,svg.game-finger-perch')).toHaveCount(0);
  if(mode==='atlas404'){
   const image=portrait.locator('[data-encore-fallback-image]');
   await expect(image).toHaveAttribute('src',new RegExp('/'+still.replace('.','\\.')+'$'));
   await expect.poll(()=>image.evaluate(i=>i.complete&&i.naturalWidth>0)).toBe(true);
  }else{
   await expect(portrait.locator('img')).toHaveCount(0);
   await expect(portrait.locator('[data-encore-name]')).toHaveText(bird.name);
   await expect(portrait.locator('[data-encore-name]')).toBeVisible();
  }
  await expect(status(page)).toBeVisible();
 };
 await verify();await page.addStyleTag({content:'html{font-size:200%!important}'});await verify();
 const readable=await cue(page).evaluate(el=>el.scrollWidth<=el.clientWidth+1&&[...el.querySelectorAll('button')].every(x=>{
  const r=x.getBoundingClientRect(),s=getComputedStyle(x),content=r.width-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)-parseFloat(s.borderLeftWidth)-parseFloat(s.borderRightWidth);
  return r.height>=43.99&&content>=3.8*parseFloat(s.fontSize);
 }));expect(readable).toBe(true);
 await action(page,stage==='adult'?'rest':'join').tap();
 await expect(cue(page)).toHaveAttribute('data-encore-phase',stage==='adult'?'rested':'joined');await verify();
 await expectSaveBytes(page,before);expect(await page.evaluate(()=>window.__b08WorldWrites)).toBe(writes);
 expect(await page.evaluate(()=>window.__b08SoundStarts)).toBe(0);
});

// Keep the actual game's clock and normal poll enabled. A synthetic frozen
// world with no saved change must not make genuine rendered controls stale.
test('B08 native receipt survives a byte-identical own poll without DOM replay',async({page})=>{
 const w=syntheticWorld({profile:'social'}),id=w.birds[0].id;
 await openBuiltGame(page,w);await openBird(page,id);await reachOrdinarySignal(page);
 await settleSyntheticReads(page);
 const before=await readSave(page),writes=await page.evaluate(()=>window.__b08WorldWrites);
 await nativeButton(page,'copy').evaluate(el=>{
  window.__b08Native=el;window.__b08PollDone=false;
  const proto=IDBTransaction.prototype,desc=Object.getOwnPropertyDescriptor(proto,'oncomplete');
  if(!desc?.set||!desc.configurable)throw Error('cannot observe synthetic poll completion');
  Object.defineProperty(proto,'oncomplete',{...desc,set(fn){
   if(this.mode==='readwrite'&&this.objectStoreNames.contains('world')&&this.db.name==='buncho-ureshi-garden-v1'){
    Object.defineProperty(proto,'oncomplete',desc);
    return desc.set.call(this,function(e){fn.call(this,e);requestAnimationFrame(()=>requestAnimationFrame(()=>window.__b08PollDone=true));});
   }return desc.set.call(this,fn);
  }});
 });
 await page.waitForFunction(()=>window.__b08PollDone===true);
 expect(await nativeButton(page,'copy').evaluate(el=>el===window.__b08Native)).toBe(true);
 await expectSaveBytes(page,before);
 await nativeButton(page,'copy').tap();
 await assertNative(page,nativeReceipt(before,id,'copy').reply);
 await expect(cue(page)).toHaveAttribute('data-encore-phase','cue');
 await action(page,'rest').tap();await expect(cue(page)).toHaveAttribute('data-encore-phase','rested');
 await expectSaveBytes(page,before);expect(await page.evaluate(()=>window.__b08WorldWrites)).toBe(writes);
});

// Control IDB completion delivery, not saved data or the application's
// interval. A genuine answer whose readonly check finishes while the real
// unchanged poll is in-flight must resolve once the same poll completes.
test('B08 genuine answer waits for same-byte own poll after readonly completion',async({page})=>{
 const w=syntheticWorld({profile:'social'}),id=w.birds[0].id;
 await openBuiltGame(page,w);await openBird(page,id);
 const before=await readSave(page);await chooseNative(page,before,id,'copy');
 await expect(cue(page)).toHaveAttribute('data-encore-phase','cue');await settleSyntheticReads(page);
 const writes=await page.evaluate(()=>window.__b08WorldWrites);
 await action(page,'join').evaluate(el=>{
  window.__b08Join=el;window.__b08ReadHeld=false;window.__b08PollHeld=false;
  const proto=IDBTransaction.prototype,desc=Object.getOwnPropertyDescriptor(proto,'oncomplete');
  if(!desc?.set||!desc.configurable)throw Error('cannot control synthetic poll completion');
  let readHook=false,pollHook=false;
  Object.defineProperty(proto,'oncomplete',{...desc,set(fn){
   if(this.objectStoreNames.contains('world')&&this.db.name==='buncho-ureshi-garden-v1'){
    if(this.mode==='readonly'&&!readHook){
     readHook=true;return desc.set.call(this,function(e){window.__b08ReadHeld=true;window.__b08ReleaseRead=()=>fn.call(this,e);});
    }
    if(this.mode==='readwrite'&&window.__b08ReadHeld&&!pollHook){
     pollHook=true;Object.defineProperty(proto,'oncomplete',desc);
     return desc.set.call(this,function(e){window.__b08PollHeld=true;window.__b08ReleasePoll=()=>fn.call(this,e);});
    }
   }return desc.set.call(this,fn);
  }});
 });
 await action(page,'join').tap();
 await page.waitForFunction(()=>window.__b08ReadHeld&&window.__b08PollHeld);
 expect(await action(page,'join').evaluate(el=>el===window.__b08Join)).toBe(true);
 await page.evaluate(()=>new Promise(resolve=>{window.__b08ReleaseRead();requestAnimationFrame(()=>requestAnimationFrame(resolve));}));
 await expect(cue(page)).toHaveAttribute('data-encore-phase','cue');
 await page.evaluate(()=>window.__b08ReleasePoll());
 await expect(cue(page)).toHaveAttribute('data-encore-phase','joined');
 await expectSaveBytes(page,before);expect(await page.evaluate(()=>window.__b08WorldWrites)).toBe(writes);
 expect(await page.evaluate(()=>window.__b08SoundStarts)).toBe(0);
});
