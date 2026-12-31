// Synthetic only. Gate stubs deliberately model return SHAPES; production
// homeToyInterest and homeFurnitureChoice must be wired by the supervisor.
const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x)}return x};
export const profiles={
 quiet:{preference:'静かな枝',personality:{curiosity:30,sociability:22,caution:94}},
 curious:{preference:'探検',personality:{curiosity:88,sociability:36,caution:20}},
 social:{preference:'おしゃべり',personality:{curiosity:36,sociability:89,caution:22}},
 calm:{preference:'水浴び',personality:{curiosity:39,sociability:32,caution:30}}
};
export function fixture(id,mood='curious',stage='adult',source='noticed'){
 const [,color,tier]=id.split('-');
 const bird={id:'resident-17',name:'エド',home:'resident',bornTick:2,stage,color:'white',
  ...structuredClone(profiles[mood]),needs:{food:92,energy:83},action:{kind:'rest',target:null,startedTick:12},
  parents:['parent-1','parent-2'],partner:'resident-25'};
 const twin={...structuredClone(bird),id:'resident-25',bornTick:7,color:'sakura'};
 const world={worldId:'synthetic-b04',revision:51,tick:42,seed:20261231,field:{place:'home',hostId:null},
  birds:[bird,twin],encounters:{garden:{open:false},raptor:{active:null},active:null,queue:[]},
  guestFriendships:{active:null},decor:{equipped:{toy:id,perch:'perch-mint-cozy',bath:'bath-rose-cozy'},
   inventory:[{id,slot:'toy',color,tier},{id:'perch-mint-cozy',slot:'perch',color:'mint',tier:'cozy'},
    {id:'bath-rose-cozy',slot:'bath',color:'rose',tier:'cozy'}]},
  diary:[{id:'synthetic-diary-1',birdId:twin.id}],gems:15,gold:120,keepsakes:[{id:'synthetic-keep'}],
  families:[{mother:'parent-1',father:'parent-2'}],memorials:[]};
 const context={source,alive:true,open:true,visible:true,tabCurrent:true,pending:false,moving:false,
  selectedId:bird.id,viewKey:'sheet-1',tabKey:'tab-generation-1',turnKey:'new-turn-1',
  noticed:true,askOpen:true,picks:[id,'bath-rose-cozy']};
 const gateCalls={interest:0,furniture:0};
 const gates={
  homeToyInterest(w,b){
   gateCalls.interest++;
   if(w.birds.includes(b)&&b.syntheticCondition!==true&&!w.birds.some(x=>x.syntheticCondition===true))return {
    choice:'toy:'+w.decor.equipped.toy,interest:b.personality.caution>b.personality.curiosity?'watch':'approach'
   };return null;
  },
  homeFurnitureChoice(w,b,p){
   gateCalls.furniture++;
   return mood==='quiet'?{slot:null,pose:'rest'}:p.includes(w.decor.equipped.toy)?{
    slot:'toy',itemId:w.decor.equipped.toy,pose:'right'}:null;
  }
 };
 return {world,bird,twin,context,gates,gateCalls,freeze(){freeze(world);freeze(context)}};
}
