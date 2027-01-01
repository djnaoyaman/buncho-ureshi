import {selectGarden} from './fixtures/select-garden-jog.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import {GACHA_MACHINES} from '../src/gacha-machines.js';
import { IDBFactory } from 'fake-indexeddb';
import { mountGame } from '../src/game.js';
import { mountGameMusic } from '../src/game-music-ui.js';
import { openGameStore, DB_NAME } from '../src/game-store.js';
import { arriveGardenRaptor, raptorToken } from '../src/garden-raptors.js';
import { SAVE_VERSION, createWorld, renameBird, serializeWorld, bumpRevision, adoptBird, advanceTicks, dismissHomeFriend, economyToken } from '../src/engine.js';
import {advanceObservedWorld} from '../src/away-session.js';
import {syncCollectionEndings} from '../src/collection-endings.js';

// Real engine/store code in a DOM emulator, not browser or visual acceptance.
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const deferred = () => {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
};
async function until(check, description) {
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    if (await check()) return;
    await sleep(2);
  }
  assert.fail(`Timed out: ${description}`);
}
function savedWorld(name, seed) {
  const world = createWorld(Date.now(), seed);
  world.paused = true;
  renameBird(world, world.birds[0].id, name);
  return world;
}
async function rawWorld(indexedDB, value) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('world');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('world', value ? 'readwrite' : 'readonly');
      const store = tx.objectStore('world');
      const request = value ? store.put(value, 'current') : store.get('current');
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}
async function fixture(t, { corrupt = false } = {}) {
  const window = new Window({
    url: 'https://djnaoyaman.github.io/buncho-ureshi/game/',
    settings: { disableCSSFileLoading: true, disableJavaScriptFileLoading: true, disableJavaScriptEvaluation: true },
  });
  const indexedDB = new IDBFactory(), globals = new Map(), stores = [], timers = new Map(), confirmations = [];
  let dispose, nextTimer = 0, closeCalls = 0;
  const originalOpen = indexedDB.open.bind(indexedDB);
  indexedDB.open = (...args) => {
    const request = originalOpen(...args);
    request.addEventListener('success', () => {
      const db = request.result, close = db.close.bind(db);
      db.close = () => { closeCalls++; close(); };
    });
    return request;
  };
  const values = {
    window, document: window.document, location: window.location,
    navigator: window.navigator, localStorage: window.localStorage,
    FormData: window.FormData, matchMedia: window.matchMedia.bind(window),
    indexedDB, BroadcastChannel: undefined,
    confirm: message => { confirmations.push(message); return true; },
    setInterval: callback => { const id = ++nextTimer; timers.set(id, callback); return id; },
    clearInterval: id => timers.delete(id),
  };
  for (const [key, value] of Object.entries(values)) {
    globals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  }
  t.after(async () => {
    dispose?.();
    for (const store of stores) store.close();
    await window.happyDOM.abort();
    await window.happyDOM.close();
    for (const [key, descriptor] of globals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  const initial = savedWorld('最初の庭', 101);
  if (corrupt) initial.version = 99;
  await rawWorld(indexedDB, initial);
  const root = window.document.createElement('main');
  window.document.body.append(root);
  return {
    window, root, indexedDB, initial, confirmations, timers,
    get closeCalls() { return closeCalls; },
    async mount() { dispose = await mountGame(root); return dispose; },
    stop() { dispose?.(); dispose = undefined; },
    async otherTab() { const store = await openGameStore({ indexedDB }); stores.push(store); return store; },
    profile() { root.querySelector('[data-game-panel="profile"]').click(); },
    openBird(){root.querySelector('[data-game-open-bird]').click();},
    closeBird(){root.querySelector('[data-game-close-bird]').click();},
    settings() { root.querySelector('[data-game-panel="settings"]').click(); },
    importLater(gate, name = 'garden.json') {
      const input = root.querySelector('#game-import');
      assert.ok(input, 'settings import control exists');
      const file = new window.File(['pending'], name, { type: 'application/json' });
      Object.defineProperty(file, 'text', { value: () => gate.promise });
      Object.defineProperty(input, 'files', { configurable: true, value: [file] });
      input.dispatchEvent(new window.Event('change', { bubbles: true }));
    },
  };
}

test('top links keep child-friendly names, destinations and save-neutral friend navigation', async t => {
  const f = await fixture(t); await f.mount();
  const nav = () => f.root.querySelector('.game-field-nav');
  const labels = () => [...nav().querySelectorAll('button')].map(button => button.textContent);
  assert.deepEqual(labels(), ['おうち', 'おにわ', '友だち']);
  assert.deepEqual([...nav().querySelectorAll('button')].map(button => [button.dataset.gamePanel, button.getAttribute('aria-label')]), [
    ['garden', 'おうちへ'], ['outdoors', 'おにわへ遊びに行く'], ['friends', '友だちのおうちへ'],
  ]);
  assert.equal(nav().querySelector('[data-game-panel="garden"]').dataset.fieldTravel, 'home');
  const before = await rawWorld(f.indexedDB);
  for (let i = 0; i < 3; i++) {
    nav().querySelector('[data-game-panel="friends"]').click();
    assert.equal(f.root.querySelector('.game-app').dataset.panel, 'friends');
    assert.ok(f.root.querySelector('.game-friends'));
    assert.equal(nav().querySelector('[data-game-panel="friends"]').getAttribute('aria-pressed'), 'true');
    f.root.querySelector('[data-game-close-panel]').click();
    assert.equal(f.root.querySelector('.game-app').dataset.panel, 'garden');
    assert.equal(nav().querySelector('[data-game-panel="garden"]').getAttribute('aria-pressed'), 'true');
    assert.deepEqual(labels(), ['おうち', 'おにわ', '友だち']);
  }
  assert.deepEqual(await rawWorld(f.indexedDB), before, 'opening and closing friends leaves the complete saved world untouched');
  f.stop(); await f.mount();
  assert.deepEqual(labels(), ['おうち', 'おにわ', '友だち']);
});

test('dismiss-only surfaces consistently say とじる and preserve the saved world', async t => {
  const f = await fixture(t); await f.mount();
  const before = await rawWorld(f.indexedDB);
  for (let i = 0; i < 2; i++) {
    f.openBird();
    const closeBird = f.root.querySelector('[data-game-close-bird]');
    assert.equal(closeBird.textContent, 'とじる');
    assert.equal(closeBird.getAttribute('aria-label'), '文鳥の操作をとじる');
    closeBird.click();
    assert.equal(f.root.querySelector('.game-bird-sheet').open, false);
    assert.equal(f.window.document.activeElement.dataset.birdId, 'b1');
    const menu = f.root.querySelector('.game-secondary-menu'); menu.open = true;
    const closeMenu = menu.querySelector('[data-game-close-menu]');
    assert.equal(closeMenu.textContent, 'とじる');
    assert.equal(closeMenu.getAttribute('aria-label'), 'メニューをとじる');
    closeMenu.click();
    assert.equal(menu.open, false);
    assert.equal(f.window.document.activeElement.id, 'game-nav-open');
    for (const panel of ['friends', 'settings', 'profile', 'notebook']) {
      f.root.querySelector(`[data-game-panel="${panel}"]`).click();
      const close = f.root.querySelector('[data-game-close-panel]');
      assert.equal(close.textContent, 'とじる', panel);
      close.click();
      assert.equal(f.root.querySelector('.game-panel-overlay').open, false, panel);
    }
  }
  assert.deepEqual(await rawWorld(f.indexedDB), before);
});

test('welcome dismissal uses とじる and clears only its acknowledgement state', async t => {
  const f = await fixture(t), world = await rawWorld(f.indexedDB);
  world.offlineSummary = { ticks:0, newBirds:0, skipped:0, fromTick:world.tick, toTick:world.tick };
  await rawWorld(f.indexedDB, world); await f.mount();
  const before = await rawWorld(f.indexedDB), close = f.root.querySelector('#game-welcome-close');
  assert.equal(close.textContent, 'とじる');
  assert.equal(close.getAttribute('aria-label'), 'おかえりメッセージをとじる');
  close.click();
  await until(() => !f.root.querySelector('.game-welcome'), 'welcome dismissed');
  const after = await rawWorld(f.indexedDB);
  assert.equal(after.offlineSummary, null);
  for (const key of ['birds', 'decor', 'settings', 'encounters']) assert.deepEqual(after[key], before[key]);
  // Acknowledgement uses the existing transaction, which also samples its clock.
  assert.ok(after.economy.seenAt >= before.economy.seenAt && after.economy.seenAt <= Date.now());
  assert.deepEqual(after.economy, { ...before.economy, seenAt: after.economy.seenAt });
  assert.equal(f.window.document.activeElement.dataset.birdId, 'b1');
  f.stop(); await f.mount();
  assert.equal(f.root.querySelector('.game-welcome'), null);
});

test('close labels distinguish garden return and unsaved owner navigation from dismissal', async t => {
  const f = await fixture(t); await f.mount();
  f.root.querySelector('[data-game-panel="outdoors"]').click();
  await until(async () => (await rawWorld(f.indexedDB)).encounters.garden.open, 'garden opened');
  assert.equal(f.root.querySelector('[data-game-close-panel]').textContent, 'おうちへ');
  f.root.querySelector('[data-game-panel="notebook"]').click();
  assert.equal(f.root.querySelector('[data-game-close-panel]').textContent, 'おうちへ');
  const before = await rawWorld(f.indexedDB);
  f.root.querySelector('[data-game-close-panel]').click();
  await until(() => !f.root.querySelector('.game-panel-overlay').open, 'returned from notebook');
  const after = await rawWorld(f.indexedDB);
  assert.equal(after.encounters.garden.open, false);
  for (const key of ['birds', 'decor', 'economy', 'settings']) assert.deepEqual(after[key], before[key]);
});

test('an active raptor keeps the real home exit after character settings removal', async t => {
  const f = await fixture(t), world = await rawWorld(f.indexedDB);
  world.paused = false; world.field.place = 'park'; world.encounters.garden.open = true;
  world.encounters.gardenFriends.attendees = ['b1'];
  assert.equal(arriveGardenRaptor(world, 'black-kite', Date.now(), { ...raptorToken(world), gardenId: world.encounters.garden.id }).changed, true);
  world.paused = true; await rawWorld(f.indexedDB, world); await f.mount();
  f.settings();
  assert.equal(f.root.querySelector('[data-game-close-panel]').textContent, 'おうちへ');
  const before = await rawWorld(f.indexedDB);
  assert.equal(f.root.querySelector('.game-settings [data-game-panel="owner"]'), null);
  assert.equal(f.root.querySelector('.buncho-owner-editor'), null);
  assert.deepEqual((await rawWorld(f.indexedDB)).encounters.raptor.active, before.encounters.raptor.active);
  f.root.querySelector('[data-game-close-panel]').click();
  await until(async () => !(await rawWorld(f.indexedDB)).encounters.raptor.active, 'safe return ends warning');
  const after = await rawWorld(f.indexedDB);
  assert.equal(after.field.place, 'home'); assert.equal(after.encounters.garden.open, false);
  assert.deepEqual(after.decor, before.decor); assert.deepEqual(after.economy, before.economy);
  assert.deepEqual(after.lifecycle, before.lifecycle);
});

test('mountGame delayed file reads: the latest requested import wins, not the last read to finish', async t => {
  const f = await fixture(t); await f.mount(); f.settings();
  const store = await f.otherTab(), older = deferred(), newer = deferred();
  const oldWorld = savedWorld('先に選んだ庭', 201), newWorld = savedWorld('最後に選んだ庭', 202);
  f.importLater(older, 'older.json');
  f.importLater(newer, 'newer.json');
  newer.resolve(serializeWorld(newWorld));
  await until(async () => (await store.transact(w => w)).birds[0].name === newWorld.birds[0].name, 'newer world committed');
  await until(() => f.root.querySelector('.game-message').textContent.includes('復元'), 'newer import rendered');
  const committed = await store.transact(w => w);assert.notEqual(committed.worldId,newWorld.worldId);assert.notEqual(committed.worldId,f.initial.worldId);
  older.resolve(serializeWorld(oldWorld));
  await sleep(10);
  assert.deepEqual(await store.transact(w => w), committed, 'late older read cannot overwrite the new world');
  assert.equal(f.confirmations.length, 1, 'an obsolete read does not even ask to replace the current garden');
  assert.ok(f.confirmations[0].includes('最後に選んだ庭'));
});

test('mountGame cleanup cancels a pending file import without confirmation, save or DOM mutation', async t => {
  const f = await fixture(t); await f.mount(); f.settings();
  const store = await f.otherTab(), gate = deferred();
  const before = await store.transact(w => w);
  f.importLater(gate);
  f.stop();
  const oldHTML = f.root.innerHTML;
  assert.equal(f.timers.size, 0, 'cleanup clears the game poll interval');
  gate.resolve(serializeWorld(savedWorld('読み込まない庭', 301)));
  await sleep(10);
  assert.equal(f.confirmations.length, 0);
  assert.equal(f.root.innerHTML, oldHTML);
  assert.deepEqual(await store.transact(w => w), before);
});

test('mountGame stale UI cannot rename a reused bird ID after another tab replaces worldId', async t => {
  const f = await fixture(t); await f.mount();f.profile();
  const store = await f.otherTab();
  const replacement = savedWorld('別の庭の文鳥', 401);
  await store.transact(w => { replacement.revision = w.revision; bumpRevision(replacement); return replacement; });
  assert.equal(f.root.querySelector('#game-name').value, '最初の庭', 'old tab has not polled the replacement yet');
  const before = await store.transact(w => w);
  const form = f.root.querySelector('[data-game-form="rename"]');
  form.querySelector('[name="name"]').value = '間違った名前';
  form.dispatchEvent(new f.window.Event('submit', { bubbles: true, cancelable: true }));
  await until(() => f.root.querySelector('.game-message').textContent.includes('別のタブで別の庭'), 'stale-world rejection shown');
  assert.deepEqual(await store.transact(w => w), before, 'other garden and same-ID bird remain completely unchanged');
  assert.equal((await store.transact(w => w)).birds[0].name, '別の庭の文鳥');
});

test('mountGame keeps settings disclosures open after motion and pause mutations rerender', async t => {
  const f = await fixture(t); await f.mount(); f.settings();
  const store = await f.otherTab();
  const details = f.root.querySelector('[data-game-details="save-help"]');
  details.open = true;
  const motion = f.root.querySelector('[data-game-motion]');
  motion.checked = false;
  motion.dispatchEvent(new f.window.Event('change', { bubbles: true }));
  await until(() => f.root.querySelector('[data-game-details="save-help"]') !== details, 'motion mutation rerender');
  assert.equal((await store.transact(w => w)).settings.motion, false);
  assert.equal(f.root.querySelector('[data-game-details="save-help"]').open, true);
  const nextDetails = f.root.querySelector('[data-game-details="save-help"]');
  f.root.querySelector('.game-settings [data-game-action="pause"]').click();
  await until(() => f.root.querySelector('[data-game-details="save-help"]') !== nextDetails, 'pause mutation rerender');
  assert.equal((await store.transact(w => w)).paused, false);
  assert.equal(f.root.querySelector('[data-game-details="save-help"]').open, true);
});

test('mountGame closes an opened IndexedDB connection when initial save validation fails', async t => {
  const f = await fixture(t, { corrupt: true });
  const closedBefore = f.closeCalls;
  await f.mount();
  assert.equal(f.closeCalls, closedBefore + 1, 'failed mount closes its database exactly once');
  assert.match(f.root.querySelector('[role="alert"]').textContent, /保存を開けませんでした/);
  assert.equal(f.timers.size, 0, 'failed mount never starts polling');
  assert.deepEqual(await rawWorld(f.indexedDB), f.initial, 'unsupported save is retained without replacement');
});


test('photo habitat keeps one selected caption, accessible resident picker, and profile flow', async t => {
  const f = await fixture(t);
  const store = await f.otherTab();
  await store.transact(w => { w.paused=false;advanceTicks(w,1);w.paused=true;const guest=w.birds.find(b=>b.home==='visitor'); adoptBird(w,guest.id,'そら'); bumpRevision(w); return w; });
  await f.mount();
  assert.equal(f.root.querySelectorAll('.game-room').length,1);
  assert.equal(f.root.querySelectorAll('.game-habitat picture').length,0);
  assert.match(f.root.querySelector('.game-habitat source').getAttribute('srcset'),/field-home-tall\.webp$/);
  assert.match(f.root.querySelector('.game-habitat img').getAttribute('src'),/field-home-wide\.webp$/);
  assert.equal(f.root.querySelectorAll('.game-scene-caption').length,1);
  assert.equal(f.root.querySelectorAll('.game-room-bird button').length,0);
  assert.equal(f.root.querySelectorAll('.game-room-bird .game-sprite svg').length,0);assert.equal(f.root.querySelectorAll('[data-home-role=family]').length,1);assert.equal(f.root.querySelectorAll('[data-home-role=self]').length,1);
  assert.equal(f.root.querySelectorAll('.game-room-bird').length,2);
  assert.equal(f.root.querySelector('.game-bird-carousel .game-bird-switch span').textContent,'1 / 2');assert.equal(f.root.querySelector('#game-scene-resident'),null);
  const bird=f.root.querySelector('[data-game-scene-select][data-bird-id="b2"]');
  bird.focus();bird.click();
  assert.equal(f.root.querySelectorAll('.game-room').length,1,'scene selection must not navigate away');
  assert.equal(f.root.querySelector('.game-scene-caption strong').textContent,'そら');
  assert.equal(f.root.querySelector('[data-game-scene-select][aria-pressed="true"]').dataset.birdId,'b2');
  assert.equal(f.window.document.activeElement.id,'game-sheet-close','focus enters native sheet');
  assert.equal(f.root.querySelector('.game-bird-sheet').open,true);f.closeBird();
  assert.equal(f.window.document.activeElement.dataset.birdId,'b2','closing restores scene bird focus');
  f.root.querySelector('.game-bird-carousel [data-bird-step="-1"]').click();
  assert.equal(f.root.querySelector('.game-scene-caption strong').textContent,'最初の庭');
  f.openBird();f.root.querySelector('.game-bird-sheet [data-game-panel="profile"]').click();
  assert.equal(f.root.querySelector('.game-profile h3').textContent,'最初の庭');
  assert.equal(f.root.querySelectorAll('.game-room').length,1,'background scene stays behind the profile overlay');assert.equal(f.root.querySelector('.game-panel-overlay').open,true);
  f.root.querySelector('[data-game-panel="garden"]').click();
  f.root.querySelector('[data-game-panel="help"]').click();const disclosure=f.root.querySelector('.game-art-disclosure').cloneNode(true);disclosure.querySelectorAll('rt').forEach(node=>node.remove());assert.equal(disclosure.textContent.includes('本物のおもちの写真'),true);f.root.querySelector('[data-game-panel="garden"]').click();
  assert.equal(f.root.querySelectorAll('.game-room-bird').length,2);
});


test('returning from a visitor profile aligns the scene, picker and resident profile',async t=>{
  const f=await fixture(t),store=await f.otherTab();
  await store.transact(w=>{w.paused=false;advanceTicks(w,1);w.paused=true;bumpRevision(w);return w;});
  await f.mount();
  f.root.querySelector('[data-game-scene-select][data-bird-id="b2"]').click();f.root.querySelector('.game-bird-sheet [data-game-panel="profile"]').click();
  const visitorName=(await rawWorld(f.indexedDB)).birds.find(b=>b.id==='b2').name;assert(f.root.querySelector('.game-profile-heading').textContent.includes(visitorName));assert.doesNotMatch(visitorName,/ななし|[0-9]/);
  f.root.querySelector('[data-game-panel="garden"]').click();
  assert.equal(f.root.querySelector('.game-bird-carousel-face').dataset.birdId,'b2');
  assert.equal(f.root.querySelector('.game-scene-caption strong').textContent,visitorName);
  assert.equal(f.root.querySelector('.game-profile'),null,'scene no longer repeats full profile');f.openBird();assert.equal(f.root.querySelector('#game-sheet-title').textContent,visitorName);
});

test('other-tab refresh preserves dirty name and talk drafts after focus moves to a button',async t=>{
  const f=await fixture(t),store=await f.otherTab();await f.mount();f.profile();
  const type=(id,value)=>{const input=f.root.querySelector(id);input.value=value;input.dispatchEvent(new f.window.Event('input',{bubbles:true}));};
  type('#game-name','まだ保存していない名前');f.openBird();f.root.querySelector('[data-game-details="sheet-talk"]').open=true;type('#game-words','おはよう、元気？');
  f.root.querySelector('#game-talk-send').focus();
  await store.transact(w=>{renameBird(w,'b1','別タブの変更');bumpRevision(w);return w;});await [...f.timers.values()][0]();
  assert.equal(f.root.querySelector('#game-words').value,'おはよう、元気？');f.closeBird();
  assert.equal(f.root.querySelector('#game-name').value,'まだ保存していない名前');
  f.openBird();assert.equal(f.root.querySelector('#game-words').value,'おはよう、元気？','closed sheet preserves unsent talk');f.closeBird();
  f.root.querySelector('[data-game-form="rename"] button[type="submit"]').focus();
  f.root.querySelector('[data-game-form="rename"]').dispatchEvent(new f.window.Event('submit',{bubbles:true,cancelable:true}));
  await until(async()=>(await rawWorld(f.indexedDB)).birds[0].name==='まだ保存していない名前','save preserved draft');await sleep(20);
  await store.transact(w=>{renameBird(w,'b1','保存後の別タブ名');bumpRevision(w);return w;});
  assert.equal(f.window.document.activeElement,f.root.querySelector('[data-game-form="rename"] button[type="submit"]'),'successful save retains keyboard focus');await [...f.timers.values()][0]();
  assert.equal(f.root.querySelector('#game-name').value,'保存後の別タブ名','saved draft and focused Save button no longer block live remote updates');
});

test('dirty input drafts cannot leak into a replacement world reusing the same bird ID',async t=>{
  const f=await fixture(t),store=await f.otherTab();await f.mount();f.profile();
  const input=f.root.querySelector('#game-name');input.focus();input.value='古い庭だけの下書き';input.dispatchEvent(new f.window.Event('input',{bubbles:true}));
  await store.transact(()=>savedWorld('新しい庭の名前',999));await [...f.timers.values()][0]();
  assert.equal(f.root.querySelector('#game-name').value,'新しい庭の名前');
});

test('a peer refresh cannot detach a held submit button before native activation',async t=>{
  const f=await fixture(t),store=await f.otherTab();await f.mount();f.profile();
  const form=f.root.querySelector('[data-game-form="rename"]'),button=form.querySelector('button[type="submit"]'),input=form.querySelector('input');
  input.value='押している途中の名前';input.dispatchEvent(new f.window.Event('input',{bubbles:true}));
  button.dispatchEvent(new f.window.PointerEvent('pointerdown',{bubbles:true,pointerId:7}));
  await store.transact(w=>{renameBird(w,'b1','他のタブの更新');bumpRevision(w);return w;});
  await [...f.timers.values()][0]();
  assert.equal(button.isConnected,true,'original activation target stays in the live tree');
  assert.equal(f.root.querySelector('[data-game-form="rename"]'),form);
  button.dispatchEvent(new f.window.PointerEvent('pointerup',{bubbles:true,pointerId:7}));
  form.dispatchEvent(new f.window.Event('submit',{bubbles:true,cancelable:true}));
  await until(async()=>(await rawWorld(f.indexedDB)).birds[0].name==='押している途中の名前','held-pointer submit commits once');
});

test('pointer cancellation flushes a pending refresh without saving the local draft',async t=>{
  const f=await fixture(t),store=await f.otherTab();await f.mount();f.profile();
  const button=f.root.querySelector('[data-game-form="rename"] button[type="submit"]');
  button.dispatchEvent(new f.window.PointerEvent('pointerdown',{bubbles:true,pointerId:8}));
  await store.transact(w=>{renameBird(w,'b1','キャンセル後の更新');bumpRevision(w);return w;});
  await [...f.timers.values()][0]();assert.equal(button.isConnected,true);
  f.window.document.dispatchEvent(new f.window.PointerEvent('pointercancel',{bubbles:true,pointerId:8}));
  await until(()=>f.root.querySelector('#game-name').value==='キャンセル後の更新','cancel releases deferred refresh');
  assert.equal((await rawWorld(f.indexedDB)).birds[0].name,'キャンセル後の更新');
});

test('field travel and return preserve story and real visitors in the same scene',async t=>{
 const f=await fixture(t),store=await f.otherTab();await store.transact(w=>{w.paused=false;advanceTicks(w,1);w.paused=true;bumpRevision(w);return w;});await f.mount();
 f.root.querySelector('[data-game-panel="outdoors"]').click();await until(()=>!!f.root.querySelector('[data-garden-select]'),'garden arrived');await until(async()=> (await rawWorld(f.indexedDB)).encounters.garden.open,'garden persisted');f.root.querySelector('[data-game-close-panel]').click();await until(()=>!f.root.querySelector('.game-panel-overlay').open,'garden closed');
 assert.equal(f.root.querySelectorAll('.game-room-bird').length,2);
 f.root.querySelector('[data-game-panel="friends"]').click();f.root.querySelector('[data-field-travel="friend"]').click();await until(()=>f.root.querySelector('.game-room')?.dataset.field==='friend','friend arrived');
 assert(f.root.querySelector('.game-field-bar h3').textContent.includes((await rawWorld(f.indexedDB)).birds.find(b=>b.id==='b2').name));
 f.root.querySelector('[data-field-travel="home"]').click();await until(()=>f.root.querySelector('.game-room')?.dataset.field==='home','home returned');
 const w=await rawWorld(f.indexedDB);assert.equal(w.birds[0].name,'最初の庭');assert(w.decor.points>=20);assert.equal(w.version,SAVE_VERSION);
});
test('draw is one transaction on double click; preview cancellation and equip preserve inventory',async t=>{
 const f=await fixture(t);await f.mount();f.root.querySelector('[data-game-panel="decorate"]').click();f.root.querySelector('[data-decor-filter=all]').click();
 f.root.querySelector('[data-decor-slot="swing"]').click();const draw=f.root.querySelector('[data-decor-draw]');draw.click();draw.click();
 await until(()=>!!f.root.querySelector('.game-draw-result'),'draw result');let w=await rawWorld(f.indexedDB);assert.equal(w.decor.draws,1);assert(w.decor.points<=8);
 const item=w.decor.inventory.find(i=>i.slot==='swing'&&i.id!==w.decor.equipped.swing);
 if(item){assert.equal(f.root.querySelector('.game-decor-preview').dataset.previewItem,item.id);f.root.querySelector('[data-decor-cancel]').click();assert.equal(f.root.querySelector('.game-decor-preview').dataset.previewItem,w.decor.equipped.swing);f.root.querySelector(`[data-decor-preview="${item.id}"]`).click();f.root.querySelector('[data-decor-equip]').click();await until(async()=> (await rawWorld(f.indexedDB)).decor.equipped.swing===item.id,'equipped');}
 f.root.querySelector('[data-field-travel="home"]').click();await until(()=>!!f.root.querySelector('.game-room'),'return after decorating');w=await rawWorld(f.indexedDB);assert.equal(f.root.querySelector('[data-equipped-slot="swing"]').dataset.equippedItem,w.decor.equipped.swing);
});
test('draw result opens a dismissible modal and does not reopen on refresh',async t=>{
 const f=await fixture(t);await f.mount();f.root.querySelector('[data-game-panel="decorate"]').click();f.root.querySelector('[data-decor-filter=all]').click();
 f.root.querySelector('[data-decor-draw]').click();await until(()=>f.root.querySelector('.game-draw-result')?.open,'draw modal opened');
 const dialog=f.root.querySelector('.game-draw-result');assert.equal(dialog.getAttribute('aria-labelledby'),'game-draw-result-title');
 const before=await rawWorld(f.indexedDB);assert.equal(dialog.querySelector('[data-draw-result-close]').textContent,'とじる');
 dialog.querySelector('[data-draw-result-close]').click();assert.equal(f.root.querySelector('.game-draw-result'),null);
 assert.equal(f.window.document.activeElement,f.root.querySelector('[data-decor-draw]:not(:disabled)')||f.root.querySelector('[data-decor-slot][aria-pressed=true]'));
 assert.deepEqual(await rawWorld(f.indexedDB),before,'closing the result never redraws, charges or changes the inventory');
 await [...f.timers.values()][0]();assert.equal(f.root.querySelector('.game-draw-result'),null);
});
test('route teardown closes the draw result modal',async t=>{
 const f=await fixture(t);await f.mount();f.root.querySelector('[data-game-panel="decorate"]').click();f.root.querySelector('[data-decor-filter=all]').click();
 f.root.querySelector('[data-decor-draw]').click();await until(()=>f.root.querySelector('.game-draw-result')?.open,'draw modal opened');
 const dialog=f.root.querySelector('.game-draw-result');f.stop();assert.equal(dialog.open,false);assert.equal(dialog.isConnected,false);
});
test('care window retains scroll through updates and resets on reopen',async t=>{
 const f=await fixture(t);await f.mount();f.openBird();const sheet=f.root.querySelector('.game-bird-sheet');
 sheet.scrollTop=120;f.root.querySelector('[data-game-care="feed"]').click();await sleep(50);assert.equal(sheet.scrollTop,120);
 f.closeBird();f.openBird();assert.equal(sheet.scrollTop,0);
});
test('navigation away during a field transaction cannot reopen its old panel',async t=>{
 const f=await fixture(t);await f.mount();f.root.querySelector('[data-game-panel="outdoors"]').click();await sleep(0);f.root.querySelector('[data-game-panel="family"]').click();
 await sleep(20);await sleep(20);assert(f.root.querySelector('.game-family-tree'));assert.equal(f.root.querySelectorAll('.game-room').length,1,'background scene stays behind the profile overlay');assert.equal(f.root.querySelector('.game-panel-overlay').open,true);
});

test('pending draw cannot replace a newer category or preview choice',async t=>{
 const f=await fixture(t);await f.mount();f.root.querySelector('[data-game-panel="decorate"]').click();f.root.querySelector('[data-decor-filter=all]').click();f.root.querySelector('[data-decor-slot="toy"]').click();
 f.root.querySelector('[data-decor-draw="toy"]').click();f.root.querySelector('[data-decor-slot="perch"]').click();
 await until(async()=> (await rawWorld(f.indexedDB)).decor.draws===1,'toy draw committed');await sleep(20);
 assert.equal(f.root.querySelector('[data-decor-slot][aria-pressed="true"]').dataset.decorSlot,'perch');assert.match(f.root.querySelector('.game-decor-preview').dataset.previewItem,/^perch-/);assert.equal(f.root.querySelector('.game-draw-result'),null);
 const w=await rawWorld(f.indexedDB);assert.equal(w.decor.draws,1);assert.equal(w.decor.equipped.toy,'toy-mint-cozy');
});

test('one primary nav and a secondary disclosure preserve keyboard close focus',async t=>{
 const f=await fixture(t);await f.mount();assert.equal(f.root.querySelectorAll('.game-field-nav').length,1);assert.equal(f.root.querySelectorAll('.game-field-nav button').length,3);
 let menu=f.root.querySelector('.game-secondary-menu');assert.equal(menu.open,false);assert(f.root.querySelector('.game-room').compareDocumentPosition(menu)&4);menu.open=true;menu.querySelector('[data-game-panel="family"]').focus();menu.dispatchEvent(new f.window.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));assert.equal(menu.open,false);assert.equal(f.window.document.activeElement.id,'game-nav-open');
 menu.open=true;menu.querySelector('[data-game-close-menu]').click();assert.equal(menu.open,false);assert.equal(f.window.document.activeElement.id,'game-nav-open');
 f.root.querySelector('[data-game-panel="decorate"]').click();f.root.querySelector('[data-decor-filter=all]').click();assert.equal(f.root.querySelectorAll('.game-field-nav').length,1);assert.equal(f.root.querySelectorAll('[data-field-travel="home"]').length,1);assert(f.root.querySelector('.game-decoration'));
});

test('bird sheet Tab loop excludes closed disclosure descendants and wraps visible controls',async t=>{
 const f=await fixture(t),bird=f.initial.birds[0];
 bird.preference='水浴び';
 bird.needs.food=90;
 bird.needs.energy=90;
 f.initial.settings.motion=false;
 await rawWorld(f.indexedDB,f.initial);
 await f.mount();f.openBird();
 f.root.querySelector('.game-bird-sheet [data-game-toy-invitation=watch]')?.click();
 const sheet=f.root.querySelector('.game-bird-sheet');
 // DOM emulator has no layout. Give every control a rectangle deliberately so
 // closed-details exclusion is tested independently of browser layout behavior.
 for(const node of sheet.querySelectorAll('button,input,select,summary')){
  node.getClientRects=()=>[{}];
  // Emulate the native tab stop of a details element's first summary.
  if(node.tagName==='SUMMARY'&&!node.hasAttribute('tabindex'))node.tabIndex=0;
 }
 const close=sheet.querySelector('#game-sheet-close');close.focus();
 const key=shiftKey=>f.window.document.activeElement.dispatchEvent(new f.window.KeyboardEvent('keydown',{key:'Tab',shiftKey,bubbles:true,cancelable:true}));
 const step=(selector,back=false)=>{
  key(back);
  assert.ok(f.window.document.activeElement===sheet.querySelector(selector),'Tab reaches '+selector);
 };
 step('#game-signal-copy');
 step('#game-signal-stay');
 step('[data-signal-garden=mizukagami]');
 step('#game-care-feed');
 step('#game-talk-call');
 step('.game-food-choice > summary');
 step('#game-sheet-health');
 step('.game-sheet-talk > summary');
 step('.game-sheet-footer [data-game-panel="settings"]');
 step('.game-sheet-footer [data-game-panel="profile"]');
 close.focus();key(true);assert.equal(f.window.document.activeElement.id,'game-care-pet');
 key(true);assert.equal(f.window.document.activeElement.dataset.gamePanel,'profile');
 key(false);assert.equal(f.window.document.activeElement.id,'game-care-pet');
 key(false);assert.equal(f.window.document.activeElement.id,'game-sheet-close');
 for(let i=0;i<20;i++){key(false);assert.equal(sheet.contains(f.window.document.activeElement),true);assert.notEqual(f.window.document.activeElement.id,'game-words');assert.notEqual(f.window.document.activeElement.dataset.gameTalk,'あそぼう');assert.notEqual(f.window.document.activeElement.dataset.homeFurnitureAction,'open');}
 const talk=sheet.querySelector('.game-sheet-talk');
 talk.open=true;talk.querySelector('summary').focus();
 step('[data-home-swing-action="ask"]');
 step('[data-home-swing-action="open"]');
 step('[data-home-bath-action="open"]');
 step('[data-home-furniture-action="open"]');
 step('#game-talk-0');step('[data-home-furniture-action="open"]',true);step('[data-home-bath-action="open"]',true);step('[data-home-swing-action="open"]',true);step('[data-home-swing-action="ask"]',true);step('.game-sheet-talk > summary',true);
 talk.open=false;
 step('.game-sheet-footer [data-game-panel="settings"]');
});

test('deferred sheet close restoration never steals a newer intentional focus',async t=>{
 const f=await fixture(t);await f.mount();f.openBird();f.closeBird();
 const newer=f.root.querySelector('[data-game-action="pause"]');newer.focus();await sleep(25);
 assert.equal(f.window.document.activeElement===newer,true);
});

test('future collection previews all24 variants without granting or equipping unowned items',async t=>{
 const f=await fixture(t);await f.mount();f.root.querySelector('[data-game-panel="decorate"]').click();f.root.querySelector('[data-decor-filter=all]').click();
 assert.equal(f.root.querySelectorAll('[data-decor-preview]').length,24);assert.equal(f.root.querySelectorAll('[data-decor-preview][data-owned="true"]').length,1);
 f.root.querySelector('[data-decor-preview="perch-rose-special"]').click();assert.equal(f.root.querySelector('.game-decor-preview').dataset.previewItem,'perch-rose-special');assert.equal(f.root.querySelector('[data-decor-equip]'),null);assert.match(f.root.querySelector('.game-decor-preview').textContent,/Lv.6/);
 assert.equal((await rawWorld(f.indexedDB)).decor.equipped.perch,'perch-mint-cozy');assert.equal((await rawWorld(f.indexedDB)).decor.inventory.length,9);
 f.root.querySelector('[data-decor-slot="water"]').click();assert.equal(f.root.querySelectorAll('[data-decor-preview]').length,24);assert.match(f.root.querySelector('.game-decor-preview').dataset.previewItem,/^water-/);
});

test('horizontal bird swipes and arrows replace select while vertical and interactive drags do not switch',async t=>{
 const f=await fixture(t),store=await f.otherTab();await store.transact(w=>{w.paused=false;advanceTicks(w,1);w.paused=true;return w;});await f.mount();
 const swipe=(node,dx,dy,type='pointerup')=>{node.dispatchEvent(new f.window.PointerEvent('pointerdown',{bubbles:true,pointerId:11,clientX:180,clientY:200,button:0}));f.window.document.dispatchEvent(new f.window.PointerEvent(type,{bubbles:true,pointerId:11,clientX:180+dx,clientY:200+dy}));};
 assert.equal(f.root.querySelector('[data-game-scene-choose]'),null);swipe(f.root.querySelector('.game-bird-carousel-face'),-100,5);assert.equal(f.root.querySelector('.game-bird-carousel-face').dataset.birdId,'b2');await sleep(410);
 swipe(f.root.querySelector('.game-bird-carousel-face'),70,120);assert.equal(f.root.querySelector('.game-bird-carousel-face').dataset.birdId,'b2');
 swipe(f.root.querySelector('#game-open-bird'),100,0);assert.equal(f.root.querySelector('.game-bird-carousel-face').dataset.birdId,'b2');
 f.openBird();const input=f.root.querySelector('#game-words');input.value='訪問者への下書き';input.dispatchEvent(new f.window.Event('input',{bubbles:true}));
 swipe(f.root.querySelector('#game-sheet-title'),90,0);assert.equal(f.root.querySelector('#game-sheet-title').textContent,'最初の庭');await sleep(410);f.root.querySelector('.game-bird-sheet [data-bird-step="1"]').click();assert.equal(f.root.querySelector('#game-words').value,'訪問者への下書き');
});

test('stale rendered dropping cannot redeem after peer update even while poll defers DOM; next fresh tap redeems once',async t=>{
 const f=await fixture(t),store=await f.otherTab();await store.transact(w=>{w.paused=false;w.birds[0].gemCare.fullSinceTick=0;advanceTicks(w,2);w.paused=true;return w;});await f.mount();
 const button=f.root.querySelector('[data-gem-collect]');assert(button);const before=await rawWorld(f.indexedDB);button.dispatchEvent(new f.window.PointerEvent('pointerdown',{bubbles:true,pointerId:14}));
 await store.transact(w=>{renameBird(w,'b1','更新された鳥');return w;});await [...f.timers.values()][0]();assert.equal(button.isConnected,true);button.click();await sleep(30);
 assert.equal((await rawWorld(f.indexedDB)).decor.points,before.decor.points);assert.equal(f.root.querySelector('.game-gem-reward'),null);f.window.document.dispatchEvent(new f.window.PointerEvent('pointerup',{bubbles:true,pointerId:14}));
 const fresh=f.root.querySelector('[data-gem-collect]');fresh.click();fresh.click();await until(async()=>!(await rawWorld(f.indexedDB)).gems.droppings.length,'drop removed');await sleep(20);assert.equal((await rawWorld(f.indexedDB)).decor.points,before.decor.points+8);assert.match(f.root.querySelector('.game-gem-reward').textContent,/\+8 Gem/);assert.equal(f.window.document.activeElement.dataset.gameCare,'clean');f.root.querySelector('[data-game-panel="decorate"]').click();f.root.querySelector('[data-decor-filter=all]').click();assert.equal(f.root.querySelector('.game-gem-reward'),null,'newer navigation dismisses reward from prior scene');
});

test('family graph selection recenters and restores keyboard focus to the selected bird',async t=>{const f=await fixture(t),store=await f.otherTab();await store.transact(w=>{w.paused=false;advanceTicks(w,1);w.paused=true;return w;});await f.mount();f.root.querySelector('[data-game-panel="family"]').click();f.root.querySelector('[data-game-details="family-text"]').open=true;const other=f.root.querySelector('[data-game-details="family-text"] [data-family-focus="b2"]');other.focus();other.click();assert.equal(f.window.document.activeElement.dataset.familyFocus,'b2');assert(f.window.document.activeElement.classList.contains('is-focus'));});

test('automatic gift and Gold purchase use rendered revision and commit once on repeated taps',async t=>{
 const f=await fixture(t),store=await f.otherTab();await store.transact(w=>{w.economy.pending={id:'gift-1',amount:12};w.economy.nextGift=2;w.economy.reserved=12;w.economy.gold=16;w.economy.lifetimeGold=16;bumpRevision(w);return w;});await f.mount();
 const gift=f.root.querySelector('[data-auto-gift]');assert(gift);gift.click();gift.click();await until(async()=>!(await rawWorld(f.indexedDB)).economy.pending,'gift consumed');assert.equal((await rawWorld(f.indexedDB)).decor.points,32);
 f.root.querySelector('[data-game-panel="decorate"]').click();f.root.querySelector('[data-decor-filter=all]').click();f.root.querySelector('[data-decor-preview="perch-rose-cozy"]').click();const buy=f.root.querySelector('[data-gold-buy]');assert(buy);buy.click();buy.click();await until(async()=>(await rawWorld(f.indexedDB)).economy.gold===0,'Gold debit');const w=await rawWorld(f.indexedDB);assert.equal(w.decor.inventory.filter(x=>x.id==='perch-rose-cozy').length,1);assert.equal(w.decor.equipped.perch,'perch-mint-cozy','purchase is not silent equip');assert.equal(w.decor.points,32,'Gold purchase preserves Gems');
});

test('twelve gardens persist distinct selection and close without changing household or owner settings',async t=>{
 const f=await fixture(t);await f.mount();const before=await rawWorld(f.indexedDB);f.root.querySelector('[data-game-panel="outdoors"]').click();await until(()=>!!f.root.querySelector('[data-garden-jog]'),'garden menu');await until(async()=>(await rawWorld(f.indexedDB)).encounters.garden.open,'first garden entry');
 await selectGarden(f.root,'onsen');await until(async()=>(await rawWorld(f.indexedDB)).encounters.garden.id==='onsen','onsen selected');assert.match(f.root.querySelector('#finch-garden-title').textContent,/寄りそいの中庭/);assert.equal(f.root.querySelectorAll('[data-garden-select]').length,1);
 f.root.querySelector('[data-game-close-panel]').click();await until(()=>!f.root.querySelector('.game-panel-overlay').open,'closed');const after=await rawWorld(f.indexedDB);assert.equal(after.encounters.garden.open,false);assert.deepEqual(after.birds,before.birds);assert.deepEqual(after.decor,before.decor);assert.deepEqual(after.settings,before.settings);assert.equal(after.worldId,before.worldId);
});

test('adoption consultation defaults cancel, later retains friendship, and double accept admits only one bird',async t=>{
 const f=await fixture(t),store=await f.otherTab();await store.transact(w=>{w.paused=false;for(let n=0;n<96&&!w.adoption.pending;n++)advanceTicks(w,1);w.paused=true;return w;});await f.mount();const before=await rawWorld(f.indexedDB),id=before.adoption.pending.birdId;
 f.root.querySelector('[data-adoption-open]').click();assert.equal(f.window.document.activeElement.hasAttribute('data-adoption-cancel'),true);f.root.querySelector('[data-adoption-cancel]').click();assert.deepEqual(await rawWorld(f.indexedDB),before);assert(f.window.document.activeElement.hasAttribute('data-adoption-open'));
 f.root.querySelector('[data-adoption-open]').click();const accept=f.root.querySelector('[data-adoption-decision="accept"]');accept.click();accept.click();await until(async()=>(await rawWorld(f.indexedDB)).birds.find(b=>b.id===id).home==='resident','accepted once');const after=await rawWorld(f.indexedDB);assert.equal(after.birds.filter(b=>b.home==='resident').length,2);assert.equal(after.adoption.pending,null);assert.equal(after.decor.points,before.decor.points+10,'one direct family admission reward despite double accept');assert.equal(f.root.querySelector('.game-adoption-dialog').open,false);
});

test('garden manual social reward is one per real care window across twelve gardens; conversation remains available',async t=>{
 const f=await fixture(t);await f.mount();f.root.querySelector('[data-game-panel="outdoors"]').click();await until(async()=>(await rawWorld(f.indexedDB)).encounters.garden.open,'garden entry');const before=await rawWorld(f.indexedDB);f.root.querySelector('[data-garden-friend]').click();await until(async()=>(await rawWorld(f.indexedDB)).decor.points===before.decor.points+5,'garden reward');
 await selectGarden(f.root,'mizukagami');await until(async()=>(await rawWorld(f.indexedDB)).encounters.garden.id==='mizukagami','new garden');f.root.querySelector('[data-garden-friend]').click();await sleep(30);const after=await rawWorld(f.indexedDB);assert.equal(after.decor.points,before.decor.points+5);assert.equal(after.economy.gold,before.economy.gold);assert(f.root.querySelector('[data-garden-friend]'));
});

test('decoration category and collection scroll survive preview, cancellation and background refresh',async t=>{
 const f=await fixture(t);f.initial.decor.inventory.push({id:'toy-rose-cozy',slot:'toy',color:'rose',tier:'cozy'});await rawWorld(f.indexedDB,f.initial);await f.mount();f.root.querySelector('[data-game-panel="decorate"]').click();f.root.querySelector('[data-decor-filter=all]').click();
 const slots=()=>f.root.querySelector('.game-decor-slots'),collection=()=>f.root.querySelector('.game-collection');
 slots().scrollLeft=310;f.root.querySelector('[data-decor-slot="toy"]').click();
 assert.equal(slots().scrollLeft,310,'choosing a later category must not jump to the first category');
 collection().scrollTop=68;f.root.querySelector('[data-decor-preview="toy-rose-cozy"]').click();
 assert.equal(slots().scrollLeft,310);assert.equal(collection().scrollTop,68,'preview retains the collection page');
 f.root.querySelector('[data-decor-cancel]').click();assert.equal(slots().scrollLeft,310);assert.equal(collection().scrollTop,68,'cancellation retains the collection page');
 f.root.querySelector('[data-decor-filter="owned"]').click();assert.equal(slots().scrollLeft,310);
 f.root.querySelector('[data-decor-filter="all"]').click();collection().scrollTop=62;
 const peer=await f.otherTab();await peer.transact(w=>{bumpRevision(w);return w;});
 for(const poll of f.timers.values())await poll();await sleep(20);
 assert.equal(slots().scrollLeft,310,'background refresh keeps category page');assert.equal(collection().scrollTop,62,'background refresh keeps collection page');
 const saved=await rawWorld(f.indexedDB);assert.deepEqual(saved.decor,f.initial.decor,'preview and filter navigation do not change owned items or equipment');
});

test('new decoration choices clear old equipment feedback and change only the requested slot',async t=>{
 const f=await fixture(t);const world=await rawWorld(f.indexedDB);world.decor.inventory.push({id:'greens-rose-cozy',slot:'greens',color:'rose',tier:'cozy'});await rawWorld(f.indexedDB,world);await f.mount();
 f.root.querySelector('[data-game-panel="decorate"]').click();f.root.querySelector('[data-decor-filter=all]').click();f.root.querySelector('[data-decor-slot="greens"]').click();f.root.querySelector('[data-decor-preview="greens-rose-cozy"]').click();
 f.root.querySelector('[data-decor-equip]').click();await until(()=>f.root.querySelector('.game-overlay-message')?.textContent.includes('飾ったよ'),'equip feedback');
 const equipped=await rawWorld(f.indexedDB);assert.deepEqual(equipped.decor.equipped,{...world.decor.equipped,greens:'greens-rose-cozy'});
 f.root.querySelector('[data-decor-slot="water"]').click();assert.ok(!f.root.querySelector('.game-overlay-message'),'old category success must not describe the new selection: '+f.root.querySelector('.game-overlay-message')?.textContent);
 assert.equal(f.root.querySelector('[data-preview-item]').dataset.previewItem,world.decor.equipped.water);
 f.root.querySelector('[data-decor-preview="water-rose-cozy"]').click();assert.deepEqual((await rawWorld(f.indexedDB)).decor.equipped,equipped.decor.equipped,'unowned preview does not equip or affect another category');
});

test('home closing clears visitors once, keeps family selected and persists after remount',async t=>{
 const f=await fixture(t),store=await f.otherTab();await store.transact(w=>{w.paused=false;advanceTicks(w,1);w.paused=true;return w;});await f.mount();const before=await store.transact(w=>w),guest=before.birds.find(b=>b.home==='visitor');assert.ok(guest);
 assert.equal(f.root.querySelectorAll('[data-home-role=self]').length,1);assert.equal(f.root.querySelectorAll('[data-home-role=family]').length,0);assert.equal(f.root.querySelectorAll('[data-home-role=friend]').length,1);
 f.root.querySelector('[data-game-open-menu]').click();
 const close=f.root.querySelector('.game-secondary-menu[open] #game-home-close');
 assert.equal(close.textContent.trim(),'お客さんを みおくる');
 close.focus();close.click();close.click();await until(async()=>!(await store.transact(w=>w)).birds.some(b=>b.home==='visitor'),'guests sent home');
 const saved=await store.transact(w=>w);assert.deepEqual({...saved.birds[0],action:before.birds[0].action},before.birds[0]);assert.equal(saved.birds[0].action.target,null);assert.equal(saved.birds.length,before.birds.length);assert.deepEqual(saved.encounters.discoveries,before.encounters.discoveries);assert.ok(saved.encounters.homeClosedUntil>Date.now());assert.equal(f.root.querySelectorAll('.game-room-bird').length,1);assert.equal(f.root.querySelector('#game-home-close').disabled,true);
 assert.equal(f.root.querySelector('#game-home-close').textContent.trim(),'きょうの 来客は おやすみ中');
 const exit=f.root.querySelector('.game-secondary-menu[open] [data-game-close-menu]');
 assert.ok(exit&&f.window.document.activeElement===exit);
 exit.click();assert.equal(f.window.document.activeElement.id,'game-nav-open');
 f.stop();await f.mount();assert.equal(f.root.querySelectorAll('.game-room-bird').length,1);assert.equal(f.root.querySelector('#game-home-close').disabled,true);f.root.querySelector('[data-field-travel=friend]')?.click();
});

test('new navigation before queued home closing cancels it without affecting visitors',async t=>{
 const f=await fixture(t),store=await f.otherTab();await store.transact(w=>{w.paused=false;advanceTicks(w,1);w.paused=true;return w;});await f.mount();const before=await store.transact(w=>w);
 f.root.querySelector('#game-home-close').click();f.profile();await sleep(25);assert.equal(f.root.querySelector('.game-app').dataset.panel,'profile');assert.deepEqual(await store.transact(w=>w),before);assert.ok(f.root.querySelector('.game-panel-overlay[open]'));
});


test('home self role follows stable original identity and renamed label, not a duplicate name or selection',async t=>{
 const f=await fixture(t),store=await f.otherTab();await store.transact(w=>{w.paused=false;advanceTicks(w,1);w.paused=true;adoptBird(w,w.birds[1].id,'おもち');renameBird(w,'b1','しらたま');bumpRevision(w);return w;});await f.mount();
 const self=()=>f.root.querySelector('.game-room-bird[data-bird-id="b1"]'),family=()=>f.root.querySelector('.game-room-bird[data-bird-id="b2"]');
 assert.equal(self().querySelector('[data-home-role=self]').textContent,'自分＝しらたま');assert.match(self().getAttribute('aria-label'),/^しらたま、自分、/);assert.equal(family().querySelector('[data-home-role=family]').textContent,'おもち');assert.ok(family().querySelector('[data-home-role=family][data-home-name]'));assert.match(family().getAttribute('aria-label'),/^おもち、家族、/);
 const before=await store.transact(w=>w);family().click();f.closeBird();assert.equal(family().getAttribute('aria-pressed'),'true');assert.equal(family().querySelector('[data-home-role=family]').textContent,'おもち');assert.equal(self().querySelector('[data-home-role=self]').textContent,'自分＝しらたま');assert.deepEqual(await store.transact(w=>w),before,'role rendering and switching selection never rewrite saved identity');
 await store.transact(w=>{renameBird(w,'b1','もちのすけ');bumpRevision(w);return w;});await [...f.timers.values()][0]();assert.equal(self().querySelector('[data-home-role=self]').textContent,'自分＝もちのすけ');assert.match(self().getAttribute('aria-label'),/^もちのすけ、自分、/);
 f.stop();await f.mount();assert.equal(self().querySelector('[data-home-role=self]').textContent,'自分＝もちのすけ');assert.equal(f.root.querySelectorAll('[data-home-role=self]').length,1);assert.equal(family().querySelector('[data-home-role=family]').textContent,'おもち');assert.match(family().getAttribute('aria-label'),/^おもち、家族、/);
});

test('individual goodbye removes only the selected guest, restores home focus and persists',async t=>{
 const f=await fixture(t),store=await f.otherTab();await store.transact(w=>{w.paused=false;advanceTicks(w,1);w.paused=true;return w;});await f.mount();const before=await store.transact(w=>w),guest=before.birds.find(b=>b.home==='visitor');
 f.root.querySelector(`[data-game-scene-select][data-bird-id="${guest.id}"]`).click();const button=f.root.querySelector('[data-home-goodbye]');assert.equal(button.textContent,'お別れする');assert.match(button.getAttribute('aria-label'),new RegExp(guest.name));button.click();button.click();
 await until(async()=>(await store.transact(w=>w)).birds.find(b=>b.id===guest.id).home==='departed','one guest goes home');await until(()=>!f.root.querySelector('.game-bird-sheet[open]'),'sheet closes');
 const after=await store.transact(w=>w);assert.equal(after.birds.length,before.birds.length);assert.deepEqual(after.birds.find(b=>b.id===guest.id).relations,guest.relations);assert.deepEqual(after.birds.find(b=>b.id===guest.id).memories,guest.memories);assert.equal(after.encounters.homeClosedUntil,0);assert.equal(after.encounters.homeGoodbyes.length,1);assert.equal(after.revision,before.revision+1);assert.equal(f.root.querySelector('[data-home-goodbye]'),null);
 assert.equal(f.window.document.activeElement.dataset.birdId,'b1');f.stop();await f.mount();assert.equal(f.root.querySelectorAll('.game-room-bird').length,1);f.openBird();assert.equal(f.root.querySelector('[data-home-goodbye]'),null);
});

test('individual goodbye cancels on newer navigation and refuses a stale re-invited visitor',async t=>{
 const f=await fixture(t),store=await f.otherTab();await store.transact(w=>{w.paused=false;advanceTicks(w,1);w.paused=true;return w;});await f.mount();const before=await store.transact(w=>w),guest=before.birds.find(b=>b.home==='visitor');
 f.root.querySelector(`[data-game-scene-select][data-bird-id="${guest.id}"]`).click();f.root.querySelector('[data-home-goodbye]').click();f.closeBird();await sleep(25);assert.deepEqual(await store.transact(w=>w),before);
 f.root.querySelector(`[data-game-scene-select][data-bird-id="${guest.id}"]`).click();await store.transact(w=>{bumpRevision(w);return w;});const updated=await store.transact(w=>w);f.root.querySelector('[data-home-goodbye]').click();await sleep(25);assert.deepEqual(await store.transact(w=>w),updated);assert.ok(f.root.querySelector('.game-bird-sheet[open]'));
});

test('one goodbye during our own health poll commits the exact selected guest after that observation',async t=>{
 const f=await fixture(t);let now=f.initial.lastUpdated;t.mock.method(Date,'now',()=>now);
 const store=await f.otherTab();await store.transact(w=>{w.paused=false;advanceTicks(w,1);w.paused=true;return w;});await f.mount();
 const before=await store.transact(w=>w),guest=before.birds.find(b=>b.home==='visitor');assert.ok(guest);
 f.root.querySelector(`[data-game-scene-select][data-bird-id="${guest.id}"]`).click();
 const button=f.root.querySelector('[data-home-goodbye]'),poll=[...f.timers.values()][0];
 now+=60000;const expected=structuredClone(before);advanceObservedWorld(expected,now);syncCollectionEndings(expected);
 assert.notEqual(expected.revision,before.revision,'the observation really changes the care revision');
 assert.ok(dismissHomeFriend(expected,guest.id,economyToken(expected),now).changed);syncCollectionEndings(expected);
 const observation=poll();button.click();button.click();await observation;
 for(let i=0;i<100&&f.root.querySelector('.game-bird-sheet[open]');i++)await sleep(3);
 assert.equal(f.root.querySelector('.game-bird-sheet[open]'),null);assert.deepEqual(await store.transact(w=>w),expected);
 assert.equal(f.window.document.activeElement.dataset.birdId,'b1');
});
test('a goodbye waiting for a poll never adopts a peer revision or survives closing the sheet',async t=>{
 const f=await fixture(t);let now=f.initial.lastUpdated;t.mock.method(Date,'now',()=>now);
 const store=await f.otherTab();await store.transact(w=>{w.paused=false;advanceTicks(w,1);w.paused=true;return w;});await f.mount();
 const guest=(await store.transact(w=>w)).birds.find(b=>b.home==='visitor'),poll=[...f.timers.values()][0];
 f.root.querySelector(`[data-game-scene-select][data-bird-id="${guest.id}"]`).click();
 const peer=await store.transact(w=>{renameBird(w,guest.id,'新しい名前');bumpRevision(w);return w;});
 const first=poll();f.root.querySelector('[data-home-goodbye]').click();await first;await sleep(20);
 const expected=structuredClone(peer);advanceObservedWorld(expected,now);syncCollectionEndings(expected);
 assert.deepEqual(await store.transact(w=>w),expected);assert.ok(f.root.querySelector('.game-bird-sheet[open]'));
 now+=60000;const observed=structuredClone(expected);advanceObservedWorld(observed,now);syncCollectionEndings(observed);
 const second=poll();f.root.querySelector('[data-home-goodbye]').click();f.closeBird();await second;await sleep(20);
 assert.deepEqual(await store.transact(w=>w),observed);assert.equal(f.root.querySelector('.game-bird-sheet[open]'),null);
});

test('settings A keeps native switches, visible state and all existing management tools',async t=>{
 const f=await fixture(t);await f.mount();f.settings();const select=q=>f.root.querySelector(q),initial=await rawWorld(f.indexedDB);
 assert.ok(select('.game-switchbook'));assert.equal(select('.game-settings-intro').textContent,'いまの設定が、ひと目で。');assert.equal(select('[data-game-care-sound]').getAttribute('role'),'switch');assert.equal(select('[data-game-motion]').getAttribute('role'),'switch');
 const order=[...select('.game-switchbook').children];assert.ok(order.indexOf(select('[data-settings-music]'))<order.indexOf(select('.game-care-sound')));assert.ok(order.indexOf(select('.game-care-sound'))<order.indexOf(select('.game-motion-switch')));assert.ok(order.indexOf(select('.game-motion-switch'))<order.indexOf(select('.game-adoption-settings')));
 for(const q of ['[data-game-action=export]','#game-import','#game-reset-open','[data-game-action=pause]','[data-game-details=save-help]','[data-game-details=wallet]'])assert.equal(select('.game-switchbook').querySelectorAll(q).length,1);
 assert.equal(select('[data-game-panel=owner]'),null);assert.match(select('.game-care-disclosure').textContent,/本物のおもちの声ではありません/);assert.match(select('[data-game-time-state]').textContent,/一時停止中/);
 const sound=select('[data-game-care-sound]'),before=sound.checked;sound.focus();sound.click();await until(()=>select('[data-game-care-sound]').checked===!before&&select('#game-care-sound-state').textContent===(!before?'音を鳴らす':'音を鳴らさない'),'sound switch state');assert.equal(f.window.document.activeElement,select('[data-game-care-sound]'));await until(async()=>(await rawWorld(f.indexedDB)).settings.careSound===!before,'saved care sound');
 const motion=select('[data-game-motion]'),oldMotion=motion.checked;motion.focus();motion.click();await until(()=>select('[data-game-motion]').checked===!oldMotion&&select('#game-motion-state').textContent===(!oldMotion?'動きを表示する':'動きを表示しない'),'motion switch state');assert.equal(f.window.document.activeElement,select('[data-game-motion]'));
 for(const mode of ['auto','ask']){select(`[data-adoption-mode=${mode}]`).focus();select(`[data-adoption-mode=${mode}]`).click();await until(()=>select(`[data-adoption-mode=${mode}]`).getAttribute('aria-pressed')==='true','adoption choice');assert.equal(f.window.document.activeElement,select(`[data-adoption-mode=${mode}]`));assert.equal(select(`[data-adoption-mode=${mode}] .game-choice-check`).textContent,'✓');assert.equal(select(`[data-adoption-mode=${mode==='ask'?'auto':'ask'}] .game-choice-check`).textContent,'');}
 const after=await rawWorld(f.indexedDB);assert.deepEqual(after.birds,initial.birds);assert.deepEqual({...after.economy,seenAt:0},{...initial.economy,seenAt:0});assert.deepEqual(after.decor,initial.decor);assert.equal(after.settings.motion,!oldMotion);assert.equal(after.settings.careSound,!before);
 f.root.querySelector('[data-game-close-panel]').click();f.settings();assert.equal(select('[data-game-care-sound]').checked,!before);assert.equal(select('[data-game-motion]').checked,!oldMotion);assert.equal(f.root.querySelectorAll('.game-switch-card').length,2);
 select('[data-game-action=pause]').click();await until(()=>select('[data-game-time-state]').textContent.includes('のんびり進行中'),'resume status');select('[data-game-action=pause]').click();await until(()=>select('[data-game-time-state]').textContent.includes('一時停止中'),'paused status');
});

test('settings switch focus survives the real music shell leaving and rejoining the panel',async t=>{
 const f=await fixture(t),d=f.window.document;f.root.id='game-root';f.window.localStorage.setItem('buncho.music.v1',JSON.stringify({enabled:false}));const host=d.createElement('div');host.dataset.gameTitleSlot='';d.body.prepend(host);
 const disposeMusic=mountGameMusic(host,{document:d,window:f.window});
 try{await f.mount();f.settings();const shell=f.root.querySelector('.game-music');assert.ok(shell);
  for(const selector of ['[data-game-care-sound]','[data-game-motion]','[data-game-care-sound]','[data-game-motion]']){
   const old=f.root.querySelector(selector),before=old.checked;old.focus();old.click();
   await until(()=>f.root.querySelector(selector)!==old&&f.root.querySelector(selector).checked===!before,'switch committed and repainted');
   assert.equal(d.activeElement===f.root.querySelector(selector),true,'the toggled switch keeps focus');assert.equal(f.root.querySelector('.game-music')===shell,true);assert.equal(d.querySelectorAll('.game-music').length,1);
  }
 }finally{disposeMusic();}
});

for(const machine of GACHA_MACHINES)for(const delta of [-1,0,1])test(`gacha ${machine.id}: displayed charge, refund and shortage at price ${delta>=0?'+':''}${delta}`,async t=>{
 const f=await fixture(t);f.initial.decor.lifetimePoints=1000;f.initial.decor.points=machine.cost+delta;
 await rawWorld(f.indexedDB,f.initial);await f.mount();const before=await rawWorld(f.indexedDB);
 f.root.querySelector('[data-game-panel="decorate"]').click();f.root.querySelector('[data-decor-filter=all]').click();
 f.root.querySelector(`[data-gacha-machine="${machine.id}"]`).click();
 assert.equal(f.root.querySelector('.game-gacha-cost').textContent,`1回 · ${machine.cost} Gems`);
 assert.ok(f.root.querySelector('[data-game-details="draw-odds"]').textContent.includes(`同じおかざりが出たら、${machine.refund} Gemsがもどります。`));
 assert.equal(f.root.querySelector('[data-decor-draw]').disabled,delta<0);
 assert.equal(f.root.querySelector('[data-decor-guarantee]').textContent.includes(`${machine.cost} Gemsを集めよう。`),delta<0);
 assert.equal(f.window.localStorage.getItem('buncho.gacha-machine.v1'),machine.id);
 assert.deepEqual(await rawWorld(f.indexedDB),before,'machine selection and pricing leave the entire save unchanged');
});

for(const slot of ['perch','swing'])test(`draw preview guide preserves the saved world and focuses the selected ${slot}`,async t=>{
 const f=await fixture(t);await f.mount();f.root.querySelector('[data-game-panel="decorate"]').click();f.root.querySelector('[data-decor-filter=all]').click();f.root.querySelector(`[data-decor-slot="${slot}"]`).click();
 f.root.querySelector('[data-decor-draw]').click();await until(()=>f.root.querySelector('.game-draw-result')?.open,'draw result');
 const before=await rawWorld(f.indexedDB),itemId=f.root.querySelector('.game-decor-preview').dataset.previewItem,item=before.decor.inventory.find(i=>i.id===itemId);
 f.root.querySelector('[data-draw-result-preview]').click();
 assert.equal(f.root.querySelector('.game-draw-result'),null);assert.equal(f.root.querySelector('.game-decor-preview').dataset.previewItem,item.id);
 assert.equal(f.root.querySelector('[data-decor-filter="owned"]').getAttribute('aria-pressed'),'true');
 const target=f.root.querySelector(`[data-decor-equip="${item.id}"]`)||f.root.querySelector(`[data-decor-preview="${item.id}"]`);
 assert.equal(f.window.document.activeElement,target);
 for(const tier of ['cozy','lovely','special']){const button=f.root.querySelector(`[data-decor-tier="${tier}"]`);if(button)assert.ok(button.textContent.includes(`${before.decor.inventory.filter(i=>i.slot===slot&&i.tier===tier).length} / 8`));}
 assert.deepEqual(await rawWorld(f.indexedDB),before,'trying the result is a view change, without equipping or spending');
});

test('next enjoyment disclosure and all four routes preserve the complete paused saved world',async t=>{
 const f=await fixture(t);await f.mount();const before=await rawWorld(f.indexedDB);
 const open=()=>{f.root.querySelector('.game-secondary-menu').open=true;f.root.querySelector('[data-game-details="next-goals"]').open=true;};
 open();assert.equal(f.root.querySelectorAll('[data-next-goal]').length,6);
 f.root.querySelector('[data-next-goal="meeting"] button').click();assert.ok(f.root.querySelector('.finch-mystery-postcard'));f.root.querySelector('[data-game-close-panel]').click();
 open();f.root.querySelector('[data-next-goal="friendship"] button').click();assert.ok(f.root.querySelector('.finch-notebook'));f.root.querySelector('[data-game-close-panel]').click();
 open();const slot=f.root.querySelector('[data-next-goal="collection"] button').dataset.goalSlot;f.root.querySelector('[data-next-goal="collection"] button').click();assert.equal(f.root.querySelector('[data-decor-slot][aria-pressed="true"]').dataset.decorSlot,slot);f.root.querySelector('[data-game-close-panel]').click();
 open();f.root.querySelector('[data-next-goal="family"] button').click();assert.ok(f.root.querySelector('.game-panel-overlay[open]'));assert.equal(f.root.querySelector('.game-app').dataset.panel,'family');f.root.querySelector('[data-game-close-panel]').click();
 assert.deepEqual(await rawWorld(f.indexedDB),before,'reading suggestions and following links never awards, equips or rewrites progress');
});

test('background poll retains the open life menu reading position and nested disclosures without changing the peer save',async t=>{
 const now=Date.now();t.mock.method(Date,'now',()=>now);
 const f=await fixture(t);await f.mount();const menu=f.root.querySelector('.game-secondary-menu');menu.open=true;const goals=menu.querySelector('[data-game-details="next-goals"]');goals.open=true;menu.scrollTop=430;goals.scrollTop=35;const tabs=menu.querySelector('.game-tabs');tabs.scrollTop=72;tabs.scrollLeft=18;
 const peer=await rawWorld(f.indexedDB);bumpRevision(peer);await rawWorld(f.indexedDB,peer);await [...f.timers.values()][0]();
 const next=f.root.querySelector('.game-secondary-menu');assert.notEqual(next,menu);assert.equal(next.open,true);assert.equal(next.scrollTop,430);assert.equal(next.querySelector('[data-game-details="next-goals"]').open,true);assert.equal(next.querySelector('[data-game-details="next-goals"]').scrollTop,35);assert.equal(next.querySelector('.game-tabs').scrollTop,72);assert.equal(next.querySelector('.game-tabs').scrollLeft,18);assert.deepEqual(await rawWorld(f.indexedDB),peer);
});
test('background poll retains the scrolling odds disclosure while collection and save stay unchanged',async t=>{
 const now=Date.now();t.mock.method(Date,'now',()=>now);
 const f=await fixture(t);await f.mount();f.root.querySelector('[data-game-panel="decorate"]').click();f.root.querySelector('[data-decor-filter=all]').click();const odds=f.root.querySelector('[data-game-details="draw-odds"]');odds.open=true;odds.scrollTop=210;
 const peer=await rawWorld(f.indexedDB);bumpRevision(peer);await rawWorld(f.indexedDB,peer);await [...f.timers.values()][0]();assert.equal(f.root.querySelector('[data-game-details="draw-odds"]').scrollTop,210);assert.deepEqual(await rawWorld(f.indexedDB),peer);
});

test('same-view refresh preserves panel reading positions across the existing long screens',async t=>{
 const now=Date.now();t.mock.method(Date,'now',()=>now);const f=await fixture(t);await f.mount();
 for(const panel of ['help','settings','health','profile','roster','diary','relations','family']){
  f.root.querySelector(`[data-game-panel="${panel}"]`).click();const scroller=f.root.querySelector('.game-panel-overlay>.game-panel');scroller.scrollTop=170;
  const family=f.root.querySelector('.game-family-pan');if(family){family.scrollTop=61;family.scrollLeft=83;}
  const peer=await rawWorld(f.indexedDB);bumpRevision(peer);await rawWorld(f.indexedDB,peer);await [...f.timers.values()][0]();
  assert.equal(f.root.querySelector('.game-panel-overlay>.game-panel').scrollTop,170,panel);if(family){assert.equal(f.root.querySelector('.game-family-pan').scrollTop,61);assert.equal(f.root.querySelector('.game-family-pan').scrollLeft,83);}assert.deepEqual(await rawWorld(f.indexedDB),peer,panel);
  f.root.querySelector('[data-game-close-panel]').click();
 }
});
test('welcome reading and care sheet scroll survive refresh, but a replaced world does not inherit an old menu offset',async t=>{
 const now=Date.now();t.mock.method(Date,'now',()=>now);const f=await fixture(t);f.initial.offlineSummary={ticks:0,skipped:0,newBirds:0,fromTick:0,toTick:0};await rawWorld(f.indexedDB,f.initial);await f.mount();f.root.querySelector('.game-welcome').scrollTop=93;
 let peer=await rawWorld(f.indexedDB);bumpRevision(peer);await rawWorld(f.indexedDB,peer);await [...f.timers.values()][0]();assert.equal(f.root.querySelector('.game-welcome').scrollTop,93);assert.deepEqual(await rawWorld(f.indexedDB),peer);
 f.openBird();f.root.querySelector('.game-bird-sheet').scrollTop=144;peer=await rawWorld(f.indexedDB);bumpRevision(peer);await rawWorld(f.indexedDB,peer);await [...f.timers.values()][0]();assert.equal(f.root.querySelector('.game-bird-sheet').scrollTop,144);f.closeBird();
 const menu=f.root.querySelector('.game-secondary-menu');menu.open=true;menu.scrollTop=430;
 const replacement=savedWorld('別のおうち',202);await rawWorld(f.indexedDB,replacement);await [...f.timers.values()][0]();assert.equal(f.root.querySelector('.game-secondary-menu').scrollTop,0);assert.equal((await rawWorld(f.indexedDB)).worldId,replacement.worldId);
});

test('decoration shares the home backdrop and changes only the temporary candidate furniture',async t=>{
 const f=await fixture(t);await f.mount();
 const picture=f.root.querySelector('.game-main .game-room [data-home-background]').outerHTML;
 const ids=scope=>Object.fromEntries([...scope.querySelectorAll('[data-equipped-slot]')].map(e=>[e.dataset.equippedSlot,e.dataset.equippedItem]));
 const home=ids(f.root.querySelector('.game-main .game-room')),before=await rawWorld(f.indexedDB);
 f.root.querySelector('[data-game-panel="decorate"]').click();f.root.querySelector('[data-decor-filter=all]').click();
 const preview=()=>f.root.querySelector('.game-home-preview-viewport');
 assert.equal(preview().querySelector('[data-home-background]').outerHTML,picture);
 assert.deepEqual(ids(preview()),home);
 f.root.querySelector('[data-decor-preview="perch-rose-cozy"]').click();
 assert.deepEqual(ids(preview()),{...home,perch:'perch-rose-cozy'});
 assert.deepEqual(await rawWorld(f.indexedDB),before,'preview does not alter equipment, currency, clocks or seed');
 f.root.querySelector('[data-decor-cancel]').click();assert.deepEqual(ids(preview()),home);
 assert.deepEqual(await rawWorld(f.indexedDB),before);
});

test('event resume is explicit, persists and cannot toggle a running game back to pause',async t=>{
 const f=await fixture(t);await f.mount();
 const before=await rawWorld(f.indexedDB);
 const button=f.window.document.createElement('button');button.dataset.gameAction='resume-events';f.root.append(button);button.click();
 await until(async()=>!(await rawWorld(f.indexedDB)).paused,'event resumes saved world');
 const resumed=await rawWorld(f.indexedDB);
 assert.deepEqual(resumed.birds,before.birds);
 assert.deepEqual({...resumed.economy,seenAt:0},{...before.economy,seenAt:0});
 assert.deepEqual(resumed.diary,before.diary);
 await until(()=>!!f.root.querySelector('[data-game-action="pause"]'),'resume render');
 const again=f.window.document.createElement('button');again.dataset.gameAction='resume-events';f.root.append(again);again.click();
 await sleep(50);
 assert.equal((await rawWorld(f.indexedDB)).paused,false);
});


test('child readable settings and gacha explain rules in steps without changing the save',async t=>{
 const f=await fixture(t);await f.mount();const before=await rawWorld(f.indexedDB);f.settings();
 const settings=f.root.querySelector('.game-settings');
 assert.equal(settings.querySelectorAll('.kids-steps li').length,3);
 assert.match(settings.textContent,/約5時間36分/);assert.match(settings.textContent,/約11時間12分/);assert.match(settings.textContent,/約3.5日/);
 assert.match(settings.textContent,/少なくとも24時間/);assert.match(settings.textContent,/卵は12分、ひなは24分/);
 assert.ok(settings.querySelector('rt[aria-hidden="true"]'));
 f.root.querySelector('[data-game-close-panel]').click();f.root.querySelector('[data-game-panel="decorate"]').click();f.root.querySelector('[data-decor-filter=all]').click();
 const guide=f.root.querySelector('[data-game-details="draw-odds"]');
 assert.match(guide.textContent,/2回つづけて/);assert.match(guide.textContent,/まだ持っていないもの/);assert.match(guide.textContent,/それぞれ12.5%/);
 assert.match(guide.textContent,/何回まわせば出る、という約束ではありません/);
 assert.match(guide.textContent,/40 Gemsまで、いつまでも/);assert.match(guide.textContent,/16 Gold/);
 assert.equal(f.root.querySelector('.game-decor-intro .kids-steps').children.length,3);
 assert.deepEqual(await rawWorld(f.indexedDB),before,'reading explanations changes no saved values');
});

test('plain reset warnings explain changes and cancellation preserves the entire save',async t=>{
 const f=await fixture(t);await f.mount();f.settings();const before=await rawWorld(f.indexedDB);
 f.root.querySelector('[data-game-action="reset-state"]').click();
 for(const [kind,phrase] of [['care','今の数字がそれより高いときは、下げません'],['furniture','集めた家具'],['all','消えるもの']]){
  f.root.querySelector(`[data-reset-kind="${kind}"]`).click();
  const dialog=f.root.querySelector('.game-reset-dialog');assert.match(dialog.textContent,new RegExp(phrase));assert.match(dialog.textContent,/残るもの/);
  if(kind==='all'){dialog.querySelector('[data-game-action="reset-confirm"]').click();assert.match(dialog.textContent,/最後の確認/);assert.match(dialog.textContent,/おもち1羽/);}
  dialog.querySelector('[data-game-action="reset-back"]').click();
 }
 f.root.querySelector('[data-game-action="reset-cancel"]').click();
 assert.deepEqual(await rawWorld(f.indexedDB),before);
});
