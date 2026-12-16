// Game entry only. Keep build.mjs (part of every cache key) and the
// shared modules byte-identical. The renewal build verifies this output.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const file = new URL('../dist/game/index.html', import.meta.url);
const html = await readFile(file, 'utf8');
const app = await readFile(new URL('../src/app.js', file), 'utf8');
const version = app.match(/from ["']\.\/game\.js\?v=([a-f0-9]+)["']/)?.[1];
assert.ok(version, 'Expected a versioned game import');

// Start the branches with the longest chains in parallel. These are all
// mandatory static imports, never optional media or speculative next pages.
const branches = ['game', 'encounter-controller', 'encounter-ui',
  'garden-trail-runtime', 'garden-about-booklet'];
const hints = branches.map(name =>
  `<link rel="modulepreload" href="src/${name}.js?v=${version}">`
).join('');
const loader = /<script src="src\/analytics-loader\.js\?v=[a-f0-9]+">/;
assert.ok(loader.test(html) && !html.includes('rel="modulepreload"'));
// The game head lists adjacent, unconditional styles in cascade order.
// Keep the output beside its inputs so relative assets resolve identically.
// Reject new import forms instead of silently losing media/layer conditions.
const links = [...html.matchAll(/<link rel="stylesheet" href="src\/([\w-]+\.css)\?v=[a-f0-9]+">/g)];
// Preserve the separately versioned site logo sheet and reuse its cache.
assert.equal(links.shift()?.[1], 'style.css');
const block = links.map(m => m[0]).join('');
assert.ok(links.length && html.includes(block), 'Expected adjacent game styles');
const readStyle = name => readFile(new URL('../src/' + name, file), 'utf8');
const styles = [];
for (const [, name] of links) {
  let css = await readStyle(name);
  let match;
  while ((match = css.match(/^@import url\('\.\/([\w-]+\.css)\?v=[a-f0-9]+'\);\n/))) {
    styles.push(await readStyle(match[1]));
    css = css.slice(match[0].length);
  }
  styles.push(css);
}
const bundle = styles.join('\n');
assert.doesNotMatch(bundle, /@import\b|@namespace\b|@charset\b/i);
const hash = createHash('sha256').update(bundle).digest('hex').slice(0, 12);
await writeFile(new URL('../src/game-entry.css', file), bundle);
const stylesheet = '<link rel="stylesheet" href="src/game-entry.css?v=' + hash + '">';
const retry = await readFile(new URL('../src/game-startup-retry.js', file));
const retryVersion = createHash('sha256').update(retry).digest('hex').slice(0, 12);
const retryScript = '<script async src="src/game-startup-retry.js?v=' + retryVersion + '"></script>';
const entry = '<script type="module" src="src/app.js?';
assert.ok(html.indexOf('class="game-startup"') < html.indexOf(entry));
// Reuse the exact same content-addressed title image in the static shell and
// mounted room. Keep the full-resolution PNG for the original site artwork.
const titleImage = 'game-title-c943fd309d38.webp';
const titleBytes = await readFile(new URL('../game-art/' + titleImage, file));
assert.ok(titleImage.includes(createHash('sha256').update(titleBytes).digest('hex').slice(0, 12)));
assert.ok(app.includes('game-art/' + titleImage));
assert.equal(html.split('game-art/game-title.png').length, 2);
const ready = html.replace('game-art/game-title.png', 'game-art/' + titleImage).replace(entry, retryScript + entry).replace(block, stylesheet).replace(loader, tag => tag.slice(0, -1) + ' async>')
  .replace('</head>', hints + '</head>');
await writeFile(file, ready);
