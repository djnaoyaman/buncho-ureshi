// Synthetic worlds only, built by the repository's current fixture and engine.
import {colorPlayWorld} from './color-play.js';
import {createBird,validateWorld} from '../../src/engine.js';
export const profiles={
 curious:{preference:'探検',personality:{curiosity:86,sociability:40,caution:18}},
 social:{preference:'おしゃべり',personality:{curiosity:44,sociability:85,caution:20}},
 calm:{preference:'水浴び',personality:{curiosity:35,sociability:32,caution:25}},
 quiet:{preference:'静かな枝',personality:{curiosity:40,sociability:35,caution:90}}
};
export function toyWorld(itemId,profile='curious',stage='adult'){
 const world=colorPlayWorld();
 const bird=stage==='adult'?world.birds[0]:createBird(world,{name:'おもち',stage,home:'resident',color:'silver'});
 bird.preference=profiles[profile].preference;bird.personality={...profiles[profile].personality};
 bird.needs.food=85;bird.needs.energy=85;bird.action={kind:'rest',target:null,startedTick:world.tick};
 const [,color,tier]=itemId.split('-');
 if(tier!=='cozy')world.decor.lifetimePoints=tier==='lovely'?160:400; // synthetic existing-tier fixture only
 if(!world.decor.inventory.some(i=>i.id===itemId))world.decor.inventory.push({id:itemId,slot:'toy',color,tier});
 world.decor.equipped.toy=itemId;validateWorld(world);
 return {world,bird,notice:{source:'noticed',noticed:true,viewKey:'fixture-view-01'},
  selected:{source:'furniture',picks:[itemId,world.decor.equipped.perch],viewKey:'fixture-view-01'}};
}
export function freezeTree(value){
 if(value&&typeof value==='object'&&!Object.isFrozen(value)){Object.values(value).forEach(freezeTree);Object.freeze(value);}
 return value;
}
