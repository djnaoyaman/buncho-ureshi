import {createWorld,createBird,validateWorld} from '../src/engine.js';
const NOW=Date.UTC(2026,11,30);
export const profiles={
 curious:['探検',86,40,18],social:['おしゃべり',44,85,20],
 calm:['水浴び',35,32,25],quiet:['静かな枝',40,35,90]
};
export function fixture(id,profile,stage,phase,level=85){
 const w=createWorld(NOW,42);w.paused=true;w.settings.motion=false;w.settings.careSound=false;
 const lead=w.birds[0];
 const peer=createBird(w,{name:lead.name,stage:phase==='swap'?stage:'juvenile',home:'resident',color:'silver'});
 const b=phase==='swap'?peer:lead;
 if(phase==='initial'&&stage==='juvenile'){
  // Keep the actual selected lead juvenile, without manufacturing IDs or
  // changing the stage of the original adult.
  const young=createBird(w,{name:lead.name,stage,home:'resident',color:'white'});
  return setup(w,young,lead,young,id,profile,phase,level);
 }
 return setup(w,lead,peer,b,id,profile,phase,level);
}
function setup(w,lead,peer,b,id,profile,phase,level){
 for(const x of [lead,peer]){
  x.action={kind:'rest',target:null,startedTick:w.tick};
  Object.assign(x.needs,{food:85,energy:85});
 }
 const [preference,curiosity,sociability,caution]=profiles[profile];
 b.preference=preference;b.personality={curiosity,sociability,caution};
 b.needs.food=level;b.needs.energy=level;
 const [slot,color,tier]=id.split('-');
 if(!w.decor.inventory.some(i=>i.id===id))w.decor.inventory.push({id,slot,color,tier});
 w.decor.equipped.swing=id;validateWorld(w);
 const ctx={phase,viewKey:'native-room/cast/v1',turnKey:'open-1',tabKey:'tab-generation-1',castKey:'native-cast-1',
  selectedId:lead.id,riderId:lead.id,watcherId:peer.id,alive:true,visible:true,tabCurrent:true,pending:false,moving:false};
 return {w,b,lead,peer,ctx};
}
