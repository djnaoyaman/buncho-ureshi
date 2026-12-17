import { allBirds } from '../../src/world-birds.js';
import { manualNaming } from '../../src/bird-names.js';
import { test, expect } from '@playwright/test';
import { fieldPositions } from '../../src/field-visuals.js';
import { GAME_SPRITE_ASSETS, gameSpriteGeometry } from '../../src/game.js';
import { POSE_ATLASES } from '../../src/bird-poses.js';
const ALL_SPRITE_ASSETS={...GAME_SPRITE_ASSETS,...Object.fromEntries(Object.values(POSE_ATLASES).map(a=>[a.asset.replace(/\.webp$/,''),a]))};
import { createWorld, createBird, advanceTicks, advanceTo, validateWorld, fieldBirds, TICK_MS, LIMITS, STAGES, SAVE_VERSION } from '../../src/engine.js';

const DB_NAME = 'buncho-ureshi-garden-v1';
const fixedNow = Date.UTC(2026, 10, 2, 12, 0, 0);
async function decodeScene(page) {
  // A resize can change <picture>.currentSrc while a prior decode is pending;
  // a world refresh can also detach the room. Retry only those superseded reads.
  await page.evaluate(async()=>{
    const frame=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    const deadline=performance.now()+10000;
    while(performance.now()<deadline){
      await frame();const room=document.querySelector('.game-room');if(!room?.isConnected)continue;
      const images=[...room.querySelectorAll('img')],sources=images.map(i=>i.currentSrc||i.src);
      const intended=img=>{const picture=img.closest('picture');const source=picture&&[...picture.querySelectorAll('source')].find(s=>!s.media||matchMedia(s.media).matches);return source?new URL(source.srcset.trim().split(/\s+/)[0],document.baseURI).href:img.src;};
      // This scene has one URL per source; wait for the currently selected
      // responsive candidate, not a still-decoded previous-width candidate.
      if(images.some((i,n)=>sources[n]!==intended(i)))continue;
      const results=await Promise.allSettled(images.map(i=>i.decode()));await frame();
      const current=[...room.querySelectorAll('img')];
      const superseded=!room.isConnected||document.querySelector('.game-room')!==room||current.length!==images.length||images.some((i,n)=>!i.isConnected||current[n]!==i||(i.currentSrc||i.src)!==sources[n]||intended(i)!==sources[n]);
      if(superseded)continue;
      const failed=results.findIndex(r=>r.status==='rejected');
      if(failed>=0)throw new Error('Stable scene image failed to decode: '+sources[failed]+' — '+String(results[failed].reason));
      if(images.length&&images.every(i=>i.complete&&i.naturalWidth>0&&i.naturalHeight>0))return;
      throw new Error('Stable scene image has no decoded pixels');
    }
    throw new Error('Scene never reached a stable connected, decoded state');
  });
}

// These helpers inspect only this application's own IndexedDB record.
// Game input, naming, menus, downloads, imports and handoffs remain real UI operations.
async function readWorld(page, {tickOnly=false} = {}) {
  return page.evaluate(({dbName,tickOnly}) => new Promise((resolve, reject) => {
    const open = indexedDB.open(dbName, 1);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result, tx = db.transaction('world', 'readonly');
      const get = tx.objectStore('world').get('current');
      get.onsuccess = () => resolve(tickOnly?get.result?.tick:get.result);
      get.onerror = () => reject(get.error);
      tx.oncomplete = () => db.close();
    };
  }), {dbName:DB_NAME,tickOnly});
}

async function seedWorld(page, world, lastUpdated = fixedNow) {
  await page.goto('');
  await page.evaluate(({ dbName, value, lastUpdated }) => new Promise((resolve, reject) => {
    const open = indexedDB.open(dbName, 1);
    open.onupgradeneeded = () => {
      if (!open.result.objectStoreNames.contains('world')) open.result.createObjectStore('world');
    };
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result, tx = db.transaction('world', 'readwrite');
      value.lastUpdated = lastUpdated;
      tx.objectStore('world').put(value, 'current');
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    };
  }), { dbName: DB_NAME, value: world, lastUpdated });
}

async function openSceneControls(page) {
  const offer=page.locator('[data-first-care-step=offer]');
  if(await offer.isVisible())await offer.getByRole('button',{name:'いまは しない'}).click();
  const toggle=page.locator('.game-scene-controls-toggle');
  if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded','true');
}
async function openGame(page, query = '') {
  await page.goto(`game/${query}`);
  await expect(page.locator('#game-root .game-app')).toBeVisible();
  await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
  await openSceneControls(page);
}

async function closeBird(page) { if(await page.locator('.game-bird-sheet').isVisible())await page.locator('[data-game-close-bird]').click(); }
async function openBird(page) { const profile=page.locator('.game-panel-overlay[open] .game-profile [data-game-open-bird]');if(await profile.count())await profile.click();else {await openSceneControls(page);await page.locator('.game-bottom-dock [data-game-open-bird]').click();}await expect(page.locator('.game-bird-sheet')).toBeVisible(); }
async function openTalk(page) { await openBird(page);const d=page.locator('[data-game-details="sheet-talk"]');if(!await d.evaluate(e=>e.open))await d.locator('summary').click(); }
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
  await openSceneControls(page);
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

async function readDownload(download) {
  const stream = await download.createReadStream();
  if (!stream) throw new Error('The save download did not provide a readable stream.');
  const chunks = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks).toString('utf8');
}

// Keep time deterministic while allowing timers and IndexedDB transactions to run normally.
// No browser clock, authentication, network, or outside state is inspected.
test.beforeEach(async ({ context, page }) => {
  await context.addInitScript(now => { Date.now = () => now; }, fixedNow);
  await page.route(/youtube|youtu\.be|googlevideo|ytimg/i, route => route.abort());
});

test('game starts with Ed, then names and welcomes the unrelated male visitor', async ({ page }) => {
  await openGame(page);
  await tab(page,'profile');
  await expect(page.locator('.game-profile-heading h3')).toHaveText('エド');
  let world = await readWorld(page);
  const profileMetadata=b=>`${{white:'白文鳥',sakura:'桜文鳥',silver:'シルバー',cinnamon:'シナモン'}[b.color]} · ${b.sex==='female'?'メス':'オス'} · ${STAGES[b.stage]}`;
  await expect(page.locator('.game-profile-subtitle')).toBeVisible();
  await expect(page.locator('.game-profile-subtitle')).toHaveText(profileMetadata(world.birds[0]));
  expect(world.birds).toHaveLength(1);expect(world.settings.adoptionMode).toBe('ask');
  expect(world.birds[0]).toMatchObject({ id: 'b1', name: 'エド', sex: 'female', color: 'white' });
  // Set up a real engine-created visitor; changing only lastUpdated no longer advances the origin clock.
  advanceTicks(world,1);
  expect(world.birds.find(b=>b.id==='b2')).toMatchObject({sex:'male',home:'visitor',parents:[]});
  await seedWorld(page, world);
  await openGame(page);
  await chooseBird(page,'b2');
  await openBird(page);
  await page.locator('.game-bird-sheet [data-game-panel="profile"]').click();
  await expect(page.locator('.game-profile-subtitle')).toBeVisible();
  await expect(page.locator('.game-profile-subtitle')).toHaveText(profileMetadata((await readWorld(page)).birds.find(b=>b.id==='b2')));
  await page.locator('#game-name').fill('こめ');
  await page.locator('[data-game-action="adopt"]').click();
  await expect(page.locator('.game-profile-heading h3')).toHaveText('こめ');
  await expect.poll(async () => (await readWorld(page)).birds.find(b => b.id === 'b2').home).toBe('resident');
  world = validateWorld(await readWorld(page));
  expect(world.birds.find(b => b.id === 'b2')).toMatchObject({ name: 'こめ', sex: 'male', parents: [] });
  await page.reload();
  await expect(page.locator('#game-root .game-app')).toBeVisible();
  await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
  await tab(page, 'roster');
  await expect(page.locator('.game-roster [data-game-select="b2"]')).toContainText('こめ');
});

