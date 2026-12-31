import {createWorld,createBird,validateWorld,serializeWorld,parseSave,economyToken,rememberCompanionWater} from '../src/engine.js';
import {encounterSystem as es} from '../src/encounters.js';
import {companionWaterObservation} from '../src/garden-companion-memory.js';
import {memoryTrailToken} from '../src/garden-memory-trail.js';
export {preparePairWaterCard,decidePairWaterCard} from '../src/garden-pair-water-card.js';
export function nativeFixture(choice='ripple',focus='water') {
 const w=createWorld(Date.UTC(2026,11,31,1),1234),a=w.birds[0];
 const b=createBird(w,{name:a.name,stage:'adult',home:'resident',color:'silver'});
 a.preference='探検';b.preference='静かな枝';
 for(const x of [a,b]){x.needs.food=85;x.needs.energy=85;x.action={kind:'rest',target:null,startedTick:w.tick};}
 for(const step of [()=>es.chooseCompanions(w,[a.id,b.id],economyToken(w)),()=>es.chooseAccompaniment(w,true,economyToken(w)),()=>es.selectGarden(w,'mizukagami',economyToken(w))])if(!step().changed)throw Error('native step');
 const r=rememberCompanionWater(w,[a.id,b.id],choice,companionWaterObservation(w,{selectedBirdId:a.id}).key,economyToken(w));
 if(!r||!es.leaveGarden(w,economyToken(w)).changed)throw Error('native diary');
 validateWorld(w);
 const world=parseSave(serializeWorld(w));
 return {world,selection:{...memoryTrailToken(world),subjectId:a.id,eventId:r.id,focus}};
}
