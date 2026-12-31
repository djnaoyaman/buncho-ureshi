// Use repository's real poseGeometry, not fabricated bird cutouts.
// Geometry proof only; not a browser or actual-composite pixel inspection.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {fixture,cases,stages,colors} from './fixtures/boat-choice.mjs';
import {openBoatChoice as open,advanceBoatChoice as advance} from '../src/home-boat-choice.js';
if(!process.argv[2])throw Error('Pass src/bird-poses.js from verified repo');
const {poseGeometry}=await import(pathToFileURL(resolve(process.argv[2])));
let frames=0,minGap=Infinity,minTop=Infinity,minRight=Infinity;
for(const profile of Object.keys(cases))for(const stage of stages)for(const color of colors)for(const p of ['mint','sky','aqua']){
 const {w,b,c}=fixture(profile,stage,color);
 w.decor.equipped.paper='paper-'+p+'-cozy';w.decor.inventory[1]={id:w.decor.equipped.paper,slot:'paper',color:p,tier:'cozy'};
 let t=open(w,b,c);
 for(const action of ['mid','wait','return-child']){
  t=advance(w,b,c,t,t.token,action);assert.ok(t);
  const s=t.scene,geometry=poseGeometry(color,stage,s.pose);assert.equal(geometry.pose,s.pose);
  const width=300*s.birdWidth/100,height=width/.85,originX=300*s.birdX/100-width/2,originY=150*(1-s.birdBottom/100)-height;
  const {left,top,width:gw,height:gh}=geometry.window;
  const x=originX+left*width,y=originY+top*height,right=x+gw*width,bottom=y+gh*height;
  const hullRight=s.boatX+35,wakeRight=s.boatX+Math.max(...s.wakeRadii);
  assert.ok(x>hullRight,'bird sprite overlaps hull');
  assert.ok(x>wakeRight,'bird sprite overlaps wake');
  assert.ok(y>=0&&bottom<=150&&right<=300&&x>=0,'pose-window clipped');
  if(s.target==='self')assert.ok(s.gaze===null&&s.pose==='preen','quiet bird forced gaze');
  else assert.ok(s.gaze==='left'&&s.pose==='left'&&s.boatX<x,'gaze not toward boat');
  if(s.markPosition){
   const [mx,my]=s.markPosition;assert.ok(mx+10<x&&my-10>=0&&my+10<48,'new note overlaps bird or hull');
  }
  minGap=Math.min(minGap,x-Math.max(hullRight,wakeRight));minTop=Math.min(minTop,y);minRight=Math.min(minRight,300-right);frames++;
 }
}
console.log(JSON.stringify({frames,minGapSceneUnits:minGap,minTopSceneUnits:minTop,minRightSceneUnits:minRight,actualPoseAtlasGeometry:true,browser:false}));