// The independent 10,000-tick reference computation is not a browser
// operation. Keep its own bounded fixture budget so it cannot consume the
// unchanged 60-second native UI budget (CI WebKit trace: ~8s in the oracle).
const historyTest=test.extend({
  expectedHistory:[async({},use)=>{
    const expected=createWorld(fixedNow);expected.settings.adoptionMode='auto';
    advanceTicks(expected,10000);
    await use(expected);
  },{timeout:30000}],
});
// Ten real QA advances and the subsequent inspection of hundreds of family
// members are two independent browser workloads. Keep 60 seconds for each,
// on the same page and the same actual persisted world; never synthesize the
// result or relax any lineage/RNG/read-back or normal-mode assertion.
const advancedHistoryTest=historyTest.extend({
  advancedHistory:[async({page,expectedHistory:expected},use)=>{
    await openGame(page, '?qa=1');
    await tab(page, 'settings');
    await page.locator('[data-adoption-mode="auto"]').click();await expect(page.locator('[data-adoption-mode="auto"]')).toHaveAttribute('aria-pressed','true');
    await page.locator('summary').filter({ hasText: '検証用' }).click();
    // Only the explicitly gated QA UI advances time. Each step still runs the actual engine.
    for (let i = 0; i < 10; i++) {
      await page.locator('[data-game-action="qa-step"]').click();
      // Read the actual persisted tick without copying the entire growing archive
      // through the browser protocol on every poll. The full world is still
      // read and validated once below, with all original lineage/RNG checks.
      await expect.poll(async () => await readWorld(page,{tickOnly:true})).toBe((i + 1) * 1000);
      if (i < 9) {
        const qaSummary = page.locator('summary').filter({ hasText: '検証用' });
        if (!(await qaSummary.evaluate(el => el.parentElement.open))) await qaSummary.click();
      }
    }
    const world = validateWorld(await readWorld(page));
    // The current engine archives detached identities instead of forcing every
    // active slot full. Compare the actual complete lineage to today's engine,
    // rather than the old hard-coded active roster/generation counts.
    expect(world.birds.length).toBe(expected.birds.length);
    expect(world.birds.length).toBeLessThanOrEqual(LIMITS.birds);
    const lineage=w=>allBirds(w).map(b=>({id:b.id,name:b.name,parents:b.parents,generation:b.generation}));
    expect(lineage(world)).toEqual(lineage(expected));
    expect(world.seed).toBe(expected.seed);
    expect(Math.max(...allBirds(world).map(b=>b.generation))).toBeGreaterThanOrEqual(1);
    expect(world.archive.length).toBe(expected.archive.length);
    expect(world.archive.length).toBeGreaterThan(0);
    expect(world.birds.filter(b => b.home === 'resident').length).toBeLessThanOrEqual(LIMITS.residents);
    expect(world.birds.filter(b => b.home === 'visitor').length).toBeLessThanOrEqual(LIMITS.visitors);
    expect(world.events.length).toBeLessThanOrEqual(LIMITS.events);
    await use(world);
  },{timeout:60000}],
});
advancedHistoryTest('verification control matches autonomous engine generations, bounded roster, and archived family history', async ({ page, advancedHistory:world }, testInfo) => {
  test.setTimeout(60000);
  await tab(page, 'family');
  await expect(page.locator('.game-family-node.is-focus')).toHaveCount(1);
  await expect(page.locator('.game-family-legend')).toContainText('親子');
  await page.locator('[data-game-details="family-text"] > summary').click();
  await expect(page.locator('[data-game-details="family-text"] li')).toHaveCount(allBirds(world).length);
  // The current roster includes stage and relationships, while the identity
  // remains the full strong name. Verify every required field, not the concatenation.
  const familyRows=allBirds(world),nameOf=id=>familyRows.find(b=>b.id===id)?.name||'文鳥';
  const colorLabels={white:'白文鳥',sakura:'桜文鳥',cinnamon:'シナモン',silver:'シルバー'};
  expect(await page.locator('[data-game-details="family-text"] [data-family-focus]').evaluateAll(es=>es.map(e=>[e.dataset.familyFocus,e.querySelector('strong')?.textContent,e.querySelector('small')?.textContent,e.querySelector('span')?.textContent]))).toEqual(familyRows.map(b=>[b.id,b.name,colorLabels[b.color]+'・'+STAGES[b.stage],(b.parents.length?'親 '+b.parents.map(nameOf).join(' と '):'庭の外から来た文鳥')+(b.partner?'／つがい '+nameOf(b.partner):'')]));
  await tab(page, 'roster');
  await expect(page.locator('.game-roster [data-game-select]')).toHaveCount(allBirds(world).length);
  await tab(page, 'diary');
  await page.locator('.game-full-diary > summary').click();await expect(page.locator('.game-full-diary .game-diary > li')).toHaveCount(new Set([...world.journal,...world.events].map(e=>e.id)).size);
  if (testInfo.project.name === 'chrome') {
    await tab(page, 'garden');
    for (const width of [375, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      await testInfo.attach(`game-populated-${width}`, { body: await page.locator('#game-root').screenshot({ animations: 'disabled' }), contentType: 'image/png' });
    }
  }
  await page.goto('game/');
  await tab(page, 'settings');
  await expect(page.locator('[data-game-action="qa-step"]')).toHaveCount(0);
});

test('rename persists and conversations use needs, personality and memory', async ({ page }) => {
  const seeded = createWorld(fixedNow);
  advanceTicks(seeded, 10);
  seeded.birds[0].needs.energy = 10;
  seeded.birds[0].mood = 50;
  await seedWorld(page, seeded);
  await openGame(page);
  await tab(page, 'profile');
  await page.locator('#game-name').fill('しらたま');
  await page.locator('[data-game-form="rename"] button[type="submit"]').click();
  await expect(page.locator('.game-profile-heading h3')).toHaveText('しらたま');
  await openTalk(page);
  await page.locator('[data-game-talk="あそぼう"]').click();
  await expect(page.locator('.game-reply')).toContainText('しらたま');
  await expect(page.locator('.game-reply')).toContainText('休みたい');
  await page.locator('[data-game-talk="おやすみ"]').click();
  await expect.poll(async () => (await readWorld(page)).birds[0].action.kind).toBe('rest');
  const afterRest = await readWorld(page);
  expect(afterRest.birds[0].needs.energy).toBe(50);
  expect(afterRest.birds[0].memories.at(-1).kind).toBe('user-rest');
  await page.locator('#game-words').fill('未対応のむずかしい質問');
  await page.locator('[data-game-form="talk"] button').click();
  await expect(page.locator('.game-reply')).toContainText('まだわからない');
  await page.reload();
  await tab(page,'profile');
  await expect(page.locator('.game-profile-heading h3')).toHaveText('しらたま');
  await tab(page, 'diary');
  await page.locator('.game-full-diary > summary').click();await expect(page.locator('.game-full-diary .game-diary')).toContainText('しらたま');
  const restored = validateWorld(await readWorld(page));
  expect(restored.birds[0].id).toBe('b1');
  expect(restored.birds[0].name).toBe('しらたま');
});

test('rapid repeated conversations commit once and stay attached to the originally selected bird', async ({ page }) => {
  const seeded = createWorld(fixedNow);
  seeded.birds[0].needs.energy=60;
  advanceTicks(seeded, 10);
  seeded.birds[0].mood = 50;
  await seedWorld(page, seeded);
  await openGame(page);
  await openTalk(page);
  // Two activations before the first durable write must not double-award care. Subsequent modal
  // dismissal and navigation use real user actions, never hidden/forced clicks.
  await page.locator('[data-game-talk="あそぼう"]').evaluate(play=>{play.click();play.click();});
  await closeBird(page);await tab(page,'roster');
  await page.locator('.game-roster [data-game-select="b2"]').click();
  await openTalk(page);await page.locator('[data-game-talk="おやすみ"]').click();
  await expect.poll(async () => (await readWorld(page)).birds[0].memories.filter(m => m.kind === 'user-play').length).toBe(1);
  await expect.poll(async () => (await readWorld(page)).birds.find(b => b.id === 'b2').memories.at(-1).kind).toBe('user-rest');
  const world = validateWorld(await readWorld(page));
  expect(world.birds[0].memories.at(-1).kind).toBe('user-play');
  expect(world.birds.find(b => b.id === 'b2').action.kind).toBe('rest');
});

test('save download imports back exactly; malformed files do not replace the current world', async ({ page }) => {
  const seeded = createWorld(fixedNow);
  seeded.settings.adoptionMode='auto';advanceTicks(seeded, 300);
  await seedWorld(page, seeded);
  await openGame(page);
  await tab(page, 'settings');
  await openManagement(page);const downloaded = page.waitForEvent('download');
  await page.locator('[data-game-action="export"]').click();
  const exportedText = await readDownload(await downloaded);
  const exported = validateWorld(JSON.parse(exportedText));
  expect(exported.tick).toBe(300);
  expect(exported.version).toBe(SAVE_VERSION);
  await tab(page, 'profile');
  await page.locator('#game-name').fill('あとから変えた名前');
  await page.locator('[data-game-form="rename"] button[type="submit"]').click();
  await expect.poll(async () => (await readWorld(page)).birds[0].name).toBe('あとから変えた名前');
  await tab(page, 'settings');
  await openManagement(page);page.once('dialog', dialog => dialog.accept());
  await page.locator('#game-import').setInputFiles({ name: 'my-garden.json', mimeType: 'application/json', buffer: Buffer.from(exportedText) });
  await expect(page.locator('.game-message')).toContainText('復元しました');
  let restored = validateWorld(await readWorld(page));
  expect(restored.birds).toEqual(exported.birds);
  expect(restored.events).toEqual(exported.events);
  expect(restored.tick).toBe(exported.tick);
  const beforeBad = JSON.stringify(restored);
  await page.locator('#game-import').setInputFiles({ name: 'broken.json', mimeType: 'application/json', buffer: Buffer.from('{not JSON') });
  await expect(page.locator('.game-message')).toContainText('今の保存はそのまま');
  expect(JSON.stringify(await readWorld(page))).toBe(beforeBad);
  const invalid = structuredClone(exported);
  invalid.birds[0].parents = ['b1', 'b2'];
  await page.locator('#game-import').setInputFiles({ name: 'invalid-family.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(invalid)) });
  await expect(page.locator('.game-message')).toContainText('今の保存はそのまま');
  expect(JSON.stringify(await readWorld(page))).toBe(beforeBad);
  await page.reload();
  restored = validateWorld(await readWorld(page));
  expect(restored.birds[0].name).toBe(exported.birds[0].name);
});

test('simultaneous tabs serialize catch-up, hatch once, and preserve both users edits', async ({ page, context }) => {
  const seeded = createWorld(fixedNow - 1000 * TICK_MS);
  seeded.settings.adoptionMode='auto';
  while (!seeded.birds.some(b => b.stage === 'egg') && seeded.tick < 500) advanceTicks(seeded, 1);
  const egg = seeded.birds.find(b => b.stage === 'egg');
  expect(egg).toBeTruthy();
  expect(egg.growthPace).toBe('relaxed');
  const behind = 336;
  seeded.lastUpdated = fixedNow - behind * TICK_MS;
  const expected = structuredClone(seeded);
  advanceTo(expected, fixedNow);
  await seedWorld(page, seeded, seeded.lastUpdated);
  const other = await context.newPage();
  await Promise.all([openGame(page), openGame(other)]);
  await expect.poll(async () => (await readWorld(page)).tick).toBe(expected.tick);
  let actual = validateWorld(await readWorld(page));
  expect(actual.birds).toEqual(expected.birds);
  expect(actual.events.filter(e => e.kind === 'hatch' && e.ids[0] === egg.id)).toHaveLength(1);
  await Promise.all([openSceneControls(page),openSceneControls(other)]);
  await Promise.all([tab(page, 'profile'), tab(other, 'roster')]);
  await other.locator('.game-roster [data-game-select="b2"]').click();
  await page.locator('#game-name').fill('一つ目のタブ');
  await other.locator('#game-name').fill('二つ目のタブ');
  await Promise.all([
    page.locator('[data-game-form="rename"] button[type="submit"]').click(),
    other.locator('[data-game-form="rename"] button[type="submit"]').click()
  ]);
  await expect.poll(async () => (await readWorld(page)).birds.find(b => b.id === 'b1').name).toBe('一つ目のタブ');
  await expect.poll(async () => (await readWorld(other)).birds.find(b => b.id === 'b2').name).toBe('二つ目のタブ');
  actual = validateWorld(await readWorld(page));
  expect(actual.tick).toBe(expected.tick);
  expect(actual.events.filter(e => e.kind === 'hatch' && e.ids[0] === egg.id)).toHaveLength(1);
  expect(actual.revision).toBeGreaterThanOrEqual(expected.revision + 4);
  await other.close();
});

test('a held native submit survives a peer update and the next background poll', async ({ page, context }) => {
  const seeded=createWorld(fixedNow);advanceTicks(seeded,1);seeded.paused=true;
  await seedWorld(page,seeded);const other=await context.newPage();
  await Promise.all([openGame(page),openGame(other)]);
  await Promise.all([tab(page,'profile'),tab(other,'roster')]);
  await other.locator('.game-roster [data-game-select="b2"]').click();
  await page.locator('#game-name').fill('押したままの保存');
  const submit=page.locator('[data-game-form="rename"] button[type="submit"]');
  await submit.scrollIntoViewIfNeeded();
  await submit.evaluate(button=>{window.__heldGameSubmit=button;});
  const box=await submit.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
  await other.locator('#game-name').fill('同時に更新した仲間');
  await other.locator('[data-game-form="rename"] button[type="submit"]').click();
  await expect.poll(async()=>(await readWorld(page)).birds.find(b=>b.id==='b2').name).toBe('同時に更新した仲間');
  // Explicitly span the application's 3-second background polling interval
  // while the pointer remains down, not a timing guess for page readiness.
  await page.waitForTimeout(3200);
  expect(await page.evaluate(()=>window.__heldGameSubmit.isConnected)).toBe(true);
  await page.mouse.up();
  await expect.poll(async()=>(await readWorld(page)).birds.find(b=>b.id==='b1').name).toBe('押したままの保存');
  expect((await readWorld(page)).birds.find(b=>b.id==='b2').name).toBe('同時に更新した仲間');
  await submit.focus();
  await tab(other,'roster');await other.locator('.game-roster [data-game-select="b1"]').click();
  await other.locator('#game-name').fill('保存のあとも更新');
  await other.locator('[data-game-form="rename"] button[type="submit"]').click();
  await expect(page.locator('.game-profile-heading h3')).toHaveText('保存のあとも更新');
  await expect(page.locator('#game-name')).toHaveValue('保存のあとも更新');
  await other.close();
});

test('pause survives reload, ignores elapsed absence, and resumes without catch-up', async ({ page }) => {
  await openGame(page);
  await page.locator('.game-status [data-game-action="pause"]').click();
  await expect(page.locator('.game-status')).toContainText('おやすみ中');
  const paused = await readWorld(page);
  expect(paused.paused).toBe(true);
  await seedWorld(page, paused, fixedNow - 100000 * TICK_MS);
  await openGame(page);
  await expect(page.locator('.game-status')).toContainText('おやすみ中');
  expect((await readWorld(page)).tick).toBe(paused.tick);
  await page.locator('.game-status [data-game-action="pause"]').click();
  await expect(page.locator('.game-status')).toContainText('のんびり進行中');
  await page.reload();
  await expect(page.locator('#game-root .game-app')).toBeVisible();
  await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
  const resumed = validateWorld(await readWorld(page));
  expect(resumed.paused).toBe(false);
  expect(resumed.tick).toBe(paused.tick);
  expect(resumed.lastUpdated).toBe(fixedNow);
});

test('family card hands real game names and family composition into the art studio', async ({ page },info) => {
  const seeded = createWorld(fixedNow);
  seeded.settings.adoptionMode='auto';advanceTicks(seeded, 300);
  const child = seeded.birds.find(b => b.parents.length === 2);
  expect(child).toBeTruthy();
  child.name = 'わかばの記念';child.naming=manualNaming(child.name);validateWorld(seeded);
  await seedWorld(page, seeded);
  await openGame(page);
  await tab(page, 'family');
  await page.locator('[data-game-details="family-text"] > summary').click();
  await page.locator(`[data-game-details="family-text"] [data-family-focus="${child.id}"]`).click();
  await page.locator('[data-game-details="family-text"] > summary').click();
  await expect(page.locator(`.game-family-node.is-focus[data-family-focus="${child.id}"]`)).toBeVisible();
  for(const id of child.parents)await expect(page.locator(`.game-family-node[data-family-focus="${id}"]`)).toBeVisible();
  expect(await page.locator('.family-edge-blood').count()).toBeGreaterThan(0);
  await page.setViewportSize({width:390,height:900});
  if(info.project.name==='chrome')await info.attach('gem-family-390',{body:await page.locator('.game-family-tree').screenshot({animations:'disabled'}),contentType:'image/png'});
  await page.locator(`[data-game-art="${child.id}"]`).click();
  await expect(page).toHaveURL(/\/buncho-ureshi\/studio\/$/);
  await expect(page.locator('[data-studio="canvas"]')).toBeVisible();
  await expect(page.locator('[data-studio="title"]')).toHaveValue('わかばの記念の家族');
  const layers = page.locator('[data-studio="layers"]');
  await expect(layers).toContainText('わかばの記念');
  for (const id of child.parents) await expect(layers).toContainText(seeded.birds.find(b => b.id === id).name);
  await page.goBack();
  await expect(page.locator('#game-root .game-app')).toBeVisible();
  await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
  expect((await readWorld(page)).birds.find(b => b.id === child.id).name).toBe('わかばの記念');
});

test('rapid navigation and Back clean up a pending async game mount without orphan timers', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    window.__gameTestIntervals = new Map();
    const set = window.setInterval.bind(window), clear = window.clearInterval.bind(window);
    window.setInterval = (fn, delay, ...args) => { const id = set(fn, delay, ...args); window.__gameTestIntervals.set(id, delay); return id; };
    window.clearInterval = id => { window.__gameTestIntervals.delete(id); return clear(id); };
  });
  await page.goto('encyclopedia/');
  for (let i = 0; i < 4; i++) {
    await page.locator('.desktop-nav [data-nav="game/"]').click();
    // Real browser Back immediately abandons the game route, including a mount
    // that may still be awaiting IndexedDB; no hidden background link is forced.
    // The game and site are separate documents. WebKit can cancel the old
    // document's load event during native history navigation; require the
    // actual history entries to commit, then check the real destination DOM.
    await expect(page).toHaveURL(/\/game\/$/);
    await page.goBack({waitUntil:'commit'});
    await expect(page).toHaveURL(/\/encyclopedia\/$/);
    await expect(page.locator('.desktop-nav [data-nav="game/"]')).toBeVisible();
    await expect(page.locator('#game-root')).toHaveCount(0);
    await expect.poll(async () => page.evaluate(() => [...window.__gameTestIntervals.values()].filter(delay => delay === 3000).length)).toBe(0);
  }
  await page.goForward({waitUntil:'commit'});
  await expect(page).toHaveURL(/\/game\/$/);
  await expect(page.locator('#game-root .game-app')).toBeVisible();
  await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
  await expect.poll(async () => page.evaluate(() => [...window.__gameTestIntervals.values()].filter(delay => delay === 3000).length)).toBe(1);
  await page.locator('.game-world-exit').click();
  await expect(page).toHaveURL(/\/encyclopedia\/$/);
  await expect(page.locator('#game-root')).toHaveCount(0);
  await expect.poll(async () => page.evaluate(() => [...window.__gameTestIntervals.values()].filter(delay => delay === 3000).length)).toBe(0);
  expect(errors).toEqual([]);
});


