import {chooseHomeMovement} from './home-autonomy-plan.js';
import {createActorFlight} from './garden-actor-flight.js';

export function homeFrame(kind,t,lift,gaze=null) {
 const n=Math.max(0,Math.min(1,t));
 if(kind==="gaze")return {progress:0,height:0,phase:"ground",pose:n<1?gaze:null};
 if(kind==="peck")return {progress:0,height:0,phase:n<.2||n>.85?"ground":"peck",pose:n>=.2&&n<=.85?"peck":null};
 if(n===1)return {progress:1,height:0,phase:"ground",pose:null};
 if(n<=.1)return {progress:0,height:0,phase:"crouch",pose:"rest"};
 const f=Math.min(1,(n-.1)/.8);
 return {progress:f*f*(3-2*f),height:f===1?0:lift*Math.sin(Math.PI*f),phase:f>=1?"ground":f>.81?"feet":f>.66?"brake":f<.28?"launch":"cruise",pose:f>=1?null:"stretch"};
}

const translate=(node,x,y)=>{node.style.translate=x||y?x+'px '+y+'px':'';};
const usable=rect=>rect&&rect.width>0&&rect.height>0;
// Eligible home resting poses are purely visual. Render replaces the room
// wholesale, so the controller never retains detached elements for a new scene.
export function createHomeAutonomy(root,{allowed,inputHeld,cameraDragging,paintPose,contacts,furnitureDirection=()=>null,artLook=()=>null,toyLook=()=>null,now=()=>root.ownerDocument.defaultView.performance.now()}){
 const view=root.ownerDocument.defaultView,positions=new Map(),flightCache=new WeakMap();
 let run=null,frameId=0,nextAt=null,turn=0,room=null,key=null;
 function resetActive(){
  if(frameId)view.cancelAnimationFrame(frameId);frameId=0;
  if(run){
   const {node,origin,flight}=run;run=null;
   if(flight){flight.paint({state:'rest',height:0},now());flight.node.remove();}
   nextAt=now()+1050;
   if(node.isConnected){
    translate(node,origin.x,origin.y);delete node.dataset.homeAutonomy;delete node.dataset.homeToyInterest;paintPose(node,null);
   }
  }
 }
 function sync(nextRoom,nextKey){
  if(nextRoom===room&&nextKey===key)return;
  resetActive();
  if(nextKey!==key)positions.clear();
  room=nextRoom;key=nextKey;
  if(!room){positions.clear();nextAt=null;return;}
  if(nextAt===null)nextAt=now()+1050;
  const nodes=room.querySelectorAll('button[data-game-scene-select]');
  const ids=new Set(Array.from(nodes,node=>node.dataset.birdId));
  for(const id of positions.keys())if(!ids.has(id))positions.delete(id);
  for(const node of nodes){
   const p=positions.get(node.dataset.birdId);
   if(!p)continue;
   if(p.anchor!==node.dataset.anchor+'|'+node.dataset.tallAnchor){positions.delete(node.dataset.birdId);continue;}
   translate(node,p.x,p.y);
  }
 }
 function eligible(node){
  const sprite=node.querySelector('.game-sprite');
  return sprite?.querySelector('.game-pose-window img')&&['adult','juvenile'].includes(sprite.dataset.stage)&&
   ['rest','explore','visit','eat','talk','play'].includes(node.dataset.action);
 }
 function wings(node){
  const sprite=node.querySelector('.game-sprite');
  if(sprite?.dataset.stage!=='adult')return null;
  if(!flightCache.has(sprite)){
   // The same flight atlas and grounded fallback as the garden. Start the
   // preload only as a candidate first needs it.
   const prepared=createActorFlight(sprite,sprite.dataset.color,{poseSelector:'.game-pose-window'});
   prepared.node.remove();flightCache.set(sprite,prepared);
  }
  return flightCache.get(sprite);
 }
 function paint(time){
  frameId=0;const r=run;if(!r)return;
  if(!allowed()||!room?.isConnected||!r.node.isConnected){resetActive();return;}
  if(inputHeld()){
   if(r.heldAt==null)r.heldAt=time;
   r.dragged||=cameraDragging();
   frameId=view.requestAnimationFrame(paint);return;
  }
  // A tap holds the exact same native button and painted position until
  // pointerup/click. A true camera drag instead invalidates the old route.
  if(r.dragged){resetActive();return;}
  if(r.heldAt!=null){r.started+=time-r.heldAt;r.heldAt=null;}
  const t=Math.max(0,Math.min(1,(time-r.started)/r.duration)),f=homeFrame(r.kind,t,r.lift,r.gaze);
  translate(r.node,r.origin.x+r.dx*f.progress,r.origin.y+r.dy*f.progress-f.height);
  if(r.pose!==f.pose){r.pose=f.pose;paintPose(r.node,f.pose);}
  if(r.flight)r.flight.paint({state:t===1?'rest':'fly',height:f.height/1000,since:r.started,phase:f.phase,
   route:{from:[0,0],to:[r.dx,r.dy]}},time);
  if(t<1){frameId=view.requestAnimationFrame(paint);return;}
  const p={x:r.origin.x+r.dx,y:r.origin.y+r.dy,anchor:r.origin.anchor};
  if(r.dx||r.dy)positions.set(r.node.dataset.birdId,p);
  r.flight?.node.remove();
  translate(r.node,p.x,p.y);delete r.node.dataset.homeAutonomy;delete r.node.dataset.homeToyInterest;paintPose(r.node,null);run=null;
  nextAt=time+1600+(turn%5)*310;
 }
 function tick(){
  if(!room||!allowed()){resetActive();return;}
  if(run||inputHeld()||now()<nextAt)return;
  const frame=root.querySelector('.game-main'),bounds=frame?.getBoundingClientRect();
  if(!usable(bounds))return;
  const clip={left:Math.max(0,bounds.left)+3,right:Math.min(view.innerWidth,bounds.right)-3,
   top:Math.max(0,bounds.top)+3,bottom:Math.min(view.innerHeight,bounds.bottom)-7};
  const nodes=Array.from(room.querySelectorAll('button[data-game-scene-select]')).filter(eligible);
  if(!nodes.length){nextAt=now()+900;return;}
  // Liner and perch are support, not blocking boxes: their decorative SVG
  // bounds include the verified floor and perch contacts.
  const obstacles=[...room.querySelectorAll('.game-room-bird,.finch-cage-guest,[data-gem-collect],.game-furnishing:not(.furnishing-paper,.furnishing-perch)'),
   ...frame.querySelectorAll('.game-bottom-dock,.game-field-nav,.game-field-bar,.game-scene-toolbar,.game-scene-caption,.game-welcome:not([data-welcome-no-space]),:scope > :is(.game-first-care,.game-first-care-resume):not([data-guide-no-space]),:scope > .game-auto-gift,:scope > [data-adoption-open]')];
  const startingAt=turn++,think=now();
  // One occasional, stationary look at the actual framed picture replaces
  // a movement, rather than adding another timer or moving a hit target.
  if(startingAt%3===0)for(let i=0;i<nodes.length;i++){
   const node=nodes[(startingAt+i)%nodes.length],look=artLook(room,node,node.getBoundingClientRect());
   if(!look)continue;
   const origin=positions.get(node.dataset.birdId)||{x:0,y:0,anchor:node.dataset.anchor+'|'+node.dataset.tallAnchor};
   run={kind:'gaze',node,origin,dx:0,dy:0,lift:0,started:think,duration:look.duration,gaze:look.pose,pose:null,flight:null};
   node.dataset.homeAutonomy='gaze';frameId=view.requestAnimationFrame(paint);return;
  }
  const inside=bird=>usable(bird)&&bird.left>=clip.left&&bird.right<=clip.right&&bird.top>=clip.top&&bird.bottom<=clip.bottom;
  const originFor=node=>positions.get(node.dataset.birdId)||{x:0,y:0,anchor:node.dataset.anchor+'|'+node.dataset.tallAnchor};
  const neighborsFor=node=>obstacles.filter(o=>o!==node).map(o=>o.getBoundingClientRect()).filter(usable);
  // A newly noticed toy takes priority over an ordinary hop. The room
  // only offers it once per bird until the equipped object changes.
  for(let i=0;i<nodes.length;i++){
   const node=nodes[(startingAt+i)%nodes.length],bird=node.getBoundingClientRect();
   if(!inside(bird))continue;
   const toy=toyLook(room,node,bird);
   if(!toy)continue;
   const toward=toy.interest==='approach'?contacts(room,node,bird).filter(
    s=>Math.abs(s.dy)<3&&Math.abs(s.dx)<=30&&Math.abs(toy.offset-s.dx)<Math.abs(toy.offset)):[];
   const move=toward.length?chooseHomeMovement({bird,clip,neighbors:neighborsFor(node),seats:toward,preferLeft:toy.offset<0}):null;
   const action=move||{kind:'gaze',dx:0,dy:0,lift:0};
   run={...action,node,origin:originFor(node),started:think,duration:move?445:2000,gaze:toy.pose,pose:null,flight:null};
   node.dataset.homeToyInterest=toy.interest;
   node.dataset.homeAutonomy=action.kind;frameId=view.requestAnimationFrame(paint);return;
  }
  for(let i=0;i<nodes.length;i++){
   const node=nodes[(startingAt+i)%nodes.length],bird=node.getBoundingClientRect();
   if(!inside(bird))continue;
   const origin=originFor(node);
   const flight=wings(node);
   const neighbors=neighborsFor(node);
   const seats=contacts(room,node,bird).map(s=>({...s,wing:Math.ceil(bird.width*.27)}));
   const local=seats.filter(s=>Math.abs(s.dy)<3&&Math.abs(s.dx)<=30);
   const options={bird,neighbors,clip,preferLeft:furnitureDirection(room,node,bird)??((startingAt%2)===1)};
   const plan=(startingAt%3===1&&flight?.ready?chooseHomeMovement({...options,seats:[...seats].sort((a,b)=>Math.hypot(a.dx,a.dy)-Math.hypot(b.dx,b.dy)),allowFlight:true,wantFlight:true}):null)
    ||chooseHomeMovement({...options,seats:local});
   if(!plan&&i!==nodes.length-1)continue;
   const action=plan||{kind:'peck',dx:0,dy:0,lift:0};
   run={...action,node,origin,started:think,duration:action.kind==='flight'?730:action.kind==='hop'?445:760,
    pose:null,flight:action.kind==='flight'?flight:null};
   if(run.flight)node.querySelector('.game-sprite').append(run.flight.node);
   node.dataset.homeAutonomy=action.kind;frameId=view.requestAnimationFrame(paint);return;
  }
  nextAt=think+1500;
 }
 return {tick,sync,resetActive,active:()=>!!run,pose:node=>run?.node===node?run.pose:null,
    destroy(){resetActive();positions.clear();room=null;key=null;nextAt=null;}};
}

