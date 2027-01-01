// C02-COMPARISON-LINK01 — read-only projection for the temporary comparison.
// Open the already-existing exact diary card; deliberately NOT a Studio
// transfer or authorization to travel, paint, mutate the World or save.
import {compareGardenMemories,savedPairWaterObservation} from './garden-memory-trail.js';
export function comparisonWaterCardLinks(world,token,subjectId,firstId,secondId){
 const comparison=compareGardenMemories(world,token,subjectId,firstId,secondId);
 if(!comparison)return [];
 return [comparison.first,comparison.second].flatMap((row,index)=>{
  const pair=savedPairWaterObservation(world,token,row.id);
  if(!pair||!pair.participants.some(p=>p.id===subjectId))return [];
  // Existing native waterDiary(w,birdId) details ID. No selectors from
  // free text; event IDs are already strictly validated by the projection.
  return [{side:index===0?'first':'second',eventId:row.id,subjectId,
    worldId:token.worldId,revision:token.revision,targetId:'game-water-diary-'+row.id,
    label:pair.label+'の 日記を ひらく'}];
 });
}