test('controlled native Back while real IndexedDB game open is pending, then Forward',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  window.__gameTestIntervals=new Map();
  const set=window.setInterval.bind(window),clear=window.clearInterval.bind(window);
  window.setInterval=(fn,delay,...args)=>{const id=set(fn,delay,...args);window.__gameTestIntervals.set(id,delay);return id;};
  window.clearInterval=id=>{window.__gameTestIntervals.delete(id);return clear(id);};
  if(!location.pathname.endsWith('/game/')||sessionStorage.getItem('qa-hold-game-open')!=='yes')return;
  const original=indexedDB.open.bind(indexedDB);
  indexedDB.open=(name,...args)=>{
   const req=original(name,...args);
   if(name!=='buncho-ureshi-garden-v1')return req;
   Object.defineProperty(req,'onsuccess',{configurable:true,set(fn){
    req.addEventListener('success',ev=>{
     if(sessionStorage.getItem('qa-hold-game-open')!=='yes'){fn.call(req,ev);return;}
     window.__gameOpenPending=true;
     const release=()=>{if(!window.__gameOpenPending)return;window.__gameOpenPending=false;fn.call(req,ev);};
     window.addEventListener('pageshow',()=>{if(sessionStorage.getItem('qa-hold-game-open')!=='yes')release();});
    },{once:true});
   }});
   return req;
  };
 });
 const activePolls=()=>page.evaluate(()=>[...window.__gameTestIntervals.values()].filter(delay=>delay===3000).length);
 await page.goto('encyclopedia/');
 await expect(page.locator('.desktop-nav [data-nav="game/"]')).toBeVisible();
 for(let i=0;i<4;i++){
  await page.evaluate(()=>sessionStorage.setItem('qa-hold-game-open','yes'));
  await page.locator('.desktop-nav [data-nav="game/"]').click();
  await expect(page).toHaveURL(/\/game\/$/);
  await expect(page.locator('.game-loading')).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>window.__gameOpenPending===true)).toBe(true);
  await expect.poll(activePolls).toBe(0);
  // Native Back is deliberately issued only after the real pending mount has
  // been witnessed, rather than before the cross-document navigation commits.
  await page.goBack({waitUntil:'commit'});
  await expect(page).toHaveURL(/\/encyclopedia\/$/);
  await expect(page.locator('.desktop-nav [data-nav="game/"]')).toBeVisible();
  await expect(page.locator('#game-root')).toHaveCount(0);
  await expect.poll(activePolls).toBe(0);
 }
 await page.evaluate(()=>sessionStorage.removeItem('qa-hold-game-open'));
 await page.goForward({waitUntil:'commit'});
 await expect(page).toHaveURL(/\/game\/$/);
 await expect(page.locator('#game-root .game-app')).toBeVisible();
 await expect(page.locator('body')).toHaveAttribute('data-game-intro','done');
 await expect.poll(activePolls).toBe(1);
 await page.locator('.game-world-exit').click();
 await expect(page).toHaveURL(/\/encyclopedia\/$/);
 await expect(page.locator('#game-root')).toHaveCount(0);
 await expect.poll(activePolls).toBe(0);
 expect(errors).toEqual([]);
});


