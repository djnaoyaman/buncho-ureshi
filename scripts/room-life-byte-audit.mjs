import {readFileSync as read,writeFileSync as write,existsSync,readdirSync as ls} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const hash=b=>createHash('sha256').update(b).digest('hex');
const oldPath=process.env.RUNNER_TEMP+'/pinned';
const file='site/game-protected-baseline.json';
const base=JSON.parse(read(oldPath+'/'+file));
assert.equal(process.env.PIN,'69e09b15d22ca9f0eebea5bd0b006265d722721f');
assert.equal(Object.keys(base.files).length,866);
assert.equal(base.startupHistory.length,197);
assert.deepEqual(JSON.parse(read(file)),base);
const byteHash=(dir,p)=>hash(read(dir+'/'+p));
assert.equal(hash(read(oldPath+'/'+file)),'b291be689e438937bc6e1741095253e97645bcfda840947143731f39a15108fe'); // Exact preimage already rebuilt and verified in run 52939524077.
const chunk='game-fast/src/chunk-TP6EYCAG.js';
const chunkHash='23df5adec03c221a4947133e5c2dec895e5106f173fcf7c9595573b132e1b5d1';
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
 next(p,byteHash('dist',p));
}
const targets=JSON.parse(read('room-life-audit-targets.json'));
assert.equal(Object.keys(targets).length,143);
const modules=[
 'caption-clearance','drink-anchor','garden-comparison-card-links','garden-memory-trail',
 'garden-pair-water-art','garden-pair-water-card','home-boat-choice','home-ladder-choice',
 'home-perch-discovery-ui','home-perch-discovery','home-perch-rest-entry','home-signal-encore',
 'home-swing-invitation-ui','home-swing-invitation','home-toy-discovery-targets','home-toy-discovery',
 'home-window-choice','lovely-targets','lovely','studio-draft-exit','studio-draft-gate','water-workshop'
].map(x=>'src/'+x+'.js').sort();
const seen=new Set();
for(const dir of ['game-fast/src','src','game-art/furniture']){
 for(const name of ls('dist/'+dir)){
  const p=dir+'/'+name;
  if(dir==='src'&&!modules.includes(p))continue;
  if(dir==='game-art/furniture'){
   const id=name.split('-v')[0];
   if(!Object.hasOwn(targets,id))continue;
   assert(!seen.has(id));seen.add(id);
   assert.equal(byteHash('dist',p),targets[id],p);
  }
  next(p,byteHash('dist',p));
 }
}
assert.equal(seen.size,143);
assert.deepEqual(Object.keys(added).filter(p=>p.startsWith('src/')).sort(),modules);
for(const p of modules)assert.equal(added[p],byteHash('dist',p),p);
const nextFiles={...base.files,...changed,...added};
const undo=structuredClone(nextFiles);
for(const p of Object.keys(added))delete undo[p];
for(const p of Object.keys(changed))undo[p]=base.files[p];
assert.deepEqual(undo,base.files);
const result={base:process.env.PIN,previousSource:base.source,changed,added,archived:{[chunk]:chunkHash}};
write('room-life-byte-delta.json',JSON.stringify(result,null,2)+'\n');
console.log('BYTE_AUDIT_SUMMARY',Object.keys(base.files).length,base.startupHistory.length,Object.keys(changed).length,Object.keys(added).length,Object.keys(nextFiles).length);
console.log('BYTE_AUDIT_JSON',JSON.stringify(result));
