import {colorPlayWorld} from './color-play.js';
import {createBird,validateWorld} from '../../src/engine.js';
export const profiles={
 curious:{preference:'探検',personality:{curiosity:86,sociability:40,caution:18}},
 social:{preference:'おしゃべり',personality:{curiosity:44,sociability:85,caution:20}},
 calm:{preference:'水浴び',personality:{curiosity:35,sociability:32,caution:25}},
 quiet:{preference:'静かな枝',personality:{curiosity:40,sociability:35,caution:90}}
};
export function perchWorld(itemId,profile='curious',stage='adult'){
 const world=colorPlayWorld();
 const bird=stage==='adult'?world.birds[0]:createBird(world,{name:'おもち',stage,home:'resident',color:'silver'});
 bird.preference=profiles[profile].preference;bird.personality={...profiles[profile].personality};
 bird.needs.food=85;bird.needs.energy=85;bird.action={kind:'rest',target:null,startedTick:world.tick};
 const [,color,tier]=itemId.split('-');
 if(!world.decor.inventory.some(i=>i.id===itemId))world.decor.inventory.push({id:itemId,slot:'perch',color,tier});
 world.decor.equipped.perch=itemId;validateWorld(world);
 return {world,bird,resting:{source:'resting',resting:true,viewKey:'fixture-view-01'},
  selected:{source:'furniture',picks:[itemId,world.decor.equipped.toy],viewKey:'fixture-view-01'}};
}
export function freezeTree(value){
 if(value&&typeof value==='object'&&!Object.isFrozen(value)){Object.values(value).forEach(freezeTree);Object.freeze(value);}
 return value;
}