function gardenVisualFixture(count) {
  const world = createWorld(fixedNow);
  while (world.birds.length < count) createBird(world, { home: 'resident' });
  if (count > 1) {
    const actionKinds = ['rest', 'eat', 'bath', 'explore', 'talk', 'play', 'nest', 'visit'];
    world.birds.forEach((bird, i) => {
      bird.name = 'あいうえおかきくけこさしすせそ' + i;bird.naming=manualNaming(bird.name);
      bird.action = { kind: actionKinds[i % actionKinds.length], target: null, startedTick: world.tick };
    });
    for (let i = 0; i < world.birds.length; i += 2) {
      world.events.push({ id: `e${world.nextEvent++}`, kind: 'play', ids: [world.birds[i].id, world.birds[i + 1].id], condition: '表示確認のためのゲーム内交流', result: '双方が一緒に遊んだ', data: {}, tick: world.tick, at: world.epoch + world.tick * TICK_MS });
    }
  }
  return validateWorld(world);
}

// The rejected grid is gone. Pixel review remains separate from these DOM gates:
// decode assets, preserve their native ratio, keep contact planes bounded, and
// ensure every name remains reachable without blanket floating scene labels.
for (const residents of [1, 10]) test(`${residents === 1 ? 'initial one-bird' : 'populated ten-bird'} illustrated cage field is bounded, proportional and accessible`, async ({ page }, testInfo) => {
  test.setTimeout(180000);
  const seeded = gardenVisualFixture(residents);
  // Test the resting layout, not an autonomous movement at a random frame.
  seeded.paused=true;
  await seedWorld(page, seeded);
  await openGame(page);
  await expect(page.locator('.game-room-bird')).toHaveCount(residents);
  await expect(page.locator('.game-scene-caption')).toHaveCount(1);
  await expect(page.locator('#game-scene-resident')).toHaveCount(0);
  for(const b of seeded.birds){await chooseBird(page,b.id);await expect(page.locator('.game-bird-carousel-face')).toContainText(b.name);await expect(page.locator('.game-bird-carousel-face')).toContainText(`${{white:'白文鳥',sakura:'桜文鳥',silver:'シルバー',cinnamon:'シナモン'}[b.color]}・成鳥`);}
  await expect(page.locator('.game-room-bird .game-bubble, .game-room-bird .game-bird-label, .game-room-bird .game-sprite svg')).toHaveCount(0);
  await expect(page.locator('.game-room-bird > .game-home-role > svg')).toHaveCount(residents);
  await expect(page.locator('.game-furnishing')).toHaveCount(9);
  for (const width of [320, 375, 390, 768, 1440]) for (const orientation of ['portrait', 'landscape']) {
    const height = orientation === 'portrait' ? Math.max(800, Math.round(width * 1.25)) : Math.max(240, Math.round(width * .65));
    await page.setViewportSize({ width, height });
    const compact=height<=500;
    await expect(page.locator('.game-room')).toHaveAttribute('data-compact',String(compact));
    await expect(page.locator('.game-room-bird')).toHaveCount(compact?1:residents);
    await decodeScene(page);
    await expect.poll(() => page.locator('.game-room img').evaluateAll(images=>images.every(img=>img.complete&&img.naturalWidth>0))).toBe(true);
    // The reviewed crowded-phone layout has two perches of four and
    // a two-bird floor rail. Derive the expected contacts independently
    // of the rendered styles, retaining the original 2px anchor tolerance.
    const packedRail=residents===10&&width<=400&&orientation==='portrait';
    if(packedRail)await expect(page.locator('.game-room')).toHaveAttribute('data-portrait-packing','rail');
    const expectedPositions=packedRail?Object.fromEntries(seeded.birds.map((b,i)=>{
      const row=Math.floor(i/4),count=row===2?2:4,col=i%4;
      return [b.id,{x:.025+.95*(col+.5)/count,y:[.371,.552,.79][row]}];
    })):compact?Object.fromEntries(seeded.birds.map(b=>[b.id,{...fieldPositions([b],width<=600?'tall':'wide','home').get(b.id),x:.5}])):Object.fromEntries(fieldPositions(seeded.birds,width<=600?'tall':'wide','home'));
    const assertGeometry=async()=>{await expect.poll(() => page.evaluate(({ residents, viewportWidth, compact, expectedPositions, assetGeometry }) => {
      const roomElement=document.querySelector('.game-room'),room=roomElement.getBoundingClientRect(),errors=[];
      const tall=viewportWidth<=600,ratio=tall?.75:1.6,stage=document.querySelector('.game-main').getBoundingClientRect(),dock=document.querySelector('.game-bottom-dock').getBoundingClientRect();
      if(room.height<=0||room.top>stage.top+1||room.bottom<stage.bottom-1)errors.push('full-bleed habitat does not cover stage height');
      if(Math.abs(room.width/room.height-ratio)>.01)errors.push('habitat aspect ratio changed');
      if(room.left>stage.left+1||room.right<stage.right-1)errors.push('full-bleed habitat does not cover stage width');
      if(getComputedStyle(document.querySelector('.game-main')).overflow!=='hidden')errors.push('background crop not contained by stage');
      const inside=r=>r.left>=room.left-1&&r.right<=room.right+1&&r.top>=room.top-1&&r.bottom<=room.bottom+1;
      const birds=[...roomElement.querySelectorAll('.game-room-bird')],planes=[];
      if(compact&&(birds.length!==1||birds[0]?.dataset.birdId!==document.querySelector('.game-bird-carousel-face').dataset.birdId))errors.push('short-height scene must show the selected bird only');
      for(const bird of birds){
        const r=bird.getBoundingClientRect(),sprite=bird.querySelector('.game-sprite'),plane=sprite?.getBoundingClientRect(),img=sprite?.querySelector('img');
        if(bird.tagName!=='BUTTON'||r.width<44||r.height<44)errors.push(`${bird.dataset.birdId} adult target below 44px: ${r.width} × ${r.height}`);
        if(!inside(r)||!plane||!inside(plane))errors.push(`${bird.dataset.birdId} contact plane outside scene`);
        if(r.left<stage.left-1||r.right>stage.right+1||r.top<stage.top-1||r.bottom>stage.bottom+1)errors.push(`${bird.dataset.birdId} target outside visible stage`);
        if(plane&&(plane.width<(compact||residents===1?64:44)||Math.abs(plane.width/plane.height-.85)>.01))errors.push(`${bird.dataset.birdId} contact plane too small or stretched: ${plane.width} × ${plane.height}`);
        if(!img?.complete||!img.naturalWidth)errors.push(`${bird.dataset.birdId} image not decoded`);
        else {const drawn=img.getBoundingClientRect();if(Math.abs(drawn.width/drawn.height-img.naturalWidth/img.naturalHeight)>.01)errors.push(`${bird.dataset.birdId} image is stretched`);}
        if(plane){
          const crop=sprite.querySelector('.game-pose-window');if(crop){const v=crop.getBoundingClientRect();if(getComputedStyle(crop).overflow!=='hidden'||v.left<room.left-1||v.right>room.right+1||v.top<room.top-1||v.bottom>room.bottom+1)errors.push(`${bird.dataset.birdId} visible pose window exceeds habitat room`);}
          const expected=expectedPositions[bird.dataset.birdId],foot={x:plane.left+plane.width*.54,y:plane.top+plane.height*.975};
          // The source art fills and is cropped by the fixed stage. The horizontal
          // adult contact is placed in the visible stage; its y remains on the art.
          const anchor={x:stage.left+stage.width*expected.x,y:room.top+room.height*expected.y};
          if(Math.abs(foot.x-anchor.x)>2||Math.abs(foot.y-anchor.y)>2)errors.push(`${bird.dataset.birdId} feet miss its reviewed habitat anchor`);
          if(img?.naturalWidth){const drawn=img.getBoundingClientRect(),source=assetGeometry[sprite.dataset.asset],sourceFoot=sprite.dataset.pose?source.poses[sprite.dataset.pose].foot:[source.footX,source.footY];
            const imageFoot={x:drawn.left+sourceFoot[0]/source.width*drawn.width,y:drawn.top+sourceFoot[1]/source.height*drawn.height};
            if(Math.abs(imageFoot.x-foot.x)>1||Math.abs(imageFoot.y-foot.y)>1)errors.push(`${bird.dataset.birdId} native image contact is miscalibrated`);
          }
          planes.push({id:bird.dataset.birdId,rect:plane});
        }
      }
      for(let i=0;i<planes.length;i++)for(let j=i+1;j<planes.length;j++){
        const a=planes[i],b=planes[j],x=Math.min(a.rect.right,b.rect.right)-Math.max(a.rect.left,b.rect.left),y=Math.min(a.rect.bottom,b.rect.bottom)-Math.max(a.rect.top,b.rect.top);
        if(x>1&&y>1)errors.push(`${a.id} overlaps ${b.id}`);
      }
      const habitat=roomElement.querySelector('.game-habitat img');
      const art=habitat.getBoundingClientRect();
      if(Math.abs(art.width/art.height-habitat.naturalWidth/habitat.naturalHeight)>.01)errors.push('background image is stretched');
      if(art.left>stage.left+1||art.right<stage.right-1||art.top>stage.top+1||art.bottom<stage.bottom-1)errors.push('background does not cover visible stage');
      if(!habitat.currentSrc.endsWith(tall?'field-home-tall.webp':'field-home-wide.webp'))errors.push('wrong responsive habitat asset');
      if(getComputedStyle(roomElement).display==='grid')errors.push('rejected grid returned');
      if(document.documentElement.scrollWidth>innerWidth+1)errors.push('document overflow');
      return errors;
    },{residents,viewportWidth:width,compact,expectedPositions,assetGeometry:ALL_SPRITE_ASSETS}),{message:`${residents} birds, ${width}px ${orientation}: decoded, bounded, proportional scene`}).toEqual([]);};
    await assertGeometry();
    if(compact){
      // Every saved bird remains reachable through actual 44px controls even
      // when the narrow/short scene intentionally displays only one bird.
      for(const b of seeded.birds){
        await chooseBird(page,b.id);await decodeScene(page);
        await expect(page.locator('.game-room-bird')).toHaveAttribute('data-bird-id',b.id);
        await expect(page.locator('.game-bird-carousel-face strong')).toHaveText(b.name);
        await assertGeometry();
      }
      const next=page.locator('.game-bird-carousel [data-bird-step="1"]');
      for(const direction of [-1,1]){
        const control=page.locator(`.game-bird-carousel [data-bird-step="${direction}"]`);
        expect(await control.evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.width>=44&&r.height>=44&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&(hit===el||el.contains(hit));})).toBe(true);
      }
      if(residents>1){await next.focus();await page.keyboard.press('Enter');await expect(page.locator('.game-room-bird')).toHaveAttribute('data-bird-id',seeded.birds[0].id);await assertGeometry();}
      if(testInfo.project.name==='chrome')await testInfo.attach(`game-short-${residents}-birds-${width}x${height}`,{body:await page.screenshot({animations:'disabled'}),contentType:'image/png'});
    }
    if(testInfo.project.name==='chrome'&&[320,375,1440].includes(width)&&orientation==='portrait')await testInfo.attach(`game-field-${residents}-birds-${width}`,{body:await page.locator('.game-room').screenshot({animations:'disabled'}),contentType:'image/png'});
  }
  for(const bird of seeded.birds){
    await page.locator(`.game-room-bird[data-game-select="${bird.id}"]`).click();
    await expect(page.locator('.game-room')).toBeVisible();
    await expect(page.locator('.game-scene-caption strong')).toHaveText(bird.name);
    await expect(page.locator('#game-sheet-title')).toHaveText(bird.name);
    await expect(page.locator('.game-bird-carousel-face')).toHaveAttribute('data-bird-id',bird.id);
    await closeBird(page);
    await expect(page.locator(`.game-room-bird[data-game-select="${bird.id}"]`)).toBeFocused();
  }
});

