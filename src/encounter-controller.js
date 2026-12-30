import {COMPANION_WATER_MEMORY,COMPANION_GARDEN_MEMORY,COMPANION_FAMILY_MEMORY,companionClues,companionFamilyRecall,companionReady,companionGardenReply,companionGladeCanObserve,companionGardenObservation,companionWaterObservation,companionWaterReply,parentWaterPair,parentWaterReplies,storedParentWaterMemory,storedCompanionWaterMemory,storedCompanionMemory} from './garden-companion-memory.js';
import {friendGardenBirds,friendGardenVisitCurrent,friendVisitBirds,rememberCompanionGarden,rememberCompanionWater,rememberFriendGardenWater,rememberParentWater} from './engine.js';
import {createEncounterPetResponse} from './encounter-pet-response.js';
import {syncStoryFriendPortraits} from './garden-story-art-ui.js';
import {startShowcase,completeShowcase,buyShowcaseItem} from './garden-showcase.js';
import {syncGardenKeepsakeLayout} from './garden-keepsake-layout.js';
import {gardenFamilyGuide} from './garden-expedition-ui.js';
import {startExpedition,chooseExpedition,completeExpedition,revisitExpedition} from './garden-expedition.js';
import {startLeafEvent,chooseLeafEvent,completeLeafEvent,setLeafKeepsakeDisplay} from './garden-leaf-event.js';
import {createGardenJogFeedback} from './garden-jog-feedback.js';
import {createPettingClock} from './petting-clock.js';
import {createCompanionDraft,eligibleCompanions} from './garden-companion-ui.js';
import {GARDENS,gardenSelectorOffset} from './data/gardens.js';
import {mountGardenJog} from './garden-jog.js';
import {petGardenRaptor} from './garden-raptors.js';
import {renderRaptorNotebook,renderRaptorFriendship} from './garden-raptor-ui.js';
import {createGardenCrowClock,arriveGardenCrow,crowCoolingDown,crowScene,petGardenCrow,crowTarget} from './garden-crows.js';
import {renderCrowNotebook,renderCrowFriendship} from './garden-crow-ui.js';
import {mountEncounterMedia} from './encounter-media.js';
import {mountGardenBirdMotion} from './garden-bird-motion.js';
import {hasSharedStageLease} from './garden-actor-motion.js';
import {encounterSystem} from './encounters.js';
import {gardenFriendSignalContext,gardenFriendSignalExchange,friendGardenOptions,renderEncounterNotebook,renderEncounterPage,renderEncounterScene,renderFinchGarden,renderEncounterFriendship} from './encounter-ui.js';
// Narrow presentation proof. Compare authoritative parsed markup before any
// actor style, shadow, flight renderer or media-ready attribute can mutate it.
export function retainReadyGardenStage(old,next,prior){
 return !!old&&!!next&&!!prior&&old.garden===next.garden&&old.garden==='bird-zebra-finch'&&
  !!old.world&&old.world===next.world&&old.world===prior.world&&
  old.garden===prior.garden&&next.signature===prior.signature&&
  old.source===next.source&&!!old.source&&old.ready&&old.proof&&next.proof&&
  (old.admitted||old.exactCompanionClose&&old.admissionLease&&old.occlusionPending)&&
  old.motion&&next.motion&&!old.blocked&&!next.blocked&&!old.risk&&!next.risk;
}
// The proven #34 fixed pane may retain exact nodes during an ordinary,
// same-roster redraw. It never inherits #07's special companion-close rule.
export function retainReadyMaskedGardenStage(old,next,prior){
 return !!old&&!!next&&!!prior&&old.garden==='bird-masked-finch'&&old.garden===next.garden&&old.garden===prior.garden&&
  !!old.world&&old.world===next.world&&old.world===prior.world&&!!next.signature&&next.signature===prior.signature&&
  old.source===next.source&&!!old.source&&old.ready&&old.masked&&next.masked&&old.admitted&&old.admissionLease&&
  old.motion&&next.motion&&!old.blocked&&!next.blocked&&!old.risk&&!next.risk;
}
function keepDirectChild(live,draft,kept,placeholder){
 for(const node of [...live.childNodes])if(node!==kept)node.remove();
 for(const node of [...draft.childNodes]){
  if(node===placeholder)break;
  live.insertBefore(node,kept);
 }
 for(const node of [...draft.childNodes])if(node!==placeholder)live.append(node);
}
/** Host injects its single existing transaction store. Never creates a second save/backend. */
export function mountEncounterPanel(root,{getWorld,transact,getSelectedBirdId=()=>null,onHouseholdBird=()=>{},onGarden=async()=>{},onGardenChanged=()=>{},onCrowWarning=()=>{},onHome=()=>{},onDiary=()=>{},onReward=()=>{},meetFriend=null,completeEncounter=null,system=encounterSystem,initialMode='notebook',base='/buncho-ureshi/',crowRandom=Math.random,sharedPredatorClock=false,petNow=()=>performance.now(),getSound=()=>true}={}){
  if(typeof getWorld!=='function'||typeof transact!=='function')throw new Error('図鑑の保存先が必要です。');
  let alive=true,busy=false,mode=initialMode==='garden'?'garden':'notebook',pageId=null,showPhoto=false,generation=0,notice='',worldId=getWorld().worldId,revealGardenId=null,renderedView=null;
  let rub=null,petFlight=false,petTimer=null;
  let rawSharedStage=null;
  // Earn at most one point per second of active input, never idle time.
  const petClock=createPettingClock(petNow);
  let expeditionCelebration=null,showcaseCelebration=null,guideSelection=null,companionObservation=null,friendSignalSelection=null;
  const gardenInterfaceBlocked=()=>mode!=='garden'||busy||doc.hidden||doc.body.hasAttribute('data-game-view-blocked')||
      !!root.closest?.('[inert]')||!!doc.querySelector('dialog:modal,.game-bird-sheet[open]');
  const gardenWarning=w=>{
    const crow=crowScene(w);
    return !!(w.encounters.raptor?.active||crowClock.warning||crowFlight||crow?.retreat||crow?.phase==='visiting');
  };
  let friendTrip=null,familyWaterTrip=null,familyGladeTrip=null,pairGuideTrip=null;
  function currentPairGuide(w){
    const trip=pairGuideTrip;
    if(!trip)return null;
    const {garden,gardenFriends}=w.encounters;
    const [lead,peer]=[trip.leadId,trip.peerId].map(id=>w.birds.find(bird=>bird.id===id));
    if(mode!=='garden'||trip.worldId!==w.worldId||w.field.place!=='home'||!garden.open||
      garden.id!==trip.place||garden.visits[trip.place]!==trip.visits||getSelectedBirdId()!==trip.leadId||
      gardenFriends.attendees.length!==2||gardenFriends.attendees[0]!==trip.leadId||gardenFriends.attendees[1]!==trip.peerId||
      !companionReady(w,lead)||!companionReady(w,peer)){
      pairGuideTrip=null;return null;
    }
    return [lead,peer];
  }
  function currentFamilyGlade(w){
    const trip=familyGladeTrip;
    if(!trip)return null;
    const {garden,gardenFriends,active,queue}=w.encounters;
    if(mode!=='garden'||trip.worldId!==w.worldId||w.field.place!=='home'||!garden.open||
      garden.id!=='komorebi'||garden.visits.komorebi!==trip.visits||
      gardenFriends.attendees.length!==2||!gardenFriends.attendees.includes(trip.parentId)||
      !gardenFriends.attendees.includes(trip.childId)){familyGladeTrip=null;return null;}
    if(gardenInterfaceBlocked()||gardenWarning(w)||active||queue.length)return null;
    const parent=w.birds.find(bird=>bird.id===trip.parentId),child=w.birds.find(bird=>bird.id===trip.childId);
    const ready=bird=>companionReady(w,bird)&&bird.needs.energy>=40&&bird.action.kind!=='nest';
    if(!ready(parent)||!ready(child)||!child.parents.includes(parent.id)){trip.choice=null;return null;}
    const record=w.journal.find(row=>row.kind===COMPANION_FAMILY_MEMORY&&row.id===trip.memoryId&&
      row.ids[0]===parent.id&&row.ids[1]===child.id);
    if(!record)return null;
    const remembered=record.data.gardenChoice;
    const source=w.journal.find(row=>row.kind===COMPANION_GARDEN_MEMORY&&row.ids[0]===parent.id&&row.data.choice===remembered);
    const pose=companionFamilyRecall(record,source);
    return pose?{parent,child,remembered,pose,choice:trip.choice}:null;
  }
  function gladeDeparture(w=getWorld()){
    if(!familyGladeTrip)return soloGladeDeparture(w);
    const scene=currentFamilyGlade(w);
    if(!scene?.choice)return null;
    const {choice,remembered,parent,child}=scene;
    const pose=choice===remembered?scene.pose:companionGardenReply(child,choice)[0];
    const {worldId,memoryId,visits}=familyGladeTrip;
    const key=JSON.stringify([worldId,memoryId,visits,parent.id,child.id,choice,pose]);
    return {key,worldId,birdId:child.id,parentId:parent.id,choice,pose,glade:true};
  }
  function focusFamilyGlade(open=false){
    const item=root.querySelector('[data-family-glade-result]')||root.querySelector('[data-family-glade-choice]');
    if(!item)return;
    if(open)item.closest('details[data-garden-details=observe]').open=true;
    item.focus({preventScroll:true});item.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function currentFamilyWater(w){
    const trip=familyWaterTrip;
    if(!trip)return null;
    const {garden,gardenFriends,active,queue}=w.encounters;
    if(mode!=='garden'||trip.worldId!==w.worldId||w.field.place!=='home'||!garden.open||
      garden.id!=='mizukagami'||garden.visits.mizukagami!==trip.visits||
      gardenFriends.attendees.length!==2||!gardenFriends.attendees.includes(trip.parentId)||
      !gardenFriends.attendees.includes(trip.childId)){familyWaterTrip=null;return null;}
    if(gardenInterfaceBlocked()||gardenWarning(w)||active||queue.length)return null;
    const pair=parentWaterPair(w,trip);
    if(!pair){trip.answer=null;return null;}
    const [parent,child]=pair;
    const source=w.journal.find(entry=>entry.id===trip.sourceId&&entry.kind===COMPANION_WATER_MEMORY);
    const index=source?.ids.indexOf(parent.id);
    if(!source||index<0||source.data.choice!==trip.choice||source.ids[1-index]!==trip.peerId||source.ids.includes(child.id)){
      familyWaterTrip=null;return null;
    }
    const solo=source.ids.length===1,[pastPose,past]=source.data.replies[index];
    return {...trip,parent,child,solo,pastPose,past,saved:solo?null:storedParentWaterMemory(w,trip)};
  }
  function focusFamilyWater({open=false}={}){
    const item=root.querySelector('[data-family-water-result]');
    if(!item)return;
    if(open)item.closest('details[data-garden-details=observe]').open=true;
    item.focus({preventScroll:true});item.scrollIntoView({block:'nearest',behavior:'instant'});
  }

  function isFriendTripSource(w,trip){
    return trip?.worldId===w.worldId&&w.field.place==='friend'&&w.field.hostId===trip.hostId&&
      w.field.enteredTick===trip.enteredTick;
  }
  function currentFriendObservation(w){
    const trip=friendTrip;
    if(!trip)return null;
    if(mode!=='garden'||!friendGardenVisitCurrent(w,trip)){friendTrip=null;return null;}
    if(gardenInterfaceBlocked()||gardenWarning(w))return null;
    const birds=friendGardenBirds(w,trip);
    if(!birds)return null;
    const {place,choice}=trip;
    const saved=place==='mizukagami'?storedCompanionWaterMemory(w,birds.map(bird=>bird.id),choice):null;
    return {birds,place,choice,saved};
  }
  function focusFriendObservation(open=false){
    const item=root.querySelector('[data-friend-garden-result]');
    if(!item)return;
    if(open)item.closest('details').open=true;
    item.focus({preventScroll:true});item.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  const currentFriendSignal=w=>gardenInterfaceBlocked()||gardenWarning(w)?null:gardenFriendSignalContext(w,getSelectedBirdId());
  const currentFamilyGuide=w=>gardenInterfaceBlocked()?null:
    gardenFamilyGuide(w,{blocked:gardenWarning(w),selection:guideSelection});
  const currentCompanionObservation=w=>{
    if(familyWaterTrip||familyGladeTrip||gardenInterfaceBlocked())return null;
    const options={blocked:gardenWarning(w),selectedBirdId:getSelectedBirdId()};
    return w.encounters.garden.id==='mizukagami'?companionWaterObservation(w,options):companionGardenObservation(w,options);
  };
  const canChooseObservation=(observation,choice)=>!!observation&&
    (observation.surface==='water'?['ripple','mirror']:['listen','look']).includes(choice);
  function soloGladeDeparture(w){
    const {garden,gardenFriends}=w.encounters;
    if(friendTrip||pairGuideTrip||w.field.place!=='home'||garden.id!=='komorebi'||gardenFriends.attendees.length!==1)return null;
    const observation=currentCompanionObservation(w),state=companionObservation;
    if(!canChooseObservation(observation,state?.choice)||observation.key!==state.key||
      observation.bird.id!==gardenFriends.attendees[0])return null;
    const {bird}=observation,{choice}=state,visits=garden.visits.komorebi;
    const [pose]=companionGardenReply(bird,choice);
    const key=JSON.stringify([observation.key,choice,pose]);
    return {key,worldId:w.worldId,birdId:bird.id,visits,choice,pose,glade:true,soloGlade:true};
  }
  function pairGuideDeparture(w=getWorld()){
    const pair=currentPairGuide(w),trip=pairGuideTrip,state=companionObservation;
    if(!pair||state?.birdId)return null;
    const observation=currentCompanionObservation(w);
    if(!canChooseObservation(observation,state?.choice)||observation.bird.id!==trip.leadId||
      observation.key!==state.key||observation.pairKey!==state.pairKey)return null;
    const {choice}=state;
    if(observation.surface!=='water'&&!pair.every(companionGladeCanObserve))return null;
    const [pose]=observation.surface==='water'?companionWaterReply(pair[0],choice):companionGardenReply(pair[0],choice);
    const peerPose=observation.surface==='water'?null:companionGardenReply(pair[1],choice)[0];
    const key=JSON.stringify([trip.worldId,trip.place,trip.visits,trip.leadId,trip.peerId,choice,pose,...(peerPose===null?[]:[peerPose])]);
    return {...trip,key,choice,pose,...(peerPose===null?{}:{peerPose}),pairGuide:true};
  }
  function waterDeparture(world=getWorld()){
    if(familyWaterTrip){
      const scene=currentFamilyWater(world);
      if(!scene?.answer)return null;
      const {worldId,visits,sourceId,choice,watching,answer,parent,child}=scene;
      const [[parentPose],[pose]]=parentWaterReplies([parent,child],choice,watching,answer);
      const key=JSON.stringify([worldId,visits,sourceId,parent.id,child.id,choice,watching,answer,parentPose,pose]);
      return {key,worldId,sourceId,parentId:parent.id,birdId:child.id,choice,pose,gardenAnswer:answer,familyWater:true};
    }
    const trip=friendTrip;
    if(trip){
      const observation=currentFriendObservation(world);
      if(observation?.place!=='mizukagami')return null;
      const [,guest]=observation.birds;
      return {...trip,friend:true,pose:companionWaterReply(guest,trip.choice)[0]};
    }
    const observation=currentCompanionObservation(world),state=companionObservation;
    if(observation?.surface!=='water'||observation.key!==state?.key||observation.pairKey!==state.pairKey||
      !canChooseObservation(observation,state.choice))return null;
    const departure={worldId:world.worldId,birdId:observation.bird.id,key:observation.key,choice:state.choice};
    if(observation.birds.length===1)return departure;
    const chosen=observation.birds.find(bird=>bird.id===state.birdId);
    if(!chosen)return null;
    const selected=companionWaterObservation(world,{selectedBirdId:chosen.id});
    return {...departure,birdId:chosen.id,key:selected.key,firstBirdId:observation.bird.id,pairKey:observation.pairKey};
  }
  const guideButton=({memory,child,choice,exchangeOrder})=>{
    if(exchangeOrder)return [...root.querySelectorAll('[data-family-exchange-order]')].find(button=>button.dataset.familyExchangeOrder===exchangeOrder);
    if(memory)return [...root.querySelectorAll('[data-family-guide-memory]')].find(button=>button.dataset.familyGuideMemory===memory);
    if(child)return [...root.querySelectorAll('[data-family-guide-child]')].find(button=>button.dataset.familyGuideChild===child);
    return ['follow','stay'].includes(choice)?root.querySelector(`[data-family-guide-choice="${choice}"]`):null;
  };
  const focusedGuide=()=> {
    const button=doc.activeElement,card=button?.closest?.('[data-family-guide-key]');
    const observation=button?.closest?.('[data-companion-observation-key]');
    if(observation&&root.contains(observation))return {companionKey:observation.dataset.companionObservationKey,
      companionChoice:button.dataset.companionObserve,companionBird:button.dataset.companionWaterFollow,
      gladeBird:button.dataset.companionGladeSave||button.dataset.companionGladeDiary,
      soloArrival:button.hasAttribute('data-solo-garden-arrival')};
    const exchange=button?.closest?.('[data-family-exchange-key]');
    if(exchange&&root.contains(exchange))return {exchangeKey:exchange.dataset.familyExchangeKey,
      exchangeOrder:button.dataset.familyExchangeOrder};
    return card&&root.contains(card)?{key:card.dataset.familyGuideKey,actor:card.dataset.familyGuideSelectedChild,
      memory:button.dataset.familyGuideMemory,child:button.dataset.familyGuideChild,choice:button.dataset.familyGuideChoice}:null;
  };
  let companionDraft=null,companionMessage='';
  const discardCompanions=()=>{companionDraft=null;companionMessage='';};
 const crowClock=createGardenCrowClock({random:crowRandom});
 let crowFlight=false,crowTimer=null,crowPhase=null,crowEpoch=0,crowContext=null;
 const stopCrow=()=>{crowClock.reset();crowEpoch++;onCrowWarning(false);};
 const syncCrowContext=w=>{const key=`${w.worldId}:${w.encounters.garden.id}:${crowTarget(w)?.id}`;if(key!==crowContext){stopCrow();crowContext=key;}return key;};
  const doc=root.ownerDocument,win=doc.defaultView;
  const media=mountEncounterMedia(root);
  const petResponse=createEncounterPetResponse(root,getWorld,{getSound});
  const petPoints=(w,kind,id)=>(kind==='crows'?w.encounters.crow.visits:kind==='raptors'?w.encounters.raptor.visits:w.encounters.friendship).find(v=>v.id===id)?.petPoints||0;
  let keepsakeFrame=null;
  const scheduleKeepsake=()=>{
    if(!alive||keepsakeFrame!==null)return;
    const run=()=>{keepsakeFrame=null;if(alive&&root.isConnected)syncGardenKeepsakeLayout(root);};
    if(win.requestAnimationFrame)keepsakeFrame=win.requestAnimationFrame(run);else run();
  };
  const keepsakeObserver=win.ResizeObserver?new win.ResizeObserver(scheduleKeepsake):null;
  keepsakeObserver?.observe(root);
  win.addEventListener('resize',scheduleKeepsake);
  root.addEventListener('load',scheduleKeepsake,true);

  let hostCatalogScroll=null,hostGardenScroll=null,hostEntryReading=null,renderedReadingKey=null;
  const entryReading=()=>{
    const card=root.querySelector('.finch-record-card');if(!card||!renderedReadingKey)return null;
    const active=doc.activeElement,reading=active?.closest?.('details[data-notebook-reading]');
    const focused=reading&&card.contains(reading)?{section:reading.dataset.notebookReading,summary:active.matches('summary'),href:active.matches('a[href]')?active.getAttribute('href'):null,index:[...reading.querySelectorAll('a[href]')].indexOf(active)}:null;
    return {key:renderedReadingKey,open:[...card.querySelectorAll('details[data-notebook-reading][open]')].map(d=>d.dataset.notebookReading),focused,scroll:root.scrollTop};
  };
  const bookletSummaryFocus=()=>{
    const active=doc.activeElement,key=active?.parentElement?.dataset?.gardenDetails;
    return active?.matches?.('summary')&&root.contains(active)&&active.closest('.garden-about-booklet')&&['about','about-rules'].includes(key)?key:null;
  };
  const rememberCatalog=()=>{
    hostEntryReading=entryReading();
    const catalog=root.querySelector('.finch-catalog');hostCatalogScroll=catalog?{view:renderedView,top:catalog.scrollTop}:null;
    // The game replaces its overlay before calling refresh(). Capture the
    // inner dock while it is still attached; reading after reattachment is
    // too late in browsers that reset nested scroll offsets on detach.
    const garden=root.querySelector('.finch-garden');
    hostGardenScroll=garden?{
      view:renderedView,world:garden.dataset.gardenWorld,
      gardenId:garden.querySelector('[aria-current=page]')?.dataset.gardenSelect,
      bookletFocus:bookletSummaryFocus(),guideFocus:focusedGuide(),
      familyGuideOpen:!!garden.querySelector('details[data-garden-details=expedition][open] [data-family-guide-key]'),
      expeditionActors:[...garden.querySelectorAll("[data-expedition-actor]")].map(n=>n.value),
      showcaseSelection:[...garden.querySelectorAll('[data-showcase-actor],[data-showcase-item]')].map(n=>n.value),
      details:new Map([...garden.querySelectorAll('details[data-garden-details][open]')].map(d=>[d.dataset.gardenDetails,d.scrollTop])),
    }:null;
  };
  doc.addEventListener('buncho-game-will-render',rememberCatalog);
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const jogFeedback=createGardenJogFeedback({Context:win.AudioContext||win.webkitAudioContext,navigator:win.navigator,getSound,isActive:()=>alive&&root.isConnected&&mode==='garden'&&doc.visibilityState!=='hidden'&&!Array.from(doc.querySelectorAll('dialog[open]')).some(dialog=>!dialog.contains(root))});
  const jog=mountGardenJog(root,{items:GARDENS,getCommitted:()=>getWorld().encounters.garden.id,isBusy:()=>busy,onCommit:id=>garden(id),onGesture:e=>{if(e.isTrusted)jogFeedback.gesture({release:e.type==='pointerup'||e.type==='touchend'});},onStep:()=>jogFeedback.step(),onSettled:()=>jogFeedback.settled(),onCancel:()=>jogFeedback.cancel()});
  function render({focus=false,closedCompanion=null}={}){
    if(!alive)return;petResponse.cancel();const w=getWorld();syncCrowContext(w);if(mode!=='garden'||w.worldId!==worldId)jogFeedback.cancel();
    if(companionDraft&&(mode!=='garden'||companionDraft.worldId!==w.worldId||companionDraft.gardenId!==w.encounters.garden.id))discardCompanions();
    if(mode!=='garden'||w.paused||w.worldId!==worldId||doc.querySelector('.game-bird-sheet[open]'))stopCrow();
    if(w.worldId===worldId&&rub&&rub.generation===generation&&['entry','crows','raptors'].includes(mode)&&pageId===rub.id){refreshBond();return;}
    if(w.worldId!==worldId){rub=null;petClock.reset();clearTimeout(petTimer);}
    const view=`${w.worldId}:${mode}:${pageId}:${showPhoto}`,oldEntryScroll=view===renderedView?root.scrollTop:0;
    const oldCatalogScroll=view===renderedView?(hostCatalogScroll?.view===view?hostCatalogScroll.top:root.querySelector('.finch-catalog')?.scrollTop):0;
    hostCatalogScroll=null;
    renderedView=view;
    const oldGarden=root.querySelector('.finch-garden');
    const savedGarden=hostGardenScroll?.view===view&&hostGardenScroll.world===w.worldId
      &&hostGardenScroll.gardenId===w.encounters.garden.id?hostGardenScroll:null;
    hostGardenScroll=null;
    const oldDetails=savedGarden?.details||new Map(oldGarden?[...oldGarden.querySelectorAll('details[data-garden-details][open]')].map(d=>[d.dataset.gardenDetails,d.scrollTop]):[]);
    const jogFocus=doc.activeElement?.matches?.('[data-jog-center]');
    const oldSelector=root.querySelector('.finch-garden-selector');
    const oldScroll=oldSelector?.scrollLeft, oldSelected=oldSelector?.querySelector('[aria-current=page]')?.dataset.gardenSelect;
    const sameBooklet=oldGarden?.dataset.gardenWorld===w.worldId&&oldSelected===w.encounters.garden.id;
    const outsideBookletFocus=doc.activeElement!==doc.body&&doc.activeElement!==doc.documentElement&&!bookletSummaryFocus();
    const bookletFocus=sameBooklet&&!outsideBookletFocus?(savedGarden?.bookletFocus??bookletSummaryFocus()):null;
    if(w.worldId!==worldId){worldId=w.worldId;expeditionCelebration=null;showcaseCelebration=null;generation++;busy=false;mode='notebook';pageId=null;notice='';}
    const focused=doc.activeElement,companionFocus=focused?.closest?.('.finch-companion-settings')?(focused.hasAttribute('data-garden-companion')?['data-garden-companion',focused.dataset.gardenCompanion]:focused.hasAttribute('data-garden-accompany')?['data-garden-accompany',focused.dataset.gardenAccompany]:focused.hasAttribute('data-garden-companions-save')?['data-garden-companions-save',null]:focused.hasAttribute('data-companion-summary')?['data-companion-summary',null]:null):null;
    const nextReadingKey=['entry','raptors','crows'].includes(mode)&&pageId?`${w.worldId}:${mode}:${pageId}`:null,priorReading=hostEntryReading||entryReading();
    const savedReading=priorReading?.key===nextReadingKey?priorReading:null;hostEntryReading=null;renderedReadingKey=nextReadingKey;
    const expeditionActors=sameBooklet?(savedGarden?.expeditionActors||[...root.querySelectorAll('[data-expedition-actor]')].map(n=>n.value)):[];
    const expeditionFocus=focused?.dataset?.expeditionActor;
    const friendSignalContext=currentFriendSignal(w);
    if(friendSignalSelection?.key!==friendSignalContext?.key||!friendSignalContext?.friends.some(f=>f.id===friendSignalSelection?.friendId))friendSignalSelection=null;
    const familyGuide=currentFamilyGuide(w);
    const familyWater=currentFamilyWater(w),familyGlade=currentFamilyGlade(w);
    const guidePair=currentPairGuide(w),observation=currentCompanionObservation(w);
    if(companionObservation?.key!==observation?.key||companionObservation?.pairKey!==observation?.pairKey||
      companionObservation?.arrival&&w.encounters.gardenFriends.attendees.length!==1)companionObservation=null;
    const nearby=observation?{...observation,guidePair,arrival:companionObservation?.arrival}:null;
    if(!familyGuide||guideSelection?.key!==familyGuide.key||guideSelection.memoryKey!==familyGuide.memoryKey)guideSelection=null;
    else if(guideSelection.childId!==familyGuide.child.id)guideSelection={...guideSelection,childId:familyGuide.child.id,choice:null};
    if(guideSelection?.exchange&&guideSelection.exchange.key!==familyGuide?.exchange?.key)delete guideSelection.exchange;
    const guideFocus=focusedGuide()||savedGarden?.guideFocus;
    const guideWasOpen=savedGarden?.familyGuideOpen||oldGarden?.querySelector('details[data-garden-details=expedition][open] [data-family-guide-key]');
    const guideInterrupted=guideWasOpen&&!familyGuide&&
      (crowClock.warning||w.encounters.raptor?.active||crowScene(w)?.retreat);
    if(guideInterrupted)oldDetails.delete('expedition');
    const observationInterrupted=oldDetails.has('observe')&&!nearby&&gardenWarning(w)&&
      (guideFocus?.companionKey||oldGarden?.querySelector('[data-companion-observation-key]'));
    if(observationInterrupted)oldDetails.delete('observe');
    if(!oldDetails.has('expedition'))oldDetails.delete('family-exchange');
    const showcaseSelection=sameBooklet?(savedGarden?.showcaseSelection||[...root.querySelectorAll('[data-showcase-actor],[data-showcase-item]')].map(n=>n.value)):[];
    const showcaseFocus=focused?.hasAttribute?.('data-showcase-item')?'item':focused?.dataset?.showcaseActor;
    onCrowWarning(!!crowClock.warning);
    media.preserve();
    const html=(mode==='raptors'?renderRaptorNotebook(w,{base,id:pageId}):mode==='crows'?renderCrowNotebook(w,{base,id:pageId}):mode==='event'?renderEncounterScene(w,{system,base}):mode==='garden'?renderFinchGarden(w,{system,base,selectedBirdId:getSelectedBirdId(),crowWarning:crowClock.warning,companionDraft,companionMessage,expeditionCelebration,showcaseCelebration,familyGuide,guideChoice:guideSelection?.choice,companionObservation:nearby,companionChoice:companionObservation?.choice,companionWaterBird:companionObservation?.birdId,friendObservation:currentFriendObservation(w),familyWater,familyGlade,friendSignalContext,friendSignalSelection}):mode==='entry'?renderEncounterPage(w,pageId,{system,base,showPhoto}):renderEncounterNotebook(w,{system,base}))+`<p class="finch-notice" role="status">${escape(notice)}</p><button type="button" class="finch-media-retry" data-media-retry hidden>絵をもう一度読み込む</button>`;
    const sharedGarden=mode==='garden'?w.encounters.garden.id:null;
    if(sharedGarden==='bird-zebra-finch'||sharedGarden==='bird-masked-finch'){
      const tpl=doc.createElement('template');tpl.innerHTML=html;
      const next=tpl.content.querySelector('.finch-garden'),fresh=next?.querySelector(':scope > .finch-garden-stage');
      const old=oldGarden?.querySelector(':scope > .finch-garden-stage');
      const mediaSource=stage=>{
        const img=stage?.querySelector('.finch-garden-background');
        return img&&!img.hasAttribute('data-garden-landscape')?img.getAttribute('src'):null;
      };
      const risky=!!(crowClock.warning||crowScene(w)||w.encounters.raptor?.active||
        doc.querySelector('[data-crow-phase],[data-raptor-phase],.finch-raptor-scale-scene,.finch-crow-scale-scene'));
      // A busy render disables controls across the entire host. Rebuild
      // when entering or leaving it, so retained native buttons cannot latch
      // disabled. Ordinary idle->idle redraws keep the original stage.
      const blocked=busy||root.getAttribute('aria-busy')==='true'||!root.isConnected||doc.hidden||
        doc.body.hasAttribute('data-game-view-blocked')||
        !!root.closest('[inert]')||!!doc.querySelector('dialog:modal,.game-bird-sheet[open]');
      const motion=!w.paused&&w.settings.motion!==false&&!win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      // Only the actual native close handler grants this alternate
      // lifecycle path. No arbitrary refresh or unrelated submenu does.
      const exactCompanionClose=!!closedCompanion&&!closedCompanion.open&&
       closedCompanion.closest('.finch-garden')===oldGarden&&!oldGarden?.querySelector('details[open]');

      const state=(owner,stage)=>({world:owner?.dataset.gardenWorld,garden:stage?.dataset.gardenId,
        source:mediaSource(stage),motion,blocked,risk:risky,proof:owner?.dataset.gardenSharedPlay==='proof',
        masked:owner?.dataset.gardenMaskedPlay==='candidate',
        admitted:owner?.dataset.gardenSharedStatus==='admitted',
        exactCompanionClose,admissionLease:hasSharedStageLease(stage),
        occlusionPending:owner?.dataset.gardenSharedStatus==='retained-invalid',
        ready:stage?.dataset.sceneState==='ready'&&stage?.querySelector('.finch-garden-carousel')?.getAttribute('aria-busy')==='false'});
      const upcoming=fresh?{...state(next,fresh),signature:fresh.outerHTML}:null;
      if(oldGarden?.parentNode===root&&next?.parentNode===tpl.content&&old?.parentNode===oldGarden&&fresh?.parentNode===next&&
         (sharedGarden==='bird-masked-finch'?retainReadyMaskedGardenStage:retainReadyGardenStage)(state(oldGarden,old),upcoming,rawSharedStage)){
        // Keep the actual stage and actors continuously connected. Only the
        // incoming chrome and authoritative revision/labels are replaced.
        const inherited=new Set(['data-garden-shared-status']);
        for(const attr of [...oldGarden.attributes])if(!next.hasAttribute(attr.name)&&!inherited.has(attr.name))oldGarden.removeAttribute(attr.name);
        for(const attr of next.attributes)if(oldGarden.getAttribute(attr.name)!==attr.value)oldGarden.setAttribute(attr.name,attr.value);
        keepDirectChild(oldGarden,next,old,fresh);
        keepDirectChild(root,tpl.content,oldGarden,next);
      }else root.replaceChildren(tpl.content);
      rawSharedStage=upcoming;
    }else{rawSharedStage=null;root.innerHTML=html;}
    root.querySelectorAll('[data-expedition-actor]').forEach((select,i)=>{if([...select.options].some(o=>o.value===expeditionActors[i]))select.value=expeditionActors[i];if(expeditionFocus===select.dataset.expeditionActor)select.focus({preventScroll:true});});
    root.querySelectorAll('[data-showcase-actor],[data-showcase-item]').forEach((select,i)=>{if([...select.options].some(o=>o.value===showcaseSelection[i]))select.value=showcaseSelection[i];if(showcaseFocus===(select.hasAttribute('data-showcase-item')?'item':select.dataset.showcaseActor))select.focus({preventScroll:true});});
    syncStoryFriendPortraits(root);
    const selector=root.querySelector('.finch-garden-selector');
    if(selector){
      const selected=selector.querySelector('[aria-current=page]');
      if(oldScroll!=null)selector.scrollLeft=oldScroll;
      if(selected && (oldScroll==null || selected.dataset.gardenSelect!==oldSelected))revealGardenId=selected.dataset.gardenSelect;
      if(revealGardenId){
        // A newly mounted panel can be detached during render. Wait until layout
        // exists, and carry the intent across any intervening re-render.
        const reveal=()=>{
          if(!alive||!selector.isConnected||root.querySelector('.finch-garden-selector')!==selector)return;
          const target=selector.querySelector('[aria-current=page]');
          if(!target||target.dataset.gardenSelect!==revealGardenId||!selector.clientWidth)return;
          const view=selector.getBoundingClientRect(),item=target.getBoundingClientRect();
          if(item.left<view.left)selector.scrollLeft+=item.left-view.left;
          else if(item.right>view.right)selector.scrollLeft+=item.right-view.right;
          revealGardenId=null;
        };
        if(typeof requestAnimationFrame==='function')requestAnimationFrame(reveal);else reveal();
      }
    }
    // Restore only within the same garden and world; navigation starts fresh.
    const newGarden=root.querySelector('.finch-garden');
    if(oldGarden && newGarden && oldGarden.dataset.gardenWorld===newGarden.dataset.gardenWorld && oldSelected===newGarden.querySelector('[aria-current=page]')?.dataset.gardenSelect){
      const details=[...root.querySelectorAll('details[data-garden-details]')];
      // Open nested memories first so the outer pane has its final height
      // before the browser clamps its restored scroll position.
      for(const detail of details)if(oldDetails.has(detail.dataset.gardenDetails))detail.open=true;
      for(const detail of details)if(oldDetails.has(detail.dataset.gardenDetails))detail.scrollTop=oldDetails.get(detail.dataset.gardenDetails);
    }
    if(savedReading){for(const detail of root.querySelectorAll('details[data-notebook-reading]'))detail.open=savedReading.open.includes(detail.dataset.notebookReading);if(!focus&&savedReading.focused)for(const detail of root.querySelectorAll('details[data-notebook-reading]'))if(detail.dataset.notebookReading===savedReading.focused.section){const remembered=savedReading.focused,links=[...detail.querySelectorAll('a[href]')],target=remembered.summary?detail.querySelector('summary'):links[remembered.index]?.getAttribute('href')===remembered.href?links[remembered.index]:links.find(a=>a.getAttribute('href')===remembered.href);target?.focus({preventScroll:true});}}
    root.scrollTop=savedReading?.scroll??oldEntryScroll;
    const catalog=root.querySelector('.finch-catalog');if(catalog)catalog.scrollTop=oldCatalogScroll||0;
    jog.refresh();
    media.refresh();
    petResponse.prepare();
    scheduleKeepsake();
    root.setAttribute('aria-busy',String(busy));
    if(busy)for(const button of root.querySelectorAll('button'))button.disabled=true;
    doc.dispatchEvent(new win.CustomEvent('buncho-game-encounter-view',{detail:{mode}}));
    if(focus)root.querySelector('h3')?.focus({preventScroll:true});
    else if((guideInterrupted||observationInterrupted)&&guideFocus)root.querySelector('.finch-crow-notice [data-finch-go-home]')?.focus({preventScroll:true});
    else if(guideFocus?.companionKey&&(doc.activeElement===doc.body||doc.activeElement===doc.documentElement)){
      let target=null;
      if(nearby?.key===guideFocus.companionKey){
        if(guideFocus.gladeBird)target=[...root.querySelectorAll('[data-companion-glade-save],[data-companion-glade-diary]')]
          .find(button=>(button.dataset.companionGladeSave||button.dataset.companionGladeDiary)===guideFocus.gladeBird);
        else if(guideFocus.companionBird)target=[...root.querySelectorAll('[data-companion-water-follow]')]
          .find(button=>button.dataset.companionWaterFollow===guideFocus.companionBird);
        else if(guideFocus.soloArrival)target=root.querySelector('[data-solo-garden-arrival]');
        else if(canChooseObservation(nearby,guideFocus.companionChoice))target=root.querySelector(`[data-companion-observe="${guideFocus.companionChoice}"]`);
      }
      (target||root.querySelector('[data-garden-details=observe] > summary'))?.focus({preventScroll:true});
    }
    else if(familyGuide&&guideFocus&&(doc.activeElement===doc.body||doc.activeElement===doc.documentElement)){
      const target=guideFocus.exchangeKey
        ?(guideFocus.exchangeKey===familyGuide.exchange?.key?guideButton(guideFocus)||root.querySelector('[data-family-exchange-key] > summary'):null)
        :guideFocus.key===familyGuide.key&&(!guideFocus.choice||guideFocus.actor===familyGuide.child.id)?guideButton(guideFocus):null;
      (target||root.querySelector('[data-family-guide-key] h4'))?.focus({preventScroll:true});
    }
    else if(jogFocus)root.querySelector('[data-jog-center]')?.focus({preventScroll:true});
    else if(bookletFocus&&mode==='garden'){const d=root.querySelector('[data-garden-details='+bookletFocus+']');d?.querySelector(d.open&&d.matches('[name=garden-story]')?'[data-garden-story-close]':':scope > summary')?.focus({preventScroll:true});}
    else if(companionFocus){const [attribute,value]=companionFocus;const target=[...root.querySelectorAll(`[${attribute}]`)].find(el=>value===null||el.getAttribute(attribute)===value);if(!target?.disabled)target?.focus({preventScroll:true});}
  }
  function refreshBond(){
    if(!alive||!['entry','crows','raptors'].includes(mode))return;
    if(mode==='raptors'){const bond=root.querySelector('[data-raptor-friendship]');if(bond)bond.outerHTML=renderRaptorFriendship(getWorld(),pageId);return;}
    if(mode==='crows'){const bond=root.querySelector('[data-crow-friendship]');if(bond)bond.outerHTML=renderCrowFriendship(getWorld(),pageId);return;}
    const bond=root.querySelector('[data-finch-friendship]');
    if(bond)bond.outerHTML=renderEncounterFriendship(getWorld(),pageId,{system});
    const status=root.querySelector('.finch-notice');if(status)status.textContent=notice;
  }
  async function flushPet(){
    if(petFlight||!rub||!rub.pending||!alive)return;
    const session=rub,amount=Math.min(1,session.pending);session.pending-=amount;petFlight=true;let feedback,before,after;const kind=mode;
    try{await transact(w=>{
      if(!alive||session.generation!==generation||session.worldId!==w.worldId||!['entry','crows','raptors'].includes(mode)||pageId!==session.id)return w;
      before=petPoints(w,kind,session.id);feedback=(mode==='raptors'?petGardenRaptor:mode==='crows'?petGardenCrow:system.pet)(w,session.id,amount,{worldId:w.worldId,revision:w.revision});after=petPoints(w,kind,session.id);return w;
    },{gesture:true});if(alive&&session.generation===generation){notice=feedback?.message||'';refreshBond();}}
    catch{feedback=null;if(alive&&session.generation===generation){notice='記録できなかったよ。もう一度なでてね。';refreshBond();}}
    finally{petFlight=false;if(alive)petClock.settle(session.petKey);if(rub===session){if(session.pending)petTimer=setTimeout(flushPet,100);else if(!session.active){rub=null;render();if(session.keyboard)root.querySelector('[data-encounter-rub]')?.focus({preventScroll:true});}}}
    if(alive&&feedback?.changed&&after>before&&session.generation===generation&&session.worldId===getWorld().worldId&&kind===mode&&pageId===session.id&&petPoints(getWorld(),kind,session.id)===after)petResponse.play(session.id);
  }
  function startRub(event){
    const target=event.target.closest('[data-encounter-rub]');
    if(!target||!root.contains(target)||busy||petFlight||rub||event.isPrimary===false||event.button!==0)return;
    event.preventDefault();petResponse.gesture();const w=getWorld();
    rub={id:target.dataset.encounterRub,worldId:w.worldId,petKey:JSON.stringify([w.worldId,mode,target.dataset.encounterRub]),generation,pointerId:event.pointerId,x:event.clientX,y:event.clientY,distance:0,pending:0,active:true};
  }
  function moveRub(event){
    if(!rub||!rub.active||event.pointerId!==rub.pointerId)return;
    if(!alive||!['entry','crows','raptors'].includes(mode)||pageId!==rub.id||getWorld().worldId!==rub.worldId){rub=null;return;}
    const target=root.querySelector('[data-encounter-rub]'),box=target?.getBoundingClientRect();
    const distance=Math.hypot(event.clientX-rub.x,event.clientY-rub.y);rub.x=event.clientX;rub.y=event.clientY;
    if(!box||event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom){rub.distance=0;return;}
    if(distance<=0)return;
    event.preventDefault();petResponse.gesture();notice='なでなで ♪';const petNotice=root.querySelector('.finch-notice');if(petNotice)petNotice.textContent=notice;
    const key=JSON.stringify([rub.worldId,mode,rub.id]);
    if(petClock.input(key,{pointer:true})&&!petFlight){rub.pending=1;flushPet();}
  }
  function endRub(event){if(!rub||event.pointerId!==rub.pointerId)return;rub.active=false;if(!petFlight&&rub.pending)flushPet();else if(!petFlight){rub=null;/* Bond is already refreshed; release must not cut off committed feedback. */}}
  function keyRub(event){
    if(event.key==='Escape'&&mode==='garden'){const story=event.target.closest('details[name=garden-story][open]');if(story&&root.contains(story)){event.preventDefault();event.stopPropagation();story.open=false;story.querySelector('summary')?.focus({preventScroll:true});return;}}
    const target=event.target.closest('[data-encounter-rub]');
    if(!target||!root.contains(target)||!['Enter',' '].includes(event.key)||event.repeat||busy)return;
    event.preventDefault();petResponse.gesture();const w=getWorld(),key=JSON.stringify([w.worldId,mode,target.dataset.encounterRub]);
    notice='なでなで ♪';const petNotice=root.querySelector('.finch-notice');if(petNotice)petNotice.textContent=notice;
    if(petFlight||rub||!petClock.input(key))return;
    rub={id:target.dataset.encounterRub,worldId:w.worldId,petKey:key,generation,pending:1,active:false,keyboard:true};flushPet();
  }
  async function mutate(operation,token,options){
    busy=true;render();let feedback;
    try{await transact(w=>{if(!alive||token!==generation)return w;feedback=operation(w);return w;},options);if(!alive||token!==generation)return null;return feedback;}
    catch{if(alive&&token===generation)notice='記録できなかったよ。今の保存はそのままです。もう一度試してね。';return null;}
    finally{if(alive&&token===generation){busy=false;render();}}
  }
  async function click(event){
    const summary=event.target.closest('summary');
    if(summary?.parentElement?.matches('.finch-companion-settings')&&busy){event.preventDefault();return;}
    const button=event.target.closest('button');if(!button||!root.contains(button)||busy)return;
    if(button.hasAttribute('data-friend-signal-choice')){
      const w=getWorld(),context=currentFriendSignal(w),choice=button.dataset.friendSignalChoice;
      const signal=button.closest('[data-friend-signal-key]'),card=signal?.closest('[data-friend-card]'),view=card?.closest('.finch-garden');
      const friendId=card?.dataset.friendCard;
      if(!context||!signal||!root.contains(signal)||!card?.closest('details[data-garden-details=friends][open]')||
        signal.dataset.friendSignalKey!==context.key||view?.dataset.gardenWorld!==w.worldId||
        Number(view.dataset.gardenRevision)!==w.revision||!gardenFriendSignalExchange(context,friendId,choice))return;
      friendSignalSelection={key:context.key,friendId,choice};render();
      const fresh=[...root.querySelectorAll('[data-friend-card]')].find(n=>n.dataset.friendCard===friendId);
      fresh?.querySelector('[data-friend-signal-result]')?.focus({preventScroll:true});
      fresh?.querySelector('[data-friend-signal-result]')?.scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    if(button.hasAttribute('data-family-glade-choice')){
      const w=getWorld(),current=currentFamilyGlade(w),choice=button.dataset.familyGladeChoice;
      const card=button.closest('details[data-garden-details=observe][open] [data-family-glade]');
      const view=card?.closest('.finch-garden');
      if(!current||!card||!Object.hasOwn(companionClues,choice)||view?.dataset.gardenWorld!==w.worldId||
        Number(view.dataset.gardenRevision)!==w.revision)return;
      familyGladeTrip.choice=choice;render();focusFamilyGlade();return;
    }
    if(button.matches('[data-parent-water-save],[data-parent-water-diary]')){
      const w=getWorld(),current=currentFamilyWater(w);
      const card=button.closest('details[data-garden-details=observe][open] [data-family-water-garden]');
      const view=card?.closest('.finch-garden');
      if(!current?.answer||current.solo||!card||button.dataset.parentWaterLead!==current.watching||
        button.dataset.parentWaterAnswer!==current.answer||view?.dataset.gardenWorld!==w.worldId||
        Number(view.dataset.gardenRevision)!==w.revision)return;
      if(button.hasAttribute('data-parent-water-diary')){
        if(current.saved)onDiary({companionWaterMemoryId:current.sourceId,parentWaterMemoryId:current.saved.id});
        return;
      }
      if(current.saved)return;
      const expected={worldId:w.worldId,revision:w.revision},trip=familyWaterTrip,token=++generation;
      const entry=await mutate(latest=>gardenWarning(latest)?null:rememberParentWater(latest,current,expected),
        token,{recognizeEndings:false});
      if(!alive||token!==generation||familyWaterTrip!==trip)return;
      if(entry)notice='にっきに のこしたよ。';
      else if(!notice)notice='いまの しぐさは ここで 見ていよう。';
      render();
      (root.querySelector('[data-parent-water-diary]')||root.querySelector('[data-family-water-result]'))?.focus();
      return;
    }
    if(button.matches('[data-family-water-watch],[data-family-water-answer]')){
      const current=currentFamilyWater(getWorld());
      const card=button.closest('details[data-garden-details=observe][open] [data-family-water-garden]');
      if(!current||!card)return;
      if(button.hasAttribute('data-family-water-watch')){
        const role=button.dataset.familyWaterWatch;
        if(!['parent','child'].includes(role)||role===current.watching&&!current.answer)return;
        familyWaterTrip.watching=role;
        familyWaterTrip.answer=null;
      }else{
        const answer=button.dataset.familyWaterAnswer;
        if(!['join','wait'].includes(answer)||button.dataset.familyWaterWatching!==current.watching||
          answer===current.answer)return;
        familyWaterTrip.answer=answer;
      }
      render();focusFamilyWater();return;
    }
    if(button.hasAttribute('data-friend-garden-choice')){
      const current=currentFriendObservation(getWorld()),choice=button.dataset.friendGardenChoice;
      if(!current||!button.closest('details[data-garden-details=observe][open] [data-friend-garden-host]')||
         !Object.hasOwn(friendGardenOptions[current.place].choices,choice))return;
      friendTrip.choice=choice;render();focusFriendObservation();return;
    }
    if(button.matches('[data-friend-water-save],[data-friend-water-diary]')){
      const w=getWorld(),current=currentFriendObservation(w);
      const card=button.closest('details[data-garden-details=observe][open] [data-friend-garden-host]');
      const view=card?.closest('.finch-garden');
      if(current?.place!=='mizukagami'||card?.dataset.friendGardenHost!==current.birds[0].id||
        button.dataset.friendWaterChoice!==current.choice||view?.dataset.gardenWorld!==w.worldId||
        Number(view.dataset.gardenRevision)!==w.revision)return;
      if(button.hasAttribute('data-friend-water-diary')){
        if(current.saved)onDiary({companionWaterMemoryId:current.saved.id});
        return;
      }
      if(current.saved)return;
      const expected={worldId:w.worldId,revision:w.revision},trip=friendTrip,token=++generation;
      const entry=await mutate(latest=>gardenWarning(latest)?null:
        rememberFriendGardenWater(latest,trip,current.choice,expected),token,{recognizeEndings:false});
      if(!alive||token!==generation||friendTrip!==trip)return;
      if(entry)notice='にっきに のこしたよ。';
      const action=root.querySelector('[data-friend-water-save],[data-friend-water-diary]');
      action?.focus({preventScroll:true});action?.scrollIntoView({block:'nearest',behavior:'instant'});
      if(entry)root.querySelector('.finch-notice').textContent=notice;
      return;
    }
    if(button.hasAttribute('data-garden-story-close')){const card=button.closest('details[name=garden-story]');if(card){card.open=false;card.querySelector('summary')?.focus({preventScroll:true});}return;}
    if(button.matches('[data-family-exchange-order],[data-family-exchange-diary]')){
      const card=button.closest('[data-family-exchange-key][open]'),guide=currentFamilyGuide(getWorld());
      const order=button.dataset.familyExchangeOrder;
      if(!card?.closest('details[data-garden-details=expedition][open]')||!guide?.exchange||
        card.dataset.familyExchangeKey!==guide.exchange.key)return;
      if(button.hasAttribute('data-family-exchange-diary')){
        const {sound,sight}=guide.exchange;
        if(guide.exchange.order)onDiary({exchangeKey:[sound.eventId,sound.child.id,sight.eventId,sight.child.id].join('-')});
        return;
      }
      if(!['listen','look'].includes(order))return;
      guideSelection={key:guide.key,memoryKey:guide.memoryKey,childId:guide.child.id,choice:guideSelection?.choice,
        exchange:{key:guide.exchange.key,order}};
      render();
      guideButton({exchangeOrder:order})?.focus({preventScroll:true});
      root.querySelector('[data-family-exchange-result]')?.scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    if(button.matches('[data-family-guide-choice],[data-family-guide-memory],[data-family-guide-child]')){
      const card=button.closest('[data-family-guide-key]'),guide=currentFamilyGuide(getWorld());
      const {familyGuideChoice:choice,familyGuideMemory:memory,familyGuideChild:child}=button.dataset;
      if(!card?.closest('details[data-garden-details=expedition][open]')||!guide||
        card.dataset.familyGuideKey!==guide.key||card.dataset.familyGuideSelected!==guide.memoryKey||card.dataset.familyGuideSelectedChild!==guide.child.id)return;
      if(memory){
        if(memory===guide.memoryKey||!guide.memories.some(item=>item.memoryKey===memory))return;
        guideSelection={key:guide.key,memoryKey:memory,childId:guide.child.id,choice:null};
      }else if(child){
        if(child===guide.child.id||!guide.candidates.some(candidate=>candidate.child.id===child))return;
        guideSelection={key:guide.key,memoryKey:guide.memoryKey,childId:child,choice:null};
      }else{
        if(!['follow','stay'].includes(choice))return;
        guideSelection={key:guide.key,memoryKey:guide.memoryKey,childId:guide.child.id,choice};
      }
      render();
      guideButton({memory,child,choice})?.focus({preventScroll:true});
      return;
    }
    if(rub){rub=null;clearTimeout(petTimer);generation++;}
    if(button.matches('[data-showcase-start],[data-showcase-complete],[data-showcase-buy],[data-showcase-diary],[data-showcase-next],[data-showcase-go-garden]')){
      const card=button.closest('[data-showcase-world]');if(!card||mode!=='garden')return;
      if(button.hasAttribute('data-showcase-diary')){onDiary();return;}
      if(button.hasAttribute('data-showcase-next')){showcaseCelebration=null;render();const d=root.querySelector('[data-garden-details=showcase]');if(d)d.open=true;return;}
      if(button.hasAttribute('data-showcase-go-garden')){await garden(button.dataset.showcaseGoGarden);return;}
      const expected={worldId:card.dataset.showcaseWorld,revision:Number(card.dataset.showcaseRevision)},actors=[...card.querySelectorAll('[data-showcase-actor]')].map(n=>n.value),item=card.querySelector('[data-showcase-item]')?.value||null,token=++generation;
      const result=await mutate(w=>button.hasAttribute('data-showcase-start')?startShowcase(w,button.dataset.showcaseStart,actors,item,expected):button.hasAttribute('data-showcase-buy')?buyShowcaseItem(w,button.dataset.showcaseBuy,button.dataset.showcasePayment,expected):completeShowcase(w,expected),token);
      if(!alive||token!==generation)return;
      if(result?.changed&&button.hasAttribute('data-showcase-complete'))showcaseCelebration=result.entry;
      if(result?.changed&&button.hasAttribute('data-showcase-start'))showcaseCelebration=null;
      if(result)notice=result.changed?'':result.reason==='stale'?'べつの がめんで ようすが かわったよ。もういちど みてみよう。':'いまの もちものと ともだちを かくにんしてね。';
      render();const d=root.querySelector('[data-garden-details=showcase]');if(d){d.open=true;if(result?.changed&&(button.hasAttribute('data-showcase-start')||button.hasAttribute('data-showcase-complete')))d.scrollTop=0;d.querySelector('[data-garden-story-close]')?.focus({preventScroll:true});}return;
    }
    if(button.matches('[data-expedition-start],[data-expedition-choice],[data-expedition-complete],[data-expedition-revisit],[data-expedition-later],[data-expedition-go-garden],[data-expedition-diary],[data-expedition-next]')){
      const card=button.closest('[data-expedition-world]');if(!card||mode!=='garden')return;
      if(button.hasAttribute('data-expedition-diary')){onDiary();return;}
      if(button.hasAttribute('data-expedition-next')){expeditionCelebration=null;render();const d=root.querySelector('[data-garden-details=expedition]');if(d){d.open=getWorld().expedition.entries.length<3;d.querySelector(d.open?'[data-garden-story-close]':'summary')?.focus({preventScroll:true});}return;}
      if(button.hasAttribute('data-expedition-go-garden')){await garden(button.dataset.expeditionGoGarden);return;}
      if(button.hasAttribute('data-expedition-later')){card.open=false;card.querySelector('summary')?.focus({preventScroll:true});return;}
      const expected={worldId:card.dataset.expeditionWorld,revision:Number(card.dataset.expeditionRevision)},actors=[...card.querySelectorAll('[data-expedition-actor]')].map(n=>n.value),path=button.dataset.expeditionStart,token=++generation;
      const entryId=getWorld().expedition.entries.find(e=>e.completedTick===null)?.id;
      const result=await mutate(w=>path?startExpedition(w,path,actors,expected):button.dataset.expeditionChoice?chooseExpedition(w,button.dataset.expeditionChoice,expected):button.dataset.expeditionRevisit?revisitExpedition(w,button.dataset.expeditionRevisit,expected):completeExpedition(w,expected),token);
      if(!alive||token!==generation)return;
      if(result?.changed&&button.hasAttribute('data-expedition-complete'))expeditionCelebration=entryId;
      if(result?.changed&&button.dataset.expeditionRevisit)expeditionCelebration=`${button.dataset.expeditionRevisit}:revisit`;
      if(result)notice=result.changed?'':result.reason==='stale'?'べつの がめんで ようすが かわったよ。もういちど みてみよう。':'ちがう ともだちを ふたり えらんでね。いまは ほかの おはなしの とちゅうかもしれないよ。';
      render();
      const details=root.querySelector('[data-garden-details="expedition"]');
      if(details){
        details.open=true;
        const discovery=details.querySelector('[data-expedition-revisit-result] h4');
        if(discovery)discovery.focus();
        else details.querySelector('[data-garden-story-close]')?.focus({preventScroll:true});
      }
      return;
    }
    if(button.matches('[data-leaf-start],[data-leaf-choice],[data-leaf-complete],[data-leaf-display]')){
      const card=button.closest('[data-leaf-world]');if(!card||mode!=='garden')return;
      const expected={worldId:card.dataset.leafWorld,revision:Number(card.dataset.leafRevision)},token=++generation;
      const result=await mutate(w=>button.hasAttribute('data-leaf-start')?startLeafEvent(w,expected):button.hasAttribute('data-leaf-choice')?chooseLeafEvent(w,button.dataset.leafChoice,expected):button.hasAttribute('data-leaf-complete')?completeLeafEvent(w,expected):setLeafKeepsakeDisplay(w,button.dataset.leafDisplay==='true',expected),token);
      if(!alive||token!==generation)return;
      if(result)notice=result.changed?'':result.reason==='stale'?'べつの がめんで ようすが かわったよ。もういちど みてみよう。':'';
      render();const details=root.querySelector('[data-garden-details="leaf-gift"]');if(details){details.open=button.dataset.leafChoice!=='later';details.querySelector(details.open?'[data-garden-story-close]':'summary')?.focus({preventScroll:true});}return;
    }
    if(button.hasAttribute('data-finch-go-home')){const token=++generation,originalWorld=getWorld().worldId,isCurrent=()=>alive&&token===generation&&getWorld().worldId===originalWorld;busy=true;render();try{await onHome(isCurrent);}catch{if(isCurrent())notice='おうちをひらけなかったよ。もう一度試してね。';}finally{if(isCurrent()){busy=false;render();}}return;}
    if(button.hasAttribute('data-encounter-invite-garden')||button.hasAttribute('data-encounter-invite-cage')||button.hasAttribute('data-encounter-dismiss-cage')){
      const token=++generation,w=getWorld(),expected=button.hasAttribute('data-encounter-dismiss-cage')?{worldId:button.dataset.goodbyeWorld,revision:Number(button.dataset.goodbyeRevision)}:{worldId:w.worldId,revision:w.revision};
      const gardenInvite=button.hasAttribute('data-encounter-invite-garden'),cageInvite=button.hasAttribute('data-encounter-invite-cage');
      const id=gardenInvite?button.dataset.encounterInviteGarden:cageInvite?button.dataset.encounterInviteCage:button.dataset.encounterDismissCage;
      const result=await mutate(current=>(gardenInvite?system.inviteGarden:cageInvite?system.inviteCage:system.dismissCage)(current,id,expected),token);
      if(!alive||token!==generation)return;notice=result?.message||'';
      if(gardenInvite&&(result?.changed||result?.resumed)){mode='garden';try{onGardenChanged({gardenId:getWorld().encounters.garden.id,worldId:getWorld().worldId,generation:token});}catch{}}
      render({focus:true});return;
    }
    if(button.hasAttribute('data-garden-scroll')){const selector=root.querySelector('.finch-garden-selector');if(selector)selector.scrollLeft=gardenSelectorOffset(selector.scrollLeft,selector.clientWidth,selector.scrollWidth,button.dataset.gardenScroll);return;}
    if(button.hasAttribute('data-garden-household')){stopCrow();const id=button.dataset.gardenHousehold,w=getWorld();if(w.birds.some(b=>b.id===id&&b.home==='resident'&&['juvenile','adult'].includes(b.stage)))onHouseholdBird(id);return;}
    if(button.hasAttribute('data-raptor-entry')){generation++;stopCrow();mode='raptors';pageId=button.dataset.raptorEntry;notice='';render({focus:true});return;}
    if(button.hasAttribute('data-crow-notebook')||button.hasAttribute('data-crow-entry')){generation++;stopCrow();mode='crows';pageId=button.dataset.crowEntry||null;notice='';render({focus:true});return;}
    if(button.hasAttribute('data-encounter-page')){pageId=button.dataset.encounterPage;mode='entry';showPhoto=false;notice='';render({focus:true});return;}
    // Reading the notebook is still the same visit. The host closes the session on actual home/overlay exits.
    if(button.hasAttribute('data-encounter-back')||button.hasAttribute('data-encounter-close')){generation++;stopCrow();mode='notebook';pageId=null;showPhoto=false;notice='';render({focus:true});return;}
    if(button.hasAttribute('data-encounter-view')){showPhoto=button.dataset.encounterView==='photo';render();root.querySelector(`[data-encounter-view="${showPhoto?'photo':'art'}"]`)?.focus({preventScroll:true});return;}
    if(button.hasAttribute('data-finch-go-garden')){await garden(button.dataset.finchGoGarden||undefined);return;}
    if(button.hasAttribute('data-garden-select')){await garden(button.dataset.gardenSelect);return;}
    if(button.hasAttribute('data-garden-accompany')||button.hasAttribute('data-garden-companion')){
      companionDraft ||= createCompanionDraft(getWorld());
      if(button.hasAttribute('data-garden-accompany')){companionDraft.accompany=button.dataset.gardenAccompany==='true';companionMessage='まだ覚えていないよ。「覚えておく」で決めよう。';}
      else if(companionDraft.accompany){
        const id=button.dataset.gardenCompanion;
        if(!eligibleCompanions(getWorld()).some(b=>b.id===id))return;
        if(companionDraft.companions.includes(id))companionDraft.companions=companionDraft.companions.filter(x=>x!==id);
        else if(companionDraft.companions.length<4)companionDraft.companions.push(id);
        else{companionMessage='おでかけは4羽まで。だれかと交代してね。';render();return;}
        companionMessage='まだ覚えていないよ。「覚えておく」で決めよう。';
      }
      render();return;
    }
    if(button.hasAttribute('data-garden-companions-save')){
      const draft=companionDraft||createCompanionDraft(getWorld()),token=++generation;
      const result=await mutate(w=>{
        if(w.worldId!==draft.worldId||mode!=='garden'||w.encounters.garden.id!==draft.gardenId)return {changed:false,reason:'stale'};
        return system.chooseOutingPreferences(w,{accompany:draft.accompany,companions:[...draft.companions]},{worldId:w.worldId,revision:w.revision},draft.saved);
      },token);
      if(!alive||token!==generation)return;
      if(result?.changed||result?.resumed){companionDraft=createCompanionDraft(getWorld());companionMessage='覚えたよ。次のおでかけを楽しみにしていてね。';}
      else if(result?.reason==='preferences-changed'){companionDraft=createCompanionDraft(getWorld());companionMessage='別の画面で選び方が変わったよ。新しい設定を確かめてね。';}
      else if(result?.reason==='companion'){companionDraft=createCompanionDraft(getWorld());companionMessage='家族の様子が変わったよ。いっしょに行く子を選び直してね。';}
      else companionMessage='覚えられなかったよ。今の設定はそのままです。もう一度試してね。';
      render();root.querySelector('[data-garden-companions-save]')?.focus({preventScroll:true});return;
    }
    if(button.hasAttribute('data-garden-friend')){
      const scene=button.closest('[data-garden-world]'),token=++generation,expected={worldId:scene.dataset.gardenWorld,revision:Number(scene.dataset.gardenRevision)};
      const result=await mutate(w=>(meetFriend||system.meetGardenFriend)(w,button.dataset.gardenFriend,button.dataset.gardenFriendAction,expected),token);
      if(alive&&token===generation){notice=result?.message||'またゆっくり遊ぼう。';render();if(result?.gemAward)onReward(result.gemAward);}return;
    }
    if(button.hasAttribute('data-garden-observe')){
      const scene=button.closest('[data-garden-world]'),token=++generation;
      const expected={worldId:scene.dataset.gardenWorld,revision:Number(scene.dataset.gardenRevision)};
      const result=await mutate(w=>system.observeGarden(w,button.dataset.gardenObserve,expected),token);
      if(alive&&token===generation){
        notice=result?.arrived?'小さなお客さまが来たよ。':'';
        render();
        if(result?.arrived&&mode==='garden'){
          const menu=root.querySelector('details[data-garden-details="observe"]');
          if(menu)menu.open=false;
          root.querySelector('.finch-garden-visitor[data-encounter-open]')?.focus({preventScroll:true});
        }
      }return;
    }
    if(button.matches('[data-companion-glade-save],[data-companion-glade-diary]')){
      const w=getWorld(),observation=currentCompanionObservation(w),pair=currentPairGuide(w),state=companionObservation,trip=pairGuideTrip;
      const card=button.closest('[data-companion-observation-key]'),view=card?.closest('.finch-garden');
      const id=button.dataset.companionGladeSave||button.dataset.companionGladeDiary;
      const choice=button.dataset.companionGladeChoice,key=button.dataset.companionGladeKey;
      const actor=pair?.find(bird=>bird.id===id);
      if(!actor||!companionGladeCanObserve(actor)||!observation||observation.surface==='water'||!state||
        !card?.closest('details[data-garden-details=observe][open]')||card.dataset.companionObservationKey!==observation.key||
        view?.dataset.gardenWorld!==w.worldId||Number(view.dataset.gardenRevision)!==w.revision||
        button.closest('[data-companion-glade-bird]')?.dataset.companionGladeBird!==id||
        state.key!==observation.key||state.choice!==choice||!canChooseObservation(observation,choice))return;
      const individual=companionGardenObservation(w,{selectedBirdId:id});
      if(individual?.bird.id!==id||individual.key!==key)return;
      const saved=storedCompanionMemory(w,id,choice);
      if(button.hasAttribute('data-companion-glade-diary')){
        if(saved)onDiary({companionMemoryId:saved.id});
        return;
      }
      if(saved)return;
      const expected={worldId:w.worldId,revision:w.revision},token=++generation;
      const entry=await mutate(latest=>{
        if(pairGuideTrip!==trip||latest.worldId!==expected.worldId||latest.revision!==expected.revision||
          doc.hidden||doc.body.hasAttribute('data-game-view-blocked')||root.closest?.('[inert]')||
          doc.querySelector('dialog:modal,.game-bird-sheet[open]')||gardenWarning(latest))return null;
        const current=currentPairGuide(latest),bird=current?.find(member=>member.id===id);
        const lead=companionGardenObservation(latest,{selectedBirdId:trip.leadId});
        const target=companionGardenObservation(latest,{selectedBirdId:id});
        if(!companionGladeCanObserve(bird)||lead?.key!==state.key||target?.bird.id!==id||target.key!==key||
          storedCompanionMemory(latest,id,choice))return null;
        return rememberCompanionGarden(latest,id,choice,key,expected);
      },token,{recognizeEndings:false,advanceCurrent:false});
      if(!alive||token!==generation||pairGuideTrip!==trip||currentCompanionObservation(getWorld())?.key!==state.key||
        !currentPairGuide(getWorld()))return;
      companionObservation=state;
      if(entry)notice='にっきに のこしたよ。';
      render();
      const action=[...root.querySelectorAll('[data-companion-glade-save],[data-companion-glade-diary]')]
        .find(item=>(item.dataset.companionGladeSave||item.dataset.companionGladeDiary)===id);
      action?.focus({preventScroll:true});
      action?.scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    if(button.matches('[data-companion-memory-save],[data-companion-memory-diary]')){
      const w=getWorld(),observation=currentCompanionObservation(w),state=companionObservation;
      const card=button.closest('[data-companion-observation-key]');
      if(currentPairGuide(w)||!observation||observation.surface==='water'||!state||!card?.closest('details[data-garden-details=observe][open]')||
        card.dataset.companionObservationKey!==observation.key||state.key!==observation.key)return;
      const id=observation.bird.id,existing=storedCompanionMemory(w,id,state.choice);
      if(button.hasAttribute('data-companion-memory-diary')){
        if(existing)onDiary({companionMemoryId:existing.id});
        return;
      }
      const expected={worldId:w.worldId,revision:w.revision},token=++generation;
      const entry=await mutate(latest=>rememberCompanionGarden(latest,id,state.choice,state.key,expected),token,{recognizeEndings:false});
      if(!alive||token!==generation||currentCompanionObservation(getWorld())?.key!==state.key)return;
      companionObservation=state;
      if(entry)notice='にっきに のこしたよ。';
      render();
      const action=root.querySelector('[data-companion-observation-memory] button');
      action?.focus({preventScroll:true});
      root.querySelector('[data-companion-observation-memory]')?.scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    if(button.matches('[data-companion-water-save],[data-companion-water-diary]')){
      const w=getWorld(),observation=currentCompanionObservation(w),state=companionObservation;
      const card=button.closest('[data-companion-observation-key]');
      if(observation?.surface!=='water'||!state||
        !card?.closest('details[data-garden-details=observe][open]')||card.dataset.companionObservationKey!==observation.key||
        state.key!==observation.key||state.pairKey!==observation.pairKey||!canChooseObservation(observation,state.choice))return;
      const ids=observation.birds.map(bird=>bird.id),saved=storedCompanionWaterMemory(w,ids,state.choice);
      if(button.hasAttribute('data-companion-water-diary')){
        if(saved)onDiary({companionWaterMemoryId:saved.id});
        return;
      }
      if(saved)return;
      const expected={worldId:w.worldId,revision:w.revision},token=++generation;
      const entry=await mutate(latest=>rememberCompanionWater(latest,ids,state.choice,state.key,expected),token,{recognizeEndings:false,advanceCurrent:false});
      if(!alive||token!==generation)return;
      const current=currentCompanionObservation(getWorld());
      if(current?.key!==state.key||current.pairKey!==state.pairKey)return;
      companionObservation=state;
      if(entry)notice='にっきに のこしたよ。';
      render();
      const action=root.querySelector('[data-companion-water-record] button');
      action?.focus({preventScroll:true});
      action?.scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    if(button.hasAttribute('data-companion-water-follow')){
      const observation=currentCompanionObservation(getWorld()),state=companionObservation;
      const card=button.closest('[data-companion-observation-key]'),birdId=button.dataset.companionWaterFollow;
      if(observation?.surface!=='water'||observation.birds.length!==2||!state||
        !card?.closest('details[data-garden-details=observe][open]')||card.dataset.companionObservationKey!==observation.key||
        state.key!==observation.key||state.pairKey!==observation.pairKey||!canChooseObservation(observation,state.choice)||
        !observation.birds.some(bird=>bird.id===birdId))return;
      companionObservation={...state,birdId:state.birdId===birdId?null:birdId};
      render();
      return;
    }
    if(button.hasAttribute('data-companion-observe')){
      const observation=currentCompanionObservation(getWorld()),choice=button.dataset.companionObserve;
      const card=button.closest('[data-companion-observation-key]');
      if(!canChooseObservation(observation,choice)||!card?.closest('details[data-garden-details=observe][open]')||
        card.dataset.companionObservationKey!==observation.key)return;
      companionObservation={key:observation.key,pairKey:observation.pairKey,choice};render();
      root.querySelector(`[data-companion-observe="${choice}"]`)?.focus({preventScroll:true});
      root.querySelector('[data-companion-observation-memory],[data-companion-water-art]')?.scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    if(button.hasAttribute('data-encounter-open')){await open(button.dataset.encounterOpen);return;}
    if(button.hasAttribute('data-encounter-act')){
      const scene=button.closest('[data-encounter-instance]');if(!scene)return;
      const expected={worldId:scene.dataset.encounterWorld,revision:Number(scene.dataset.encounterRevision)},instance=Number(scene.dataset.encounterInstance),action=button.dataset.encounterAct,token=++generation;
      const feedback=await mutate(w=>(completeEncounter||system.act)(w,instance,action,expected),token);if(!alive||token!==generation)return;
      if(feedback?.revealed){pageId=feedback.id;mode='entry';showPhoto=false;notice=feedback.message;}
      else if(feedback&&!feedback.changed)notice=feedback.message||'もう一度ひらいてみよう。';
      render({focus:true});if(feedback?.gemAward)onReward(feedback.gemAward);
    }
  }
  async function garden(gardenId=getWorld().encounters.garden.id,friend=null){
    guideSelection=null;friendSignalSelection=null;
    if(!alive||busy)return false;
    friendTrip=null;familyWaterTrip=null;familyGladeTrip=null;pairGuideTrip=null;discardCompanions();const token=++generation,originalWorld=getWorld().worldId;notice='';
    if(gardenId!==getWorld().encounters.garden.id)companionObservation=null;
    try{await onGarden(gardenId);}catch{if(alive&&token===generation){notice='庭をひらけなかったよ。もう一度試してね。';render();}return false;}
    if(!alive||token!==generation||getWorld().worldId!==originalWorld)return false;
    const w=getWorld(),expected={worldId:w.worldId,revision:w.revision},startingGarden=w.encounters.garden.id;
    // A clock tick may advance the revision while this transaction waits. A
    // newer selection in another tab must still win, but unrelated updates do
    // not invalidate this garden choice.
    const result=await mutate(current=>{
      if(friend&&(!Object.hasOwn(friendGardenOptions,gardenId)||!isFriendTripSource(current,friend)||
         current.revision!==friend.revision||!friendVisitBirds(current,friend.hostId,friend.guestId)))return {changed:false,reason:'stale'};
      const sameChoiceContext=current.worldId===expected.worldId&&current.encounters.garden.id===startingGarden;
      return system.selectGarden(current,gardenId,sameChoiceContext?{worldId:current.worldId,revision:current.revision}:expected);
    },token);
    if(!alive||token!==generation)return false;
    if(!(result?.changed||result?.resumed)){notice=result?.message||'庭をひらけなかったよ。もう一度試してね。';render();return false;}
    if(friend&&result.changed){
      const garden=getWorld().encounters.garden;
      return showFriendGarden({...friend,place:gardenId,visits:garden.visits[gardenId]});
    }
    showGarden(gardenId,token);return true;
  }
  function showGarden(gardenId,token){
    mode='garden';render({focus:true});
    if(friendTrip)focusFriendObservation(true);
    try{Promise.resolve(onGardenChanged({gardenId,worldId:getWorld().worldId,generation:token})).catch(()=>{});}catch{}
  }
  function showFriendGarden(trip){
    if(!alive||busy||!Object.hasOwn(friendGardenOptions,trip.place)||!friendGardenVisitCurrent(getWorld(),trip))return false;
    const choices=friendGardenOptions[trip.place].choices;
    friendTrip={...trip,choice:Object.hasOwn(choices,trip.choice)?trip.choice:Object.keys(choices)[0]};
    showGarden(trip.place,generation);
    return true;
  }
  function showPairGuide(trip){
    if(!alive||busy)return false;
    pairGuideTrip=trip;
    const world=getWorld(),pair=currentPairGuide(world),observation=currentCompanionObservation(world);
    if(!pair||!canChooseObservation(observation,trip.choice)||observation.bird.id!==trip.leadId){
      pairGuideTrip=null;return false;
    }
    companionObservation={key:observation.key,pairKey:observation.pairKey,choice:trip.choice};
    showGarden(trip.place,generation);
    const card=root.querySelector('[data-companion-observation-key]');
    const detail=card?.closest('details[data-garden-details=observe]');
    if(!detail)return false;
    detail.open=true;
    const guide=card.querySelector('[data-pair-guide]');
    guide?.focus({preventScroll:true});
    guide?.scrollIntoView({block:'nearest',behavior:'instant'});
    return true;
  }
  function showSoloArrival(birdId){
    if(!alive||busy||mode!=='garden'||friendTrip||pairGuideTrip)return false;
    const world=getWorld(),{attendees}=world.encounters.gardenFriends;
    const observation=currentCompanionObservation(world);
    if(!observation||attendees.length!==1||attendees[0]!==birdId||observation.bird.id!==birdId)return false;
    const {bird,key,pairKey,surface}=observation;
    const arrival=surface==='water'?'ripple':bird.preference==='探検'?'look':'listen';
    companionObservation={key,pairKey,arrival};
    showGarden(world.encounters.garden.id,generation);
    const cue=root.querySelector('[data-solo-garden-arrival]');
    if(cue){
      cue.closest('details[data-garden-details=observe]').open=true;
      cue.focus({preventScroll:true});
      cue.scrollIntoView({block:'nearest',behavior:'instant'});
    }
    return true;
  }
  function showFamilyGlade(trip){
    familyGladeTrip={...trip,choice:null};
    if(!currentFamilyGlade(getWorld())){familyGladeTrip=null;return false;}
    showGarden('komorebi',generation);
    focusFamilyGlade(true);
    return true;
  }
  function showFamilyWater(trip){
    familyWaterTrip={...trip,watching:trip.first};
    if(!currentFamilyWater(getWorld())){familyWaterTrip=null;return false;}
    showGarden('mizukagami',generation);
    focusFamilyWater({open:true});
    return true;
  }
  async function open(id){
    const destination=system.status(getWorld(),id).gardenId||getWorld().encounters.garden.id;
    if(!await garden(destination))return;const token=++generation;
    const w=getWorld(),expected={worldId:w.worldId,revision:w.revision};
    const feedback=await mutate(current=>system.open(current,id,expected),token);if(!alive||token!==generation)return;
    if(feedback?.changed||feedback?.resumed)mode='event';else notice=feedback?.message||'今は会えないみたい。また庭で探してみよう。';render({focus:true});
  }
  function crowEligible(requireReady=true){
    const w=getWorld();
    return !w.encounters.raptor?.active&&alive&&mode==='garden'&&root.isConnected&&doc.visibilityState!=='hidden'&&!doc.body.hasAttribute('data-game-view-blocked')&&win?.navigator?.onLine!==false&&!w.paused&&w.encounters.garden.open&&!doc.querySelector('.game-bird-sheet[open]')&&!!root.querySelector('.finch-garden-stage')&&(!requireReady||root.querySelector('.finch-garden-stage').dataset.sceneState==='ready');
  }
  function canStartCrowWarning(){
    return crowEligible()&&!busy&&!crowFlight&&!crowClock.warning&&!crowCoolingDown(getWorld());
  }
  function startCrowWarning(id){
    if(!canStartCrowWarning())return false;
    const w=getWorld(),now=win.performance.now();
    crowClock.sample({key:syncCrowContext(w),now,eligible:true,available:false});
    if(!crowClock.startWarning(id,now,{repeat:sharedPredatorClock}))return false;
    render();return true;
  }
  async function pollCrow(){
    if(!alive)return;
    const w=getWorld(),now=Date.now(),phase=crowScene(w,now)?.phase||null,priorWarning=crowClock.warning;
    if(doc.body.hasAttribute('data-game-view-blocked')){crowClock.holdWarning(win.performance.now());if(alive)crowTimer=win.setTimeout(pollCrow,1000);return;}
    // Rendering the shared warning can briefly reload its stage before the
    // crow timer runs in the same turn. Keep the warning, but spend no warning
    // time until the scene is ready and an in-flight save has settled. A slow
    // settings save must not turn available=false into cancellation of a warning.
    // Real navigation still resets it.
    syncCrowContext(w);
    if(crowClock.warning&&crowEligible(false)&&(!crowEligible()||busy)){
      crowClock.holdWarning(win.performance.now());
      if(alive)crowTimer=win.setTimeout(pollCrow,1000);return;
    }
    const event=crowClock.sample({key:syncCrowContext(w),now:win.performance.now(),eligible:crowEligible(),available:!busy&&!crowFlight&&!crowCoolingDown(w,now),allowLottery:!sharedPredatorClock});
    if(event?.kind!=='arrive'&&(phase!==crowPhase||event?.kind==='warning'||priorWarning!==crowClock.warning)){crowPhase=phase;render();}
    if(event?.kind==='arrive'){
      const originalWorld=w.worldId,originalBird=crowTarget(w)?.id,gardenId=w.encounters.garden.id,token=generation,session=crowEpoch;
      crowFlight=true;let feedback,committed=false;
      try{await transact(current=>{
        if(!alive||token!==generation||session!==crowEpoch||!crowEligible()||current.worldId!==originalWorld||crowTarget(current)?.id!==originalBird||current.encounters.garden.id!==gardenId)return current;
        feedback=arriveGardenCrow(current,event.id,Date.now(),{worldId:current.worldId,revision:current.revision,gardenId});return current;
      });committed=!!feedback?.changed;if(alive&&token===generation&&feedback?.changed){notice='';crowPhase=crowScene(getWorld())?.phase||null;render();}}
      catch{if(alive&&token===generation){notice='カラスの記録を保存できなかったよ。元気と保存はそのままです。';render();}}
      finally{crowFlight=false;if(!committed)stopCrow();}
    }
    if(alive)crowTimer=win.setTimeout(pollCrow,1000);
  }
  const companionToggle=event=>{
    const detail=event.target;
    if(!detail.matches?.('.finch-companion-settings')||!root.contains(detail)||!alive)return;
    if(!detail.open){const restoreFocus=detail.contains(doc.activeElement);discardCompanions();render({closedCompanion:detail});if(restoreFocus)root.querySelector('[data-companion-summary]')?.focus({preventScroll:true});return;}
    if(!companionDraft){companionDraft=createCompanionDraft(getWorld());companionMessage='';}
  };
  const storyToggle=event=>{
    const d=event.target;
    if(!d.matches?.('details[name=garden-story]')||!root.contains(d))return;
    if(!d.open){
      const exchange=d.querySelector('[data-family-exchange-key][open]');
      if(exchange)exchange.open=false;
      return;
    }
    if(d.querySelector('summary')===doc.activeElement)d.querySelector('[data-garden-story-close]')?.focus({preventScroll:true});
  };
  root.addEventListener('toggle',storyToggle,true);
  root.addEventListener('toggle',companionToggle,true);
  const crowInterrupted=()=>{stopCrow();if(alive&&mode==='garden')render();};
  const crowModalObserver=win.MutationObserver?new win.MutationObserver(records=>{if(records.some(r=>r.target.matches?.('.game-bird-sheet')))stopCrow();}):null;
  if(doc.documentElement)crowModalObserver?.observe(doc.documentElement,{subtree:true,attributes:true,attributeFilter:['open']});
  const viewVisibility=()=>crowClock.holdWarning(win.performance.now());
  doc.addEventListener('buncho-game-view-visibility',viewVisibility);
  doc.addEventListener('visibilitychange',crowInterrupted);
  win.addEventListener('offline',crowInterrupted);
  win.addEventListener('pagehide',crowInterrupted);
  crowTimer=win.setTimeout(pollCrow,1000);
  const storyFriendChange=event=>{if(event.target.matches('.story-friend-picker select'))syncStoryFriendPortraits(root);};
  root.classList.add('finch-overlay-content');root.addEventListener('change',storyFriendChange);root.addEventListener('click',click);root.addEventListener('pointerdown',startRub);root.addEventListener('keydown',keyRub);doc.addEventListener('pointermove',moveRub,{passive:false});doc.addEventListener('pointerup',endRub);doc.addEventListener('pointercancel',endRub);render();
  const motion=mountGardenBirdMotion(root,{enabled:()=>alive&&!getWorld().paused&&getWorld().settings.motion});
  return {waterDeparture,gladeDeparture,pairGuideDeparture,canStartCrowWarning,startCrowWarning,hasCrowPending:()=>alive&&(!!crowClock.warning||crowFlight),open,garden,showFriendGarden,showFamilyWater,showFamilyGlade,showPairGuide,showSoloArrival,entry(id){generation++;rub=null;busy=false;mode='entry';pageId=id;showPhoto=false;notice='';render({focus:true});},notebook(){rub=null;generation++;busy=false;mode='notebook';pageId=null;notice='';render({focus:true});},refresh(){render();},destroy(){petResponse.destroy();keepsakeObserver?.disconnect();win.removeEventListener('resize',scheduleKeepsake);root.removeEventListener('load',scheduleKeepsake,true);if(keepsakeFrame!==null)win.cancelAnimationFrame?.(keepsakeFrame);jog.destroy();jogFeedback.close();stopCrow();crowModalObserver?.disconnect();win.clearTimeout(crowTimer);doc.removeEventListener('visibilitychange',crowInterrupted);doc.removeEventListener('buncho-game-view-visibility',viewVisibility);win.removeEventListener('offline',crowInterrupted);win.removeEventListener('pagehide',crowInterrupted);doc.removeEventListener('buncho-game-will-render',rememberCatalog);media.destroy();motion();petClock.reset();alive=false;generation++;rub=null;clearTimeout(petTimer);root.removeEventListener('pointerdown',startRub);root.removeEventListener('keydown',keyRub);doc.removeEventListener('pointermove',moveRub);doc.removeEventListener('pointerup',endRub);doc.removeEventListener('pointercancel',endRub);root.removeEventListener('change',storyFriendChange);root.removeEventListener('click',click);root.removeEventListener('toggle',storyToggle,true);root.removeEventListener('toggle',companionToggle,true);discardCompanions();root.removeAttribute('aria-busy');root.classList.remove('finch-overlay-content');}};
}
