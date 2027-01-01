import {readFileSync as read,writeFileSync as write,existsSync,readdirSync as ls} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const hash=b=>createHash('sha256').update(b).digest('hex');
const oldPath=process.env.RUNNER_TEMP+'/pinned';
const file='site/game-protected-baseline.json';
const base=JSON.parse(read(oldPath+'/'+file));
assert.equal(process.env.PIN,'aacd964dd09112929bde70d5ec9674fb9cdb6bc7');
assert.equal(Object.keys(base.files).length,1036);
assert.equal(base.startupHistory.length,200);
assert.deepEqual(JSON.parse(read(file)),base);
const byteHash=(dir,p)=>hash(read(dir+'/'+p));
assert.equal(hash(read(oldPath+'/'+file)),'dddf29a4fb4503d7f21489abe58479d912e020225df12d17067d863eb19cd02d');
const chunk='game-fast/src/chunk-EOYOCBQQ.js';
const chunkHash='6de69b781f636d76505d7e9e2c7cb950de0f800657470566371455e5ca2e528c';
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
 if(base.files[p]!==digest) assert((p==='src/game-entry.css'||Object.hasOwn(base.startupHistory.at(-1).changed,p)||Object.hasOwn(base.startupHistory.at(-1).added,p)) && /^(?:src\/(?:data\/)?[^/]+\.js|src\/game(?:-entry)?\.css|game-fast\/src\/(?:app|game|encounter-ui)\.js|game\/index\.html)$/.test(p),'unexpected protected output mutation: '+p);
 next(p,digest);
}
const scope=JSON.parse(read('docs/qa/decor-shelf-polish-scope.json'));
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
write('decor-shelf-byte-delta.json',JSON.stringify(result,null,2)+'\n');
console.log('BYTE_AUDIT_SUMMARY',Object.keys(base.files).length,base.startupHistory.length,Object.keys(changed).length,Object.keys(added).length,Object.keys(nextFiles).length);
console.log('BYTE_AUDIT_JSON',JSON.stringify(result));