test('all color stages decode and nest-bound young remain reachable through the full-name carousel',async({page},testInfo)=>{
  const world=createWorld(fixedNow),colors=['white','sakura','cinnamon','silver'];
  while(world.birds.length<10)createBird(world,{home:'resident'});
  world.birds.forEach((b,i)=>{b.color=colors[i%4];b.stage=i<4?'adult':i<8?'juvenile':i===8?'chick':'egg';b.name=`表示確認${i+1}`;b.naming=manualNaming(b.name);});
  world.paused=true;validateWorld(world);
  await seedWorld(page,world);await openGame(page);
  await expect(page.locator('.game-room-bird')).toHaveCount(10);
  await expect(page.locator('.game-room-bird.game-nestling')).toHaveCount(2);
  await expect(page.locator('.game-room-bird.game-nestling button')).toHaveCount(0);
  await expect(page.locator('#game-scene-resident')).toHaveCount(0);await expect(page.locator('.game-bird-carousel .game-bird-switch')).toContainText('/ 10');
  await expect.poll(()=>page.locator('.game-room img').evaluateAll(images=>images.every(i=>i.complete&&i.naturalWidth>0))).toBe(true);
  const expected=world.birds.map(b=>gameSpriteGeometry(b.color,b.stage).asset);
  expect(await page.locator('.game-room-bird .game-sprite').evaluateAll(nodes=>nodes.map(n=>n.dataset.asset))).toEqual(expected);
  const sources=await page.locator('.game-room-bird img').evaluateAll(nodes=>nodes.map(n=>new URL(n.currentSrc).pathname.split('/').at(-1)));
  expect(sources).toEqual(expected.map(asset=>`${asset==='chick'?'home-chick-dehalo-v1':asset}.${asset==='egg'?'svg':'webp'}`));
  const dimensions=await page.locator('.game-room-bird img').evaluateAll(nodes=>nodes.map(n=>[n.naturalWidth,n.naturalHeight]));
  expect(dimensions).toEqual(expected.map(asset=>[ALL_SPRITE_ASSETS[asset].width,ALL_SPRITE_ASSETS[asset].height]));
  for(const b of world.birds){
    await chooseBird(page,b.id);
    await expect(page.locator('.game-scene-caption strong')).toHaveText(b.name);
    await openBird(page);await expect(page.locator('#game-sheet-title')).toHaveText(b.name);
    if(['egg','chick'].includes(b.stage)){
      await expect(page.locator('.game-bird-sheet [data-game-care],.game-bird-sheet [data-game-talk]')).toHaveCount(0);
      await expect(page.locator('.game-nest-watch-art .game-sprite')).toHaveAttribute('data-stage',b.stage);
      await expect(page.locator('.game-bird-sheet [data-game-panel="profile"]')).toBeEnabled();
      await expect(page.locator('.game-bird-sheet [data-game-panel="family"]')).toBeEnabled();
    }
    await closeBird(page);
  }
  for(const [width,height] of [[320,568],[375,667],[375,1000],[430,880],[1440,1000]]){
    await page.setViewportSize({width,height});
    await decodeScene(page);
    await expect.poll(()=>page.locator('.game-habitat img').evaluate(i=>i.complete&&i.naturalWidth>0)).toBe(true);
    const errors=await page.locator('.game-room').evaluate((roomElement,assets)=>{
      const room=roomElement.getBoundingClientRect(),errors=[],planes=[];
      for(const bird of roomElement.querySelectorAll('.game-room-bird')){
        const sprite=bird.querySelector('.game-sprite'),r=sprite.getBoundingClientRect(),img=sprite.querySelector('img'),drawn=img.getBoundingClientRect(),source=assets[sprite.dataset.asset],sourceFoot=sprite.dataset.pose?source.poses[sprite.dataset.pose].foot:[source.footX,source.footY];
        const crop=sprite.querySelector('.game-pose-window');if(crop){const v=crop.getBoundingClientRect();if(getComputedStyle(crop).overflow!=='hidden'||v.left<room.left-1||v.right>room.right+1||v.top<room.top-1||v.bottom>room.bottom+1)errors.push(`${bird.dataset.birdId} visible stage crop exceeds habitat room`);}
        if(r.left<room.left-1||r.right>room.right+1||r.top<room.top-1||r.bottom>room.bottom+1)errors.push(`${bird.dataset.birdId} out of bounds`);
        if(Math.abs(drawn.width/drawn.height-img.naturalWidth/img.naturalHeight)>.01)errors.push(`${bird.dataset.birdId} stage art stretched`);
        if(Math.abs(drawn.left+sourceFoot[0]/source.width*drawn.width-(r.left+r.width*.54))>1||Math.abs(drawn.top+sourceFoot[1]/source.height*drawn.height-(r.top+r.height*.975))>1)errors.push(`${bird.dataset.birdId} stage contact misaligned`);
        if(bird.classList.contains('game-nestling')&&(!bird.dataset.anchor.startsWith('nest-')||bird.tagName!=='SPAN'))errors.push('nestling leaves nest or becomes inaccessible tiny button');
        planes.push({id:bird.dataset.birdId,r});
      }
      for(let i=0;i<planes.length;i++)for(let j=i+1;j<planes.length;j++){const a=planes[i],b=planes[j];if(Math.min(a.r.right,b.r.right)-Math.max(a.r.left,b.r.left)>1&&Math.min(a.r.bottom,b.r.bottom)-Math.max(a.r.top,b.r.top)>1)errors.push(`${a.id} overlaps ${b.id} at ${innerWidth}px: ${JSON.stringify([a.r.toJSON(),b.r.toJSON()])}`);}
      return errors;
    },ALL_SPRITE_ASSETS);
    expect(errors).toEqual([]);
    if(testInfo.project.name==='chrome')await testInfo.attach(`game-field-mixed-stages-${width}`,{body:await page.locator('.game-room').screenshot({animations:'disabled'}),contentType:'image/png'});
  }
});

