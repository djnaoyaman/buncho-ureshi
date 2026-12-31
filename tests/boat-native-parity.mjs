// Pass verified source file containing the existing native boatPlay region.
// Evaluates the actual legacy renderer with inert visual-only stubs.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fixture,cases,stages,colors} from './fixtures/boat-choice.mjs';
import {openBoatChoice as open,advanceBoatChoice as advance} from '../src/home-boat-choice.js';
if(!process.argv[2])throw Error('Pass source including native boatPlay');
const source=readFileSync(process.argv[2],'utf8');
const start=source.indexOf('const boatPosition=turn=>'),end=source.indexOf('  function useBoat(button)',start);
assert.ok(start>=0&&end>start);
const block=source.slice(start,end);
const legacy=new Function('boatRest','roomKey','birdSvg','boatHull','escape','fieldPending','economyPending',
 block+'\nreturn boatPlay;')(()=>false,id=>id==='paper-aqua-cozy'?'ripple':id==='paper-sky-cozy'?'mirror':'other',
 (color,stage,pose)=>'<span></span>','<path/>',x=>x,false,false);
let frames=0,operations=0;
for(const profile of Object.keys(cases))for(const stage of stages)for(const color of colors)for(const p of ['mint','sky','aqua']){
 const {w,b,c}=fixture(profile,stage,color),paper='paper-'+p+'-cozy';
 w.decor.equipped.paper=paper;w.decor.inventory[1]={id:paper,slot:'paper',color:p,tier:'cozy'};
 for(let mask=0;mask<16;mask++){
  let t=open(w,b,c),native='start';
  for(let i=0;i<5;i++){
   const html=legacy(b,native,true,paper);
   const m=html.match(/data-room-pose="([^"]+)" style="position:absolute;display:grid;width:25%;left:([\d.]+)%;bottom:(\d+)%"/);
   const pos=html.match(/data-boat-shore="([^"]+)" transform="translate\((\d+) 92\) scale\(([^ ]+) /);
   const line=html.match(/<span role="status"[^>]+>([^<]+)<\/span>/)?.[1];
   const mark=html.match(/data-boat-reply="([^"]+)"/)?.[1]??null;
   assert.ok(m&&pos&&line);
   const scene=t.scene;
   assert.equal(scene.pose,m[1]);assert.equal(scene.birdX,Number(m[2])+12.5);assert.equal(scene.birdBottom,Number(m[3]));
   assert.equal(scene.boatX,Number(pos[2]));assert.equal(scene.shore,pos[1]);
   assert.equal(scene.reverseHull,pos[3].startsWith('-'));assert.equal(scene.mark,mark);assert.equal(scene.line,line);
   assert.ok(html.includes('data-boat-surface="'+scene.surface+'"'));
   assert.equal(scene.nativeTurn,native);
   frames++;
   if(i<4){
    const action=mask&(1<<i)?'push':'wait';native=action==='push'?'send':native==='send'||native==='return'?'return':'peek';
    t=advance(w,b,c,t,t.token,action);assert.ok(t);operations++;
   }
  }
 }
}
console.log(JSON.stringify({renderedFrames:frames,nativeOperations:operations,rendererSHA256:createHash('sha256').update(block).digest('hex')}));
