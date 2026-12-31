import {feedContact} from './lovely.js';
import {poseGeometry} from './bird-poses.js';
import {targets} from './lovely-targets.js';

// The original 200 x 180 vector vessels have their own water surfaces.
const vectorWater={mint:[82,133],rose:[85,102],sky:[85,94],lemon:[83,140],
 lavender:[85,93],peach:[85,111],cream:[86,91],aqua:[95,62]};

export function drinkAnchor({id,asset,stage,color,pose='peck',status,version}){
 const p=Object.hasOwn(targets,id)&&targets[id];
 const feed=feedContact(id,asset,version,status);
 if(!feed&&(!p||p.file!==asset||version!==(id.endsWith('-special')?15:11)))return null;
 if(!['ready','failed'].includes(status)||pose!=='peck'||
    !['juvenile','adult'].includes(stage)||!['white','sakura','silver','cinnamon'].includes(color))return null;
 const young=stage==='juvenile',f=poseGeometry(color,stage,pose);
 if(!f?.window||!f.clip?.length)return null;
 // In a peck pose the extreme x belongs to the forehead. Use the lowest
 // point in the beak region, away from both the toes and the tail.
 const edge=f.clip.filter(([x])=>young?x>85:x<15);
 if(!edge.length)return null;
 const [x,y]=edge.reduce((a,b)=>b[1]>a[1]?b:a);
 const v=f.window,tx=v.left+x*v.width/100,ty=v.top+y*v.height/100;
 const [cx,cy]=feed??(status==='ready'?p.drinkContact:vectorWater[id.split('-')[1]]);
 const left=54+41*cx/200,bottom=2.55*41*(180-cy)/200;
 // Keep the top of the bird within the scene at taller vessels.
 const width=Math.min(29,(100-bottom-2)*.85/2.55/(ty-v.top));
 const footX=left+width*(young ? .54-tx:tx-.54),footY=100-bottom+2.55*width/.85*(.975-ty);
 if(width<17||footY<0||footY>97||footX<0||footX+8>100)return null;
 return {width,left,bottom,dx:-100*(young?tx:1-tx),dy:100*(1-ty),flip:young?1:-1,
   ledge:{width:footX+8,top:footY,height:Math.min(7,100-footY)}};
}