test('active social partners meet on nearby real anchors and mobile keeps one readable exchange',async({page},info)=>{
  const world=createWorld(fixedNow,842911);world.settings.adoptionMode='auto';advanceTicks(world,261);world.paused=true;validateWorld(world);
  const active=fieldBirds(world);
  const first=active.find(b=>['play','bath'].includes(b.action.kind)&&active.some(o=>o.id===b.action.target&&o.action.target===b.id&&o.action.kind===b.action.kind&&o.action.startedTick===b.action.startedTick));
  expect(first,'fixture must contain a current reciprocal social pair').toBeTruthy();
  const second=active.find(b=>b.id===first.action.target),pairIds=[first.id,second.id];
  expect(second.action.target).toBe(first.id);expect(second.action.kind).toBe(first.action.kind);expect(second.action.startedTick).toBe(first.action.startedTick);
  await seedWorld(page,world);await openGame(page);await chooseBird(page,first.id);
  for(const width of [320,375,1440]){
    await page.setViewportSize({width,height:1000});await decodeScene(page);
    await expect(page.locator('.game-scene-caption .game-bubble')).toBeVisible();
    await expect(page.locator('.game-scene-caption .game-bubble')).toHaveText('いっしょに♪');
    const geometry=await page.locator('.game-room').evaluate((room,pairIds)=>{
      const box=room.getBoundingClientRect(),point=id=>{const r=room.querySelector(`[data-bird-id="${id}"] .game-sprite`).getBoundingClientRect();return{x:r.left+r.width*.54,y:r.top+r.height*.975};},a=point(pairIds[0]),b=point(pairIds[1]),caption=room.closest('.game-main').querySelector(':scope > .game-scene-caption').getBoundingClientRect();
      return{distance:Math.hypot(a.x-b.x,a.y-b.y)/box.width,captionInside:caption.left>=0&&caption.top>=0&&caption.right<=innerWidth&&caption.bottom<=innerHeight,captionHeight:caption.height};
    },pairIds);
    expect(geometry.distance).toBeLessThan(.35);expect(geometry.captionInside).toBe(true);expect(geometry.captionHeight).toBeLessThan(60);
    if(info.project.name==='chrome'&&width!==320)await info.attach(`game-field-social-${width}`,{body:await page.locator('.game-room').screenshot({animations:'disabled'}),contentType:'image/png'});
  }
});


