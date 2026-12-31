// Synthetic world matching the normalized fields consumed by native
// homeLadderContext and the pure decision module. No real save or engine.
export const profiles={
 quiet:{preference:'静かな枝',personality:{curiosity:40,sociability:35,caution:90}},
 curious:{preference:'探検',personality:{curiosity:85,sociability:40,caution:18}},
 social:{preference:'おしゃべり',personality:{curiosity:44,sociability:85,caution:20}},
 calm:{preference:'水浴び',personality:{curiosity:35,sociability:32,caution:25}}
};
export const stages=['adult','juvenile'];
export const colors=['white','sakura','cinnamon','silver'];
export function fixture(profile='quiet',stage='adult',color='white',needs=85){
 const b={id:'bird-01',name:'おもち',bornTick:10,home:'resident',stage,color,
   personality:{...profiles[profile].personality},preference:profiles[profile].preference,
   needs:{food:needs,energy:needs},action:{kind:'rest',target:null,startedTick:20}};
 const other={...structuredClone(b),id:'bird-02',bornTick:11};
 const w={worldId:'synthetic-world',revision:42,birds:[b,other],
    lifecycle:{birds:[{birdId:b.id,death:null,condition:null},{birdId:other.id,death:null,condition:null}]},
    decor:{equipped:{toy:'toy-sky-lovely',perch:'perch-mint-cozy'},inventory:[
      {id:'toy-sky-lovely',slot:'toy',color:'sky',tier:'lovely'},
      {id:'perch-mint-cozy',slot:'perch',color:'mint',tier:'cozy'}]},
    field:{place:'home',hostId:null},guestFriendships:{active:null},
    encounters:{garden:{open:false},raptor:{active:null},active:null,queue:[]},
    // Protected unrelated fields deliberately present.
    journal:[{id:'prior',ids:[b.id]}],gold:11,tick:20,rng:12345};
 const c={nativeReady:true,alive:true,visible:true,tabCurrent:true,pending:false,moving:false,
   panel:'garden',sheetOpen:true,selectedId:b.id,viewKey:'actual-ladder-view',tabKey:'live-tab',turnKey:'open-01'};
 return {w,b,other,c};
}
export function freezeTree(x){
 if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freezeTree);Object.freeze(x);}
 return x;
}
