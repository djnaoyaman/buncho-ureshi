// Presentation only: the game world never changes when a bird moves in its cage.
export const HOME_AUTONOMY_ARC=Object.freeze({hop:12,flight:24});
const valid=r=>r&&[r.left,r.right,r.top,r.bottom].every(Number.isFinite)&&r.left<r.right&&r.top<r.bottom;
const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
export function homeAutonomySweep(rect,dx,dy,lift,wing=0){
 if(!valid(rect)||![dx,dy,lift,wing].every(Number.isFinite)||lift<0||wing<0)return null;
 return {left:rect.left+Math.min(0,dx)-wing,right:rect.right+Math.max(0,dx)+wing,
  top:rect.top+Math.min(0,dy)-lift-wing,bottom:rect.bottom+Math.max(0,dy)+wing};
}
// Seat positions are validated existing contacts on the same cage background.
// Reserve the whole swept box, not just the destination, while one move plays.
export function chooseHomeMovement({bird,neighbors=[],seats=[],clip,allowFlight=false,preferLeft=false,wantFlight=false}){
 if(!valid(bird)||!valid(clip))return null;
 const candidates=seats.flatMap(seat=>{
  const {dx,dy}=seat;
  if(!Number.isFinite(dx)||!Number.isFinite(dy))return [];
  const distance=Math.hypot(dx,dy),flight=wantFlight||Math.abs(dy)>3||distance>30;
  if(distance<(flight?14:9)||distance>135||(flight&&!allowFlight))return [];
  const kind=flight?'flight':'hop',lift=HOME_AUTONOMY_ARC[kind];
  const sweep=homeAutonomySweep(bird,dx,dy,lift,flight?seat.wing??14:0);
  if(!sweep||sweep.left<clip.left||sweep.right>clip.right||sweep.top<clip.top||sweep.bottom>clip.bottom||
     neighbors.some(rect=>valid(rect)&&overlaps(sweep,rect)))return [];
  return [{dx,dy,kind,lift,sweep}];
 });
 return candidates.find(p=>(p.dx<0)===preferLeft)||candidates[0]||null;
}
