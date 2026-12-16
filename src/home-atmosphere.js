import {allBirds} from './world-birds.js';
import {lifeStatus} from './life-care.js';
import {poseAtlas,presentationSeed} from './bird-poses.js';

const level=n=>Number.isFinite(n)?Math.max(0,Math.min(100,n)):100;
/** A disposable view of the committed world. Never a care/reward predicate.
 * No clock, RNG, cache, saved fields or writes; decoration previews omit it. */
export function homeAtmosphere(world,{selectedId=null,place=world.field?.place,panel='garden',error=false,memory=false,ending=false,hidden=false,motion=true}={}){
 const birds=allBirds(world),family=birds.filter(b=>b.home==='resident'&&!lifeStatus(world,b)?.death);
 const mature=family.filter(b=>['adult','juvenile'].includes(b.stage));
 const selected=birds.find(b=>b.id===selectedId);
 const food=mature.length?mature.reduce((n,b)=>n+level(b.needs.food),0)/mature.length:100;
 const energy=mature.length?Math.min(...mature.map(b=>level(b.needs.energy))):100;
 const cleanliness=level(world.care?.cleanliness),drops=world.gems?.droppings?.length||0;
 const blocked=error||memory?'storage':world.encounters?.raptor?.active?.hostile||family.some(b=>lifeStatus(world,b)?.condition)||selected&&lifeStatus(world,selected)?.condition?'health':ending||panel!=='garden'||place!=='home'||selected&&lifeStatus(world,selected)?.death?'screen':null;
 const state=blocked||(!family.length?'empty':!mature.length?'nest':food<60?'hungry':energy<60?'resting':cleanliness<=20||drops?'lived-in':'quiet');
 // Broad bands preserve a peaceful room through ordinary 100 -> 99 decay.
 const feed=food>=80?'plentiful':food>=60?'shared':'sparse';
 return {state,visible:!blocked,animate:!blocked&&!hidden&&motion&&!world.paused&&!!world.settings.motion,
  feed,grainFraction:feed==='plentiful'?1:feed==='shared'?.72:.44,
  scatter:blocked||!mature.length?0:Math.min(7,Math.floor((100-food)/15)+(cleanliness<=20?2:0)),
  selectedState:!selected?'none':lifeStatus(world,selected)?.death?'memorial':lifeStatus(world,selected)?.condition?'health':['egg','chick'].includes(selected.stage)?'nest':selected.home!=='resident'?'guest':level(selected.needs.food)<60?'hungry':level(selected.needs.energy)<60?'resting':'quiet'};
}

/** A quiet, individual rhythm only while the real bird is resting at home.
 * Feed, social actions, health, care responses and autonomous travel retain
 * priority. Every gesture is an existing native pose, never saved state. */
export function homeIdlePose(world,bird,elapsed=0,visible=true,{positions=new Map(),birds=[]}={}){
 if(!visible||world.field.place!=='home'||bird.home!=='resident'||!['adult','juvenile'].includes(bird.stage)||lifeStatus(world,bird)?.death||lifeStatus(world,bird)?.condition||bird.action?.kind!=='rest'||bird.action?.target)return null;
 const energy=level(bird.needs.energy),food=level(bird.needs.food);
 if(energy<60)return 'rest';
 if(food<60)return null;
 const seed=presentationSeed(world.worldId+':home:'+bird.id),time=Math.max(0,Number.isFinite(elapsed)?elapsed:0);
 const curious=bird.personality?.curiosity>60,cautious=!curious&&bird.personality?.caution>60,social=bird.personality?.sociability>65;
 const period=(curious?10000:cautious?19000:social?13500:16000)+seed%3000+(energy<80||food<80?5000:0);
 const phase=time+seed%period,index=Math.floor(phase/period);
 const duration=curious?2400:cautious?2100:2300;
 // Wide quiet intervals keep the picture calm. The per-bird phase staggers
 // gestures without consuming the game's random sequence or time.
 if(phase%period>=duration)return 'rest';
 const socialTurn=social&&(!curious&&!cautious||(index+(seed%2))%2===1);
 let toward=seed%2?'left':'right';
 const self=(socialTurn||curious&&bird.stage==='juvenile')&&positions.get(bird.id);
 let nearest=Infinity;
 if(self)for(const other of birds){
  if(other.id===bird.id||other.home!=='resident'||!['adult','juvenile'].includes(other.stage)||lifeStatus(world,other)?.death||lifeStatus(world,other)?.condition)continue;
  const point=positions.get(other.id);
  if(!point||point.x===self.x)continue;
  const distance=(point.x-self.x)**2+(point.y-self.y)**2;
  if(distance<nearest){nearest=distance;toward=point.x<self.x?'left':'right';}
 }
 // Sociable birds occasionally turn toward an actual housemate. When alone,
 // they groom instead of looking at a pretend partner. Curious adults inspect
 // with the native tilt; juveniles use their own available side pose.
 const gesture=socialTurn?(Number.isFinite(nearest)?toward:'preen'):curious?(bird.stage==='adult'?'tilt':toward):'preen';
 const atlas=poseAtlas(bird.color,bird.stage);
 return atlas&&Object.hasOwn(atlas.poses,gesture)?gesture:'rest';
}
