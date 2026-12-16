import test from 'node:test';
import assert from 'node:assert/strict';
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
  for (const url of graph.keys()) {
    assert.doesNotMatch(new URL(url).pathname, /\/(?:pet-sounds|pet-sound-pcm)\.js$/);
  }
  const urls = hints.map(h => new URL(h, root).href);
  for (const url of urls) assert.ok(graph.has(url), 'not a static dependency: ' + url);
  const after = await depth([first, ...urls]);
  assert.ok(after <= 3 && after < before, 'module discovery rounds ' + before + ' -> ' + after);
});
