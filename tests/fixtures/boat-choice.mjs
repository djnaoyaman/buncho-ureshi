// No user saves. Plain normalized synthetic data.
export const cases={
 quiet:{preference:'静かな枝',personality:{curiosity:40,sociability:35,caution:90}},
 explorer:{preference:'探検',personality:{curiosity:85,sociability:40,caution:18}},
 social:{preference:'おしゃべり',personality:{curiosity:44,sociability:85,caution:20}},
 water:{preference:'水浴び',personality:{curiosity:35,sociability:32,caution:25}},
 quietWater:{preference:'水浴び',personality:{curiosity:30,sociability:35,caution:95}},
 quietPref:{preference:'静かな枝',personality:{curiosity:85,sociability:35,caution:20}}
};
export const stages=['adult','juvenile'];
export const colors=['white','sakura','cinnamon','silver'];
export function fixture(profile='quiet',stage='adult',color='white'){
 const b={id:'b1',name:'エド',bornTick:10,home:'resident',stage,color,
   preference:cases[profile].preference,personality:{...cases[profile].personality},
   needs:{food:85,energy:85},action:{kind:'rest',target:null,startedTick:20}};
 const other={...structuredClone(b),id:'b2',bornTick:11};
 const w={worldId:'synthetic-world',revision:42,birds:[b,other],
   lifecycle:{birds:[{birdId:b.id,death:null,condition:null},{birdId:other.id,death:null,condition:null}]},
   decor:{equipped:{bath:'bath-cream-cozy',paper:'paper-mint-cozy'},inventory:[{id:'bath-cream-cozy',slot:'bath',color:'cream',tier:'cozy'},{id:'paper-mint-cozy',slot:'paper',color:'mint',tier:'cozy'}]},
   field:{place:'home',hostId:null},guestFriendships:{active:null},
   encounters:{garden:{open:false},raptor:{active:null},active:null,queue:[]},
   journal:[{id:'prior',ids:[b.id]}],seed:12345,tick:20,economy:{gold:11}};
 const c={nativeReady:true,alive:true,visible:true,tabCurrent:true,pending:false,moving:false,
   panel:'garden',sheetOpen:true,selectedId:b.id,viewKey:'native-boat-view',tabKey:'live-tab',turnKey:'open-01'};
 return {w,b,other,c};
}
export function freezeTree(x){if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freezeTree);Object.freeze(x);}return x;}
