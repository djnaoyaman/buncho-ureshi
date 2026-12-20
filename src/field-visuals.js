import { furnitureMaterials, styleArtwork } from './furniture-styles.js';
import { furnitureFormIndex, formArtwork } from './furniture-forms.js';
export { furnitureFormName, furnitureFormIndex, FURNITURE_FORMS } from './furniture-forms.js';
/** Original vector furnishings: their color/finish comes from the owned item,
 * never from a filter over the bird. All text stays in accessible HTML. */
export function furnitureSvg(slot, color='#a6c6b2', tier=1,atmosphere=null) {
  if(!['perch','feed','water','bath','greens','shellgrit','swing','toy','paper'].includes(slot))slot='toy';
  // A small product illustration, not a flat menu glyph. Geometry and material
  // are drawn separately: thick rims, recessed contents, a foot and reflected light.
  const grainFraction=atmosphere?.grainFraction??1;
  const c=/^#[0-9a-f]{6}$/i.test(color)?color:'#a6c6b2';
  const mix=(hex,to,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*(1-t)+parseInt(('#'+to.replace('#','')).slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
  const level=Math.max(1,Math.min(3,Number(tier)||1));
  const material=furnitureMaterials(furnitureFormIndex(c),c,level),body=material.body;
  const pale=mix(body,'fffbed',level===2?.35:.63),deep=mix(body,level===3?'775119':'40564b',.43),edge=material.edge||mix(c,'79664e',.36),ivory=material.rim;
  const id=`atelier-${String(slot).replace(/[^a-z]/g,'')}-${c.slice(1)}-${level}`;
  const g=n=>`url(#${id}-${n})`;
  const defs=`<defs>
    <linearGradient id="${id}-glaze" x1="0" y1="0" x2=".82" y2="1"><stop stop-color="${ivory}"/><stop offset=".18" stop-color="${pale}"/><stop offset=".5" stop-color="${body}"/><stop offset=".83" stop-color="${deep}"/><stop offset="1" stop-color="${pale}"/></linearGradient>
    <linearGradient id="${id}-rim" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${ivory}"/><stop offset=".45" stop-color="${pale}"/><stop offset="1" stop-color="${edge}"/></linearGradient>
    <linearGradient id="${id}-inner" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${deep}"/><stop offset=".65" stop-color="${body}"/><stop offset="1" stop-color="${ivory}"/></linearGradient>
    <linearGradient id="${id}-water" x1=".2" y1="0" x2=".7" y2="1"><stop stop-color="#739fa3"/><stop offset=".45" stop-color="#a9d8d4"/><stop offset="1" stop-color="#e1eee1"/></linearGradient>
    <linearGradient id="${id}-glass" x1="0" y1="0" x2="1" y2=".1"><stop stop-color="#81aaa0" stop-opacity=".65"/><stop offset=".18" stop-color="#f5fff3" stop-opacity=".8"/><stop offset=".35" stop-color="#e4f1e7" stop-opacity=".4"/><stop offset=".75" stop-color="#b3d2c9" stop-opacity=".5"/><stop offset="1" stop-color="#6f9990" stop-opacity=".75"/></linearGradient>
    <linearGradient id="${id}-wood" x1="0" y1="0" x2=".12" y2="1"><stop stop-color="${material.wood[0]}"/><stop offset=".22" stop-color="${material.wood[1]}"/><stop offset=".55" stop-color="${material.wood[2]}"/><stop offset=".84" stop-color="${material.wood[3]}"/><stop offset="1" stop-color="${material.wood[4]}"/></linearGradient>
    <radialGradient id="${id}-shade"><stop stop-color="#6d6049" stop-opacity=".24"/><stop offset=".55" stop-color="#827054" stop-opacity=".1"/><stop offset="1" stop-color="#827054" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}-gold" x1="0" y1="0" x2=".75" y2="1"><stop stop-color="#f4deb0"/><stop offset=".4" stop-color="#b89454"/><stop offset=".7" stop-color="#e1c48b"/><stop offset="1" stop-color="#967342"/></linearGradient>
    <linearGradient id="${id}-leaf" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#c2cf89"/><stop offset=".45" stop-color="#8aa769"/><stop offset="1" stop-color="#4f7950"/></linearGradient>
    <linearGradient id="${id}-paper" x1="0" y1="0" x2=".4" y2="1"><stop stop-color="${ivory}"/><stop offset=".55" stop-color="${pale}"/><stop offset="1" stop-color="${body}"/></linearGradient>
  </defs>`;
  const shadow=(cx=100,cy=145,rx=78,ry=17)=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${g('shade')}"/>`;
  const leafPattern=(y,width=102)=>level>1?`<g fill="none" stroke="${level===3?'#cfb073':ivory}" stroke-width="1.25" opacity=".9"><path d="M${100-width/2} ${y}q${width/2} 19 ${width} 0"/>${[-32,-16,0,16,32].map((x,i)=>`<path d="M${100+x} ${y+8-Math.abs(x)*.1}q-7-3-5-8q7 1 7 7m-2 1q7-2 6-7q-6 0-6 6"/>`).join('')}${level===3?`<path d="M${100-width/2} ${y+14}q${width/2} 18 ${width} 0" stroke-width="1.8"/>`:''}</g>`:'';
  const bowl=(kind,rx=70,top=82,bottom=140)=>{
    const wall=level===2?`M${100-rx} ${top}L${100-rx*.76} ${bottom-4}Q100 ${bottom+12} ${100+rx*.76} ${bottom-4}L${100+rx} ${top}Z`:`M${100-rx} ${top}C${103-rx} ${bottom-12} ${100-rx*.62} ${bottom+2} 100 ${bottom+2}S${197-(100-rx)} ${bottom-12} ${100+rx} ${top}Z`;
    const inner=kind==='bath'?g('water'):kind==='feed'?'#dfc99a':kind==='greens'?'#5e7650':'#e6dfc7';
      // Explicit symmetric curves retain the rounded vessel wall at any size.
    return `${shadow(100,bottom+8,rx+15,14)}<ellipse cx="100" cy="${bottom+2}" rx="${rx*.5}" ry="7" fill="${deep}" stroke="${edge}" stroke-width=".8"/><path d="${wall}" fill="${g('glaze')}" stroke="${edge}" stroke-width="1"/>
    <clipPath id="${id}-${kind}-wall"><path d="${wall}"/></clipPath><g clip-path="url(#${id}-${kind}-wall)" opacity=".22">${Array.from({length:78},(_,i)=>{const x=100-rx+(i*37.17)%(rx*2),y=top+10+(i*13.47)%(bottom-top);return `<ellipse cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" rx="${.22+i%3*.12}" ry="${.15+i%2*.11}" fill="${i%3===0?ivory:edge}"/>`;}).join('')}</g>
    <path d="M${107-rx} ${top+14}Q${111-rx} ${bottom-14} ${100-rx*.54} ${bottom-7}" fill="none" stroke="${ivory}" stroke-opacity=".65" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="100" cy="${top}" rx="${rx}" ry="${rx*.29}" fill="${g('rim')}" stroke="${edge}" stroke-width=".8"/>
    <ellipse cx="100" cy="${top}" rx="${rx-6}" ry="${rx*.29-5}" fill="${g('inner')}"/>
    <ellipse cx="100" cy="${top+3}" rx="${rx-11}" ry="${rx*.29-8}" fill="${inner}"/>
    ${kind==='bath'?`<path d="M${115-rx} ${top+3}q${rx*.4} 10 ${rx*.75} 2m9 0q18-1 28-6" fill="none" stroke="#f5fff0" stroke-width="1.2" opacity=".8"/><ellipse cx="110" cy="${top+4}" rx="23" ry="4" fill="none" stroke="#eaf7ed" stroke-width=".8"/><path d="M62 ${top-2}q12-5 25-3" fill="none" stroke="#fffef0" stroke-width="1.5" stroke-linecap="round"/>`:''}
    ${kind==='feed'?Array.from({length:36},(_,i)=>{if(i>=Math.ceil(36*grainFraction))return '';const a=i*2.399,r=Math.sqrt(i/36);const x=100+Math.cos(a)*r*(rx-15),y=top+3+Math.sin(a)*r*(rx*.29-10);return `<ellipse cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" rx="${2+i%3*.5}" ry="${1.2+i%2*.4}" transform="rotate(${i*23} ${x.toFixed(2)} ${y.toFixed(2)})" fill="${['#b89355','#f5e4b6','#c7aa71','#968151'][i%4]}" stroke="#a68a5e" stroke-width=".35"/>`;}).join(''):''}
    ${kind==='shellgrit'?Array.from({length:23},(_,i)=>{const a=i*2.399,r=Math.sqrt(i/23),x=100+Math.cos(a)*r*(rx-15),y=top+3+Math.sin(a)*r*(rx*.29-10);return `<path d="M${x} ${y}l${-3-i%3} -2 2 -3 5 1 1 3z" fill="${['#f8f3df','#c6bda1','#e8dfc3'][i%3]}" stroke="#b6ac8d" stroke-width=".45"/>`;}).join(''):''}
    <path d="M${104-rx} ${top-2}C${123-rx} ${top-rx*.32} ${77+rx} ${top-rx*.32} ${96+rx} ${top-2}" fill="none" stroke="${ivory}" stroke-width="2" opacity=".9"/>
    ${level===2?`<path d="M${100-rx*.79} ${bottom-11}Q100 ${bottom+1} ${100+rx*.79} ${bottom-11}" fill="none" stroke="${g('wood')}" stroke-width="8"/>`:leafPattern(bottom-23,rx*1.45)}${level===3?`<ellipse cx="100" cy="${top}" rx="${rx-2}" ry="${rx*.29-1.5}" fill="none" stroke="${g('gold')}" stroke-width="1.4"/>`:''}`;
  };
  const woodGrain=(y=105)=>`<g fill="none" stroke="#805d36" stroke-opacity=".34" stroke-width=".8"><path d="M27 ${y}q28-6 60-2t84-2M26 ${y+6}q25-5 44-2m33-3q24 3 61-1M32 ${y+12}q26-5 56-1t70-5"/><ellipse cx="81" cy="${y+4}" rx="9" ry="2"/><ellipse cx="81" cy="${y+4}" rx="4" ry=".8"/></g>`;
  // Mark the actual water geometry after the existing finish transforms. Previews omit it.
  const waterSurface=art=>atmosphere?.visible&&['water','bath'].includes(slot)?art.replaceAll(`fill="${g('water')}"`,`class="game-home-water" fill="${g('water')}"`):art;
  const accent=g('glaze');
  return `<svg viewBox="0 0 200 180" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" data-item-art="atelier-v3" data-form="${furnitureFormIndex(c)}">${defs}${waterSurface(styleArtwork(slot,furnitureFormIndex(c),level,formArtwork(slot,furnitureFormIndex(c),level,{g,c:body,pale,deep,edge,ivory},{bowl,shadow,grainFraction}),{g,c:body,ivory}))}${feedScatter(slot,atmosphere)}</svg>`;
}

// Measured alpha bounds at alpha >= 128: adult 1241px × 1000/1359;
 // chick 1018px × .70; the egg's painted SVG path spans 735px.
export const HOME_VISIBLE_STAGE_HEIGHT=Object.freeze({adult:1241/1359,chick:1018*.70/1000,egg:.735});
export const HOME_NEST_VISUAL_RATIO=Object.freeze({chick:.62,egg:.23});
export function homeCropOffset(camera,manual){
 const limit=Math.max(0,camera.planeWidth-camera.width);
 return manual==null?camera.left:Math.max(0,Math.min(limit,manual*limit));
}
export function homeRoomSweep(from,to){
 if(![from,to].every(r=>r&&Number.isFinite(r.left+r.right+r.top+r.bottom)))return null;
 // FLIP uses the newly rendered sprite even at the old position. Protect
 // the larger size and the full travel envelope, including the two arc lifts.
 const w=Math.max(from.right-from.left,to.right-to.left),h=Math.max(from.bottom-from.top,to.bottom-to.top);
 return {left:Math.min(from.left,to.left),right:Math.max(from.left,to.left)+w,
  top:Math.min(from.top,to.top,from.top*.55+to.top*.45-14,from.top*.12+to.top*.88-5),bottom:Math.max(from.top,to.top)+h};
}
export function homeRoomHopClear(from,to,neighbors,clip){
 const sweep=homeRoomSweep(from,to);
 if(!sweep||!clip||!Number.isFinite(clip.left+clip.right+clip.top+clip.bottom))return false;
 const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
 return sweep.left>=clip.left&&sweep.right<=clip.right&&sweep.top>=clip.top&&sweep.bottom<=clip.bottom&&!neighbors.some(box=>overlaps(sweep,box));
}
function homeNestScale(young,tall,projection){
 const floor=.592, top=.522, aspect=tall?.75:1.6;
 const columns=young.length<=4?Math.min(2,young.length):Math.ceil(young.length/3),rows=Math.ceil(young.length/columns);
 const stepX=.107/columns,stepY=(floor-top)/rows;
 const reference=(tall?.16:.105)*Math.min(1,Math.max(0,projection));
 const normal=b=>reference*HOME_VISIBLE_STAGE_HEIGHT.adult*HOME_NEST_VISUAL_RATIO[b.stage]/HOME_VISIBLE_STAGE_HEIGHT[b.stage];
 const max=Math.max(...young.map(normal)),scale=max?Math.min(1,stepX*.87/max,stepY*.86*.85/aspect/max):1;
 return young.map((b,i)=>{
  const row=Math.floor(i/columns),count=Math.min(columns,young.length-row*columns);
  return [b.id,{id:'nest-'+i,x:.835+(i%columns-(count-1)/2)*stepX,y:floor-(rows-1-row)*stepY,
   width:normal(b)*scale,depth:1,zone:'nest',interactive:false}];
 });
}

/** Twelve intentional foot contacts, not population-dependent rows. Visible
 * perches below provide an exact physical support on both scene backgrounds. */
// A family toy turn can have different real actions while sharing a contact row.
const toyPeer=(a,b)=>b&&a.action.target===b.id&&b.action.target===a.id&&a.action.startedTick===b.action.startedTick&&
 [a,b].every(x=>['talk','explore','rest'].includes(x.action.kind));

export function fieldPositions(birds,variant='wide',place='home',projection=1) {
  const tall=variant==='tall',park=place==='park',positions=new Map();
  let mature=birds.filter(b=>!['egg','chick'].includes(b.stage));
  const paired=[],used=new Set();
  for(const b of mature){const other=mature.find(o=>o.id===b.action.target&&((o.action.kind===b.action.kind&&['play','bath'].includes(b.action.kind)&&o.action.startedTick===b.action.startedTick)||(place==='home'&&toyPeer(b,o))));if(other&&!used.has(b.id)&&!used.has(other.id)){paired.push(b,other);used.add(b.id);used.add(other.id);}}
  mature=[...paired,...mature.filter(b=>!used.has(b.id))];
  const young=birds.filter(b=>['egg','chick'].includes(b.stage));
  const upper=park?(tall?.274:.311):(tall?.371:.379),middle=park?(tall?.451:.501):(tall?.552:.581);
  const lower=tall?[.22,.39,.56,.73]:[.29,.435,.58,.725];
  const anchors=[[.20,upper],[.40,upper],[.60,upper],[.78,upper],...lower.map(x=>[x,middle]),[.21,.79],[.40,park?.76:.79],[.59,park?.76:.79],[.80,.79]];
  // Legacy saves may retain ten residents alongside the new six guest slots.
  const contacts=mature.length>12?Array.from({length:mature.length},(_,i)=>[.15+(i%4)*.23,(tall?.33:.32)+Math.floor(i/4)*.155]):anchors;
  // Leave room below each bird for its role and visiting species name. Wide
  // rooms use tighter vertical rows, especially for grandfathered large families.
  const matureWidth=mature.length===1?(tall?.24:.17):tall?.16:mature.length>12?.06:mature.length>4?.09:.105;
  // In the early, uncrowded home, a bath is a visit to the actual
  // water bowl on the low tray, not a pose on the upper perch.
  // Use only existing floor contacts. Keep a true reciprocal pair
  // together nearest the bowl, and reserve the nest/guest layout.
  const bathing=place==='home'&&mature.length<=5&&!young.length&&!mature.some(b=>b.entry)?mature.filter(b=>b.action.kind==='bath'):[];
  const bathContacts=new Map();
  if(bathing.length){
    const together=[],pairedIds=new Set();
    for(const bird of bathing){
      if(pairedIds.has(bird.id))continue;
      const peer=bathing.find(o=>o.id!==bird.id&&o.id===bird.action.target&&o.action.target===bird.id&&o.action.startedTick===bird.action.startedTick);
      if(peer){together.push(bird,peer);pairedIds.add(bird.id);pairedIds.add(peer.id);}
    }
    const order=[...bathing.filter(b=>!pairedIds.has(b.id)),...together];
    // Rarely all five bathe at once. Fit five neighboring points along
    // the same tray rather than showing a bath high up on a perch.
    order.forEach((b,i)=>bathContacts.set(b.id,bathing.length===5?{index:8+i,point:[.14+i*.18,.79]}:{index:12-order.length+i,point:contacts[12-order.length+i]}));
  }
  let ordinary=0;
  mature.forEach(b=>{
    const bath=bathContacts.get(b.id);
    const index=bath?.index??(mature.length===1?9:ordinary++);
    const a=bath?.point??contacts[index];positions.set(b.id,{id:`field-contact-${mature.length===1&&!bathContacts.size?0:index}`,x:a[0],y:a[1],width:matureWidth*(place==='home'&&b.stage==='juvenile'?.92:1),depth:1,zone:b.action.kind,interactive:true});
  });
  if(place==='home'&&young.length){for(const [id,pos] of homeNestScale(young,tall,projection))positions.set(id,pos);return positions;}
  const nestY=tall?.578:.580,columns=Math.min(4,Math.max(2,young.length)),rows=Math.ceil(young.length/columns)||1;
  // The woven nest opening is part of the fixed backdrop, not the viewport.
  // Keep even the largest legacy clutch inside its inner bowl, clear of the rim.
  const stepX=.10/(columns+1),stepY=.040/rows;
  const youngWidth=Math.min(tall?.038:.03,stepX*.8,stepY*.85/(tall?.75:1.6)*.75);
  young.forEach((b,i)=>{const row=Math.floor(i/columns),count=Math.min(columns,young.length-row*columns);positions.set(b.id,{id:`nest-${i}`,x:.835+(i%columns-(count-1)/2)*stepX,y:nestY+(row-(rows-1)/2)*stepY,width:youngWidth*(b.stage==='egg'?.8:1),depth:1,zone:'nest',interactive:false});});
  return positions;
}

/** Keep actual reciprocal play/bath partners on consecutive contacts in
 * the crowded home rows. Only swap native birds between existing contacts;
 * visiting species keep their allotted cells, labels and row capacities.
 * No saved bird order, clock or randomness is involved. */
export function packedSocialRows(rows,guestIds,{minAdjacentRowSize=2}={}) {
  const slots=rows.flat(),byId=new Map(slots.map((b,i)=>[b.id,i]));
  const guestCells=new Set(slots.flatMap((b,i)=>guestIds.has(b.id)?[i]:[]));
  const edges=[];let offset=0;
  for(const row of rows){for(let i=0;i+1<row.length;i++)edges.push([offset+i,offset+i+1,row.length>=minAdjacentRowSize]);offset+=row.length;}
  const pairs=[],used=new Set();
  for(const b of slots){
    if(guestIds.has(b.id)||used.has(b.id)||!['play','bath','talk','explore','rest'].includes(b.action?.kind))continue;
    const a=byId.get(b.id),z=byId.get(b.action.target),other=slots[z];
    if(!other||a===z||guestIds.has(other.id)||used.has(other.id)||other.action?.target!==b.id||(!(['play','bath'].includes(b.action.kind)&&other.action.kind===b.action.kind&&other.action.startedTick===b.action.startedTick)&&!toyPeer(b,other)))continue;
    pairs.push([Math.min(a,z),Math.max(a,z)]);used.add(b.id);used.add(other.id);
  }
  if(!pairs.length)return rows;
  const nearby=([a,b])=>edges.some(([i,j,near])=>near&&i===a&&j===b);
  // Prefer pairs already together. A left-to-right matching of the free
  // row segments gives the exact remaining capacity, including odd rows.
  pairs.sort((a,b)=>Number(nearby(b))-Number(nearby(a))||a[0]-b[0]);
  const capacity=(occupied,nearOnly=false)=>{
    const taken=new Set(occupied);let n=0;
    for(const [i,j,near] of edges)if((near||!nearOnly)&&!taken.has(i)&&!taken.has(j)){taken.add(i);taken.add(j);n++;}
    return n;
  };
  const result=Array(slots.length),occupied=new Set(guestCells),placed=new Set();
  for(const i of guestCells){result[i]=slots[i];placed.add(i);}
  for(let k=0;k<pairs.length;k++){
    const [a,b]=pairs[k],max=capacity(occupied);
    if(!max)break;
    const remaining=Math.min(max-1,pairs.length-k-1);
    const fits=edges.filter(([i,j])=>!occupied.has(i)&&!occupied.has(j)&&capacity(new Set([...occupied,i,j]))>=remaining);
    // Two-cell rails can put birds almost half a room apart. Keep as
    // many pairs on closer contacts as possible, then minimize displacement.
    const ranked=fits.map(([i,j,near])=>({
      i,j,near:Number(near),
      close:Number(near)+Math.min(remaining,capacity(new Set([...occupied,i,j]),true)),
      movement:Math.abs(i-a)+Math.abs(j-b)
    }));
    ranked.sort((a,b)=>b.close-a.close||b.near-a.near||a.movement-b.movement);
    const {i,j}=ranked[0];
    result[i]=slots[a];result[j]=slots[b];occupied.add(i);occupied.add(j);placed.add(a);placed.add(b);
  }
  // Unaffected singles keep their own cells; only displaced birds fill holes.
  for(let i=0;i<slots.length;i++)if(!occupied.has(i)&&!placed.has(i)){result[i]=slots[i];occupied.add(i);placed.add(i);}
  const displaced=slots.filter((_,i)=>!placed.has(i));let n=0;
  for(let i=0;i<result.length;i++)if(!result[i])result[i]=displaced[n++];
  offset=0;
  return rows.map(row=>{const next=result.slice(offset,offset+row.length);offset+=row.length;return next;});
}

/** A friend's room has its own repeatable taste, not a recolor of the player. */
export function friendFurnishing(host,slot,colors,tiers) {
  const identity=Number(host.id.slice(1))+Math.round(host.personality.curiosity)+Math.round(host.personality.sociability);
  const detail=[...slot].reduce((n,c)=>n+c.charCodeAt(0),0);
  const color=colors[(identity+detail%3)%colors.length].id;
  const tier=tiers[(identity+detail)%tiers.length].id;
  return {id:`friend-${host.id}-${slot}-${color}-${tier}`,slot,color,tier};
}

/** World-only, softly shaded materials. The inventory uses the simpler icon
 * vocabulary; these vessels have an elliptical rim, inner wall and contact base. */
export function furnitureSceneSvg(slot,color='#8fbea6',tier=1,atmosphere=null){
 const svg=furnitureSvg(slot,color,tier,atmosphere);
 // Scene fixtures are separate from the collectible artwork. Bowls and
 // bottles sit in a bracket fixed to the cage bars, not on the floor. This
 // preserves all 216 product silhouettes and the existing inventory IDs.
 const wall=['feed','water','greens','shellgrit'].includes(slot);
 const mount=wall?'wall':slot==='perch'?'perch':['swing','toy'].includes(slot)?'ceiling':'floor';
 const fixture=wall?`<g data-scene-fixture="wall" transform="${['water','shellgrit'].includes(slot)?'translate(200 0) scale(-1 1)':'translate(0 0)'}" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M25 55v105m0-7h144M26 124l37 29" stroke="#8d7959" stroke-width="5"/><path d="M25 55v105m0-7h144M26 124l37 29" stroke="#d7c5a0" stroke-width="2"/><rect x="17" y="50" width="16" height="18" rx="5" fill="#c7b58a" stroke="#8d7959" stroke-width="1.5"/><path d="M21 57h8m-4-4v9" stroke="#f7ecd0" stroke-width="1.5"/></g>`:'';
 const box=slot==='perch'?'0 55 200 120':slot==='paper'?'0 32 200 125':'0 0 200 170';
 return svg.replace('</defs>',`</defs>${fixture}`).replace('viewBox="0 0 200 180"',`viewBox="${box}"`).replace('data-item-art="atelier-v3"',`data-item-art="atelier-v3" data-scene-art="true" data-scene-mount="${mount}"`);
}

/** Hulls sit on the actual feeder bracket, in the fixture coordinate system, outside finish-specific vessel transforms. */
function feedScatter(slot,atmosphere){
 if(slot!=='feed'||!atmosphere?.scatter)return '';
 return `<g class="game-feed-hulls" fill="#cbb080" stroke="#947c59" stroke-width=".5">${Array.from({length:atmosphere.scatter},(_,i)=>`<path d="M${40+i*17} ${154+i%2*3}q3-3 6 0q-3 3-6 0"/>`).join('')}</g>`;
}
