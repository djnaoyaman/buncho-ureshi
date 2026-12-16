// Game document only. Keep build.mjs (part of every cache key) and the
// shared modules byte-identical. The renewal build verifies this output.
import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const file = new URL('../dist/game/index.html', import.meta.url);
const html = await readFile(file, 'utf8');
const app = await readFile(new URL('../src/app.js', file), 'utf8');
const version = app.match(/from ["']\.\/game\.js\?v=([a-f0-9]+)["']/)?.[1];
assert.ok(version, 'Expected a versioned game import');

// Start the branches with the longest chains in parallel. These are all
// mandatory static imports, never optional media or speculative next pages.
const branches = ['game', 'encounter-controller', 'encounter-ui',
  'garden-trail-runtime', 'encounter-pet-response', 'garden-about-booklet'];
const hints = branches.map(name =>
  `<link rel="modulepreload" href="src/${name}.js?v=${version}">`
).join('');
const loader = /<script src="src\/analytics-loader\.js\?v=[a-f0-9]+">/;
assert.ok(loader.test(html) && !html.includes('rel="modulepreload"'));
const ready = html.replace(loader, tag => tag.slice(0, -1) + ' async>')
  .replace('</head>', hints + '</head>');
await writeFile(file, ready);