test('natural poses vary asynchronously while stable controls, drafts and save state remain untouched',async({page},info)=>{
  const world=gardenVisualFixture(10);world.birds.forEach(b=>{b.color='white';b.action={kind:'rest',target:null,startedTick:world.tick};});world.paused=false;world.settings.motion=true;
  await seedWorld(page,world);await page.setViewportSize({width:375,height:900});await openGame(page);await decodeScene(page);
  const poses=()=>page.locator('.game-room-bird .game-sprite').evaluateAll(nodes=>nodes.map(n=>n.dataset.pose));
  await expect.poll(async()=>new Set(await poses()).size,{timeout:14000,message:'ten independent natural poses eventually show three distinct frames'}).toBeGreaterThanOrEqual(3);const before=await poses();await expect(page.locator('.game-room-bird .game-sprite[data-color="white"]')).toHaveCount(10);
  const saveBefore=await readWorld(page);
  await openTalk(page);
  await page.locator('#game-words').fill('まだ書いているところ');
  await page.evaluate(()=>{window.__poseButtons=[...document.querySelectorAll('.game-room-bird')];window.__poseInput=document.querySelector('#game-words');window.__poseImages=[...document.querySelectorAll('.game-room-bird img')];});
  await expect.poll(poses,{timeout:14000,message:'independent quiet holds eventually change genuine anatomical frames'}).not.toEqual(before);
  expect(await page.evaluate(()=>window.__poseButtons.every((node,i)=>node===document.querySelectorAll('.game-room-bird')[i])&&window.__poseImages.every((node,i)=>node===document.querySelectorAll('.game-room-bird img')[i])&&window.__poseInput===document.querySelector('#game-words'))).toBe(true);
  await expect(page.locator('#game-words')).toHaveValue('まだ書いているところ');expect(await readWorld(page)).toEqual(saveBefore);
  const after=await poses();expect(after.some((pose,i)=>pose===before[i])).toBe(true);
  await closeBird(page);
  await info.attach('natural-unsynchronized-poses-375',{body:await page.locator('.game-room').screenshot(),contentType:'image/png'});
  await page.locator('[data-game-action="pause"]').first().click();const paused=await poses();await page.waitForTimeout(1800);expect(await poses()).toEqual(paused);
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('[data-game-action="pause"]').first().click();const reduced=await poses();await page.waitForTimeout(1800);expect(await poses()).toEqual(reduced);
  await page.locator('.game-world-exit').click();await expect(page.locator('#game-root')).toHaveCount(0);await page.waitForTimeout(700);
});

