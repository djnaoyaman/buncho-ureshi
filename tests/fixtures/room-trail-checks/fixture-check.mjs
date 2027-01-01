import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const roomRoot=path.resolve(process.argv[2]??'.');
const {validateWorld,DECOR_COLORS,DECOR_TIERS}=await import(pathToFileURL(path.join(roomRoot,'src/engine.js')));
const {colorPlayWorld}=await import(pathToFileURL(path.join(roomRoot,'tests/fixtures/color-play.js')));
const entries=JSON.parse(fs.readFileSync(new URL('./hanging-48.json',import.meta.url)));
assert.equal(entries.length,48);assert.equal(new Set(entries.map(x=>x.id)).size,48);
const records=[];
for(const {id:color} of DECOR_COLORS)for(const {id:tier} of DECOR_TIERS){
 const w=colorPlayWorld(); w.decor.lifetimePoints=480;
 for(const slot of ['swing','toy']){
  const id=slot+'-'+color+'-'+tier, entry=entries.find(x=>x.id===id);
  assert(entry, id); assert.equal(entry.color,color); assert.equal(entry.tier,tier);
  if(!w.decor.inventory.some(i=>i.id===id))w.decor.inventory.push({id,slot,color,tier});
  w.decor.equipped[slot]=id;
 }
 validateWorld(w);
 assert.equal(w.decor.equipped.swing,'swing-'+color+'-'+tier);
 assert.equal(w.decor.equipped.toy,'toy-'+color+'-'+tier);
 records.push({color,tier,result:'valid'});
}
assert.equal(records.length,24);
console.log(JSON.stringify({validated:records.length,items:entries.length,records},null,2));
