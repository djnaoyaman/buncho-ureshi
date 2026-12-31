// Home speech bubble placement. No DOM, state mutation, persistence, or site access.
export function captionClearance({frame, caption, obstacles, margin=8, clearance=4, tail=9}) {
  const valid=r=>r&&[r.left,r.top,r.right,r.bottom].every(Number.isFinite)&&r.right>r.left&&r.bottom>r.top;
  if(!valid(frame)||!valid(caption)||!Array.isArray(obstacles)||
     ![margin,clearance,tail].every(x=>Number.isFinite(x)&&x>=0))return null;
  const height=caption.bottom-caption.top;
  if(caption.left<frame.left+margin||caption.right>frame.right-margin)return null;
  const min=frame.top+margin,max=frame.bottom-margin-height-tail;
  if(max<min)return null;
  // Allowed top coordinates; an obstacle cuts out only those tops for which
  // the bubble including its tail would touch that visible target.
  let ranges=[[min,max]];
  for(const r of obstacles.filter(valid)){
    if(r.right+clearance<=caption.left||r.left-clearance>=caption.right)continue;
    const low=r.top-clearance-height-tail,high=r.bottom+clearance;
    ranges=ranges.flatMap(([a,b])=>{
      if(high<=a||low>=b)return [[a,b]];
      const next=[];
      if(a<=low)next.push([a,Math.min(low,b)]);
      if(high<=b)next.push([Math.max(high,a),b]);
      return next;
    });
  }
  const options=ranges.map(([a,b])=>Math.max(a,Math.min(b,caption.top)));
  if(!options.length)return null;
  return options.reduce((a,b)=>Math.abs(a-caption.top)<=Math.abs(b-caption.top)?a:b);
}
