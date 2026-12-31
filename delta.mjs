import {readFileSync as read,writeFileSync as write,existsSync,readdirSync as ls,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const hash=b=>createHash('sha256').update(b).digest('hex');
const oldPath=process.env.RUNNER_TEMP+'/pinned';
const file='site/game-protected-baseline.json';
const base=JSON.parse(read(oldPath+'/'+file));
const check=(x,dir)=>{for(const [p,h] of Object.entries(x.files))assert.equal(hash(read(dir+'/'+p)),h,p)};
assert.equal(Object.keys(base.files).length,866);
assert.equal(base.startupHistory.length,197);
check(base,oldPath+'/dist');
const b=JSON.parse(read(file));
const undo=structuredClone(b);
const verify=()=>{
 const edge=undo.startupHistory.pop();
 assert.equal(edge.base,process.env.PIN);
 for(const [p,h] of Object.entries(edge.added)){assert.equal(undo.files[p],h);delete undo.files[p];}
 for(const [p,h] of Object.entries(edge.changed)){assert.notEqual(undo.files[p],h);undo.files[p]=h;}
 undo.source=edge.previousSource;
 assert.deepEqual(undo,base);
 check(b,'dist');
 console.log('REVERSE_MATCH',Object.keys(base.files).length,base.startupHistory.length,'BUILT',Object.keys(b.files).length,b.startupHistory.length);
};
if(process.argv[2]==='verify')verify();
else{
 assert.deepEqual(b,base);
 const edge={base:process.env.PIN,previousSource:b.source,changed:{},added:{},removed:{},reason:'Isolated preview of visiting, perch, swing, studio and 143 room items. Recalculate on the actual release parent.'};
 const next=(p,h)=>{if(b.files[p]===h)return;
   if(b.files[p])edge.changed[p]=b.files[p];else edge.added[p]=h;
   b.files[p]=h;
 };
 for(const p of Object.keys(base.files)){
   if(!existsSync('dist/'+p)){
     assert.match(p,/^game-fast\/src\/chunk-[A-Z0-9]+\.js$/);
     const bytes=read(oldPath+'/dist/'+p);
     assert.equal(hash(bytes),base.files[p]);
     assert(!existsSync('public/'+p));
     mkdirSync('public/game-fast/src',{recursive:true});
     write('public/'+p,bytes);
     console.log('PREVIEW_ARCHIVE',p,hash(bytes));
   }else next(p,hash(read('dist/'+p)));
 }
 const targets=JSON.parse(read('targets.json'));
 assert.equal(Object.keys(targets).length,143);
 const seen=new Set();
 for(const dir of ['game-fast/src','src','game-art/furniture']){
   for(const name of ls('dist/'+dir)){
     const p=dir+'/'+name;
     if(dir==='src'&&!/^(?:garden-pair-water-(art|card)|garden-memory-trail|garden-comparison-card-links|home-perch-(discovery(-ui)?|rest-entry)|studio-draft-(gate|exit)|home-ladder-choice|home-window-choice|home-boat-choice|caption-clearance|home-toy-discovery(-targets)?|water-workshop|lovely(-targets)?|drink-anchor|home-swing-invitation(-ui)?|home-signal-encore)\.js$/.test(name))continue;
     if(dir==='game-art/furniture'){
       const id=name.split('-v')[0];
       if(!Object.hasOwn(targets,id))continue;
       assert(!seen.has(id));seen.add(id);assert.equal(hash(read('dist/'+p)),targets[id],p);
     }
     next(p,hash(read('dist/'+p)));
   }
 }
 assert.equal(seen.size,143);
 const modules=[
  "src/caption-clearance.js",
  "src/drink-anchor.js",
  "src/garden-comparison-card-links.js",
  "src/garden-memory-trail.js",
  "src/garden-pair-water-art.js",
  "src/garden-pair-water-card.js",
  "src/home-boat-choice.js",
  "src/home-ladder-choice.js",
  "src/home-perch-discovery-ui.js",
  "src/home-perch-discovery.js",
  "src/home-perch-rest-entry.js",
  "src/home-signal-encore.js",
  "src/home-swing-invitation-ui.js",
  "src/home-swing-invitation.js",
  "src/home-toy-discovery-targets.js",
  "src/home-toy-discovery.js",
  "src/home-window-choice.js",
  "src/lovely-targets.js",
  "src/lovely.js",
  "src/studio-draft-exit.js",
  "src/studio-draft-gate.js",
  "src/water-workshop.js"
];
 assert.deepEqual(Object.keys(edge.added).filter(x=>x.startsWith('src/')).sort(),modules);
 for(const name of ls('dist/src'))if(name.endsWith('.js')){
   const p='src/'+name;
   if(!Object.hasOwn(base.files,p)&&!modules.includes(p))continue;
   assert.equal(b.files[p],hash(read('dist/'+p)),p);
 }
 console.log('PREVIEW_MODULES',modules.length,modules.join(','));
 b.files=Object.fromEntries(Object.entries(b.files).sort(([a],[z])=>a<z?-1:a>z?1:0));
 b.source=process.env.PIN+' + isolated-room-preview';
 b.startupHistory.push(edge);
 console.log('PREVIEW_DELTA',Object.keys(edge.changed).length,Object.keys(edge.added).length,seen.size);
 // Only the throwaway runner copy is modified. No release baseline is committed.
 write(file,JSON.stringify(b,null,2)+'\n');
}
