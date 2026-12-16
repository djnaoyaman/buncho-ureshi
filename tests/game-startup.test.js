import test from 'node:test';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

test('only game document has an inline startup shell before scripts execute', async () => {
  const game = await readFile(new URL('../dist/game/index.html', import.meta.url), 'utf8');
  assert.match(game, /<html[^>]+data-game-startup="pending"/);
  assert.match(game, /id="game-startup-style"/);
  assert.match(game, /html\[data-game-startup\] \.site-header/);
  assert.match(game, /class="game-startup"/);
  assert.match(game, /ひらかないときは、もういちど/);
  assert.match(game, /JavaScriptを有効にするとあそべます/);
  assert.doesNotMatch(game, /<h2>文鳥の庭をめぐる<\/h2>/);
  assert(game.indexOf('id="game-startup-style"') < game.indexOf('src/analytics-loader.js'));
  for (const path of ['index.html', 'encyclopedia/index.html', 'studio/index.html']) {
    const site = await readFile(new URL('../dist/' + path, import.meta.url), 'utf8');
    assert.doesNotMatch(site, /data-game-startup|id="game-startup-style"|class="game-startup"/);
  }
});

test('startup hints reuse exact static imports and limit discovery to three parallel rounds', async () => {
  const root = new URL('../dist/', import.meta.url);
  const html = await readFile(new URL('game/index.html', root), 'utf8');
  assert.match(html, /<script src="src\/analytics-loader\.js\?v=[a-f0-9]+" async>/);
  const entry = html.match(/<script type="module" src="([^"]+)"/)[1];
  const hints = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)]
    .map(match => match[1]);
  assert.equal(hints.length, new Set(hints).size);
  assert.ok(hints.length <= 6);
  const graph = new Map();
  async function depth(starts) {
    const seen = new Set(starts);
    let layer = [...seen], rounds = 0;
    while (layer.length) {
      rounds++;
      const next = [];
      for (const url of layer) {
        if (!graph.has(url)) {
          const source = await readFile(new URL(url), 'utf8');
          const imports = [...source.matchAll(/(?:from\s*|import\s*)["'](\.[^"']+\.js(?:\?[^"']*)?)["']/g)];
          graph.set(url, imports.map(m => new URL(m[1], url).href));
        }
        for (const child of graph.get(url)) {
          if (!seen.has(child)) { seen.add(child); next.push(child); }
        }
      }
      layer = next;
    }
    return rounds;
  }
  const first = new URL(entry, root).href;
  const before = await depth([first]);
  assert.ok(graph.size <= 60, "Room startup module budget: " + graph.size);
  for (const url of graph.keys()) {
    assert.doesNotMatch(new URL(url).pathname, /\/(?:pet-sounds|pet-sound-pcm)\.js$/);
  }
  // A stalled editor or species atlas must never block the room.
  for (const url of graph.keys()) {
    assert.doesNotMatch(new URL(url).pathname, /\/(?:studio|metadata|editorial-parallax|editorial-photo-focus|morph-ui|morphs|morph-photos|quizzes|photos)\.js$/);
  }
  const urls = hints.map(h => new URL(h, root).href);
  for (const url of urls) assert.ok(graph.has(url), 'not a static dependency: ' + url);
  const after = await depth([first, ...urls]);
  assert.ok(after <= 3 && after < before, 'module discovery rounds ' + before + ' -> ' + after);
});

test('game styles keep the full cascade in the shared logo sheet and one versioned bundle', async () => {
  const root = new URL('../dist/', import.meta.url);
  const html = await readFile(new URL('game/index.html', root), 'utf8');
  const css = await readFile(new URL('src/game-entry.css', root), 'utf8');
  const version = createHash('sha256').update(css).digest('hex').slice(0, 12);
  const logo = await readFile(new URL('src/style.css', root));
  const logoVersion = createHash('sha256').update(logo).digest('hex').slice(0, 12);
  assert.deepEqual(html.match(/<link rel="stylesheet"[^>]+>/g), [
    '<link rel="stylesheet" href="src/style.css?v=' + logoVersion + '">',
    '<link rel="stylesheet" href="src/game-entry.css?v=' + version + '">'
  ]);
  assert.doesNotMatch(logo.toString(), /@import\b/i);
  assert.doesNotMatch(css, /@import\b/i);
  // Order of the original head, with game.css's four imports in their original slots.
  const order = ['studio', 'game-music', 'garden-story-scenes', 'garden-showcase',
    'game-keepsake-card', 'game-keepsake-bookmark', 'game', 'preservation-box',
    'game-help-guide', 'diary-paper', 'consultation-letter', 'life-care',
    'caretaker-recruitment', 'memorial', 'encounter-ui', 'garden-about-booklet',
    'garden-friend-cards', 'relationship-map', 'morph-ui'];
  const parts = await Promise.all(order.map(async name => {
    const source = await readFile(new URL('src/' + name + '.css', root), 'utf8');
    return name === 'game' ? source.split('\n').slice(4).join('\n') : source;
  }));
  assert.ok(css === parts.join('\n'), 'Game rules changed or were reordered');
});

test('only an idle foreground game entry can automatically retry, never a reload or a mounted room', async () => {
  const root = new URL('../dist/', import.meta.url);
  const html = await readFile(new URL('game/index.html', root), 'utf8');
  const source = await readFile(new URL('src/game-startup-retry.js', root), 'utf8');
  const version = createHash('sha256').update(source).digest('hex').slice(0,12);
  assert.ok(html.includes('<script async src="src/game-startup-retry.js?v=' + version + '"></script>'));
  function simulate({type='navigate', online=true, visibility='visible', event, mounted=false, latest=0} = {}) {
    let now = 0, timer, reloads = 0;
    const handlers = {};
    const target = {addEventListener(name, handler) { handlers[name] = handler; }};
    const shell = {isConnected:true, querySelector:() => target};
    const dataset = {gameStartup:'pending'};
    runInNewContext(source, {
      document:{documentElement:{dataset}, querySelector:() => shell, visibilityState:visibility},
      window:target, navigator:{onLine:online}, location:{reload() { reloads++; }},
      performance:{now:() => now, getEntriesByType:kind => kind === 'navigation' ? [{type}] :
        [{name:'https://example.test/src/game.js?v=1',responseEnd:latest}]},
      setTimeout(fn, ms) { timer = {fn, ms}; return timer; },
      clearTimeout(id) { if (timer === id) timer = null; }
    });
    if (mounted) delete dataset.gameStartup;
    if (event) handlers[event]();
    for (let i=0; timer && i<3; i++) {
      const current = timer;
      timer = null;
      now += current.ms;
      current.fn();
    }
    return {reloads, now};
  }
  assert.deepEqual(simulate(), {reloads:1, now:12000});
  assert.deepEqual(simulate({latest:11000}), {reloads:1, now:23000});
  for (const options of [{type:'reload'}, {type:'back_forward'}, {visibility:'hidden'},
    {online:false}, {mounted:true}, {event:'pagehide'}, {event:'click'}]) {
    assert.equal(simulate(options).reloads, 0);
  }
});
