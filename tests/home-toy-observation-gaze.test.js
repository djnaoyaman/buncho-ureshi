import test from 'node:test';
import assert from 'node:assert/strict';
import {startToyObservation,answerToyObservation,TOY_OBSERVATION_IDS} from '../src/home-toy-observation.js';
import {poseGeometry} from '../src/bird-poses.js';
import {serializeWorld,validateWorld} from '../src/engine.js';
import {toyWorld,profiles,freezeTree} from './fixtures/toy-observation.js';
const photoWidths={'flower-mobile-v7.webp':234,'loops-mobile-v7.webp':363,'blocks-mobile-v7.webp':102,'rattan-mobile-v7.webp':151};
const widths=[160,200,240,280,320,390,568,768];
// Reproduce the existing toyObservationScene CSS aspect ratio, SVG meet,
// 22/27% and max 68px, transform and the real atlas native crop box.
// A crop rectangle is conservative: no part of the clipped opaque bird can
// cover a marker if this full rectangle misses it.
function geometry(bird,plan,frame,W){
 const H=W/1.5,svg=H/145,svgLeft=(W-200*svg)/2;
 const imageWidth=photoWidths[plan.asset]*136/480,imageX=145-imageWidth/2;
 const g=poseGeometry(bird.color,bird.stage,frame.pose);
 assert.equal(g.pose,frame.pose);
 const width=Math.min(W*(frame.seat==='perch'?.22:.27),68),height=width/.85;
 const left=frame.position[0]*W-width/2+g.window.left*width;
 const top=frame.position[1]*H-height*.76+g.window.top*height;
 const right=left+g.window.width*width,bottom=top+g.window.height*height;
 assert.ok(left>=0&&right<=W&&top>=0&&bottom<=H,JSON.stringify({bird:bird.color,stage:bird.stage,frame,W,left,right,top,bottom,H}));
 if(frame.photoFocus){
  const [x,y,rx,ry]=frame.photoFocus;
  const marker={left:svgLeft+(imageX+(x-rx)*imageWidth)*svg,right:svgLeft+(imageX+(x+rx)*imageWidth)*svg,top:(5+(y-ry)*136)*svg,bottom:(5+(y+ry)*136)*svg};
  assert.ok(right+1<=marker.left||left>=marker.right+1||bottom+1<=marker.top||top>=marker.bottom+1,'bird obscures marker');
  if(frame.kind!=='settle'){
   assert.equal(frame.pose,'right');
   assert.ok(marker.left-right>=4,'right-facing bird must stand to the left of the focus');
  }
 }
}
for(const id of TOY_OBSERVATION_IDS)for(const profile of Object.keys(profiles))for(const stage of ['adult','juvenile'])for(const color of ['white','sakura','silver','cinnamon']){
 test([id,profile,stage,color].join(' '),()=>{
  const {world,bird,notice,selected}=toyWorld(id,profile,stage);
  bird.color=color;validateWorld(world);
  const before=serializeWorld(world),initial=JSON.stringify(world);
  freezeTree(world);freezeTree(notice);freezeTree(selected);
  const plan=startToyObservation(world,bird,notice);assert.ok(plan);
  const rs=plan.options.map(o=>answerToyObservation(world,bird,notice,plan.key,o.id));
  assert.ok(rs.every(Boolean));assert.notDeepEqual(rs[0],rs[1]);
  if(profile==='quiet')assert.deepEqual(rs[0].position,rs[1].position);
  for(const frame of [plan.initial,...rs])for(const W of widths)geometry(bird,plan,frame,W);
  const p2=startToyObservation(world,bird,selected);
  if(p2)for(const o of p2.options)assert.ok(answerToyObservation(world,bird,selected,p2.key,o.id));
  assert.equal(serializeWorld(world),before);assert.equal(JSON.stringify(world),initial);
 });
}
test('rattan: both birds face the two balls but the caller stays farther back',()=>{
 const answer=profile=>{
  const {world,bird,notice}=toyWorld('toy-aqua-cozy',profile);
  const plan=startToyObservation(world,bird,notice);
  return answerToyObservation(world,bird,notice,plan.key,'two');
 };
 const curious=answer('curious'),social=answer('social');
 assert.equal(curious.pose,'right');assert.equal(social.pose,'right');
 assert.equal(curious.kind,'watch');assert.equal(social.kind,'call');
 assert.ok(curious.position[0]>social.position[0]);
 assert.notEqual(curious.line,social.line);
});
