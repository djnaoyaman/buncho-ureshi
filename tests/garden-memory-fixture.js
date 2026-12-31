// Synthetic only. Actual main reply functions produce valid event fixtures.
import {
 companionGardenReply,companionClues,companionWaterReply,companionWaterScenes,waterMemoryResult
} from '../src/garden-companion-memory.js';
const bird=(id,opts={})=>({id,name:'おもち',color:'white',stage:'adult',home:'resident',
 preference:'探検',parents:[],partner:null,needs:{food:90,energy:90},action:{kind:'rest',target:null},...opts});
const water=(id,choice,birds,tick,stages)=>({
 id,kind:'companion-water-memory',tick,at:10000+tick,ids:birds.map(b=>b.id),
 condition:companionWaterScenes[choice],result:waterMemoryResult(birds.length),
 data:{choice,stages,replies:birds.map(b=>companionWaterReply(b,choice))}
});
const glade=(id,choice,b,tick)=>({
 id,kind:'companion-garden-memory',tick,at:10000+tick,ids:[b.id],
 condition:companionClues[choice],result:companionGardenReply(b,choice)[1],data:{choice}
});
export function fixture(){
 const a=bird('b1'),b=bird('b2',{color:'silver',preference:'静かな枝',parents:['b9']}),
  c=bird('b3',{name:'くるみ',color:'sakura',preference:'水浴び'}),
  d=bird('b4',{name:'こむぎ',home:'departed',color:'cinnamon',preference:'おしゃべり'});
 return {worldId:'synthetic-c-trail',revision:7,tick:50,field:{place:'home'},paused:false,
   encounters:{garden:{open:false},active:null,queue:[],raptor:{active:null},crow:{lastArrivalAt:null}},
   birds:[a,b,c],archive:[d],journal:[
     glade('e1','listen',a,10),water('e2','ripple',[a,b],20,['juvenile','adult']),
     water('e3','mirror',[b,a],30,['juvenile','adult']),glade('e4','look',a,40),
     water('e5','mirror',[a,c],42,['adult','adult']),water('e6','ripple',[c],43,['adult']),
     water('e7','mirror',[d,a],44,['juvenile','adult'])
   ],events:[glade('e8','listen',c,48)],
   economy:{gold:13},clock:{tick:50},rng:{synthetic:1},album:{photos:[{id:'synthetic-photo'}]},
   diary:{notes:['synthetic diary']}};
}
export function deepFreeze(obj){
 if(obj&&typeof obj==='object'&&!Object.isFrozen(obj)){Object.freeze(obj);Object.values(obj).forEach(deepFreeze);}
 return obj;
}