test('real left and right social frames face their partner, and feeding uses the peck frame',async({page},info)=>{
  const world=createWorld(fixedNow);createBird(world,{home:'resident',color:'sakura'});world.birds[0].action={kind:'play',target:world.birds[1].id,startedTick:world.tick};world.birds[1].action={kind:'play',target:world.birds[0].id,startedTick:world.tick};world.paused=true;
  await seedWorld(page,world);await openGame(page);
  for(const width of [320,375,1440]){
    await page.setViewportSize({width,height:1000});await decodeScene(page);
    await expect.poll(()=>page.locator('.game-room-bird').evaluateAll(nodes=>{const pairs=nodes.map(n=>({x:n.getBoundingClientRect().x,pose:n.querySelector('.game-sprite').dataset.pose})).sort((a,b)=>a.x-b.x);return pairs.map(p=>p.pose);})).toEqual(['right','left']);
    if(info.project.name==='chrome')await info.attach(`natural-pair-facing-${width}`,{body:await page.locator('.game-room').screenshot(),contentType:'image/png'});
  }
  world.birds[0].action={kind:'eat',target:null,startedTick:world.tick};world.birds[1].action={kind:'rest',target:null,startedTick:world.tick};world.paused=false;await seedWorld(page,world);await openGame(page);
  await expect.poll(()=>page.locator(`.game-room [data-bird-id="${world.birds[0].id}"] .game-sprite`).getAttribute('data-pose'),{timeout:14000}).toBe('peck');
});

test('a lone juvenile silver feeding sideways remains fully inside the natural habitat',async({page},info)=>{
 const world=createWorld(fixedNow);world.paused=true;Object.assign(world.birds[0],{color:'silver',stage:'juvenile',action:{kind:'eat',target:null,startedTick:world.tick}});
 await seedWorld(page,world);await openGame(page);
 for(const width of [320,375,1440]){await page.setViewportSize({width,height:1000});await decodeScene(page);
  await expect(page.locator('.game-room-bird .game-sprite')).toHaveAttribute('data-pose','right');
  const contained=await page.locator('.game-room').evaluate(room=>{const r=room.getBoundingClientRect(),v=room.querySelector('.game-pose-window').getBoundingClientRect();return v.left>=r.left-1&&v.right<=r.right+1&&v.top>=r.top-1&&v.bottom<=r.bottom+1;});expect(contained).toBe(true);
  if(info.project.name==='chrome')await info.attach(`natural-single-sideways-food-${width}`,{body:await page.locator('.game-room').screenshot(),contentType:'image/png'});
 }
});
