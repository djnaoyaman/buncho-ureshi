// Build a room-only fetch graph from the already versioned modules. Keep the
// original module URLs for shared state, deferred site/sound loads and probes.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const src = path.join(dist, 'src');
const out = path.join(dist, 'game-fast/src');
const entries = { app: 'app.js', game: 'game.js', 'encounter-ui': 'encounter-ui.js' };
const htmlPath = path.join(dist,'game/index.html');
const html = await readFile(htmlPath,'utf8');
const prev = html.match(/<script type="module" src="(src\/app\.js\?v=[^"]+)"/)?.[1];
assert.ok(prev);
const separate = new Set(Object.values(entries));
const placeholder = '000000000000';
const canonical = new Set();
const common = {
  absWorkingDir: src, bundle: true, write: false, metafile: true,
  format: 'esm', platform: 'browser', target: 'esnext', charset: 'utf8',
  splitting: true, treeShaking: false, outdir: out,
  entryNames: '[name]', chunkNames: 'chunk-[hash]', legalComments: 'inline'
};
function resolver(analysis) {
  return {
    name: 'versioned-room-modules',
    setup(b) {
      b.onResolve({ filter: /^\./ }, args => {
        if (args.kind === 'entry-point') return;
        const [name, query] = args.path.split('?');
        const absolute = path.resolve(args.resolveDir, name);
        const rel = path.relative(src, absolute).split(path.sep).join('/');
        assert.ok(!rel.startsWith('../') && query?.startsWith('v='), args.path);
        if (args.kind === 'dynamic-import' || (!analysis && canonical.has(rel)))
          return { path: '../../src/' + rel + '?' + query, external: true };
        if (!analysis && separate.has(rel))
          return { path: './' + rel + '?v=' + placeholder, external: true };
        return { path: absolute };
      });
      if (!analysis) b.onLoad({ filter: /\.js$/ }, async args => {
        const rel = path.relative(src, args.path).split(path.sep).join('/');
        let contents = await readFile(args.path, 'utf8');
        // Asset URL expressions must still see the original module's directory.
        // The base is reconstructed without requesting that original module.
        contents = contents.replaceAll('import.meta.url',
          'new URL(' + JSON.stringify('../../src/' + rel) + ', import.meta.url).href');
        return { contents, loader: 'js', resolveDir: path.dirname(args.path) };
      });
    }
  };
}
// Preserve the full dependency closure of the shared state interfaces. Other
// code, including the optional atlas/editor, can still use these exact URLs.
const roots = ['engine.js', 'game-store.js', 'garden-actor-flight.js', 'game-chrome.js',
  'analytics.js', 'storage.js', 'studio-transfer.js', 'garden-raptor-controller.js'];
const analysis = await build({...common, entryPoints: roots.map(p => path.join(src,p)),
  plugins: [resolver(true)]});
for (const file of Object.keys(analysis.metafile.inputs)) canonical.add(file);
const packed = await build({...common,
  entryPoints: Object.fromEntries(Object.entries(entries).map(([key,file]) => [key,path.join(src,file)])),
  plugins:[resolver(false)]});
for (const file of Object.keys(packed.metafile.inputs)) {
  assert.ok(!canonical.has(file), 'Shared module bundled twice: ' + file);
}
const hash = createHash('sha256');
for (const f of [...packed.outputFiles].sort((a,b)=>path.basename(a.path).localeCompare(path.basename(b.path),'en'))) {
  hash.update(path.basename(f.path)).update(f.contents);
}
// Preserve the original brand/game/site version chain as well as the pack content hash.
const originalVersion = prev.split('?v=')[1];
assert.match(originalVersion, /^[a-f0-9-]+$/);
const version = originalVersion + '-' + hash.digest('hex').slice(0,12);
await mkdir(out, {recursive:true});
for (const f of packed.outputFiles) {
  const code = f.text
    .replace(/(from |import )"(\.\/(?:app|game|encounter-ui)\.js)\?v=000000000000"/g,
      '$1"$2?v=' + version + '"')
    .replace(/(from |import )"(\.\/chunk-[A-Z0-9]+\.js)"/g,
      '$1"$2?v=' + version + '"');
  assert.ok(!code.includes('?v=' + placeholder));
  await writeFile(f.path, code);
}
// Use at most six preloads and select the ones that most reduce the real
// static dependency depth. No optional module or media is hinted.
const entry = 'game-fast/src/app.js?v=' + version;
const graph = new Map();
async function discover(url) {
  if (graph.has(url)) return;
  const source = await readFile(path.join(dist, url.split('?')[0]),'utf8');
  const refs = [...source.matchAll(/(?:from\s*|import\s*)["'](\.[^"']+\.js(?:\?[^"']*)?)["']/g)];
  const children = refs.map(([,ref]) => {
    assert.ok(ref.includes('?v='), 'Unversioned import: ' + ref);
    return path.posix.normalize(path.posix.join(path.posix.dirname(url),ref));
  });
  graph.set(url,children);
  for (const child of children) await discover(child);
}
function distances(starts) {
  const d = new Map(starts.map(s=>[s,1]));
  for (const [url,depth] of d) for (const child of graph.get(url))
    if (!d.has(child)) d.set(child,depth+1);
  return [Math.max(...d.values()), [...d.values()].reduce((a,b)=>a+b,0)];
}
await discover(prev);
const before = graph.size;
graph.clear();
await discover(entry);
assert.ok(graph.size <= 60 && graph.size < before, 'Startup request budget: ' + graph.size);
const hints = [];
const depth = distances([entry])[0];
while (hints.length < 6 && distances([entry,...hints])[0] > 2) {
  const candidates = [...graph.keys()].filter(x=>x!==entry&&!hints.includes(x));
  candidates.sort((a,b)=>{
    const da=distances([entry,...hints,a]), db=distances([entry,...hints,b]);
    return da[0]-db[0] || da[1]-db[1] || a.localeCompare(b,'en');
  });
  hints.push(candidates[0]);
}
assert.ok(distances([entry,...hints])[0] <= 3 && distances([entry,...hints])[0] < depth);
const tags = hints.map(h=>`<link rel="modulepreload" href="${h}">`).join('');
await writeFile(htmlPath,html.replace('src="'+prev+'"','src="'+entry+'"')
  .replace(/<link rel="modulepreload" href="[^"]+">/g,'').replace('</head>',tags+'</head>'));
console.log(`Game startup: ${before} -> ${graph.size} static modules, ${depth} -> ${distances([entry,...hints])[0]} discovery rounds, ${canonical.size} canonical modules.`);
