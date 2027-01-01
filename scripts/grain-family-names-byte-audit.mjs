import {readFileSync as read,writeFileSync as write,existsSync,readdirSync as ls} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const hash=b=>createHash('sha256').update(b).digest('hex');
const oldPath=process.env.RUNNER_TEMP+'/pinned';
const file='site/game-protected-baseline.json';
const base=JSON.parse(read(oldPath+'/'+file));
assert.equal(process.env.PIN,'5314837cb219ca11a3c641fdd06a32ac7a6272df');
assert.equal(Object.keys(base.files).length,1037);
assert.equal(base.startupHistory.length,201);
assert.deepEqual(JSON.parse(read(file)),base);
const byteHash=(dir,p)=>hash(read(dir+'/'+p));
assert.equal(hash(read(oldPath+'/'+file)),'56d7ef32c6c9f4a1e26992f6e541e7d98c1287c56c10c22edd633f9f4836b153');
const chunk='game-fast/src/chunk-QCJZLJZQ.js';
const chunkHash='8e1bbaebad6f937a5f6b49924d3ca38b3430693ae81cf0e74e3b348502840f22';
assert.equal(base.files[chunk],chunkHash);
assert.equal(byteHash('public',chunk),chunkHash);
assert.equal(byteHash('dist',chunk),chunkHash);
const changed={},added={};
const next=(p,h)=>{
 if(base.files[p]===h)return;
 if(Object.hasOwn(base.files,p))changed[p]=h;else added[p]=h;
};
for(const p of Object.keys(base.files)){
 assert(existsSync('dist/'+p),p);
 const digest=byteHash('dist',p);
 // Versioned protected scripts and the game document can change; no image, audio, old startup chunk or content asset may change in this release.
 if(base.files[p]!==digest) assert((['src/game-entry.css','src/engine.js','src/bird-names.js','src/game.js'].includes(p)||Object.hasOwn(base.startupHistory.at(-1).changed,p)||Object.hasOwn(base.startupHistory.at(-1).added,p)) && /^(?:src\/(?:data\/)?[^/]+\.js|src\/game(?:-entry)?\.css|game-fast\/src\/(?:app|game|encounter-ui)\.js|game\/index\.html)$/.test(p),'unexpected protected output mutation: '+p);
 next(p,digest);
}
const scope=JSON.parse(read('docs/qa/grain-family-names-scope.json'));
assert.equal(scope.baseCommit,process.env.PIN);
for(const [p,edge] of Object.entries(scope.changedSource)){
 assert.equal(byteHash(oldPath,p),edge.before,p);
 assert.equal(byteHash('.',p),edge.after,p);
 const lines=read(p,'utf8').split('\n');
 for(const {at,before,after} of [...edge.edits].reverse()){
  assert.deepEqual(lines.slice(at,at+after.length),after,p);
  lines.splice(at,after.length,...before);
 }
 assert.equal(hash(Buffer.from(lines.join('\n'))),edge.before,p);
}
const modules=Object.keys(scope.addedSource).sort();
for(const p of modules){
 assert.equal(byteHash('.',p),scope.addedSource[p],p);
 assert(!Object.hasOwn(base.files,p),p);
 next(p,byteHash('dist',p));
}
for(const name of ls('dist/game-fast/src')){
 const p='game-fast/src/'+name;
 if(!Object.hasOwn(base.files,p))assert(/^chunk-[A-Z0-9]+\.js$/.test(name),p);
 next(p,byteHash('dist',p));
}
assert.deepEqual(Object.keys(added).filter(p=>p.startsWith('src/')).sort(),modules);
const nextFiles={...base.files,...changed,...added};
const undo=structuredClone(nextFiles);
for(const p of Object.keys(added))delete undo[p];
for(const p of Object.keys(changed))undo[p]=base.files[p];
assert.deepEqual(undo,base.files);
const result={base:process.env.PIN,previousSource:base.source,changed,added,archived:{[chunk]:chunkHash}};
write('grain-family-names-byte-delta.json',JSON.stringify(result,null,2)+'\n');
console.log('BYTE_AUDIT_SUMMARY',Object.keys(base.files).length,base.startupHistory.length,Object.keys(changed).length,Object.keys(added).length,Object.keys(nextFiles).length);
console.log('BYTE_AUDIT_JSON',JSON.stringify(result));
