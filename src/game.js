import {captionClearance} from './caption-clearance.js';
import {openHomeEncore,currentHomeEncore,answerHomeEncore,refreshOwnHomeEncorePoll,ENCORE_PORTRAIT} from './home-signal-encore.js';
import {openBoatChoice,currentBoatChoice,advanceBoatChoice,refreshOwnBoatPoll} from './home-boat-choice.js';
import {openWindowChoice,currentWindowChoice,advanceWindowChoice,refreshOwnWindowPoll} from './home-window-choice.js';
import {openLadderChoice,currentLadderChoice,advanceLadderChoice,refreshOwnLadderPoll} from './home-ladder-choice.js';
import {TOY_DISCOVERY_IDS,openToyDiscovery,currentToyDiscovery,advanceToyDiscovery,presentToyDiscovery,fitToyDiscoveryFrame} from './home-toy-discovery.js';
import {SWING_INVITATION_IDS,startSwingInvitation,openSwingTurn,currentSwingTurn,advanceSwingTurn} from './home-swing-invitation.js';
import {renderSwingTurnPanel} from './home-swing-invitation-ui.js';
import {startPerchDiscovery,answerPerchDiscovery} from './home-perch-discovery.js';
import {renderPerchDiscoveryOffer,renderPerchDiscoveryPanel,bindPerchDiscoveryPhoto} from './home-perch-discovery-ui.js';
import {capturePerchRestNotice,bindPerchRestNoticeToSheet,perchRestSheetOffer} from './home-perch-rest-entry.js';
import {paintLovely,photoVersion} from './lovely.js';
import {drinkAnchor} from './drink-anchor.js';
import {FRIEND_VISIT_MEMORY,friendGardenBirds,friendWaterReunion,friendHomeHost,friendVisitBirds,friendVisitGame,rememberFriendVisit,savedFriendVisit} from './engine.js';
import {COMPANION_WATER_MEMORY,PARENT_WATER_MEMORY,companionWaterMemoryKey,parentWaterSourceKey,parentWaterAnswers,parentWaterReplies,companionWaterScenes,COMPANION_GARDEN_MEMORY,COMPANION_FAMILY_MEMORY,companionClues,companionGardenReply,companionHomeReply,companionReady,companionGladeCanObserve,companionFamilyChildren,companionFamilyReply,companionFamilyRecall,validCompanionMemory,storedCompanionFamilyMemory,companionWaterObservation,companionWaterReply,soloWaterArtMemory} from './garden-companion-memory.js';
import {ECONOMY_RULES} from './economy.js';
import {ROOM_ART_KEY,readRoomArt} from './room-art.js';
import {renderShowcaseDiary} from './garden-showcase-ui.js';
import {renderExpeditionDiary,expeditionStudioSeed,renderMemoryGarden,diaryDiscovery} from './garden-expedition-ui.js';
import {expeditionObservations,familyDiscoveryMemory} from './garden-expedition.js';
import {renderLeafDiary} from './garden-leaf-event-ui.js';
import { trackEvent } from './analytics.js';
import {createGardenAnalytics,predatorSnapshot} from './garden-analytics.js';
import {syncCollectionEndings} from './collection-endings.js';
import {mountCollectionEndingPlayer,renderEndingDiary,renderFriendshipMovieDiary,renderFriendshipMovieOffer,unlockedFriendshipMovies,newlyUnlockedFriendshipMovies} from './collection-ending-player.js';
import {crowScene} from './garden-crows.js';
import {mountRaptorReturnPrompt} from './garden-raptor-return-prompt.js';
import {renderHomeScene} from './home-scene.js';
import {createHomeAutonomy} from './home-autonomy.js';
import {homeAtmosphere,homeIdlePose} from './home-atmosphere.js';
import {GAME_VIEW_EVENT} from './game-environment.js';
import {homeSignal,firstCarePlaySignal,homeMemorySignal,homeMemoryGarden,homeWaterRecallDestination,homeFamilySignal,homeCareResponse,homeResponsePose,nameCallReply,petCareReply,inviteHomePlay,homePlayRecall,homeToyChoice,homeToyDirection,homeToyInterest,inviteHomeToyFromInterest,homeFurnitureOptions,homeFurnitureChoice,homeArtPlan,inviteHomeArt,homeArtGaze,homeArtInterest,roomArtMemoryReference,roomArtMemory,homeArtCompanions,homeArtComparison,inviteHomeArtTogether,inviteHomeArtFromGaze,canReplayArtGesture,replayArtGesture} from './home-care-response.js';
import {startToyObservation,answerToyObservation} from './home-toy-observation.js';
import {renderNextEnjoyments} from './game-next-goals.js';
import {renderFoodChoice} from './food-choice-ui.js';
import {FOOD_CATALOG} from './food-growth.js';
import {advanceObservedWorld,advanceHomeClock,confirmFamilyTime,familyTimeHeld,crossesFamilyLifetime,familyMinutesLeft} from './away-session.js';
import {notePresence,unreadAway,acknowledgeAway,awayText,awayViewKey,returnMemory} from './away-reports.js';
import {careFamily,familyCareStatus} from './family-care.js';
import {pairProposals,resolvePairProposal,homeCompanionCandidates,inviteHomeCompanion,homeDiscoveryChoices,inviteHomeDiscovery,homeFamilyDiscoveryChoices,hasArtGesture,rememberArtGesture,rememberCompanionFamily,familyReunionOffer,inviteIndependentFamily} from './engine.js';
import {allBirds,activateBird} from './world-birds.js';
import {GACHA_MACHINES,gachaMachine} from './gacha-machines.js';
import {mountGachaMotion,primeGachaAudio} from './gacha-motion.js';
import {careGuidance,cleaningGuidance,careIsSettled} from './care-guidance.js';
import {friendCage,friendCagePositions} from './friend-cages.js';
import {renderPreservationBox,saveWarning,saveProblemText} from './preservation-box.js';
import {renderConsultationLetter} from './consultation-letter.js';
import {savedPairWaterObservation,gardenMemoryOptions,memoryTrailToken,compareGardenMemories,memoryTrailOutingProposal} from './garden-memory-trail.js';
import {comparisonWaterCardLinks} from './garden-comparison-card-links.js';
import {renderGuestVisitDiary} from './guest-visit-diary.js';
import {renderGuestGardenRecallDiary} from './guest-garden-recall-ui.js';
import {guestGardenRecallToken,guestGardenRecallPlan,guestGardenRecallOffer} from './guest-garden-recall.js';
import {bindGuestArtFallbacks} from './guest-ui.js';
import { renderDiaryPaper, populateFullDiary, gameCardSeed } from './diary-paper.js';
import { LIFE_MENU_ITEMS, renderLifeMenuIcon } from './life-menu-icons.js';
import {nextCarePractice,renderCarePractice,renderGameHelp} from './game-help.js';
import {createFirstCareGuide,firstCareGuideMarkup,firstCarePlacement} from './first-care-guide.js';
import { createFeedbackTimer } from './game-feedback.js';
import {mountGardenRaptors} from './garden-raptor-controller.js';
import {renderRaptorNotice,updateRaptorNotice} from './garden-raptor-ui.js';
import {escapeGardenRaptor,raptorToken,remainWithGardenRaptor} from './garden-raptors.js';
import {getProtagonistId,getProtagonistBird,protagonistStatus,familySuccessorCandidates} from './protagonist.js';
import {renderLifeCarePanel,renderMemorialPanel,renderLifeSummary,renderProtagonistSummary} from './life-care-ui.js';
import {isAlive,lifeStatus} from './life-care.js';
import {encounterCageActors,friendGardenOptions,renderEncounterCageGuest,renderWaterComparison} from './encounter-ui.js';
import {mountEncounterPanel} from './encounter-controller.js';
import {gardenGuestCards,guestStay,gardenGuestSheet,guestToken,commitGuestChoice} from './guest-journey.js';
import {encounterSystem,cageVisitorCount} from './encounters.js';
import { renderRelationshipMap, navigateRelationships, bindRelationshipNavigation } from './relationship-map.js';
import { suggestLegacyNumberedNames } from './bird-names.js';
import { familyLayout } from './family-layout.js';
import { chooseFamilyProtagonist, independenceCandidates, acceptIndependence, treatBird, hireCaretaker, honorBird, dismissHomeFriend, endHomeVisits, homeVisitsClosed, homeReunion, inviteHomeReunion, completeEncounterReward, meetGardenFriendReward, setAdoptionMode, resolveAdoption, economyToken, householdIncomeStatus, claimHouseholdIncome, claimCareBase, careBaseStatus, claimAutomaticGift, buyOrdinaryFurniture, ordinaryFurnitureCatalog, SAVE_VERSION, createWorld, resetTemporaryState, resetFurniturePlacement, bumpRevision, advanceTicks, findBird, birdName, adoptBird, renameBird, talkToBird, relationshipLabel, eventText, parseSave, serializeWorld, validateWorld, ACTIONS, STAGES, LIMITS, TICK_MS, MAX_SAVE_BYTES, DECOR_SLOTS, DECOR_COLORS, DECOR_TIERS, decorLevel, decorOdds, decorDrawStatus, drawDecoration, equipDecoration, travelTo, fieldBirds, inviteFriend, feedBird, petBird, cleanGarden, getFullness, getCleanliness, collectDropping, careWindow, reconcileImportedCare } from './engine.js';

import { createCareAudio } from './care-audio.js';
import { openGameStore,saveErrorKind } from './game-store.js';
import { SPRITE_CONTACT } from './habitat-layout.js';
import { homeCropOffset, homeRoomHopClear, homeRoomSweep, fieldPositions, packedSocialRows, furnitureSvg, furnitureSceneSvg, friendFurnishing, furnitureFormIndex, furnitureFormName } from './field-visuals.js';
import { poseAtlas, poseGeometry, birdPose, createPoseClock, refreshPoseSubtrees } from './bird-poses.js';
export function formatGameAmount(value){return value>=100000000?`${Math.floor(value/10000000)/10}億`:value>=10000?`${Math.floor(value/1000)/10}万`:value.toLocaleString('ja-JP');}
const escape = text => String(text ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Presentation only: consecutive identical observations share one sentence.
export function renderWelcomeAwayReports(reports){
  if(!reports.length)return '';
  const groups=[];
  for(const r of reports){
    const group=groups.at(-1),last=group?.at(-1);
    if(last&&last.kind===r.kind&&last.birdId===r.birdId&&last.name===r.name&&Date.parse(r.day+'T00:00:00Z')-Date.parse(last.day+'T00:00:00Z')===86400000)group.push(r);
    else groups.push([r]);
  }
  return `<ul class="game-away-reports" data-away-reports>${groups.map(group=>{
    const dates=group.map((r,i)=>{
      const [year,month,day]=r.day.split('-').map(Number);
      const full=`${year}年${month}月${day}日`,previous=group[i-1]?.day;
      const label=!previous||previous.slice(0,4)!==r.day.slice(0,4)?full:previous.slice(0,7)!==r.day.slice(0,7)?`${month}月${day}日`:`${day}日`;
      return `<time datetime="${escape(r.day)}" aria-label="${full}" title="${full}">${label}</time>`;
    }).join('、<wbr>');
    return `<li><span class="game-away-dates">${dates}</span><span class="game-away-text">${escape(awayText(group[0]))}</span></li>`;
  }).join('')}</ul>`;
}
const colorName = {white:'白文鳥',sakura:'桜文鳥',silver:'シルバー',cinnamon:'シナモン'};
const legacyBackupActions={
  'export-tour-migration':[20,'buncho-before-garden-tour-v20.json'],
  'export-ending-migration':[19,'buncho-before-ending-records-v19.json'],
  'export-care-migration':[15,'buncho-before-care-rules.json'],
  'export-away-migration':[14,'buncho-before-away-reports.json'],
  'export-growth-migration':[13,'buncho-before-growth-update.json'],
  'export-household-migration':[12,'buncho-before-household-gold.json'],
  'export-migration':[11,'buncho-before-clock-update.json']
};
const milestoneName = {welcome:'庭の暮らしが始まった',adopt:'庭に迎えられた',movein:'庭の仲間になった',pair:'つがいになった',egg:'家族の卵が生まれた',hatch:'家族の卵がかえった',grow:'家族が成長した',depart:'新しい庭へ旅立った'};
const homeName = {resident:'家族',visitor:'遊びに来たお友達',departed:'別の庭に暮らす仲間'};
// The saved protagonist remains the player after renaming or selecting another bird.
const homeRole = (world,bird) => bird.id===getProtagonistId(world)?'自分':bird.home==='resident'?'家族':'お友達';
const homeBadge = (role,name='',showName=false,clearance=0) => {const self=role==='自分',family=role==='家族',named=showName&&!self&&!!name,label=self?`自分＝${name}`:named?name:role;return `<span class="game-home-role"${clearance>0?' style="top:calc(100% + '+clearance+'px)"':''} data-home-role="${self?'self':family?'family':'friend'}"${named?' data-home-name':''} aria-hidden="true"><svg viewBox="0 0 20 20" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">${self?'<path d="M10 2l2.4 5 5.6.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9L7.6 7Z"/>':family?'<path d="M2 9l8-6 8 6M4 8v9h12V8M8 17v-5h4v5"/>':'<path d="M4 15c-1-7 3-11 13-11 0 10-4 14-11 12M3 18L13 8"/>'}</svg><span class="game-home-role-label">${self?`<span class="game-home-self-prefix">自分＝</span>${escape(name)}`:escape(label)}</span></span>`;};
const markCurrentTime = w => { const now=Date.now(); if(Number.isSafeInteger(now)&&now>=0&&now<=8640000000000000)w.lastUpdated=Math.max(w.lastUpdated,now); };
const day = tick => `${Math.floor(tick / 24) + 1}日目 ${tick % 24}時`;
// Search only: keep the stored spelling, name, and individual identity untouched.
export function normalizeRosterName(value){
  return String(value??'').normalize('NFKC').toLowerCase().replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)).replace(/\s+/g,'');
}
const GAME_ART = new URL('../game-art/', import.meta.url).href;
// Reviewed source canvases remain untouched. CSS maps each transparent image to
// one physical contact plane without stretching its native aspect ratio.
export const GAME_SPRITE_ASSETS = Object.freeze({
  white:{width:1157,height:1359,scale:1000/1359,footX:625,footY:1325},
  sakura:{width:1157,height:1359,scale:1000/1359,footX:625,footY:1325},
  cinnamon:{width:1157,height:1359,scale:1000/1359,footX:625,footY:1325},
  silver:{width:1157,height:1359,scale:1000/1359,footX:625,footY:1325},
  juvenile:{width:1312,height:1199,scale:.795,footX:745,footY:1144},
  'juvenile-white':{width:1295,height:1214,scale:.795,footX:745,footY:1165},
  'juvenile-cinnamon':{width:1312,height:1199,scale:.795,footX:745,footY:1150},
  'juvenile-silver':{width:1312,height:1199,scale:.795,footX:745,footY:1145},
  chick:{width:1312,height:1199,scale:.70,footX:680,footY:1125},
  egg:{width:850,height:1000,scale:1,footX:459,footY:975},
});
export function gameSpriteGeometry(color='white',stage='adult',pose='left') {
  const safeColor=Object.hasOwn(colorName,color)?color:'white';
  const safeStage=Object.hasOwn(STAGES,stage)?stage:'adult';
  const posed=poseGeometry(safeColor,safeStage,pose);if(posed)return posed;
  const asset=safeStage==='adult'?safeColor:safeStage==='juvenile'?(safeColor==='sakura'?'juvenile':`juvenile-${safeColor}`):safeStage;
  const source=GAME_SPRITE_ASSETS[asset];
  return {color:safeColor,stage:safeStage,asset,extension:asset==='egg'?'svg':'webp',...source,
    imageWidth:source.width*source.scale/850,
    imageLeft:(850*SPRITE_CONTACT.x-source.footX*source.scale)/850,
    imageTop:(1000*SPRITE_CONTACT.y-source.footY*source.scale)/1000};
}
/** Historical API name retained; the bird is now a photographic image, not fake
 * SVG anatomy. The one native SVG exception is the smooth white egg asset. */
export function gameBirdSvg(color='white',stage='adult',pose='left',home=false) {
  const a=gameSpriteGeometry(color,stage,pose);
  if(a.window){const v=a.window,i=a.atlasImage;return `<span class="game-sprite" data-stage="${a.stage}" data-color="${a.color}" data-asset="${a.asset}" data-pose="${a.pose}" data-foot-x="${a.footX}" data-foot-y="${a.footY}" aria-hidden="true"><span class="game-pose-window" style="left:${v.left*100}%;top:${v.top*100}%;width:${v.width*100}%;height:${v.height*100}%;${a.clip?'clip-path:polygon('+a.clip.map(p=>p[0]+'% '+p[1]+'%').join(',')+')':''}"><img src="${GAME_ART}${a.asset}.${a.extension}" alt="" draggable="false" decoding="sync" width="${a.width}" height="${a.height}" style="left:${i.left*100}%;top:${i.top*100}%;width:${i.width*100}%"></span></span>`;}
  const raster=home&&a.stage==='chick'?'home-chick-dehalo-v1':a.asset;
  return `<span class="game-sprite" data-stage="${a.stage}" data-color="${a.color}" data-asset="${a.asset}" style="--sprite-image-width:${a.imageWidth*100}%;--sprite-image-left:${a.imageLeft*100}%;--sprite-image-top:${a.imageTop*100}%" aria-hidden="true"><img src="${GAME_ART}${raster}.${a.extension}" alt="" draggable="false" decoding="sync" width="${a.width}" height="${a.height}"></span>`;
}

/** Care-only illustrations match the garden finches. The room/pose atlas stays unchanged. */
export function gameCareBirdSvg(color='white',stage='adult') {
  const safeColor=Object.hasOwn(colorName,color)?color:'white';
  const safeStage=Object.hasOwn(STAGES,stage)?stage:'adult';
  if(safeStage==='egg')return gameBirdSvg(safeColor,safeStage);
  const asset=safeStage==='chick'?'chick':`${safeColor}-${safeStage}`;
  return `<span class="game-sprite game-care-illustration" data-stage="${safeStage}" data-color="${safeColor}" data-asset="care-illustrations/${asset}" data-art-style="finch-illustration" aria-hidden="true"><img src="${GAME_ART}care-illustrations/${asset}.webp" alt="" draggable="false" decoding="sync">${safeStage==='chick'?'':'<span class="game-care-plumage"><span class="game-care-eye"></span></span>'}</span>`;
}

export function careFloorOpacity(cleanliness) {
  const value = Number.isFinite(cleanliness) ? Math.max(0, Math.min(100, cleanliness)) : 100;
  return Math.min(.22, Math.max(0, (100 - value) / 100 * .22));
}
const growthChoices={wait:'そっと まつ',call:'こえを かける'};
const growthPast={
  chick:{label:'ひなの ころ',wait:['rest','すの中で まるくなる。'],call:['left','くちばしを ちょこんと あける。']},
  juvenile:{label:'わかい ころ',wait:['preen','はねを ゆっくり ととのえる。'],call:['tilt','ひょこっと かおを むける。']}
};
const growthNow={
  '探検':{wait:['peck','えだの さきを のぞく。'],call:['tilt','くびを かしげる。']},
  '静かな枝':{wait:['rest','えだで ふわっと まるくなる。'],call:['left','そっと かおを むける。']},
  '水浴び':{wait:['preen','はねを ゆっくり ととのえる。'],call:['right','はねを ふるっと ゆらす。']},
  'おしゃべり':{wait:['tilt','ちいさく「ピッ」。'],call:['left','こちらを むいて「ピピッ」。']}
};

export async function mountGame(root, { birdSvg = gameBirdSvg, goArticle = () => {}, goArt = () => {}, audioFactory = createCareAudio, raptorRandom = Math.random, predatorRandom = Math.random } = {}) {
  let raptorReturnPrompt=null,endingPlayer=null,crowMusicWarning=false;
  const friendshipMovieOffers=new Map();
  function syncEncounterMusic(){
    const outside=world.encounters.garden.open;
    document.dispatchEvent(new document.defaultView.CustomEvent('buncho-game-music-scene',{detail:{worldId:world.worldId,gardenId:outside?world.encounters.garden.id:null,paused:world.paused,encounter:world.encounters.raptor?.active?'raptor':outside&&(crowMusicWarning||crowScene(world)?.phase==='visiting')?'crow':null}}));
  }
  let restNotice=null,perchTurn=null,disposePerch=null;
  function clearPerch(){restNotice=null;perchTurn=null;disposePerch?.();disposePerch=null;}
  let sheetOpen=false, sheetReturn=null, welcomeFocusKey=null,welcomeReadingKey=null;
  let homeNoticeSweeps=[],homeNoticeSweepUntil=0;
  let adoptionDialogToken=null,adoptionBusy=false;
  let independenceDialogToken=null,independenceBusy=false;
  let successorDialogToken=null,successorBusy=false;
  let resetPending=false, resetWorldId=null, resetKind=null, resetStage=0, resetBackupAvailable=false;
  let decorFilter='owned', decorTier='cozy';
  let machineChoice='house';try{const saved=localStorage.getItem('buncho.gacha-machine.v1');if(GACHA_MACHINES.some(m=>m.id===saved))machineChoice=saved;}catch{}
  let drawMotion=null,pendingGachaAudio=null;
  let decorSlot='perch', previewItem=null, drawResult=null, fieldPending=false, fieldViewRequest=0;
  let homeSwing=null,homeLadder=null,homeBath=null;
  let diaryFocus=null,diaryGrowthChoice=null,diaryRelayChoice=null,diaryGladeChoice=null,rosterQuery='';
  const foodChoices=new Map();
  const foodChoiceKey=b=>`${world.worldId}:${b.id}`;
  const selectedFood=b=>foodChoices.get(foodChoiceKey(b))||b.foodGrowth?.lastFood||'seed';
  let artGesture=null,artReplay=null;
  let alive=true, store, world, panel='garden', selected='b1', message='', error='', busy=0, lastReply='', replyBird=null, replyInTalk=false, timer, channel, importRequest=0;
  root.innerHTML='<div class="game-loading" role="status">文鳥たちの庭をひらいているよ…</div>';
  // Older false values were the old default, not proof of an explicit mute.
  // Keep the explicit device preference separate from interchangeable world saves.
  let explicitSound=null;
  try { const p=JSON.parse(localStorage.getItem('buncho.care-sound-choice.v1')||'null');if(p?.explicit===true&&typeof p.enabled==='boolean')explicitSound=p.enabled; } catch {}
  const feedbackTimer=createFeedbackTimer(()=>{
    message='';
    if(!alive||!root.isConnected)return;
    // Update only feedback nodes. Do not redraw or move a scrolled panel.
    if(!error)for(const node of root.querySelectorAll('.game-message,.game-overlay-message,.game-sheet-message,.game-name-feedback')){node.textContent='';node.hidden=true;}
  });
  function setMessage(text,options){message=text||'';feedbackTimer.set(message,options);}
  let newSave=false;
  let saveIssue=null;
  function paintSaveNotice(){
    root.querySelectorAll('.game-save-strip').forEach(el=>el.remove());
    if(!saveIssue||!store||!root.isConnected)return;
    const target=root.querySelector('.game-bird-sheet[open]')||root.querySelector('.game-panel-overlay[open]')||root.querySelector('.game-main');
    if(!target)return;
    const heading=target.querySelector(':scope > .game-sheet-heading,:scope > .game-overlay-head');
    const html=saveWarning(saveIssue,store.mode==='memory');
    if(heading)heading.insertAdjacentHTML('afterend',html);
    else target.insertAdjacentHTML('afterbegin',html);
  }
  function storageNotice(state){
    if(!alive)return;
    saveIssue=state;
    if(state==='recovered')error='';
    setMessage('');
    if(world)paintSaveNotice();
  }
  function downloadSave(text){
    const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');
    a.href=url;a.download=`buncho-garden-${new Date().toISOString().slice(0,10)}.json`;
    try{a.click();}finally{setTimeout(()=>URL.revokeObjectURL(url),10000);}
  }
  try { store=await openGameStore(globalThis,storageNotice);world=await store.transact((w,meta)=>{newSave=meta?.created===true;advanceObservedWorld(w,Date.now(),{returning:true});syncCollectionEndings(w);const desired=explicitSound??true;if(w.settings.careSound!==desired){w.settings.careSound=desired;bumpRevision(w);}return w;}); } catch(e){
    // The first write can fail while the previous save is still readable.
    let rescue=null;
    try{if(store)rescue=await store.exportSnapshot();}catch{}finally{store?.close();}
    if(!root.isConnected)return()=>{};
    const kind=saveErrorKind(e),advice=kind==='full'?'空き容量を増やしてから、もう一度開いてね。':kind==='denied'?'このサイトの保存設定を確認してね。':'ほかのタブを閉じてから、もう一度開いてね。';
    root.innerHTML=`<div class="game-start-recovery"><section class="game-start-recovery-card"><div role="alert"><h2>保存を開けませんでした</h2><p>いまの保存は削除していません。</p><p>${escape(saveProblemText(kind)||e.message)}</p><p>${advice}</p></div><button class="game-start-retry" type="button" data-start-retry>もういちど開く</button>${rescue?'<button type="button" data-rescue-download>最後の保存を書き出す</button><p role="status"></p>':''}</section></div>`;
    const retryButton=root.querySelector('[data-start-retry]');
    const retryOpen=()=>root.ownerDocument.defaultView.location.reload();
    retryButton.addEventListener('click',retryOpen);
    const button=root.querySelector('[data-rescue-download]');
    if(button)button.addEventListener('click',()=>{
      const status=button.nextElementSibling;
      try{downloadSave(rescue);status.textContent='ダウンロードを始めました。端末で確認してね。';}
      catch{status.textContent='書き出せませんでした。保存は変更していません。';}
    });
    return()=>{retryButton.removeEventListener('click',retryOpen);retryButton.remove();button?.remove();};
  }
  if(!alive||!root.isConnected){store.close();return()=>{};}
  let failedMountCleanup=null,poseTimer;
  try {
  let guideStorage;try{guideStorage=root.ownerDocument.defaultView.localStorage;}catch{}
  let roomArt=readRoomArt(guideStorage);
  let artLooks={worldId:null,frameId:null,birds:new Map()};
  let signalReply=null,signalLead=null,firstCareExchange=null,memoryGarden=null,homeFurnitureTurn=null;
  // B08 is presentation-only and belongs to this explicit bird-sheet visit.
  let encoreOwner=null,encorePending=null,encoreUsed=false,encoreSerial=0,encoreNotice=0;
  let nativeSignalButtons=new WeakMap(),encoreButtons=new WeakMap();
  function clearEncore(){
    encoreOwner=null;encorePending=null;
    root.querySelector('[data-home-signal-encore]')?.remove();
  }
  function encoreView(b,serial,{snapshotCurrent=false,sameOwnerPoll=false,used=encoreUsed}={}){
    return {source:'ordinary',nativeReady:!!signalReply?.choice,
      otherFlow:!!(sheetReturn?.welcome||sheetReturn?.discovery||sheetReturn?.homeExchange||sheetReturn?.companionMemory||sheetReturn?.growth||
        firstCareExchange||firstCareText(true)||memoryGarden||waterReturnFor(b)||gladeReturnFor(b)||pairGuideReturnFor(b)||
        signalReply?.firstCare||signalReply?.memoryId||careFeedback||lastReply||currentHomeResponse()||
        homeSwing||homeLadder||homeBath||homeRain||homeDew||homeBoat||homeFurnitureTurn||toyStudy||noticeObservationTurn||perchTurn||endingPlayer?.active()),
      alive:alive&&root.isConnected,visible:!document.hidden&&!document.body.dataset.gameViewBlocked&&pagePresent,
      tabCurrent:!error&&!awayReturnRequest,sheetOpen,pending:!!(careRub||pendingCareIntent||economyPending||homeGoodbyePending||busy&&!pollFlight),
      moving:fieldPending,panel,selectedId:selected,viewKey:String(fieldViewRequest),tabKey:'this-mount',turnKey:String(serial),
      encoreUsed:used,snapshotCurrent,sameOwnerPoll};
  }
  function currentEncore(b=chosen()){
    const o=encoreOwner;
    if(!o||o.generation!==careGeneration||o.view!==fieldViewRequest||signalReply!==o.reply)return null;
    return currentHomeEncore(world,b,encoreView(b,o.serial),o.turn);
  }
  function isNativeOrdinary(button,lead){
    const t=nativeSignalButtons.get(button);
    return !!t&&t.view===fieldViewRequest&&t.generation===careGeneration&&t.birdId===selected&&
      t.notice===encoreNotice&&t.snapshot===world&&t.choice===button.dataset.signalAnswer&&t.lead===JSON.stringify(lead)&&
      !button.disabled&&root.contains(button)&&lead?.choice===null;
  }
  function bindEncore(sheet){
    nativeSignalButtons=new WeakMap();encoreButtons=new WeakMap();
    const b=chosen(),lead=signalFor(b),owner=encoreOwner;
    if(lead?.choice===null&&!lead.memoryId&&!lead.firstCare)
      for(const button of sheet.querySelectorAll('[data-home-signal-offer] [data-signal-answer]'))
        nativeSignalButtons.set(button,{view:fieldViewRequest,generation:careGeneration,birdId:selected,snapshot:world,notice:encoreNotice,choice:button.dataset.signalAnswer,lead:JSON.stringify(lead)});
    if(owner&&currentEncore(b)){
      for(const button of sheet.querySelectorAll('[data-home-signal-encore] [data-encore-action]'))
        encoreButtons.set(button,{owner,token:owner.turn.token,action:button.dataset.encoreAction});
      const photo=sheet.querySelector('[data-encore-portrait] .game-sprite img');
      if(photo?.complete&&!photo.naturalWidth)encorePortraitError(photo);
    }
  }
  // A missing pose atlas must not leave an empty finger or a broken image.
  // Use the existing individual/stage photo; if that also fails, show the name.
  // The fallback is presentation-only and never modifies the reply or save.
  function encorePortraitError(image){
    const portrait=image.closest?.('[data-encore-portrait]');
    if(!alive||!portrait||!root.contains(portrait)||!portrait.contains(image))return false;
    const b=chosen(),section=portrait.closest('[data-home-signal-encore]');
    if(!b||section?.dataset.homeSignalEncore!==b.id)return true;
    if(image.matches('[data-encore-fallback-image]')){
      image.remove();portrait.dataset.encoreArt='name';portrait.querySelector('[data-encore-name]').hidden=false;
      return true;
    }
    if(portrait.dataset.encoreArt)return true;
    const color=Object.hasOwn(colorName,b.color)?b.color:'white';
    const asset=b.stage==='juvenile'?(color==='sakura'?'juvenile':'juvenile-'+color):color;
    const photo=portrait.ownerDocument.createElement('img'),name=portrait.ownerDocument.createElement('span');
    portrait.dataset.encoreArt='fallback';
    photo.dataset.encoreFallbackImage='';photo.alt='';photo.draggable=false;
    photo.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain';
    name.dataset.encoreName='';name.textContent=b.name;name.hidden=true;
    name.style.cssText='position:absolute;inset:auto 0 0;text-align:center;font-size:.8em;overflow-wrap:anywhere;background:#fff9dc;border-radius:10px;padding:4px';
    portrait.replaceChildren(photo,name);
    photo.src=GAME_ART+asset+'.webp';
    if(photo.complete&&!photo.naturalWidth)encorePortraitError(photo);
    return true;
  }
  // Wait only for an authenticated, byte-identical normal poll. The receipt
  // must still belong to the same live DOM afterwards; no input replay.
  async function settleEncorePoll(snapshot,notice){
    if(notice!==encoreNotice)return false;
    if(!busy)return true;
    const flight=pollFlight;
    if(!flight)return false;
    await flight.promise;
    return !busy&&flight.encoreUnchanged===snapshot&&flight.encoreNotice===notice&&
      notice===encoreNotice&&JSON.stringify(world)===snapshot;
  }
  async function readEncoreSnapshot(ticket,ready){
    if(!ready()||ticket.notice!==encoreNotice)return null;
    if(busy&&(!await settleEncorePoll(ticket.snapshot,ticket.notice)||!ready()))return null;
    const raw=JSON.stringify(JSON.parse(await store.exportSnapshot()));
    if(busy&&(!await settleEncorePoll(ticket.snapshot,ticket.notice)||!ready()))return null;
    return ready()&&ticket.notice===encoreNotice?raw:null;
  }
  async function openEncoreAfterNative(b,lead,reply){
    if(encoreUsed||encorePending)return;
    const ticket={view:fieldViewRequest,generation:careGeneration,serial:++encoreSerial,birdId:b.id,reply,snapshot:JSON.stringify(world),notice:encoreNotice};
    const ready=()=>encorePending===ticket&&ticket.view===fieldViewRequest&&ticket.generation===careGeneration&&
      ticket.birdId===selected&&signalReply===reply&&alive&&root.querySelector('.game-bird-sheet[open] [data-home-signal-offer]');
    // Check the pure gate before opening a read transaction. No write, no clock/feedback change.
    if(!openHomeEncore(world,b,encoreView(b,ticket.serial,{snapshotCurrent:true,used:false}),lead,reply))return;
    encorePending=ticket;
    try{
      const raw=await readEncoreSnapshot(ticket,ready);
      if(raw===null||!ready()||busy||ticket.notice!==encoreNotice)return;
      if(raw!==ticket.snapshot||raw!==JSON.stringify(world)){void poll();return;}
      const turn=openHomeEncore(world,chosen(),encoreView(chosen(),ticket.serial,{snapshotCurrent:true,used:false}),lead,reply);
      if(!turn)return;
      encoreUsed=true;encoreOwner={...ticket,turn};encorePending=null;render();
      root.querySelector('#game-signal-'+reply.choice)?.focus({preventScroll:true});
    }catch{/* The existing native reply remains available even if the save cannot be read. */}
    finally{if(encorePending===ticket)encorePending=null;}
  }
  async function chooseEncore(button){
    const receipt=encoreButtons.get(button),o=encoreOwner;
    const ready=()=>!!receipt&&encoreButtons.get(button)===receipt&&receipt.owner===o&&encoreOwner===o&&o.turn.token===receipt.token&&
      receipt.action===button.dataset.encoreAction&&!button.disabled&&root.contains(button)&&
      !!button.closest('.game-bird-sheet[open] [data-home-signal-encore]')&&!!currentEncore();
    if(!ready()||encorePending)return;
    const ticket={owner:o,snapshot:JSON.stringify(world),notice:encoreNotice};encorePending=ticket;
    try{
      const raw=await readEncoreSnapshot(ticket,()=>encorePending===ticket&&ready());
      if(raw===null||encorePending!==ticket||!ready()||busy||ticket.notice!==encoreNotice)return;
      if(raw!==ticket.snapshot||raw!==JSON.stringify(world)){clearEncore();render();void poll();return;}
      const b=chosen(),turn=answerHomeEncore(world,b,encoreView(b,o.serial,{snapshotCurrent:true}),o.turn,receipt.token,receipt.action);
      if(!turn)return;
      encoreOwner={...o,turn};encorePending=null;render();
      const target=root.querySelector('[data-encore-status]');
      target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest',behavior:'instant'});
    }catch{if(encoreOwner===o){clearEncore();render();}}
    finally{if(encorePending===ticket)encorePending=null;}
  }
  function encoreMarkup(b){
    const turn=currentEncore(b);
    if(!turn?.scene)return '';
    const {scene,options}=turn,{sprite,finger,aspect}=ENCORE_PORTRAIT;
    const pose=birdSvg(b.color,b.stage,scene.pose).replace('class="game-sprite"','class="game-sprite" style="position:absolute;overflow:visible;margin:0;max-width:none;left:'+sprite.x*100+'%;top:'+sprite.y*100+'%;width:'+sprite.width*100+'%;height:'+sprite.height*100+'%;transform:none"');
    const hand=scene.perched?perchArt.replace('<svg ','<svg style="position:absolute;display:block;width:'+finger.width*100+'%;height:auto;left:'+finger.centerX*100+'%;top:'+finger.contactY*100+'%;transform:translate(-50%,-'+finger.anchorY*100+'%)" '):'';
    return `<section data-home-signal-encore="${escape(b.id)}" data-encore-phase="${turn.phase}" aria-label="そのあと" class="game-reply" style="box-sizing:border-box;max-width:100%;overflow-wrap:anywhere">
      <small>そのあと</small><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;min-width:0"><span data-encore-portrait aria-hidden="true" style="position:relative;aspect-ratio:${aspect};width:112px;flex:0 0 112px;max-width:100%">${hand}${pose}</span>
      <div style="flex:1 1 110px;min-width:0">${scene.mark?`<span data-encore-mark aria-hidden="true">${escape(scene.mark)}</span>`:''}<p data-encore-status role="status" tabindex="-1" style="margin:0">${escape(scene.line)}</p></div></div>
      ${options.length?`<div class="game-talk-choices" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,8em),1fr));gap:6px;margin-bottom:0">${options.map(x=>`<button id="game-encore-${x.id}" type="button" data-encore-action="${x.id}" style="min-height:44px;min-width:0;white-space:normal;overflow-wrap:anywhere">${escape(x.label)}</button>`).join('')}</div>`:''}</section>`;
  }
  let waterReturn=null,gladeReturn=null,pairGuideReturn=null,waterDiaryPlay=null,familyWaterPlay=null,parentWaterDiaryPlay=null,parentWaterDays=null,friendVisit=null;
  const playedMemorySignals=new Set();
  function roomSignal(bird){
    const memory=homeMemorySignal(world,bird,null,null,playedMemorySignals);
    // The displayed picture of this exact water entry gets its own voluntary
    // look instead of competing with the same water-gesture recall.
    if(memory?.water&&roomArt?.memory?.eventId===memory.memoryId&&
      roomArtMemory(world,bird,roomArt.memory)?.water&&homeArtInterest(world,bird,roomArt.theme,roomArt.memory))return null;
    return memory||homeSignal(world,bird);
  }
  function waterReturnFor(bird){
    const moment=waterReturn;
    if(!moment||moment.birdId!==bird?.id||moment.worldId!==world.worldId||panel!=='garden'||
      world.field.place!=='home'||world.encounters.garden.open||world.encounters.raptor?.active||
      !companionReady(world,bird)||bird.needs.energy<40||bird.action.kind==='nest'||
      firstGuide.step&&firstGuide.step!=='done'||welcomeViewKey()||
      moment.familyWater&&!familyWaterHomeParent(world,moment))return null;
    return moment;
  }
  function waterReturnLine({choice,pairKey,friend,familyWater,gardenAnswer}){
    if(familyWater)return gardenAnswer==='join'?'親子で のぞいた 水べの つづきだよ。':'親子で そっと まった 水べの つづきだよ。';
    if(friend)return choice==='mirror'?'ともだちと 水かがみを のぞいた ときの しぐさだよ。':'ともだちと 水の わを 見た ときの しぐさだよ。';
    if(choice==='mirror')return '水に うつる かおを のぞいた しぐさだよ。';
    return pairKey?'水の わを 見ていた ときの しぐさだよ。':'水の わを 追った しぐさだよ。';
  }
  function familyWaterHomeParent(w,moment){
    const parent=gladeHomeParent(w,moment);
    if(!parent)return null;
    const source=w.journal.find(entry=>entry.id===moment.sourceId&&entry.kind===COMPANION_WATER_MEMORY);
    return source?.data.choice===moment.choice&&source.ids.includes(parent.id)&&!source.ids.includes(moment.birdId)?parent:null;
  }
  function renderFamilyWaterHome(child,moment){
    const parent=familyWaterHomeParent(world,moment);
    if(!parent)return '';
    const {answer,choice,gardenAnswer}=moment;
    const gardenLine=gardenAnswer==='join'?'いっしょに のぞいたね。':'そっと まったね。';
    const portrait=(bird,pose)=>`<span data-family-water-home-bird="${escape(bird.id)}" data-family-water-home-pose="${pose}" class="game-mini-bird" aria-hidden="true" style="width:48px">${birdSvg(bird.color,bird.stage,pose)}</span>`;
    const option=(id,label)=>`<button type="button" data-water-return-answer="${id}" aria-pressed="${answer===id}" style="min-height:44px;min-width:0;white-space:normal">${label}</button>`;
    let result='';
    if(answer){
      const copy=answer==='copy';
      const pose=copy?moment.pose:parentWaterReplies([parent,child],choice,'child','wait')[0][0];
      const quiet={preen:'となりで 羽を ととのえたよ。',right:'そっと ふりむいたよ。',left:'となりで 小さく「ピッ」。',rest:'となりで まあるく なったよ。'};
      const reply=copy?'こんどは おなじ しぐさを かえしたよ。':quiet[pose];
      result=`<p data-water-return-result="${answer}" tabindex="-1" role="status">${portrait(parent,pose)} 親の ${escape(parent.name)}は、${reply}</p>`;
    }
    return `<section class="game-reply" aria-label="親子の 水べの つづき" data-family-water-home="${gardenAnswer}" data-water-return="${escape(child.id)}" data-water-view="${fieldViewRequest}" data-water-choice="${choice}" style="overflow-wrap:anywhere"><p><strong>さっきの ${companionWaterScenes[choice]}</strong><br>${gardenLine}</p><p>${portrait(child,moment.pose)} 子の ${escape(child.name)}が、にわの しぐさを 見せたよ。</p><div class="game-talk-choices" role="group" aria-label="親は どう こたえる？" style="grid-template-columns:repeat(2,minmax(0,1fr))">${option('copy','まねしてみる')}${option('watch','となりに すわる')}</div>${result}</section>`;
  }
  function renderWaterReturn(bird,moment){
    if(moment.familyWater)return renderFamilyWaterHome(bird,moment);
    const mirror=moment.choice==='mirror',answer=moment.answer;
    const pose=answer==='copy'?mirror?moment.pose:moment.pose==='left'?'right':'left'
      :answer==='watch'?mirror?'preen':'rest':moment.pose;
    const reply=answer==='copy'?mirror?'こんどは きみが 水の かがみ。おなじ しぐさを かえしたよ。':'まねに きづいて、きみの ほうを むいたよ。'
      :answer==='watch'?mirror?'そばで ゆっくり、羽を ととのえたよ。':'わが しずまる みたいに、そばで ひとやすみ。':'';
    const option=(id,label)=>`<button type="button" data-water-return-answer="${id}" style="min-height:44px">${label}</button>`;
    return `<section class="game-reply" aria-label="おにわの つづき" data-water-return="${escape(bird.id)}" data-water-view="${fieldViewRequest}" data-water-choice="${moment.choice}"><p ${answer?'tabindex="-1" role="status" data-water-return-result="'+answer+'"':''}><span class="game-mini-bird" aria-hidden="true" style="width:48px">${birdSvg(bird.color,bird.stage,pose)}</span> ${reply||waterReturnLine(moment)}</p>${answer?'':`<div class="game-talk-choices">${option('copy','まねする')}${option('watch','そっと見る')}</div>`}</section>`;
  }
  function gladeHomeParent(w,moment){
    if(!moment||moment.worldId!==w.worldId)return null;
    const parent=findBird(w,moment.parentId);
    return companionFamilyChildren(w,parent).some(child=>child.id===moment.birdId)?parent:null;
  }
  function gladeReturnFor(bird){
    if(!gladeReturn||gladeReturn.birdId!==bird?.id||panel!=='garden')return null;
    return gladeReturnAvailable(world,gladeReturn)?gladeReturn:null;
  }
  function gladeReturnAvailable(w,moment){
    if(!moment.soloGlade)return !!gladeHomeParent(w,moment);
    return w.worldId===moment.worldId&&w.field.place==='home'&&!w.encounters.garden.open&&
      !w.encounters.raptor.active&&w.encounters.garden.id==='komorebi'&&w.encounters.garden.visits.komorebi===moment.visits&&
      companionReady(w,findBird(w,moment.birdId));
  }
  function renderSoloGladeReturn(bird,moment){
    const {choice,pose,answer}=moment,leaves=choice==='listen';
    const reply=answer==='copy'?companionHomeReply(bird,choice):gentleHomeReply(bird,'wait');
    const option=(id,label)=>`<button type="button" data-glade-home-answer="${id}" aria-pressed="${answer===id}" style="min-height:44px;min-width:0;white-space:normal">${label}</button>`;
    return `<section class="game-reply" aria-label="にわの つづき" data-glade-home="${escape(bird.id)}" data-solo-glade-home data-glade-view="${fieldViewRequest}" data-glade-choice="${choice}" style="overflow-wrap:anywhere"><p><strong>さっきの ${leaves?'ゆれる はっぱ':'えだの ひかり'}</strong></p><div class="game-talk-choices" role="group" aria-label="どう こたえる？" style="grid-template-columns:repeat(2,minmax(0,1fr))">${option('copy',leaves?'おとを まねる':'いっしょに むく')}${option('own','そっと みる')}</div><p ${answer?`data-glade-home-result="${answer}" role="status" tabindex="-1"`:''} data-solo-glade-pose="${answer?reply[0]:pose}"><span class="game-mini-bird" aria-hidden="true" style="width:48px">${birdSvg(bird.color,bird.stage,answer?reply[0]:pose)}</span> <strong>${escape(bird.name)}</strong>は、${escape(answer?reply[1]:companionGardenReply(bird,choice)[1])}</p></section>`;
  }
  function renderGladeReturn(child,moment){
    if(moment.soloGlade)return renderSoloGladeReturn(child,moment);
    const parent=gladeHomeParent(world,moment),{choice,pose,answer}=moment;
    const portrait=(bird,gesture)=>`<span data-glade-home-bird="${escape(bird.id)}" data-glade-home-pose="${gesture}" class="game-mini-bird" aria-hidden="true" style="width:48px">${birdSvg(bird.color,bird.stage,gesture)}</span>`;
    const [ownPose,ownLine]=companionHomeReply(parent,choice);
    const reply=answer?portrait(parent,answer==='copy'?pose:ownPose)+
      ` 親の ${escape(parent.name)}は、${answer==='copy'?'おなじ しぐさを かえした。':escape(ownLine)}`:'';
    const option=(id,label)=>`<button type="button" data-glade-home-answer="${id}" aria-pressed="${answer===id}" style="min-height:44px;white-space:normal">${label}</button>`;
    return `<section class="game-reply" aria-label="おにわの つづき" data-glade-home="${escape(child.id)}" data-glade-view="${fieldViewRequest}" data-glade-choice="${choice}" style="overflow-wrap:anywhere"><p><strong>${choice==='listen'?'葉の おと':'えだの ひかり'}</strong><br>${companionClues[choice]}</p><p>${portrait(child,pose)} 子の ${escape(child.name)}が、にわの しぐさを 見せたよ。</p><div class="game-talk-choices" role="group" aria-label="親は どう こたえる？">${option('copy','おなじ しぐさ')}${option('own','親の しぐさ')}</div>${reply?`<p data-glade-home-result="${answer}" tabindex="-1" role="status">${reply}</p>`:''}</section>`;
  }
  function pairGuideHomeBirds(w,moment){
    if(!moment||w.worldId!==moment.worldId||w.field.place!=='home'||w.encounters.garden.open||
      w.encounters.raptor.active||w.encounters.garden.visits[moment.place]!==moment.visits)return null;
    const pair=[moment.leadId,moment.peerId].map(id=>findBird(w,id));
    return pair.every(bird=>companionReady(w,bird))?pair:null;
  }
  function pairGuideReturnFor(bird){
    return pairGuideReturn?.leadId===bird?.id&&panel==='garden'&&pairGuideHomeBirds(world,pairGuideReturn)?pairGuideReturn:null;
  }
  // The woodland duet keeps the two observed poses, not an assumed common pose.
  // These roles and replies are presentation-only, never bird actions or save fields.
  function pairGladeHomeReady(bird){
    return bird.needs.energy>=40&&bird.needs.food>=40&&bird.action.kind!=='nest';
  }
  function pairGladeHomeScene(moment,pair){
    const starter=pair.find(bird=>bird.id===moment.starterId)??pair[0];
    const responder=pair.find(bird=>bird!==starter);
    const poses=new Map([[pair[0].id,moment.pose],[pair[1].id,moment.peerPose]]);
    const canStart=pairGladeHomeReady(starter),canCopy=canStart&&pairGladeHomeReady(responder);
    return {starter,responder,poses,canStart,canCopy};
  }
  function renderPairGladeHome(moment,pair){
    const {choice}=moment;
    const {starter,responder,poses,canStart,canCopy}=pairGladeHomeScene(moment,pair);
    const answer=canStart&&(moment.answer!=='copy'||canCopy)?moment.answer:null;
    const clue=choice==='listen'?'ゆれる はっぱ':'えだの ひかり';
    const tile=bird=>{
      const first=bird===starter,ready=pairGladeHomeReady(bird);
      const role=first?'さきに':'あとから';
      const [pose,line]=!ready?['rest','いまは ひとやすみ。']:first?[poses.get(bird.id),'にわの しぐさを 見せたよ。']:
        answer==='copy'?[poses.get(starter.id),'おなじ しぐさを かえしたよ。']:
        answer==='watch'?companionHomeReply(responder,choice):[poses.get(bird.id),''];
      return `<div data-pair-home-bird="${escape(bird.id)}" data-pair-home-pose="${escape(pose)}" style="min-width:0;text-align:center"><span class="game-mini-bird" aria-hidden="true" style="display:block;width:48px;margin:.15rem auto">${birdSvg(bird.color,bird.stage,pose)}</span><button type="button" data-pair-home-starter-choice="${escape(bird.id)}" aria-pressed="${first}" ${ready?'':'disabled'} style="min-height:44px;max-width:100%;white-space:normal"><small>${role}</small><br><strong>${diaryDiscoveryBirdLabel(bird,world.birds)}</strong>から</button>${line?`<p style="margin:.2rem 0">${escape(line)}</p>`:''}</div>`;
    };
    const option=(id,label,enabled)=>`<button type="button" data-pair-home-answer="${id}" data-pair-home-answer-starter="${escape(starter.id)}" aria-pressed="${answer===id}" ${enabled?'':'disabled'} style="min-height:44px;min-width:0;white-space:normal">${label}</button>`;
    return `<section class="game-reply" data-pair-home="${escape(pair[0].id)}" data-pair-home-view="${fieldViewRequest}" data-pair-home-choice="${choice}" data-pair-home-key="${escape(moment.key)}" data-pair-home-starter="${escape(starter.id)}" aria-label="ふたりの にわの つづき" style="overflow-wrap:anywhere"><p><strong>さっきの ${clue}</strong> ・ どっちから？</p><div class="game-talk-choices" role="group" aria-label="どう こたえる？" style="grid-template-columns:repeat(2,minmax(0,1fr))">${option('copy','まねする',canCopy)}${option('watch','そっと みる',canStart)}</div><div data-pair-home-result="${answer||''}" tabindex="-1" ${answer?'role="status"':''} style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.45rem;margin-top:.4rem">${pair.map(tile).join('')}</div></section>`;
  }
  function renderPairGuideReturn(moment){
    const [lead,peer]=pairGuideHomeBirds(world,moment);
    if(moment.place==='komorebi')return renderPairGladeHome(moment,[lead,peer]);
    const {choice,pose,answer}=moment;
    const glade=moment.place==='komorebi';
    const clue=glade?choice==='listen'?'ゆれる はっぱ':'えだの ひかり':companionWaterScenes[choice];
    const rested=peer.needs.energy>=40&&peer.action.kind!=='nest';
    const copied=answer==='copy'&&rested;
    const reply=copied?[pose,'おなじ しぐさを かえしたよ。']:glade?companionHomeReply(peer,choice):gentleHomeReply(peer,'wait');
    const tile=(bird,role,gesture,line)=>`<div data-pair-home-bird="${escape(bird.id)}" data-pair-home-pose="${gesture}" style="min-width:0;text-align:center"><span class="game-mini-bird" aria-hidden="true" style="display:block;width:48px;margin:.15rem auto">${birdSvg(bird.color,bird.stage,gesture)}</span><small>${role}</small><br><strong>${diaryDiscoveryBirdLabel(bird,world.birds)}</strong>${line?`<p style="margin:.2rem 0">${escape(line)}</p>`:''}</div>`;
    const option=(id,label)=>`<button type="button" data-pair-home-answer="${id}" aria-pressed="${answer===id}" style="min-height:44px;min-width:0;white-space:normal">${label}</button>`;
    return `<section class="game-reply" data-pair-home="${escape(lead.id)}" data-pair-home-view="${fieldViewRequest}" data-pair-home-choice="${choice}" aria-label="ふたりの にわの つづき" style="overflow-wrap:anywhere"><p><strong>さっきの ${clue}</strong></p><div class="game-talk-choices" role="group" aria-label="どう こたえる？" style="grid-template-columns:repeat(2,minmax(0,1fr))">${option('copy','まねする')}${option('watch','そっと みる')}</div><div data-pair-home-result="${answer||''}" tabindex="-1" ${answer?'role="status"':''} style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.45rem;margin-top:.4rem">${tile(lead,'あんない',pose,'にわの しぐさを 見せたよ。')}${tile(peer,'いっしょ',answer?reply[0]:'left',answer?reply[1]:'')}</div></section>`;
  }
  let toyLooks={worldId:null,itemId:null,birds:new Map()};
  let carePracticeStep=null;
  let guideWorldId=world.worldId,firstGuide=createFirstCareGuide({storage:guideStorage,worldId:guideWorldId,newSave});
  function firstCareText(inSheet){
    if(panel!=='garden'||world.field.place!=='home'||sheetOpen!==inSheet||(!inSheet&&welcomeViewKey()))return '';
    const bird=getProtagonistBird(world);
    if(!bird||!isAlive(world,bird)||(inSheet&&selected!==bird.id))return '';
    return firstCareGuideMarkup({step:firstGuide.step,name:bird.name||'この子',sheetOpen:inSheet,
      portrait:()=>birdVignette(bird),
      food:getFullness(world,bird.id)<100,signal:inSheet&&firstCareLead(bird)});
  }
  function firstCareLead(bird,choice=firstCareExchange?.choice??null){
    const exchange=firstCareExchange;
    if(exchange?.view!==fieldViewRequest||!sheetOpen||panel!=='garden'||selected!==bird?.id)return null;
    const signal=firstCarePlaySignal(world,bird,exchange,choice);
    return signal&&{...signal,view:exchange.view};
  }
  function firstCareEarned(birdId,kind){
    if(!sheetOpen||panel!=='garden'||world.field.place!=='home'||birdId!==getProtagonistId(world))return;
    const wasCare=firstGuide.step==='care';
    firstGuide.complete();
    if(wasCare&&firstGuide.step==='done'&&store.mode!=='memory'){
      firstCareExchange={worldId:world.worldId,view:fieldViewRequest,birdId,kind,playing:false};
    }
  }
  const gardenAnalytics=createGardenAnalytics();
  selected=getProtagonistId(world);
  if(world.encounters.raptor?.active)panel='outdoors';
  else if(world.guestFriendships?.active){
    const visiting=world.guestFriendships.active.birdId;
    if(world.birds.some(b=>b.id===visiting&&b.home==='resident'&&isAlive(world,b)))selected=visiting;
    panel='friends';
  }
  // Unsaved local text belongs to an immutable bird in one world. A background
  // refresh must not replace it just because the submit button took focus.
  // A peer update may finish between pointerdown and click. Keep the live
  // form/button nodes in place until the user's activation is complete.
  let refreshPending=false, releaseTimer;
  const pressedPointers=new Set();
  const formFocused=()=>{
    const focus=document.activeElement;
    if(!root.contains(focus))return false;
    if(panel==='roster'&&focus.id==='game-roster-search')return true;
    const field=focus?.closest('form[data-game-form]')?.querySelector('input[data-game-draft-bird]');
    // A completed Save button may retain keyboard focus. Do not freeze the
    // self-running scene after its draft has been committed.
    return !!field&&(focus===field||drafts.get(`${field.dataset.gameDraftWorld}:${field.dataset.gameDraftBird}`)?.[field.id]!==undefined);
  };
  const interactionActive=()=>pressedPointers.size>0||formFocused();
  let birdSwipe=null,careRub=null,suppressSwipeClickUntil=0,familyZoom=1,familyZoomManual=false;
  let homePan=null,homePointer=null,homePanWorld=null,homeSuppress=0;
  const cameraRoomSelector='.game-room:is([data-field="home"],[data-field="friend"][data-friend-camera])';
  const cameraScene=(cage=world.field.place==='friend'?friendCage(world,world.field.hostId):null)=>
    world.field.place==='home'?world.worldId+':home':cage?world.worldId+':friend:'+world.field.hostId:null;
  const activeHome=()=>!sheetOpen&&panel==='garden'&&!!cameraScene();
  const currentHomeRoom=()=>root.querySelector('.game-main '+cameraRoomSelector);
  const homeKind=()=>globalThis.matchMedia?.('(max-width: 600px)').matches?'tall':'wide';
  function liveHomeCamera(offset){
    const room=currentHomeRoom();if(!room||!activeHome())return;
    const camera=roomGeometry(homeKind(),true),max=camera.planeWidth-camera.width;
    homePan=offset==null||max<=0?null:Math.min(1,Math.max(0,offset/max));
    homePanWorld=cameraScene();
    room.style.setProperty('--home-camera-delta',`${homeCropOffset(camera,homePan)-camera.left}px`);
    const reset=root.querySelector('[data-home-camera-reset]');if(reset){reset.hidden=homePan==null;reset.dataset.current=String(homePan!=null);}
  }
  // After a touch pan, a browser can omit the compatibility click for the
  // next tap. Reset on a confirmed single touch; keep native keyboard/mouse.
  let resetTouch=null;
  const currentHomeReset=button=>world.field.place==='home'&&activeHome()&&
    button?.isConnected&&!button.hidden&&button===root.querySelector('[data-home-camera-reset]');
  const resetTouchDistance=(t,start)=>Math.hypot(t.clientX-start.x,t.clientY-start.y);
  function startResetTouch(ev){
    resetTouch=null;
    const button=ev.target.closest?.('[data-home-camera-reset]');
    if(ev.touches.length!==1||!currentHomeReset(button))return;
    const t=ev.touches[0];resetTouch={button,scene:cameraScene(),id:t.identifier,x:t.clientX,y:t.clientY};
  }
  function moveResetTouch(ev){
    const t=ev.touches[0];
    if(resetTouch&&(ev.touches.length!==1||t.identifier!==resetTouch.id||resetTouchDistance(t,resetTouch)>10))resetTouch=null;
  }
  function cancelResetTouch(){resetTouch=null;}
  function endResetTouch(ev){
    const start=resetTouch;cancelResetTouch();
    if(!start||!currentHomeReset(start.button)||start.scene!==cameraScene()||ev.touches.length||ev.changedTouches.length!==1||!ev.cancelable)return;
    const t=ev.changedTouches[0],hit=root.ownerDocument.elementFromPoint(t.clientX,t.clientY);
    if(t.identifier!==start.id||resetTouchDistance(t,start)>10||!start.button.contains(hit))return;
    ev.preventDefault();noteInteraction();liveHomeCamera(null);placeReadableRailControls(root.querySelector('.game-main'));placeFirstCareGuide(root.querySelector('.game-main'));placeGemDrops();
  }
  const resetTouchBindings=[['touchstart',startResetTouch,{passive:true}],['touchmove',moveResetTouch,{passive:true}],
    ['touchend',endResetTouch,{passive:false}],['touchcancel',cancelResetTouch,{passive:true}]];
  function moveHomeCamera(ev){
    const g=homePointer;if(!g||g.id!==ev.pointerId)return;
    if(!g.room.isConnected||!activeHome()||g.scene!==cameraScene()){homePointer=null;return;}
    const dx=ev.clientX-g.x,dy=ev.clientY-g.y;
    if(!g.drag&&Math.abs(dy)>9&&Math.abs(dy)>=Math.abs(dx))g.vertical=true;
    if(g.vertical||!g.drag&&Math.abs(dx)<10)return;
    if(!g.drag){g.drag=true;try{g.room.setPointerCapture?.(ev.pointerId);}catch{}}
    if(ev.cancelable)ev.preventDefault();liveHomeCamera(g.start-dx);
  }
  function preventHomeNativeDrag(ev){if(activeHome()&&ev.target.closest?.(cameraRoomSelector))ev.preventDefault();}
  function clearCareRub(){const rub=careRub;careRub=null;rub?.target.removeAttribute('data-rubbing');if(rub?.target.hasPointerCapture?.(rub.id))try{rub.target.releasePointerCapture(rub.id);}catch{}}
  // The illustration stays in its original hit box, even while leaning.
  function insideCareBird(target,x,y,follow=false){
    const sprite=target.querySelector('.game-sprite')||target,box=sprite.getBoundingClientRect();
    const inside=x>=box.left&&x<=box.right&&y>=box.top&&y<=box.bottom;
    if(follow&&inside&&target.dataset.careLife==='on'&&sprite.classList.contains('game-care-illustration')){
      const fraction=(x-box.left)/box.width,side=fraction<.43?'left':fraction>.62?'right':'near';
      if(sprite.dataset.look!==side)sprite.dataset.look=side;
    }
    return inside;
  }
  const careRubCurrent=rub=>alive&&rub.target.isConnected&&!rub.target.disabled&&rub.worldId===world.worldId&&rub.birdId===selected&&rub.generation===careGeneration&&sheetOpen;
  function moveCareRub(ev){
    const rub=careRub;
    if(!rub&&sheetOpen&&ev.pointerType==='mouse'&&!ev.buttons){
      const target=ev.target.closest?.('[data-care-life="on"]:enabled');
      if(target&&root.contains(target))insideCareBird(target,ev.clientX,ev.clientY,true);
    }
    if(!rub||ev.pointerId!==rub.id)return;
    if(!careRubCurrent(rub)){clearCareRub();return;}
    const inside=insideCareBird(rub.target,ev.clientX,ev.clientY,true);
    // Re-entry cannot count a large jump across the blank area. Sparse events
    // still count real travel, so slow devices do not depend on frame count.
    if(inside&&rub.inside)rub.distance+=Math.min(96,Math.hypot(ev.clientX-rub.x,ev.clientY-rub.y));
    else rub.distance=0;
    rub.x=ev.clientX;rub.y=ev.clientY;rub.inside=inside;
    if(inside){ev.preventDefault();rub.target.dataset.rubbing=rub.distance>=48?'ready':'active';}
    else rub.target.removeAttribute('data-rubbing');
  }
  function lostCareRub(ev){if(careRub?.id===ev.pointerId)clearCareRub();}
  function blurCareRub(){cancelResetTouch();clearCareRub();pressedPointers.clear();birdSwipe=null;homePointer=null;}
  function careRubKey(ev){if(ev.target.closest?.('[data-care-rub]')&&['Enter',' '].includes(ev.key)&&ev.repeat)ev.preventDefault();}

  const pointerStart=ev=>{
    if(!pressedPointers.size)homeSuppress=0;
    pressedPointers.add(ev.pointerId);
    const surface=ev.target.closest?.('.game-profile,.game-bird-sheet,.game-bird-carousel');
    if(pressedPointers.size!==1){birdSwipe=null;homePointer=null;clearCareRub();return;}
    const target=ev.target.closest?.('[data-care-rub]');
    if(target&&root.contains(target)&&!target.disabled&&sheetOpen&&ev.isPrimary!==false&&(ev.button===undefined||ev.button===0)&&!pendingCareIntent&&insideCareBird(target,ev.clientX,ev.clientY,true)){
      ev.preventDefault();birdSwipe=null;target.focus({preventScroll:true});
      careRub={target,id:ev.pointerId,x:ev.clientX,y:ev.clientY,distance:0,inside:true,worldId:world.worldId,birdId:selected,generation:careGeneration};
      target.dataset.rubbing='active';try{target.setPointerCapture?.(ev.pointerId);}catch{}return;
    }
    const homeRoom=ev.target.closest?.(cameraRoomSelector);
    if(homeRoom&&activeHome()&&ev.isPrimary!==false&&(ev.button===undefined||ev.button===0)&&
       !ev.target.closest('input,select,textarea,a,summary,label,button:not([data-game-scene-select]):not([data-cage-guest])')){
      const camera=roomGeometry(homeKind(),true),scene=cameraScene();
      if(camera.planeWidth-camera.width>1)homePointer={id:ev.pointerId,scene,room:homeRoom,x:ev.clientX,y:ev.clientY,start:homeCropOffset(camera,homePanWorld===scene?homePan:null),drag:false};
    }
    if(surface&&!ev.target.closest('button,input,select,textarea,a,summary,label')&&(ev.button===undefined||ev.button===0))birdSwipe={id:ev.pointerId,x:ev.clientX,y:ev.clientY,at:Date.now(),worldId:world.worldId,birdId:selected,surface};
  };
  const pointerEnd=ev=>{
    pressedPointers.delete(ev.pointerId);
    const cameraMoved=homePointer?.id===ev.pointerId&&homePointer.drag;
    if(homePointer?.id===ev.pointerId){
      if(ev.type==='pointerup'&&homePointer.drag)moveHomeCamera(ev);
      if(homePointer?.drag||homePointer?.vertical)homeSuppress=Date.now()+350;homePointer=null;
    }
    const rub=careRub;if(rub?.id===ev.pointerId){
      const complete=ev.type==='pointerup'&&rub.distance>=48&&rub.inside&&insideCareBird(rub.target,ev.clientX,ev.clientY)&&careRubCurrent(rub);
      clearCareRub();if(complete)void careAction(rub.target);
    }
    const swipe=birdSwipe;if(swipe?.id===ev.pointerId){birdSwipe=null;const dx=ev.clientX-swipe.x,dy=ev.clientY-swipe.y;if(ev.type!=='pointercancel'&&swipe.surface.isConnected&&swipe.worldId===world.worldId&&swipe.birdId===selected&&Date.now()-swipe.at<1200&&Math.abs(dx)>=55&&Math.abs(dx)>Math.abs(dy)*1.6){suppressSwipeClickUntil=Date.now()+400;switchBird(dx<0?1:-1);}}
    clearTimeout(releaseTimer);
    // Native click/form submission follows pointerup; never replace its target
    // in the pointerup handler itself. Cancellation uses the same safe flush.
    releaseTimer=setTimeout(()=>{if(alive&&refreshPending&&!busy&&!interactionActive())render();else if(alive){if(cameraMoved){placeReadableRailControls(root.querySelector('.game-main'));placeFirstCareGuide(root.querySelector('.game-main'));placeGemDrops();}syncFriendshipMovieOffer();}},0);
  };
  let encounterRoot=null,encounterController=null,encounterMode=null;
  let relationshipPage=0,relationshipFocusKey='';
  const drafts = new Map(), nameSuggestionOrigins=new Map();
  const draftKey = (birdId = selected) => `${world.worldId}:${birdId}`;
  function rememberDraft(ev) {
    const input = ev.target;
    if(input.id==='game-roster-search'&&panel==='roster'&&root.contains(input)){rosterQuery=input.value;applyRosterFilter();return;}
    if (!['game-name','game-words'].includes(input.id) || !root.contains(input)) return;
    const key = draftKey(), current = drafts.get(key) || {};
    current[input.id] = input.value;
    drafts.set(key,current);
  }
  let pagePresent=true;
  const poseClock=createPoseClock(),reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'),poseLayout=globalThis.matchMedia?.('(max-width: 600px)'),compactLayout=globalThis.matchMedia?.('(max-height: 500px)');
  const poseEnabled=()=>alive&&pagePresent&&root.isConnected&&panel==='garden'&&!document.hidden&&!document.body.dataset.gameViewBlocked&&world.settings.motion&&!world.paused&&document.documentElement.dataset.motion!=='off'&&!reducedMotion?.matches;
  const syncAtmosphereMotion=()=>{const room=root.querySelector('.game-room');if(room)room.dataset.atmosphereMotion=String(poseEnabled()&&homeAtmosphere(world,{selectedId:selected,panel,error:!!error,memory:store.mode==='memory',ending:!!endingPlayer?.active()}).visible);};
  // Avoid detached eyelids if the original WebP is late or unavailable.
  function careArtLoaded(event){
    const image=event.target;
    if(image.naturalWidth&&image.parentElement?.classList.contains('game-care-illustration'))image.parentElement.dataset.artReady='true';
    if(image.naturalWidth&&image.closest?.('[data-room-art]')&&!poseEnabled())updatePoses(true);
  }
  const careLife=()=>poseEnabled()&&world.field.place==='home'&&!error?'on':'off';
  function syncCareLife(){
    const portrait=sheetOpen&&root.querySelector('[data-care-life]');
    if(!portrait)return;
    const state=careLife();
    if(portrait.dataset.careLife!==state)portrait.dataset.careLife=state;
  }
  const suspendAtmosphere=()=>{pagePresent=false;homeBoat=null;syncCareLife();poseClock.hold();const room=root.querySelector('.game-room');if(room)room.dataset.atmosphereMotion='false';};
  const holdPoses=()=>{poseClock.hold();syncAtmosphereMotion();syncCareLife();if(document.hidden||document.body.dataset.gameViewBlocked)cancelCareEffects();};
  let interruptedLadderBird=null;
  const observeGameView=()=>{
    const blocked=document.body.dataset.gameViewBlocked;
    if(blocked==='orientation'&&sheetOpen&&homeLadder)interruptedLadderBird=selected;
    holdPoses();
    if(blocked)return;
    const interrupted=interruptedLadderBird;
    interruptedLadderBird=null;
    if(interrupted&&sheetOpen&&interrupted===selected&&!homeLadder){
      // The old controls belong to a canceled turn, even before the next poll.
      if(root.querySelector('[data-ladder-play]'))render();
      const entry=root.querySelector('[data-home-ladder-action="open"]');
      if(entry){entry.focus({preventScroll:true});entry.scrollIntoView({block:'nearest',behavior:'instant'});}
    }
    if(sheetOpen&&!homeBoat&&root.querySelector('[data-boat-play=home]')){render();focusBoat('close');}
    if(sheetOpen&&!homeDew&&root.querySelector('[data-dew-play=home]')){
      render();
      root.querySelector('[data-dew-action=open]')?.focus();
    }
    updatePoses(true);
  };
  const mealAnchorAttribute=()=>homeKind()==='tall'?'data-tall-anchor':'data-anchor';
  const mealAnchor=node=>node?.getAttribute(mealAnchorAttribute())==='home-meal-contact';
  const sharedMeal=room=>{
    const birds=room?.querySelectorAll('.game-room-bird:not(.game-nestling)');
    return birds?.length>1?[...birds].find(mealAnchor)?.dataset.birdId:null;
  };
  const mealWaiting=node=>node?.dataset.action==='eat'&&!node.classList.contains('game-nestling')&&!mealAnchor(node)&&!!node.closest('.game-room')?.querySelector('['+mealAnchorAttribute()+'="home-meal-contact"]');
  const poseFor=(bird,positions,birds,groundedMeal=positions.get(bird.id)?.id==='home-meal-contact',waitingMeal=bird.action?.kind==='eat'&&!['egg','chick'].includes(bird.stage)&&!groundedMeal&&[...positions.values()].some(p=>p.id==='home-meal-contact'))=>{
    const response=homeResponsePose(currentHomeResponse(),bird);
    if(response)return response;
    const pose=homeIdlePose(world,bird,poseClock.elapsed,homeAtmosphere(world,{selectedId:selected,panel,error:!!error,memory:store.mode==='memory',ending:!!endingPlayer?.active()}).visible,{positions,birds})||birdPose(bird,{worldId:world.worldId,elapsed:poseClock.elapsed,positions,birds});
    // The mounted feeder sits to the left of its feeding contact. Keep the
    // existing native peck and left-facing frames, never mirror the artwork.
    if(waitingMeal&&pose==='peck')return 'rest';
    return groundedMeal?(bird.stage==='juvenile'&&pose==='left'?'right':bird.stage==='adult'&&pose==='right'?'left':pose):pose;
  };
  // Even an idle gesture must not show the birds that yielded the single
  // feeder pecking bare wood. Their real completed meal remains unchanged.
  const canObserveRoom=(room,node)=>node&&room?.dataset.field==='home'&&panel==='garden'&&!sheetOpen&&!fieldPending&&!error&&
    !document.hidden&&!document.body.dataset.gameViewBlocked&&!currentHomeResponse()&&!endingPlayer?.active()&&
    !root.querySelector('dialog[open],.game-secondary-menu[open],.game-main>.game-welcome:not([data-welcome-no-space]),.game-main>.game-first-care:not([data-guide-no-space])');
  const roomArtLook=(room,node,birdBox)=>{
    if(!roomArt||!canObserveRoom(room,node))return null;
    const frame=room.querySelector('[data-room-art]'),image=frame?.querySelector('img'),view=root.querySelector('.game-main')?.getBoundingClientRect();
    if(!image?.complete||!image.naturalWidth||!view)return null;
    const w=root.ownerDocument.defaultView;
    const clip={left:Math.max(0,view.left),right:Math.min(w.innerWidth,view.right),top:Math.max(0,view.top),bottom:Math.min(w.innerHeight,view.bottom)};
    return homeArtGaze(world,findBird(world,node.dataset.birdId),roomArt.theme,birdBox,frame.getBoundingClientRect(),clip,roomArt.memory);
  };
  function artLookStates(){
    const frameId=roomArt?.id??null;
    if(artLooks.worldId!==world.worldId||artLooks.frameId!==frameId){
      artLooks={worldId:world.worldId,frameId,birds:new Map()};
    }
    return artLooks.birds;
  }
  function toyLookStates(){
    const itemId=placedLeafGap()||world.decor?.equipped?.toy||null;
    if(toyLooks.worldId!==world.worldId||toyLooks.itemId!==itemId)toyLooks={worldId:world.worldId,itemId,birds:new Map()};
    return toyLooks.birds;
  }
  const roomToyLook=(room,node,birdBox)=>{
    if(!canObserveRoom(room,node)||toyLookStates().get(node.dataset.birdId)==='done')return null;
    const plan=homeToyInterest(world,findBird(world,node.dataset.birdId));
    const toy=room.querySelector('[data-equipped-slot="toy"]'),view=root.querySelector('.game-main')?.getBoundingClientRect();
    if(!plan||!toy||plan.choice!=='toy:'+toy.dataset.equippedItem||!view)return null;
    const rect=toy.getBoundingClientRect(),w=root.ownerDocument.defaultView;
    const visible=r=>r.right>Math.max(0,view.left)&&r.left<Math.min(w.innerWidth,view.right)&&
      r.bottom>Math.max(0,view.top)&&r.top<Math.min(w.innerHeight,view.bottom);
    if(!visible(rect)||!visible(birdBox))return null;
    const offset=(rect.left+rect.right-birdBox.left-birdBox.right)/2;
    const bird=findBird(world,node.dataset.birdId),gap=placedLeafGap();
    const tilt=gap==='near'&&offset<0&&bird&&trialResponse(world,bird,'leaf',gap)[0]==='tilt';
    return {interest:plan.interest,offset,pose:tilt?'tilt':offset<0?'left':'right'};
  };
  function syncRoomInterest(){
    if(panel==='garden'&&world.field.place==='home'&&!sheetOpen){
      const states=toyLookStates();
      for(const node of root.querySelectorAll('.game-room-bird:is([data-home-toy-look],[data-home-toy-interest])')){
        const id=node.dataset.birdId;
        if(!states.has(id))states.set(id,'noticed');
      }
    }
    if(roomArt&&panel==='garden'&&world.field.place==='home'&&!sheetOpen){
      const states=artLookStates();
      for(const node of root.querySelectorAll('.game-room-bird:is([data-home-art-look],[data-home-autonomy="gaze"]:not([data-home-toy-interest]))')){
        const id=node.dataset.birdId;
        if(!states.has(id))states.set(id,'noticed');
      }
    }
    const caption=root.querySelector('.game-main>.game-scene-caption>span'),bird=findBird(world,selected);
    if(!caption||!bird||bird.action.kind!=='rest')return;
    const node=root.querySelector('.game-room-bird[data-bird-id="'+bird.id+'"]');
    const toy=node?.dataset.homeToyLook||node?.dataset.homeToyInterest;
    const art=node?.dataset.homeArtLook||node?.dataset.homeAutonomy==='gaze'&&!toy;
    if(!sheetOpen&&(art||toy)&&!signalLead?.companion&&!signalLead?.water)signalLead=null;
    const remembered=signalLead?.memoryId&&signalLead.birdId===bird.id&&
      signalLead.worldId===world.worldId&&signalLead.revision===world.revision&&
      !playedMemorySignals.has(signalLead.memoryId)&&canObserveRoom(node?.closest('.game-room'),node);
    const water=waterReturnFor(bird);
    const knock=!art&&tapToys[world.decor.equipped.toy]&&toyLookStates().get(bird.id)==='noticed'&&
      !sheetOpen&&canObserveRoom(node?.closest('.game-room'),node)&&homeToyInterest(world,bird);
    const line=(water?waterReturnLine(water):null)||node?.dataset.homeSignal||(remembered?signalLead.line:null)|| (art?'えを 見てるよ':knock?'コツン！ さわってみて':toy==='approach'?'おもちゃが きになるみたい':toy==='watch'?'おもちゃを そっと見てるよ':null);
    if(!line&&!caption.dataset.roomInterest)return;
    const changed=caption.textContent!==(line||ACTIONS.rest);
    if(changed)caption.textContent=line||ACTIONS.rest;
    if(line)caption.dataset.roomInterest='true';else delete caption.dataset.roomInterest;
    // Only the bubble changed. Do not replay notices, discovery or pose updates.
    if(changed&&panel==='garden'&&world.field.place==='home'&&!sheetOpen){
      const bubble=caption.parentElement,main=bubble?.parentElement;
      if(main&&!main.querySelector(':scope > .game-welcome'))placeSpeechBubble(main,bubble);
    }
  }
  const presentedPose=(bird,positions,birds,node,animationPose)=>{
    const waiting=mealWaiting(node);
    if(node){
      delete node.dataset.homeArtLook;delete node.dataset.homeToyLook;delete node.dataset.homeSignal;
      const room=node.closest('.game-room');
      const water=waterReturnFor(bird);
      if(water&&!sheetOpen&&!waiting&&!animationPose&&canObserveRoom(room,node))return water.pose;
      let lead=null;
      if(bird.id===selected&&!animationPose&&!node.dataset.homeAutonomy&&!waiting&&
         (!poseEnabled()||poseClock.elapsed%14000>=3800&&poseClock.elapsed%14000<7200)&&canObserveRoom(room,node)){
        const box=node.getBoundingClientRect(),view=root.querySelector('.game-main')?.getBoundingClientRect();
        if(view&&box.width>0&&box.height>0&&box.left<view.right&&box.right>view.left&&box.top<view.bottom&&box.bottom>view.top)
          lead=roomSignal(bird);
      }
      // A chosen bird's remembered gesture speaks before a passing glance
      // at furniture. Ongoing room animations still have their own turn.
      if(lead?.companion||lead?.water){
        signalLead=lead;node.dataset.homeSignal=lead.line;
        return lead.pose;
      }
      // Keep the direction and the choice readable when movement is off.
      if(!animationPose&&!poseEnabled()&&!waiting){
        const box=node.getBoundingClientRect();
        const look=roomArtLook(room,node,box);
        if(look){node.dataset.homeArtLook=look.pose;return look.pose;}
        const toy=roomToyLook(room,node,box);
        if(toy){node.dataset.homeToyLook=toy.interest;return toy.pose;}
      }
      // Let the toy or picture finish first. A short look in the existing
      // idle cycle is enough to invite a reply, with no deadline to answer.
      if(lead){
        signalLead=lead;node.dataset.homeSignal=lead.line;
        return lead.pose;
      }
    }
    return animationPose?(waiting&&animationPose==='peck'?'rest':animationPose):poseFor(bird,positions,birds,mealAnchor(node),waiting);
  };
  const homeAutonomy=createHomeAutonomy(root,{
    allowed:()=>poseEnabled()&&world.field.place==='home'&&!sheetOpen&&!fieldPending&&!error&&!currentHomeResponse()&&!endingPlayer?.active()&&!root.querySelector('dialog[open],.game-secondary-menu[open]'),
    inputHeld:()=>!!homePointer||interactionActive(),
    cameraDragging:()=>!!homePointer?.drag,
    artLook:roomArtLook,
    toyLook:(room,node,box)=>toyLookStates().has(node.dataset.birdId)?null:roomToyLook(room,node,box),
    paintPose:(node,pose)=>{
      const b=findBird(world,node.dataset.birdId);if(!b)return;
      const birds=fieldBirds(world),positions=fieldPositions(birds,homeKind(),'home');
      refreshPoseSubtrees({ownerDocument:document,querySelectorAll:()=>[node]},[b],()=>presentedPose(b,positions,birds,node,pose),birdSvg);
      syncRoomInterest();
    },
    furnitureDirection:(room,node,bird)=>{
      const plan=homeToyChoice(world,findBird(world,node.dataset.birdId));
      const toy=room.querySelector('[data-equipped-slot="toy"]'),rect=toy?.getBoundingClientRect();
      const view=root.querySelector('.game-main')?.getBoundingClientRect();
      if(!rect||!view||rect.right<=view.left||rect.left>=view.right||rect.bottom<=view.top||rect.top>=view.bottom)return null;
      return homeToyDirection(plan,bird,rect,node.dataset.action);
    },
    contacts:(room,node,bird)=>{
      // Transfer the approved contact coordinates into the room's display
      // plane, including the current crop. Keep compact layouts on one row.
      // A grounded meal already has a real rim contact; it may peck
      // without hopping back to a perch or drifting off the food.
      if(mealAnchor(node)||mealWaiting(node))return [];
      const tall=homeKind()==='tall',g=roomGeometry(homeKind(),true),r=room.getBoundingClientRect();
      const x=bird.left+bird.width*SPRITE_CONTACT.x,y=bird.top+bird.height*SPRITE_CONTACT.y;
      const xy=(fx,fy)=>({dx:r.left+(g.left+g.width*fx)*r.width/g.planeWidth-x,dy:r.top+r.height*fy-y});
      const peers=[...room.querySelectorAll('.game-room-bird:not(.game-nestling)')];
      const rows=compactLayout?.matches||peers.length>12||(room.dataset.portraitPacking&&room.dataset.portraitPacking!=='normal'&&room.dataset.homeCrowded==='true')?[]:[tall?.371:.379,tall?.552:.581,.79];
      const row=rows.find(fy=>Math.abs(xy(.5,fy).dy)<4);
      if(row==null)return [];
      return rows.flatMap(fy=>{
        const xs=fy===.79?[.21,.31,.40,.50,.59,.70,.80]:
          fy===rows[0]?[.20,.30,.40,.50,.60,.69,.78]:
          tall?[.22,.30,.39,.47,.56,.65,.73]:[.29,.36,.435,.50,.58,.65,.725];
        const seats=xs.flatMap((fx,i)=>i===xs.length-1?[fx]:[fx,(fx+xs[i+1])/2]);
        return seats.map(fx=>xy(fx,fy));
      });
    }
  });
  let previousPoseMotion=false;
  function updatePoses(force=false){
    const motion=poseEnabled(),stopped=previousPoseMotion&&!motion;
    // A forced pass can run during the media transition. Let the normal
    // pass also see that stop, when layout has settled.
    if(!force||motion)previousPoseMotion=motion;
    syncAtmosphereMotion();poseClock.advance(motion);
    if(stopped)homeAutonomy.resetActive();
    // Media events may be coalesced. Reconcile the open portrait on the
    // existing pose pass, including both the first stop and the restart.
    if(sheetOpen)syncCareLife();
    // A moving bird can stop itself before the media change is delivered.
    // The existing pose pass must still settle the other birds once.
    if((!force&&!motion&&!stopped)||!alive||!root.isConnected||panel!=='garden')return;
    const allBirds=fieldBirds(world),birds=compactLayout?.matches?[allBirds.find(b=>b.id===selected)||allBirds[0]].filter(Boolean):allBirds,kind=poseLayout?.matches?'tall':'wide',cage=world.field.place==='friend'?friendCage(world,world.field.hostId):null,positions=cage?friendCagePositions(birds,cage):fieldPositions(birds,kind,world.field.place);
    refreshPoseSubtrees(root,birds,bird=>{const node=root.querySelector('.game-room-bird[data-bird-id=\"'+bird.id+'\"]');return presentedPose(bird,positions,birds,node,homeAutonomy.pose(node));},birdSvg);
    homeAutonomy.tick();syncRoomInterest();
  }
  const reframePoses=()=>updatePoses(true);
  const changeReducedMotion=()=>{
    holdPoses();
    updatePoses(true);
  };
  const reframeCompact=()=>{if(alive&&panel!=='outdoors')render();};
  const audio = audioFactory();
  let lastInteractionAt=Date.now();
  const noteInteraction=()=>{lastInteractionAt=Date.now();};
  let careGeneration=0, soundRequest=0, soundChoice=null, careFeedback=null, careGesture=null, gestureTimer;
  let homeResponse=null,homeResponseTimer;
  // Once per visit. No new save fields, storage writes, timers or rewards.
  let perchWorld=null;
  function clearHomeResponse(){
    clearTimeout(homeResponseTimer);const previous=homeResponse;homeResponse=null;
    if(!previous)return;
    for(const node of root.querySelectorAll('[data-home-response]')){
      if(previous&&node.matches('.game-care-pet-bird')){node.querySelector('.game-finger-perch')?.remove();const b=findBird(world,node.dataset.careBirdId),sprite=node.querySelector('.game-sprite');if(b&&sprite){const t=document.createElement('template');t.innerHTML=gameCareBirdSvg(b.color,b.stage);sprite.replaceWith(t.content.firstElementChild);}}
      node.removeAttribute('data-home-response');node.removeAttribute('data-home-response-phase');
    }
    if(previous)updatePoses(true);
  }
  function currentHomeResponse(){return !error&&!document.hidden&&!document.body.dataset.gameViewBlocked&&homeResponse?.worldId===world.worldId&&homeResponse.revision===world.revision?homeResponse:null;}
  function startHomeResponse(result,options={}){
    clearHomeResponse();if(document.hidden||document.body.dataset.gameViewBlocked||error)return;
    const response=homeCareResponse(world,result,{...options,saved:store.mode!=='memory'});if(!response)return;
    const generation=careGeneration;homeResponse=response;
    const current=()=>alive&&root.isConnected&&homeResponse===response&&currentHomeResponse()===response&&generation===careGeneration;
    const finish=()=>{if(homeResponse!==response)return;clearHomeResponse();};
    if(!poseEnabled()){response.phase='settled';homeResponseTimer=setTimeout(finish,3400);return;}
    homeResponseTimer=setTimeout(()=>{
      if(!current()){finish();return;}response.phase='settled';
      // A timed pose change must not replace a disclosure or input under a tap.
      const room=root.querySelector('.game-room');if(room)room.dataset.homeResponsePhase=response.phase;
      for(const node of root.querySelectorAll('.game-care-pet-bird')){
        const b=findBird(world,node.dataset.careBirdId),pose=b&&homeResponsePose(response,b),sprite=node.querySelector('.game-sprite');
        if(pose&&sprite){const t=document.createElement('template');t.innerHTML=birdSvg(b.color,b.stage,pose);sprite.replaceWith(t.content.firstElementChild);node.dataset.homeResponse=pose;}
      }
      updatePoses(true);homeResponseTimer=setTimeout(finish,2200);
    },1200);
  }
  let pollFlight=null, pendingCareIntent=null, homeGoodbyePending=false;
  const careSoundEnabled = () => soundChoice ?? explicitSound ?? true;
  function cancelCareEffects() {
    toyStudy=null;clearPerch();clearCareRub();pendingCareIntent=null;careGeneration++;homeSwing=null;homeLadder=null;homeDew=null;homeBoat=null;homeBath=null;homeFurnitureTurn=null;noticeObservationTurn=null;artGesture=null;artReplay=null;clearCareFeedback();
  }
  function clearCareFeedback(){
    clearEncore();signalReply=null;firstCareExchange=null;memoryGarden=null;clearHomeResponse();audio.cancel();clearTimeout(gestureTimer);careGesture=null;careFeedback=null;
    root.querySelectorAll('.game-care-cheer,.game-gem-reward,.game-sheet-cheer').forEach(node=>node.remove());
    root.querySelectorAll('.game-care-rub-note').forEach(node=>{node.textContent='';});
  }
  function rejectCareFeedback(){
    clearCareFeedback();lastReply='';replyBird=null;
  }
  const latest = (w,{preserveEncore=false}={}) => {
    if(!preserveEncore&&(encoreOwner||encorePending)&&JSON.stringify(w)!==JSON.stringify(world))clearEncore();
    if(homeBoat?.choice&&(homeBoat.worldId!==w.worldId||homeBoat.choice.revision!==w.revision))homeBoat=null;
    if(homeSwing&&(homeSwing.worldId!==w.worldId||homeSwing.revision!==w.revision))homeSwing=null;
    if(homeLadder&&(homeLadder.worldId!==w.worldId||homeLadder.revision!==w.revision))homeLadder=null;
    if(homeBath&&(homeBath.worldId!==w.worldId||homeBath.revision!==w.revision))homeBath=null;
    if(homeFurnitureTurn&&(homeFurnitureTurn.worldId!==w.worldId||homeFurnitureTurn.revision!==w.revision))homeFurnitureTurn=null;
    if(homeResponse&&(homeResponse.worldId!==w.worldId||homeResponse.revision!==w.revision))clearHomeResponse();
    if(w.worldId!==world.worldId||w.revision!==world.revision){toyStudy=null;clearPerch();}
    if(noticeObservationTurn&&(w.worldId!==world.worldId||w.revision!==world.revision))noticeObservationTurn=null;
    const changedProtagonist=getProtagonistId(world)!==getProtagonistId(w),replacedWorld=world.worldId!==w.worldId;
    if(findBird(world,selected)?.name!==findBird(w,selected)?.name){lastReply='';replyBird=null;}
    if (world.worldId !== w.worldId) { playedMemorySignals.clear();friendshipMovieOffers.clear();if(!resetPending)closeResetDialog(false);sheetOpen=false;sheetReturn=null;poseClock.reset();drafts.clear();nameSuggestionOrigins.clear();previewItem=null;drawResult=null;lastReply='';replyBird=null;cancelCareEffects();soundRequest++;soundChoice=null; }
    world=w;
    if(replacedWorld){diaryFocus=null;rosterQuery='';}
    if(changedProtagonist||replacedWorld){cancelCareEffects();selected=getProtagonistId(world);sheetOpen=false;sheetReturn=null;lastReply='';replyBird=null;}
    if(adoptionDialogToken&&(adoptionDialogToken.worldId!==w.worldId||w.adoption.pending?.birdId!==adoptionDialogToken.birdId))closeAdoptionDialog(false);
    if(independenceDialogToken&&(independenceDialogToken.worldId!==w.worldId||independenceDialogToken.revision!==w.revision))closeIndependenceDialog(false);
    if(successorDialogToken&&(successorDialogToken.worldId!==w.worldId||successorDialogToken.revision!==w.revision))closeSuccessorDialog(false);
    if(!findBird(world,selected)){cancelCareEffects();selected=getProtagonistId(world);}
    audio.setEnabled(careSoundEnabled());
  };
  audio.setEnabled(careSoundEnabled());
  async function mutate(fn, success='', guard=()=>true, {bump=true,advancePaused=true,advanceCurrent=true,renderAfter=true,confirmClock=false,careIntent=null,recognizeEndings=true}={}) {
    if(!alive||!guard())return false;
    let committed=false,measurementBefore,friendshipCrossings=[];
    const expectedWorldId=world.worldId;
    busy++;error='';
    try { latest(await store.transact(w=>{if(!guard())return w;if(w.worldId!==expectedWorldId)throw new Error('別のタブで別の庭が読み込まれました。画面の更新を待ってから、もう一度選んでください。');const at=Date.now();
      if(!confirmClock&&(familyTimeHeld(w)||((document.hidden||at-w.careRules.seenAt>15000)&&crossesFamilyLifetime(w,at))))throw new Error('おうちの時計をたしかめてね。');
      if(advanceCurrent&&(!w.paused||advancePaused))advanceHomeClock(w,at,{present:!document.hidden});
      try{measurementBefore=predatorSnapshot(w);}catch{}const priorFriendshipFilms=unlockedFriendshipMovies(w),priorWorldId=w.worldId;const next=fn(w)||w;friendshipCrossings=newlyUnlockedFriendshipMovies(priorFriendshipFilms,priorWorldId,next);if(recognizeEndings)syncCollectionEndings(next);if(bump)bumpRevision(next);return next;})); committed=true;gardenAnalytics.committed(measurementBefore,world);if(alive&&guard()){for(const id of friendshipCrossings)if(!friendshipMovieOffers.has(id))friendshipMovieOffers.set(id,{announced:false});if(success)setMessage(success);channel?.postMessage({revision:world.revision});} }
    catch(e){
      if(careIntent&&careIntent===pendingCareIntent){
        rejectCareFeedback();
      }else{clearHomeResponse();careFeedback=null;}
      setMessage('');error=saveErrorKind(e)?'この操作を保存できませんでした。':e.message||'保存できませんでした。もう一度試してください。';
    }
    finally{busy--;if(alive&&renderAfter)render();else if(alive&&committed&&friendshipCrossings.length)syncFriendshipMovieOffer();}
    return committed;
  }
  function closeResetDialog(restore=true){
    const dialog=root.querySelector('.game-reset-dialog');if(dialog?.open)dialog.close();resetWorldId=null;
    if(restore&&alive&&root.isConnected)root.querySelector('[data-game-action="reset-state"]')?.focus({preventScroll:true});
  }
  function resetDialogContent(){
    const dialog=root.querySelector('.game-reset-dialog');if(!dialog)return;
    const cancel='<button data-game-action="reset-cancel" autofocus>やめる</button>';
    const copy={care:['状態をリセットしますか？家族・Gem・家具などは残ります。','変わるもの：おなかと元気は80、気分は70、遊びは60まで回復します。今の数字がそれより高いときは、下げません。庭もきれいにします。','残るもの：家族・名前・卵・育ち具合・鳥どうしのつながり・日記・Gem・家具・図かん。お世話した時刻や音の設定も変わりません。'],furniture:['使っている家具だけ、最初のものにもどしますか？','変わるもの：9種類の道具を、最初に持っていたものに付けかえます。','残るもの：集めた家具・Gem・家族・おなかや元気・日記・図かん・設定。'],all:['おもち1羽から、最初から始めますか？','消えるもの：今の家族・名前・卵・育ち具合・鳥どうしのつながり・日記・Gem・集めた家具。家具の置き方・図かん・これまで進めた記録も、最初にもどります。',`残るもの：サイトの観察ノート・音楽と音の大きさ・音と動きの設定。リセットする前の庭を、${store.mode==='memory'?'この画面を閉じるまで':'このブラウザに'}1件コピーして残します。`],restore:['リセット直前の庭に戻しますか？','今の庭が、リセットする前の庭に入れかわります。家族・Gem・家具・進めた記録も、そのときのものにもどります。','サイトの観察ノート・音楽設定は変えません。']}[resetKind];
    if(!copy){dialog.innerHTML=`<h3 id="game-reset-title">何をリセットする？</h3><div class="game-reset-options"><button data-reset-kind="care">お世話の状態だけ回復</button><button data-reset-kind="furniture">家具の配置だけ初期化</button><button class="game-reset-danger" data-reset-kind="all">おもち1羽から、最初から</button><button data-reset-kind="restore" ${resetBackupAvailable?'':'disabled'}>直前の庭を復元</button></div>`+cancel;}
    else{dialog.innerHTML=`<h3 id="game-reset-title">${resetKind==='all'&&resetStage===2?'最後の確認：今の家族と、進めた記録を最初にもどします。':copy[0]}</h3><p>${copy[1]}</p><p>${copy[2]}</p>${resetKind==='all'&&resetStage===2?'<p>おもち1羽の新しい庭になります。続けますか？</p>':''}${cancel}<button data-game-action="reset-back">選び直す</button><button data-game-action="reset-confirm">${resetKind==='all'?(resetStage===2?'確認して、最初から始める':'内容を確認して次へ'):resetKind==='restore'?'直前の庭に戻す':'リセットする'}</button>`;}
    updateRaptorNotice(root,world);dialog.querySelector('[data-game-action="reset-cancel"]').focus({preventScroll:true});
  }
  function openResetDialog(){
    if(resetPending)return;let dialog=root.querySelector('.game-reset-dialog');
    if(!dialog){dialog=document.createElement('dialog');dialog.className='game-reset-dialog';dialog.setAttribute('aria-labelledby','game-reset-title');root.querySelector('.game-app').append(dialog);}
    resetWorldId=world.worldId;resetKind=null;resetStage=0;resetBackupAvailable=false;resetDialogContent();dialog.showModal();updateRaptorNotice(root,world);dialog.querySelector('[autofocus]').focus({preventScroll:true});const expected=resetWorldId;store.hasResetBackup().then(available=>{if(!alive||resetWorldId!==expected||!dialog.open)return;resetBackupAvailable=available;const button=dialog.querySelector('[data-reset-kind=restore]');if(button)button.disabled=!available;}).catch(()=>{});
  }
  async function confirmStateReset(){
    const dialog=root.querySelector('.game-reset-dialog');if(!dialog?.open||resetPending||!resetKind||resetWorldId!==world.worldId)return;
    if(resetKind==='all'&&resetStage<2){resetStage=2;resetDialogContent();return;}
    const expected=resetWorldId,kind=resetKind;resetPending=true;dialog.querySelectorAll('button').forEach(b=>b.disabled=true);cancelCareEffects();
    if(kind==='all'||kind==='restore'){
      busy++;error='';try{const next=await (kind==='all'?store.resetWorld(expected):store.restoreResetBackup(expected));if(alive){latest(next);selected=getProtagonistId(world);panel='settings';setMessage(kind==='all'?'おもちとの新しい暮らしが始まったよ。':'直前の庭に戻ったよ。');channel?.postMessage({revision:world.revision});}}catch(e){if(alive)error=e.message||'保存できませんでした。今の庭はそのままです。';}finally{busy--;if(alive)render();}
    }else await mutate(w=>{if(w.worldId!==expected)throw new Error('庭が変わりました。もう一度確認してください。');(kind==='care'?resetTemporaryState:resetFurniturePlacement)(w);return w;},kind==='care'?'みんなの調子を整えたよ。':'最初の道具を飾ったよ。',()=>alive&&root.isConnected,{bump:false,advanceCurrent:false});
    resetPending=false;dialog.querySelectorAll('button').forEach(b=>b.disabled=false);closeResetDialog();
  }
  function reunionButton(welcome=false){
    if(panel!=='garden'||world.field.place!=='home'||world.adoption.pending||sheetOpen)return '';
    if(!welcome&&(welcomeViewKey()||firstCareText(false)))return '';
    const offer=homeReunion(world);
    if(!offer)return '';
    const css=welcome?'game-reunion-welcome':'game-adoption-invitation game-reunion-button';
    return '<button type="button" class="'+css+'" data-reunion="'+offer.id+'">'+escape(offer.label)+'</button>';
  }
  function adoptionInvitation(){
    const request=world.adoption.pending,b=request&&findBird(world,request.birdId);
    if(b)return `<button type="button" id="game-adoption-open" class="game-adoption-invitation" data-adoption-open><svg aria-hidden="true" width="27" height="25" viewBox="0 0 32 28" fill="none" stroke="#815338" stroke-width="1.65" stroke-linejoin="round"><g transform="rotate(-7 16 14)"><rect x="2.5" y="5.5" width="27" height="19" rx="4" fill="#ffedbd"/><path d="M4 23l10-9h4l10 9" stroke="#b68954"/><path d="M3.5 7 14 16q2 2 4 0l10.5-9" fill="#fff9e3"/><path d="M16 19c-11-6-2.4-10 0-6.4 2.4-3.6 11 .4 0 6.4Z" stroke="#a34730" fill="#ef8264"/></g></svg><span>${escape(b.name)}から相談</span></button>`;
    if(panel==='garden'&&world.field.place==='home'&&!welcomeViewKey()&&!sheetOpen&&!firstCareText(false)){
      let bird;
      for(let i=world.journal.length-1;i>=0;i--){
        const e=world.journal[i];
        if(world.tick-e.tick>5)break;
        if(e.kind==='movein'||e.kind==='adopt'){bird=findBird(world,e.ids[0]);break;}
      }
      if(bird&&bird.home==='resident'&&(bird.needs.food<100||bird.needs.energy<100)){
        return `<button type="button" class="game-adoption-invitation game-reunion-button" data-reunion-care="${bird.id}">${escape(bird.name)}の おせわ</button>`;
      }
      // A player who stays less than a minute may never see an autonomous
      // social turn. A deliberate revisit can open the normal adoption form.
      const guest=findBird(world,'b2');
      if(guest?.home==='visitor'&&isAlive(world,guest)&&world.tick-guest.arrivedTick<=5&&
         !world.adoption.dismissed.includes(guest.id)&&world.birds.filter(b=>b.home==='resident').length<LIMITS.residents&&
         world.events.some(e=>e.kind==='revisit'&&e.tick===guest.arrivedTick&&e.ids[0]===guest.id)){
        return `<button type="button" class="game-adoption-invitation game-reunion-button" data-reunion-profile data-game-select="${guest.id}">${escape(guest.name)}の なまえ・おむかえ</button>`;
      }
    }
    return reunionButton();
  }
  async function callHomeGuest(button){
    if(button.disabled||fieldPending||panel!=='garden'||world.field.place!=='home')return;
    const token=economyToken(world),view=fieldViewRequest,id=button.dataset.reunion;
    const welcome=button.closest('.game-welcome'),through=welcome?unreadAway(world).at(-1)?.day??null:null;
    const current=()=>alive&&panel==='garden'&&view===fieldViewRequest&&token.worldId===world.worldId;
    let result;
    button.disabled=true;fieldPending=true;
    try {
      const committed=await mutate(w=>{
        result=inviteHomeReunion(w,id,token);
        if(result.changed&&welcome){w.offlineSummary=null;acknowledgeAway(w,through);}
      },'',current,{bump:false,advanceCurrent:false});
      if(committed&&current()&&result){
        if(result.changed){
          selected=result.birdId;
          trackEvent('game_friend_invite',{site_area:'game',action:'invite'});
        }
        setMessage(result.message);render();
        if(result.changed)root.querySelector(`[data-game-scene-select][data-bird-id="${result.birdId}"]`)?.focus({preventScroll:true});
      }
    }finally{fieldPending=false;if(button.isConnected)button.disabled=false;}
  }
  async function callIndependentFamily(button){
    if(button.disabled||fieldPending||panel!=='family'||world.field.place!=='home')return;
    const token={worldId:button.dataset.reunionWorld,revision:Number(button.dataset.reunionRevision)},view=fieldViewRequest,id=button.dataset.familyReunion;
    const current=()=>alive&&panel==='family'&&view===fieldViewRequest&&token.worldId===world.worldId&&selected===id;
    if(!current())return;
    let result;fieldPending=true;button.disabled=true;
    try{
      const committed=await mutate(w=>{result=inviteIndependentFamily(w,id,token);},'',current,{bump:false,advanceCurrent:false,renderAfter:false});
      if(committed&&current()&&result?.ready){
        cancelCareEffects();panel='garden';sheetOpen=false;sheetReturn=null;selected=id;fieldViewRequest++;setMessage(result.message);render();
        root.querySelector('[data-game-scene-select][data-bird-id="'+id+'"]')?.focus({preventScroll:true});
      }else if(alive&&current()){if(result)setMessage(result.message);render();}
    }finally{fieldPending=false;if(button.isConnected)button.disabled=false;}
  }
  function dismissDrawResult(){
    drawMotion?.destroy();drawMotion=null;pendingGachaAudio?.close()?.catch(()=>{});pendingGachaAudio=null;drawResult=null;
    const dialog=root.querySelector('.game-draw-result');
    if(dialog?.open)dialog.close();
    dialog?.remove();
    render();
    (root.querySelector('[data-decor-draw]:not(:disabled)')||root.querySelector('[data-decor-slot][aria-pressed=true]'))?.focus({preventScroll:true});
  }
  function syncDrawResult(){
    let dialog=root.querySelector('.game-draw-result');
    if(!drawResult||panel!=='decorate'){
      drawMotion?.destroy();drawMotion=null;
      if(dialog?.open)dialog.close();
      dialog?.remove();
      return;
    }
    if(dialog)return;
    dialog=document.createElement('dialog');
    dialog.className='game-draw-result';
    dialog.setAttribute('aria-labelledby','game-draw-result-title');
    const equipped=world.decor.equipped[drawResult.item.slot]===drawResult.item.id;
    dialog.dataset.duplicate=String(drawResult.duplicate);
    dialog.innerHTML=`<div class="game-draw-result-body"><strong id="game-draw-result-title">${drawResult.duplicate?'持っているおかざりでした':'あたらしい おかざり！'}</strong><div class="game-draw-item">${itemArt(drawResult.item)}</div><h3>${escape(itemName(drawResult.item))}</h3><p class="game-draw-tier">${escape(itemTier(drawResult.item).label)}</p>${equipped?'<p>いま、おうちで使っているよ。</p>':''}${drawResult.duplicate?`<p class="game-draw-receipt"><strong>${drawResult.refund} Gemsが戻ったよ</strong><span>${drawResult.cost} Gemsでまわしたよ。</span></p>`:''}<p>${escape(drawResult.message)}</p></div><footer class="game-draw-result-actions"><button type="button" data-draw-result-preview>${equipped?'おうちで見る':'おうちで試す'}</button><button type="button" data-draw-result-close autofocus>とじる</button></footer>`;
    root.querySelector('.game-app').append(dialog);
    dialog.showModal();drawMotion=mountGachaMotion(dialog,{machineId:drawResult.machineId||'house',base:GAME_ART+'gacha/',getSound:()=>careSoundEnabled(),motion:world.settings.motion,audioContext:pendingGachaAudio});pendingGachaAudio=null;updateRaptorNotice(root,world);
    dialog.querySelector('[data-draw-result-close]').focus({preventScroll:true});
  }
  function closeAdoptionDialog(restore=true){const dialog=root.querySelector('.game-adoption-dialog');if(dialog?.open)dialog.close();adoptionDialogToken=null;if(restore)root.querySelector('[data-adoption-open]')?.focus({preventScroll:true});}
  function openAdoptionDialog(){
    const request=world.adoption.pending,b=request&&findBird(world,request.birdId);if(!b||adoptionBusy)return;
    let dialog=root.querySelector('.game-adoption-dialog');if(!dialog){dialog=document.createElement('dialog');dialog.className='game-adoption-dialog';dialog.setAttribute('aria-labelledby','game-adoption-title');root.querySelector('.game-app').append(dialog);}
    adoptionDialogToken={...economyToken(world),birdId:b.id};dialog.innerHTML=renderConsultationLetter({
  kind:'adoption', title:`${b.name}と暮らす？`,
  letter:'もっと いっしょに いたいな。',
  signature:b.name, trustedBirdMarkup:smallBird(b),
  changes:'「いっしょに暮らす」で 家族になるよ。',
  remains:'「また遊ぼう」なら 友だちのままだよ。',
  warning:'「あとで決める」なら 相談を残すよ。',
  acceptLabel:'いっしょに暮らす'
});dialog.showModal();updateRaptorNotice(root,world);dialog.querySelector('[autofocus]').focus({preventScroll:true});
  }
  async function adoptionDecision(button){
    if(adoptionBusy||!adoptionDialogToken||button.disabled)return;const token={...adoptionDialogToken},dialog=root.querySelector('.game-adoption-dialog');adoptionBusy=true;dialog.querySelectorAll('button').forEach(b=>b.disabled=true);let result;
    try{const committed=await mutate(w=>{result=resolveAdoption(w,token.birdId,button.dataset.adoptionDecision,token);},'',()=>alive,{bump:false,advanceCurrent:false});if(committed){setMessage(result?.message||'');closeAdoptionDialog(false);render();(root.querySelector('.game-secondary-menu[open] .game-menu-close')||root.querySelector('[data-game-open-menu]'))?.focus({preventScroll:true});}else if(dialog.open)dialog.querySelector('[data-adoption-notice]').textContent=error;}
    finally{adoptionBusy=false;dialog.querySelectorAll('button').forEach(b=>b.disabled=false);}
  }
  function independenceConsultations(){
    const count=allBirds(world).filter(b=>b.home==='resident').length;if(count<LIMITS.residents)return '';
    const groups=independenceCandidates(world),safeHome=world.field.place==='home'&&!world.encounters.garden.open&&!world.encounters.raptor?.active;
    return `<details class="game-independence" data-game-details="independence"><summary>家族のひとり立ちの相談（今${count}羽）</summary><h4>これからの暮らしを相談しよう</h4><p>家族は今${count}羽です。新しい家族をむかえたり、ひなが生まれたりするのは、家族が6羽になるまでです。ひとり立ちは、別のおうちでくらすこと。名前・家族のつながり・思い出は残ります。友だちとして、また遊びに来てもらえます。</p>${groups.length?`<div class="game-independence-choices">${groups.map(g=>`<button type="button" data-independence-open="${g.ids[0]}">${g.names.map(escape).join('と')}からひとり立ちの相談</button>`).join('')}</div>`:`<p>${safeHome?'今は相談できる大人の鳥がいないよ。育つ様子や子育て、体の調子をゆっくり見守ろう。':'おうちに戻ってから相談しよう。'}</p>`}<p class="game-small">あなたが「見送る」をえらぶまで、家族は引っこしません。主人公と、そのカップルの相手は残ります。子育て中の家族や、病気・けがから回復している家族も残ります。</p></details>`;
  }
  function closeIndependenceDialog(restore=true){
    const token=independenceDialogToken,dialog=root.querySelector('.game-independence-dialog');if(dialog?.open)dialog.close();independenceDialogToken=null;
    if(restore&&alive){focusIndependence(token?.ids[0]);void poll();}
  }
  function focusIndependence(id){
    const button=root.querySelector(`[data-independence-open="${id}"]`),summary=root.querySelector('.game-independence>summary');
    const target=button?.closest('details')?.open?button:summary;
    if(target)target.focus({preventScroll:true});else focusPanel();
  }
  function openIndependenceDialog(id){
    if(busy||pollFlight||independenceBusy||panel!=='family')return;
    const group=independenceCandidates(world).find(g=>g.ids[0]===id);if(!group)return;
    let dialog=root.querySelector('.game-independence-dialog');if(!dialog){dialog=document.createElement('dialog');dialog.className='game-independence-dialog';dialog.setAttribute('aria-labelledby','game-independence-title');root.querySelector('.game-app').append(dialog);}
    independenceDialogToken={...economyToken(world),ids:[...group.ids]};
    dialog.innerHTML=renderConsultationLetter({
  kind:'independence', title:`${group.names.join('と')}からひとり立ちの相談`,
  letter:`「${group.ids.length===2?'ふたりで':'新しい'}おうちで暮らしてみたいな。また遊びに来るね。」`,
  signature:group.names.join('と'),
  trustedBirdMarkup:group.ids.map(id=>smallBird(findBird(world,id))).join(''),
  changes:`${group.ids.length}羽が別のおうちでくらします。その分、新しい家族をむかえられるようになります。`,
  remains:'名前・親子のつながり・カップルの相手・日記・持ち物は消えません。',
  warning:'勝手に家族にもどることはありません。もう一度いっしょにくらしたいときは、「紹介」からえらべます。',
  acceptLabel:'別のおうちへ見送る'
});
    dialog.showModal();dialog.querySelector('[autofocus]').focus();
  }
  async function independenceDecision(button){
    if(independenceBusy||!independenceDialogToken||button.disabled)return;
    const token={...independenceDialogToken,ids:[...independenceDialogToken.ids]},dialog=root.querySelector('.game-independence-dialog');independenceBusy=true;dialog.querySelectorAll('button').forEach(b=>b.disabled=true);let result;
    try{
      const committed=await mutate(w=>{result=acceptIndependence(w,token.ids,token);},'',()=>alive,{bump:false,advanceCurrent:false});
      if(committed){setMessage(result?.message||'');closeIndependenceDialog(false);render();focusPanel();}
      else if(dialog.open)dialog.querySelector('[data-independence-notice]').textContent=error;
    }finally{independenceBusy=false;dialog.querySelectorAll('button').forEach(b=>b.disabled=false);}
  }
  function focusSuccessor(id){
    const target=root.querySelector(`[data-successor-open="${id}"]`);
    if(target&&!target.disabled)target.focus();else focusPanel();
  }
  function closeSuccessorDialog(restore=true){
    const token=successorDialogToken,dialog=root.querySelector('.game-successor-dialog');
    if(dialog?.open)dialog.close();successorDialogToken=null;
    if(restore&&alive){focusSuccessor(token?.birdId);void poll();}
  }
  function openSuccessorDialog(id){
    if(busy||pollFlight||successorBusy||!['health','memorial','family'].includes(panel))return;
    const candidate=familySuccessorCandidates(world).find(c=>c.bird.id===id&&!c.reason);if(!candidate)return;
    let dialog=root.querySelector('.game-successor-dialog');
    if(!dialog){dialog=document.createElement('dialog');dialog.className='game-successor-dialog';dialog.setAttribute('aria-labelledby','game-successor-title');root.querySelector('.game-app').append(dialog);}
    successorDialogToken={...economyToken(world),fromId:getProtagonistId(world),birdId:id,panel};
    dialog.innerHTML=renderConsultationLetter({
  kind:'successor', title:`${candidate.bird.name}に物語を引き継ぐ？`,
  letter:`この家族を次の主人公にします。${candidate.bird.home!=='resident'?'同じ文鳥が、おうちに帰ってきます。':''}`,
  signature:candidate.bird.name, trustedBirdMarkup:smallBird(candidate.bird),
  changes:`この家族を次の主人公にします。${candidate.bird.home!=='resident'?'同じ文鳥が、おうちに帰ってきます。':''}`,
  remains:'先代のお墓、名前・血縁・つがい・日記・持ち物は残ります。GoldやGemsは使いません。',
  warning:'確認後は、この文鳥が旅立つまで主人公になります。',
  acceptLabel:`${candidate.bird.name}に引き継ぐ`
});
    dialog.showModal();dialog.querySelector('[autofocus]').focus();
  }
  async function successorDecision(button){
    if(successorBusy||!successorDialogToken||button.disabled)return;
    const token={...successorDialogToken},dialog=root.querySelector('.game-successor-dialog');successorBusy=true;
    dialog.querySelectorAll('button').forEach(b=>b.disabled=true);let result;
    try{
      const committed=await mutate(w=>{result=chooseFamilyProtagonist(w,token.birdId,token);},'',()=>alive,{bump:false,advanceCurrent:false});
      if(committed){setMessage(result?.message||'');closeSuccessorDialog(false);render();focusPanel();}
      else if(dialog.open)dialog.querySelector('[data-successor-notice]').textContent=error;
    }finally{successorBusy=false;dialog.querySelectorAll('button').forEach(b=>b.disabled=false);}
  }
  function chosen(){return findBird(world,selected)||allBirds(world)[0];}
  const smallBird = b => `<span class="game-mini-bird">${birdSvg(b.color,b.stage,birdPose(b,{worldId:world.worldId,elapsed:0}))}</span>`;
  function birdButton(b, extra=''){return `<button class="game-bird-link" data-game-select="${b.id}">${smallBird(b)}<span>${escape(b.name)}<small>${colorName[b.color]} · ${STAGES[b.stage]} · ${isAlive(world,b)?homeName[b.home]:'思い出の庭の仲間'}</small></span>${extra}</button>`;}
  function soundControl() {
    return `<label class="game-check game-care-sound game-switch-card"><span class="game-switch-copy"><strong>ふれあいの音</strong><span id="game-care-sound-state">${careSoundEnabled()?'音を鳴らす':'音を鳴らさない'}</span></span><input id="game-care-sound-switch" type="checkbox" role="switch" aria-label="ふれあいの音" aria-describedby="game-care-sound-state" data-game-care-sound ${careSoundEnabled()?'checked':''}><span class="game-switch-track" aria-hidden="true"></span></label>`;
  }
  function careMessage(feedback){if(feedback.perched)return feedback.reason==='full'?'ゆびに、とまった。ぴっ♪ うれしそう。':'ぴっ♪ ゆびに、とまった。';if(feedback.kind==='clean')return feedback.changed?'ぴかぴかになったよ。':'もうきれいだよ。';if(feedback.reason==='cooldown')return `${feedback.kind==='feed'?'さっき食べたところ。':'ひとやすみ。'}${world.paused?'再開すると、また遊べます。':'もう少ししたら、またね。'}`;if(feedback.reason==='full')return feedback.kind==='feed'?'いまは、おなかいっぱい。こえをかけてみよう。':'ぴっ♪ なでてもらって、うれしそう。';return feedback.kind==='feed'?(feedback.growthAwardTicks>0?'もぐもぐ♪ ごちそうさま。おとなになるまでのまち時間が、少しみじかくなったよ。':'もぐもぐ♪ ごちそうさま。'):'ぴっ♪ うれしそう。';}
  function careReceipt(){return !error&&!busy&&careFeedback?.saved&&careFeedback.worldId===world.worldId&&careFeedback.revision===world.revision&&careIsSettled(world)?'<p class="game-small" data-care-receipt role="status">いまのおせわは、ひとくぎり。かえたことは、ほぞんしたよ。</p>':'';}
  function canTalk(b){return b.home!=='departed'&&['juvenile','adult'].includes(b.stage);}
  // A presentation-only layer behind the posed bird. The nail points left.
  const perchArt=`<svg class="game-finger-perch" aria-hidden="true" focusable="false" viewBox="0 0 280 58" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M232 13C208 8 178 10 146 10H69C49 10 29 12 29 25C29 35 40 40 58 40L163 39C166 48 179 54 199 54H230Z" fill="#ffdbbd" stroke="#985d49" stroke-width="2.6"/>
    <path d="M36 33Q46 39 71 37L170 35Q179 49 222 44L222 52H199Q172 52 165 38L55 39Q42 39 36 33" fill="#f4b796"/>
    <path d="M37 20Q42 15 61 15Q68 15 66 22Q62 29 42 27Q35 26 37 20Z" fill="#fff1de" stroke="#d49072" stroke-width="1.8"/>
    <path d="M93 31Q98 33 97 38M162 39Q169 37 172 33M185 50Q182 45 184 42" stroke="#d68b67" stroke-width="2"/>
    <ellipse cx="140" cy="14" rx="46" ry="4.5" fill="#9f5748" opacity=".23"/>
    <path d="M229 6L252 10Q262 12 260 22L254 48Q252 58 243 56L217 53Q210 52 212 44L220 12Q222 5 229 6Z" fill="#88bba9" stroke="#386a5b" stroke-width="2.6"/>
    <path d="M230 14L222 45M240 15L232 46M250 17L242 47" stroke="#cce4d3" stroke-width="3"/>
  </svg>`;
  function carePortrait(b) {
    const signal=signalFor(b);
    const responsePose=homeResponsePose(currentHomeResponse(),b)||signal?.pose;
    const eligible=b.home!=='departed'&&['juvenile','adult'].includes(b.stage);
    const petReply=careFeedback?.birdId===b.id?careFeedback.petReply:null;
    return `<div class="game-care-petting"><p id="game-care-pet-help" class="game-care-pet-help${petReply?' game-care-feedback':''}" ${petReply?'role="status"':''}>${petReply?escape(petReply):isAlive(world,b)&&eligible?(b.needs.energy>=100?'元気いっぱい。なでてふれ合えるよ。':'<span class="game-pet-wide">文鳥を指やマウスでやさしくこすって、なでよう</span><span class="game-pet-touch">そっと ゆびで なでてね</span>'):'文鳥をそっと見守ろう'}</p><button id="game-care-pet" class="game-care-pet-bird" data-care-life="${careLife()}" data-home-response="${signal?'':responsePose||''}" data-signal-pose="${signal&&responsePose||''}" type="button" data-care-rub data-game-care="pet" data-care-bird-id="${b.id}" aria-label="${escape(b.name)}をなでる" aria-describedby="game-care-pet-help game-care-pet-keyboard" ${isAlive(world,b)&&canTalk(b)?'':'disabled'}>${responsePose&&(homeResponse?.perched||signal?.perched)?perchArt:''}${responsePose?birdSvg(b.color,b.stage,responsePose):gameCareBirdSvg(b.color,b.stage)}<span class="game-care-rub-note" aria-hidden="true">${careGesture?.birdId===b.id&&careGesture.kind==='pet'?'♪':''}</span></button><small id="game-care-pet-keyboard">キーボードでは文鳥を選び、Enter または Space</small></div>`;
  }
  function careControls(b) {
    const eligible=b.home!=='departed'&&['juvenile','adult'].includes(b.stage);
    const explanation=!isAlive(world,b)?'お墓でお線香とお祈りができます。名前と家族はずっと残ります。':b.home==='departed'?'別の庭に巣立った仲間です。思い出を見守ろう。':['egg','chick'].includes(b.stage)?'巣で育つ時間。お世話は親にまかせよう。':'';
    return `<section class="game-care" aria-label="${escape(b.name)}のお世話">
      <div class="game-care-actions"><button id="game-care-feed" type="button" data-game-care="feed" data-care-bird-id="${b.id}" ${eligible&&b.needs.food<100?'':'disabled'}><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11h18a9 9 0 0 1-18 0ZM9 21h6"/><path d="M6 8c0-3 3-4 5-1m1-1a3 3 0 0 1 6 1"/></svg>ごはん</button><button id="game-talk-call" type="button" data-game-talk="名前を呼ぶ" ${canTalk(b)?'':'disabled'}><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 17a8 8 0 0 1-3-6c0-4.5 4-8 9-8s9 3.5 9 8-4 8-9 8a10 10 0 0 1-2.5-.3L5 21z"/><path d="M13 12.5V7.5l3 1"/><ellipse cx="11.3" cy="13.5" rx="1.8" ry="1.3" fill="currentColor"/></svg>名前を呼ぶ</button></div>
      ${renderHomeComparison(b)}
      ${explanation?`<p id="game-care-explanation" class="game-small">${explanation}</p>`:''}${careFeedback&&careFeedback.birdId===b.id&&!careFeedback.petReply?`<p class="game-care-feedback" role="status">${escape(careMessage(careFeedback))}</p>`:''}${replyMarkup(b,false)}
      ${firstCareText(true)}
      ${switchableBirds().length>1?birdSwitchControls():''}
      <div class="game-fullness"><div class="game-care-meter"><div class="game-care-meter-heading"><span>おなか</span><output data-game-fullness>${Math.round(getFullness(world,b.id))} / 100</output></div><meter aria-label="おなか" min="0" max="100" value="${Math.round(getFullness(world,b.id))}">${Math.round(getFullness(world,b.id))} / 100</meter></div><div class="game-care-meter game-care-meter-energy"><div class="game-care-meter-heading"><span>元気</span><output data-game-energy>${Math.round(b.needs.energy)} / 100</output></div><meter aria-label="元気" min="0" max="100" value="${Math.round(b.needs.energy)}">${Math.round(b.needs.energy)} / 100</meter></div></div><p class="game-care-guidance game-small" data-care-guidance data-guidance-bird="${b.id}">${escape(careGuidance(world,b.id))}</p>
      ${careReceipt()}${renderFoodChoice(b,world.lifecycle.seenAt,{selectedFood:selectedFood(b),alive:isAlive(world,b)})}</section>`;
  }
  function gardenCare() {
    const cleanliness=getCleanliness(world);
    return `<div class="game-garden-care" aria-label="おうちのおそうじ"><button type="button" data-game-care="clean"><svg class="game-clean-icon" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m23 3-9 16m-5-2 10 6-5 7L3 24l6-7Z M8 22l-3 4m7-2-3 4m7-2-3 4"/></svg><span>おそうじ</span></button><meter aria-label="床のきれいさ" min="0" max="100" value="${cleanliness}" data-game-cleanliness>${cleanliness}</meter><output data-game-cleanliness-value>${cleanliness} / 100</output>${cleaningGuidance(world)?`<span class="game-clean-guidance">${escape(cleaningGuidance(world))}</span>`:''}${careFeedback?.kind==='clean'?`<span class="game-care-feedback" role="status">${escape(careMessage(careFeedback))}</span>`:''}${!sheetOpen?careReceipt():''}</div>`;
  }
  function replyMarkup(b,inTalk){
    return lastReply&&replyBird===b.id&&replyInTalk===inTalk
      ?`<p class="game-reply" role="status">${escape(lastReply)}</p>${inTalk&&artGesture?.worldId===world.worldId?`<div class="game-talk-choices">${hasArtGesture(world,artGesture)?'<p class="game-small" role="status">日記に のこしたよ。</p>':'<button type="button" data-game-art-gesture>この しぐさを 日記に のこす</button>'}</div>`:''}`:'';

  }
  // Only move the open sheet, and only while the same conversation is visible.
  function revealTalkResult(){
    const sheet=root.querySelector('.game-bird-sheet[open]');
    const talk=sheet?.querySelector('.game-sheet-talk[open]');
    const result=talk&&(talk.querySelector('.game-reply')||sheet.querySelector('.game-warning'));
    if(!result||document.hidden||document.body.dataset.gameViewBlocked)return;
    const viewport=sheet.getBoundingClientRect(),box=talk.getBoundingClientRect();
    if(box.bottom<=viewport.top||box.top>=viewport.bottom)return;
    const r=result.getBoundingClientRect();
    const shift=Math.min(r.bottom-viewport.bottom+12,r.top-viewport.top-12);
    if(shift>0)sheet.scrollTop+=shift;
  }
  function homeCompanionChoices(b){
    const peers=homeCompanionCandidates(world,b),toy=homeToyChoice(world,b);
    if(!peers.length)return '';
    const peerLabel=peer=>escape(peer.name)+(peer.home==='visitor'?'（遊びに来た家族）':'')+(peers.some(other=>other.id!==peer.id&&other.name===peer.name)||peer.name===b.name?'（'+colorName[peer.color]+'・'+STAGES[peer.stage]+'）':'');
    const family=homeFamilyDiscoveryChoices(world,b);
    const memory=family.length?`<details data-game-details="home-family-discovery-${b.id}"><summary>親子で 思い出す</summary>${family.map(entry=>`<p class="game-small">${escape(entry.label)}</p><div class="game-talk-choices">${entry.children.map(id=>`<button type="button" data-game-talk="親子で思い出そう" data-home-companion="${id}" data-home-play="${escape(entry.choice)}">${peerLabel(peers.find(peer=>peer.id===id))}と</button>`).join('')}</div>`).join('')}</details>`:'';
    return memory+`<details data-game-details="home-companions-${b.id}"><summary>いっしょに遊ぶ相手</summary><div class="game-talk-choices">${peers.map(peer=>`<button type="button" data-game-talk="いっしょに遊ぼう" data-home-companion="${peer.id}">${peerLabel(peer)}</button>`).join('')}</div></details>${toy?`<details data-game-details="home-toy-companions-${b.id}"><summary>${escape(toy.name)}で いっしょに</summary><div class="game-talk-choices">${peers.map(peer=>`<button type="button" data-game-talk="いっしょにおもちゃで遊ぼう" data-home-toy-companion="${peer.id}" data-home-companion-toy="${escape(toy.choice)}">${peerLabel(peer)}</button>`).join('')}</div></details>`:''}`;
  }
  function homeDiscoveryControls(b){
    const choices=homeDiscoveryChoices(world,b);
    if(!choices.length)return '';
    return `<details data-game-details="home-discovery-${escape(b.id)}"><summary>にわの はっけんを見せる</summary><div class="game-talk-choices">${choices.map(entry=>`<button type="button" data-game-talk="にわの はっけん" data-home-play="${escape(entry.choice)}">${escape(entry.label)}</button>`).join('')}</div></details>`;
  }
  const artApproachLabel=approach=>approach==='listen'?'おとを おもいだす':'もようを みる';
  function individualArtChoices(b,plan){
    if(!plan)return '';
    const attrs=`data-home-play="art:${escape(roomArt.id)}"`;
    const observations=roomArt.memory?.ids?.length===1?homeArtComparison(world,b,roomArt):[];
    if(observations.length)return observations.map(({approach})=>
      `<button type="button" data-game-talk="えをみよう" ${attrs} data-home-art-approach="${approach}">${artApproachLabel(approach)}</button>`).join('');
    return `<button type="button" data-game-talk="えをみよう" ${attrs}>${plan.memory?'おもいでの えを 見る':'えを いっしょに見る'}</button>`;
  }
  function sharedArtChoices(b,peers){
    const observations=peers.length?homeArtComparison(world,b,roomArt):[];
    return peers.map(peer=>{
      const duplicate=peer.name===b.name||peers.some(other=>other!==peer&&other.name===peer.name);
      const name=escape(peer.name)+(duplicate?'（'+colorName[peer.color]+'・'+STAGES[peer.stage]+'）':'');
      const attrs=`data-home-companion="${escape(peer.id)}" data-home-play="art:${escape(roomArt.id)}"`;
      if(!observations.length)return `<button type="button" data-game-talk="えを いっしょに見よう" ${attrs}>${name}と えを見る</button>`;
      return observations.map(({approach})=>`<button type="button" data-game-talk="えを いっしょに見よう" ${attrs} data-home-art-approach="${approach}">${name}と ${artApproachLabel(approach)}</button>`).join('');
    }).join('');
  }
  function talkControls(b){const atHome=sheetOpen&&panel==='garden'&&world.field.place==='home',recall=atHome?homePlayRecall(world,b):null,toy=atHome?homeToyChoice(world,b):null,art=atHome?homeArtPlan(world,b,roomArt):null,artPeers=art?.memory?homeArtCompanions(world,b,roomArt):[];return `<div class="game-talk"><div class="game-talk-choices">${['あそぼう','水浴びしよう','ともだちは？','おやすみ'].map((t,i)=>`<button id="game-talk-${i}" data-game-talk="${t}" ${atHome&&i!==2?`data-home-play="${['favorite','bath','','rest'][i]}"`:''} ${canTalk(b)?'':'disabled'}>${recall?.choice===['favorite','bath','','rest'][i]?recall.label:atHome&&i===0?'なにして あそぶ？':atHome&&i===3?'ゆっくり しよう':t}</button>`).join('')}${recall?.choice==='recall-explore'?`<button id="game-talk-recall" data-game-talk="遊ぼう" data-home-play="recall-explore" ${canTalk(b)?'':'disabled'}>${recall.label}</button>`:''}${toy?`<button type="button" data-game-talk="おもちゃ" data-home-play="${escape(toy.choice)}" ${canTalk(b)?'':'disabled'}>${escape(toy.name)}で あそぶ</button>`:''}${individualArtChoices(b,art)}${sharedArtChoices(b,artPeers)}</div>${atHome?homeDiscoveryControls(b)+homeCompanionChoices(b):''}<form data-game-form="talk"><label class="game-sr-only" for="game-words">じゆうに話しかける</label><div class="game-input-row"><input id="game-words" data-game-draft-bird="${b.id}" data-game-draft-world="${escape(world.worldId)}" name="words" maxlength="100" required ${canTalk(b)?'':'disabled'} placeholder="ことばをかける…"><button id="game-talk-send" ${canTalk(b)?'':'disabled'}>話す</button></div></form>${replyMarkup(b,true)}</div>`;}
  function switchableBirds(){return panel==='garden'?fieldBirds(world):allBirds(world).filter(b=>b.home!=='departed'||b.id===selected);}
  function birdSwitchControls(){const birds=switchableBirds(),index=birds.findIndex(b=>b.id===selected);return `<nav class="game-bird-switch" aria-label="文鳥を切り替える"><button type="button" data-bird-step="-1" aria-label="前の文鳥" ${birds.length<2?'disabled':''}>‹</button><span>${index+1} / ${birds.length}</span><button type="button" data-bird-step="1" aria-label="次の文鳥" ${birds.length<2?'disabled':''}>›</button></nav>`;}
  function switchBird(direction){const birds=switchableBirds();if(birds.length<2)return;const i=birds.findIndex(b=>b.id===selected);cancelCareEffects();encoreUsed=false;fieldViewRequest++;selected=birds[(i+direction+birds.length)%birds.length].id;lastReply='';replyBird=null;setMessage('');error='';render();const heading=root.querySelector(sheetOpen?'#game-sheet-title':panel==='garden'?'.game-bird-carousel-face':'.game-profile h3');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}}
  function friendGoodbye(b){
    if(world.field.place!=='home'||b.home!=='visitor'||b.id===getProtagonistId(world)||!isAlive(world,b))return '';
    return seatEntry(b)+`<section class="game-friend-goodbye" aria-label="${escape(b.name)}のお見送り"><button type="button" data-home-goodbye="${b.id}" data-goodbye-world="${escape(world.worldId)}" data-goodbye-revision="${world.revision}" aria-label="${escape(b.name)}とお別れする。自分のおうちへ帰ってもらう">お別れする</button><p class="game-small">自分のおうちへ帰ります。友達の記録は残り、また招けます。</p></section>`;
  }
  function nestlingSheet(b,health,urgent){
    // The nest scene stays untouched. Watching a living egg/chick is not care,
    // and neither the artwork nor navigation may consume any game resource.
    const next=b.stage==='egg'?'ひな':'幼鳥';
    const parents=b.parents.map(id=>findBird(world,id)).filter(Boolean);
    const family=parents.length?'<p class="game-nest-watch-parents"><span>親</span> '+parents.map(p=>escape(p.name)).join(' と ')+'</p>':'';
    return `<header class="game-sheet-heading game-nest-watch-heading"><div><div><h2 id="game-sheet-title">${escape(b.name)}</h2><p>${STAGES[b.stage]} · 巣で育つ時間</p></div></div><button id="game-sheet-close" type="button" data-game-close-bird aria-label="文鳥の操作をとじる">とじる</button></header>
      <section class="game-nest-watch" aria-label="${escape(b.name)}の成長"><span class="game-nest-watch-art">${gameCareBirdSvg(b.color,b.stage)}</span><div><p class="game-nest-watch-next">次は <strong>${next}</strong></p><p class="game-nest-watch-note">${parents.length?'おせわは親におまかせ。':'そっと見守ろう。'}</p>${family}</div></section>
      ${urgent?health:''}
      <div class="game-nest-watch-actions"><button type="button" data-game-panel="profile">${b.home==='visitor'?'名前・お迎え':'紹介・名前'}</button><button type="button" data-game-panel="family">家族を見る</button></div>
      ${switchableBirds().length>1?birdSwitchControls():''}${urgent?'':health}
      ${error?`<p class="game-warning" role="alert">${escape(error)}</p>`:''}<footer class="game-sheet-footer game-nest-watch-footer"><button type="button" data-game-panel="settings">音・暮らしの設定</button></footer>${!error&&message?`<p class="game-sheet-message" role="status">${escape(message)}</p>`:''}`;
  }
  function roomArtOffer(bird){
    if(!roomArt||panel!=='garden'||world.field.place!=='home'||artLookStates().get(bird.id)!=='noticed')return '';
    if(!homeArtInterest(world,bird,roomArt.theme,roomArt.memory))return '';
    const memory=roomArtMemory(world,bird,roomArt.memory);
    const past=memory?.water?`<p class="game-small" data-water-art-past><strong>あの日</strong> ${escape(memory.past)}</p>`:'';
    return `<section data-home-art-invitation aria-label="文鳥が絵を見ている">${past}<p class="game-small">絵が きになるみたい。</p><div class="game-talk-choices"><button type="button" data-game-art-invitation="join">いっしょに見る</button><button type="button" data-game-art-invitation="watch">そっと見守る</button></div></section>`;
  }
  // The bird's current look starts a turn. Keep the answer out of the
  // simulation, including the action clock, rewards and the story RNG.
  const tapToys={
    'toy-mint-cozy':['木の玉','ベル'],
    'toy-sky-cozy':['大きな実','小さな実'],
    'toy-rose-cozy':['あかい輪','きいろの輪','みどりの輪'],
    'toy-peach-cozy':['みどりの葉','きいろの葉']
  };
  let tapTurn=null,settledTap=null,noticeObservationTurn=null;
  function tapPersonality(b,id){
    const labels=tapToys[id];
    const {caution,curiosity,sociability}=b.personality;
    const shy=caution>Math.max(curiosity,sociability)||b.preference==='静かな枝';
    const chat=!shy&&(sociability>curiosity||b.preference==='おしゃべり');
    return {id,labels,shy,chat,first:shy?labels.length-1:chat?1:0};
  }
  function tapPlan(b){
    const id=world.decor.equipped.toy;
    if(!tapToys[id]||!b||!homeToyInterest(world,b)||toyLookStates().get(b.id)!=='noticed')return null;
    const base=tapPersonality(b,id);
    const key='buncho.toy-seat.v1.'+world.worldId+'.'+b.id;
    const turn=tapTurn?.key===key&&tapTurn.id===id&&tapTurn.states===toyLooks.birds?tapTurn:null;
    return {...base,key,first:turn?.first??base.first,result:turn?.result};
  }
  function tapShape(id,i){
    if(id==='toy-mint-cozy'){
      const fallback=i?'<path d="M30 2v12" stroke="#935c32" stroke-width="3"/><circle cx="30" cy="38" r="7" fill="#91552b"/><path d="M10 36Q17 31 16 23C16 4 44 4 44 23Q43 30 50 36Z" fill="#d6b56b" stroke="#976229" stroke-width="3"/><path d="M22 25Q21 18 28 16" stroke="#fff6bd" stroke-width="4" fill="none"/>':'<circle cx="30" cy="24" r="18" fill="#d4a56c" stroke="#855e38" stroke-width="2"/><path d="M18 12q-8 13 5 24m9-28q-5 18 7 30m-21-18q8-5 19-3" stroke="#986b44" stroke-width="1.5" fill="none"/><ellipse cx="24" cy="14" rx="5" ry="3" fill="#f7d6a8"/>';
      return `<svg aria-hidden="true" width="56" height="44" viewBox="0 0 60 48"><g data-photo-fallback="">${fallback}</g>${photoFurnitureImage(i?'bell-metal-v2.webp':'bell-wood-ball-v2.webp','x="6" y="2" width="48" height="44"','xMidYMid meet')}</svg>`;
    }
    let shape;
    if(id==='toy-rose-cozy'){
      const color=['#cc5040','#db9518','#388267'][i];
      const fallback=`<circle cx="30" cy="24" r="16" fill="none" stroke="${color}" stroke-width="8"/><path d="M17 18Q22 7 33 9" fill="none" stroke="#fff3c0" stroke-width="3" stroke-linecap="round"/>`;
      return `<svg aria-hidden="true" width="56" height="44" viewBox="0 0 60 48"><g data-photo-fallback="">${fallback}</g>${photoFurnitureImage('ring-'+['red','yellow','green'][i]+'-v5.webp','x="6" y="2" width="48" height="44"','xMidYMid meet')}</svg>`;
    }else if(id==='toy-sky-cozy'){
      shape=`<path d="M30 16Q11 15 12 2Q26 0 30 16M30 16Q33 1 48 4Q46 18 30 16" fill="#548043"/><circle cx="30" cy="29" r="${i?11:16}" fill="${i?'#da7826':'#c84440'}"/><circle cx="25" cy="24" r="3" fill="#ffdfb0"/>`;
    }else if(id==='toy-peach-cozy'){
      const fallback=`<path d="M13 40Q4 6 48 4Q55 42 13 40" fill="${i?'#dfa127':'#64994d'}"/><path d="M10 43L42 10M23 30l-2-13m9 6 11-1" stroke="#fff5ac" stroke-width="3"/>`;
      return `<svg aria-hidden="true" width="56" height="44" viewBox="0 0 60 48"><g data-photo-fallback="">${fallback}</g>${photoFurnitureImage(i?'leaf-gold-v3.webp':'leaf-green-v3.webp','x="5" y="2" width="50" height="44"','xMidYMid meet')}</svg>`;
    }else shape=i?'<path d="M30 2v12" stroke="#935c32" stroke-width="3"/><circle cx="30" cy="38" r="7" fill="#91552b"/><path d="M10 36Q17 31 16 23C16 4 44 4 44 23Q43 30 50 36Z" fill="#f1bc48" stroke="#976229" stroke-width="3"/><path d="M22 25Q21 18 28 16" stroke="#fff6bd" stroke-width="4" fill="none"/>':
      '<path d="M6 34Q32 28 52 14M24 28l5-15" stroke="#925831" stroke-width="9" stroke-linecap="round"/><path d="M27 16Q10 16 10 3Q25 1 27 16" fill="#699447"/>';
    return `<svg aria-hidden="true" width="56" height="44" viewBox="0 0 60 48">${shape}</svg>`;
  }
  function tapScene(b,plan,practice=false,furniture=false,disabled=''){
    const spotAttribute=practice?'data-ring-spot':furniture?'data-home-furniture-tap-spot':'data-tap-spot';
    const controls=furniture?` type="button" data-home-furniture-action="tap" data-home-furniture-destination="${escape(plan.id)}" ${disabled}`:'';
    const {labels,id,first,result}=plan;
    const seat=result?.seat??first;
    const spots=labels.map((name,i)=>{
      const here=seat===i,mark=result?.previous===i;
      const style=`position:relative;display:flex;align-items:center;justify-content:center;padding:1px;min-height:48px;min-width:0;border-radius:18px;background:${here?'#fff0ad':'#fffaf0'};border:${here?'3px solid #865222':'1px solid #c8b891'}`;
      const art=(furniture||['toy-mint-cozy','toy-peach-cozy','toy-rose-cozy'].includes(id))?`<span style="display:grid;justify-items:center;line-height:1.2;font-size:14px">${tapShape(id,i)}<span aria-hidden="true" style="font-size:14px;font-weight:600">${name}</span>${result?'':`<span data-tap-call-marker aria-hidden="true" style="font-size:12px;font-weight:700;min-height:1.2em">${here?'コツン！':'&nbsp;'}</span>`}</span>`:tapShape(id,i);
      if(!result)return `<button ${spotAttribute}="${i}"${controls} style="${style}" aria-label="${name}${here?'、コツン':''}に かえす">${art}</button>`;
      return `<span style="${style}">${art}${mark?'<span data-last-seat aria-hidden="true" style="position:absolute;left:5px;bottom:5px;color:#874528">◀</span>':''}</span>`;
    }).join('');
    const caption=result?result.line:'コツン！ どこに かえす？';
    const before=result?.previous==null?'':`<small style="display:block;color:#6d4739">◀ まえは ${labels[result.previous]}</small>`;
    const pose=result?.pose||(first===0?'right':'left');
    return `<div ${practice?'data-ring-practice':furniture?'data-home-furniture-tap':'data-tap-toy'}="${id}"${furniture?` data-home-furniture-tap-bird="${escape(b.id)}"`:''} data-tap-seat="${seat}" data-tap-phase="${result?'reply':'call'}" style="text-align:center;margin:4px 0;color:#50391f">
      <div style="display:grid;grid-template-columns:repeat(${labels.length},minmax(0,1fr));gap:5px;align-items:end">
        <span aria-hidden="true" data-tap-pose="${pose}" style="grid-column:${seat+1};width:${result?.distant?35:48}px;display:grid;justify-self:center;margin-bottom:-6px;z-index:1;pointer-events:none">${birdSvg(b.color,b.stage,pose)}</span>
        <div style="display:grid;grid-column:1/-1;grid-template-columns:repeat(${labels.length},minmax(0,1fr));gap:5px">${spots}</div>
      </div>
      <div role="status" tabindex="-1" style="font-weight:bold;line-height:1.4;font-size:max(15px,.95rem)">${caption}${before}</div>
      ${result?`<button ${spotAttribute}="again"${controls} style="min-height:44px">もう一度</button>`:''}
    </div>`;
  }
  function tapOutcome(b,plan,target){
    const {first,shy,chat}=plan;
    const same=target===first,distant=shy&&!same,seat=distant?first:target;
    const pose=same?(chat?'right':'preen'):distant&&b.stage==='adult'?'tilt':target>first?'right':'left';
    const line=same?(chat?'ピピッ！ おなじ リズム。':'もういちど コツン。ふわっ。'):
      distant?'ここから こてん。':chat?'むきなおって ぴっ！':'そっちへ ぴょん！';
    return {seat,pose,line,distant};
  }
  function ringPracticePlan(b,trial){
    if(!b||trial?.kind!=='rings'||trial.worldId!==world.worldId||trial.bird!==b.id||
      trialResponse(world,b,'rings',null)[0]==='rest')return null;
    const base=tapPersonality(b,'toy-rose-cozy');
    return {...base,first:trial.ring?.first??base.first,result:trial.ring?.result};
  }
  function answerRingPractice(button){
    const b=roomModel(world),trial=roomTrial,box=button.closest('[data-ring-practice]');
    if(!alive||panel!=='decorate'||document.hidden||document.body.dataset.gameViewBlocked||
      fieldPending||economyPending||error||!box||!root.contains(button))return;
    const plan=ringPracticePlan(b,trial),spot=button.dataset.ringSpot;
    if(!plan||box.dataset.tapPhase!==(plan.result?'reply':'call'))return;
    if(spot==='again'&&plan.result){
      roomTrial={...trial,ring:{first:plan.result.seat}};
    }else{
      const target=Number(spot);
      if(plan.result||!Number.isInteger(target)||!plan.labels[target]||Number(box.dataset.tapSeat)!==plan.first)return;
      roomTrial={...trial,ring:{first:plan.first,result:tapOutcome(b,plan,target)}};
    }
    render();
    const next=root.querySelector(plan.result?'[data-ring-spot="'+plan.result.seat+'"]':'[data-ring-practice] [role=status]');
    next?.focus({preventScroll:true});next?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function answerTap(button){
    const b=chosen(),box=button.closest('[data-tap-toy]');
    if(!alive||!sheetOpen||panel!=='garden'||document.hidden||document.body.dataset.gameViewBlocked||fieldPending||error||!box||
       !root.contains(button)||button.closest('.game-bird-sheet[open]')?.dataset.birdId!==selected)return;
    const plan=tapPlan(b);
    if(!plan||box.dataset.tapToy!==plan.id||box.dataset.tapPhase!==(plan.result?'reply':'call'))return;
    const {key,id,first,labels}=plan,states=toyLooks.birds;
    const spot=button.dataset.tapSpot;
    if(spot==='again'&&plan.result){
      tapTurn={key,id,states,first:plan.result.seat};
    }else{
      const target=Number(spot);
      if(plan.result||!Number.isInteger(target)||!labels[target]||Number(box.dataset.tapSeat)!==first)return;
      const outcome=tapOutcome(b,plan,target),{seat}=outcome;
      let previous=null;
      // One optional device-local trace per bird. Never reveal an old
      // mark on the next question, or carry one between different toys.
      try{
        const old=guideStorage?.getItem(key);
        const index=labels.findIndex((_,i)=>old===id+'.'+i);
        if(index>=0)previous=index;
        guideStorage?.setItem(key,id+'.'+seat);
      }catch{}
      tapTurn={key,id,states,first,result:{...outcome,previous}};
      settledTap={states,birdId:b.id,seat,spots:labels.length,started:b.action.startedTick};
    }
    render();
    root.querySelector(plan.result?'[data-tap-spot="'+plan.result.seat+'"]':'[data-tap-toy] [role=status]')?.focus({preventScroll:true});
  }
  // Read-only two-part observation of the actual fitted toy. No action,
  // reaction history, sound, seed, inventory or save writes are introduced.
  const observationWidths={'flower-mobile-v7.webp':234,'loops-mobile-v7.webp':363,'blocks-mobile-v7.webp':102,'rattan-mobile-v7.webp':151};
  function toyObservationScene(b,plan,reply,source,disabled=''){
    const item=world.decor.inventory.find(i=>i.id===plan.itemId&&i.slot==='toy');
    if(!item)return '';
    const frame=reply||plan.initial,w=observationWidths[plan.asset]*136/480,x=145-w/2,y=5;
    const marker=reply?reply.photoFocus:null;
    const backup=itemArt(item,6).replace('<svg ','<svg x="92" y="7" width="106" height="135" ');
    const photo=photoFurnitureImage(plan.asset,`x="${x}" y="${y}" width="${w}" height="136"`);
    const attrs=source==='furniture'?`data-home-furniture-action="observe" data-home-furniture-destination="${escape(plan.itemId)}"`:'data-notice-observation="choice"';
    const close=source==='furniture'?`data-home-furniture-action="observe-back" data-home-furniture-destination="${escape(plan.itemId)}"`:'data-notice-observation="close"';
    return `<div data-toy-observation="${escape(plan.itemId)}" data-observation-key="${escape(plan.key)}" data-observation-source="${source}" style="display:grid;gap:6px;min-width:0">
      <div aria-hidden="true" style="position:relative;overflow:hidden;aspect-ratio:1.5;background:linear-gradient(#e1efdf,#fff0cd);border-radius:14px">
        <svg viewBox="0 0 200 145" style="width:100%;height:100%"><g data-photo-fallback="">${backup}</g>${photo}
          ${marker?`<g data-photo-active="" display="none"><ellipse data-observation-focus cx="${x+marker[0]*w}" cy="${y+marker[1]*136}" rx="${marker[2]*w}" ry="${marker[3]*136}" fill="none" stroke="#72501d" stroke-width="2" stroke-dasharray="4 3"/></g>`:''}</svg>
        <span data-observation-pose="${frame.pose}" data-observation-seat="${frame.seat}" style="position:absolute;left:${frame.position[0]*100}%;top:${frame.position[1]*100}%;transform:translate(-50%,-76%);width:${frame.seat==='perch'?22:27}%;max-width:68px;pointer-events:none">${birdSvg(b.color,b.stage,frame.pose)}</span>
      </div>
      <p role="status" tabindex="-1" style="margin:0;font-size:max(15px,.96rem);overflow-wrap:anywhere">${reply?escape(reply.observation)+'<br>'+escape(b.name)+'、'+escape(reply.line):escape(plan.prompt)}</p>
      <div class="game-talk-choices" role="group" aria-label="どこを みる？">${plan.options.map(option=>`<button type="button" ${attrs} data-observation-choice="${option.id}" aria-pressed="${reply?.choiceId===option.id}" style="min-height:44px;white-space:normal;overflow-wrap:anywhere" ${disabled}>${escape(option.label)}</button>`).join('')}</div>
      <button type="button" ${close} style="min-height:44px" ${disabled}>${source==='furniture'?'どっち？に もどる':'おしまい'}</button>
    </div>`;
  }
  function perchAllowed(){
    return alive&&panel==='garden'&&!fieldPending&&!economyPending&&!homeGoodbyePending&&!error&&!careRub&&
      !document.hidden&&!document.body.dataset.gameViewBlocked&&!endingPlayer?.active()&&!currentHomeResponse()&&
      !noticeObservationTurn&&!homeSwing&&!homeLadder&&!homeBath&&!homeBoat&&!homeDew&&!homeRain&&!world.guestFriendships?.active;
  }
  function captureRest(b){
    if(!b||!perchAllowed()||homeFurnitureTurn)return null;
    const room=root.querySelector('.game-room'),node=room?.querySelector('[data-game-scene-select][data-bird-id="'+b.id+'"]');
    const perch=room?.querySelector('[data-equipped-slot=perch]');
    if(!canObserveRoom(room,node)||!perch||!node.getClientRects().length||!perch.getClientRects().length)return null;
    const clip=root.querySelector('.game-main').getBoundingClientRect();
    const viewport=root.ownerDocument.defaultView;
    if(!viewport||!(viewport.innerWidth>0&&viewport.innerHeight>0&&clip.width>0&&clip.height>0))return null;
    return capturePerchRestNotice(world,b,{phase:'room',allowed:true,selectedBirdId:selected,renderedBirdId:node.dataset.birdId,
      renderedPerchId:perch.dataset.equippedItem,parentViewKey:JSON.stringify([fieldViewRequest,careGeneration,currentSet(world)]),
      clip:{left:Math.max(0,clip.left),top:Math.max(0,clip.top),right:Math.min(viewport.innerWidth,clip.right),bottom:Math.min(viewport.innerHeight,clip.bottom)},
      birdRect:node.getBoundingClientRect(),perchRect:perch.getBoundingClientRect()});
  }
  function perchSheetView(notice){
    return {phase:'sheet',allowed:!!(sheetOpen&&perchAllowed()&&!homeFurnitureTurn),selectedBirdId:selected,
      parentViewKey:notice.parentViewKey,sheetKey:JSON.stringify([fieldViewRequest,careGeneration,currentSet(world)])};
  }
  function perchContext(b,source){
    if(!perchAllowed()||!sheetOpen||selected!==b?.id)return null;
    if(source==='resting'){
      if(!restNotice||noticeObservationContext(b))return null;
      const offer=perchRestSheetOffer(world,b,perchSheetView(restNotice),restNotice);
      if(!offer)return null;
      const context={source,resting:offer.observedRest,viewKey:offer.viewKey},plan=startPerchDiscovery(world,b,context);
      return plan&&plan.itemId===offer.itemId?{plan,context,turn:perchTurn}:null;
    }
    const t=homeFurnitureTurn;
    if(!t||t.picks.length!==2||t.peerKey||t.spot||t.tap||t.observation||t.key!==homeFurnitureContext(b)?.key)return null;
    const next=homeFurnitureContinuation(b,homeFurnitureChoice(world,b,t.picks),t.picks);
    return next?.kind==='perch'&&(!t.perch||t.perch.key===next.plan.key)?{...next,turn:t.perch}:null;
  }
  function perchPanel(b,plan,reply,disabled=false){
    return renderPerchDiscoveryPanel(b,plan,reply,{birdSvg,assetBase:GAME_ART+'furniture/',disabled,
      fallbackArt:id=>{const item=world.decor.inventory.find(i=>i.id===id);return item?itemArt(item,0):'';}});
  }
  function perchRestScene(b){
    const info=perchContext(b,'resting');
    if(!info){perchTurn=null;return '';}
    if(info.turn?.key===info.plan.key)return perchPanel(b,info.plan,info.turn.reply);
    return renderPerchDiscoveryOffer(info.plan);
  }
  async function usePerch(button){
    const scene=button.closest('[data-perch-discovery]'),source=scene?.dataset.perchSource||button.dataset.perchSource||'resting';
    const {perchAction:action,perchChoice:choice}=button.dataset;
    const key=(scene||button).dataset.perchKey,first=perchContext(chosen(),source);
    const valid=()=>{
      const info=perchContext(chosen(),source);
      return info&&info.plan.key===key&&info.turn===first?.turn&&root.contains(button)&&!button.disabled&&button.getClientRects().length&&
        button.closest('.game-bird-sheet[open] .game-sheet-talk[open]')&&button.dataset.perchAction===action&&button.dataset.perchChoice===choice&&
        (scene?scene===button.closest('[data-perch-discovery]')&&scene.dataset.perchKey===key&&scene.dataset.perchSource===source&&
         scene.dataset.perchDiscovery===info.plan.itemId&&scene.dataset.perchBird===selected&&info.turn?.key===key:
         action==='open'&&!info.turn&&(button.dataset.perchSource||'resting')===source&&button.dataset.perchKey===key&&button.dataset.perchItem===info.plan.itemId);
    };
    if(!valid()||busy&&(!await settlePresentationPoll()||!valid()))return;
    const set=next=>{if(source==='resting')perchTurn=next;else homeFurnitureTurn.perch=next;};
    if(action==='open'&&!scene)set({key,reply:null});
    else if(action==='close'&&scene)set(null);
    else if(action==='choice'&&scene){
      const reply=answerPerchDiscovery(world,chosen(),first.context,key,choice);
      if(!reply)return;
      set({key,reply});
    }else return;
    render();
    const el=root.querySelector(action!=='close'?'[data-perch-discovery] [role=status]':source==='resting'?'[data-perch-action=open]':'[data-home-furniture-result]');
    el?.focus({preventScroll:true});el?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function noticeObservationContext(b){
    if(!alive||!sheetOpen||panel!=='garden'||selected!==b?.id||document.hidden||
      document.body.dataset.gameViewBlocked||fieldPending||economyPending||homeGoodbyePending||error||careRub||
      endingPlayer?.active()||currentHomeResponse()||homeFurnitureTurn||homeSwing||homeLadder||homeBath||homeBoat||homeDew||homeRain)return null;
    const states=toyLookStates();
    if(states.get(b.id)!=='noticed')return null;
    const context={source:'noticed',noticed:true,viewKey:JSON.stringify([world.worldId,b.id,b.bornTick,fieldViewRequest,careGeneration,currentSet(world)])};
    const plan=startToyObservation(world,b,context);
    return plan?{context,plan,states}:null;
  }
  function noticeObservationScene(b,turn){
    const info=noticeObservationContext(b);
    if(!info){noticeObservationTurn=null;return '';}
    const active=turn?.key===info.plan.key&&turn.states===info.states?turn:null;
    if(turn&&!active)noticeObservationTurn=null;
    if(!active)return `<button type="button" data-notice-observation="open" data-observation-key="${escape(info.plan.key)}" style="min-height:44px">${escape(info.plan.title)}を いっしょに みる</button>`;
    return toyObservationScene(b,info.plan,active.reply,'noticed');
  }
  async function useNoticeObservation(button){
    const b=chosen(),info=noticeObservationContext(b),action=button.dataset.noticeObservation,choice=button.dataset.observationChoice;
    const box=button.closest('[data-home-toy-invitation]'),scene=button.closest('[data-toy-observation]'),key=scene?.dataset.observationKey||button.dataset.observationKey;
    const current=()=>{
      const now=noticeObservationContext(chosen());
      return now&&info&&now.plan.key===info.plan.key&&now.states===info.states&&key===now.plan.key&&
        box&&root.contains(button)&&button.closest('.game-bird-sheet[open]')?.dataset.birdId===selected&&button.getClientRects().length&&
        !button.disabled&&button.dataset.noticeObservation===action&&button.dataset.observationChoice===choice&&
        (scene?scene===button.closest('[data-toy-observation]')&&scene.dataset.toyObservation===now.plan.itemId&&scene.dataset.observationKey===key&&scene.dataset.observationSource==='noticed':button.dataset.observationKey===key);
    };
    if(!current()||busy&&(!await settlePresentationPoll()||!current()))return;
    if(action==='open'&&!scene){
      noticeObservationTurn={key,states:info.states,reply:null};
    }else if(noticeObservationTurn?.key===key&&noticeObservationTurn.states===info.states&&scene?.dataset.toyObservation===info.plan.itemId){
      if(action==='close'){
        noticeObservationTurn=null;
      }else if(action==='choice'){
        const reply=answerToyObservation(world,chosen(),info.context,key,choice);
        if(!reply)return;
        noticeObservationTurn={key,states:info.states,reply};
      }else return;
    }else return;
    render();
    const target=root.querySelector(action==='close'?'[data-notice-observation=open]':'[data-toy-observation][data-observation-source=noticed] [role=status]');
    target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function roomToyOffer(bird){
    if(panel!=='garden'||world.field.place!=='home'||toyLookStates().get(bird.id)!=='noticed')return '';
    const plan=homeToyInterest(world,bird);
    if(!plan)return '';
    const gap=placedLeafGap(),ready=plan.interest==='approach';
    const observation=gap&&world.birds.filter(b=>b.home==='resident').length===1?
      trialResponse(world,bird,'leaf',gap)[2]:plan.name+'を '+(ready?'近くで 見たいみたい。':'そっと 見てるよ。');
    const game=tapPlan(bird);
    return `<section data-home-toy-invitation aria-label="おもちゃに きづいたよ"><p class="game-small">${escape(observation)}</p>${game?tapScene(bird,game):noticeObservationScene(bird,noticeObservationTurn)}<div class="game-talk-choices"><button type="button" data-game-toy-invitation="join">${ready?'いっしょに あそぶ':'そばに いる'}</button><button type="button" data-game-toy-invitation="watch">そっと見守る</button></div></section>`;
  }
  function signalFor(b){
    if(!sheetOpen||panel!=='garden'||b.id!==selected||error||fieldPending||document.hidden||
       document.body.dataset.gameViewBlocked||endingPlayer?.active()||currentHomeResponse()||
       firstCareText(true)||careFeedback||lastReply)return null;
    if(firstCareExchange?.playing)return firstCareLead(b);
    const lead=homeSignal(world,b);
    if(!lead)return null;
    const same=x=>x?.worldId===lead.worldId&&x.revision===lead.revision&&x.birdId===lead.birdId;
    if(same(signalReply))return signalReply;
    // The letter opens the same encounter even when idle room motion is off.
    if(sheetReturn?.welcome&&sheetReturn.birdId===b.id&&sheetReturn.worldId===world.worldId&&
       sheetReturn.welcome.revision===world.revision&&sheetReturn.welcome.generation===careGeneration)return lead;
    if((signalLead?.companion||signalLead?.water)&&signalLead.worldId===world.worldId&&signalLead.birdId===b.id){
      const fresh=homeMemorySignal(world,b,null,null,playedMemorySignals);
      if(fresh?.memoryId===signalLead.memoryId)return fresh;
    }
    // A real, still-visible look at a toy/picture keeps its original choice.
    if((roomArtOffer(b)||roomToyOffer(b))&&(!same(signalLead)||!poseEnabled()))return null;
    if(!same(signalLead)){
      const onlyResident=world.birds.filter(bird=>bird.home==='resident'&&isAlive(world,bird)).length===1;
      const fresh=homeMemorySignal(world,b,null,null,playedMemorySignals);
      if(fresh?.water)return fresh;
      return onlyResident&&!poseEnabled()?lead:null;
    }
    if(signalLead.companion||signalLead.water||signalLead.memoryId&&playedMemorySignals.has(signalLead.memoryId))return lead;
    return signalLead;
  }
  function signalGardenDestination(w,bird,signal=null){
    if(w.encounters.garden.open||w.encounters.raptor.active||w.encounters.active||w.encounters.queue.length||
      !homeSignal(w,bird)||bird.needs.energy<60)return null;
    const place=signal?.water?homeWaterRecallDestination(w,bird,signal):bird.preference==='水浴び'?'mizukagami':'komorebi';
    if(!place)return null;
    const crow=crowAtOuting(w,place,[bird.id]);
    return crow?.retreat||crow?.phase==='visiting'?null:place;
  }
  function signalGardenOffer(bird,signal){
    return !signal.firstCare&&(!signal.memoryId||signal.water)&&!sheetReturn?.welcome?signalGardenDestination(world,bird,signal):null;
  }
  async function followSignalToGarden(button){
    const first=button.hasAttribute('data-first-garden-bird'),bird=chosen(),signal=signalFor(bird);
    const offer=button.closest('.game-bird-sheet[open] [data-home-signal-offer]');
    if(busy||fieldPending||careRub||!offer||!signal||signal.worldId!==world.worldId)return;
    const view=fieldViewRequest,expected=economyToken(world),place=button.dataset.signalGarden;
    if(first?(!signal.firstCare||!signal.choice||Number(offer.dataset.firstPlay)!==view||bird.id!==button.dataset.firstGardenBird)
      :(Number(button.dataset.signalView)!==view||Number(button.dataset.signalRevision)!==world.revision||
        bird.id!==button.dataset.signalBird||signalGardenOffer(bird,signal)!==place||
        (signal.water?signal.memoryId:null)!==(offer.dataset.waterSignal||null)||signal.water&&
        (Number(offer.dataset.waterSignalView)!==view||Number(offer.dataset.waterSignalRevision)!==world.revision)))return;
    const current=()=>alive&&world.worldId===expected.worldId&&view===fieldViewRequest&&sheetOpen&&selected===bird.id&&panel==='garden'&&!document.hidden&&
      !document.body.dataset.gameViewBlocked;
    let entered=false,committed;
    fieldPending=true;
    try{
      committed=await mutate(w=>{
        if(first){entered=encounterSystem.enterGarden(w,expected,bird.id).changed;return w;}
        if(w.worldId!==expected.worldId||w.revision!==expected.revision||encounterController?.hasCrowPending()||
          signalGardenDestination(w,findBird(w,bird.id),signal)!==place)return w;
        const next={...w,encounters:structuredClone(w.encounters)};
        if(!encounterSystem.selectGarden(next,place,expected).changed||next.encounters.active||next.encounters.queue.length)return w;
        next.encounters.gardenFriends.attendees=[bird.id];
        entered=true;return next;
      },'',current,{bump:false,advanceCurrent:false,recognizeEndings:first,renderAfter:false});
    }finally{fieldPending=false;}
    if(!current())return;
    if(!committed||!entered){
      if(committed)setMessage('にわの ようすが かわったよ。');
      else if(!first&&error){const failure=error;error='';setMessage(failure);}
      render();return;
    }
    fieldViewRequest++;cancelCareEffects();sheetOpen=false;panel='outdoors';encounterMode='outdoors';setMessage('');
    root.querySelector('.game-bird-sheet[open]')?.close();
    render();
    document.dispatchEvent(new document.defaultView.CustomEvent('buncho-show-play-choices'));
    if(!first&&encounterController?.showSoloArrival(bird.id))return;
    document.dispatchEvent(new document.defaultView.CustomEvent('buncho-game-garden',{detail:{gardenId:world.encounters.garden.id,worldId:world.worldId}}));
    const observation=encounterRoot?.querySelector('[data-companion-observation-key]');
    if(!observation){focusPanel();return;}
    observation.closest('details').open=true;
    observation.querySelector('button')?.focus({preventScroll:true});
    observation.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function signalOffer(bird,signal){
    if(!signal)return '';
    const family=homeFamilySignal(world,bird,signal);
    const companions=world.encounters.gardenFriends;
    const firstOuting=signal.firstCare&&signal.choice&&world.encounters.garden.id==='komorebi'&&!world.encounters.garden.open&&!world.encounters.raptor.active&&
      (!companions.accompany||companions.companions.length<4||companions.companions.includes(bird.id));
    const place=signalGardenOffer(bird,signal);
    const destination=place?`<button type="button" data-signal-garden="${place}" data-signal-bird="${escape(bird.id)}" data-signal-view="${fieldViewRequest}" data-signal-revision="${world.revision}" style="min-height:44px;white-space:normal">${signal.water?'また 水べへ':place==='mizukagami'?'水べへ いく':'木の そばへ いく'}</button>`:'';
    const trip=firstOuting?`<button type="button" data-first-garden-bird="${escape(bird.id)}" style="min-height:44px">${escape(bird.name)}と にわへ</button>`
      :homeMemoryGarden(world,bird,signal)?'<button id="game-memory-outing" type="button" data-game-memory-outing>この子と にわへ</button>':'';
    const reply=family?`<p class="game-small" role="status" data-home-family-signal="${escape(family.peer.id)}"><span class="game-mini-bird" aria-hidden="true">${birdSvg(family.peer.color,family.peer.stage,family.pose)}</span> <strong>${escape(family.peer.name)}</strong>も、${escape(family.line)}</p>`:'';
    const memory=signal.companion?` data-companion-signal="${escape(signal.memoryId)}" data-companion-view="${fieldViewRequest}" data-companion-revision="${signal.revision}"`
      :signal.water?` data-water-signal="${escape(signal.memoryId)}" data-water-signal-view="${fieldViewRequest}" data-water-signal-revision="${signal.revision}"`
      :signal.memoryId?' data-home-memory-signal':'';
    const touch=signal.companion||signal.water||place?' style="min-height:44px"':'';
    return `<section data-home-signal-offer${signal.firstCare?` data-first-play="${signal.view}"`:memory} aria-label="${signal.companion?'親子の しぐさ':signal.water?'水べの おもいで':signal.memoryId?'庭の おもいで':'ふたりの あいず'}"><p class="game-small" role="status">${escape(signal.line)}</p>${signal.inherited?'':reply}<div class="game-talk-choices"><button type="button" id="game-signal-copy" data-signal-answer="copy"${touch}>${signal.companion?'いっしょに やる':'まねする'}</button><button type="button" id="game-signal-stay" data-signal-answer="stay"${touch}>${signal.companion||signal.water?'そっと みる':'そばにいる'}</button>${destination}</div>${signal.inherited?reply:''}${trip}</section>${encoreMarkup(bird)}`;
  }
  function memoryGardenFor(bird,choice=memoryGarden?.choice,exchange=memoryGarden?.exchange){
    if(!memoryGarden||!sheetOpen||panel!=='garden'||error||fieldPending||document.hidden||
       document.body.dataset.gameViewBlocked||endingPlayer?.active())return null;
    return homeMemoryGarden(world,bird,{...memoryGarden,revision:world.revision},choice,{alreadyOpen:true,exchange});
  }
  function backFromMemoryGarden(){
    memoryGarden=null;render();
    (root.querySelector('#game-memory-outing')||root.querySelector('#game-sheet-close'))?.focus({preventScroll:true});
  }
  function reunionMemories(child){
    if(!sheetOpen||panel!=='garden'||selected!==child.id||sheetReturn?.birdId!==child.id||
       sheetReturn.worldId!==world.worldId||child.home!=='visitor'||!familyReunionOffer(world,child.id)?.ready)return [];
    const parents=homeCompanionCandidates(world,child).filter(b=>b.home==='resident'&&child.parents.includes(b.id));
    if(!parents.length)return [];
    const departure=world.journal.findIndex(e=>e.kind==='depart'&&e.ids.includes(child.id)&&
      e.condition==='成鳥の独立の相談を利用者が承諾した');
    if(departure<0)return [];
    const departed=world.journal[departure];
    const memories=new Map(),sources=new Map(),presentParents=new Map(parents.map(b=>[b.id,b]));
    for(let i=0;i<departure;i++){
      const entry=world.journal[i];
      if(entry.kind===COMPANION_WATER_MEMORY){
        const childIndex=entry.ids.indexOf(child.id),parent=presentParents.get(entry.ids[1-childIndex]);
        if(childIndex>=0&&parent&&child.needs.energy>=40&&child.action.kind!=='nest'&&canFollowWaterHome(world,parent)&&
           entry.tick<=departed.tick&&entry.at<=departed.at){
          const {choice}=entry.data;
          memories.set(parent.id+':water:'+choice,{entry,parent,water:true,memory:{observation:companionWaterScenes[choice]}});
        }
        continue;
      }
      const parent=presentParents.get(entry.ids[0]);
      if(!parent)continue;
      if(entry.kind===COMPANION_GARDEN_MEMORY){
        sources.set(parent.id+':'+entry.data.choice,entry);
        continue;
      }
      if(entry.kind===COMPANION_FAMILY_MEMORY&&entry.ids[1]===child.id){
        const approach=entry.data.gardenChoice,key=parent.id+':'+approach;
        const source=sources.get(key),pose=companionFamilyRecall(entry,source);
        if(!pose)continue;
        const observation=approach==='listen'?'葉の おと':'えだの ひかり';
        memories.set(key,{entry,parent,memory:{approach,observation},pose});
        continue;
      }
      if(entry.kind!=='family-garden-memory'||entry.ids[1]!==child.id)continue;
      const memory=familyDiscoveryMemory(entry);
      if(!memory||!world.expedition?.entries.some(e=>e.path===memory.path&&e.completedTick!==null&&
        e.completedTick<=entry.tick&&expeditionObservations(e).some(o=>o.approach===memory.approach)))continue;
      const key=parent.id+':'+memory.path+':'+memory.approach;
      memories.delete(key);
      memories.set(key,{entry,parent,memory});
    }
    return [...memories.values()].reverse();
  }
  function reunionWaterScene(child,parent,entry,choice){
    const birds=[parent,child],base=new URL('../',GAME_ART).href,roles=['親','子'];
    const indices=birds.map(bird=>entry.ids.indexOf(bird.id));
    const saved=birds.map((bird,index)=>({...bird,stage:entry.data.stages[indices[index]]}));
    const replies=indices.map(index=>entry.data.replies[index]);
    const waterButton=(value,label)=>`<button type="button" data-reunion-water="${value}" aria-pressed="${choice===value}" style="min-height:44px;white-space:normal">${label}</button>`;
    const current=choice?`<div data-reunion-water-now tabindex="-1"><p class="game-small"><strong>また あえた いま · ${companionWaterScenes[choice]}</strong></p>${renderWaterComparison(birds,choice,{base,roles})}</div>`:'';
    return `<div class="game-reply" data-reunion-scene data-reunion-water-scene="${escape(entry.id)}"><div data-reunion-water-past><p class="game-small"><strong>あのときの ${companionWaterScenes[entry.data.choice]}</strong></p>${renderWaterComparison(saved,entry.data.choice,{base,replies,roles})}</div><div class="game-talk-choices">${waterButton('ripple','水の わを つくる')}${waterButton('mirror','水を そっと のぞく')}</div>${current}</div>`;
  }
  function reunionMemoryScene(child,choices){
    if(!choices.length){if(sheetReturn)delete sheetReturn.reunionMemory;return '';}
    const selection=sheetReturn.reunionMemory;
    const chosen=selection?.arrivedTick===child.arrivedTick?choices.find(c=>c.entry.id===selection.id):null;
    const parentLabel=parent=>diaryDiscoveryBirdLabel(parent,world.birds);
    const buttons=choices.map(({entry,parent,memory})=>`<button type="button" id="game-reunion-memory-${escape(entry.id)}" data-reunion-memory="${escape(entry.id)}" aria-pressed="${entry.id===chosen?.entry.id}" style="min-height:44px;overflow-wrap:anywhere">${escape(memory.observation)}<br>${parentLabel(parent)}と</button>`).join('');
    let scene='';
    if(chosen?.water)scene=reunionWaterScene(child,chosen.parent,chosen.entry,selection.waterChoice);
    else if(chosen){
      const {parent,memory,entry,pose:remembered}=chosen;
      const name=diaryDiscoveryBirdLabel(child,world.birds),older=parentLabel(parent);
      const listen=memory.approach==='listen',still=!remembered&&memory.actions[1]==='rest';
      const pose=still?'rest':listen?'talk':'look';
      const faces=remembered?[remembered,listen?remembered:remembered==='left'?'right':'left']
        :still?['rest','rest']:listen?['right','left']:['right','right'];
      const past=remembered
        ?`${name}は、${escape(entry.result)}${entry.data.approach==='own'?older+'も その しぐさを まねした。':''}`
        :`${older} · ${escape(memory.reactions[0])}<br>${name} · ${escape(memory.reactions[1])}`;
      const finish=listen?(remembered==='rest'?'left':'rest'):(remembered==='back'?'tilt':'back');
      const finishLine=listen?(finish==='left'?'顔を あげて、おとを ききとどけたよ。':'おへんじを きいて、となりに すわったよ。')
        :'ひかりを 見つけた ところで、おやが くるのを まったよ。';
      const reply=remembered?`${name}が おとなの すがたで、あの しぐさを したよ。 ${older}${listen?'も おなじ しぐさで こたえた。':'が ひかりの ほうを むいた。'} ${name}は、${finishLine}`
        :still?`${name}が ${older}の そばに 並んだよ。`
        :listen?`${name}が リズムで 合図。 ${older}が 小さく こたえたよ。`
        :`${name}が にわの ほうを 見たよ。 ${older}も そちらを 向いたよ。`;
      const pair=[child,parent].map((b,i)=>`<span data-reunion-bird="${escape(b.id)}" data-reunion-pose="${remembered?faces[i]:pose}" aria-hidden="true" style="display:inline-block;width:54px">${birdSvg(b.color,b.stage,faces[i])}</span>`).join('');
      const last=remembered?`<span data-reunion-finish="${escape(child.id)}" aria-hidden="true" style="display:inline-block;width:54px">${birdSvg(child.color,child.stage,finish)}</span>`:'';
      scene=`<div class="game-reply" role="status" data-reunion-scene data-reunion-approach="${memory.approach}"><strong>あのとき</strong><br>${past}<br><strong>また あえた いま</strong><br>${pair}${last}<br>${reply}</div>`;
    }
    return `<details data-game-details="reunion-memory-${escape(child.id)}" data-reunion-memories data-view="${fieldViewRequest}" data-revision="${world.revision}"><summary style="min-height:44px;padding:.65rem .1rem;cursor:pointer">おやと おもいでを ひらく</summary><div class="game-talk-choices">${buttons}</div>${scene}</details>`;
  }
  // Only the two actual hatch records, from before the approved departure,
  // may be shown as the origin of this sibling reunion.
  function siblingReunionChoices(child){
    if(!child||!sheetOpen||panel!=='garden'||selected!==child.id||sheetReturn?.birdId!==child.id||
       sheetReturn.worldId!==world.worldId||child.home!=='visitor'||!familyReunionOffer(world,child.id)?.ready)return [];
    const departure=world.journal.findIndex(e=>e.kind==='depart'&&e.ids.includes(child.id)&&
      e.condition==='成鳥の独立の相談を利用者が承諾した');
    if(departure<0)return [];
    const departed=world.journal[departure],past=world.journal.slice(0,departure);
    const hatch=bird=>past.find(e=>e.kind==='hatch'&&e.ids[0]===bird.id&&e.tick<=departed.tick&&e.at<=departed.at);
    const first=hatch(child);
    if(!first)return [];
    const recorded=child.parents.filter(id=>first.ids.slice(1).includes(id));
    // The journal's array order, event sequence and dates must all support the
    // shared memory. A visit after independence is not their childhood.
    const eventNumber=entry=>/^e\d+$/.test(entry.id)?Number(entry.id.slice(1)):NaN;
    return homeCompanionCandidates(world,child).filter(bird=>bird.home==='resident').flatMap(peer=>{
      const second=hatch(peer);
      if(!second||!recorded.some(id=>peer.parents.includes(id)&&second.ids.slice(1).includes(id)))return [];
      const start=Math.max(past.indexOf(first),past.indexOf(second));
      const lower=Math.max(eventNumber(first),eventNumber(second)),upper=eventNumber(departed);
      const water=past.findLast((entry,index)=>entry.kind===COMPANION_WATER_MEMORY&&
        entry.ids.length===2&&entry.ids.includes(child.id)&&entry.ids.includes(peer.id)&&
        index>start&&Number.isSafeInteger(eventNumber(entry))&&eventNumber(entry)>lower&&eventNumber(entry)<upper&&
        entry.tick>=Math.max(first.tick,second.tick)&&entry.tick<=departed.tick&&
        entry.at>=Math.max(first.at,second.at)&&entry.at<=departed.at);
      return [{peer,first,second,water,key:JSON.stringify([peer.id,first.id,second.id,departed.id,water?.id??null])}];
    });
  }
  function siblingReunionWater(birds,entry,ready,current,label,action){
    const base=new URL('../',GAME_ART).href,roles=['左','右'],choice=entry.data.choice;
    const indices=birds.map(bird=>entry.ids.indexOf(bird.id));
    const saved=birds.map((bird,i)=>({...bird,stage:entry.data.stages[indices[i]]}));
    const pastReplies=indices.map(i=>entry.data.replies[i]);
    const other=choice==='ripple'?'mirror':'ripple';
    const past=`<section data-sibling-water-past="${escape(entry.id)}"><p class="game-small"><strong>ふたりが 水べで あそんだ日</strong> ${day(entry.tick)} · ${companionWaterScenes[choice]}</p>${renderWaterComparison(saved,choice,{base,roles,replies:pastReplies,compact:true})}${ready?`<div class="game-talk-choices">${action('water-same','あの日と おなじ '+companionWaterScenes[choice],entry.id)}${action('water-other','こんどは '+companionWaterScenes[other],entry.id)}</div>`:''}</section>`;
    if(!ready||!['water-same','water-other'].includes(current))return {past,result:''};
    const next=current==='water-same'?choice:other;
    const replies=birds.map(bird=>companionWaterReply(bird,next));
    // Only comparing the same activity can show continuity or change.
    const comparison=current==='water-same'?birds.map((bird,i)=>{
      const samePose=pastReplies[i][0]===replies[i][0],sameStage=saved[i].stage===bird.stage;
      return `<p class="game-small" data-sibling-water-compare="${escape(bird.id)}" data-past-stage="${saved[i].stage}" data-current-stage="${bird.stage}" data-same-pose="${samePose}"><strong>${label(bird)}</strong> · ${sameStage?'すがたは あの日と おなじ':STAGES[saved[i].stage]+'から '+STAGES[bird.stage]+'に'}。しぐさは ${samePose?'あの日と おなじだね。':'あの日とは ちがうね。'}</p>`;
    }).join(''):'';
    const result=`<div data-sibling-reunion-result="${current}" data-sibling-water-now="${next}" role="status" tabindex="-1"><p class="game-small"><strong>いまの ふたりなら · ${companionWaterScenes[next]}</strong></p>${renderWaterComparison(birds,next,{base,roles,replies,compact:true})}${comparison}</div>`;
    return {past,result};
  }
  function siblingReunionScene(child,choices){
    if(!choices.length){if(sheetReturn)delete sheetReturn.siblingReunion;return '';}
    const state=sheetReturn.siblingReunion;
    const found=state?.revision===world.revision&&state.arrivedTick===child.arrivedTick?
      choices.find(item=>item.key===state.key):null;
    if(state&&!found)delete sheetReturn.siblingReunion;
    const label=bird=>diaryDiscoveryBirdLabel(bird,allBirds(world));
    const portrait=(bird,stage,pose)=>`<span class="game-mini-bird" aria-hidden="true" style="display:block;width:48px;margin:.15rem auto">${birdSvg(bird.color,stage,pose)}</span>`;
    const choicesHtml=choices.map(item=>`<button type="button" data-sibling-reunion-select="${escape(item.key)}" aria-pressed="${item===found}" style="min-height:44px;min-width:0;overflow-wrap:anywhere">${portrait(item.peer,item.peer.stage,'left')}${label(item.peer)}<br>きょうだい</button>`).join('');
    let scene='';
    if(found){
      const {peer,first,second,water}=found,birds=[child,peer],ready=growthSiblingReady(child,peer);
      const past=birds.map((bird,i)=>`<div data-sibling-reunion-hatch="${escape(i?second.id:first.id)}" data-sibling-reunion-past-bird="${escape(bird.id)}" style="min-width:0;overflow-wrap:anywhere">${portrait(bird,'chick','rest')}<strong>${label(bird)}</strong><p>${day((i?second:first).tick)}</p></div>`).join('');
      const action=(value,title,source)=>`<button type="button" data-sibling-reunion-action="${value}"${source?` data-sibling-water-source="${escape(source)}"`:''} aria-pressed="${state.action===value}" style="min-height:44px;white-space:normal;overflow-wrap:anywhere">${title}</button>`;
      const current=state.action;
      const waterScene=water?siblingReunionWater(birds,water,ready,current,label,action):{past:'',result:''};
      const lead=current==='visitor'?0:1;
      const replies=['visitor','resident','rest'].includes(current)?(current==='rest'||!ready?birds.map(()=>['rest','そっと ひとやすみ。']):
        birds.map((bird,i)=>gentleHomeReply(bird,i===lead?'call':'wait'))):null;
      const result=replies?`<div data-sibling-reunion-result="${current}" role="status" tabindex="-1"><p class="game-small"><strong>また あえた いま</strong></p><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.4rem;text-align:center">${birds.map((bird,i)=>`<div data-sibling-reunion-bird="${escape(bird.id)}" data-pose="${replies[i][0]}" style="min-width:0;overflow-wrap:anywhere"><small>${current==='rest'||!ready?'ひとやすみ':i===lead?'先に あいず':'おへんじ'}</small>${portrait(bird,bird.stage,replies[i][0])}<strong>${label(bird)}</strong><p>${escape(replies[i][1])}</p></div>`).join('')}</div></div>`:'';
      scene=`<div data-sibling-reunion-pair="${escape(found.key)}"><p class="game-small"><strong>それぞれが 生まれたころ</strong></p><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.4rem;text-align:center">${past}</div><p class="game-small">いま、どっちが 先に あいずする？</p><div class="game-talk-choices">${ready?action('visitor','あそびに 来た子から')+action('resident','おうちの子から'):''}${action('rest','そっと 見守る')}</div>${waterScene.past}${waterScene.result||result}</div>`;
    }
    return `<details data-game-details="sibling-reunion-${escape(child.id)}" data-sibling-reunion="${escape(child.id)}" data-world="${escape(world.worldId)}" data-view="${fieldViewRequest}" data-revision="${world.revision}" data-arrived="${child.arrivedTick}"><summary style="min-height:44px;padding:.65rem .1rem;cursor:pointer">きょうだいと また あえたね</summary><div class="game-talk-choices" role="group" aria-label="きょうだいを えらぶ">${choicesHtml}</div>${scene}</details>`;
  }
  async function playSiblingReunion(button){
    const card=button.closest('.game-bird-sheet[open] [data-sibling-reunion][open]');
    if(!card||!root.contains(button))return;
    const child=chosen(),session=sheetReturn,state=session?.siblingReunion,view=fieldViewRequest;
    const revision=world.revision,worldId=world.worldId,key=button.dataset.siblingReunionSelect,action=button.dataset.siblingReunionAction,source=button.dataset.siblingWaterSource;
    const current=()=>alive&&sheetReturn===session&&session?.siblingReunion===state&&chosen()?.id===child?.id&&
      fieldViewRequest===view&&world.revision===revision&&world.worldId===worldId&&
      card.dataset.siblingReunion===child.id&&card.dataset.world===worldId&&card.dataset.view===String(view)&&
      card.dataset.revision===String(revision)&&card.dataset.arrived===String(child.arrivedTick)&&
      root.contains(card)&&card.contains(button)&&card.open&&!button.disabled&&button.dataset.siblingReunionSelect===key&&
      button.dataset.siblingReunionAction===action&&button.dataset.siblingWaterSource===source&&!fieldPending&&!economyPending&&!homeGoodbyePending&&
      !document.hidden&&!document.body.dataset.gameViewBlocked&&!endingPlayer?.active();
    if(!current()||busy&&(!await settlePresentationPoll()||!current()))return;
    const found=siblingReunionChoices(chosen()).find(item=>item.key===(key??state?.key));
    if(!found)return;
    if(key){delete session.reunionMemory;session.siblingReunion={key,revision,arrivedTick:child.arrivedTick};}
    else if(state?.revision===revision&&state.arrivedTick===child.arrivedTick&&
      card.querySelector('[data-sibling-reunion-pair]')?.dataset.siblingReunionPair===found.key&&
      (['visitor','resident','rest'].includes(action)&&source===undefined&&(action==='rest'||growthSiblingReady(child,found.peer))||
       ['water-same','water-other'].includes(action)&&found.water&&source===found.water.id&&
       card.querySelector('[data-sibling-water-past]')?.dataset.siblingWaterPast===source&&
       growthSiblingReady(child,found.peer)))
      session.siblingReunion={key:found.key,revision,arrivedTick:child.arrivedTick,action};
    else return;
    render();
    const focus=root.querySelector(key?'[data-sibling-reunion-action]':'[data-sibling-reunion-result]');
    focus?.focus({preventScroll:true});focus?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function birdSheet(){
    const b=chosen(),trip=memoryGardenFor(b);
    if(trip)return renderMemoryGarden(trip,{base:new URL('../',GAME_ART).href,
      portrait:(bird,pose)=>birdSvg(bird.color,bird.stage,pose)});
    memoryGarden=null;
    const urgent=!isAlive(world,b)||lifeStatus(world,b)?.condition;
    const health=`${renderLifeSummary(world,b)}<button id="game-sheet-health" type="button" data-game-panel="${isAlive(world,b)?'health':'memorial'}">${isAlive(world,b)?'健康・病院・お留守番':'思い出の庭へ'}</button>`;
    if(isAlive(world,b)&&b.home!=='departed'&&['egg','chick'].includes(b.stage))return nestlingSheet(b,health,urgent);
    const signal=signalFor(b),interest=roomArtOffer(b)||roomToyOffer(b);
    const share=currentDiaryDiscovery(b);
    const familyPlay=renderCompanionFamilyScene(b);
    const sharing=share?diaryDiscoveryScene(b,share):renderGrowthHome(b)||renderHomeExchange(b)||familyPlay||renderCompanionMemoryScene(b);
    const reunionChoices=reunionMemories(b),reunion=reunionMemoryScene(b,reunionChoices);
    const siblingChoices=siblingReunionChoices(b),siblingReunion=siblingReunionScene(b,siblingChoices);
    const leadWithReunion=reunionChoices.some(choice=>choice.pose||choice.water);
    const fromDiary=sheetReturn?.discovery||sheetReturn?.homeExchange||sheetReturn?.companionMemory||sheetReturn?.growth,back=fromDiary?'日記へ もどる':'とじる';
    const canContinue=!sharing&&!fromDiary&&!sheetReturn?.welcome;
    const pair=canContinue?pairGuideReturnFor(b):null;
    const water=canContinue&&!pair?waterReturnFor(b):null;
    const glade=canContinue&&!pair?gladeReturnFor(b):null;
    return `<header class="game-sheet-heading"><div><div><h2 id="game-sheet-title">${escape(b.name)}</h2><p>${STAGES[b.stage]} · ${signal&&firstCareExchange?.playing?'ふれあい':ACTIONS[b.action.kind]}</p></div>${carePortrait(b)}</div><button id="game-sheet-close" type="button" data-game-close-bird aria-label="${fromDiary?back:'文鳥の操作をとじる'}">${back}</button></header>${careGesture?.birdId===b.id?`<span class="game-sheet-cheer" aria-hidden="true">${careGesture.kind==='feed'?'もぐもぐ':'♪'}</span>`:''}${urgent?health:''}${leadWithReunion?reunion:''}${siblingReunion}${sharing}${pair?renderPairGuideReturn(pair):glade?renderGladeReturn(b,glade):water?renderWaterReturn(b,water)+waterPaperOffer(b,water):familyPlay?'':signalOffer(b,signal)||interest}${careControls(b)}${urgent?'':health}${leadWithReunion?'':reunion}${friendGoodbye(b)}<details class="game-sheet-talk" data-game-details="sheet-talk"><summary>${panel==='garden'&&world.field.place==='home'?'あそぶ・もっと話す':'もっと話す'}</summary>${signal?interest:''}${rainAvailable(b)?rainPlay(b,homeRain,true):''}${canLookAtHome(b)?dewPlay(b,homeDew,true):''}${canBoatAtHome(b)?boatPlay(b,homeBoat?.turn,true,world.decor.equipped.paper,homeBoat?.choice):''}${homeSwingControls(b)}${homeLadderControls(b)}${homeBathControls(b)}${perchRestScene(b)}${homeFurnitureControls(b)}${homeFurnitureTurn?'':studyControls(b)}${talkControls(b)}</details>${error?`<p class="game-warning" role="alert">${escape(error)}</p>`:''}<footer class="game-sheet-footer"><button data-game-panel="settings">音・暮らしの設定</button><button type="button" data-game-panel="profile">${b.home==='visitor'?'名前・お迎え':'紹介・名前'}</button></footer>${!error&&message?`<p class="game-sheet-message" role="status">${escape(message)}</p>`:''}`;
  }
  function openBirdSheet(birdId,welcomeKey=null,discovery=null,homeExchange=null,companionMemory=null,growth=null){
    if(!welcomeKey&&!discovery&&!homeExchange&&!companionMemory&&!growth&&panel==='garden'&&world.field.place==='home'&&birdId===getProtagonistId(world))firstGuide.observe();
    const rest=!welcomeKey&&!discovery&&!homeExchange&&!companionMemory&&!growth&&birdId===selected&&captureRest(chosen());
    fieldViewRequest++;cancelCareEffects();encoreUsed=false;selected=birdId;sheetOpen=true;
    if(rest)restNotice=bindPerchRestNoticeToSheet(world,chosen(),perchSheetView(rest),rest);
    sheetReturn={birdId,worldId:world.worldId,discovery,homeExchange,companionMemory,growth};
    if(welcomeKey)sheetReturn.welcome={key:welcomeKey,revision:world.revision,generation:careGeneration};
    lastReply='';setMessage('');render();
  }
  function closeBirdSheet(restore=true){
    if(sheetOpen&&root.querySelector('.game-bird-sheet [data-water-return]'))waterReturn=null;
    if(sheetOpen&&root.querySelector('.game-bird-sheet [data-glade-home]'))gladeReturn=null;
    if(sheetOpen&&root.querySelector('.game-bird-sheet [data-pair-home]'))pairGuideReturn=null;
    const back=sheetReturn;sheetOpen=false;cancelCareEffects();root.querySelector('.game-panel-overlay')?.close();root.querySelector('.game-bird-sheet')?.close();
    const diaryOrigin=back?.discovery||back?.homeExchange||back?.companionMemory||back?.growth;
    if(diaryOrigin&&back.worldId===world.worldId&&panel==='garden'){
      panel='diary';fieldViewRequest++;sheetReturn=null;lastReply='';replyBird=null;
      if(findBird(world,diaryOrigin.previousBird))selected=diaryOrigin.previousBird;
      if(back.growth){
        const record=diaryGrowthRecord(back.birdId);
        if(matchesGrowthRecord(record,back.growth))diaryGrowthChoice={key:diaryGrowthKey(record),choice:back.growth.choice};
      }
      render();
      if(back.growth)focusGrowthDiary();
      else if(back.discovery)focusDiaryDiscovery(back.discovery.key);
      else if(back.companionMemory)focusCompanionMemory(diaryOrigin.id,diaryOrigin.childId);
      else focusDiaryExchange(diaryOrigin.key);
      return;
    }
    render();if(restore&&back?.worldId===world.worldId){
      const generation=careGeneration,view=fieldViewRequest;
      const focusBack=(deferred=false)=>{if(!alive||sheetOpen||generation!==careGeneration||view!==fieldViewRequest||back.worldId!==world.worldId)return;const active=document.activeElement;if(deferred&&active?.isConnected&&active!==document.body&&active!==document.documentElement&&!active.closest('.game-bird-sheet'))return;const visit=back.welcome?.key===welcomeViewKey()?root.querySelector('#game-welcome-visit'):null;const target=(visit?.getClientRects().length&&visit.dataset.welcomeBird===back.birdId?visit:null)||root.querySelector(`[data-garden-household="${back.birdId}"]`)||root.querySelector('.game-panel-overlay[open] [data-game-open-bird]')||root.querySelector(`[data-game-scene-select][data-bird-id="${back.birdId}"]`)||root.querySelector('#game-open-bird');target?.focus({preventScroll:true});};
      focusBack();root.ownerDocument.defaultView.requestAnimationFrame(()=>focusBack(true));
    }
  }
  function sheetCancel(ev){if(ev.target.matches('.game-successor-dialog')){ev.preventDefault();if(!successorBusy)closeSuccessorDialog();return;}if(ev.target.matches('.game-independence-dialog')){ev.preventDefault();if(!independenceBusy)closeIndependenceDialog();return;}if(ev.target.matches('.game-draw-result')){ev.preventDefault();dismissDrawResult();return;}if(ev.target.matches('.game-adoption-dialog')){ev.preventDefault();if(!adoptionBusy)closeAdoptionDialog();return;}if(ev.target.matches('.game-panel-overlay')){ev.preventDefault();closePanel();return;}if(ev.target.matches('.game-reset-dialog')){ev.preventDefault();if(!resetPending)closeResetDialog();return;}if(ev.target.matches('.game-bird-sheet')){ev.preventDefault();if(memoryGarden)backFromMemoryGarden();else closeBirdSheet();}}
  async function returnRaptorHome(isCurrent=()=>true,resetCamera=false){
    if(!alive||!isCurrent())return false;
    const view=++fieldViewRequest,valid=()=>alive&&isCurrent()&&view===fieldViewRequest;
    cancelCareEffects();sheetOpen=false;closeResetDialog(false);closeAdoptionDialog(false);closeIndependenceDialog(false);drawResult=null;const draw=root.querySelector('.game-draw-result');if(draw?.open)draw.close();
    const committed=await mutate(w=>{if(w.encounters.raptor?.active)escapeGardenRaptor(w,raptorToken(w));travelTo(w,'home');encounterSystem.leaveGarden(w,{worldId:w.worldId,revision:w.revision});return w;},'おうちに戻ったよ。ここなら安心。',valid,{bump:false,advanceCurrent:false});
    if(committed&&valid()){if(resetCamera)homePan=null;panel='garden';render();updateRaptorNotice(root,world);root.querySelector('[data-game-open-bird]')?.focus({preventScroll:true});}return committed;
  }
  function leaveForHome(w){
    travelTo(w,'home');
    return w.encounters.garden.open&&encounterSystem.leaveGarden(w,{worldId:w.worldId,revision:w.revision}).changed;
  }
  function canFollowWaterHome(w,bird){
    return companionReady(w,bird)&&bird.needs.energy>=40&&bird.action.kind!=='nest';
  }
  function gardenDeparture(){
    return encounterController?.pairGuideDeparture()||encounterController?.gladeDeparture()||encounterController?.waterDeparture();
  }
  function gardenCarry(w,departure){
    if(departure?.pairGuide){
      const current=encounterController?.pairGuideDeparture(w);
      return current?.key===departure.key?{...current,answer:null}:null;
    }
    if(!departure?.glade)return waterCarry(w,departure);
    const current=encounterController?.gladeDeparture(w);
    return current?.key===departure.key?{...current,answer:null}:null;
  }
  function showGardenReturn(moment){
    pairGuideReturn=null;
    if(moment?.pairGuide){
      if(pairGuideHomeBirds(world,moment)){pairGuideReturn=moment;selected=moment.leadId;}
      return;
    }
    if(!moment?.glade){showWaterReturn(moment);return;}
    if(!gladeReturnAvailable(world,moment))return;
    gladeReturn=moment;selected=moment.birdId;
  }
  function showWaterReturn(moment){
    if(!moment||world.worldId!==moment.worldId||world.field.place!=='home'||world.encounters.garden.open)return;
    if(moment.familyWater&&!familyWaterHomeParent(world,moment))return;
    if(moment.friend||moment.pairKey||moment.familyWater){
      if(!canFollowWaterHome(world,findBird(world,moment.birdId)))return;
      selected=moment.birdId;
    }
    waterReturn=moment;
  }
  function waterCarry(w,departure){
    if(!departure||w.worldId!==departure.worldId||encounterController?.hasCrowPending()||crowScene(w)?.retreat||crowScene(w)?.phase==='visiting')return null;
    if(departure.familyWater){
      const latest=encounterController?.waterDeparture(w);
      return latest?.key===departure.key?{...latest,answer:null}:null;
    }
    if(departure.friend){
      const guest=friendGardenBirds(w,departure)?.[1];
      if(!guest||companionWaterReply(guest,departure.choice)[0]!==departure.pose)return null;
      return {worldId:w.worldId,birdId:guest.id,friend:true,choice:departure.choice,pose:departure.pose,answer:null};
    }
    const view=companionWaterObservation(w,{selectedBirdId:departure.birdId});
    if(view?.key!==departure.key||view.bird.id!==departure.birdId)return null;
    if(departure.pairKey){
      const comparison=companionWaterObservation(w,{selectedBirdId:departure.firstBirdId});
      if(comparison?.pairKey!==departure.pairKey||!canFollowWaterHome(w,view.bird))return null;
    }
    return {...departure,pose:companionWaterReply(view.bird,departure.choice)[0],answer:null};
  }
  const hasHomeOuting=()=>pairGuideReturnFor(chosen())||gladeReturnFor(chosen())||waterReturnFor(chosen());
  // Bind each choice to the world, visit, resident and screen that produced it.
  const guestActions=new WeakMap();
  let guestOpened=null;
  const guestRecallButtons=new WeakMap(),guestRecallPlayButtons=new WeakMap();
  let guestRecallRender=null,guestRecallArrival=null;
  const recallDiaryView=()=>({...guestView(),diaryBird:diaryBirdId()});
  function recallDiaryReady(){
    return alive&&pagePresent&&root.isConnected&&panel==='diary'&&!sheetOpen&&!document.hidden&&
      !document.body.dataset.gameViewBlocked&&!endingPlayer?.active()&&!awayReturnRequest&&!economyPending&&!careRub;
  }
  function recallDiaryMarkup(birdId=null){
    return renderGuestGardenRecallDiary(world,birdId,{...recallDiaryView(),
      busy:!recallDiaryReady()||fieldPending||!!busy&&!pollFlight});
  }
  function bindGuestRecall(overlay){
    guestRecallRender=null;
    const buttons=overlay.querySelectorAll('[data-guest-recall-key][data-guest-recall-mode]');
    const playButtons=guestRecallArrival&&overlay.querySelector('[data-guest-recall-offer]')?
      overlay.querySelectorAll('[data-guest-sheet] [data-guest-action="garden-play"]'):[];
    if(!playButtons.length&&(!buttons.length||!recallDiaryReady()))return;
    const owner=guestRecallRender={view:fieldViewRequest,selected,focus:diaryBirdId(),notice:encoreNotice,
      snapshot:JSON.stringify(world),revision:world.revision,worldId:world.worldId};
    for(const button of playButtons)guestRecallPlayButtons.set(button,{owner,arrival:guestRecallArrival,token:guestActions.get(button)});
    for(const button of buttons){
      const token=guestGardenRecallToken(world,recallDiaryView(),button.dataset.guestRecallKey,button.dataset.guestRecallMode);
      if(token)guestRecallButtons.set(button,{owner,token});
    }
  }
  async function chooseGuestRecall(button){
    const ticket=guestRecallButtons.get(button),owner=ticket?.owner,token=ticket?.token;
    if(!owner||!token)return;
    const valid=()=>recallDiaryReady()&&guestRecallRender===owner&&guestRecallButtons.get(button)===ticket&&
      root.contains(button)&&button.closest('.game-panel-overlay[open] [data-guest-garden-diary]')&&
      button.getClientRects().length&&!button.disabled&&
      token.sourceKey===button.dataset.guestRecallKey&&token.mode===button.dataset.guestRecallMode&&
      fieldViewRequest===owner.view&&selected===owner.selected&&diaryBirdId()===owner.focus&&
      owner.worldId===world.worldId&&owner.notice===encoreNotice;
    if(!valid()||fieldPending)return;
    if(busy){const flight=pollFlight;if(!flight)return;await flight.promise;if(busy||!valid()||fieldPending)return;}
    if(owner.revision!==world.revision||owner.snapshot!==JSON.stringify(world))return;
    let arrived=null,committed=false;
    fieldPending=true;
    try{
      committed=await mutate(w=>{
        if(!valid()||JSON.stringify(w)!==owner.snapshot)return w;
        const plan=guestGardenRecallPlan(w,recallDiaryView(),token);
        if(!plan)return w;
        const next={...w,encounters:structuredClone(w.encounters)};
        if(!encounterSystem.selectGarden(next,plan.gardenId,token).changed)return w;
        const attendees=next.encounters.gardenFriends.attendees;
        if(!attendees.includes(plan.residentId)){
          if(attendees.length>=4)return w;
          attendees.push(plan.residentId);
        }
        const candidate={...plan,arrivedRevision:next.revision,arrivedView:fieldViewRequest+1};
        const offer=guestGardenRecallOffer(next,{...guestView(),panel:'outdoors',selected:plan.residentId,view:candidate.arrivedView},candidate);
        if(!offer)return w;
        arrived=candidate;
        return next;
      },'',valid,{bump:false,advanceCurrent:false,recognizeEndings:false,renderAfter:false});
    }finally{fieldPending=false;}
    if(!valid())return;
    if(!committed||!arrived){render();return;}
    fieldViewRequest++;cancelCareEffects();selected=arrived.residentId;setMessage('');
    guestOpened=arrived.householdId;panel='outdoors';encounterMode='outdoors';
    guestRecallArrival={plan:arrived,notice:encoreNotice};
    render();
    document.dispatchEvent(new document.defaultView.CustomEvent('buncho-game-garden',{detail:{gardenId:world.encounters.garden.id,worldId:world.worldId}}));
    const pane=root.querySelector('[data-guest-sheet]'),heading=pane?.querySelector('h4');
    if(pane)pane.scrollTop=0;
    if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
  }
  const guestView=()=>({
    view:fieldViewRequest,selected,panel:panel==='friends'&&world.guestFriendships?.active?'friend-visit':panel,
    now:Date.now(),busy:false,pendingReturn:false,crowPending:!!encounterController?.hasCrowPending()
  });
  function guestPanel(){
    const offer=guestRecallArrival?.notice===encoreNotice&&
      guestGardenRecallOffer(world,guestView(),guestRecallArrival.plan);
    if(!offer)guestRecallArrival=null;
    return '<div data-encounter-slot></div>'+gardenGuestSheet(world,guestView(),birdSvg,guestOpened,offer||null);
  }
  async function chooseGuest(button){
    if(!button||!root.contains(button)||fieldPending||sheetOpen||document.hidden||document.body.dataset.gameViewBlocked||
       endingPlayer?.active()||busy&&!await settlePresentationPoll())return;
    const token=guestActions.get(button);
    if(!token||!root.contains(button)||busy||fieldPending||token.view!==fieldViewRequest||
       token.worldId!==world.worldId||token.revision!==world.revision)return;
    const recall=guestRecallPlayButtons.get(button);
    const recallCurrent=()=>!recall||guestRecallRender===recall.owner&&guestRecallArrival===recall.arrival&&
      recall.token===token&&recall.owner.notice===encoreNotice&&root.contains(button)&&
      button.closest('[data-guest-sheet]')&&button.getClientRects().length&&
      token.cueId===button.dataset.guestCue&&token.choice===button.dataset.guestChoice;
    if(!recallCurrent()||recall&&recall.owner.snapshot!==JSON.stringify(world))return;
    const {key,action,view}=token,source=panel,birdId=selected;
    if(action==='fold'){guestOpened=null;guestRecallArrival=null;render();return;}
    if(action==='garden-return'){
      if(panel!=='outdoors'||!button.closest('[data-guest-garden]'))return;
      await closePanel({returnHome:true});
      if(alive&&panel==='garden'&&!world.encounters.garden.open&&world.worldId===token.worldId){
        guestOpened=null;panel='friends';render();focusPanel();
        root.querySelector('[data-guest-house="'+key+'"]')?.scrollIntoView?.({block:'nearest',inline:'center',behavior:'instant'});
      }
      return;
    }
    const valid=()=>alive&&panel===source&&view===fieldViewRequest&&birdId===selected&&world.worldId===token.worldId&&
      !sheetOpen&&!document.hidden&&!document.body.dataset.gameViewBlocked;
    let result,committed;
    fieldPending=true;
    try{
      committed=await mutate(w=>{
        if(recall&&(!recallCurrent()||JSON.stringify(w)!==recall.owner.snapshot)){guestRecallRender=null;guestRecallArrival=null;return w;}
        result=commitGuestChoice(w,token,guestView());
        return result?.world||w;
      },'',valid,{bump:false,advanceCurrent:false,recognizeEndings:false,renderAfter:false});
    }finally{fieldPending=false;}
    if(!valid())return;
    if(!committed||!result){
      if(committed)setMessage(world.paused?'「つづける」を おしてから 会いに 行こう。':
        world.encounters.queue.length||world.encounters.active?'待っている お客さまに 先に 会おう。':
        world.field.place!=='home'||world.encounters.garden.open&&source==='friends'?'いちど おうちに 帰ってから 会いに 行こう。':
        'おなかと 元気を たしかめて、また 会いに 行こう。');
      render();return;
    }
    fieldViewRequest++;setMessage('');cancelCareEffects();
    if(result.kind==='garden'){
      guestOpened=key;panel='outdoors';encounterMode='outdoors';
    }
    render();
    if(result.kind==='garden'){
      document.dispatchEvent(new document.defaultView.CustomEvent('buncho-game-garden',{detail:{gardenId:world.encounters.garden.id,worldId:world.worldId}}));
    }
    if(result.kind==='returned'){
      root.querySelector('[data-guest-house="'+key+'"]')?.scrollIntoView?.({block:'nearest',inline:'center',behavior:'instant'});
    }
    const pane=root.querySelector('[data-guest-sheet], [data-guest-visit]');
    if(pane){pane.scrollTop=0;const heading=pane.querySelector('h4');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}}
  }
  async function closePanel({returnHome=false}={}){
    if(panel==='friends'&&world.guestFriendships?.active){
      await chooseGuest(root.querySelector('[data-guest-action="return"]'));return;
    }
    if(independenceBusy||successorBusy||returnHome&&fieldPending)return;
    closeIndependenceDialog(false);closeSuccessorDialog(false);
    if(world.encounters.raptor?.active){await returnRaptorHome(undefined,returnHome);return;}
    const from=panel,view=++fieldViewRequest;
    if(from==='help')carePracticeStep=null;
    if(returnHome){
      const departure=from==='outdoors'?gardenDeparture():null;
      let carried=null,committed;
      const valid=()=>alive&&panel===from&&fieldViewRequest===view;
      fieldPending=true;
      try{
        committed=await mutate(w=>{
          const moment=gardenCarry(w,departure);
          if(w.encounters.raptor?.active)escapeGardenRaptor(w,raptorToken(w));
          if(leaveForHome(w))carried=moment;
        },'',valid,{bump:false,advanceCurrent:false,renderAfter:false});
      }finally{fieldPending=false;}
      if(!valid())return;
      if(!committed){render();return;}
      showGardenReturn(carried);
      homePan=null;
    }else if(['outdoors','notebook'].includes(from)&&world.encounters.garden.open){
      const expected={worldId:world.worldId,revision:world.revision};
      await mutate(w=>{encounterSystem.leaveGarden(w,expected);},'',()=>alive,{bump:false,advanceCurrent:false});
    }
    sheetOpen=false;cancelCareEffects();panel='garden';render();root.querySelector(hasHomeOuting()?'#game-open-bird':'[data-game-open-menu]')?.focus({preventScroll:true});
  }
  // Match the existing close handler: dismiss an overlay or name its actual destination.
  function panelCloseText(){
    if(world.encounters.raptor?.active||panel==='outdoors'||panel==='notebook'&&world.encounters.garden.open)return 'おうちへ';
    return 'とじる';
  }
  function focusPanel(){const surface=root.querySelector('.game-panel-overlay[open] .game-panel')||root.querySelector('.game-panel');const heading=surface?.querySelector(panel==='decorate'?'[data-decor-filter][aria-pressed=true]':'h3')||surface;if(heading){if(heading.tagName!=='BUTTON')heading.tabIndex=-1;heading.focus({preventScroll:true});}}
  const itemColor=item=>DECOR_COLORS.find(c=>c.id===item?.color)||DECOR_COLORS[0];
  const itemTier=item=>DECOR_TIERS.find(t=>t.id===item?.tier)||DECOR_TIERS[0];
  const itemArt=(item,finishVersion=17)=>roomPrint(item,furnitureSvg(item.slot,itemColor(item).hex,DECOR_TIERS.findIndex(t=>t.id===item.tier)+1),finishVersion);
  const itemName=item=>rainKeys.includes(roomKey(item.id))?roomPicks.get(roomKey(item.id))[1]:item.id===dewId?'まるまどの しずく':item.id===boatId?'白いこぶねの 水あびばち':item.id==='paper-aqua-cozy'||item.id==='paper-sky-cozy'?roomPicks.get(roomKey(item.id))[1]+'の ゆか':
    roomMotifs[item.id]&&item.slot==='swing'?roomPicks.get(roomKey(item.id))[1]+'のブランコ':`${itemColor(item).label}の${furnitureFormName(item.slot,itemColor(item).hex)}・${itemTier(item).label}`;
  function fieldTitle(){return world.field.place==='park'?'みんなの文鳥公園':world.field.place==='friend'?`${birdName(world,world.field.hostId)}のおうち`:`${birdName(world,getProtagonistId(world))}たちのおうち`;}
  function fieldControls(){return `<nav class="game-field-nav" aria-label="文鳥のおでかけ"><button data-field-travel="home" data-game-panel="garden" aria-label="おうちへ" aria-pressed="${panel==='garden'&&world.field.place==='home'}"><img class="game-nav-miniature" src="${GAME_ART}nav-mini/nav-mini-home.svg" width="26" height="26" alt="" aria-hidden="true" draggable="false"><span class="game-nav-miniature-label">おうち</span></button><button data-game-panel="outdoors" aria-label="おにわへ遊びに行く" aria-pressed="${panel==='outdoors'}"><img class="game-nav-miniature" src="${GAME_ART}nav-mini/nav-mini-garden.svg" width="26" height="26" alt="" aria-hidden="true" draggable="false"><span class="game-nav-miniature-label">おにわ</span></button><button data-game-panel="friends" aria-label="友だちのおうちへ" aria-pressed="${panel==='friends'||panel==='garden'&&world.field.place==='friend'}"><img class="game-nav-miniature" src="${GAME_ART}nav-mini/nav-mini-friends.svg" width="26" height="26" alt="" aria-hidden="true" draggable="false"><span class="game-nav-miniature-label">友だち</span></button></nav><div class="game-play-actions"><button data-game-panel="decorate" aria-label="おうちを飾る" aria-pressed="${panel==='decorate'}"><span aria-hidden="true">✧</span> おうちをかざる</button></div>`;}
  function homeCloseControl(){
    if(world.field.place!=='home')return '';
    const closing=homeVisitsClosed(world)&&cageVisitorCount(world)===0;
    return `<button type="button" id="game-home-close" data-home-close title="来客全員を見送り、翌日0時（日本時間）まで自動来訪をお休みします。家族や思い出は残ります。" ${closing?'disabled':''}>${closing?'きょうの 来客は おやすみ中':'お客さんを みおくる'}</button><p class="game-small">お客さん全員が帰り、午前０時（日本時間）まで新しい来客をお休みします。遊びを終えるだけなら、そのまま閉じて大丈夫です。</p>`;
  }
  function secondaryMenu(tightFamily=false){
    return `<details class="game-secondary-menu" data-game-details="navigation"><summary id="game-nav-summary">文鳥のこと・家族・記録</summary><div class="game-menu-heading"><strong>暮らし</strong><button class="game-menu-close" data-game-close-menu aria-label="メニューをとじる">とじる</button></div><div class="game-menu-notices" aria-label="おしらせ" role="group" hidden></div>${welcomeViewKey()&&panel==='garden'?'<button type="button" class="game-menu-letter" data-game-action="read-welcome">おかえりの おてがみ</button>':''}${tightFamily?`<div class="game-tight-wallet" role="group" aria-label="${world.decor.points.toLocaleString('ja-JP')} Gems、${world.economy.gold.toLocaleString('ja-JP')} Gold">${formatGameAmount(world.decor.points)} Gems · ${formatGameAmount(world.economy.gold)} Gold</div>`:''}${dropMenu()}<nav class="game-tabs" aria-label="文鳥ぐらしのメニュー">${LIFE_MENU_ITEMS.map(([id,label])=>`<button id="game-menu-${id}" data-game-panel="${id}" aria-pressed="${panel===id}">${renderLifeMenuIcon(id)}<span>${label}</span></button>`).join('')}</nav>${familyCareMenu()}${householdIncome()}${renderNextEnjoyments(world)}<div class="game-menu-home-actions">${homeCloseControl()}</div></details>`;
  }
  function lifeNotice(){
    const sick=allBirds(world).filter(b=>b.home==='resident'&&lifeStatus(world,b)?.condition),dead=world.lifecycle.birds.filter(s=>s.death);
    if(!sick.length&&!dead.length)return '';
    // One compact header shortcut leaves room for the logo and scene controls.
    // Health takes priority; the memorial remains available from the menu.
    const urgent=sick.length>0,count=urgent?sick.length:dead.length,target=urgent?'health':'memorial',label=urgent?`${count}羽に体調の変化。病院へ`:`思い出の庭。${count}羽`;
    return `<div class="life-game-notice" role="status"><button type="button" data-game-panel="${target}" data-life-notice="${target}" aria-label="${label}" title="${label}"><span>${urgent?'病院へ':'思い出'}</span><small>${count}羽</small></button></div>`;
  }
  function syncFamilyClockDialog(){
    let dialog=root.querySelector('.game-family-clock');
    if(!familyTimeHeld(world)){
      if(dialog){if(dialog.open)dialog.close();dialog.remove();}
      return;
    }
    if(!dialog){
      dialog=document.createElement('dialog');
      dialog.className='game-family-clock';
      dialog.setAttribute('aria-labelledby','game-family-clock-title');
      dialog.innerHTML='<h3 id="game-family-clock-title">おかえり。みんな、いるよ。</h3><p>このまま時間が進むと、家族が寿命をむかえるので、物語を止めたよ。</p><p data-clock-hint></p><p>おうちの人と、スマホやパソコンの日付をたしかめてね。ちがっていたら、直してから押そう。</p><p class="game-family-clock-error" role="alert"></p><button type="button" autofocus>日付をたしかめたよ</button>';
      dialog.addEventListener('cancel',ev=>ev.preventDefault());
      dialog.querySelector('button').addEventListener('click',async ev=>{
        ev.stopPropagation();
        const button=ev.currentTarget;
        if(button.disabled||!familyTimeHeld(world))return;
        button.disabled=true;
        const id=world.worldId;
        try{
          await mutate(w=>{confirmFamilyTime(w,Date.now());return w;},'',()=>alive&&id===world.worldId,{advanceCurrent:false,bump:false,confirmClock:true});
        }finally{button.disabled=false;}
      });
      root.querySelector('.game-app').append(dialog);
    }
    dialog.querySelector('[data-clock-hint]').textContent=familyMinutesLeft(world)<=1440
      ?'寿命が近いので、物語は止めたままにするよ。お世話はできるよ。'
      :'留守のあいだに寿命が来るときは、前の年れいから遊べるよ。おなかや飼育員さんの時間は進むよ。';
    dialog.querySelector('.game-family-clock-error').textContent=error||'';
    if(!dialog.open)dialog.showModal();
  }
  function welcomeViewKey(){return world.offlineSummary||unreadAway(world).length?`${world.worldId}:${world.offlineSummary?.fromTick}:${world.offlineSummary?.toTick}:${awayViewKey(world)}`:null;}
  // Use the same bird artwork for the first encounter and later memories.
  function birdVignette(b){
    if(!b||!isAlive(world,b)||!Object.hasOwn(colorName,b.color)||!['chick','juvenile','adult'].includes(b.stage))return '';
    const asset=b.stage==='chick'?'chick':b.color+'-'+b.stage;
    return `<span class="game-letter-portrait" aria-hidden="true"><img src="${GAME_ART}care-illustrations/${asset}.webp" alt="" width="56" height="56" draggable="false"><svg width="30" height="23" viewBox="0 0 30 23" fill="none" stroke="#44634d" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.4"><path d="M2 21q12-1 20-14"/><path d="M10 19Q8 8 14 5q5 8-4 14Z" fill="#afc99a"/><path d="M14 17q6-7 14-3-4 7-14 3Z" fill="#88af88"/><circle cx="22" cy="5" r="3.5" stroke="#a35c41" fill="#f4a679"/></svg></span>`;
  }
  function welcomeResident(memory){
    if(!memory||panel!=='garden'||world.field.place!=='home'||world.encounters.garden.open||
       world.encounters.raptor?.active||familyTimeHeld(world))return null;
    const bird=findBird(world,memory.birdId);
    return bird?.home==='resident'&&isAlive(world,bird)?bird:null;
  }
  function welcomeCard(){
    if(familyTimeHeld(world))return '';
    const summary=world.offlineSummary,reports=unreadAway(world);if((!summary&&!reports.length)||panel!=='garden')return '';
    const memory=returnMemory(world,Date.now());
    const moment=memory?`<p class="game-return-memory"><time datetime="${memory.day}">${escape(memory.label)}のこと</time>${escape(memory.text)}</p>`:'';
    const resident=welcomeResident(memory);
    const visit=resident?`<button type="button" id="game-welcome-visit" data-game-action="visit-welcome-bird" data-welcome-bird="${escape(resident.id)}" style="margin:8px 0;max-width:100%;overflow-wrap:anywhere">${escape(resident.name)}に あいにいく</button>`:'';
    const reportList=renderWelcomeAwayReports(reports);
    const elapsed=summary&&summary.ticks<24?`${summary.ticks}時間`:summary?`${Math.floor(summary.ticks/24)}日${summary.ticks%24?`と${summary.ticks%24}時間`:''}`:'';
    const history=`<details class="game-away-fold" data-game-details="welcome-reports"><summary id="game-away-summary">おるすばんの きろく${reports.length?'（'+reports.length+'件）':''}</summary><p>${summary?.ticks?`留守のあいだに、庭の時間が${elapsed}進んだよ。`:'文鳥たちの様子を見てみよう。'}</p>${summary?.newBirds?`<p>${summary.newBirds}羽との出会いがあったよ。</p>`:''}${summary?.skipped?'<p>長いお休みのぶんは、ゆっくり待っていたよ。</p>':''}${reportList}</details>`;
    return `<section class="game-welcome" data-welcome-view="${escape(welcomeViewKey())}" role="dialog" aria-modal="false" aria-labelledby="game-welcome-title"><button type="button" id="game-welcome-read" data-game-action="read-welcome" aria-label="おかえりのお手紙を読む">おてがみ</button><div class="game-letter-body"><div class="game-letter-greeting">${birdVignette(memory?findBird(world,memory.birdId):getProtagonistBird(world))}<div><strong id="game-welcome-title" tabindex="-1">おかえりなさい</strong>${moment||'<p>きょうは なにして あそぶ？</p>'}</div></div>${visit}${history}</div><div class="game-return-actions">${reunionButton(true)}<button id="game-welcome-close" data-game-action="dismiss-welcome" aria-label="おかえりメッセージをとじる">とじる</button></div></section>`;
  }
  async function dismissWelcome(){const expected=world.worldId,throughDay=unreadAway(world).at(-1)?.day??null;const committed=await mutate(w=>{w.offlineSummary=null;acknowledgeAway(w,throughDay);},'',()=>world.worldId===expected);if(committed&&alive&&world.worldId===expected)(root.querySelector('button.game-room-bird.is-selected')||document.querySelector('.game-scene-controls-toggle'))?.focus({preventScroll:true});}

  function wallet(){return `<div class="game-wallet"><strong role="group" data-decor-points data-full-amount="${world.decor.points}" title="${world.decor.points.toLocaleString('ja-JP')} Gems" aria-label="${world.decor.points.toLocaleString('ja-JP')} Gems">${formatGameAmount(world.decor.points)}<small> Gems</small></strong><strong role="group" data-gold-balance data-full-amount="${world.economy.gold}" title="${world.economy.gold.toLocaleString('ja-JP')} Gold" aria-label="${world.economy.gold.toLocaleString('ja-JP')} Gold">${formatGameAmount(world.economy.gold)}<small> Gold</small></strong><span>Lv.${decorLevel(world)}</span></div>`;}
  function fieldNavigation(){
    const level=decorLevel(world);
    return `<div class="game-field-bar"><div><p class="game-eyebrow">${world.field.place==='park'?'BUNCHO PARK':'LITTLE HOME'}</p><h3 title="${escape(fieldTitle())}">${escape(fieldTitle())}</h3></div>${wallet()}</div>${fieldControls()}`;
  }
  function sceneFurniture(override=null,ownRoom=false,atmosphere=null,layout=null){
    const visit=!layout&&!override&&ownRoom&&waterReturnFor(chosen());
    const print=visit&&roomPiece(visit.choice);
    return `<div class="game-furnishings" aria-hidden="true">${DECOR_SLOTS.map(slot=>{
      const own=world.decor.inventory.find(i=>i.id===(layout?.equipment||world.decor.equipped)[slot.id]);
      const item=override?.slot===slot.id?override:world.field.place==='friend'&&!ownRoom?friendFurnishing(findBird(world,world.field.hostId),slot.id,DECOR_COLORS,DECOR_TIERS):own;
      const gap=item.id==='toy-peach-cozy'&&(ownRoom||world.field.place==='home')&&(layout?layout.gap:readLeafGap(world));
      const tapping=item.slot==='toy'&&['toy-sky-cozy','toy-rose-cozy'].includes(item.id)&&(ownRoom||world.field.place==='home');
      const hanging=item.slot==='swing'&&roomMotifs[item.id]&&(ownRoom||world.field.place==='home');
      const placement=gap?` data-leaf-placement="${gap}" style="--furniture-x:${gap==='near'?41:61}%;top:57%;--furniture-width:10%;--roof-fraction:.57"`:
        tapping?' style="--roof-y:24%;--roof-fraction:.24"':
        hanging?' style="--roof-y:24%;--roof-fraction:.24;--furniture-width:16%"':'';
      return `<span class="game-furnishing furnishing-${slot.id}"${placement}${slot.id==='paper'&&print?' data-water-visit="'+visit.choice+'"':''} data-equipped-slot="${slot.id}" data-equipped-item="${item.id}" data-furniture-form="${furnitureFormIndex(itemColor(item).hex)}">${roomPrint(slot.id==='paper'&&print?print:item,furnitureSceneSvg(slot.id,itemColor(item).hex,DECOR_TIERS.findIndex(t=>t.id===item.tier)+1,atmosphere))}</span>`;
    }).join('')}</div>`;
  }
  function friendVisitPair(){
    const visit=friendVisit;
    if(!visit||panel!=='garden'||visit.view!==fieldViewRequest||visit.worldId!==world.worldId||
       world.field.place!=='friend'||world.field.hostId!==visit.hostId||world.field.enteredTick!==visit.enteredTick||
       world.encounters.garden.open||world.encounters.raptor?.active)return null;
    return friendVisitBirds(world,visit.hostId,visit.guestId);
  }
  function renderFriendVisitPlay(){
    const pair=friendVisitPair();
    if(!pair||sheetOpen)return '';
    const {host,guest}=pair,{answer}=friendVisit;
    const play=friendVisitGame(host);
    const [hostPose,guestPose,line]=answer?play[answer]:[play.lead,'rest',null];
    const actor=(bird,role,pose)=>`<span data-friend-visit-role="${role}" data-bird-id="${escape(bird.id)}" data-visit-pose="${pose}" style="display:grid;justify-items:center;text-align:center;min-width:0"><span class="game-mini-bird" aria-hidden="true" style="width:54px">${birdSvg(bird.color,bird.stage,pose)}</span><small>${role==='host'?'おうちの子':'いっしょに来た子'}</small></span>`;
    const memory=answer&&savedFriendVisit(world,friendVisit);
    const remember=memory?'<p class="game-small" data-friend-visit-saved tabindex="-1" role="status" style="margin:.2rem 0 0">日記に のこしたよ。</p>'
      :answer?'<button type="button" style="min-height:44px" data-friend-visit-save>日記に のこす</button>':'';
    const gardens=answer?`<div class="game-talk-choices" role="group" aria-label="ふたりで にわへ">${Object.entries(friendGardenOptions).map(([id,{label}])=>
      `<button type="button" data-friend-garden-go="${id}" style="min-height:44px;white-space:normal">${label}</button>`).join('')}</div>`:'';
    const choice=(id,label)=>`<button type="button" data-friend-visit-answer="${id}" aria-pressed="${answer===id}" style="min-height:44px;white-space:normal">${label}</button>`;
    return `<section class="game-reply" style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);z-index:24;width:min(340px,calc(100% - 24px));max-height:62%;overflow:auto;margin:0;padding:9px 12px" data-friend-visit-play="${escape(host.id)}" data-visit-view="${friendVisit.view}" data-visit-revision="${world.revision}" aria-label="おともだちの あそび"><p class="game-small" style="margin:0" ${answer?'data-friend-visit-result tabindex="-1"':''}>${line||escape(host.name)+'が '+play.cue}</p><div style="display:flex;justify-content:center;gap:${answer==='together'?'.5rem':'1.5rem'}">${actor(host,'host',hostPose)}${actor(guest,'guest',guestPose)}</div><div class="game-talk-choices">${choice('together',play.join)}${choice('watch','そっと みる')}<button type="button" data-friend-visit-answer="close" style="min-height:44px;min-width:44px" aria-label="あそびを とじる">とじる</button></div>${remember}${gardens}</section>`;
  }
  function friendRooms(){
    if(world.guestFriendships?.active)return guestStay(world,guestView(),birdSvg);
    const guestCards=gardenGuestCards(world,selected);
    const friends=allBirds(world).filter(b=>b.home!=='resident'&&b.stage==='adult'&&isAlive(world,b));
    const metFriends=allBirds(world).length>1||world.events.some(e=>['visit','revisit','adopt','movein'].includes(e.kind));
    return `<section class="game-friends"><div class="game-section-title"><div><p class="game-eyebrow">A LITTLE VISIT</p><h3>友達のおうち</h3></div></div><div class="game-friend-carousel-controls"><button data-friend-step="-1" aria-label="前の友達">‹</button><span>友達のおうちをめくる</span><button data-friend-step="1" aria-label="次の友達">›</button></div><div class="game-friend-houses" tabindex="0" aria-label="友達のおうち。横にスワイプして選ぶ">${friends.map(b=>`<article class="game-friend-house" data-friend-card="${b.id}"><div class="game-house-portrait"><img class="game-friend-cage-preview" src="${GAME_ART}${friendCage(world,b.id).file}" alt="${escape(friendCage(world,b.id).title)}の鳥かご" loading="lazy">${smallBird(b)}</div><h4>${escape(b.name)}のおうち</h4><p>${b.sex==='male'?'オス':'メス'} · ${colorName[b.color]}<br>${b.home==='visitor'?'いま、こちらのおうちに遊びに来ています':'また会える、なじみのお友達'}</p><div><button data-field-travel="friend" data-field-host="${b.id}">会いに行く</button><button data-field-invite="${b.id}" ${b.home==='visitor'?'disabled':''}>おうちに招く</button></div></article>`).join('')+guestCards||`<div class="game-empty-home"><h4>${metFriends?'いま訪ねられる友達はいません':'友達が来るのを待とう'}</h4><p>${metFriends?'仲間たちは、このおうちで暮らしています。':'時間を動かすと、友達が訪ねてきます。'}</p><button data-game-panel="outdoors">庭へ</button><button data-field-travel="home">おうちへ</button></div>`}</div></section>`;
  }
  // A guaranteed last item has identical outcomes on all machines. Keep the
  // preferred machine for other categories and quote the house for this draw.
  function decorOffer(w,slot,choice){
    const status=decorDrawStatus(w,slot,choice);
    const tier=status.guaranteed&&status.remaining===1&&status.tiers.find(t=>t.colors.length);
    const lastId=tier?`${slot}-${tier.colors[0]}-${tier.tierId}`:'';
    return {machine:gachaMachine(lastId?'house':choice),drawStatus:status,lastId};
  }
  // Browsing owned furnishings is a view choice, never a saved-world change.
  function keepOwnedDecorSelection(){
    if(decorFilter!=='owned')return;
    const owned=world.decor.inventory.filter(i=>i.slot===decorSlot);
    if(!owned.some(i=>i.id===previewItem))previewItem=null;
    if(!owned.some(i=>i.tier===decorTier)){
      decorTier=owned.find(i=>i.id===world.decor.equipped[decorSlot])?.tier||owned[0]?.tier||'cozy';
    }
  }
  // Free, repeatable pieces. Reuse the original form identities so older
  // saves and other ways of arranging the same pieces stay interchangeable.
  const roomPicks=new Map([
    ['natural',['perch-mint-cozy','自然の枝']],['branch',['perch-sky-cozy','だんだん枝']],['leaf',['toy-peach-cozy','木のは']],
    ['shelf',['perch-lavender-cozy','くつろぎ棚']],['bell',['toy-mint-cozy','ベル']],
    ['twig',['toy-sky-cozy','ことこと小枝']],['rings',['toy-rose-cozy','三つのリング']],
    ['berry',['swing-peach-cozy','赤い実']],['lamp',['swing-rose-cozy','小さな灯り']],
    ['weave',['swing-lavender-cozy','かごの影']],['cloth',['swing-lemon-cozy','夕やけの布']],
    ['dew',['swing-sky-cozy','まるまどの しずく']],
    ['lily',['bath-lemon-cozy','すいれんの 水あびばち']],['pitcher',['water-aqua-cozy','しずくの 水さし']],
    ['shell',['greens-cream-cozy','貝がらの 青なざら']],
    ['boat',['bath-cream-cozy','白い こぶね']],
    ['ripple',['paper-aqua-cozy','水の わ']],['mirror',['paper-sky-cozy','水かがみ']],
    ['sun',['paper-peach-cozy','木もれ日']],['dusk',['paper-lavender-cozy','夕やけ']]
  ]);
  // The starter branch's play is not a new free-acquisition category.
  const roomKey=id=>[...roomPicks].find(([key,entry])=>key!=='natural'&&entry[0]===id)?.[0];
  const roomPiece=key=>{
    const id=roomPicks.get(key)[0], [slot,color,tier]=id.split('-');
    return {id,slot,color,tier};
  };
  let roomTrial=null,showRoomPicks=true;
  const roomModel=w=>{
    const available=b=>b?.home==='resident'&&['adult','juvenile'].includes(b.stage)&&isAlive(w,b);
    return [findBird(w,selected),getProtagonistBird(w),...w.birds].find(available);
  };
  // A paper is visible at thumbnail scale and across the floor. Leave other
  // finishes and the original fold / leaf outline intact.
  // Embellish the four existing swing frames. Keep their hooks, seats
  // and inventory identities in the catalog, the trial and the home.
  const roomMotifs={
    'swing-sky-cozy':'<circle cx="100" cy="83" r="50" fill="#8bcfc5"/><path fill="#538b54" d="M54 97Q71 41 140 63Q130 113 54 97"/><path d="M100 37Q135 75 135 90A35 35 0 1 1 65 90Q65 75 100 37" fill="#bdf3fc" fill-opacity=".83" stroke="#fffaf0" stroke-width="5"/><circle cx="99" cy="88" r="15" fill="#f44722" stroke="#fff9da" stroke-width="4"/><circle cx="82" cy="74" r="6" fill="white"/>',
    'swing-peach-cozy':'<path fill="#537c42" d="M141 103Q97 99 101 63Q133 64 141 103M142 102Q137 56 179 61Q181 95 142 102"/><path stroke="#6d5635" stroke-width="4" fill="none" d="M123 115l18-24 19 19"/><circle cx="126" cy="115" r="16" fill="#b53839"/><circle cx="158" cy="112" r="17" fill="#e9583f"/><path stroke="#ffe2bc" stroke-width="6" stroke-linecap="round" d="M119 109l3-2m30 0 3-3"/>',
    'swing-rose-cozy':'<circle cx="100" cy="86" r="73" fill="#ffe38e" opacity=".38"/><circle cx="100" cy="88" r="32" fill="#ffe68b"/><circle cx="100" cy="88" r="21" fill="#fffde0"/><path fill="#bb5938" d="M60 79L87 41H113L140 79ZM78 114h44l5 10H73Z"/><path fill="#ffb465" d="M83 76L95 44H104L114 76Z"/>',
    'swing-lavender-cozy':'<path fill="#b88450" d="M38 88h124l-16 44H54Z"/><path fill="none" stroke-width="6" stroke="#ffdaa0" d="M40 99h120M49 117h103M58 88l11 44m17-44 4 44m23-44-4 44m33-44-11 44"/><path d="M34 88h132" stroke="#704625" stroke-linecap="round" stroke-width="8"/>',
    'swing-lemon-cozy':'<path fill="#e87b52" d="M38 35H162V111Q136 132 104 115T38 117Z"/><circle fill="#fff0a5" cx="116" cy="76" r="23"/><path fill="#ab5762" d="M38 91Q75 75 106 94T162 88V111Q136 132 104 115T38 117Z"/><path stroke="#ffc48c" stroke-width="7" d="M38 45H162"/>',
    'toy-sky-cozy':'<path d="M25 84Q87 86 171 63" fill="none" stroke="#845330" stroke-width="10" stroke-linecap="round"/><path d="M53 104L49 82M153 88L159 66" stroke="#6e5125" stroke-width="5"/><path fill="#51824b" d="M49 83Q7 77 14 43Q46 44 49 83M156 67Q117 63 124 35Q154 36 156 67"/><circle cx="54" cy="122" r="30" fill="#c84440"/><circle cx="153" cy="103" r="20" fill="#da7826"/><path stroke="#ffdea8" stroke-linecap="round" stroke-width="8" d="M38 111l7-5m98-10 5-3"/>',
    'toy-rose-cozy':['#cc5040','#db9518','#388267'].map((color,i)=>`<circle cx="100" cy="${56+38*i}" r="22" fill="none" stroke="${color}" stroke-width="9"/>`).join(''),
    'toy-peach-cozy':[[67,94,1,'#87aa49'],[133,114,-1,'#4b884d'],[100,157,1,'#dc9336']].map(([x,y,d,c])=>
      `<g transform="translate(${x} ${y}) scale(${d} 1)"><path fill="${c}" stroke="#6d693e" stroke-width="2" d="M0 0Q-38-19-19-48Q20-43 0 0Z"/><path d="M0 0L-15-39M-6-16l-12-6m9-1 5-9" stroke="#ffefad" stroke-width="3" fill="none"/></g>`).join('')
  };
  // A visit casts a temporary print on the floor. Only the existing
  // "これにする" transaction may acquire or equip a sheet of paper.
  function waterPrint(surface){
    const design=surface==='ripple'?
      '<path fill="#6ccac2" d="M39 47H161L183 141H17Z"/><path fill="#378e99" d="M24 111Q70 85 115 113T175 103L183 141H17Z"/><g stroke="#e7fff3" fill="none" stroke-width="4"><ellipse cx="81" cy="96" rx="49" ry="27"/><ellipse cx="81" cy="96" rx="30" ry="16"/><ellipse cx="81" cy="96" rx="10" ry="5"/><ellipse cx="143" cy="74" rx="17" ry="10"/></g><path fill="#fae791" d="M121 128q13-26 37-16-8 22-37 16"/>' :
      '<path fill="#92d9ed" d="M39 47H161L183 141H17Z"/><path fill="#577cb4" d="M26 103L58 73 86 99 128 62 174 101 183 141H17Z"/><circle cx="69" cy="74" r="17" fill="#fff4cb"/><path fill="#9aadd9" d="M26 101H174L183 141H17Z"/><path fill="#5e86b3" d="M26 101H174L130 134 87 103 59 126Z"/><path stroke="#fff8da" stroke-width="4" stroke-linecap="round" d="M34 102H166M51 112H87M61 121H76M123 90H147M115 83H127"/>';
    return '<g data-room-print="'+surface+'">'+design+'</g>';
  }
  function waterPaperOffer(b,moment){
    if(!moment.answer||roomModel(world)?.id!==b.id)return '';
    return `<button data-water-paper="${moment.choice}" data-water-owner="${escape(b.id)}" style="display:flex;align-items:center;justify-content:center;width:100%;min-height:44px;gap:6px"><span aria-hidden="true" style="display:grid;width:44px">${itemArt(roomPiece(moment.choice))}</span>${roomPicks.get(moment.choice)[1]}の ゆかを ためす</button>`;
  }
  // The three stepping stones are large, discrete targets. No timing,
  // dragging, extra save state or sampling of the simulation's RNG.
  function pondPlay(b,trial){
    const mirror=trial.paper==='mirror',spot=trial.spot??1;
    const [natural,reply]=companionWaterReply(b,trial.paper);
    const quiet=b.preference==='静かな枝';
    const seat=quiet?1:spot;
    const pose=trial.spot==null||trial.echo||quiet?natural:mirror?'peck':spot===0?'left':spot===2?'right':natural;
    const x=i=>[19,50,81][i];
    const sprite=birdSvg(b.color,b.stage,pose);
    const ring=(i,faint)=>`<span aria-hidden="true" data-pond-ring="${i}" style="position:absolute;left:${x(i)}%;top:72%;width:34%;height:28%;transform:translate(-50%,-50%);border:2px solid white;border-radius:50%;box-shadow:0 0 0 5px #e6ffff88,inset 0 0 0 5px #378c9b66;opacity:${faint ? .5 : 1}"></span>`;
    const here=`position:absolute;width:26%;left:${x(seat)-13}%;display:grid`;
    const line=trial.spot==null?'水を さわってみて':trial.echo||quiet?reply:
      mirror?'のぞくと、もう１わ！':trial.previous!=null?'ふたつの わが ひろがった！':'わを 追って ぴょん！';
    return `<div data-room-scene="floor" data-pond="${trial.paper}" style="margin:auto;position:relative;width:100%;max-width:335px;aspect-ratio:2;overflow:hidden;border-radius:14px;background:linear-gradient(#ffedc8 0 46%,${mirror?'#96d8e8 46%,#8194c1':'#74cdc3 46%,#338f9e'})">
      <svg aria-hidden="true" style="position:absolute;left:0;width:100%;bottom:-4%;height:58%;opacity:.62" viewBox="18 47 164 94" preserveAspectRatio="none">${waterPrint(trial.paper)}</svg>
      ${mirror?`<span data-pond-reflection aria-hidden="true" style="${here};top:51%;opacity:.51;transform:scaleY(-.78)">${sprite}</span>`:trial.previous==null?'':ring(trial.previous,true)}
      ${trial.spot==null?'':ring(spot,false)}
      <span data-room-pose="${pose}" style="${here};bottom:42%">${sprite}</span>
      <div style="position:absolute;inset:48% 3% 3%;display:grid;grid-template-columns:repeat(3,1fr);gap:4px">${['左','まんなか','右'].map((side,i)=>`<button type="button" data-pond-spot="${i}" aria-label="${side}の 水に さわる" style="background:transparent;box-shadow:none;border:0;min-height:44px;padding:0;color:white;font-size:22px;text-shadow:0 1px 3px #245577">${trial.spot===i?'●':'○'}</button>`).join('')}</div>
    </div><div role="status" style="text-align:center;font-size:max(15px,.95rem);line-height:1.45;font-weight:bold">${line}</div>`;
  }
  // The two shores are a conversation. Nothing here advances the simulation.
  let homeBoat=null,boatSerial=0;
  const boatButtons=new WeakMap();
  const boatId=roomPicks.get('boat')[0];
  const boatHull='<path d="M-35 -6H35L20 10H-18Z" fill="#fffdf0" stroke="#425577" stroke-width="2.5" stroke-linejoin="round"/><path d="M-29 -2H28L23 3H-24Z" fill="#ec7657"/><path d="M0 -6V-43" stroke="#634937" stroke-width="3"/><path d="M-2 -40L-27 -10H-2Z" fill="#fff" stroke="#557b9b" stroke-width="2"/><path d="M4 -33L24 -10H4Z" fill="#ffe59a" stroke="#90683d" stroke-width="1.5"/><path d="M0 -44H18L0 -36Z" fill="#b74736"/>';
  function canBoatAtHome(b){
    return b&&sheetOpen&&panel==='garden'&&growthHomeAvailable()&&b.home==='resident'&&canTalk(b)&&
      isAlive(world,b)&&world.decor.equipped.bath===boatId;
  }
  function boatRest(b){
    return b.action.kind==='nest'||lifeStatus(world,b)?.condition||b.needs.energy<60||b.needs.food<60;
  }
  const boatPosition=turn=>turn==='send'?176:turn==='peek'?87:turn==='mid'||turn==='mid-watch'?128:67;
  function boatPlay(b,turn,home,paper=world.decor.equipped.paper,choice=null){
    const control=(id,label)=>`<button type="button" data-boat-action="${id}" style="min-height:44px;min-width:0;padding:4px;white-space:normal;line-height:1.35;font-size:max(15px,.95rem);border-radius:12px" ${(fieldPending||economyPending)&&!(home&&id==='close')?'disabled':''}>${label}</button>`;
    if(home&&!turn)return control('open','こぶねで あそぶ');
    const away=turn==='send',back=turn==='return',peek=turn==='peek';
    const custom=home&&choice&&!choice.scene.nativeTurn?choice.scene:null;
    const rest=boatRest(b),p=b.personality,shy=b.preference==='静かな枝'||p.caution>Math.max(p.curiosity,p.sociability);
    const [reply,mark,words]=shy?['tilt','soft','そっと ひとおし。すいーっ。']:
      b.preference==='水浴び'?['preen','splash','はねで ぱしゃっ！ かえってきた！']:
      b.preference==='おしゃべり'?['left','song','ピピッ！ おへんじと いっしょに！']:
      ['peck','tap','くちばしで ちょん！ かえってきた！'];
    const pose=custom?custom.pose:rest?'rest':back?reply:peek?'tilt':away?'peck':'left';
    const birdX=custom?custom.birdX:rest?79:peek?(shy?57:38):away?78:back?66:81;
    const x=custom?custom.boatX:boatPosition(turn);
    const line=custom?custom.line:rest?'すいすい。とりは ひとやすみ。':back?words:away?'とどいたよ。そっと まってみる？':peek?(shy?'すこし はなれて じーっ。':'こぶねを のぞきこんだよ。'):'こぶねを とどけてみよう。';
    const surface=roomKey(paper);
    const mirror=surface==='mirror',ring=surface==='ripple',sprite=birdSvg(b.color,b.stage,pose);
    const trail=back&&!rest;
    const wake=custom?custom.wakeRadii:ring?[12,26,44]:[19];
    const reverse=custom?custom.reverseHull:back;
    return `<div data-boat-play="${home?'home':'trial'}" data-boat-owner="${escape(b.id)}" data-boat-turn="${turn}" style="display:grid;gap:4px;max-width:335px;width:100%;margin:auto">
      <div data-room-scene="boat" data-boat-surface="${mirror||ring?surface:'plain'}" style="position:relative;overflow:hidden;aspect-ratio:2;border-radius:14px;background:linear-gradient(#fff1cc 0 49%,${mirror?'#acbce5':ring?'#7acfc6':'#ddbb90'} 49%)">
        <svg aria-hidden="true" viewBox="0 0 300 150" style="position:absolute;inset:0;width:100%;height:100%">
          <ellipse cx="150" cy="132" rx="124" ry="13" fill="#544659" opacity=".16"/>
          <path d="M9 85Q150 39 291 85L253 129Q150 151 47 129Z" fill="#fff2d8" stroke="#8c674c" stroke-width="3"/>
          <path d="M19 98Q150 145 281 98L273 107Q150 150 27 107Z" fill="#e27d56"/>
          <ellipse cx="150" cy="89" rx="136" ry="31" fill="${mirror?'#629cc1':'#3bafa9'}" stroke="#fffdf1" stroke-width="6"/>
          <path d="M39 86q17-7 34-3m97-6q25-4 44 0m-75 35q16 3 31 0" fill="none" stroke="#c7f6ec" stroke-width="3" stroke-linecap="round"/>
          ${wake.map(r=>`<ellipse cx="${x}" cy="99" rx="${r}" ry="${r*.22}" fill="none" stroke="#e6ffff" stroke-width="2"/>`).join('')}
          ${away||back?`<path d="${away?'M130 91L86 85M132 99L100 102':'M111 91L165 81M111 99L152 105'}" stroke="white" stroke-width="3" stroke-linecap="round"/>`:''}
          ${mirror?`<defs><clipPath id="boat-water"><ellipse cx="150" cy="89" rx="133" ry="28"/></clipPath></defs><g clip-path="url(#boat-water)"><g data-boat-drift><g data-boat-reflection transform="translate(${x} 104) scale(${reverse?-.9:.9} -.45)" opacity=".45">${boatHull}</g></g></g>`:''}
          <g data-boat-drift><g data-boat-shore="${custom?custom.shore:away?'bird':'child'}" transform="translate(${x} 92) scale(${reverse?-.96:.96} .96)">${boatHull}</g></g>
        </svg>
        <span data-room-pose="${pose}"${custom?` data-boat-gaze="${custom.gaze||'self'}" data-boat-target="${custom.target}"`:''} style="position:absolute;display:grid;width:${custom?custom.birdWidth:25}%;left:${birdX-(custom?custom.birdWidth/2:12.5)}%;bottom:${custom?custom.birdBottom:away||trail?40:49}%">${sprite}</span>
        ${custom?.mark==='song'?'<svg aria-hidden="true" data-boat-reply="song" viewBox="0 0 300 150" style="position:absolute;inset:0;width:100%;height:100%"><g transform="translate(173 27)" fill="#9c4361"><path d="M-3 5V-7l13-3v13" stroke="#9c4361" stroke-width="2" fill="none"/><ellipse cx="-7" cy="6" rx="5" ry="3"/><ellipse cx="6" cy="3" rx="5" ry="3"/></g></svg>':''}${trail?`<svg aria-hidden="true" data-boat-reply="${mark}" viewBox="0 0 300 150" style="position:absolute;inset:0;width:100%;height:100%">${mark==='splash'?'<path d="M169 93q-36-12-27-22t27 22m1-9q-24-32-11-33t11 33m10 8q-1-21 8-17t-8 17" fill="#b2ecfc" stroke="#257ba3" stroke-width="2"/>':mark==='song'?'<path d="M150 54V30l24-6v23" fill="none" stroke="#9c4361" stroke-width="5"/><g fill="#9c4361"><ellipse cx="144" cy="54" rx="9" ry="6"/><ellipse cx="168" cy="47" rx="9" ry="6"/></g>':mark==='soft'?'<ellipse cx="177" cy="87" rx="19" ry="6" fill="none" stroke="white" stroke-width="2"/>':'<path d="M156 75l-12-7m17 1-3-12m-7 24-12 1" stroke="#b34b1a" stroke-width="4" stroke-linecap="round"/>'}</svg>`:''}
      </div>
      <span role="status"${choice?' tabindex="-1"':''} style="font-size:max(15px,.95rem);line-height:1.4;text-align:center;font-weight:bold">${line}</span>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px">${choice?choice.options.filter(o=>o.id!=='close').map(o=>control(o.id,o.label)).join(''):control('push','こぶねを おす')+control('wait','そっと まつ')}</div>
      ${home?control('close','おしまい'):''}
    </div>`;
  }
  function useBoat(button){
    if(panel==='garden'){void visitBoat(button);return;}
    if(!alive||document.hidden||fieldPending||economyPending||!root.contains(button))return;
    const key=button.dataset.boatAction,box=button.closest('[data-boat-play]');
    const home=panel==='garden',b=home?chosen():roomModel(world);
    const trial=roomBook?.play?.kind==='boat'?roomBook.play:roomTrial;
    if(!b||(home?!canBoatAtHome(b):panel!=='decorate'||trial?.kind!=='boat'||!roomBook&&(trial.worldId!==world.worldId||trial.bird!==b.id)))return;
    let distance=0;
    if(key==='open'&&home){homeFurnitureTurn=null;homeSwing=null;homeLadder=null;homeBath=null;homeRain=null;homeDew=null;homeBoat={id:b.id,worldId:world.worldId,turn:'start'};}
    else{
      if(!box||box.dataset.boatOwner!==b.id||box.dataset.boatPlay!==(home?'home':'trial'))return;
      const state=home?homeBoat:trial;
      if(!state)return;
      if(key==='close'&&home)homeBoat=null;
      else if(key==='push'||key==='wait'){
        const next=key==='push'?'send':(state.turn==='send'||state.turn==='return')?'return':'peek';
        distance=boatPosition(state.turn)-boatPosition(next);
        state.turn=next;
      }else return;
    }
    render();
    if(distance&&root.querySelector('.game-app')?.dataset.careMotion==='on'){
      for(const piece of root.querySelectorAll('[data-boat-drift]')){
        piece.animate?.([{transform:'translateX('+distance+'px)'},{transform:'translateX(0)'}],{duration:360,easing:'ease-out'});
      }
    }
    const target=root.querySelector('[data-boat-action="'+(key==='open'?'push':key==='close'?'open':key)+'"]');
    target?.focus({preventScroll:true});
    (target?.closest('[data-boat-play]')||target)?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function boatView(b){
    return {alive,visible:!document.hidden&&!document.body.dataset.gameViewBlocked,sheetOpen,panel,selectedId:selected,
      nativeReady:!!canBoatAtHome(b),tabCurrent:alive&&pagePresent&&root.isConnected&&!awayReturnRequest&&!error,
      pending:!!(fieldPending||economyPending||busy&&!pollFlight),moving:!!(awayReturnRequest||world.field.place!=='home'),
      turnKey:String(boatSerial),tabKey:JSON.stringify([world.worldId,fieldViewRequest,careGeneration]),
      viewKey:JSON.stringify([selected,photoKey(b),currentSet(world)])};
  }
  function bindBoat(sheet){
    for(const button of sheet.querySelectorAll('[data-boat-action]')){
      boatButtons.set(button,{owner:homeBoat,token:homeBoat?.choice?.token,action:button.dataset.boatAction,
        bird:selected,revision:world.revision,serial:boatSerial,view:boatView(chosen()).tabKey});
    }
  }
  function focusBoat(action){
    const key=action==='open'?'push':action==='close'?'open':action;
    const target=root.querySelector('[data-boat-action="'+key+'"]')||root.querySelector('[data-boat-play=home] [role=status]');
    target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  async function visitBoat(button){
    const held=boatButtons.get(button);if(!held)return;
    const {owner,token,action}=held;
    const attached=()=>alive&&pagePresent&&!document.hidden&&!document.body.dataset.gameViewBlocked&&
      held.bird===selected&&held.serial===boatSerial&&canBoatAtHome(chosen())&&
      held.view===boatView(chosen()).tabKey&&button.dataset.boatAction===action&&root.contains(button)&&
      !button.disabled&&button.getClientRects().length&&button.closest('.game-bird-sheet[open] .game-sheet-talk[open]');
    const ownsBox=()=>button.closest('[data-boat-play=home]')?.dataset.boatOwner===selected;
    // Closing is screen memory only, so even a still-attached button from a normal
    // poll may close the same turn; not a replaced turn or any other bird.
    if(action==='close'){if(!attached()||!owner||!homeBoat||!ownsBox())return;homeBoat=null;render();focusBoat(action);return;}
    const valid=()=>attached()&&owner===homeBoat&&held.revision===world.revision;
    if(!valid())return;
    const ready=()=>valid()&&!homeGoodbyePending&&!careRub&&!endingPlayer?.active()&&!fieldPending&&!economyPending&&!awayReturnRequest&&!error;
    if(!ready()||busy&&(!await settlePresentationPoll()||!ready()))return;
    let saved;try{saved=JSON.parse(await store.exportSnapshot());}catch{return;}
    if(!ready()||busy&&(!await settlePresentationPoll()||!ready()))return;
    if(JSON.stringify(saved)!==JSON.stringify(world)){homeBoat=null;render();void poll();return;}
    const b=chosen();
    let distance=0;
    if(action==='open'&&!owner){
      homeFurnitureTurn=null;homeSwing=null;homeLadder=null;homeBath=null;homeRain=null;homeDew=null;
      boatSerial++;
      homeBoat={id:b.id,worldId:world.worldId,turn:'start',choice:openBoatChoice(world,b,boatView(b))};
    }else if(!owner||!ownsBox())return;
    else if(owner.choice){
      const choice=advanceBoatChoice(world,b,boatView(b),owner.choice,token,action);
      if(!choice)return;
      distance=boatPosition(owner.turn)-boatPosition(choice.state);
      homeBoat={...owner,turn:choice.state,choice};
    }else if(action==='push'||action==='wait'){
      const next=action==='push'?'send':(owner.turn==='send'||owner.turn==='return')?'return':'peek';
      distance=boatPosition(owner.turn)-boatPosition(next);homeBoat={...owner,turn:next};
    }else return;
    render();
    if(distance&&root.querySelector('.game-app')?.dataset.careMotion==='on'){
      for(const piece of root.querySelectorAll('[data-boat-play=home] [data-boat-drift]')){
        piece.animate?.([{transform:'translateX('+distance+'px)'},{transform:'translateX(0)'}],{duration:360,easing:'ease-out'});
      }
    }
    focusBoat(action);
  }
  // Two garden views, independent of the simulation and the bird's diary.
  const dewId=roomPicks.get('dew')[0];
  let homeDew=null,dewSerial=0;
  const dewButtons=new WeakMap();
  function windowView(b){
    return {alive,visible:!document.hidden&&!document.body.dataset.gameViewBlocked,sheetOpen,panel,selectedId:selected,
      nativeReady:!!canLookAtHome(b),tabCurrent:alive&&pagePresent&&root.isConnected&&!awayReturnRequest&&!error,
      pending:!!(fieldPending||economyPending||busy&&!pollFlight),moving:!!(awayReturnRequest||world.field.place!=='home'),
      turnKey:String(dewSerial),tabKey:JSON.stringify([world.worldId,fieldViewRequest,careGeneration]),
      viewKey:JSON.stringify([selected,photoKey(b),currentSet(world)])};
  }
  function bindWindow(sheet){
    for(const button of sheet.querySelectorAll('[data-dew-action]')){
      dewButtons.set(button,{owner:homeDew,token:homeDew?.turn?.token,action:button.dataset.dewAction,
        bird:selected,revision:world.revision,view:windowView(chosen()).tabKey});
    }
  }
  async function visitWindow(button){
    const held=dewButtons.get(button);
    if(!held)return;
    const {owner,token,action}=held;
    const valid=()=>alive&&pagePresent&&!document.hidden&&!document.body.dataset.gameViewBlocked&&!homeGoodbyePending&&
      !careRub&&!endingPlayer?.active()&&!fieldPending&&!economyPending&&!awayReturnRequest&&!error&&
      owner===homeDew&&held.bird===selected&&held.revision===world.revision&&canLookAtHome(chosen())&&
      held.view===windowView(chosen()).tabKey&&button.dataset.dewAction===action&&root.contains(button)&&
      !button.disabled&&button.getClientRects().length&&button.closest('.game-bird-sheet[open] .game-sheet-talk[open]');
    if(!valid()||busy&&(!await settlePresentationPoll()||!valid()))return;
    if(action!=='close'){
      let saved;
      try{saved=JSON.parse(await store.exportSnapshot());}catch{return;}
      if(!valid()||busy&&(!await settlePresentationPoll()||!valid()))return;
      if(JSON.stringify(saved)!==JSON.stringify(world)){homeDew=null;render();void poll();return;}
    }
    const b=chosen();
    if(action==='open'&&!owner){
      homeFurnitureTurn=null;homeSwing=null;homeLadder=null;homeBath=null;homeRain=null;homeBoat=null;
      dewSerial++;
      homeDew={id:b.id,worldId:world.worldId,turn:openWindowChoice(world,b,windowView(b))};
    }else if(!owner||button.closest('[data-dew-play]')?.dataset.dewOwner!==b.id)return;
    else if(action==='close')homeDew=null;
    else if(owner.turn){
      const turn=advanceWindowChoice(world,b,windowView(b),owner.turn,token,action);
      if(!turn)return;
      homeDew={...owner,turn};
    }else if(action==='leaf'||action==='water'){
      homeDew={...owner,[action]:owner[action]===1?2:1,last:action};
    }else return;
    render();
    focusDew(action);
  }
  function canLookAtHome(b){
    return b&&sheetOpen&&panel==='garden'&&growthHomeAvailable()&&b.home==='resident'&&canTalk(b)&&
      isAlive(world,b)&&world.decor.equipped.swing===dewId;
  }
  function dewCreature(leaf,stage){
    if(!stage)return '<circle cx="50" cy="51" r="10" fill="#e93722" stroke="#fff9d7" stroke-width="4"/>';
    if(leaf){
      const wing=side=>`<g transform="translate(50 34) scale(${side} 1) rotate(${stage===2?-46:0})"><path d="M0 0C28 -3 34 43 0 48Z" fill="#f5492e" stroke="#482d32" stroke-width="2"/><circle cx="12" cy="14" r="5"/><circle cx="10" cy="32" r="4"/></g>`;
      return `<g fill="#302835" transform="rotate(12 50 50)"><path d="M42 28L34 16M58 28L66 16" stroke="#302835" stroke-width="3"/><circle cx="50" cy="32" r="12"/><ellipse cx="50" cy="55" rx="16" ry="24"/>${wing(1)}${wing(-1)}<circle cx="46" cy="27" r="2" fill="white"/></g>`;
    }
    return `<g transform="${stage===2?'translate(100 0) scale(-1 1) rotate(-14 50 50)':'rotate(10 50 50)'}" fill="#ff612e" stroke="#ad4120" stroke-width="2"><path d="M60 50Q74 30 91 32L83 50L91 68Q74 70 60 50M29 38Q42 14 60 36L50 44"/><ellipse cx="41" cy="50" rx="26" ry="18"/><path d="M43 51l16 10-6-12" fill="#ffd074"/><circle cx="28" cy="46" r="6" fill="white"/><circle cx="26" cy="46" r="3" fill="#292635" stroke="none"/></g>`;
  }
  function dewPlay(b,state,home){
    const control=(key,label)=>`<button type="button" data-dew-action="${key}" style="min-height:44px;white-space:normal;font-size:max(15px,.95rem)" ${fieldPending||economyPending?'disabled':''}>${label}</button>`;
    if(!state)return control('open','まるまどを のぞく');
    const turn=home?state.turn:null,scene=turn?.scene;
    const {leaf=0,water=0,last}=turn?turn.frame:state,rest=boatRest(b);
    const selectedLens=turn?.frame.focus||last;
    const shy=b.personality.caution>Math.max(b.personality.curiosity,b.personality.sociability);
    const likesLeaf=shy||b.preference==='静かな枝'||b.preference==='おしゃべり';
    const left=last?last==='leaf':likesLeaf;
    const pose=scene?.pose||(rest?'rest':left?'left':'right');
    const caption=!last?'あかい てん。なにかな？':last==='leaf'?
      (leaf===2?'はねが ひらいた！':'てんとうむしだ！'):(water===2?'くるりと ふりむいた！':'きんぎょだ！');
    const lens=(key,stage)=>{
      const foliage=key==='leaf',label=foliage?'木のは':'水べ',found=foliage?'てんとうむし':'きんぎょ';
      const bg=foliage?'03':'05';
      return `<button type="button" data-dew-action="${key}" data-dew-stage="${stage}" aria-label="${label}の しずく${stage?'・'+found:''}" ${fieldPending||economyPending?'disabled':''}
        style="min-width:0;min-height:46px;padding:2px;display:grid;justify-items:center;border:0;background:transparent;color:#343122;font-size:max(15px,.95rem);line-height:1.4">
        <svg aria-hidden="true" viewBox="0 0 100 100" style="display:block;width:100%;max-width:112px;aspect-ratio:1;box-sizing:border-box;background:${foliage?'#84b456':'#68afbf'} url('${GAME_ART}gardens35/bird-garden-${bg}.webp') center top/cover;border-radius:50%;border:4px solid ${selectedLens===key?'#a54b28':'#956434'}">
          <path d="M50 4Q90 40 90 55A40 40 0 1 1 10 55Q10 40 50 4" fill="${foliage?'#c5eb7b':'#aeeaf7'}" fill-opacity=".87" stroke="white" stroke-width="3"/>
          ${foliage?'<path d="M17 63Q31 22 84 40Q69 83 17 63" fill="#78aa45"/><path d="M16 66L77 43" stroke="#c8ea92" stroke-width="3"/>':'<path d="M17 62q11 5 20 0t19 0t22 0" stroke="#e9ffff" fill="none" stroke-width="3"/><circle cx="29" cy="36" r="5" fill="white"/>'}
          ${dewCreature(foliage,stage)}
        </svg><span>${stage?found:label}</span></button>`;
    };
    return `<div data-dew-play="${home?'home':'trial'}" data-dew-owner="${escape(b.id)}" style="display:grid;gap:3px;background:#fff1cf;border-radius:16px;color:#41352d;padding:5px;max-width:335px;margin:auto;width:100%;box-sizing:border-box">
      <div data-room-scene="dew" style="display:grid;grid-template-columns:1fr 1fr;gap:4px">${lens('leaf',leaf)}${lens('water',water)}</div>
      <span data-room-pose="${pose}" style="width:25%;display:grid;margin-left:${scene?.marginLeft??(rest?37:shy?(left?29:46):(left?14:61))}%">${birdSvg(b.color,b.stage,pose)}</span>
      <span role="status" tabindex="-1" style="text-align:center;overflow-wrap:anywhere;line-height:1.4;font-size:max(15px,.95rem);font-weight:bold">${scene?escape(scene.caption):caption+(last&&leaf<2&&water<2?' もういちど おすと？':'')}</span>
      ${turn?turn.options.filter(o=>o.id==='ask-bird'||o.id==='watch').map(o=>control(o.id,escape(o.label))).join(''):''}
      ${home?control('close','おしまい'):''}
    </div>`;
  }
  function useDew(button){
    if(!alive||document.hidden||fieldPending||economyPending||!root.contains(button))return;
    const key=button.dataset.dewAction,b=roomModel(world);
    if(!b||panel!=='decorate'||roomTrial?.kind!=='dew'||roomTrial.worldId!==world.worldId||roomTrial.bird!==b.id||
      button.closest('[data-dew-play]')?.dataset.dewOwner!==b.id||!['leaf','water'].includes(key))return;
    roomTrial[key]=roomTrial[key]===1?2:1;
    roomTrial.last=key;
    render();
    focusDew(key);
  }
  function focusDew(key){
    const target=key==='ask-bird'?root.querySelector('[data-dew-play=home] [role=status]'):
      root.querySelector('[data-dew-action="'+(key==='open'?'leaf':key==='close'?'open':key)+'"]');
    target?.focus({preventScroll:true});
    const frame=target?.closest('[data-dew-play=home]');
    if(frame&&['ask-bird','watch'].includes(key)){
      // Keep both lenses, the bird and its reply in view together when possible.
      const sheet=frame.closest('.game-bird-sheet');
      const watch=frame.querySelector('[data-dew-action=watch]');
      const available=Math.min(sheet?.clientHeight||0,frame.ownerDocument.documentElement.clientHeight);
      if(watch&&watch.getBoundingClientRect().bottom-frame.getBoundingClientRect().top+4<=available){
        frame.scrollIntoView({block:'start',behavior:'instant'});
        return;
      }
    }
    (panel==='garden'?target:target?.closest('[data-dew-play]')||target)?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function rainArt(key,up=false,bent=false){
    if(key==='lily')return `<path d="M12 105Q15 143 57 152Q100 162 144 151Q181 141 188 105" fill="#45855b" stroke="#315847" stroke-width="4"/>
      <path d="M100 109L165 134A88 36 0 1 1 185 113Z" fill="#9ed667" stroke="#336745" stroke-width="4"/>
      <path d="M100 109L29 94M100 109L54 133M100 109L97 140M100 109L169 89" stroke="#5c994f" fill="none" stroke-width="3"/>
      <ellipse cx="96" cy="106" rx="55" ry="19" fill="#acecea" stroke="#ecffff" stroke-width="3"/>
      <path d="M43 92Q15 87 13 57Q32 54 44 68Q35 46 51 31Q66 46 60 68Q76 49 92 57Q86 98 43 92" fill="#ffb7be" stroke="#ac5966" stroke-width="4"/><ellipse cx="52" cy="79" rx="14" ry="8" fill="#ffec89"/>`;
    if(key==='pitcher')return `<g stroke="#3a6271" stroke-width="5" stroke-linejoin="round">
      <path d="M62 66Q-2 35 24 99Q37 124 62 109" stroke-width="13" fill="none"/>
      <path d="M57 49L117 49L174 28L137 87Q170 155 93 157Q22 153 55 85Z" fill="#87d6d9"/>
      <path d="M57 49L117 49L174 28Q113 9 57 49" fill="#edffff"/>
      <path d="M94 73Q52 123 94 133Q136 123 94 73" fill="#fffdeb" stroke="#4683a4" stroke-width="3"/>
      <path d="M94 93Q72 120 94 123Q116 120 94 93" fill="#30a4d5" stroke="none"/></g>`;
    return `<g transform="rotate(${up?(bent?-38:0):-65} 100 120)">
      <path d="M100 123Q42 60 100 23Q154 58 100 123" fill="#7eb64d" stroke="#416948" stroke-width="5"/><path d="M100 116V43M100 76L82 59M100 92L120 72" stroke="#e4ef9f" stroke-width="4" fill="none"/></g>
      <path d="M78 158Q36 143 21 105Q30 86 51 103Q54 76 81 97Q100 66 119 97Q146 76 149 103Q170 86 179 105Q165 143 122 158Z" stroke="#a26056" stroke-width="4" fill="#ffefe0"/>
      <path d="M51 104L84 149M81 98L94 148M119 98L106 148M149 104L116 149" stroke="#efac96" stroke-width="6" fill="none"/>`;
  }
  // One droplet, shared across the pieces the child has actually put out.
  const rainKeys=['pitcher','lily','shell'];
  const rainLabels={pitcher:'水さし',lily:'すいれん',shell:'貝がら'};
  const rainSet=equipped=>rainKeys.filter(key=>{
    const item=roomPiece(key);
    return equipped[item.slot]===item.id;
  });
  const separateTrial=key=>key==='boat'||key==='dew'||key==='natural'||rainKeys.includes(key);
  let homeRain=null;
  function rainAvailable(b){
    return b&&sheetOpen&&panel==='garden'&&growthHomeAvailable()&&b.home==='resident'&&canTalk(b)&&
      isAlive(world,b)&&rainSet(world.decor.equipped).length>0;
  }
  function rainPicks(state){
    const held=state?rainSet(state.equipped):[];
    const picks=rainKeys.map(key=>{
      const active=state?.pieces.includes(key),fixed=held.includes(key);
      const mark=!state?'':fixed||active&&state.pieces.length===1?'✓ ':active?'− ':'＋ ';
      return `<button type="button" data-room-try="${key}" aria-pressed="${!!active}" style="min-width:0;min-height:44px;padding:3px 0;display:grid;justify-items:center;white-space:normal;line-height:1.35;font-size:max(15px,.95rem);${active?'background:#d4f1e1;color:#254939':''}" ${fieldPending||economyPending||fixed||active&&state.pieces.length===1?'disabled':''}>
        <span style="width:46px;display:grid">${itemArt(roomPiece(key))}</span>${mark}${rainLabels[key]}</button>`;
    });
    return `<div role="group" aria-label="しずくあそびの おかざり" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px">${picks.join('')}</div>`;
  }
  function rainPlay(b,state,home){
    const button=(key,label)=>`<button type="button" data-rain-action="${key}" style="min-width:0;min-height:44px;padding:3px 1px;white-space:normal;line-height:1.35;font-size:max(15px,.95rem);border-radius:12px" ${fieldPending||economyPending?'disabled':''}>${label}</button>`;
    if(!state)return button('open','しずくで あそぶ');
    const {pieces,big,up,result}=state,has=key=>pieces.includes(key);
    const rest=boatRest(b),shy=b.preference==='静かな枝'||b.personality.caution>Math.max(b.personality.sociability,b.personality.curiosity);
    const caught=result==='catch',splash=result==='splash',wet=caught||splash;
    const lovesWater=!shy&&b.preference==='水浴び',talk=!shy&&b.preference==='おしゃべり';
    const pose=rest?'rest':shy?'tilt':splash&&lovesWater?'preen':caught||result==='raise'?'peck':talk?'right':'tilt';
    const xFor=k=>150+(pieces.indexOf(k)-(pieces.length-1)/2)*96;
    const target=caught||pieces.length===1&&has('shell')?'shell':has('lily')?'lily':has('pitcher')?'pitcher':'shell';
    const x=xFor(target),size=big?15:9;
    const line=rest?'ゆっくり おやすみ。':shy?'そっと じーっ。':talk?'ピピッ！':splash&&lovesWater?'はねで ぱしゃっ！':caught?'ちょん！':'';
    const caption=caught?(big?'大つぶを キャッチ！':'青なに ぽとん！'):splash?(big?'ざぶん！':'ぽちゃん！'):
      result==='raise'?'青なを たてたよ。':result==='lower'?'青なを ねかせたよ。':
      result==='pour'?'しずくが 大きくなった！':'しずくで あそぼう。';
    const controls={pitcher:wet?'そそぐ':has('lily')?(big?'小さくする':'そそぐ'):big?'おとす':'そそぐ',lily:wet?'もう一度':'はじく',shell:up?'ねかせる':'たてる'};
    const art=pieces.map(key=>{
      const transform=key==='pitcher'&&big?'rotate(24 100 100)':'';
      return `<g transform="translate(${xFor(key)-50} 68) scale(.5)"><g transform="${transform}">${rainArt(key,up,caught&&big)}</g></g>`;
    }).join('');
    const droplet=(cx,cy,r)=>`<g transform="translate(${cx} ${cy}) scale(${r/10})"><circle r="10" fill="#48c5ef" stroke="#146285" stroke-width="1.8"/><circle cx="-3" cy="-4" r="3.4" fill="white"/></g>`;
    const jump=big?44:28;
    const spray=splash?[-1,1].map(side=>droplet(x+side*jump,92,5)+droplet(x+side*(jump-12),80,3.5)).join(''):'';
    const drop=wet&&!caught?'':droplet(x+(target==='pitcher'?33:0),target==='shell'?(up&&!caught?76:caught?big?96:77:102):target==='pitcher'?101:114,size);
    const birdX=rest?150:Math.max(43,Math.min(257,x+(shy?38:pose==='peck'?19:0)));
    return `<div data-rain-play="${home?'home':'trial'}" data-rain-owner="${escape(b.id)}" data-rain-result="${result||'start'}" data-rain-size="${big?'big':'small'}" data-rain-leaf="${up?'up':'down'}" style="display:grid;gap:5px;max-width:335px;width:100%;margin:auto">
      <div data-room-scene="rain" style="position:relative;overflow:hidden;aspect-ratio:300/160;border-radius:15px;background:linear-gradient(#fff3d5,#ffebca 50%,#bce5da 50%,#80c8c3)">
        <svg viewBox="0 0 300 160" aria-hidden="true" style="position:absolute;width:100%;height:100%;inset:0">
          <path d="M0 74H300" stroke="#98724d" stroke-width="8"/><path d="M0 72H300" stroke="#efc88d" stroke-width="3"/>
          ${pieces.map(k=>`<ellipse cx="${xFor(k)}" cy="144" rx="44" ry="8" fill="#3e7979" opacity=".3"/>`).join('')}
          ${art}${drop}${spray}
          ${splash?`<ellipse cx="${x}" cy="123" rx="${jump}" ry="9" stroke="white" stroke-width="3" fill="none"/>`:''}
        </svg>
        <span data-room-pose="${pose}" style="position:absolute;display:grid;width:26%;left:${birdX/3-13}%;bottom:54%">${birdSvg(b.color,b.stage,pose)}</span>
      </div>
      <span role="status" style="font-weight:bold;text-align:center;line-height:1.4;font-size:max(15px,.95rem)">${caption}${wet||rest?line:''}</span>
      <div style="display:grid;grid-template-columns:repeat(${pieces.length},minmax(0,1fr));gap:4px">${pieces.map(k=>button(k,controls[k])).join('')}</div>
      ${home?button('close','おしまい'):roomBook?'':rainPicks(state)}
    </div>`;
  }
  function useRain(button){
    if(!alive||document.hidden||fieldPending||economyPending||!root.contains(button))return;
    const key=button.dataset.rainAction,home=panel==='garden',b=home?chosen():roomModel(world);
    const state=home?homeRain:roomBook?.play||roomTrial;
    if(!b||(home?!rainAvailable(b):panel!=='decorate'||!state?.pieces||!roomBook&&(state.worldId!==world.worldId||state.bird!==b.id)))return;
    if(home&&key==='open'){
      homeFurnitureTurn=null;homeSwing=null;homeLadder=null;homeBath=null;homeBoat=null;homeDew=null;
      homeRain={id:b.id,worldId:world.worldId,pieces:rainSet(world.decor.equipped)};
    }else{
      if(!state||button.closest('[data-rain-play]')?.dataset.rainOwner!==b.id)return;
      if(home&&key==='close')homeRain=null;
      else if(state.pieces.includes(key)){
        const finished=['catch','splash'].includes(state.result);
        if(finished)state.big=false;
        if(key==='lily'&&finished){
          state.result=null;
        }else if(key==='shell'){
          state.up=!state.up;state.result=state.up?'raise':'lower';
        }else if(key==='pitcher'&&(!state.big||state.pieces.includes('lily'))){
          state.big=!state.big;state.result=state.big?'pour':null;
        }else state.result=state.up?'catch':'splash';
      }else return;
    }
    render();
    const panelNode=root.querySelector('[data-rain-play]');
    const target=key==='open'?panelNode?.querySelector('button'):root.querySelector('[data-rain-action="'+(key==='close'?'open':key)+'"]');
    target?.focus({preventScroll:true});
    (panelNode||target)?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  // The texture is a generated original wood photograph; the old branch
  // silhouette, perch coordinates, inventory ID and historical photos stay intact.
  function naturalBranchFinish(svg){
    const branch='M53 90Q63 71 79 65M136 88q12 13 27 18',beam='M16 84Q78 77 184 84L184 100Q87 94 16 101Z';
    const clamps=[17,183].map(x=>`<ellipse cx="${x}" cy="92" rx="5" ry="12" fill="#74978a" stroke="#44574d"/><ellipse cx="${x}" cy="92" rx="3.8" ry="9.5" fill="url(#natural-metal-v1)"/><path d="M${x-1.8} 86v12" stroke="#f4f1e5" stroke-width=".8"/><circle cx="${x}" cy="92" r="1.4" fill="#78877e"/>`).join('');
    return svg.replace('</svg>',`<g data-natural-wood="v1"><defs>
      <mask id="natural-wood-mask-v1" maskUnits="userSpaceOnUse" x="10" y="51" width="180" height="65"><path d="${branch}" fill="none" stroke="white" stroke-width="12" stroke-linecap="round"/><path d="${beam}" fill="white"/></mask>
      <linearGradient id="natural-volume-v1" x2="0" y2="1"><stop stop-color="#fff4cb" stop-opacity=".25"/><stop offset=".38" stop-color="#fff3c8" stop-opacity="0"/><stop offset="1" stop-color="#311b0c" stop-opacity=".4"/></linearGradient>
      <linearGradient id="natural-metal-v1"><stop stop-color="#dce6dc"/><stop offset=".5" stop-color="#a3b4aa"/><stop offset="1" stop-color="#637569"/></linearGradient>
    </defs><g mask="url(#natural-wood-mask-v1)"><image href="${GAME_ART}furniture/natural-wood-v1.webp" x="10" y="51" width="180" height="65" preserveAspectRatio="none"/><path d="${beam}" fill="url(#natural-volume-v1)"/><path d="${branch}" fill="none" stroke="#6c482c" stroke-opacity=".28" stroke-width="2" transform="translate(0 2)"/></g>${clamps}</g></svg>`);
  }
  // Photo assets are optional: old geometry is always present until this exact
  // image loads. These listeners never render, transact, or change focus.
  function photoFurnitureImage(file,box,aspect='none'){
    return `<image data-photo-image="pending" visibility="hidden" href="${GAME_ART}furniture/${file}" ${box} preserveAspectRatio="${aspect}"/>`;
  }
  // The actual loaded single-cup photo may have a different rim and grain
  // centre from its vector fallback. Only adjust a lone young bird's mobile
  // meal after the ready image exposes those real coordinates. No world writes.
  const readyJuvenileMealFits=new WeakMap();
  function fitReadyRoomJuvenileMeal(image,loaded){
    const props=['--bird-tall-width','--bird-tall-x','--bird-tall-y','--meal-art-scale'];
    const previous=readyJuvenileMealFits.get(image);
    const restore=(actor,values)=>props.forEach((p,i)=>values[i]?actor.style.setProperty(p,values[i]):actor.style.removeProperty(p));
    if(previous){
      restore(previous.actor,previous.values);
      readyJuvenileMealFits.delete(image);
    }
    if(!loaded||image.getAttribute('data-photo-image')!=='ready'||!['v10','v14'].includes(image.parentElement?.dataset.photoFurniture)||
       !matchMedia('(max-width:600px)').matches||innerWidth<320||innerWidth>430)return;
    const svg=image.closest('.furnishing-feed svg'),room=svg?.closest('.game-room[data-field="home"][data-has-nestlings="false"][data-compact="false"]');
    const active=image.nextElementSibling;
    if(!room||Number(svg.dataset.form)===6||!active?.hasAttribute('data-photo-active')||active.getAttribute('display')==='none'||
       image.closest('[data-photo-fallback]'))return;
    const actors=room.querySelectorAll('.game-room-bird'),actor=actors[0];
    const bird=actor?.querySelector('.game-sprite[data-stage="juvenile"][data-pose="peck"]');
    if(actors.length!==1||!actor?.matches('button[data-bird-id][data-action="eat"][data-tall-anchor="home-meal-contact"]')||!bird||
       room.querySelector('[data-encounter-guest]'))return;
    const visible=n=>n.getClientRects().length&&n.getBoundingClientRect().width>0;
    const rims=[...active.querySelectorAll('[data-photo-care-rim]')].filter(visible);
    const cups=[...active.querySelectorAll('[data-photo-grain-cup]')].filter(visible);
    if(rims.length!==1||cups.length!==1)return;
    const rim=rims[0].getBoundingClientRect(),grains=[...cups[0].querySelectorAll('ellipse')].filter(visible).map(n=>n.getBoundingClientRect());
    if(!grains.length)return;
    const foot=r=>[r.x+r.width*.54,r.y+r.height*.975];
    const inRim=([x,y])=>x>=rim.left-2&&x<=rim.right+2&&y>=rim.top-3&&y<=rim.bottom+3;
    const nearGrain=()=>{
      const r=bird.getBoundingClientRect();
      return grains.some(g=>Math.hypot(r.x+r.width*.94-g.x-g.width/2,r.y+r.height*.93-g.y-g.height/2)<=Math.max(7,rim.width*.33));
    };
    const r=actor.getBoundingClientRect();
    if(inRim(foot(r))&&nearGrain())return;
    const obstacles=[...room.ownerDocument.querySelectorAll('.game-scene-toolbar button,.game-field-nav button,.game-bottom-dock button,.game-scene-controls-toggle,.game-main > .game-auto-gift,.game-main > [data-adoption-open],.game-main > .game-welcome')].filter(o=>o.getClientRects().length&&getComputedStyle(o).visibility!=='hidden').map(o=>o.getBoundingClientRect());
    const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
    const safe=()=>{
      const a=actor.getBoundingClientRect(),s=bird.getBoundingClientRect(),[fx,fy]=foot(a);
      const label=actor.querySelector('.game-home-role')?.getBoundingClientRect(),name=actor.querySelector('.game-home-role-label');
      if(!label||!name?.lastChild||name.lastChild.nodeType!==3||!name.lastChild.length)return false;
      const b=name.getBoundingClientRect(),range=room.ownerDocument.createRange();
      range.setStart(name.lastChild,0);range.setEnd(name.lastChild,name.lastChild.length);
      const n=range.getBoundingClientRect();
      return a.width>=44&&a.height>=44&&a.left>=0&&a.right<=innerWidth+1&&a.top>=0&&a.bottom<=innerHeight+1&&
        [[0,0],[18,0],[-18,0],[0,18],[0,-18]].every(([dx,dy])=>actor.contains(room.ownerDocument.elementFromPoint(a.x+a.width/2+dx,a.y+a.height/2+dy)))&&
        label.width>0&&label.height>0&&label.left>=0&&label.right<=innerWidth+1&&label.top>=0&&label.bottom<=innerHeight+1&&
        !obstacles.some(o=>overlap(label,o))&&n.left>=b.left-1&&n.right<=b.right+1&&
        Math.abs(fx-s.x-s.width*.54)<1&&Math.abs(fy-s.y-s.height*.975)<1;
    };
    if(!safe())return;
    const values=props.map(p=>actor.style.getPropertyValue(p)),[fx,fy]=foot(r),planeWidth=r.width/(Number.parseFloat(values[0])/100);
    const planeHeight=room.getBoundingClientRect().height, size=56,artWidth=size-4,artHeight=artWidth/.85;
    const minX=Math.max(size*.54+4,rim.left),maxX=Math.min(innerWidth-size*.46-4,rim.right);
    if(minX>maxX||!Number.isFinite(planeWidth)||planeWidth<=0||!Number.isFinite(planeHeight)||planeHeight<=0)return;
    const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi)),avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
    const x=clamp(avg(grains.map(g=>g.x+g.width/2))-.40*artWidth,minX,maxX);
    const y=clamp(avg(grains.map(g=>g.y+g.height/2))+.045*artHeight,rim.top,rim.bottom);
    actor.style.setProperty(props[0],100*size/planeWidth+'%');
    actor.style.setProperty(props[1],Number.parseFloat(values[1])+100*(x-fx)/planeWidth+'%');
    actor.style.setProperty(props[2],Number.parseFloat(values[2])+100*(y-fy)/planeHeight+'%');
    actor.style.setProperty(props[3],'1');
    // Keep the original placement if any real tap/name/foot relation regresses.
    if(!safe()||!inRim(foot(actor.getBoundingClientRect()))||!nearGrain())restore(actor,values);
    else readyJuvenileMealFits.set(image,{actor,values});
  }
  function photoFurnitureState(event){
    const image=event.target;
    if(event.type==='error'&&image?.matches?.('[data-encore-portrait] img')&&encorePortraitError(image))return;
    if(alive&&event.type==='error'&&root.contains(image)&&image.matches?.('[data-swing-bird] .game-sprite img')){
      const actor=image.closest('[data-swing-bird]'),badge=actor.querySelector('[data-swing-label]');
      if(badge){image.closest('.game-sprite').style.visibility='hidden';badge.hidden=false;}
      return;
    }
    if(!alive||!image?.matches?.('image[data-photo-image]')||!root.contains(image))return;
    const fallback=image.previousElementSibling;
    if(!fallback?.hasAttribute('data-photo-fallback'))return;
    const loaded=event.type==='load';
    image.setAttribute('data-photo-image',loaded?'ready':'failed');
    image.setAttribute('visibility',loaded?'visible':'hidden');
    fallback.setAttribute('display',loaded?'none':'inline');
    if(image.nextElementSibling?.hasAttribute('data-photo-active'))image.nextElementSibling.setAttribute('display',loaded?'inline':'none');
    fitReadyRoomJuvenileMeal(image,loaded);
    // The v13 branch starts at SVG y=85.4..86.0. In the 3:2 photo,
    // 10% + (86/200 * .74 * 1.5) = 57.73%. Let toes meet the surface.
    // The original vector branch and every older photo keep their own baseline.
    if(['v13','v16'].includes(image.parentElement?.dataset.photoFurniture)){
      const piece=image.closest('[data-photo-piece^="perch-"]');
      const actor=piece?.closest('[data-photo-frame]')?.querySelector('[data-photo-subject]');
      if(actor)actor.style.top=loaded?'58%':'56%';
      const hanging=image.closest('[data-photo-piece^="swing-"],[data-photo-piece^="toy-"]');
      if(hanging?.closest('[data-photo-frame]'))hanging.style.top=loaded?'0.5%':'-4%';
    }
    if(['v10','v11','v14','v15'].includes(image.parentElement?.dataset.photoFurniture)){
      const scene=image.closest('[data-wish-scene][data-pose="peck"]');
      const actor=scene?.lastElementChild,bird=actor?.querySelector('.game-sprite');
      if(bird&&/^(water|feed)-/.test(scene.dataset.wishScene)){
        const anchor=drinkAnchor({id:scene.dataset.wishScene,asset:image.getAttribute('href')?.split('/').pop(),
          stage:bird.dataset.stage,color:bird.dataset.color,status:loaded?'ready':'failed',version:Number(image.parentElement.dataset.photoFurniture.slice(1))});
        scene.querySelector('[data-drink-perch]')?.remove();
        if(anchor){
          const {width,left,bottom,dx,dy,flip,ledge}=anchor;
          const perch=document.createElement('span');
          perch.dataset.drinkPerch='';
          perch.style.cssText=`position:absolute;left:0;top:${ledge.top}%;width:${ledge.width}%;height:${ledge.height}%;border-radius:0 8px 8px 0;background:linear-gradient(#ba834e,#ecc389 29%,#c18d56 58%,#805432);pointer-events:none`;
          scene.prepend(perch);
          actor.style.width=width+"%";actor.style.left=left+'%';actor.style.bottom=bottom+'%';
          actor.style.transform=`translate(${dx}%,${dy}%) scaleX(${flip})`;
        }else{
          actor.style.width="29%";actor.style.left='38%';actor.style.bottom='18%';actor.style.transform='scaleX(-1)';
        }
      }
    }
    if(image.parentElement?.dataset.photoFurniture==='v9'){
      const pivot=image.closest('[data-swing-pivot]');
      if(pivot&&image.getAttribute('href')?.endsWith('/swing-cream-cozy-v9.webp')){
        const seat=pivot.querySelector('[data-swing-bird]')?.parentElement;
        if(seat)seat.style.top=loaded?'69%':'73%';
      }
      const scene=image.closest('[data-wish-scene][data-pose="peck"]');
      const water=scene&&V9_FURNITURE[scene.dataset.wishScene]?.water;
      if(water){
        const actor=scene.lastElementChild,bird=actor.querySelector('.game-sprite');
        const young=bird?.dataset.stage==='juvenile';
        const frame=bird&&poseGeometry(bird.dataset.color,bird.dataset.stage,'peck');
        if(frame?.window&&loaded){
          // Place the native peck tip on this bowl's surface. Young birds face right.
          const v=frame.window;
          const [px,py]=frame.clip.reduce((p,q)=>(young?q[0]>p[0]:q[0]<p[0])?q:p);
          const tip=Math.min(1,v.left+px*v.width/100);
          // Behind the cup, extend a perch to the atlas foot contact (459,975).
          // Use scene proportions so scrolling and resizes never require a layout read.
          const ledge=scene.querySelector('[data-drink-perch]')||document.createElement('span');
          const foot=54+41*water[0]/200+29*(young ? .54-tip : tip-.54);
          const height=100-2.55*41*(180-water[1])/200+2.55*29/.85*(.975-v.top-py*v.height/100);
          ledge.dataset.drinkPerch='';
          ledge.style.cssText=`position:absolute;left:0;top:${height}%;width:${foot+8}%;height:7%;border-radius:0 8px 8px 0;background:linear-gradient(#ba834e,#ecc389 29%,#c18d56 58%,#805432);box-shadow:0 2px 2px #56371226;pointer-events:none`;
          scene.prepend(ledge);
          actor.style.left=(54+41*water[0]/200)+'%';
          actor.style.bottom=(2.55*41*(180-water[1])/200)+'%';
          actor.style.transform=`translate(${-100*(young?tip:1-tip)}%,${100*(1-v.top)-py*v.height}%) scaleX(${young?1:-1})`;
        }else if(!loaded){
          scene.querySelector('[data-drink-perch]')?.remove();
          actor.style.left='38%';actor.style.bottom='18%';actor.style.transform='scaleX(-1)';
        }
      }
    }
    const ladder=image.closest('[data-ladder-scene]');
    if(ladder){
      const actor=ladder.querySelector('[data-ladder-bird]');
      if(actor)actor.style.top=ladderRungTop(Number(ladder.dataset.ladderScene),loaded)+'%';
    }
  }
  function realisticHangingFinish(item,svg){
    const toy=item.id==='toy-mint-cozy';
    const mark='<g data-furniture-style="warm">';
    if(!svg.includes(mark)||!svg.endsWith('</g></svg>'))return svg;
    const box=toy?'x="76" y="3" width="48" height="154"':'x="32" y="3" width="136" height="151"';
    return svg.slice(0,svg.indexOf(mark))+'<g data-furniture-style="warm" data-photo-furniture="v2"><g data-photo-fallback="">'+
      svg.slice(svg.indexOf(mark)+mark.length,-6)+photoFurnitureImage(toy?'bell-toy-v2.webp':'arch-swing-v2.webp',box)+'</g></svg>';
  }
  // Version 3 extends the material finish without rewriting a saved photograph.
  // The complete old leaf assembly (including its motif) stays in the fallback.
  function realisticLeafShelfFinish(item,svg){
    const leaf=item.id==='toy-peach-cozy',mark='<g data-furniture-style="warm">';
    if(!svg.includes(mark)||!svg.endsWith('</g></svg>'))return svg;
    const box=leaf?'x="53" y="3" width="94" height="155"':'x="12" y="81" width="176" height="62"';
    const motif=leaf?'<g data-room-motif="leaf">'+roomMotifs[item.id]+'</g>':'';
    return svg.slice(0,svg.indexOf(mark))+'<g data-furniture-style="warm" data-photo-furniture="v3"><g data-photo-fallback="">'+
      motif+svg.slice(svg.indexOf(mark)+mark.length,-6)+photoFurnitureImage(leaf?'leaf-mobile-v3.webp':'rest-shelf-v3.webp',box)+'</g></svg>';
  }
  // V4 only changes the rendering of the ordinary two-fork branch. Its
  // inventory key, price and earlier album finishes remain exactly as before.
  function realisticForkFinish(svg){
    const mark='<g data-furniture-style="warm">';
    if(!svg.includes(mark)||!svg.endsWith('</g></svg>'))return svg;
    return svg.slice(0,svg.indexOf(mark))+'<g data-furniture-style="warm" data-photo-furniture="v4"><g data-photo-fallback="">'+
      svg.slice(svg.indexOf(mark)+mark.length,-6)+photoFurnitureImage('fork-perch-v4.webp','x="12" y="80" width="176" height="64"')+'</g></svg>';
  }
  function realisticRingsFinish(svg){
    const mark='<g data-furniture-style="warm">';
    if(!svg.includes(mark)||!svg.endsWith('</g></svg>'))return svg;
    return svg.slice(0,svg.indexOf(mark))+'<g data-room-motif="rings" data-furniture-style="warm" data-photo-furniture="v5"><g data-photo-fallback="">'+
      svg.slice(svg.indexOf(mark)+mark.length,-10)+roomMotifs['toy-rose-cozy']+'</g>'+
      photoFurnitureImage('rings-mobile-v5.webp','x="78" y="3" width="44" height="154"','xMidYMid meet')+'</g></svg>';
  }
const BATCH_FURNITURE=Object.freeze({
 'perch-sky-cozy':{label:'だんだん枝',file:'step-perch-v6.webp',box:[12,81,176,76]},
 'toy-sky-cozy':{label:'ことこと小枝',file:'twig-mobile-v6.webp',box:[34,3,132,154]},
 'swing-peach-cozy':{label:'赤い実',file:'berry-swing-v6.webp',box:[32,3,136,151]},
 'swing-rose-cozy':{label:'小さな灯り',file:'lantern-swing-v6.webp',box:[32,3,136,151]},
 'swing-lavender-cozy':{label:'かごの影',file:'wicker-swing-v6.webp',box:[32,3,136,151]},
 'swing-lemon-cozy':{label:'夕やけの布',file:'sunset-swing-v6.webp',box:[32,3,136,151]},
 'swing-sky-cozy':{label:'まるまどの しずく',file:'dew-swing-v6.webp',box:[32,3,136,151]},
 'bath-lemon-cozy':{label:'すいれんの 水あびばち',file:'lotus-bath-v6.webp',box:[12,72,176,82]},
 'water-aqua-cozy':{label:'しずくの 水さし',file:'droplet-pitcher-v6.webp',box:[38,37,124,119]},
 'greens-cream-cozy':{label:'貝がらの 青なざら',file:'shell-greens-v6.webp',box:[28,50,144,107]},
 'bath-cream-cozy':{label:'白い こぶね',file:'boat-bath-v6.webp',box:[12,79,176,76]},
 'paper-aqua-cozy':{label:'水の わ',file:'paper-ripple-v6.webp',box:[13,45,174,100]},
 'paper-sky-cozy':{label:'水かがみ',file:'paper-mirror-v6.webp',box:[13,45,174,100]},
 'paper-peach-cozy':{label:'木もれ日',file:'paper-sun-v6.webp',box:[13,45,174,100]},
 'paper-lavender-cozy':{label:'夕やけ',file:'paper-dusk-v6.webp',box:[13,45,174,100]},
 'feed-mint-cozy':{label:'丸いごはん鉢',file:'starter-feeder-empty-v6.webp',box:[27,66,146,86]},
 'water-mint-cozy':{label:'ガラス給水塔',file:'starter-water-v6.webp',box:[55,23,90,133]},
 'bath-mint-cozy':{label:'丸い水浴び鉢',file:'starter-bath-v6.webp',box:[13,73,174,83]},
 'greens-mint-cozy':{label:'丸い青菜立て',file:'starter-greens-v6.webp',box:[44,22,112,134]},
 'shellgrit-mint-cozy':{label:'丸いボレー鉢',file:'starter-shellgrit-v6.webp',box:[27,65,146,87]},
 'paper-mint-cozy':{label:'草花の敷き紙',file:'starter-paper-v6.webp',box:[13,45,174,100]},
 'toy-sky-lovely':{label:'木のはしご',file:'ladder-v6.webp',box:[40,3,120,154]}
});
// V7 only extends the live catalogue. Previous photo versions retain their
// original art, including the original schematic fallback for these eight IDs.
const NEXT_FURNITURE=Object.freeze({
 'perch-lemon-cozy':{file:'rope-perch-v7.webp',box:[12,80,176,28]},
 'perch-peach-cozy':{file:'ladder-perch-v7.webp',box:[12,23,176,80]},
 'perch-cream-cozy':{file:'arch-perch-v7.webp',box:[12,34,176,69]},
 'perch-aqua-cozy':{file:'terrace-perch-v7.webp',box:[12,39,176,64]},
 'toy-lemon-cozy':{file:'flower-mobile-v7.webp',box:[35,3,130,154]},
 'toy-lavender-cozy':{file:'loops-mobile-v7.webp',box:[35,3,130,154]},
 'toy-cream-cozy':{file:'blocks-mobile-v7.webp',box:[35,3,130,154]},
 'toy-aqua-cozy':{file:'rattan-mobile-v7.webp',box:[35,3,130,154]}
});
// V8 extends care vessels only; saved photographs use the original four slots and v0–7.
const CARE_FURNITURE=Object.freeze({
 'bath-rose-cozy':{file:'bath-oval-rose-v8.webp',box:[15,64,170,91],water:[100,103,26]},
 'bath-sky-cozy':{file:'bath-square-sky-v8.webp',box:[24,49,152,106],water:[100,100,25]},
 'bath-lavender-cozy':{file:'bath-shell-lavender-v8.webp',box:[13,45,174,110],water:[100,110,24]},
 'bath-peach-cozy':{file:'bath-halfmoon-peach-v8.webp',box:[13,57,174,98],water:[100,103,25]},
 'bath-aqua-cozy':{file:'bath-hex-aqua-v8.webp',box:[23,44,154,111],water:[100,104,25]},
 'water-lemon-cozy':{file:'water-drop-lemon-v8.webp',box:[44,23,112,133],water:[79,130,13]},
 'feed-rose-cozy':{file:'feed-square-rose-v8.webp',box:[36,39,128,113],grain:[[.50,.40,.24,.14,0]]},
 'feed-sky-cozy':{file:'feed-boat-sky-v8.webp',box:[17,44,166,108],grain:[[.51,.39,.29,.14,-24]]},
 'feed-lemon-cozy':{file:'feed-flower-lemon-v8.webp',box:[36,38,128,114],grain:[[.50,.44,.24,.14,0]]},
 'feed-lavender-cozy':{file:'feed-plate-lavender-v8.webp',box:[22,44,156,108],grain:[[.50,.45,.32,.20,0]]},
 'feed-peach-cozy':{file:'feed-pedestal-peach-v8.webp',box:[42,44,116,108],grain:[[.50,.30,.27,.14,0]]},
 'feed-cream-cozy':{file:'feed-duo-cream-v8.webp',box:[16,66,168,86],grain:[[.28,.38,.15,.15,0],[.72,.38,.15,.15,0]]},
 'feed-aqua-cozy':{file:'feed-tall-aqua-v8.webp',box:[54,52,92,100],grain:[[.50,.29,.29,.15,0]]}
});
// Coordinates measured against the eight photographed feeder openings (normalized
// to each cropped WebP). Align the real rim to the established dining contact,
// keeping the PNG/WebP's photo texture and the original feeding geometry together.
const PHOTO_FEED_RIMS=Object.freeze([
 {rim:[.50,.34,.48,.31],ratio:363/421},
 {rim:[.50,.34,.47,.32],ratio:335/377},
 {rim:[.50,.36,.48,.33],ratio:262/400},
 {rim:[.50,.41,.46,.36],ratio:317/355},
 {rim:[.50,.43,.48,.40],ratio:283/407},
 {rim:[.50,.30,.48,.28],ratio:333/359},
 {rim:[.75,.31,.235,.30],ratio:217/424,left:[.25,.31,.235,.30]},
 {rim:[.50,.23,.45,.21],ratio:319/292}
]);
const FEED_RIMS=[[100,91,65,18.85],[100,90,58,15.84],[100,104,71,18.96],[100,89,58,15.84],[100,126,71,18.96],[100,76,60,17.4],[137,94.42,40.92,11.87],[100,65,39,11.28]];
function photoFeedGeometry(item){
 const form=furnitureFormIndex(itemColor(item).hex),{rim,ratio,left}=PHOTO_FEED_RIMS[form], [cx,cy,rx,ry]=FEED_RIMS[form];
 const w=rx/rim[2],natural=w*ratio;
 const h=Math.min(natural,Math.max(ry/rim[3],natural*.68),(172-cy)/(1-rim[1]));
 const x=cx-rim[0]*w,y=cy-rim[1]*h;
 const annotate=([px,py,prx,pry])=>`<ellipse data-photo-care-rim="" cx="${x+px*w}" cy="${y+py*h}" rx="${prx*w}" ry="${pry*h}" fill="none" stroke="none"/>`;
 return {box:[x,y,w,h],rims:(left?annotate(left):'')+annotate(rim)};
}
// Keep exactly the original grains, their colors, and the true cup transforms.
// Their established coordinates are now aligned to the photographed opening.
function carePhotoGrains(body,item){
 const matches=[...body.matchAll(/<ellipse [^>]*fill="(#b89355|#f5e4b6|#c7aa71|#968151|#f7edce|#b8a072)"[^>]*\/>/g)].map(m=>m[0]);
 if(!matches.length)return '';
 const double=item.id==='feed-cream-cozy',n=double?2:1,count=matches.length/n;
 return '<g data-photo-grains="">'+Array.from({length:n},(_,j)=>'<g data-photo-grain-cup="'+j+'"'+(double?' transform="translate('+(j?75:-12)+' 38) scale(.62)"':'')+'>'+matches.slice(j*count,(j+1)*count).join('')+'</g>').join('')+'</g>';
}
// V9 extends only newly photographed exact IDs. Historical v0–8 stay untouched.
const V9_FURNITURE=Object.freeze({
 "water-rose-cozy":{
  "file":"water-rose-cozy-v9.webp",
  "box":[
   30,
   44.75,
   140,
   106.25
  ],
  "water":[
   100,
   76.63,
   22.4
  ]
 },
 "water-sky-cozy":{
  "file":"water-sky-cozy-v9.webp",
  "box":[
   26,
   59.07,
   148,
   91.93
  ],
  "water":[
   100,
   84.81,
   23.68
  ]
 },
 "water-lavender-cozy":{
  "file":"water-lavender-cozy-v9.webp",
  "box":[
   41,
   11.99,
   118,
   140.01
  ],
  "water":[
   92.92,
   72.2,
   16.52
  ]
 },
 "water-peach-cozy":{
  "file":"water-peach-cozy-v9.webp",
  "box":[
   17,
   56.32,
   166,
   94.68
  ],
  "water":[
   100,
   89.46,
   29.88
  ]
 },
 "water-cream-cozy":{
  "file":"water-cream-cozy-v9.webp",
  "box":[
   29,
   37.65,
   142,
   113.35
  ],
  "water":[
   97.16,
   73.92,
   21.3
  ]
 },
 "greens-rose-cozy":{
  "file":"greens-rose-cozy-v9.webp",
  "box":[
   51,
   21.19,
   98,
   132.81
  ]
 },
 "greens-sky-cozy":{
  "file":"greens-sky-cozy-v9.webp",
  "box":[
   56,
   22.5,
   88,
   131.5
  ]
 },
 "greens-lemon-cozy":{
  "file":"greens-lemon-cozy-v9.webp",
  "box":[
   46,
   11.95,
   108,
   142.05
  ]
 },
 "greens-lavender-cozy":{
  "file":"greens-lavender-cozy-v9.webp",
  "box":[
   30,
   28.55,
   140,
   125.45
  ]
 },
 "greens-peach-cozy":{
  "file":"greens-peach-cozy-v9.webp",
  "box":[
   26,
   35.46,
   148,
   118.54
  ]
 },
 "greens-aqua-cozy":{
  "file":"greens-aqua-cozy-v9.webp",
  "box":[
   28,
   60.26,
   144,
   93.74
  ]
 },
 "shellgrit-rose-cozy":{
  "file":"shellgrit-rose-cozy-v9.webp",
  "box":[
   34,
   42.35,
   132,
   108.65
  ]
 },
 "shellgrit-sky-cozy":{
  "file":"shellgrit-sky-cozy-v9.webp",
  "box":[
   22,
   50.87,
   156,
   100.13
  ]
 },
 "shellgrit-lemon-cozy":{
  "file":"shellgrit-lemon-cozy-v9.webp",
  "box":[
   28,
   27.21,
   144,
   123.79
  ]
 },
 "shellgrit-lavender-cozy":{
  "file":"shellgrit-lavender-cozy-v9.webp",
  "box":[
   21,
   53.3,
   158,
   97.7
  ]
 },
 "shellgrit-peach-cozy":{
  "file":"shellgrit-peach-cozy-v9.webp",
  "box":[
   41,
   44.12,
   118,
   106.88
  ]
 },
 "shellgrit-cream-cozy":{
  "file":"shellgrit-cream-cozy-v9.webp",
  "box":[
   17,
   52.57,
   166,
   98.43
  ]
 },
 "shellgrit-aqua-cozy":{
  "file":"shellgrit-aqua-cozy-v9.webp",
  "box":[
   63,
   39.84,
   74,
   111.16
  ]
 },
 "swing-cream-cozy":{
  "file":"swing-cream-cozy-v9.webp",
  "box":[
   30,
   4.18,
   140,
   149.82
  ]
 },
 "swing-aqua-cozy":{
  "file":"swing-aqua-cozy-v9.webp",
  "box":[
   25.5,
   5.38,
   149,
   148.62
  ]
 },
 "paper-rose-cozy":{
  "file":"paper-rose-cozy-v9.webp",
  "box":[
   13,
   34.56,
   174,
   110.44
  ]
 },
 "paper-lemon-cozy":{
  "file":"paper-lemon-cozy-v9.webp",
  "box":[
   25,
   42.41,
   150,
   102.59
  ]
 },
 "paper-cream-cozy":{
  "file":"paper-cream-cozy-v9.webp",
  "box":[
   13,
   33.53,
   174,
   111.47
  ]
 }
});
function renderFurnitureBatch(item,legacySvg,assetBase,finishVersion=6){
 const entry=finishVersion===9?V9_FURNITURE[item?.id]:finishVersion===8?CARE_FURNITURE[item?.id]:finishVersion===7?NEXT_FURNITURE[item?.id]:BATCH_FURNITURE[item?.id];
 if(!entry||![6,7,8,9].includes(finishVersion)||!legacySvg.endsWith('</svg>'))return legacySvg;
 const start=legacySvg.indexOf('</defs>');
 if(start<0)return legacySvg;
 const open=legacySvg.slice(0,start+7);
 let body=legacySvg.slice(start+7,-6);
 // Scene wall brackets stay visible and in the original coordinate system.
 let fixture='';
 if(body.startsWith('<g data-scene-fixture="wall"')){
  const end=body.indexOf('</g>');if(end<0)return legacySvg;
  fixture=body.slice(0,end+4);body=body.slice(end+4);
 }
 // Keep the original care-state cues outside the hidden fallback. The
 // bowl photo is deliberately empty; only the existing grain count is drawn.
 let scatter='';
 if(item.id==='feed-mint-cozy'||finishVersion===8&&entry.grain){
   const match=body.match(/<g class="game-feed-hulls"[^>]*>[\s\S]*?<\/g>/);
   if(match){scatter=match[0];body=body.replace(scatter,'');}
 }
 const feeder=item.slot==='feed'&&(item.id==='feed-mint-cozy'||finishVersion===8&&entry.grain);
 const feedGeometry=feeder?photoFeedGeometry(item):null;
 const motion=body.includes('class="game-home-water"');
 const [x,y,width,height]=feedGeometry?.box??entry.box;
 const aspect=feedGeometry||item.id==='perch-sky-cozy'?'none':'xMidYMax meet';
 const newGrains=feeder?carePhotoGrains(body,item):'';
 const waterGlint=(finishVersion===8||finishVersion===9)&&entry.water?entry.water:null;
 const glint=waterGlint?`M${waterGlint[0]-waterGlint[2]/2} ${waterGlint[1]}q${waterGlint[2]/2}-3 ${waterGlint[2]} 0`:'M88 100q12-3 24 0';
 return open+fixture+`<g data-photo-furniture="v${finishVersion}"><g data-photo-fallback="">${body}</g><image data-photo-image="pending" visibility="hidden" href="${assetBase}${entry.file}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="${aspect}"/><g data-photo-active="" display="none">${feedGeometry?.rims??''}${newGrains}${motion?`<path class="game-home-water" d="${glint}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width=".8"/>`:''}</g></g>${scatter}</svg>`;
}

  function roomPrint(item,svg,finishVersion=17){
    if(Number.isInteger(finishVersion)&&finishVersion>=10&&finishVersion<=17){
      return paintLovely(item,roomPrint(item,svg,9),GAME_ART+"furniture/",finishVersion);
    }
    if(finishVersion===9)return renderFurnitureBatch(item,roomPrint(item,svg,8),GAME_ART+"furniture/",9);
    if(finishVersion===8)return renderFurnitureBatch(item,roomPrint(item,svg,7),GAME_ART+"furniture/",8);
    if(finishVersion===7)return renderFurnitureBatch(item,roomPrint(item,svg,6),GAME_ART+"furniture/",7);
    if(finishVersion===6)return renderFurnitureBatch(item,roomPrint(item,svg,5),GAME_ART+"furniture/",6);
    if(finishVersion===5&&item.id==='toy-rose-cozy')return realisticRingsFinish(svg);
    if([4,5].includes(finishVersion)&&item.id==='perch-rose-cozy')return realisticForkFinish(svg);
    if(item.id==='perch-mint-cozy'&&[1,2,3,4,5].includes(finishVersion))return naturalBranchFinish(svg);
    if([2,3,4,5].includes(finishVersion)&&['toy-mint-cozy','swing-mint-cozy'].includes(item.id))return realisticHangingFinish(item,svg);
    if([3,4,5].includes(finishVersion)&&['toy-peach-cozy','perch-lavender-cozy'].includes(item.id))return realisticLeafShelfFinish(item,svg);
    const rain=roomKey(item.id);
    if(rainKeys.includes(rain))return svg.replace('</svg>','<g data-room-motif="'+rain+'">'+rainArt(rain,true)+'</g></svg>');
    if(item.id===boatId)return svg.replace('</svg>','<g data-room-motif="boat" transform="translate(100 103) scale(1.32)">'+boatHull+'</g></svg>');
    if(item.id==='paper-aqua-cozy'||item.id==='paper-sky-cozy')return svg.replace('</svg>',waterPrint(roomKey(item.id))+'</svg>');
    const motif=roomMotifs[item.id];
    if(motif)return svg.replace('</svg>','<g data-room-motif="'+roomKey(item.id)+'">'+motif+'</g></svg>');
    const sun=item.id==='paper-peach-cozy';
    if(!sun&&item.id!=='paper-lavender-cozy')return svg;
    const print=sun?
      '<path fill="#c2d399" d="M40 48H160L184 143H16Z"/><g fill="#fff7ca"><ellipse cx="94" cy="76" rx="31" ry="15"/><ellipse cx="57" cy="109" rx="23" ry="13"/><ellipse cx="138" cy="114" rx="33" ry="18"/></g><path fill="#759964" d="M44 50q30 0 32 22Q50 75 44 50M154 57q-31 5-26 29 24-2 26-29M89 136q-9-32 19-39 7 24-19 39"/><path fill="none" stroke="#fff5ca" d="M51 55l19 13m76-5-15 18m-26 24-13 24"/>':
      '<path fill="#eda083" d="M40 48H159L179 138H18Z"/><circle cx="122" cy="87" r="27" fill="#fff1b7"/><path fill="#bd858b" d="M26 102q30-21 74-3t69-6l10 44H18Z"/><path fill="#f4b99d" d="M25 109h146l7 27H19Z"/><path stroke="#fff6c7" stroke-width="3" d="M92 115h53m-46 8h36m-22 6h30"/><path fill="#fce0ba" d="M151 116l28 22-25-4Z"/>';
    return svg.replace('</svg>','<g data-room-print="'+(sun?'sun':'dusk')+'">'+print+'</g></svg>');
  }
  // A room layout is local to this device and world, just like a display
  // preference. Keep the inventory and the versioned save independent of it.
  const leafGapKey=w=>'buncho.leaf-gap.v1.'+w.worldId;
  function readLeafGap(w){
    try{
      const gap=guideStorage?.getItem(leafGapKey(w));
      if(gap==='near'||gap==='far')return gap;
    }catch{}
    return null;
  }
  function placedLeafGap(){
    return world.decor.equipped.toy==='toy-peach-cozy'?readLeafGap(world):null;
  }
  const hasLeaf=trial=>trial.kind==='leaf'||trial.kind==='both';
  function trialResponse(w,b,kind,gap){
    if(lifeStatus(w,b)?.condition||b.needs.energy<60||b.needs.food<60)
      return ['rest',.42,'いまは ひとやすみ。'];
    const {caution,curiosity,sociability}=b.personality;
    const quiet=caution>Math.max(curiosity,sociability)||b.preference==='静かな枝';
    if(gap&&(kind==='leaf'||kind==='both')){
      const explorer=!quiet&&(curiosity>=55||b.preference==='探検');
      if(gap==='far')return explorer?['right',.45,'くるっ。木のはの ほうへ！']:['right',.31,'ここから 木のはを じーっ。'];
      if(!explorer)return ['right',.26,'ひと足 さがって ちらっ。'];
      return b.stage==='juvenile'?['right',.31,'木のはの となりへ ちょん！']:['tilt',.55,'木のはの となりで こてん。'];
    }
    if(kind==='twig'||kind==='rings')return ['right',quiet?.35:.59,
      kind==='twig'?(quiet?'小さな実を ちらっ。':'木の実に コツン！'):(quiet?'みどりの輪を じーっ。':'どの輪に コツン？')];
    if(kind==='swing')return quiet?['rest',.37,'ぶらんこの 下で ひとやすみ。']:['right',.52,'ちょこん。ゆらゆらの せき！'];
    if(kind==='floor')return ['rest',.43,'足もとが かわったね。'];
    if(kind==='both')kind=quiet||curiosity<55&&b.preference!=='探検'?'shelf':'leaf';
    if(kind==='shelf')return ['rest',.43,'ぺたん。ここで まんまる。'];
    if(kind==='branch')return quiet?['preen',.37,'すみっこで 羽づくろい。']:['right',.61,'ちょん。えだの さきへ！'];
    if(quiet)return ['right',.34,'すこし はなれて じーっ。'];
    if(kind==='bell')return sociability>=55||b.preference==='おしゃべり'?
      ['right',.61,'ベルと いっしょに ぴぴっ！']:['right',.47,'じっと ベルを 見てるよ。'];
    return [b.stage==='juvenile'?'right':'tilt',.60,'木のはの そばへ ぴょん！'];
  }
  function trialItems(trial){
    if(trial.pieces)return trial.pieces.map(roomPiece);
    if(trial.kind==='boat'||trial.kind==='dew')return [roomPiece(trial.kind)];
    return [...(trial.kind==='both'?['shelf','leaf']:['floor','swing'].includes(trial.kind)?[]:[trial.kind]),...(trial.swing?[trial.swing]:[]),...(trial.paper?[trial.paper]:[])].map(roomPiece);
  }
  // A device-only album. No names, media bytes, game clock updates or journal edits.
  // A unique key and add (never put) protect the first photo across tabs.
  let album=null;
  const photoStages=['juvenile','adult'];
  const photoKey=b=>JSON.stringify([world.worldId,b.id,b.bornTick]);
  const photoSlotIds=['perch','toy','paper','swing'];
  const photoContext=b=>JSON.stringify([panel,photoKey(b),b.stage,b.color,b.home,
    ...photoSlotIds.map(s=>world.decor.equipped[s]),placedLeafGap()]);
  function photoBird(){
    if(panel==='diary')return findBird(world,diaryBirdId());
    if(panel==='decorate'&&showRoomPicks&&decorFilter==='owned'&&!previewItem&&!roomTrial)return roomModel(world);
  }
  // A visit is shorter than a bird's lifetime. In particular, a goodbye and
  // re-invitation can share the same tick. Carry only our own poll across it.
  let seatPlay=null;
  function seatPair(w,id){
    const host=getProtagonistBird(w),guest=w.birds.find(b=>b.id===id);
    if(w.field.place!=='home'||w.encounters.garden.open||w.encounters.raptor?.active||
      host?.home!=='resident'||guest?.home!=='visitor'||
      ![host,guest].every(b=>isAlive(w,b)&&photoStages.includes(b.stage)&&b.action.kind!=='nest'&&
        !lifeStatus(w,b)?.condition&&b.needs.energy>=60&&b.needs.food>=60))return null;
    const {perch,toy}=w.decor.equipped;
    const signature=JSON.stringify([w.worldId,host.id,host.bornTick,host.stage,host.color,
      guest.id,guest.bornTick,guest.stage,guest.color,guest.arrivedTick,perch,toy]);
    return {host,guest,perch,toy,signature};
  }
  function seatCurrent(s){
    return s&&selected===s.guestId&&s.panel===panel&&s.inSheet===sheetOpen&&
      fieldViewRequest===s.view&&s.revision===world.revision&&seatPair(world,s.guestId)?.signature===s.signature;
  }
  // A two-fork photograph freezes each bird's own response. Older photographs
  // (including the same furniture ID) have no scene field and keep their framing.
  const forkPairId='perch-rose-cozy';
  function forkPairChoices(host,guest,action){
    const quiet=b=>b.personality.caution>b.personality.curiosity||b.preference==='静かな枝';
    const explores=b=>b.stage==='adult'&&!quiet(b)&&(b.personality.curiosity>=55||b.preference==='探検');
    // One bird has room on the fine offshoot. If both want it, the visitor
    // explores while the host watches from the broad branch.
    const lower=action==='watch'?(explores(guest)?'guest':explores(host)?'host':null):null;
    const response=(bird,role)=>({
      spot:lower===role?'lower':role==='host'||lower==='host'?'upperLeft':'upperRight',
      pose:action==='call'?(quiet(bird)?'tilt':role==='host'?'right':'left'):
        lower===role?'tilt':quiet(bird)?'preen':role==='host'?'right':'left'
    });
    return {host:response(host,'host'),guest:response(guest,'guest')};
  }
  function validForkSeat(p){
    if(p.scene===undefined)return true;
    if(p.scene!=='fork-v1'||p.perch!==forkPairId||p.finishVersion!==4||
      !['call','watch'].includes(p.forkAction))return false;
    const valid=(a,upper)=>a&&[upper,'lower'].includes(a.spot)&&
      ['left','right','tilt','preen'].includes(a.pose)&&
      (a.spot!=='lower'||p.forkAction==='watch'&&a.pose==='tilt');
    return valid(p.forkHost,'upperLeft')&&valid(p.forkGuest,p.forkHost.spot==='lower'?'upperLeft':'upperRight')&&
      !(p.forkHost.spot==='lower'&&p.forkGuest.spot==='lower')&&
      !(p.hostStage==='juvenile'&&p.forkHost.spot==='lower')&&
      !(p.guestStage==='juvenile'&&p.forkGuest.spot==='lower');
  }
  function forkSeatFrame(p,host,guest){
    const item=world.decor.inventory.find(it=>it.slot==='perch'&&it.id===p.perch);
    const positions={upperLeft:[48,84],upperRight:[104,84],lower:[137,131]};
    const actor=(bird,stage,a)=>{
      const [x,y]=positions[a.spot];
      return `<span data-seat-bird="${escape(bird.id)}" data-seat-spot="${a.spot}" data-seat-pose="${a.pose}" style="display:grid;position:absolute;left:${x/2}%;top:${y/1.5}%;width:${stage==='juvenile'?20:23}%;transform:translate(-50%,-97.5%)">${birdSvg(bird.color,stage,a.pose)}</span>`;
    };
    const words=a=>a.spot==='lower'?'細い えだから ちらり。':a.pose==='preen'?'太い えだで 羽づくろい。':
      a.pose==='tilt'?'首を こてん。':'太い えだに ちょん。';
    return `<div data-seat-frame="${p.forkAction}" data-seat-scene="fork-v1" style="position:relative;aspect-ratio:200/150;overflow:hidden;border-radius:15px;background:radial-gradient(ellipse at 76% 0%,#fff9db,transparent 65%),linear-gradient(#d3ebe7,#fff5de)" aria-hidden="true">
      <span data-seat-piece="perch" style="display:grid;position:absolute;width:100%;left:0;top:0">${itemArt(item,p.finishVersion)}</span>
      ${actor(host,p.hostStage,p.forkHost)}${actor(guest,p.guestStage,p.forkGuest)}
    </div><span role="status">${escape(host.name)}　${words(p.forkHost)}<br>${escape(guest.name)}　${words(p.forkGuest)}</span>`;
  }
  function seatFrame(p,host,guest){
    if(p.scene==='fork-v1')return forkSeatFrame(p,host,guest);
    const middle=p.place==='middle',pause=p.place==='pause';
    const art=(slot,style)=>{
      const i=world.decor.inventory.find(it=>it.slot===slot&&it.id===p[slot]);
      return `<span data-seat-piece="${slot}" style="display:grid;position:absolute;${style}">${itemArt(i,p.finishVersion??0)}</span>`;
    };
    const actor=(bird,stage,pose,x)=>`<span data-seat-bird="${escape(bird.id)}" data-seat-pose="${pose}" style="display:grid;position:absolute;left:${x}%;top:67%;width:${stage==='juvenile'?22:26}%;transform:translate(-50%,-97%)">${birdSvg(bird.color,stage,pose)}</span>`;
    const caption=middle?'ふたりで おもちゃを じーっ。':pause?'ちょっと はなれて、こてん。':
      p.pose==='tilt'?'ならんで 首を こてん。':'となりに ちょん。おなじ ほうを 見た！';
    return `<div data-seat-frame="${p.place}" style="position:relative;aspect-ratio:1.85;overflow:hidden;border-radius:15px;background:radial-gradient(ellipse at 76% 0%,#fff9db,transparent 65%),linear-gradient(#d3ebe7,#fff5de 78%,#f7deb9)" aria-hidden="true">
      ${art('perch','width:104%;left:-2%;top:-12%')}
      ${art('toy','width:32%;left:'+(middle?34:67)+'%;top:-4%')}
      ${actor(host,p.hostStage,'right',middle?22:pause?22:32)}
      ${actor(guest,p.guestStage,p.pose,middle?78:pause?64:56)}
    </div><span role="status">${caption}</span>`;
  }
  function seatShot(pair,place){
    const {host,guest,perch,toy}=pair;
    const p={host:photoKey(host),guest:photoKey(guest),hostStage:host.stage,guestStage:guest.stage,
      hostColor:host.color,guestColor:guest.color,perch,toy,place,tick:world.tick,finishVersion:perch===forkPairId?4:photoVersion([perch,toy],NEXT_FURNITURE[perch]||NEXT_FURNITURE[toy]?7:BATCH_FURNITURE[perch]||BATCH_FURNITURE[toy]?6:toy==='toy-rose-cozy'?5:4),
      pose:place==='middle'?'left':place==='pause'||guest.preference==='探検'?'tilt':'right'};
    if(perch===forkPairId){
      const action=place==='watch'?'watch':'call',choices=forkPairChoices(host,guest,action);
      return {...p,place:'middle',scene:'fork-v1',forkAction:action,forkHost:choices.host,forkGuest:choices.guest};
    }
    return p;
  }
  function seatEntry(b){
    if(!(sheetOpen&&panel==='garden'||!sheetOpen&&panel==='profile'))return '';
    const pair=seatPair(world,b.id);
    if(!pair)return '';
    const s=seatCurrent(seatPlay)?seatPlay:null;
    const btn=(key,label,active=false)=>`<button type="button" data-seat-action="${key}" data-seat-guest="${escape(b.id)}" data-seat-revision="${world.revision}" ${['middle','edge','call','watch'].includes(key)?'aria-pressed="'+active+'"':''} ${s?.pending?'disabled':''} style="min-width:0;min-height:44px;white-space:normal;font-size:max(15px,.95rem);line-height:1.35;border-radius:13px;padding:6px;background:${active?'#326557':'#fffdf6'};color:${active?'white':'#354839'};border:1px solid #adba9a">${label}</button>`;
    const wrap=body=>`<section data-seat-play tabindex="-1" style="display:grid;grid-column:1/-1;gap:6px;margin:8px auto;max-width:360px;padding:8px;background:#eef4e7;border-radius:16px;overflow-wrap:anywhere;line-height:1.45;color:#354839;font-size:max(15px,.95rem)">${body}</section>`;
    if(!s)return wrap(btn('open','ふたりの えだで あそぶ'));
    const p=s.shot;
    const fork=p.scene==='fork-v1';
    return wrap(`<strong>${fork?'':'左　'}${escape(pair.host.name)}　・　${fork?'':'右　'}${escape(b.name)}</strong>
      ${seatFrame(p,pair.host,b)}
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px">
        ${fork?btn('call','よんでみる',p.forkAction==='call')+btn('watch','みまもる',p.forkAction==='watch'):btn('middle','おもちゃを<br>まんなかへ',p.place==='middle')+btn('edge','おもちゃを<br>はしへ',p.place!=='middle')}
      </div>
      ${p.place==='pause'?btn('wait','そっと まつ'):''}
      ${s.note?`<span role="status">${s.note}</span>`:''}
      ${s.saved?'':btn('keep','この一まいを のこす')+'<small>この端末の「えだの 写真」に、ふたりで１まい。</small>'}
      ${btn('close','あそびを おわる')}`);
  }
  const seatPrefix=key=>key+'/guest/';
  function keepSeat(s){
    return new Promise((resolve,reject)=>{
      let blocked=false;
      const req=root.ownerDocument.defaultView.indexedDB.open('buncho-room-photos-v1',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('branch');
      req.onblocked=req.onerror=()=>{blocked=true;reject();};
      req.onsuccess=async()=>{
        const db=req.result;
        try{
          if(blocked)return;
          const fresh=JSON.parse(await store.exportSnapshot());
          if(!alive||document.hidden||s!==seatPlay||!seatCurrent(s)||fresh.revision!==s.revision||
            seatPair(fresh,s.guestId)?.signature!==s.signature){resolve('stale');return;}
          const tx=db.transaction('branch','readwrite'),p=s.shot;
          tx.oncomplete=()=>resolve('saved');
          tx.onabort=()=>tx.error?.name==='ConstraintError'?resolve('existing'):reject();
          tx.objectStore('branch').add(p,seatPrefix(p.host)+p.guest);
        }catch{reject();}
        finally{db.close();}
      };
    });
  }
  async function useSeat(button){
    const {seatAction:key,seatGuest:id,seatRevision}=button.dataset;
    if(!alive||document.hidden||button.disabled||homeGoodbyePending||fieldPending||economyPending||
      !root.contains(button)||selected!==id||Number(seatRevision)!==world.revision||seatPlay?.pending)return;
    const pair=seatPair(world,id);
    if(!pair)return;
    if(key==='open'){
      seatPlay={guestId:id,panel,inSheet:sheetOpen,view:fieldViewRequest,revision:world.revision,
        signature:pair.signature,shot:seatShot(pair,'middle')};
    }else{
      const s=seatPlay;
      if(!seatCurrent(s))return;
      if(key==='close')seatPlay=null;
      else if(key==='keep'&&!s.saved){
        s.pending=true;button.disabled=true;
        try{
          const result=await keepSeat(s);
          if(!alive||s!==seatPlay||!seatCurrent(s))return;
          if(result==='stale'){seatPlay=null;setMessage('おうちが かわったよ。');}
          else{
            s.saved=true;
            s.note=result==='saved'?'えだの 写真に のこしたよ。':'ふたりの 写真は もう あるよ。';
          }
        }catch{
          if(!alive||s!==seatPlay||!seatCurrent(s))return;
          s.note='写真を のこせなかったよ。あそびは つづけられるよ。';
        }finally{s.pending=false;}
      }else if(pair.perch===forkPairId&&['call','watch'].includes(key)){
        s.shot=seatShot(pair,key);
      }else if(pair.perch!==forkPairId&&(key==='middle'||key==='edge'||key==='wait'&&s.shot.place==='pause')){
        const {caution,curiosity,sociability}=pair.guest.personality;
        const pause=key==='edge'&&(caution>Math.max(curiosity,sociability)||pair.guest.preference==='静かな枝');
        s.shot=seatShot(pair,key==='middle'?'middle':pause?'pause':'edge');
      }else return;
    }
    render();
    const box=root.querySelector('[data-seat-play]');
    (box?.querySelector('[data-seat-action=open]')||box)?.focus({preventScroll:true});
    box?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function seatMemories(b,session){
    if(!session?.guests?.length)return '';
    const frames=session.guests.map(p=>{
      if(!p||p.host!==photoKey(b)||p.hostColor!==b.color||!Number.isSafeInteger(p.tick)||p.tick>world.tick||
        !['middle','pause','edge'].includes(p.place)||!['left','tilt','right'].includes(p.pose)||!validForkSeat(p)||
        !['perch','toy'].every(slot=>world.decor.inventory.some(it=>it.slot===slot&&it.id===p[slot])))return '';
      const guest=allBirds(world).find(other=>other.id!==b.id&&photoKey(other)===p.guest);
      if(!guest||guest.color!==p.guestColor||p.tick<Math.max(guest.bornTick,b.bornTick)||
        ![[b,p.hostStage],[guest,p.guestStage]].every(([bird,stage])=>photoStages.includes(stage)&&
          photoStages.indexOf(stage)<=photoStages.indexOf(bird.stage)))return '';
      return `<details data-seat-memory="${escape(guest.id)}"><summary style="min-height:44px;line-height:1.6;padding:8px;overflow-wrap:anywhere">${escape(guest.name)}と ふたりの えだ</summary>${seatFrame(p,b,guest)}</details>`;
    }).join('');
    return frames;
  }
  function photoStore(session,photo){
    return new Promise((resolve,reject)=>{
      const request=root.ownerDocument.defaultView.indexedDB.open('buncho-room-photos-v1',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('branch');
      request.onerror=request.onblocked=()=>reject(new Error('Album unavailable'));
      request.onsuccess=()=>{
        const db=request.result;
        try{
          if(!alive||album!==session||session.failed){reject(new Error('Album closed'));return;}
          const tx=db.transaction('branch',photo?'readwrite':'readonly'),store=tx.objectStore('branch');
          const key=stage=>session.key+'/'+stage;
          tx.onabort=()=>reject(tx.error);
          if(photo)store.add(photo,key(photo.stage));
          const reads=photoStages.map(stage=>store.get(key(stage)));
          const prefix=seatPrefix(session.key);
          const guests=store.getAll(root.ownerDocument.defaultView.IDBKeyRange.bound(prefix,prefix+'\uffff'));
          tx.oncomplete=()=>{session.guests=guests.result;resolve(reads.map(r=>r.result));};
        }catch(error){reject(error);}
        finally{db.close();}
      };
    });
  }
  function validPhoto(p,b,index){
    return p?.stage===photoStages[index]&&index<=photoStages.indexOf(b.stage)&&
      p.bird===photoKey(b)&&p.color===b.color&&Number.isSafeInteger(p.tick)&&p.tick>=b.bornTick&&p.tick<=world.tick&&
      ['left','right','tilt','preen','back','rest','peck','stretch'].includes(p.pose)&&
      [null,'wait','call'].includes(p.action)&&[null,'near','far'].includes(p.gap)&&photoSlotIds.every(slot=>world.decor.inventory.some(i=>i.slot===slot&&i.id===p[slot]));
  }
  function branchPortrait(room,bird){
    const art=(slot,style)=>{
      const item=world.decor.inventory.find(i=>i.id===room[slot]&&i.slot===slot);
      return item?`<span aria-hidden="true" data-photo-piece="${item.id}" style="display:grid;position:absolute;${style}">${itemArt(item,room.finishVersion??0)}</span>`:'';
    };
    const size=bird.stage==='juvenile'?23:29;
    return `<div data-photo-frame="${bird.stage}" style="width:100%;max-width:345px;margin:auto;aspect-ratio:1.5;position:relative;overflow:hidden;border-radius:12px;background:linear-gradient(160deg,#fff8df,#f2cf99 74%,#dab480 74%)">
      ${art('paper','width:90%;left:5%;top:82%;transform:translateY(-50%) scaleY(.30)')}
      ${art('swing','width:27%;left:1%;top:-4%')}
      ${art('toy','width:24%;left:'+(room.gap==='near'?59:75)+'%;top:-4%')}
      ${art('perch','width:74%;left:13%;top:10%')}
      <span data-photo-subject style="position:absolute;display:grid;left:50%;top:56%;width:${size}%;transform:translate(-54%,-97.5%)">${birdSvg(bird.color,bird.stage,bird.pose)}</span>
    </div>`;
  }
  const naturalReady=b=>b?.home==='resident'&&photoStages.includes(b.stage)&&isAlive(world,b)&&growthHomeAvailable()&&
    b.action.kind!=='nest'&&!lifeStatus(world,b)?.condition&&b.needs.energy>=60&&b.needs.food>=60;
  function naturalPerchFrame(b,spot,item=roomPiece('natural')){
    const tip=spot==='tip',young=b.stage==='juvenile';
    const quiet=b.personality.caution>Math.max(b.personality.curiosity,b.personality.sociability)||b.preference==='静かな枝';
    const ready=naturalReady(b);
    const pose=!ready?'rest':tip?(quiet||young?'tilt':'right'):(quiet?'preen':young?'right':'stretch');
    const line=!ready?'いまは ひとやすみ。':tip?(quiet?'えだの さきから じーっ。':young?'小さな 足で ちょん！':'ぴょん。さきまで 見に きた！'):(quiet?'太い えだで 羽づくろい。':young?'しっかり つかまった！':'太い えだで ぐーんと のび。');
    return `<div data-natural-frame="${spot}" style="position:relative;max-width:335px;width:100%;margin:auto;aspect-ratio:200/126;overflow:hidden;border-radius:14px;background:radial-gradient(ellipse at 72% 0%,#fff9df,transparent 65%),linear-gradient(#d1e7dc,#fff4d9)">
      <span style="position:absolute;display:grid;width:96%;left:2%;top:-2%">${itemArt(item)}</span>
      <span data-natural-bird data-natural-pose="${pose}" style="position:absolute;display:grid;left:${tip?40:64}%;top:${tip?44:60}%;width:${young?20:25}%;transform:translate(-54%,-97.5%)">${birdSvg(b.color,b.stage,pose)}</span>
    </div><div role="status" style="text-align:center;font-weight:bold;font-size:max(15px,.95rem);line-height:1.45">${line}</div>`;
  }
  function naturalPerchView(b,trial){
    const spot=naturalReady(b)&&trial.naturalSpot==='tip'?'tip':'root';
    const pick=(k,label)=>`<button type="button" data-natural-spot="${k}" aria-pressed="${spot===k}" ${naturalReady(b)?'':'disabled'} style="min-height:44px;white-space:normal;font-size:max(15px,.95rem);background:${spot===k?'#315e4d':'#fffdf6'};color:${spot===k?'white':'#354839'}">${label}</button>`;
    return `<section data-natural-play="trial" style="display:grid;gap:5px">${naturalPerchFrame(b,spot)}<div role="group" aria-label="えだの 場所" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px">${pick('tip','ほそい さき')}${pick('root','ふとい ところ')}</div></section>`;
  }
  function useNaturalPerch(button){
    const b=roomModel(world),trial=roomTrial,spot=button.dataset.naturalSpot;
    if(!alive||panel!=='decorate'||fieldPending||economyPending||document.hidden||!root.contains(button)||
      trial?.kind!=='natural'||trial.worldId!==world.worldId||b?.id!==trial.bird||!naturalReady(b)||!['tip','root'].includes(spot))return;
    trial.naturalSpot=spot;render();
    root.querySelector('[data-natural-spot="'+spot+'"]')?.focus({preventScroll:true});
  }
  function branchAlbum(b){
    if(!b||!photoStages.includes(b.stage))return '';
    const session=album?.context===photoContext(b)?album:null;
    const button=(key,label,active=false)=>`<button type="button" data-branch-photo="${key}" style="min-width:0;min-height:44px;padding:5px;white-space:normal;overflow-wrap:anywhere;font-size:max(15px,.95rem);line-height:1.35;border-radius:12px;${active?'background:#315e4d;color:white':''}" ${session?.pending?'disabled':''}>${label}</button>`;
    const wrap=body=>`<div data-photo-owner="${escape(b.id)}" style="display:grid;gap:6px;min-width:0">${body}${seatMemories(b,session)}</div>`;
    if(!session)return wrap(button('open',b.home==='resident'&&isAlive(world,b)&&growthHomeAvailable()?'えだの 写真を みる・とる':'えだの 写真を みる'));
    const close=button('close','写真を とじる');
    if(session.pending)return wrap('<span role="status">写真を ひらいているよ</span>');
    if(session.failed)return wrap(`<span role="status">${session.failed==='keep'?'写真を のこせなかったよ。':'写真を ひらけなかったよ。'}もう一度 ひらいてね。</span>`+close);
    const photos=session.photos.filter((p,i)=>validPhoto(p,b,i));
    const past=photos.find(p=>p.stage===session.stage)||photos[0];
    const here=b.home==='resident'&&isAlive(world,b)&&growthHomeAvailable()&&b.action.kind!=='nest'&&!lifeStatus(world,b)?.condition;
    if(!past&&!here)return wrap((seatMemories(b,session)?'':'いまは 写真が ないよ。')+close);
    const mode=here?(past?session.mode:'now'):'then';
    const current=branchShot(b,session);
    const subject=mode==='then'?past:current;
    const caption=mode==='then'?
      [session.saved?'写真を のこしたよ':'',past.action==='call'?'こえを かけた とき':past.action==='wait'?'そっと まった とき':''].filter(Boolean).join(' ・ '):
      session.action?gentleHomeReply(b,session.action)[1]:'';
    const title={then:'のこした 一まい',now:'いまの おへや',visit:'あの日の えだに きたよ'}[mode];
    const row=buttons=>`<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px">${buttons}</div>`;
    const pages=photos.map(p=>button(p.stage,p.stage==='juvenile'?'わかい ころ':'おとなの 写真',mode==='then'&&past===p)).join('');
    const canKeep=mode==='now'&&!photos.some(p=>p.stage===b.stage);
    const naturalVisit=mode==='visit'&&past.perch==='perch-mint-cozy'&&naturalReady(b);
    const naturalSpot=naturalVisit&&session.naturalSpot;
    return wrap(`<div role="status" tabindex="-1" data-photo-view="${mode}" style="text-align:center;font-weight:bold;overflow-wrap:anywhere;line-height:1.45">
      ${escape(b.name)} ・ ${title}
      ${naturalSpot?naturalPerchFrame(b,naturalSpot):branchPortrait(mode==='now'?current:past,subject)}
      ${caption}
      </div>
      ${mode!=='then'&&!naturalSpot?row(button('wait','そっと まつ',session.action==='wait')+button('call','こえを かける',session.action==='call')):''}
      ${naturalVisit?row(button('tip','ほそい さき',naturalSpot==='tip')+button('root','ふとい ところ',naturalSpot==='root')):''}
      ${canKeep?button('keep','この一まいを のこす',true)+'<small>この端末だけに、わかいころと おとなで １まいずつ。とり直しは できないよ。</small>':''}
      ${past?row(pages+(here?button('now','いま',mode==='now')+button('visit','あの日の えだに よぶ',mode==='visit'):'')):''}
      ${close}`);
  }
  function branchShot(b,session){
    const pose=session.action?gentleHomeReply(b,session.action)[0]:session.pose;
    return {bird:photoKey(b),stage:b.stage,color:b.color,pose,action:session.action||null,tick:world.tick,gap:placedLeafGap(),finishVersion:photoVersion(photoSlotIds.map(s=>world.decor.equipped[s]),photoSlotIds.some(s=>V9_FURNITURE[world.decor.equipped[s]])?9:photoSlotIds.some(s=>NEXT_FURNITURE[world.decor.equipped[s]])?7:photoSlotIds.some(s=>BATCH_FURNITURE[world.decor.equipped[s]])?6:world.decor.equipped.toy==='toy-rose-cozy'?5:4),
      ...Object.fromEntries(photoSlotIds.map(slot=>[slot,world.decor.equipped[slot]]))};
  }
  async function useBranchPhoto(button){
    const b=photoBird(),key=button.dataset.branchPhoto;
    if(!alive||!b||document.hidden||fieldPending||economyPending||!root.contains(button)||
      button.closest('[data-photo-owner]')?.dataset.photoOwner!==b.id||album?.pending)return;
    if(key==='close'){album=null;render();root.querySelector('[data-branch-photo=open]')?.focus();return;}
    if(key==='open')album={key:photoKey(b),context:photoContext(b),mode:'then',photos:[],
      pose:birdPose(b,{worldId:world.worldId,elapsed:poseClock.elapsed})};
    const session=album;
    if(session?.context!==photoContext(b))return;
    session.saved=false;
    if(key==='open'||key==='keep'){
      const shot=key==='keep'?branchShot(b,session):null;
      if(shot&&(!validPhoto(shot,b,photoStages.indexOf(b.stage))||session.photos[photoStages.indexOf(b.stage)]||
        b.home!=='resident'||!isAlive(world,b)||!growthHomeAvailable()||b.action.kind==='nest'||lifeStatus(world,b)?.condition))return;
      session.pending=true;
      button.disabled=true;
      try{
        session.photos=await photoStore(session,shot);
        if(shot){session.stage=b.stage;session.mode='then';session.saved=true;}
      }catch{session.failed=key;}
      session.pending=false;
      if(!alive||session!==album||!photoBird()||photoContext(photoBird())!==session.context)return;
    }else if(key==='tip'||key==='root'){
      const photos=session.photos.filter((p,i)=>validPhoto(p,b,i));
      const past=photos.find(p=>p.stage===session.stage)||photos[0];
      if(session.mode!=='visit'||past?.perch!=='perch-mint-cozy'||!naturalReady(b))return;
      session.naturalSpot=key;session.action=null;
    }else if(key==='wait'||key==='call'){session.naturalSpot=null;session.action=session.action===key?null:key;}
    else if(photoStages.includes(key)){session.mode='then';session.stage=key;session.action=null;session.naturalSpot=null;}
    else if(key==='visit'||key==='now'){
      const photos=session.photos.filter((p,i)=>validPhoto(p,b,i));
      const past=photos.find(p=>p.stage===session.stage)||photos[0];
      session.action=key==='visit'?past?.action:null;
      session.mode=key;session.naturalSpot=null;
    }
    else return;
    render();
    const view=root.querySelector('[data-photo-view]')||root.querySelector('[data-branch-photo=close]');
    view?.focus({preventScroll:true});view?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  // Home turns use only currently owned equipment and the existing swing cast.
  // A new view, changed participant, or changed equipment ends the little game.
  function homeSwingContext(b){
    if(!b||!sheetOpen||panel!=='garden'||selected!==b.id||!growthHomeAvailable()||
      world.decor.equipped.swing===dewId)return null;
    const equipped={...world.decor.equipped};
    const item=slot=>world.decor.inventory.find(i=>i.slot===slot&&i.id===equipped[slot]);
    if(!['swing','perch','paper'].every(slot=>item(slot)))return null;
    const trial={kind:'swing',worldId:world.worldId,bird:b.id,equipped};
    const cast=swingCast(b,trial);
    if(!cast)return null;
    const key=JSON.stringify([world.worldId,fieldViewRequest,careGeneration,cast.state.id,currentSet(world)]);
    return {key,trial,item};
  }
  function activeHomeSwing(b){
    const context=homeSwingContext(b);
    return context&&homeSwing?.key===context.key&&homeSwing.revision===world.revision?context:null;
  }
  let swingSerial=0;
  function swingParticipants(b){
    if(!activeHomeSwing(b)||!homeSwing.invitation)return null;
    const {phase,turnKey}=homeSwing.invitation;
    const cast=swingCast(b,homeSwing.trial);
    if(!cast||cast.state.rock)return null;
    const bird=phase==='initial'?cast.rider:cast.watcher;
    if(!bird)return null;
    const context={phase,viewKey:homeSwing.key,turnKey,tabKey:JSON.stringify([world.worldId,world.revision]),
      castKey:JSON.stringify([cast.state.id,!!cast.state.swap,!!cast.state.stopped]),
      selectedId:b.id,riderId:cast.rider.id,watcherId:cast.watcher?.id??null,alive,
      visible:!document.hidden&&!document.body.dataset.gameViewBlocked,
      tabCurrent:homeSwing.revision===world.revision,pending:!!(economyPending||fieldPending||awayReturnRequest),
      moving:!!cast.state.rock};
    return {bird,context,cast};
  }
  function inviteSwing(b,phase){
    const session=homeSwing.invitation={phase,revision:world.revision,turnKey:String(++swingSerial)};
    const live=swingParticipants(b);
    session.turn=live&&openSwingTurn(world,live.bird,live.context);
    if(!session.turn){
      if(phase==='swap')delete homeSwing.invitation;
      else homeSwing=null;
    }
  }
  function swingOfferView(b,slot){
    const live=swingParticipants(b);
    if(!live)return '';
    const {bird,context,cast}=live;
    const turn=homeSwing.invitation.turn;
    return renderSwingTurnPanel(world,bird,context,turn,{
      watchScene:({pose})=>swingScene(slot,context.phase==='swap'?cast.rider:null,bird,0,'right',pose),
      boardScene:({pose})=>swingScene(slot,bird,context.phase==='swap'?cast.rider:cast.watcher,0,pose,'left')
    });
  }
  function focusSwing(afterAsk=false){
    const target=afterAsk?root.querySelector('[data-home-swing-action="ask"]'):root.querySelector('[data-swing-turn-token] [role="status"],[data-home-swing] [data-swing-act],[data-home-swing-action="open"]');
    target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  // Keep the same choices across our own polls only if both birds, their
  // needs, the equipment and every reply are still the same.
  function refreshSwingOffer(){
    const session=homeSwing?.invitation;
    if(!session)return;
    const live=swingParticipants(chosen());
    if(!live){homeSwing=null;return;}
    const {bird,context}=live;
    const old=session.turn;
    const oldRevision=session.revision;
    const prior={...context,tabKey:JSON.stringify([world.worldId,oldRevision])};
    if(!currentSwingTurn({...world,revision:oldRevision},bird,prior,old)){homeSwing=null;return;}
    let turn=openSwingTurn(world,bird,context);
    for(const action of old.history)turn=turn&&advanceSwingTurn(world,bird,context,turn,turn.token,action);
    if(turn?.stage!==old.stage){homeSwing=null;return;}
    session.turn=turn;session.revision=world.revision;
  }
  async function swingInput(button){
    const view=button.closest('[data-home-swing]'),owner=homeSwing,session=owner?.invitation;
    const b=chosen(),token=button.closest('[data-swing-turn-token]')?.dataset.swingTurnToken;
    const action=button.dataset.swingTurnAction,entry=button.dataset.homeSwingAction,native=button.dataset.swingAct;
    if(!view||!b||!SWING_INVITATION_IDS.includes(world.decor.equipped.swing))return;
    const valid=()=>alive&&!document.hidden&&!document.body.dataset.gameViewBlocked&&!fieldPending&&!economyPending&&
      !awayReturnRequest&&chosen()?.id===b.id&&homeSwing===owner&&homeSwing?.invitation===session&&
      root.contains(button)&&!button.disabled&&button.getClientRects().length&&
      button.closest('.game-bird-sheet[open] .game-sheet-talk[open]')&&
      currentHomeSwingButton(button,homeSwingContext(chosen()))&&
      action===button.dataset.swingTurnAction&&entry===button.dataset.homeSwingAction&&native===button.dataset.swingAct&&
      (session?token===session.turn.token&&action:!action&&!token);
    if(!valid()||busy&&(!await settlePresentationPoll()||!valid()))return;
    if(action==='close'||entry==='close'){homeSwing=null;render();focusSwing(!!owner?.ask);return;}
    const revision=world.revision;
    let saved;
    try{saved=JSON.parse(await store.exportSnapshot());}catch{return;}
    if(!valid()||busy&&(!await settlePresentationPoll()||!valid())||revision!==world.revision)return;
    if(saved.worldId!==world.worldId||saved.revision!==revision||JSON.stringify(saved)!==JSON.stringify(world)){
      homeSwing=null;render();void poll();return;
    }
    if((entry==='open'||entry==='ask')&&!owner){useHomeSwingEntry(button);return;}
    if(!activeHomeSwing(chosen()))return;
    if(!session){
      if(native==='swap'&&owner.ask&&!swingCast(chosen(),owner.trial)?.state.rock){
        inviteSwing(chosen(),'swap');render();focusSwing();
      }else if(native==='start'||native==='stop'||native==='swap'&&!owner.ask)useSwing(button);
      return;
    }
    const live=swingParticipants(chosen());
    if(!live)return;
    const {bird,context,cast}=live;
    const next=advanceSwingTurn(world,bird,context,session.turn,token,action);
    if(!next)return;
    if(next.stage==='handoff'){
      const expected=next.nativeCast;
      const trial={...owner.trial,turns:{id:cast.state.id,swap:expected.toggleSwap?!cast.state.swap:!!cast.state.swap}};
      const check=swingCast(chosen(),trial);
      if(next.nativeAction!=='start'||check?.rider.id!==expected.riderId||(check.watcher?.id??null)!==expected.watcherId)return;
      owner.trial=trial;delete owner.invitation;
      startSwingMotion(trial,check.state);
      return;
    }
    session.turn=next;
    render();focusSwing();
  }
  function homeSwingControls(b){
    const context=homeSwingContext(b);
    if(!context)return '';
    const active=activeHomeSwing(b),disabled=fieldPending||economyPending?'disabled':'';
    const control=(key,label)=>`<button type="button" data-home-swing-action="${key}" style="width:100%;min-height:44px;white-space:normal;overflow-wrap:anywhere" ${disabled}>${label}</button>`;
    const invite=!active&&startSwingInvitation(world,b,{phase:'initial',viewKey:context.key});
    const entry=invite?`<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px">${control('ask','ブランコに さそう')}${control('open','いつもの ブランコ')}</div>`:control('open','ブランコで あそぶ');
    return `<div data-home-swing="${escape(context.key)}" data-home-swing-revision="${world.revision}" style="display:grid;gap:5px;max-width:335px;width:100%;margin:auto">${active?homeSwing.invitation?swingOfferView(b,context.item)||control('close','おしまい'):swingView(b,homeSwing.trial,context.item,true)+control('close','おしまい'):entry}</div>`;
  }
  function currentHomeSwingButton(button,context){
    const box=button.closest('[data-home-swing]');
    return !!context&&box?.dataset.homeSwing===context.key&&Number(box.dataset.homeSwingRevision)===world.revision;
  }
  function useHomeSwingEntry(button){
    if(!alive||document.hidden||fieldPending||economyPending||!root.contains(button))return;
    const b=chosen(),context=homeSwingContext(b),key=button.dataset.homeSwingAction;
    if(!currentHomeSwingButton(button,context))return;
    if((key==='open'||key==='ask'&&SWING_INVITATION_IDS.includes(world.decor.equipped.swing))&&!activeHomeSwing(b)){
      homeFurnitureTurn=null;homeBoat=null;homeDew=null;homeRain=null;homeLadder=null;homeBath=null;
      homeSwing={key:context.key,worldId:world.worldId,revision:world.revision,trial:context.trial};
      if(key==='ask'){homeSwing.ask=true;inviteSwing(b,'initial');}
    }else if(key==='close'&&activeHomeSwing(b))homeSwing=null;
    else return;
    render();
    if(homeSwing?.invitation){focusSwing();return;}
    const target=root.querySelector(key==='open'?'[data-home-swing] [data-swing-act="start"]':'[data-home-swing-action="open"]');
    target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  // This invitation is a view-only turn, never a care action or a reward.
  function homeLadderContext(b){
    if(!b||!sheetOpen||panel!=='garden'||selected!==b.id||!growthHomeAvailable()||
       world.field.place!=='home'||world.encounters.garden.open||b.home!=='resident'||
       !photoStages.includes(b.stage)||!isAlive(world,b)||lifeStatus(world,b)?.condition||
       b.action.kind==='nest'||b.needs.energy<60||b.needs.food<60||
       world.decor.equipped.toy!=='toy-sky-lovely')return null;
    const item=world.decor.inventory.find(i=>i.id==='toy-sky-lovely'&&i.slot==='toy');
    if(!item)return null;
    const shy=b.personality.caution>Math.max(b.personality.curiosity,b.personality.sociability)||b.preference==='静かな枝';
    const key=JSON.stringify([photoKey(b),b.stage,b.preference,b.personality,fieldViewRequest,careGeneration,currentSet(world)]);
    return {key,item,shy};
  }
  let ladderSerial=0;
  const ladderPresses=new WeakMap();
  function ladderView(b,context){
    return {alive,visible:!document.hidden&&!document.body.dataset.gameViewBlocked,sheetOpen,panel,selectedId:selected,
      nativeReady:!!context,tabCurrent:alive&&pagePresent&&root.isConnected&&!awayReturnRequest&&!error,
      pending:!!(fieldPending||economyPending||busy&&!pollFlight),moving:b.action.kind!=='rest',
      turnKey:String(ladderSerial),tabKey:JSON.stringify([world.worldId,fieldViewRequest,careGeneration]),viewKey:context?.key};
  }
  function bindLadder(sheet){
    for(const button of sheet.querySelectorAll('[data-home-ladder-action]')){
      ladderPresses.set(button,{owner:homeLadder,token:homeLadder?.turn?.token,action:button.dataset.homeLadderAction});
    }
  }
  function activeHomeLadder(b){
    const context=homeLadderContext(b);
    return context&&homeLadder?.key===context.key&&homeLadder.revision===world.revision?context:null;
  }
  function ladderRungTop(step,loaded){
    return (loaded?[139,116,94]:[140,111,82])[step]/180*100;
  }
  function homeLadderControls(b){
    const context=homeLadderContext(b);
    if(!context)return '';
    const active=activeHomeLadder(b),disabled=fieldPending||economyPending?'disabled':'';
    const button=(key,label)=>`<button type="button" data-home-ladder-action="${key}" style="width:100%;min-height:44px;white-space:normal;overflow-wrap:anywhere" ${disabled}>${label}</button>`;
    const turn=active&&homeLadder.turn?currentLadderChoice(world,b,ladderView(b,context),homeLadder.turn):null;
    const frame=turn?.frame||homeLadder?.turn?.frame||homeLadder;
    return `<div data-home-ladder="${escape(context.key)}" data-home-ladder-revision="${world.revision}" style="display:grid;gap:5px;max-width:335px;width:100%;margin:auto">${active?
      `<div data-ladder-play style="display:grid;gap:5px;min-width:0">
        <div style="overflow:hidden;aspect-ratio:1.65;position:relative;border-radius:15px;background:linear-gradient(#d6efeb,#ffefcf)" aria-hidden="true">
          <span data-ladder-scene="${frame.step}" style="display:grid;position:absolute;width:67%;left:16.5%;top:0">
            ${itemArt(context.item)}
            <span data-ladder-bird="${escape(b.id)}" data-room-pose="${frame.pose}" style="display:grid;position:absolute;left:50%;top:${ladderRungTop(frame.step,false)}%;width:${b.stage==='juvenile'?26:30}%;transform:translate(-54%,-97.5%)">${birdSvg(b.color,b.stage,frame.pose)}</span>
          </span>
        </div>
        <span tabindex="-1" role="status" style="overflow-wrap:anywhere;font-size:max(15px,.96rem);line-height:1.5">${escape(b.name)}、${escape(frame.reply)}</span>
        ${turn?turn.options.map(o=>button(o.id,escape(o.label))).join(''):
          (homeLadder.turn?'':button('invite','一段 さそってみる')+button('wait','そっと まつ'))+button('close','おしまい')}
      </div>`:button('open','木の はしごで あそぶ')}</div>`;
  }
  function beginHomeLadder(context){
      homeFurnitureTurn=null;homeSwing=null;homeBoat=null;homeDew=null;homeRain=null;homeBath=null;
      ++ladderSerial;
      const b=chosen(),turn=openLadderChoice(world,b,ladderView(b,context));
      homeLadder={key:context.key,worldId:world.worldId,revision:world.revision,turn};
      // Retain all native actions when additional choices are unavailable.
      if(!turn)Object.assign(homeLadder,{step:0,pose:'right',settled:false,reply:'下の 段に ちょこん。'});
  }
  async function useHomeLadder(button){
    const held=ladderPresses.get(button);
    if(!held)return;
    const {action:key,owner,token}=held;
    const box=button.closest('[data-home-ladder]');
    const valid=()=>alive&&pagePresent&&!document.hidden&&!document.body.dataset.gameViewBlocked&&!homeGoodbyePending&&!careRub&&
      !endingPlayer?.active()&&!fieldPending&&!economyPending&&
      root.contains(button)&&!button.disabled&&button.getClientRects().length&&owner===homeLadder&&
      button.closest('.game-bird-sheet[open] .game-sheet-talk[open]')&&button.dataset.homeLadderAction===key&&
      box&&box.contains(button)&&box.dataset.homeLadder===homeLadderContext(chosen())?.key&&
      Number(box.dataset.homeLadderRevision)===world.revision;
    if(!valid()||busy&&(!await settlePresentationPoll()||!valid()))return;
    if(key!=='close'){
      let saved;
      try{saved=JSON.parse(await store.exportSnapshot());}catch{return;}
      if(!valid()||busy&&(!await settlePresentationPoll()||!valid()))return;
      if(JSON.stringify(saved)!==JSON.stringify(world)){homeLadder=null;render();void poll();return;}
    }
    const b=chosen(),context=homeLadderContext(b);
    if(!context)return;
    if(key==='open'&&!activeHomeLadder(b)){
      beginHomeLadder(context);
    }else if(activeHomeLadder(b)){
      if(key==='close')homeLadder=null;
      else if(owner.turn){
        const turn=advanceLadderChoice(world,b,ladderView(b,context),owner.turn,token,key);
        if(!turn)return;
        homeLadder={...owner,turn};
      }
      else if(key==='wait'){
        homeLadder.settled=true;
        homeLadder.pose=context.shy||homeLadder.step>0?'preen':'tilt';
        homeLadder.reply=homeLadder.pose==='preen'?'ここで のんびり 羽づくろい。':'うえの 段を のぞいてるよ。';
      }else if(key==='invite'){
        if(homeLadder.step===2){
          homeLadder.pose='tilt';homeLadder.reply='この 段から ながめてるよ。';
        }else if(context.shy&&!homeLadder.settled){
          homeLadder.pose='tilt';homeLadder.reply='いまは ここが いいみたい。';
        }else{
          homeLadder.step++;homeLadder.pose='right';homeLadder.reply='ぴょん！ 一段 うえへ。';
        }
        homeLadder.settled=false;
      }else return;
    }else return;
    render();
    const selector=key==='open'?'invite':key==='close'?'open':key;
    const target=root.querySelector('[data-home-ladder-action="'+selector+'"]')||
      root.querySelector('[data-ladder-play] [role=status]');
    target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  // A quiet observation is not an extra care transaction.
  function homeBathContext(b){
    if(!b||!sheetOpen||panel!=='garden'||selected!==b.id||!growthHomeAvailable()||
       world.field.place!=='home'||world.encounters.garden.open||b.home!=='resident'||
       !photoStages.includes(b.stage)||!isAlive(world,b)||lifeStatus(world,b)?.condition||b.action.kind==='nest')return null;
    const item=world.decor.inventory.find(i=>i.id===world.decor.equipped.bath&&i.slot==='bath');
    if(!item)return null;
    const tired=b.needs.energy<40||b.needs.food<60;
    const shy=b.personality.caution>Math.max(b.personality.curiosity,b.personality.sociability);
    const mood=tired?'rest':b.preference==='水浴び'?'water':shy?'shy':'curious';
    const key=JSON.stringify([photoKey(b),b.stage,b.preference,b.personality,mood,fieldViewRequest,careGeneration,item.id,currentSet(world)]);
    return {key,item,mood};
  }
  function activeHomeBath(b){
    const context=homeBathContext(b);
    return context&&homeBath?.key===context.key&&homeBath.revision===world.revision?context:null;
  }
  function bathMoment(mood,choice){
    if(!choice)return {pose:'right',x:24,y:75,line:'水の そばに いるよ。'};
    const near=choice==='near';
    if(mood==='rest')return near?{pose:'preen',x:22,y:74,line:'そばで 羽を ととのえてる。'}:{pose:'rest',x:19,y:77,line:'ゆっくり 目を とじてる。'};
    if(mood==='water')return near?{pose:'preen',x:50,y:57,line:'ぱしゃっ！ はねを ふるったよ。',splash:true}:{pose:'preen',x:76,y:71,line:'水浴びの あとで 羽づくろい。'};
    if(mood==='shy')return near?{pose:'tilt',x:22,y:73,line:'首を かしげて 水を 見てる。'}:{pose:'tilt',x:42,y:62,line:'そっと 鉢の ふちを のぞいた。'};
    return near?{pose:'tilt',x:42,y:63,line:'水に かおを 近づけたよ。'}:{pose:'back',x:76,y:72,line:'鉢の となりで のびのび。'};
  }
  function homeBathControls(b){
    const context=homeBathContext(b);if(!context)return '';
    const active=activeHomeBath(b),disabled=fieldPending||economyPending?'disabled':'';
    const button=(key,label)=>`<button type="button" data-home-bath-action="${key}" style="width:100%;min-height:44px;white-space:normal;overflow-wrap:anywhere" ${disabled}${['near','far'].includes(key)?' aria-pressed="'+(homeBath?.choice===key)+'"':''}>${label}</button>`;
    const moment=bathMoment(context.mood,homeBath?.choice);
    return `<div data-home-bath="${escape(context.key)}" data-home-bath-revision="${world.revision}" style="display:grid;gap:5px;max-width:335px;width:100%;margin:auto">${active?
      `<div data-bath-play style="display:grid;gap:5px;min-width:0">
        <div style="overflow:hidden;aspect-ratio:1.55;position:relative;border-radius:15px;background:linear-gradient(#d6efeb,#ffefcf)" aria-hidden="true">
          <span data-bath-scene="${homeBath.choice||'start'}" style="display:grid;position:absolute;width:76%;left:12%;top:-7%">
            ${itemArt(context.item)}
            <span data-bath-bird="${escape(b.id)}" data-room-pose="${moment.pose}" style="display:grid;position:absolute;left:${moment.x}%;top:${moment.y}%;width:${b.stage==='juvenile'?27:31}%;transform:translate(-50%,-94%)">${birdSvg(b.color,b.stage,moment.pose)}</span>
            ${moment.splash?'<span data-bath-splash style="position:absolute;top:47%;left:61%;color:#327c9d;font-size:19px;line-height:1;letter-spacing:3px">･ ˚</span>':''}
          </span>
        </div>
        <span role="status" style="overflow-wrap:anywhere;font-size:max(15px,.96rem);line-height:1.5">${escape(b.name)}、${moment.line}</span>
        ${button('near','そばで まつ')}${button('far','すこし はなれて みる')}${button('close','おしまい')}
      </div>`:button('open','水浴びの ようすを みる')}</div>`;
  }
  function beginHomeBath(context){
      homeFurnitureTurn=null;homeSwing=null;homeLadder=null;homeBoat=null;homeDew=null;homeRain=null;
      homeBath={key:context.key,worldId:world.worldId,revision:world.revision,choice:null};
  }
  function useHomeBath(button){
    if(!alive||document.hidden||fieldPending||economyPending||!root.contains(button))return;
    const b=chosen(),context=homeBathContext(b),key=button.dataset.homeBathAction,box=button.closest('[data-home-bath]');
    if(!context||box?.dataset.homeBath!==context.key||Number(box.dataset.homeBathRevision)!==world.revision)return;
    if(key==='open'&&!activeHomeBath(b)){
      beginHomeBath(context);
    }else if(activeHomeBath(b)){
      if(key==='close')homeBath=null;
      else if(key==='near'||key==='far')homeBath.choice=key;
      else return;
    }else return;
    render();
    const target=root.querySelector('[data-home-bath-action="'+(key==='open'?'near':key==='close'?'open':key)+'"]');
    target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  // A tiny, read-only choice between two real furnishings in this bird's room.
  function homeFurnitureContext(b){
    if(!alive||!sheetOpen||panel!=='garden'||selected!==b?.id||!growthHomeAvailable()||
      homeGoodbyePending||document.hidden||document.body.dataset.gameViewBlocked||endingPlayer?.active())return null;
    const options=homeFurnitureOptions(world,b);
    if(!options.length)return null;
    return {options,key:JSON.stringify([world.worldId,world.revision,b.id,b.bornTick,fieldViewRequest,careGeneration,currentSet(world)])};
  }
  // Continue only into a real existing activity for the object this bird chose.
  // Unknown toy or perch variants must not borrow another furnishing's game.
  function homeFurnitureContinuation(b,choice,picks){
    if(!choice?.slot||b?.needs.energy<60||b?.needs.food<60)return null;
    if(choice.slot==='bath'){
      const context=homeBathContext(b);
      return context?.item.id===choice.itemId?{kind:'bath',...context}:null;
    }
    if(choice.slot==='toy'){
      const context=homeLadderContext(b);
      if(context?.item.id===choice.itemId)return {kind:'ladder',...context};
      const item=world.decor.inventory.find(i=>i.id===choice.itemId&&i.slot==='toy');
      if(item&&world.decor.equipped.toy===item.id&&Object.hasOwn(tapToys,item.id)&&homeToyInterest(world,b))return {kind:'tap',item};
      const observationContext={source:'furniture',picks,viewKey:homeFurnitureContext(b)?.key};
      const plan=startToyObservation(world,b,observationContext);
      if(item&&plan?.itemId===item.id)return {kind:'observation',item,context:observationContext,plan};
      return null;
    }
    if(choice.slot==='perch'&&!world.guestFriendships?.active){
      const context={source:'furniture',picks,viewKey:homeFurnitureContext(b)?.key};
      const plan=startPerchDiscovery(world,b,context);
      const item=plan&&world.decor.inventory.find(i=>i.id===plan.itemId&&i.id===choice.itemId);
      if(item)return {kind:'perch',item,context,plan};
    }
    if(choice.slot==='perch'&&choice.itemId===roomPicks.get('natural')[0]&&naturalReady(b)){
      const item=world.decor.inventory.find(i=>i.id===choice.itemId&&i.slot==='perch');
      return item&&world.decor.equipped.perch===item.id?{kind:'branch',item}:null;
    }
    return null;
  }
  // Same real furnishings, independent choices. This is an observation, not a
  // world action or a relationship award. Only a ready former resident may
  // join a resident as a visitor; ordinary visitors and busy birds cannot.
  function homeFurniturePairOptions(b,picks){
    if(!homeFurnitureChoice(world,b,picks))return [];
    return homeCompanionCandidates(world,b).filter(peer=>
      !!homeFurnitureChoice(world,peer,picks,b)).sort((a,c)=>
      Number(c.parents.includes(b.id)||b.parents.includes(c.id))-Number(a.parents.includes(b.id)||b.parents.includes(a.id)));
  }
  function homeFurniturePair(b,picks,peer){
    if(!peer)return null;
    const choices=[homeFurnitureChoice(world,b,picks),homeFurnitureChoice(world,peer,picks,b)];
    if(choices.some(choice=>!choice))return null;
    const birds=[b,peer],wary=birds.map((bird,i)=>{
      const relation=bird.relations[birds[1-i].id];
      return bird.personality.caution>62&&(relation?.trust??0)<40&&(relation?.meetings??0)<3;
    });
    const same=choices[0].slot&&choices[0].itemId===choices[1].itemId;
    const mode=choices.some(choice=>!choice.slot)?'rest':same&&wary.some(Boolean)?'space':
      same&&choices[0].slot==='bath'?'water':same?'same':'different';
    const distance=wary.map(value=>mode==='space'&&value);
    const key=JSON.stringify([world.worldId,world.revision,fieldViewRequest,careGeneration,
      ...birds.map(bird=>[bird.id,bird.bornTick,bird.stage,bird.home,bird.arrivedTick]),picks,choices.map(choice=>[choice.itemId,choice.pose]),mode,distance]);
    return {key,birds,choices,mode,distance};
  }
  function homeFurniturePairPeer(b,picks,key){
    for(const peer of homeFurniturePairOptions(b,picks)){
      const pair=homeFurniturePair(b,picks,peer);
      if(pair?.key===key)return pair;
    }
    return null;
  }
  // Only these actual home toys have matching observations in the existing gardens.
  const furnitureToyGarden={
    'toy-sky-cozy':{preference:'探検',label:'実の おもちゃ'},
    'toy-peach-cozy':{preference:'静かな枝',label:'木の は'},
    'toy-rose-cozy':{preference:'水浴び',label:'三つの リング'}
  };
  // A real furniture choice, not the bird's preference alone, leads to a garden.
  function homeFurnitureGardenOffer(w,first,peer,picks,leadId){
    if(!first||!peer||first.home!=='resident'||peer.home!=='resident'||first.id===peer.id||
      !homeCompanionCandidates(w,first).some(bird=>bird.id===peer.id))return null;
    const birds=[first,peer],choices=birds.map(bird=>homeFurnitureChoice(w,bird,picks));
    if(choices.some(choice=>!choice?.slot)||birds.some((bird,i)=>{
      const relation=bird.relations[birds[1-i].id];
      return bird.personality.caution>62&&(relation?.trust??0)<40&&(relation?.meetings??0)<3;
    }))return null;
    const index=birds.findIndex(bird=>bird.id===leadId);
    if(index<0)return null;
    const lead=birds[index],choice=choices[index];
    const plan=choice.slot==='bath'?pairGuideChoices[lead.preference==='水浴び'?'水浴び':'おしゃべり']:
      choice.slot==='perch'&&choice.itemId===roomPicks.get('natural')[0]?
        pairGuideChoices[lead.preference==='探検'?'探検':'静かな枝']:
      choice.slot==='toy'?pairGuideChoices[furnitureToyGarden[choice.itemId]?.preference]:null;
    return pairGuideSafePlan(w,lead,birds[1-index],plan);
  }
  function homeFurnitureGardenRetry(turn,leadId,place,choice){
    return !!turn&&error==='この操作を保存できませんでした。'&&turn.gardenRetry===JSON.stringify([leadId,place,choice]);
  }
  function homeFurnitureGardenButtons(pair,picks,disabled,turn){
    const [first,peer]=pair.birds,seen=new Set();
    const buttons=pair.birds.map((lead,i)=>{
      const plan=homeFurnitureGardenOffer(world,first,peer,picks,lead.id);
      if(!plan||seen.has(plan.place+'/'+plan.choice))return '';
      seen.add(plan.place+'/'+plan.choice);
      const chosen=pair.choices[i];
      const toy=chosen.slot==='toy'?furnitureToyGarden[chosen.itemId]:null;
      const retry=homeFurnitureGardenRetry(turn,lead.id,plan.place,plan.choice)&&!fieldPending&&!economyPending&&(!busy||pollFlight);
      return `<button type="button" data-home-furniture-action="pair-garden" data-home-furniture-peer="${escape(pair.key)}" data-home-furniture-guide="${escape(lead.id)}" data-home-furniture-place="${plan.place}" data-home-furniture-observation="${plan.choice}" style="min-height:44px;min-width:0;white-space:normal;overflow-wrap:anywhere" ${retry?'':disabled}>${diaryDiscoveryBirdLabel(lead,world.birds)}・${colorName[lead.color]}と ${plan.place==='mizukagami'?'水の にわ':'木の にわ'}へ<br>${toy?toy.label+' から ':''}${plan.label}</button>`;
    }).join('');
    return buttons?`<div class="game-talk-choices" role="group" aria-label="えらんだ あそびから にわへ">${buttons}</div>`:'';
  }
  function homeFurniturePairScene(pair,turn,picks,options,disabled){
    const {birds,choices,mode,key,distance}=pair;
    const label=bird=>diaryDiscoveryBirdLabel(bird,world.birds)+'・'+colorName[bird.color];
    const button=(action,caption,watch='')=>`<button type="button" data-home-furniture-action="${action}" data-home-furniture-peer="${escape(key)}"${watch?' data-home-furniture-watch="'+escape(watch)+'" aria-pressed="'+(turn.watch===watch)+'"':''} style="min-height:44px;white-space:normal;overflow-wrap:anywhere" ${disabled}>${caption}</button>`;
    const actor=(bird,pose,role,style='')=>`<span data-home-pair-actor="${escape(bird.id)}" data-home-pair-pose="${pose}" data-home-pair-role="${role}" style="display:block;min-width:0;${style}">${birdSvg(bird.color,bird.stage,pose)}</span>`;
    const mood=bird=>bird.preference==='水浴び'?'water':bird.personality.caution>Math.max(bird.personality.curiosity,bird.personality.sociability)?'shy':'curious';
    const item=id=>options.find(option=>option.id===id);
    let scene,reply,controls;
    if(mode==='water'){
      const active=turn.swap?1:0,waiting=1-active,near=bathMoment(mood(birds[active]),'near'),far=bathMoment(mood(birds[waiting]),'far');
      const water=item(choices[0].itemId);
      scene=`<div data-home-pair-water="${escape(water.id)}" style="position:relative;overflow:hidden;aspect-ratio:1.65;border-radius:14px;background:linear-gradient(#d6efeb,#ffefcf)" aria-hidden="true">
        <span style="position:absolute;width:68%;left:7%;top:-6%">${itemArt(water)}</span>
        ${actor(birds[active],near.pose,'water',`position:absolute;width:28%;left:${near.x*.72+5}%;top:${near.y*.76+5}%;transform:translate(-50%,-72%)`)}
        ${actor(birds[waiting],far.pose,'wait','position:absolute;width:25%;left:84%;top:78%;transform:translate(-50%,-72%)')}
        ${near.splash?'<span data-home-pair-splash style="position:absolute;top:38%;left:46%;color:#327c9d;font-size:20px;line-height:1;letter-spacing:3px">･ ˚</span>':''}
      </div>`;
      reply=`${label(birds[active])}、${near.line}<br>${label(birds[waiting])}、となりで ゆっくり。`;
      controls=button('pair-wait','こうたいを まってみる');
    }else{
      const watched=birds.findIndex(bird=>bird.id===turn.watch);
      const pose=i=>distance[i]?(choices[i].slot==='perch'?'rest':'tilt'):watched===i&&choices[i].slot?(choices[i].slot==='bath'?bathMoment(mood(birds[i]),'far').pose:choices[i].slot==='perch'?'preen':choices[i].pose==='tilt'?'right':'tilt'):choices[i].pose;
      const renderActor=(bird,i)=>actor(bird,pose(i),distance[i]?'space':choices[i].slot||'rest','width:48px;max-width:100%');
      scene=`<div aria-hidden="true" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;align-items:end">
        ${picks.map(id=>`<div data-home-pair-item="${escape(id)}" style="display:grid;justify-items:center;min-width:0;gap:4px">
          <span style="display:flex;width:100%;justify-content:space-evenly;gap:4px;min-width:0">${birds.map((bird,i)=>choices[i].itemId===id&&!distance[i]?renderActor(bird,i):'').join('')}</span>
          <span style="display:block;width:90px;max-width:100%">${itemArt(item(id))}</span>
        </div>`).join('')}
        ${distance.some(Boolean)?`<div data-home-pair-space style="grid-column:1/-1;display:flex;justify-content:space-around;gap:14px;padding-top:8px;border-top:1px solid #dce6e3">${birds.map((bird,i)=>distance[i]?renderActor(bird,i):'').join('')}</div>`:''}
        ${choices.some(choice=>!choice.slot)?`<div data-home-pair-rest style="grid-column:1/-1;display:flex;justify-content:center;gap:14px">${birds.map((bird,i)=>!choices[i].slot?renderActor(bird,i):'').join('')}</div>`:''}
      </div>`;
      reply=birds.map((bird,i)=>`${label(bird)}、${escape(distance[i]?'すこし はなれて みてる。':watched===i&&choices[i].slot?(choices[i].slot==='bath'?bathMoment(mood(bird),'far').line:choices[i].slot==='perch'?'えだで 羽づくろい。':'おもちゃを じっと 見てる。'):choices[i].line)}`).join('<br>');
      controls=birds.map((bird,i)=>choices[i].slot&&!distance[i]?button('pair-watch',label(bird)+'を そっと みる',bird.id):'').join('');
    }
    return `<div data-home-furniture-result="${choices[0].slot||'rest'}" data-home-furniture-pair="${mode}" role="status" tabindex="-1" style="display:grid;gap:6px;min-width:0">
      ${scene}<div style="font-size:max(15px,.96rem);overflow-wrap:anywhere">${reply}</div>
      <div class="game-talk-choices" role="group" aria-label="ふたりを みまもる">${controls}</div>
      ${homeFurnitureGardenButtons(pair,picks,disabled,turn)}
      ${button('pair-back','ひとりの あそびに もどる')}
      <button type="button" data-home-furniture-action="again" style="min-height:44px" ${disabled}>べつの ふたつを みせる</button></div>`;
  }
  // One read-only observation in the existing talk sheet. A freshly rendered
  // button never inherits a prior bird's intent, even after a double tap.
  let toyStudy=null,studySerial=0;
  const studyGates={homeToyInterest,homeFurnitureChoice},studyActions=new WeakMap();
  function studyContext(b,source,serial){
    const view=homeFurnitureContext(b);
    if(!view||homeSwing||homeBath||homeLadder||perchTurn||noticeObservationTurn||homeRain||homeDew||homeBoat)return null;
    const t=homeFurnitureTurn;
    if(source==='furniture'?t?.key!==view.key||t.peerKey||t.observation||t.tap:!!t)return null;
    return {alive,open:sheetOpen,visible:!document.hidden,tabCurrent:true,
      pending:!!(fieldPending||economyPending||awayReturnRequest||error||busy&&!pollFlight),
      moving:b.action.kind!=='rest',selectedId:selected,viewKey:view.key,
      turnKey:String(serial),tabKey:JSON.stringify([world.worldId,world.revision]),source,
      noticed:toyLookStates().get(b.id)==='noticed',askOpen:true,picks:t?.picks};
  }
  // A poll also records elapsed time. Keep a read-only observation across
  // our own poll only, never across someone else's write or a changed bird.
  function studyFingerprint(b){
    return JSON.stringify([world.worldId,world.tick,world.paused,selected,fieldViewRequest,
      careGeneration,b,currentSet(world),world.field,world.guestFriendships?.active]);
  }
  function gazePlan(b,view,t,noticed){
    if(noticed)return noticeObservationContext(b);
    if(!t||t.picks.length!==2||!t.observation||
      Object.keys(t).some(k=>!['key','worldId','revision','picks','observation'].includes(k)))return null;
    const context={source:'furniture',picks:t.picks,viewKey:view.key};
    const plan=startToyObservation(world,b,context);
    return plan?{context,plan}:null;
  }
  function captureStudy(){
    if(!toyStudy&&!homeFurnitureTurn&&!noticeObservationTurn)return null;
    const b=chosen(),view=homeFurnitureContext(b),t=homeFurnitureTurn;
    if(!view)return null;
    const prior=noticeObservationTurn||t?.observation;
    if(prior){
      if(toyStudy||t&&noticeObservationTurn||t&&t.key!==view.key)return null;
      const active=gazePlan(b,view,t,noticeObservationTurn);
      if(!active||prior.key!==active.plan.key||noticeObservationTurn&&active.states!==prior.states)return null;
      return {session:null,notice:noticeObservationTurn,serial:studySerial,selection:t,
        gaze:prior,reply:prior.reply,fingerprint:studyFingerprint(b)};
    }
    if(!TOY_DISCOVERY_IDS.includes(world.decor.equipped.toy))return null;
    if(t&&(t.key!==view.key||Object.keys(t).some(k=>!['key','worldId','revision','picks'].includes(k))||
      t.picks.length===2&&homeFurnitureChoice(world,b,t.picks)?.slot!=='toy'))return null;
    if(toyStudy&&!currentToyDiscovery(world,b,studyContext(b,toyStudy.source,studySerial),studyGates,toyStudy.turn))return null;
    return {session:toyStudy,serial:studySerial,selection:t,fingerprint:studyFingerprint(b)};
  }
  function resumeStudy(previous){
    if(!previous||studySerial!==previous.serial||toyStudy||homeFurnitureTurn||noticeObservationTurn)return;
    const b=chosen(),view=homeFurnitureContext(b);
    if(!view||studyFingerprint(b)!==previous.fingerprint)return;
    const {selection,session,gaze,notice}=previous;
    if(gaze){
      // Rebuild the exact same scene and choice with a fresh view key.
      // No old button, reaction, selected bird or notice can cross a write.
      if((notice||selection?.observation)!==gaze||gaze.reply!==previous.reply)return;
      const active=gazePlan(b,view,selection,notice);
      if(!active||notice&&active.states!==notice.states)return;
      const key=active.plan.key,old=previous.reply;
      const reply=old?answerToyObservation(world,b,active.context,key,old.choiceId):null;
      if(old&&(!reply||JSON.stringify({...old,key})!==JSON.stringify(reply)))return;
      if(notice)noticeObservationTurn={key,states:active.states,reply};
      else homeFurnitureTurn={...selection,key:view.key,revision:world.revision,observation:{key,reply}};
      return;
    }
    if(selection)homeFurnitureTurn={...selection,key:view.key,revision:world.revision};
    if(!session)return;
    const source=session.source,ctx=studyContext(b,source,studySerial);
    let turn=openToyDiscovery(world,b,ctx,studyGates);
    for(const id of session.turn.history)
      turn=turn&&advanceToyDiscovery(world,b,ctx,studyGates,turn,turn.token,id);
    if(turn&&turn.stage===session.turn.stage&&JSON.stringify(turn.reply)===JSON.stringify(session.turn.reply))
      toyStudy={source,turn};
    else homeFurnitureTurn=null;
  }
  function studyActor(b,layout,position){
    const pose=layout.bird.pose,atlas=poseAtlas(b.color,b.stage),frame=atlas?.poses[pose];
    const fit=fitToyDiscoveryFrame(layout,pose,frame);
    if(!fit)return '';
    const [x,y,w,h]=frame.crop;
    const clip=frame.clip?'clip-path:polygon('+frame.clip.map(([x,y])=>x+'% '+y+'%').join(',')+');':'';
    return '<span data-study-actor style="'+position(fit.box)+';overflow:hidden;'+clip+'">'+
      '<img alt="" src="'+escape(GAME_ART+atlas.asset)+'" style="position:absolute;max-width:none;max-height:none;width:'+100*atlas.width/w+'%;height:'+100*atlas.height/h+'%;left:'+-100*x/w+'%;top:'+-100*y/h+'%"></span>';
  }
  function studyControls(b,fromFurniture=false){
    const noticed=toyLookStates().get(b.id)==='noticed';
    const source=fromFurniture?'furniture':toyStudy?.source||(noticed?'noticed':'ask');
    const ctx=studyContext(b,source,studySerial);
    const turn=toyStudy?currentToyDiscovery(world,b,ctx,studyGates,toyStudy.turn):openToyDiscovery(world,b,ctx,studyGates);
    if(!turn)return '';
    const button=(id,label)=>'<button type="button" data-study-action="'+id+'" style="min-height:46px;white-space:normal;overflow-wrap:anywhere">'+escape(label)+'</button>';
    const wrap=html=>'<section data-toy-study="'+source+'" style="display:grid;gap:6px;width:100%;max-width:335px;min-width:0;margin:auto">'+html+'</section>';
    if(!toyStudy)return wrap(button('open',source==='noticed'?'気になる おもちゃを みる':'おもちゃを いっしょに みる'));
    const model=presentToyDiscovery(world,b,ctx,studyGates,turn);
    if(!model)return '';
    const {layout}=model;
    const pos=r=>'position:absolute;left:'+r.x/3.2+'%;top:'+r.y/2+'%;width:'+r.width/3.2+'%;height:'+r.height/2+'%';
    return wrap('<div aria-hidden="true" style="position:relative;aspect-ratio:8/5;background:#faf6e7;border-radius:16px;overflow:hidden">'+
      '<span style="position:absolute;left:2%;right:2%;top:90%;height:5%;border-radius:8px;background:#a57a52"></span>'+
      '<span data-study-label hidden style="position:absolute;left:25%;width:50%;top:35%;text-align:center;color:#654622;font-size:1rem">おもちゃ</span>'+
      '<img data-study-photo alt="" src="'+escape(GAME_ART+'furniture/'+model.asset)+'" style="visibility:hidden;'+pos(layout.photo)+'">'+
      '<span data-study-ring hidden style="position:absolute;border:2px solid #12665c;box-shadow:0 0 0 2px white;border-radius:50%;box-sizing:border-box"></span>'+
      studyActor(b,layout,pos)+'</div>'+
      '<div tabindex="-1" role="status" style="overflow-wrap:anywhere;line-height:1.55;font-size:max(16px,1rem)">'+escape(b.name)+'　<span data-study-line>'+escape(model.line)+'</span> '+escape(model.prompt)+'</div>'+
      model.options.map(o=>button(o.id,o.label)).join(''));
  }
  function bindStudy(panel){
    if(!panel)return;
    const b=chosen(),source=panel.dataset.toyStudy,serial=studySerial,session=toyStudy;
    const ctx=studyContext(b,source,serial);
    if(!ctx)return;
    for(const el of panel.querySelectorAll('[data-study-action]'))
      studyActions.set(el,{source,serial,session,key:ctx.viewKey,action:el.dataset.studyAction});
    if(!session)return;
    const photo=panel.querySelector('[data-study-photo]'),actor=panel.querySelector('[data-study-actor] img');
    if(actor)actor.decode().catch(()=>{
      actor.hidden=true;
      const tag=document.createElement('span');
      tag.textContent=b.name;tag.dataset.studyName='';
      tag.style.cssText='position:absolute;bottom:10%;font-size:15px;overflow-wrap:anywhere;line-height:1.2;max-height:84%;overflow:auto;width:24%;text-align:center;'+
        (parseFloat(actor.parentElement.style.left)<50?'left:0':'right:0');
      actor.parentElement.after(tag);
    });
    if(!photo)return;
    const missing=()=>{panel.dataset.decoded='no';panel.querySelector('[data-study-label]').hidden=false;};
    photo.decode().then(()=>{
      if(!root.contains(panel)||session!==toyStudy||chosen()?.id!==b.id)return;
      const asset=session.turn.plan.asset;
      if(photo.currentSrc!==GAME_ART+'furniture/'+asset)return;
      const model=presentToyDiscovery(world,chosen(),studyContext(chosen(),source,serial),studyGates,session.turn,
        {asset,ready:true,width:photo.naturalWidth,height:photo.naturalHeight});
      if(!model?.photoReady)return missing();
      photo.style.visibility='visible';
      panel.dataset.decoded='yes';
      const m=model.layout.marker,ring=panel.querySelector('[data-study-ring]');
      if(m){
        Object.assign(ring.style,{left:(m.cx-m.rx)/3.2+'%',top:(m.cy-m.ry)/2+'%',width:m.rx/1.6+'%',height:m.ry+'%'});
        ring.hidden=false;
      }
      panel.querySelector('[data-study-line]').textContent=model.line;
      for(const o of model.options)panel.querySelector('[data-study-action="'+o.id+'"]').textContent=o.label;
    }).catch(missing);
  }
  async function studyInput(button){
    const pressed=studyActions.get(button);
    if(!pressed)return;
    const {source,serial,session,key,action}=pressed;
    const valid=()=>root.contains(button)&&!button.disabled&&button.getClientRects().length&&
      button.closest('.game-bird-sheet[open] .game-sheet-talk[open]')&&
      studySerial===serial&&toyStudy===session&&button.dataset.studyAction===action&&
      studyContext(chosen(),source,serial)?.viewKey===key;
    if(!valid()||busy&&(!await settlePresentationPoll()||!valid()))return;
    if(action==='close'){toyStudy=null;}
    else{
      let saved;
      try{saved=JSON.parse(await store.exportSnapshot());}catch{return;}
      if(!valid()||busy&&(!await settlePresentationPoll()||!valid()))return;
      if(JSON.stringify(saved)!==JSON.stringify(world)){toyStudy=null;render();void poll();return;}
      const b=chosen(),ctx=studyContext(b,source,serial);
      const turn=session?advanceToyDiscovery(world,b,ctx,studyGates,session.turn,session.turn.token,action):
        action==='open'?openToyDiscovery(world,b,ctx,studyGates):null;
      if(!turn)return;
      toyStudy={source,turn};
    }
    if(!toyStudy)studySerial++;
    render();
    const focus=root.querySelector('[data-toy-study] [role="status"],[data-study-action="open"]');
    focus?.focus({preventScroll:true});focus?.closest('[data-toy-study]')?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function homeFurnitureControls(b){
    const context=homeFurnitureContext(b);
    if(!context)return '';
    const turn=homeFurnitureTurn?.key===context.key?homeFurnitureTurn:null,picks=turn?.picks||[];
    const choice=picks.length===2?homeFurnitureChoice(world,b,picks):null;
    const continuation=homeFurnitureContinuation(b,choice,picks);
    const disabled=(busy&&!pollFlight)||fieldPending||economyPending||error?'disabled':'';
    const label=slot=>({bath:'水あびばち',toy:'おもちゃ',perch:'止まり木'})[slot];
    const pose=choice?birdSvg(b.color,b.stage,choice.pose):'';
    const candidate=id=>context.options.find(item=>item.id===id);
    const nextLabel={bath:'水あびを いっしょに みる',ladder:'はしごで いっしょに あそぶ',branch:'この えだで あそぶ',tap:'コツンで あそぶ',observation:'おもちゃを よく みる',perch:'止まり木を いっしょに みる'}[continuation?.kind];
    const nextButton=continuation?.kind==='perch'?`<button type="button" data-perch-source="furniture" data-perch-action="open" data-perch-key="${escape(continuation.plan.key)}" data-perch-item="${escape(continuation.plan.itemId)}" style="min-height:46px;white-space:normal" ${disabled}>${nextLabel}</button>`:continuation?`<button type="button" data-home-furniture-action="follow" data-home-furniture-play="${continuation.kind}" data-home-furniture-destination="${escape(continuation.item.id)}" style="min-height:44px;white-space:normal" ${disabled}>${nextLabel}</button>`:'';
    const branch=turn?.spot&&continuation?.kind==='branch'?`<div data-home-furniture-natural="${escape(continuation.item.id)}" data-home-furniture-natural-bird="${escape(b.id)}" style="display:grid;gap:5px;min-width:0">
      ${naturalPerchFrame(b,turn.spot,continuation.item)}
      <div class="game-talk-choices" role="group" aria-label="えだの 場所">
        ${[['tip','ほそい さき'],['root','ふとい ところ']].map(([spot,label])=>`<button type="button" data-home-furniture-action="${spot}" data-home-furniture-destination="${escape(continuation.item.id)}" aria-pressed="${turn.spot===spot}" style="min-height:44px" ${disabled}>${label}</button>`).join('')}
      </div><button type="button" data-home-furniture-action="back" style="min-height:44px" ${disabled}>どっち？に もどる</button></div>`:'';
    const toy=turn?.tap&&continuation?.kind==='tap'?`<div style="display:grid;gap:5px;min-width:0">
      ${tapScene(b,{...tapPersonality(b,continuation.item.id),...turn.tap},false,true,disabled)}
      <button type="button" data-home-furniture-action="tap-back" data-home-furniture-destination="${escape(continuation.item.id)}" style="min-height:44px" ${disabled}>どっち？に もどる</button></div>`:'';
    const observation=turn?.observation&&continuation?.kind==='observation'&&turn.observation.key===continuation.plan.key?toyObservationScene(b,continuation.plan,turn.observation.reply,'furniture',disabled):'';
    const pair=turn?.peerKey?homeFurniturePairPeer(b,picks,turn.peerKey):null;
    if(turn?.peerKey&&!pair){delete turn.peerKey;delete turn.swap;delete turn.watch;}
    const peers=choice&&!pair?homeFurniturePairOptions(b,picks):[];
    const peerButtons=peers.length?`<div class="game-talk-choices" role="group" aria-label="もういちわにも みせる">${peers.map(peer=>{
      const plan=homeFurniturePair(b,picks,peer);
      return `<button type="button" data-home-furniture-action="pair" data-home-furniture-peer="${escape(plan.key)}" style="min-height:44px;white-space:normal;overflow-wrap:anywhere" ${disabled}>${diaryDiscoveryBirdLabel(peer,world.birds)}・${colorName[peer.color]}${peer.home==='visitor'?'（あそびに 来た子）':''}にも みせる</button>`;
    }).join('')}</div>`:'';
    const perch=continuation?.kind==='perch'&&turn.perch?.key===continuation.plan.key&&!pair?perchPanel(b,continuation.plan,turn.perch.reply,!!disabled):'';
    const scene=perch||observation||toy||branch||(pair?homeFurniturePairScene(pair,turn,picks,context.options,disabled):'')|| (choice? `<div data-home-furniture-result="${choice.slot||'rest'}" role="status" tabindex="-1" style="display:grid;gap:5px;min-width:0">
      <div aria-hidden="true" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;align-items:end">
      ${picks.map(id=>{const item=candidate(id),picked=choice.itemId===id;return `<div data-home-furniture-shown="${escape(id)}" style="display:grid;justify-items:center;min-width:0;align-items:end">
      ${picked?`<span data-home-furniture-bird="${escape(b.id)}" data-home-furniture-pose="${choice.pose}" style="display:block;width:56px;max-width:100%">${pose}</span>`:''}
      <span style="display:block;width:90px;max-width:100%">${itemArt(item)}</span><small>${label(item.slot)}</small></div>`;}).join('')}
      ${!choice.slot?`<span data-home-furniture-bird="${escape(b.id)}" data-home-furniture-pose="rest" style="grid-column:1/-1;display:block;width:56px;justify-self:center">${pose}</span>`:''}
      </div><span style="font-size:max(15px,.96rem);overflow-wrap:anywhere">${escape(b.name)}、${choice.line}</span>
      ${nextButton}${choice.slot==='toy'?studyControls(b,true):''}${peerButtons}<button type="button" data-home-furniture-action="again" style="min-height:44px" ${disabled}>べつの ふたつを みせる</button></div>`:'');
    return `<section data-home-furniture-key="${escape(context.key)}" aria-label="どっちで あそぶ？" style="display:grid;gap:5px;max-width:335px;width:100%;margin:auto">
      ${turn? `${choice?'':`<p class="game-small">${picks.length?'もうひとつ えらんでね。':'ふたつ えらんで、どっちを 見るか まってみよう。'}</p>`}
      ${choice?scene:`<div class="game-talk-choices">${context.options.map(item=>`<button type="button" data-home-furniture-action="pick" data-home-furniture-item="${escape(item.id)}" aria-pressed="${picks.includes(item.id)}" style="min-height:44px" ${disabled}>${label(item.slot)}</button>`).join('')}</div>`}
      <button type="button" data-home-furniture-action="close" style="min-height:44px" ${disabled}>おしまい</button>`:
      `<button type="button" data-home-furniture-action="open" style="min-height:44px;width:100%" ${disabled}>どっちで あそぶ？</button>`}
    </section>`;
  }
  async function useHomeFurniture(button){
    const box=button.closest('[data-home-furniture-key]'),expected=box?.dataset.homeFurnitureKey;
    const attributes=['homeFurnitureAction','homeFurnitureItem','homeFurniturePlay','homeFurnitureDestination','homeFurniturePeer','homeFurnitureWatch','homeFurnitureGuide','homeFurniturePlace','homeFurnitureObservation','homeFurnitureTapSpot','observationChoice'];
    const pressed=attributes.map(key=>button.dataset[key]);
    // A read poll may finish after the clicked scene has changed or been restored.
    // Reject a stale scene at press time as well as after the await.
    // The tap scene can be replaced or restored while a read poll settles.
    const tapAction=button.dataset.homeFurnitureAction;
    const tapScene=()=>tapAction==='tap-back'?button.previousElementSibling:button.closest('[data-home-furniture-tap]');
    const tapping=tapAction==='tap'||tapAction==='tap-back';
    const tapped=tapping&&tapScene(),tapTurn=tapping&&homeFurnitureTurn?.tap;
    const validTap=()=>{
      if(!tapping)return true;
      if(!tapTurn||tapTurn!==homeFurnitureTurn?.tap||!tapped||tapped!==tapScene())return false;
      const d=tapped.dataset;
      return !!d.homeFurnitureTap&&d.homeFurnitureTap===button.dataset.homeFurnitureDestination&&
        d.homeFurnitureTapBird===chosen()?.id&&d.tapPhase===(tapTurn.result?'reply':'call')&&
        d.tapSeat===String(tapTurn.result?.seat??tapTurn.first);
    };
    const observation=button.closest('[data-toy-observation]');
    const observationKey=observation?.dataset.observationKey;
    const observationItem=observation?.dataset.toyObservation;
    const validObservation=()=>!['observe','observe-back'].includes(button.dataset.homeFurnitureAction)||
      !!observationKey&&observationKey===homeFurnitureTurn?.observation?.key&&
      observation===button.closest('[data-toy-observation]')&&observation.dataset.observationKey===observationKey&&
      observation.dataset.observationSource==='furniture'&&observation.dataset.toyObservation===observationItem&&
      observationItem===button.dataset.homeFurnitureDestination;
    const retry=()=>button.dataset.homeFurnitureAction==='pair-garden'&&homeFurnitureGardenRetry(homeFurnitureTurn,
      button.dataset.homeFurnitureGuide,button.dataset.homeFurniturePlace,button.dataset.homeFurnitureObservation);
    const current=()=>alive&&!fieldPending&&!economyPending&&!homeGoodbyePending&&(!error||retry())&&!careRub&&!document.hidden&&!button.disabled&&root.contains(button)&&
      button.closest('.game-bird-sheet[open] .game-sheet-talk[open]')&&button.getClientRects().length&&
      validTap()&&validObservation()&&attributes.every((key,index)=>button.dataset[key]===pressed[index])&&
      expected&&box.dataset.homeFurnitureKey===expected&&homeFurnitureContext(chosen())?.key===expected;
    // An ordinary read poll must not leave the displayed control disabled or
    // silently lose a tap. A changed save/view still invalidates the old key.
    if(!current()||busy&&(!await settlePresentationPoll()||!current()))return;
    if(tapAction==='follow'&&button.dataset.homeFurniturePlay==='ladder'){
      const owner=homeFurnitureTurn;
      let saved;
      try{saved=JSON.parse(await store.exportSnapshot());}catch{return;}
      if(!current()||busy&&(!await settlePresentationPoll()||!current())||owner!==homeFurnitureTurn||!pagePresent)return;
      if(JSON.stringify(saved)!==JSON.stringify(world)){homeFurnitureTurn=null;render();void poll();return;}
    }
    const b=chosen(),context=homeFurnitureContext(b);
    const action=button.dataset.homeFurnitureAction,turn=homeFurnitureTurn?.key===context.key?homeFurnitureTurn:null;
    if(action==='open'&&!turn||action==='again'&&turn?.picks.length===2&&!turn.tap&&!turn.observation){
      homeSwing=null;homeLadder=null;homeBath=null;homeBoat=null;homeDew=null;homeRain=null;noticeObservationTurn=null;
      homeFurnitureTurn={key:context.key,worldId:world.worldId,revision:world.revision,picks:[]};
    }else if(action==='close'&&turn)homeFurnitureTurn=null;
    else if(action==='pair'&&turn?.picks.length===2&&!turn.spot&&!turn.tap&&!turn.observation&&!turn.perch&&!turn.peerKey){
      const pair=homeFurniturePairPeer(b,turn.picks,button.dataset.homeFurniturePeer);
      if(!pair)return;
      turn.peerKey=pair.key;turn.swap=false;turn.watch=null;
    }else if(['pair-wait','pair-watch','pair-back','pair-garden'].includes(action)&&turn?.peerKey&&turn.picks.length===2&&!turn.spot&&!turn.tap&&!turn.observation){
      const pair=homeFurniturePairPeer(b,turn.picks,turn.peerKey);
      if(!pair||button.dataset.homeFurniturePeer!==pair.key||!button.closest('[data-home-furniture-pair]'))return;
      if(action==='pair-garden'){await followFurnitureGarden(button,pair,[...turn.picks]);return;}
      if(action==='pair-back'){delete turn.peerKey;delete turn.swap;delete turn.watch;}
      else if(action==='pair-wait'&&pair.mode==='water')turn.swap=!turn.swap;
      else if(action==='pair-watch'&&pair.mode!=='water'&&pair.birds.some((bird,i)=>bird.id===button.dataset.homeFurnitureWatch&&pair.choices[i].slot&&!pair.distance[i]))turn.watch=button.dataset.homeFurnitureWatch;
      else return;
    }else if(action==='follow'&&turn?.picks.length===2&&!turn.spot&&!turn.tap&&!turn.observation&&!turn.perch&&!turn.peerKey){
      const choice=homeFurnitureChoice(world,b,turn.picks),next=homeFurnitureContinuation(b,choice,turn.picks);
      if(!next||next.kind==='perch'||button.dataset.homeFurniturePlay!==next.kind||button.dataset.homeFurnitureDestination!==next.item.id)return;
      if(next.kind==='bath')beginHomeBath(next);
      else if(next.kind==='ladder')beginHomeLadder(next);
      else if(next.kind==='tap')turn.tap={first:tapPersonality(b,next.item.id).first};
      else if(next.kind==='observation')turn.observation={key:next.plan.key,reply:null};
      else turn.spot='root';
      render();
      const target=root.querySelector(next.kind==='bath'?'[data-home-bath-action=near]':
        next.kind==='ladder'?'[data-home-ladder-action=invite]':next.kind==='tap'?
          '[data-home-furniture-tap] [data-home-furniture-tap-spot="'+turn.tap.first+'"]':next.kind==='observation'?'[data-toy-observation][data-observation-source=furniture] [role=status]':'[data-home-furniture-natural] [data-home-furniture-action=tip]');
      target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest',behavior:'instant'});return;
    }else if(['observe','observe-back'].includes(action)&&turn?.observation&&!turn.spot&&!turn.tap&&!turn.peerKey&&turn.picks.length===2){
      const choice=homeFurnitureChoice(world,b,turn.picks),next=homeFurnitureContinuation(b,choice,turn.picks);
      const scene=button.closest('[data-toy-observation]');
      if(next?.kind!=='observation'||scene?.dataset.observationKey!==next.plan.key||
        scene.dataset.observationSource!=='furniture'||turn.observation.key!==next.plan.key||button.dataset.homeFurnitureDestination!==next.item.id)return;
      if(action==='observe-back')delete turn.observation;
      else{
        const reply=answerToyObservation(world,b,next.context,next.plan.key,button.dataset.observationChoice);
        if(!reply)return;
        turn.observation={key:next.plan.key,reply};
      }
      render();
      const target=root.querySelector(action==='observe-back'?'[data-home-furniture-result]':'[data-toy-observation][data-observation-source=furniture] [role=status]');
      target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest',behavior:'instant'});return;
    }else if(['tap','tap-back'].includes(action)&&turn?.tap&&!turn.spot&&!turn.peerKey&&turn.picks.length===2){
      const choice=homeFurnitureChoice(world,b,turn.picks),next=homeFurnitureContinuation(b,choice,turn.picks);
      if(next?.kind!=='tap'||button.dataset.homeFurnitureDestination!==next.item.id)return;
      const plan={...tapPersonality(b,next.item.id),...turn.tap};
      if(action==='tap-back'){
        if(!button.previousElementSibling?.matches('[data-home-furniture-tap]'))return;
        delete turn.tap;
      }else{
        const scene=button.closest('[data-home-furniture-tap]'),spot=button.dataset.homeFurnitureTapSpot;
        if(scene?.dataset.homeFurnitureTap!==plan.id||scene.dataset.homeFurnitureTapBird!==b.id||
          scene.dataset.tapPhase!==(plan.result?'reply':'call')||scene.dataset.tapSeat!==String(plan.result?.seat??plan.first))return;
        if(spot==='again'&&plan.result)turn.tap={first:plan.result.seat};
        else{
          const target=plan.labels.findIndex((_,i)=>String(i)===spot);
          if(plan.result||target<0)return;
          turn.tap={first:plan.first,result:tapOutcome(b,plan,target)};
        }
      }
      render();
      const target=root.querySelector(action==='tap-back'?'[data-home-furniture-result]':plan.result?
        '[data-home-furniture-tap] [data-home-furniture-tap-spot="'+turn.tap.first+'"]':'[data-home-furniture-tap] [role=status]');
      target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest',behavior:'instant'});return;
    }else if(['tip','root','back'].includes(action)&&turn?.spot){
      const choice=homeFurnitureChoice(world,b,turn.picks),next=homeFurnitureContinuation(b,choice,turn.picks);
      if(next?.kind!=='branch'||!button.closest('[data-home-furniture-natural]')||
        action!=='back'&&button.dataset.homeFurnitureDestination!==next.item.id)return;
      turn.spot=action==='back'?null:action;
      render();
      const target=root.querySelector(action==='back'?'[data-home-furniture-result]':'[data-home-furniture-natural] [data-home-furniture-action="'+action+'"]');
      target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest',behavior:'instant'});return;
    }
    else if(action==='pick'&&turn&&turn.picks.length<2){
      const id=button.dataset.homeFurnitureItem;
      if(!context.options.some(item=>item.id===id))return;
      turn.picks=turn.picks.includes(id)?turn.picks.filter(value=>value!==id):[...turn.picks,id];
    }else return;
    render();
    const section=root.querySelector('[data-home-furniture-key]'),result=section?.querySelector('[data-home-furniture-result]');
    const target=result||section?.querySelector(action==='close'?'[data-home-furniture-action=open]':
      action==='pick'?'[data-home-furniture-item]:not([aria-pressed=true])':'[data-home-furniture-item]');
    target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  // Motion never advances a turn; home and shop have separate state.
  function swingCast(b,trial){
    if(world.guestFriendships?.active)return null;
    const ready=x=>x.home==='resident'&&x.action.kind!=='nest'&&photoStages.includes(x.stage)&&
      isAlive(world,x)&&!lifeStatus(world,x)?.condition&&x.needs.energy>=60&&x.needs.food>=60;
    if(world.field.place!=='home'||world.encounters.garden.open||world.encounters.raptor?.active||
      !ready(b)||trial.equipped.swing!==world.decor.equipped.swing)return null;
    const peers=homeCompanionCandidates(world,b).filter(ready);
    const other=peers.find(x=>x.parents.includes(b.id)||b.parents.includes(x.id))||peers[0];
    const id=JSON.stringify([photoKey(b),b.stage,other&&photoKey(other),other?.stage,trial.swing,trial.equipped.swing]);
    const state=trial.turns?.id===id?trial.turns:{id};
    return {state,rider:state.swap?other:b,watcher:state.swap?b:other};
  }
  function swingScene(slot,rider,watcher,angle,riderPose,watchPose){
    const actor=(bird,pose,width)=>`<span data-swing-bird="${escape(bird.id)}" data-room-pose="${pose}" style="position:absolute;display:grid;width:${width}%;left:50%;transform:translate(-50%,-96%)${bird===rider&&bird.stage==='juvenile'&&/^(?:swing-cream-cozy|swing-aqua-cozy)$/.test(slot('swing')?.id)?' translateY(3.5%)':''}">${birdSvg(bird.color,bird.stage,pose)}<span hidden data-swing-label style="position:absolute;bottom:0;left:50%;transform:translateX(-50%);background:#fff9dc;color:#493420;border-radius:10px;padding:3px;font-size:13px;line-height:1.2;max-width:140%;width:max-content;overflow-wrap:anywhere">${escape(bird.name)}</span></span>`;
    return `<span data-room-scene="swing" aria-hidden="true" style="display:block;position:relative;overflow:hidden;aspect-ratio:1.95;background:linear-gradient(#d6efeb,#ffefcf)">
          <span data-swing-pivot="${angle}" style="display:grid;position:absolute;width:56%;left:${watcher?7:22}%;top:-4%;transform-origin:50% 7%;transform:rotate(${angle}deg)">
            ${itemArt(slot('swing'))}
            <span style="position:absolute;top:73%;width:100%">${rider?actor(rider,riderPose,rider.stage==='juvenile'?40:47):''}</span>
          </span>
          ${watcher?`<span data-swing-wait style="display:grid;position:absolute;width:39%;left:61%;top:45%;transform-origin:right center;transform:rotate(${angle?-6:0}deg)">
            ${itemArt(slot('perch'))}
            <span style="position:absolute;top:48%;width:100%">${actor(watcher,watchPose,watcher.stage==='juvenile'?53:62)}</span>
          </span>`:''}
          <span style="display:grid;position:absolute;width:78%;left:11%;bottom:-61%;transform:scaleY(.15)">${itemArt(slot('paper'))}</span>
        </span>`;
  }
  function swingView(b,trial,slot,home=false){
    const cast=swingCast(b,trial);
    if(!cast)return '';
    const {state,rider,watcher}=cast,rock=!!state.rock;
    const {caution,curiosity,sociability}=rider.personality;
    const shy=caution>Math.max(curiosity,sociability)||rider.preference==='静かな枝';
    const angle=rock?(shy?7:16):0;
    const riderPose=rock?(shy?'tilt':'right'):state.stopped?'preen':'right';
    const watchPose=rock?'tilt':state.stopped?'preen':'left';
    const word=rock?'とめる':state.stopped?'もういちど':'ゆらす';
    const turn=rock?(shy?'そよ、そよ。':'びゅーん！'):state.stopped?'ふわっ。羽づくろい。':'ちょこん。';
    return `<div data-swing-play style="width:100%;min-width:0;display:grid;gap:4px">
      <button type="button" data-swing-act="${rock?'stop':'start'}" aria-label="${escape(rider.name)}の ブランコ、${word}" style="display:block;width:100%;max-width:335px;height:auto;margin:auto;padding:0;white-space:normal;overflow:hidden;background:#fffcf1;color:#304e40;border-radius:15px">
        ${swingScene(slot,rider,watcher,angle,riderPose,watchPose)}
        <span style="display:grid;place-items:center;min-height:44px;font-size:max(15px,.96rem)">${word}</span>
      </button>
      <span role="status" style="overflow-wrap:anywhere;line-height:1.5;font-size:max(15px,.96rem)">${escape(rider.name)}、${turn}${rock&&watcher?(home?escape(watcher.name)+'も えだで こてん。':'えだの 子も こてん。'):''}</span>
      ${!rock&&watcher&&(!home||!homeSwing?.ask||startSwingInvitation(world,watcher,{phase:'swap',viewKey:homeSwing.key}))?`<button type="button" data-swing-act="swap" style="min-height:44px;min-width:0;white-space:normal;overflow-wrap:anywhere">えだの ${escape(watcher.name)}に こうたい</button>`:''}
    </div>`;
  }
  function useSwing(button){
    if(!alive||!root.contains(button)||fieldPending||economyPending||document.hidden)return;
    const home=!!button.closest('[data-home-swing]'),b=home?chosen():roomModel(world),trial=home?homeSwing?.trial:roomTrial;
    if(home?!currentHomeSwingButton(button,activeHomeSwing(b)):panel!=='decorate')return;
    if(!b||trial?.kind!=='swing'||trial.worldId!==world.worldId||trial.bird!==b.id)return;
    const cast=swingCast(b,trial);
    if(!cast)return;
    const {state,watcher}=cast,key=button.dataset.swingAct;
    if(key==='swap'&&watcher&&!state.rock)trial.turns={id:state.id,swap:!state.swap};
    else if(key==='start'&&!state.rock||key==='stop'&&state.rock)trial.turns={...state,rock:key==='start',stopped:key==='stop'};
    else return;
    finishSwingAction(key);
  }
  function startSwingMotion(trial,state){
    trial.turns={...state,rock:true,stopped:false};
    finishSwingAction('start');
  }
  function finishSwingAction(key){
    render();
    const view=root.querySelector('[data-swing-play]');
    view?.querySelector('button')?.focus({preventScroll:true});
    view?.scrollIntoView({block:'nearest',behavior:'instant'});
    const pivot=view?.querySelector('[data-swing-pivot]');
    if(key==='start'&&pivot?.animate&&root.querySelector('.game-app').dataset.careMotion==='on'){
      const angle=Number(pivot.dataset.swingPivot);
      pivot.animate([0,-1,1,-1,1].map((k,i)=>({transform:`rotate(${k*angle}deg)`,offset:[0,1/7,3/7,5/7,1][i],
        easing:i?'ease-in-out':'ease-out'})),{duration:1750});
    }
  }
  function roomChoice(b){
    const trial=roomTrial?.worldId===world.worldId&&roomTrial.bird===b.id?roomTrial:null;
    const pick=(key,label=roomPicks.get(key)?.[1])=>{
      const active=trial?.kind===key||trial?.paper===key||trial?.swing===key;
      const art=key==='both'?'':`<span style="width:39px;display:grid;flex-shrink:0">${itemArt(roomPiece(key))}</span>`;
      return `<button data-room-try="${key}" aria-pressed="${active}" style="display:flex;align-items:center;justify-content:center;min-width:0;gap:3px;padding:3px;line-height:1.3;flex-wrap:wrap" ${fieldPending?'disabled':''}>${art}${label}</button>`;
    };
    const row='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px';
    const heading=`<div style="font-weight:700;font-size:max(15px,.95rem);line-height:1.5;overflow-wrap:anywhere">${escape(b.name)}と おためし <span style="font-size:.86em;color:#496742">・むりょう</span></div>`;
    const swings=`<div role="group" aria-label="ぶらんこ" style="${row}">${pick('berry')}${pick('lamp')}${pick('weave')}${pick('cloth')}</div>`;
    const toys=`<div style="${row}">${pick('twig')}${pick('rings')}</div>`;
    const papers=`<div style="${row}">${pick('ripple')}${pick('mirror')}</div><div style="${row}">${pick('boat')}${pick('dew')}</div>`;
    const rain=trial?.pieces?'':rainPicks(null);
    const naturalPick=world.decor.inventory.some(i=>i.id==='perch-mint-cozy')?pick('natural','自然の枝の さきと ねもと'):'';
    const firstSwing=swingCast(b,{equipped:world.decor.equipped})?'<button type="button" data-room-try="currentSwing" style="min-height:44px;white-space:normal">いまの ブランコで あそぶ</button>':'';
    let scene=firstSwing+rain+toys+swings+papers;
    if(trial){
      const items=trialItems(trial);
      const slot=s=>items.find(i=>i.slot===s)||world.decor.inventory.find(i=>i.id===world.decor.equipped[s]);
      const gap=hasLeaf(trial)?trial.gap:null;
      const [pose,x,line]=trialResponse(world,b,trial.kind,gap);
      const distance=(value,label)=>`<button data-leaf-gap="${value}" aria-pressed="${gap===value}" style="min-height:44px;padding:2px;font-size:max(14px,.9rem);${gap===value?'background:#dcebc8;border-color:#628759':''}" ${fieldPending?'disabled':''}>${label}</button>`;
      const art=(s,style)=>`<span style="position:absolute;display:grid;${style}">${itemArt(slot(s))}</span>`;
      const changed=(gap&&gap!==trial.initialGap)||items.some(i=>world.decor.equipped[i.slot]!==i.id);
      const pond=trial.kind==='floor'&&['mirror','ripple'].includes(trial.paper)&&!lifeStatus(world,b)?.condition&&b.needs.energy>=60&&b.needs.food>=60;
      const changes=trial.pieces?items.filter(i=>world.decor.equipped[i.slot]!==i.id).length:0;
      const play=trial.kind==='natural'?naturalPerchView(b,trial):trial.kind==='swing'&&swingView(b,trial,slot);
      const view=play||(trial.pieces?rainPlay(b,trial,false):trial.kind==='dew'?dewPlay(b,trial,false):trial.kind==='boat'?boatPlay(b,trial.turn||'start',false):pond?pondPlay(b,trial):`<div data-room-scene="${trial.kind}" style="margin:0 auto;max-width:335px;width:100%;aspect-ratio:2;position:relative;overflow:hidden;border-radius:14px;background:#fff6dc url('${GAME_ART}field-home-tall.webp') 50% 20%/100% auto">
        ${trial.kind==='swing'?art('swing','width:53%;left:23.5%;top:-8%'):art('perch','width:84%;left:8%;top:-5%')}
        ${trial.swing&&trial.kind!=='swing'?art('swing','width:27%;left:3%;top:-4%'):''}
        ${art('toy',gap?'width:23%;left:'+(gap==='near'?29:64)+'%;top:-5%':'width:27%;left:62%;top:-7%')}
        <span data-room-pose="${pose}" data-room-seat="${x}" style="position:absolute;bottom:30%;width:29%;left:${(x-.155)*100}%">${birdSvg(b.color,b.stage,pose)}</span>
        ${art('paper','width:80%;left:10%;bottom:-56%;transform:scaleY(.20)')}
      </div>
      <div role="status" style="font-size:max(15px,.95rem);line-height:1.5;text-align:center;font-weight:bold">${line}</div>`);
      const ringPlan=ringPracticePlan(b,trial);
      scene=`${view}
      ${ringPlan?tapScene(b,ringPlan,true):''}
      ${trial.pieces?.includes('lily')&&trial.equipped.bath===boatId?'<span>こぶねは 手もちに もどるよ。</span>':''}
      ${hasLeaf(trial)?`<div role="group" aria-label="木のはの 場所" style="${row}">${distance('near','すぐ そば')}${distance('far','１わぶん あける')}</div>`:''}
      <div style="${row}"><button data-room-place style="background:#315e4d;color:white" ${!changed||fieldPending?'disabled':''}>${changes?changes+'つ かざる':changed?'これにする':'かざってるよ'}</button><button data-room-undo>もどす</button></div>
      <div style="${row}">${pick('shelf')}${pick('bell')}</div>
      ${pick('both','棚と 木のは、どっちが すき？')}
      <div style="${row}">${pick('sun')}${pick('dusk')}</div>
      ${rain}${toys}${swings}${papers}`;
    }
    return `<div data-room-play style="display:grid;gap:6px;flex:1 0 100%;min-width:0;background:#f5f3e6;border-radius:15px;padding:8px;color:#354839">${heading}${!trial?'<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px"><button type="button" data-book="open" style="min-height:44px;white-space:normal;background:#e4f1e6;color:#305548">お気に入りの おうち</button><button type="button" data-wish="open" style="min-height:44px;white-space:normal">ほしいもの</button></div>'+branchAlbum(b):''}<div style="${row}">${pick('branch')}${pick('leaf')}</div>${!trial?naturalPick:''}${scene}${trial?naturalPick:''}</div>`;
  }
  function tryRoom(key){
    const b=roomModel(world);
    if(!b||panel!=='decorate'||fieldPending||economyPending||(!roomPicks.has(key)&&key!=='both'&&key!=='currentSwing'))return;
    if(key==='natural'&&!world.decor.inventory.some(i=>i.id==='perch-mint-cozy'))return;
    const entering=!roomTrial||roomTrial.worldId!==world.worldId||roomTrial.bird!==b.id;
    const pond=key==='ripple'||key==='mirror';
    const prior=key!=='currentSwing'&&!separateTrial(key)&&!separateTrial(roomTrial?.kind)&&!pond&&roomTrial?.worldId===world.worldId&&roomTrial.bird===b.id?roomTrial:null;
    const paper=pond||key==='sun'||key==='dusk',swing=key!=='dew'&&roomPicks.get(key)?.[0].startsWith('swing-');
    const kind=key==='currentSwing'?'swing':paper?(prior?.kind||'floor'):swing?(prior&&prior.kind!=='floor'?prior.kind:'swing'):key;
    const previous=roomTrial?.pieces&&roomTrial.worldId===world.worldId&&roomTrial.bird===b.id&&rainKeys.includes(key)?roomTrial:null;
    const fromShop=decorFilter==='all';
    const initialGap=prior?prior.initialGap:readLeafGap(world);
    roomTrial={worldId:world.worldId,bird:b.id,initialGap,gap:prior?prior.gap:initialGap,kind,
      swing:swing?(prior?.swing===key&&prior.kind!=='swing'?null:key):prior?.swing,
      paper:paper?(prior?.paper===key&&prior.kind!=='floor'?null:key):prior?.paper,equipped:prior?.equipped||{...world.decor.equipped}};
    if(rainKeys.includes(key)){
      const set=previous?.pieces||rainSet(roomTrial.equipped);
      if(previous&&set.includes(key)&&(set.length===1||rainSet(previous.equipped).includes(key))){roomTrial=previous;return;}
      if(previous)roomTrial={...previous};
      const remove=previous&&set.includes(key);
      roomTrial.pieces=rainKeys.filter(k=>k===key?!remove:set.includes(k));
      roomTrial.kind=roomTrial.pieces[0];
      if(remove){
        roomTrial.result=null;
        if(key==='pitcher')roomTrial.big=false;
        if(key==='shell')roomTrial.up=false;
      }
    }
    fieldViewRequest++;previewItem=null;decorFilter='owned';showRoomPicks=true;keepOwnedDecorSelection();setMessage('');render();
    const scroll=root.querySelector('.game-panel-overlay > .game-panel');
    if(scroll&&(entering||fromShop||swing||paper||key==='both'||key==='twig'||key==='rings'))scroll.scrollTop=0;
    if(separateTrial(key)){
      const play=root.querySelector('[data-'+(roomTrial.pieces?'rain':key)+'-play="trial"]');
      play?.querySelector('button')?.focus({preventScroll:true});
      play?.scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    const ringBox=root.querySelector('[data-ring-practice]');
    if(ringBox){
      ringBox.querySelector('button')?.focus({preventScroll:true});
      ringBox.scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    const swingViewBox=root.querySelector('[data-swing-play]');
    if(swingViewBox){
      swingViewBox.querySelector('button').focus({preventScroll:true});
      swingViewBox.scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    const water=root.querySelector('[data-pond]');
    if(water){
      water.querySelector('[data-pond-spot="1"]').focus({preventScroll:true});
      water.scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    root.querySelector(`[data-room-try="${key}"]`)?.focus({preventScroll:true});
  }
  async function placeRoom(){
    const trial=roomTrial;
    if(!trial||fieldPending||economyPending||panel!=='decorate')return;
    const current=()=>alive&&panel==='decorate'&&roomTrial===trial&&world.worldId===trial.worldId;
    fieldPending=true;
    const moving=hasLeaf(trial)&&trial.gap!==trial.initialGap;
    let placed=false;
    try{
      const committed=await mutate(w=>{
        const items=trialItems(trial);
        if(trial.pieces&&['water','bath','greens'].some(slot=>w.decor.equipped[slot]!==trial.equipped[slot]))return;
        if(hasLeaf(trial)&&readLeafGap(w)!==trial.initialGap)return;
        if(roomModel(w)?.id!==trial.bird||items.some(i=>w.decor.equipped[i.slot]!==trial.equipped[i.slot]))return;
        let changed=false;
        for(const item of items){
          if(w.decor.equipped[item.slot]===item.id)continue;
          if(!w.decor.inventory.some(i=>i.id===item.id))w.decor.inventory.push(item);
          w.decor.equipped[item.slot]=item.id;
          changed=true;
        }
        if(changed)bumpRevision(w);
        placed=true;
      },'',current,{bump:false,advanceCurrent:false,recognizeEndings:false,renderAfter:false});
      if(committed&&current()){
        roomTrial=null;
        if(placed){decorSlot=trialItems(trial)[0].slot;decorTier='cozy';previewItem=null;}
        if(placed&&moving){
          if(readLeafGap(world)===trial.initialGap){
            try{guideStorage?.setItem(leafGapKey(world),trial.gap);}catch{}
          }
          if(readLeafGap(world)!==trial.gap){
            setMessage('木のはの 場所を 保存できなかったよ。');return;
          }
        }
        setMessage(placed&&trial.pieces?'かざったよ。「あそぶ・もっと話す」で しずくあそび！':placed&&trial.kind==='dew'?'かざったよ。「あそぶ・もっと話す」で まるまどを のぞこう！':placed&&trial.kind==='boat'?'かざったよ。「あそぶ・もっと話す」で こぶねあそび！':placed?'おうちに 飾ったよ。':'おうちが 変わったよ。もう一度 えらんでね。');
      }
    }finally{fieldPending=false;if(alive)render();}
  }
  // Each pocket holds an arrangement, never a copy of the family or its inventory.
  let roomBook=null;
  const roomPocket=(w,n)=>'buncho.room-set.v1.'+w.worldId+'.'+n;
  const bookSlots=DECOR_SLOTS.map(s=>s.id);
  function pocketValue(w,n){
    try{return guideStorage?.getItem(roomPocket(w,n));}catch{return undefined;}
  }
  function currentSet(w){
    const items=bookSlots.map(slot=>w.decor.equipped[slot]);
    return JSON.stringify({items,gap:w.decor.equipped.toy==='toy-peach-cozy'?readLeafGap(w):null});
  }
  function ownedSet(w,raw){
    if(!raw||raw.length>1024)return null;
    try{
      const {items,gap}=JSON.parse(raw);
      if(!Array.isArray(items)||items.length!==bookSlots.length||
        !bookSlots.every((slot,i)=>w.decor.inventory.some(item=>item.slot===slot&&item.id===items[i])))return null;
      const equipment=Object.fromEntries(bookSlots.map((slot,i)=>[slot,items[i]]));
      if(gap!==null&&(equipment.toy!=='toy-peach-cozy'||!['near','far'].includes(gap)))return null;
      return {equipment,gap};
    }catch{return null;}
  }
  function openBook(b,n=0){
    roomBook={worldId:world.worldId,bird:b.id,slot:n,initialGap:readLeafGap(world),
      pages:[currentSet(world),pocketValue(world,1),pocketValue(world,2)]};
  }
  function bookView(b){
    const {pages,slot,play,replace}=roomBook,raw=pages[slot],set=ownedSet(world,raw);
    const names=['いま','おひさま','おつきさま'];
    const btn=(id,label,active=false)=>`<button type="button" data-book="${id}" ${fieldPending?'disabled':''} ${['0','1','2'].includes(id)?'aria-pressed="'+active+'"':''} style="min-height:46px;min-width:0;line-height:1.4;white-space:normal;padding:4px 2px;font-size:max(15px,.95rem);border-radius:13px;border:1px solid #b6ad90;background:${active?'#325e51':'#fffef9'};color:${active?'white':'#354839'}">${label}</button>`;
    const tab=names.map((name,i)=>btn(String(i),name+(pages[i]===null?'<br><small>あき</small>':''),i===slot)).join('');
    const eq=set?.equipment;
    function preview(page){
      const layout=ownedSet(world,pages[page]);
      if(!layout)return '';
      const pictures=renderHomeScene({base:GAME_ART,furniture:sceneFurniture(null,true,null,layout)});
      return `<div class="game-home-preview-viewport" role="img" aria-label="${names[page]}の おうち" style="--home-preview-ratio:${roomGeometry('tall').width/roomGeometry('tall').height};width:min(100%,calc(40dvh * var(--home-preview-ratio)))"><div class="game-preview-room" data-field="home">${pictures}</div></div>`;
    }
    const row='display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:5px';
    let view='';
    if(replace){
      view=`<strong>${names[slot]}を 今の おうちに 書きかえる？</strong>${preview(0)}${btn('save','書きかえる',true)}${btn('cancel','やめる')}`;
    }else if(play){
      view=(play.kind==='boat'?boatPlay(b,play.turn,false,eq.paper):rainPlay(b,play,false))+btn('stop','おへやを 見る');
    }else if(set){
      const games=(eq.bath===boatId?btn('boat','こぶねで あそぶ'):'')+(rainSet(eq).length?btn('rain','しずくで あそぶ'):'');
      const different=pages[0]!==raw;
      view=preview(slot)+(games?`<div style="${row}">${games}</div>`:'');
      if(!slot)view+='<span>のこす 場所を 上から えらんでね。</span>';
      else if(!different)view+='<span>今の おうちと いっしょだよ。</span>';
      else view+=btn('apply','この おうちにする',true)+btn('replace','今の おうちで 書きかえる');
    }else if(raw===null){
      view=preview(0)+btn('save',names[slot]+'に 今の おうちを のこす',true);
    }else{
      view=raw===undefined?'ここには のこせないよ。':'この おうちは 読みこめないよ。'+btn('replace','今の おうちで 書きかえる');
    }
    return `<section data-room-book="${slot}" style="display:grid;gap:7px;min-width:0;width:min(100%,360px);margin:auto;text-align:center;background:#f7f4e6;padding:8px;border-radius:16px;color:#354839;font-size:max(15px,.95rem)">
      <strong>${escape(b.name)}と おへやくらべ</strong>
      <div style="${row}">${tab}</div>${view}
      ${btn('exit','かざる画面へ')}<small>お気に入りは このブラウザに のこるよ。</small>
    </section>`;
  }
  function bookStillCurrent(w,book){
    return book.worldId===w.worldId&&roomModel(w)?.id===book.bird&&book.pages[0]===currentSet(w)&&
      book.initialGap===readLeafGap(w)&&(!book.slot||pocketValue(w,book.slot)===book.pages[book.slot]);
  }
  async function applyBook(book){
    const active=()=>alive&&roomBook===book&&panel==='decorate';
    let result=null;
    fieldPending=true;
    try{
      const committed=await mutate(w=>{
        if(!bookStillCurrent(w,book))return;
        const set=ownedSet(w,book.pages[book.slot]);
        if(!set)return;
        if(bookSlots.some(slot=>w.decor.equipped[slot]!==set.equipment[slot])){
          Object.assign(w.decor.equipped,set.equipment);
          bumpRevision(w);
        }
        result=set;
      },'',active,{bump:false,advanceCurrent:false,recognizeEndings:false,renderAfter:false});
      if(!committed)return;
      let message='おうちが 変わったよ。もう一度 えらんでね。';
      if(result){
        message='おうちを かえたよ！';
        if(result.equipment.toy==='toy-peach-cozy'&&world.worldId===book.worldId&&readLeafGap(world)!==result.gap){
          if(readLeafGap(world)===book.initialGap){
            try{
              if(result.gap)guideStorage?.setItem(leafGapKey(world),result.gap);
              else guideStorage?.removeItem(leafGapKey(world));
            }catch{}
          }
          if(readLeafGap(world)!==result.gap)message='家具は かえたよ。木のはの 場所は もう一度 えらんでね。';
        }
      }
      if(active()){roomBook=null;keepOwnedDecorSelection();setMessage(message);}
    }finally{fieldPending=false;if(alive)render();}
  }
  async function useBook(button){
    if(!alive||document.hidden||fieldPending||economyPending||!root.contains(button)||panel!=='decorate')return;
    const b=roomModel(world),key=button.dataset.book,book=roomBook;
    if(!b)return;
    setMessage('');
    if(key==='open'&&!roomTrial)openBook(b);
    else if(!book)return;
    else if(key==='exit')roomBook=null;
    else if(!bookStillCurrent(world,book)){
      roomBook=null;setMessage('おうちが 変わったよ。もう一度 えらんでね。');
    }else if(['0','1','2'].includes(key)){
      book.slot=Number(key);book.play=null;book.replace=false;
    }else if(key==='stop')book.play=null;
    else if(key==='boat'||key==='rain'){
      const set=ownedSet(world,book.pages[book.slot]);
      if(!set)return;
      book.play=key==='boat'?{kind:key,turn:'start'}:{kind:key,pieces:rainSet(set.equipment)};
    }else if(book.slot){
      if(key==='apply'&&!book.replace){await applyBook(book);return;}
      if(key==='replace'||key==='cancel')book.replace=key==='replace';
      if(key==='save'&&(book.pages[book.slot]===null||book.replace)){
        try{
          guideStorage.setItem(roomPocket(world,book.slot),book.pages[0]);
          if(pocketValue(world,book.slot)!==book.pages[0])throw new Error();
          openBook(b,book.slot);setMessage('お気に入りに のこしたよ。');
        }catch{setMessage('のこせなかったよ。今の おうちは そのままだよ。');}
      }
    }
    render();
    const box=root.querySelector('[data-room-book]');
    const focus=box?.querySelector('[data-book="cancel"],[data-boat-action],[data-rain-action]')||box?.querySelector('[aria-pressed=true]')||root.querySelector('[data-book=open]');
    focus?.focus({preventScroll:true});
    (root.querySelector('.game-overlay-message')||box||focus)?.scrollIntoView({block:box?'start':'nearest',behavior:'instant'});
  }
  // Device-local bookmarks only. A trial can never grant or equip a piece.
  let wish=null;
  const wishKey=()=>'buncho.wishes.v1.'+world.worldId;
  const wishCatalog=()=>ordinaryFurnitureCatalog(world).filter(i=>!roomKey(i.id));
  const wishName=i=>furnitureFormName(i.slot,itemColor(i).hex);
  function wishes(items){
    try{
      const ids=JSON.parse(guideStorage?.getItem(wishKey())||'[]');
      if(Array.isArray(ids))return [...new Set(ids.slice(0,2))].map(id=>items.find(i=>i.id===id&&!i.owned)).filter(Boolean);
    }catch{}
    return [];
  }
  const wishRow='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px';
  function wishButton(key,label,id='',active=false){
    return `<button type="button" data-wish="${key}" data-item="${id}" ${['pick','slot','call','watch'].includes(key)?'aria-pressed="'+active+'"':''} style="min-width:0;min-height:44px;white-space:normal;overflow-wrap:anywhere;text-wrap:balance;line-height:1.35;font-size:max(.93rem,15px);padding:5px;background:${active?'#c7e9da':'#fffaf0'};color:#354839;border:2px solid ${active?'#40816d':'#e7d9be'};border-radius:13px">${label}</button>`;
  }
  const wishIcon=i=>`<span style="display:grid;width:42px;margin:auto" aria-hidden="true">${itemArt(i)}</span>`;
  const wishPrice=i=>world.economy.gold<i.gold?'あと '+(i.gold-world.economy.gold)+' Gold':i.gold+' Gold';
  function wishLinks(){
    if(!guideStorage||!roomModel(world))return '';
    try{if(!guideStorage.getItem(wishKey()))return '';}catch{return '';}
    const list=wishes(wishCatalog());
    return list.length?`<div><p>ほしいもの</p><div style="${wishRow}">${list.map(i=>wishButton('recall',wishIcon(i)+wishName(i)+'<br>'+wishPrice(i),i.id)).join('')}</div></div>`:'';
  }
  // Unlike the natural branch, here the child chooses how to approach,
  // and the bird chooses a fork. The trial never spends, equips or saves.
  function forkWishScene(b,i,action,rest,shy){
    const young=b.stage==='juvenile',quiet=shy||b.preference==='静かな枝';
    const ready=!rest&&photoStages.includes(b.stage);
    let x=54,y=84,seat='upper',pose='tilt',line='どっちの えだが すきかな？';
    if(!ready){pose='rest';line='すやすや。そっと 見ていよう。';}
    else if(action==='call'){
      if(shy){line='その場で こっちに 首を こてん。';}
      else{x=80;pose='right';line='ぴょん。こっちへ よってきた！';}
    }else if(action==='watch'){
      if(quiet||young){x=96;pose=quiet?'preen':'right';line=quiet?'太い えだで 羽づくろい。':'太い えだで ひとやすみ。';}
      else{x=137;y=131;seat='lower';pose='tilt';line='細い えだに ぴょん。下から ちらり！';}
    }
    return `<div data-wish-scene="${i.id}" data-pose="${pose}" data-fork-seat="${seat}" style="position:relative;aspect-ratio:200/150;overflow:hidden;border-radius:18px;background:radial-gradient(ellipse at 75% 0%,#fff9db,transparent 65%),linear-gradient(#d1e7dc,#fff4d9)" aria-hidden="true">
      <span style="position:absolute;display:grid;width:100%;left:0;top:0">${itemArt(i)}</span>
      <span data-fork-bird style="position:absolute;display:grid;left:${x/2}%;top:${y/1.5}%;width:${young?20:25}%;transform:translate(-54%,-97.5%)">${birdSvg(b.color,b.stage,pose)}</span>
    </div><div role="status">${escape(b.name)}　${line}</div>${!ready?'':`<div style="${wishRow}">${wishButton('call','よんでみる','',action==='call')}${wishButton('watch','みまもる','',action==='watch')}</div>`}`;
  }
  // A temporary observation, never an instruction to change needs or the inventory.
  let bowlChoice=null;
  function bowlContext(item){
    if(!item||!['feed','water'].includes(item.slot)||!['lovely','special'].includes(item.tier)||
       panel!=='decorate'||decorFilter!=='owned'||decorSlot!==item.slot||previewItem!==item.id||
       roomTrial||roomBook||wish||drawResult||world.field.place!=='home'||world.guestFriendships?.active||
       world.encounters.garden.open||world.encounters.raptor?.active||
       !world.decor.inventory.some(x=>x.id===item.id))return null;
    const b=roomModel(world);
    if(!b||boatRest(b))return null;
    return {b,key:JSON.stringify([world.worldId,world.revision,b.id,b.stage,item.id])};
  }
  function bowlPreview(item){
    const ctx=bowlContext(item);
    if(!ctx){bowlChoice=null;return '';}
    const {b,key}=ctx,water=item.slot==='water';
    if(bowlChoice?.key!==key)bowlChoice=null;
    const action=bowlChoice?.action;
    const quiet=b.personality.caution>b.personality.curiosity||b.preference==='静かな枝';
    const close=action==='near',peck=!!action&&quiet!==close;
    const pose=peck?'peck':action?(close?'tilt':'right'):'rest';
    const line=!action?'どこで 見てみる？':peck?
      (quiet?'そっと 近づいて、':'となりで、')+(water?'お水を ひとくち。':'小さな つぶを ぱくっ。'):
      close?'うつわから 顔をあげて、きみを ちらっ。':'きみのほうへ ぴょん。そばが いいのかな？';
    const pick=(id,label)=>`<button type="button" data-bowl="${id}" data-bowl-key="${escape(key)}" aria-pressed="${action===id}" style="white-space:normal;min-width:0;min-height:44px;font-size:15px;line-height:1.35">${label}</button>`;
    return `<div data-bowl-preview style="grid-column:1/-1;grid-row:6;display:grid;gap:6px;min-width:0">
      ${wishPicture(b,item,pose,peck?38:action&&!close?6:22,false)}
      <div role="status" style="font-size:16px;line-height:1.45;overflow-wrap:anywhere">${escape(b.name)}　${line}</div>
      <div style="${wishRow}">${pick('near','そばに いる')}${pick('far','少し はなれる')}</div></div>`;
  }
  function observeBowl(button){
    const item=world.decor.inventory.find(i=>i.id===previewItem);
    const ctx=bowlContext(item),action=button.dataset.bowl;
    if(!ctx||!alive||document.hidden||!root.contains(button)||fieldPending||economyPending||
       ctx.key!==button.dataset.bowlKey||!['near','far'].includes(action))return;
    bowlChoice={key:ctx.key,action};render();
    const next=root.querySelector('[data-bowl="'+action+'"]');
    next?.focus({preventScroll:true});
    next?.closest('[data-bowl-preview]')?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function wishScene(b,i){
    const action=wish.action,rest=boatRest(b),shy=b.personality.caution>b.personality.curiosity;
    if(i.id==='perch-rose-cozy')return forkWishScene(b,i,action,rest,shy);
    const form=furnitureFormIndex(itemColor(i).hex);
    const round=({toy:[0,1,4,7],swing:[0,2,5,7],paper:[0,1,5],greens:[0,2,6,7]})[i.slot]?.includes(form)??[0,3,4,5,6].includes(form);
    const splash=['water','bath'].includes(i.slot),hanging=['swing','toy'].includes(i.slot);
    const favorite={水浴び:splash,探検:hanging||i.slot==='paper',静かな枝:i.slot==='perch',おしゃべり:action==='call'}[b.preference];
    let pose='tilt',x=10,line='どんな しぐさを するかな？';
    if(rest){pose='rest';line='すやすや。そっと 見ていよう。';}
    else if(action==='call'){
      if(shy){pose='tilt';line='少し はなれて、こっちに 首を こてん。';}
      else if(favorite||b.personality.sociability>=70){pose='right';x=36;line='ぴっ！ となりへ ひとっとび。';}
      else{pose='left';x=23;line='一歩 よって、こちらを ちらり。';}
    }else if(action==='watch'){
      x=shy&&!favorite?25:39;
      if(shy&&!favorite){pose='tilt';line='一歩 ちかづいて、そっと 見ているよ。';}
      else if(splash){pose=favorite?'preen':'peck';line=favorite?'ぱしゃっ。はねを くしくし。':'水に くちばしを ちょん。';}
      else if(hanging){pose=round?'tilt':'peck';line=round?'ゆれる 先を 目で おいかけた。':'はしっこを つついて、ゆらり。';}
      else if(i.slot==='perch'){pose=favorite?'rest':'preen';line=favorite?'ふっくら。ここで ひとやすみ。':'枝の そばで はねづくろい。';}
      else{pose=round?'peck':'tilt';line=round?'ふちを くちばしで とんとん。':'かどを のぞいて 首を かしげた。';}
    }
    const peck=pose==='peck';
    if(peck)x=hanging?46:38;
    return `${wishPicture(b,i,pose,x,hanging)}<div role="status">${escape(b.name)}　${line}</div>${rest?'':`<div style="${wishRow}">${wishButton('call','よんでみる','',action==='call')}${wishButton('watch','みまもる','',action==='watch')}</div>`}`;
  }
  function wishPicture(b,i,pose,x,hanging){
    const peck=pose==='peck';
    return `<div data-wish-scene="${i.id}" data-pose="${pose}" style="position:relative;aspect-ratio:2.55;overflow:hidden;border-radius:18px;background:linear-gradient(#cae9ef,#fff6d8 78%,#e4c398 78%,#f6ddb6)" aria-hidden="true">
      <span style="position:absolute;display:grid;width:41%;right:5%;${hanging?'top:-6%':'bottom:0'}">${itemArt(i)}</span>
      <span style="position:absolute;display:grid;width:29%;left:${x}%;bottom:${peck?18:12}%;transform:scaleX(${peck?-1:1})">${birdSvg(b.color,b.stage,pose)}</span>
    </div>`;
  }
  function wishView(b){
    const items=wishCatalog(),list=wishes(items),i=items.find(it=>it.id===wish.id);
    const gold=world.economy.gold,pinned=list.some(it=>it.id===i.id);
    const review=wish.review===world.revision&&!i.owned&&gold>=i.gold;
    const pins=list.map(it=>wishButton('pick',wishIcon(it)+wishName(it),it.id,it===i)).join('');
    const heading=`<strong>${wishName(i)}　${i.owned?'手持ち':i.gold+' Gold'}</strong>`;
    const save=pinned?wishButton('remove','はずす'):list.length<2?wishButton('pin','覚えておく'):'<span>はずすと ほかのものを 入れられるよ</span>';
    const shop=i.owned?wishButton('owned','おうちに 置いてみる'):`<div style="${wishRow}">${save}${gold>=i.gold?wishButton('review','買うまえに 確認'):`<span>${wishPrice(i)}<br>おこづかいで<br>ためよう</span>`}</div>`;
    return `<section class="game-decoration" data-wish-list tabindex="-1" style="display:grid;width:min(100%,360px);margin:auto;gap:6px;min-width:0;padding:8px;border-radius:16px;background:#f4f2e6;color:#354839;font-size:max(15px,.95rem);line-height:1.45;overflow-wrap:anywhere">
      ${review?`${heading}<div style="${wishRow}">${wishButton('cancel','やめる')}<span>${wishIcon(i)}</span></div>
        <strong>${gold} Gold → ${gold-i.gold} Gold</strong><span>買ったあとで かざれるよ。</span>
        <button type="button" style="min-height:48px;white-space:normal" data-gold-buy="${i.id}" data-economy-world="${escape(world.worldId)}" data-economy-revision="${wish.review}" ${economyPending||fieldPending?'disabled':''}>${i.gold} Goldで 買う</button>`:
        `<div style="${wishRow};align-items:center"><strong>ほしいもの　${list.length}/2</strong>${wishButton('exit','かざるに もどる')}</div>
        ${pins?`<div data-wish-pins style="${wishRow}">${pins}</div>`:'<span>この端末に ふたつ 覚えておけるよ</span>'}
        ${heading}${wishScene(b,i)}${wish.note?`<span role="status">${wish.note}</span>`:''}${shop}
        <strong>ためすのは むりょう<br>今 ${gold} Gold</strong>
        <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px">${DECOR_SLOTS.map(s=>wishButton('slot',s.label,s.id,s.id===i.slot)).join('')}</div>
        <div data-wish-options style="${wishRow}">${items.filter(it=>it.slot===i.slot).map(it=>wishButton('pick',wishIcon(it)+wishName(it)+(it.owned?'（手持ち）':''),it.id,it===i)).join('')}</div>`}
    </section>`;
  }
  function useWish(button){
    if(!alive||document.hidden||fieldPending||economyPending||!root.contains(button)||button.disabled||drawResult)return;
    const b=roomModel(world),{wish:key,item:id}=button.dataset;
    if(!b)return;
    const items=wishCatalog(),list=wishes(items),i=items.find(it=>it.id===wish?.id);
    if(key==='open'||key==='recall'){
      const first=key==='recall'?list.find(it=>it.id===id):list[0]||items.find(it=>!it.owned)||items[0];
      if(!first)return;
      const menu=root.querySelector('.game-secondary-menu');if(menu)menu.open=false;
      sheetOpen=false;fieldViewRequest++;cancelCareEffects();panel='decorate';roomBook=null;roomTrial=null;
      decorFilter='owned';previewItem=null;showRoomPicks=true;keepOwnedDecorSelection();
      wish={worldId:world.worldId,bird:b.id,id:first.id};
    }else{
      if(!i||panel!=='decorate'||b.id!==wish.bird||world.worldId!==wish.worldId)return;
      wish.review=null;wish.note='';
      if(key==='exit')wish=null;
      else if(key==='call'||key==='watch')wish.action=key;
      else if(key==='review'&&!i.owned&&world.economy.gold>=i.gold)wish.review=world.revision;
      else if(key==='owned'&&i.owned){
        wish=null;decorSlot=i.slot;decorTier=i.tier;previewItem=i.id;showRoomPicks=false;
      }else if(key==='slot'||key==='pick'){
        const group=items.filter(it=>it.slot===id);
        const next=key==='slot'?group.find(it=>!it.owned)||group[0]:items.find(it=>it.id===id);
        if(next)wish.id=next.id;
      }else if(key==='pin'||key==='remove'){
        const ids=list.map(it=>it.id).filter(v=>v!==i.id);
        if(key==='pin'&&!i.owned&&ids.length<2)ids.push(i.id);
        try{
          guideStorage.setItem(wishKey(),JSON.stringify(ids));
          if(guideStorage.getItem(wishKey())!==JSON.stringify(ids))throw Error();
        }catch{wish.note='この端末には 覚えておけなかったよ。';}
      }
    }
    setMessage('');render();
    const box=root.querySelector('[data-wish-list]');
    const target=box||root.querySelector(key==='owned'?'[data-decor-equip],[data-decor-preview][aria-pressed=true]':'[data-wish=open]');
    (box?.querySelector('[data-wish=cancel]')||target)?.focus({preventScroll:true});
    target?.scrollIntoView({block:box?'start':'nearest',behavior:'instant'});
  }
  function decorationRoom(){
    if(wish)return wishView(roomModel(world));
    if(roomBook)return bookView(roomModel(world));
    const slot=DECOR_SLOTS.find(s=>s.id===decorSlot)||DECOR_SLOTS[0],owned=world.decor.inventory.filter(i=>i.slot===slot.id);
    const browsing=decorFilter==='all';
    const collection=DECOR_TIERS.flatMap(tier=>DECOR_COLORS.map(color=>({id:`${slot.id}-${color.id}-${tier.id}`,slot:slot.id,color:color.id,tier:tier.id})));
    const preview=collection.find(i=>i.id===previewItem)||world.decor.inventory.find(i=>i.id===world.decor.equipped[slot.id]);
    const previewOwned=owned.some(i=>i.id===preview.id),previewUnlocked=decorLevel(world)>=itemTier(preview).level,shopItem=ordinaryFurnitureCatalog(world).find(i=>i.id===preview.id);
    const {machine,drawStatus,lastId}=decorOffer(world,slot.id,machineChoice);
    const lastItem=lastId&&collection.find(i=>i.id===lastId);
    const canDraw=!drawStatus.complete&&!fieldPending&&!drawResult&&world.decor.points>=machine.cost&&decorLevel(world)>=machine.level;
    const drawProgress=lastItem?`つぎは「${itemName(lastItem)}」だよ。${GACHA_MACHINES.some(m=>m.id!==machine.id&&decorLevel(world)>=m.level)?'どの台でも同じ。いちばん安い台でどうぞ。':''}`:drawStatus.complete?(drawStatus.nextTier?`いまの種類はコンプリート！ 次はLv.${drawStatus.nextTier.level}。`:'全24種類コンプリート！'):drawStatus.guaranteed?'次は、まだ持っていないものが出るよ！':`同じものが出た回数 ${drawStatus.duplicateStreak} / 2。2回つづくと、次は持っていないもの！`;
    const drawOdds=drawStatus.guaranteed?`まだ持っていないものが出るとき：${drawStatus.probabilities.map(o=>`${DECOR_TIERS.find(t=>t.id===o.tierId).label} ${Math.round(o.probability*1000)/10}%`).join(' / ')}。いま出会える、まだ持っていないものから選ばれます。ふだん出やすいものほど選ばれやすくなります。色の出やすさも、持ち物によって変わります。`:`ふだんの出やすさ：色は8色。それぞれ12.5%です。仕上げは ${decorOdds(world,machineChoice).map(o=>`${DECOR_TIERS.find(t=>t.id===o.tierId).label} ${Math.round(o.probability*100)}%`).join(' / ')}。色と仕上げは、別々のくじで決まります。`;
    const model=showRoomPicks&&!browsing&&!previewItem&&roomModel(world);
    const playing=!!(model&&roomTrial?.worldId===world.worldId&&roomTrial.bird===model.id),play=model?roomChoice(model):'';
    const modes=`<div class="game-decor-filter" style="flex-wrap:wrap" role="group" aria-label="おかざりの遊び方"><button data-decor-filter="owned" aria-pressed="${decorFilter==='owned'}">手持ちでかざる</button><button data-decor-filter="all" aria-pressed="${decorFilter==='all'}">新しいおかざり</button></div>`;
    const shop=browsing?`<div class="game-decor-intro"><p>台とおかざりをえらんでね。</p><ol class="kids-steps"><li>ガチャの台をえらぶ</li><li>ほしい道具をえらぶ</li><li>Gemsでガチャをまわす</li></ol>${wallet()}</div><fieldset class="game-gacha-machines"><legend>ガチャを選ぶ</legend>${GACHA_MACHINES.map(m=>`<button type="button" data-gacha-machine="${m.id}" aria-pressed="${machine.id===m.id}" ${decorLevel(world)<m.level||(lastId&&machine.id!==m.id)?'disabled':''}><img src="${GAME_ART}gacha/${m.image}" alt="" width="1199" height="1312" loading="lazy"><strong>${m.name}</strong><span>${m.cost} Gems${decorLevel(world)<m.level?` · Lv.${m.level}`:''}</span></button>`).join('')}</fieldset><div class="game-gacha-feature" aria-label="えらんだガチャ"><img src="${GAME_ART}gacha/${machine.image}" alt="" width="1199" height="1312"><strong>${escape(machine.name)}</strong><span>1回 ${machine.cost} Gems</span></div>`:'';
    const categories=`<div class="game-decor-slots" aria-label="9種類のお飾り">${DECOR_SLOTS.map(s=>`<button data-decor-slot="${s.id}" aria-pressed="${s.id===slot.id}">${furnitureSvg(s.id,'#b5c8ad')}<span>${s.label}</span></button>`).join('')}</div>`;
    const roomPreview=`<div class="game-decor-preview" data-preview-item="${preview.id}"><h4>おうちで試す</h4><div class="game-home-preview-viewport" role="img" aria-label="おうちでお飾りを試し置き" style="--home-preview-ratio:${roomGeometry('tall').width/roomGeometry('tall').height}"><div class="game-preview-room" data-field="home">${renderHomeScene({base:GAME_ART,furniture:sceneFurniture(preview,true)})}</div></div><div class="game-item-art">${itemArt(preview)}</div><p>${escape(itemName(preview))}</p><small>${world.decor.equipped[slot.id]===preview.id?'使用中':previewOwned?'試着中':previewUnlocked?'いつか、おうちに':'Lv.'+itemTier(preview).level+'で出会える'}</small>${browsing&&!previewOwned&&shopItem&&roomKey(preview.id)&&roomModel(world)?`<button data-room-try="${roomKey(preview.id)}">むりょうで ためす</button>`:browsing&&!previewOwned&&shopItem?`<button data-gold-buy="${preview.id}" data-economy-world="${escape(world.worldId)}" data-economy-revision="${world.revision}" ${world.economy.gold<shopItem.gold||economyPending?'disabled':''}>選んで迎える · ${shopItem.gold} Gold</button>`:''}<p class="game-preview-note">${previewOwned&&world.decor.equipped[slot.id]!==preview.id?'まだ保存していないよ。気に入ったら「これでOK」。':previewOwned?'いま使っているおかざりだよ。':'まだ持っていないおかざりだよ。'}</p><div class="game-preview-actions">${previewOwned&&world.decor.equipped[slot.id]!==preview.id?`<button data-decor-equip="${preview.id}">これでOK</button>`:''}<button data-decor-cancel>やめる</button></div>${bowlPreview(preview)}</div>`;
    const draw=browsing?`<div class="game-decor-draw"><h4>${slot.label}のお飾りガチャ</h4><button class="game-draw-button" data-decor-draw="${slot.id}" data-draw-machine="${machine.id}" data-draw-cost="${machine.cost}" data-draw-last="${lastId}" data-draw-world="${escape(world.worldId)}" data-draw-revision="${world.revision}" ${canDraw?'':'disabled'}><svg class="game-gacha-icon" viewBox="0 0 80 86" aria-hidden="true" fill="none"><path d="M13 45h54l5 35H8z" fill="#fff9ef" stroke="currentColor" stroke-width="3"/><path d="M12 33a28 28 0 1 1 56 0v13H12z" fill="#fffdf7" stroke="currentColor" stroke-width="3"/><circle cx="27" cy="34" r="10" fill="#e2ecdf" stroke="currentColor" stroke-width="2"/><path d="M17 34h20" stroke="currentColor" stroke-width="2"/><circle cx="48" cy="25" r="10" fill="#f7e3b1" stroke="currentColor" stroke-width="2"/><path d="m39 29 18-8" stroke="currentColor" stroke-width="2"/><circle cx="53" cy="42" r="9" fill="#f5c9b8" stroke="currentColor" stroke-width="2"/><path d="M44 42h18" stroke="currentColor" stroke-width="2"/><circle cx="40" cy="59" r="8" fill="#75614f"/><path d="m35 63 10-8" stroke="#fffdf7" stroke-width="3" stroke-linecap="round"/><path d="M26 74h28" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg><span class="game-gacha-label">${drawStatus.complete?'コンプリート！':drawStatus.guaranteed?'新しいお飾りを迎える':'ガチャをまわす'}</span><span class="game-gacha-cost">${drawStatus.complete?'Gemsはへらないよ':'1回 · '+machine.cost+' Gems'}</span></button><p class="game-small" data-decor-guarantee="${drawStatus.complete?'complete':drawStatus.guaranteed?'ready':drawStatus.duplicateStreak}" role="status"><strong>${escape(drawProgress)}</strong>${drawStatus.complete?'':world.decor.points<machine.cost?` ${machine.cost} Gemsを集めよう。`:''}</p><details data-game-details="draw-odds"><summary>出やすさ・Gemsのしくみ</summary><section class="kids-guide"><h4>お金はかからないよ</h4><p>Gems（ジェム）はゲームの中でもらうポイントです。本物のお金は使いません。<ruby>広告<rt aria-hidden="true">こうこく</rt></ruby>を見ることも、Gemsを買うこともありません。</p><p>この台「${escape(machine.name)}」は1回${machine.cost} Gems。同じおかざりが出たら、${machine.refund} Gemsがもどります。</p><h4>同じものがつづいたら？</h4><ol class="kids-steps"><li>同じ道具のガチャで、持っているものが2回つづけて出る</li><li>次は、いま出会える「まだ持っていないもの」が必ず出る</li></ol><p>別の道具をえらんだり、画面を閉じたりしても、回数は残ります。新しいものが出ると、その道具の回数は0にもどります。いま出会えるものを全部持っているときは、Gemsを使いません。</p></section><p>${escape(drawOdds)}</p><p>%（パーセント）は、出やすさを表す数字です。数字が大きいほど出やすいよ。何回まわせば出る、という約束ではありません。</p><section class="kids-guide"><h4>レベルが上がると？</h4><ul><li>レベル1：ほっこり</li><li>レベル3：とっておき</li><li>レベル6：きらめき</li></ul><p>これまでにもらったGemsの合計が80ふえるたびに、レベルが1つ上がります。</p><h4>家族のお祝いでもらえるGems</h4><ul><li>家族になる：10</li><li>つがい（カップル）になる：30</li><li>卵をうむ：25</li><li>卵からひなが生まれる：35</li><li>ひなが育つ：20</li></ul><p>友だちとのふれあいでもらうプレゼントとは、別にもらえます。</p><h4>プレゼントのGems</h4><p>自動でとどくプレゼントは、日本時間で平日は1日30 Gemsまで。土・日・祝日は1日40 Gemsまでです。タップして受け取ってね。まだ受け取っていない分は、40 Gemsまで、いつまでも置いておけます。</p><h4>お世話でもらえるGems</h4><p>家族みんなで、日本時間の1日につき30 Gemsを受け取れます。ごはんやふれあいで本当に回復した分と、落とし物のお礼を合わせて、さらに1日10 Gemsまでもらえます。</p><h4>おこづかい</h4><p>おうちで1日30 Gemsと30 Goldがたまります。お休みした日も、あとから受け取れます。お世話は条件ではありません。ふつうのおかざりは、16 Goldでえらんで買えます。</p><h4>おなかと元気</h4><p>遊んでいる間にゆっくりへります。お休み中はへりません。いっぱいになるまで、お世話できます。</p></section></details></div>`:'';
    return `<section class="game-decoration" data-decor-mode="${decorFilter}"><div class="game-section-title"><div><p class="game-eyebrow">MAKE ROOM FOR JOY</p><h3>${browsing?'お飾りガチャ':'おうちをかざる'}</h3></div></div>${modes}${playing?play:''}${shop}${categories}<div class="game-decor-workbench">${browsing?draw+roomPreview:roomPreview}</div><div class="game-decor-tiers" aria-label="道具の仕上げ">${DECOR_TIERS.map(t=>`<button data-decor-tier="${t.id}" aria-pressed="${decorTier===t.id}" ${!browsing&&!owned.some(i=>i.tier===t.id)?'disabled':''}>${t.label}<small>Lv.${t.level} · ${owned.filter(i=>i.tier===t.id).length} / ${DECOR_COLORS.length}</small></button>`).join('')}</div><h4 class="game-collection-heading">${slot.label}のコレクション <small>${owned.length} / 24</small></h4><div class="game-collection">${DECOR_TIERS.map(tier=>`<section class="game-collection-tier" ${tier.id===decorTier?'':'hidden'}><h5>${tier.label}<span>${decorLevel(world)>=tier.level?'出会えるお飾り':'Lv.'+tier.level+'のお楽しみ'}</span></h5><div class="game-owned-items">${collection.filter(item=>item.tier===tier.id).map(item=>{const has=owned.some(i=>i.id===item.id),locked=decorLevel(world)<tier.level;return `<button ${decorFilter==='owned'&&!has?'hidden':''} data-decor-preview="${item.id}" data-owned="${has}" data-locked="${locked}" aria-label="${itemName(item)}、${has?'持っている':locked?'Lv.'+tier.level+'で解放':'まだ持っていない'}" aria-pressed="${item.id===preview.id}">${itemArt(item)}<span>${escape(furnitureFormName(item.slot,itemColor(item).hex))}<small>${itemColor(item).label}</small><small>${world.decor.equipped[slot.id]===item.id?'使用中':has?'持っている':locked?'Lv.'+tier.level:'未入手'}</small></span></button>`;}).join('')}</div></section>`).join('')}</div>${playing?'':play}</section>`;
  }
  async function fieldAction(button){
    if(fieldPending||button.disabled||(button.dataset.decorDraw&&drawResult))return;
    const memoryId=button.dataset.friendDiaryVisit;
    if(memoryId&&panel!=='diary')return;
    const departure=button.dataset.fieldTravel==='home'&&panel==='outdoors'?gardenDeparture():null;
    fieldPending=true;button.disabled=true;if(button.dataset.decorDraw)pendingGachaAudio=primeGachaAudio(root.ownerDocument.defaultView,careSoundEnabled()&&world.settings.motion&&!reducedMotion?.matches);
    const expectedWorld=world.worldId,request=++fieldViewRequest,drawMachine=button.dataset.drawMachine,choice=machineChoice;
    const guest=fieldBirds(world).find(b=>b.id===selected&&b.home==='resident'&&['adult','juvenile'].includes(b.stage))||getProtagonistBird(world);
    let feedback,carried=null;
    try{
      const committed=await mutate(w=>{
        if(button.hasAttribute('data-field-travel')){
          const memory=memoryId&&w.journal.find(e=>e.id===memoryId&&e.kind===FRIEND_VISIT_MEMORY);
          if(memoryId&&(!memory||!friendHomeHost(w,memory.ids[0])||w.encounters.raptor.active))return;
          const moment=gardenCarry(w,departure);
          if(button.dataset.fieldTravel==='home'&&w.encounters.raptor?.active)escapeGardenRaptor(w,raptorToken(w));
          if(w.encounters.garden.open&&encounterSystem.leaveGarden(w,{worldId:w.worldId,revision:w.revision}).changed)carried=moment;
          feedback=travelTo(w,button.dataset.fieldTravel,memory?memory.ids[0]:button.dataset.fieldHost||null);
        }
        else if(button.dataset.fieldInvite)feedback=inviteFriend(w,button.dataset.fieldInvite);
        else if(button.dataset.decorDraw){
          const offer=decorOffer(w,button.dataset.decorDraw,choice);
          if(offer.machine.id!==drawMachine||offer.machine.cost!==Number(button.dataset.drawCost)||offer.lastId!==button.dataset.drawLast){
            feedback={changed:false,reason:'stale',message:'お飾りの状態が変わったよ。もう一度選んでね。'};
          }else feedback=drawDecoration(w,button.dataset.decorDraw,drawMachine,{worldId:button.dataset.drawWorld,revision:Number(button.dataset.drawRevision)});
        }
        else feedback=equipDecoration(w,button.dataset.decorEquip);
      },'',()=>alive&&world.worldId===expectedWorld,{bump:false,advanceCurrent:!button.dataset.decorDraw&&!memoryId,recognizeEndings:!memoryId});
      if(committed&&feedback?.changed){trackEvent(button.dataset.decorDraw?'game_gacha':button.hasAttribute('data-field-travel')?'game_travel':button.dataset.fieldInvite?'game_friend_invite':'game_decorate',{site_area:'game',action:button.dataset.decorDraw?'draw':button.hasAttribute('data-field-travel')?'travel':'equip',machine:button.dataset.decorDraw?drawMachine:undefined,tier:feedback.item?.tier});}
      if(committed&&feedback&&request===fieldViewRequest){setMessage(button.hasAttribute('data-field-travel')?'':feedback.message);if(button.hasAttribute('data-field-travel')){cancelCareEffects();panel='garden';previewItem=null;drawResult=null;showGardenReturn(carried);
          friendVisit=feedback.changed&&world.field.place==='friend'&&guest
            ?{worldId:world.worldId,hostId:world.field.hostId,enteredTick:world.field.enteredTick,view:request,guestId:guest.id,visitRevision:world.revision,answer:null}
            :null;}if(button.dataset.decorDraw&&feedback.changed){drawResult=feedback;decorTier=feedback.item?.tier||decorTier;previewItem=feedback.item.id;}if(button.dataset.decorEquip)previewItem=null;}
    }finally{if(!drawResult&&pendingGachaAudio){pendingGachaAudio.close()?.catch(()=>{});pendingGachaAudio=null;}fieldPending=false;if(alive){render();if(button.hasAttribute('data-field-travel')&&request===fieldViewRequest){if(hasHomeOuting())root.querySelector('#game-open-bird')?.focus({preventScroll:true});else focusPanel();}}}
  }

  let economyPending=false;
  function pairConsultations(){return pairProposals(world).map(e=>`<section class="game-pair-consultation"><h4>新しいつがいの相談</h4><p>${e.ids.map(id=>escape(birdName(world,id))).join('と')}が、なかよくなったよ。これまでの家族と思い出も残ります。</p><button type="button" data-pair-decision="accept" data-pair-event="${e.id}">新しいつがいを見守る</button><button type="button" data-pair-decision="later" data-pair-event="${e.id}">今回は見守る</button></section>`).join('');}
  // Keep the destinations above optional rewards; neither disclosure changes the world.
  function householdIncome(){
    const base=careBaseStatus(world),status=householdIncomeStatus(world),{day,household}=world.economy;
    const receipt=status.reason==='migration'?`${household.startedDay}から うけとれるよ。`:
      status.reason==='claimed'&&household.lastClaimedDay===day?`今日の${ECONOMY_RULES.householdGold} Goldは受け取りました。`:status.message;
    return `<details class="game-menu-rewards" data-game-details="household-rewards"><summary id="game-household-summary">おこづかい</summary><section class="game-household-income" aria-label="おこづかい"><div><p>お休みした日もたまるよ。すきなときに受け取ってね。</p><button type="button" data-care-base data-economy-world="${escape(world.worldId)}" data-economy-revision="${world.revision}" ${!base.ready||economyPending?'disabled':''}>${base.amount.toLocaleString('ja-JP')} Gemsをうけとる</button>${!base.ready?`<p>${escape(base.message)}</p>`:''}<button type="button" data-household-income data-economy-world="${escape(world.worldId)}" data-economy-revision="${world.revision}" ${!status.ready||economyPending?'disabled':''}>${status.amount?status.amount.toLocaleString('ja-JP')+' Goldをうけとる':'おこづかい'}</button>${!status.ready?`<p>${escape(receipt)}</p>`:''}</div>${wishLinks()}</section></details>`;
  }
  function familyCareMenu(){const feed=familyCareStatus(world,'feed'),pet=familyCareStatus(world,'pet');return `<div class="game-household-care" role="group" aria-label="家族のお世話"><button type="button" data-family-care="feed" data-economy-world="${escape(world.worldId)}" data-economy-revision="${world.revision}" ${!feed.ready||economyPending?'disabled':''}>家族にごはん</button><button type="button" data-family-care="pet" data-economy-world="${escape(world.worldId)}" data-economy-revision="${world.revision}" ${!pet.ready||economyPending?'disabled':''}>家族とふれ合う</button><small>${world.field.place==='home'?`ごはん ${feed.count}羽・ふれあい ${pet.count}羽。卵やひなは見守るよ。`:'家族のお世話は、おうちに戻ってから。'}</small></div>`;}
  function automaticGift(){const gift=world.economy.pending;return (pairProposals(world).length?'<button class="game-pair-invitation" data-game-panel="family">新しいつがいの相談</button>':'')+(gift?`<button type="button" id="game-auto-gift" class="game-auto-gift" data-auto-gift="${escape(gift.id)}" data-economy-world="${escape(world.worldId)}" data-economy-revision="${world.revision}" aria-label="みんなからの贈り物 ${gift.amount} Gemsを受け取る"><svg aria-hidden="true" width="30" height="30" viewBox="0 0 36 36" fill="none" stroke="#774832" stroke-width="1.7" stroke-linejoin="round"><path d="M18 11C7 12 5 4 10 3.5Q15 3 18 11Zm0 0C29 12 31 4 26 3.5Q21 3 18 11Z" fill="#fb9a7c"/><rect x="6" y="14" width="24" height="18" rx="3.5" fill="#ffda85"/><rect x="4" y="10.5" width="28" height="7" rx="2.5" fill="#ffeab5"/><path d="M15 10.5h6V32h-6z" fill="#ee8160"/><path d="M8 13.5h3" stroke="#fff" stroke-linecap="round"/></svg><span><span class="game-gift-menu-label">みんなからの贈り物</span>${gift.amount} Gems</span></button>`:'');}
  async function economyAction(button){
    if(economyPending||button.disabled)return;
    const clickedToken={worldId:button.dataset.economyWorld,revision:Number(button.dataset.economyRevision)};
    const intent=button.dataset.familyCare?reserveCareIntent(clickedToken):null;
    if(button.dataset.familyCare&&!intent)return;
    const gestureAt=button.dataset.familyCare?Date.now():null;
    const responseGeneration=careGeneration,responseSelection=selected,responsePanel=panel;
    economyPending=true;button.disabled=true;let token=clickedToken,result;
    try{
      if(intent?.poll){token=await afterCarePoll(intent,()=>alive&&root.isConnected);if(!token)return;}
      const committed=await mutate(w=>{result=button.dataset.familyCare?careFamily(w,button.dataset.familyCare,token,gestureAt):button.hasAttribute('data-care-base')?claimCareBase(w,token):button.hasAttribute('data-household-income')?claimHouseholdIncome(w,token):button.dataset.autoGift?claimAutomaticGift(w,button.dataset.autoGift,token):buyOrdinaryFurniture(w,button.dataset.goldBuy,token);},'',()=>alive,{bump:false,advanceCurrent:false});
      if(committed&&result){if(button.dataset.familyCare&&responseGeneration===careGeneration&&responseSelection===selected&&responsePanel===panel)startHomeResponse(result,{kind:button.dataset.familyCare});setMessage(result.message||'');render();showGemReward(result.gemAward,undefined,result.goldAward);if(!button.dataset.familyCare&&result.changed)root.querySelector((button.hasAttribute('data-care-base')||button.hasAttribute('data-household-income'))?'#game-household-summary':button.dataset.autoGift?(root.querySelector('.game-secondary-menu[open]')?'.game-secondary-menu[open] .game-menu-close':'[data-game-open-menu]'):'[data-decor-preview="'+button.dataset.goldBuy+'"]')?.focus({preventScroll:!button.matches('[data-care-base],[data-household-income]')});}
    }finally{if(intent)releaseCareIntent(intent);economyPending=false;if(alive){render();if(button.dataset.familyCare){(root.querySelector('[data-family-care="'+button.dataset.familyCare+'"]:not(:disabled)')||root.querySelector('[data-family-care]:not(:disabled)')||root.querySelector('.game-menu-rewards[open] [data-household-income]:not(:disabled)')||root.querySelector('#game-household-summary')||root.querySelector('.game-menu-close'))?.focus();}}}
  }
  function gemCollectibles(){
    if(world.field.place!=='home')return '';
    const g=roomGeometry((root.ownerDocument.defaultView.innerWidth||390)<=600?'tall':'wide');
    return `<div class="game-droppings" aria-label="落としものを拾う">${(world.gems?.droppings||[]).map((drop,i)=>`<button type="button" data-gem-collect="${drop.id}" data-gem-revision="${world.revision}" data-gem-world="${escape(world.worldId)}" class="game-dropping" style="--drop-x:${(g.left+g.width*(.17+(i%6)*.13))/g.planeWidth*100}%;--drop-y:${(g.height-104-(1-Math.floor(i/6))*48-g.top)/g.planeHeight*100}%" aria-label="${escape(birdName(world,drop.birdId))}の落としものを拾う"><span class="game-dropping-art" aria-hidden="true"></span><span class="game-dropping-spark" aria-hidden="true">✧</span><span class="game-drop-name" aria-hidden="true">${escape(birdName(world,drop.birdId))}</span></button>`).join('')}</div>`;
  }
  function dropMenu(){
    if(world.field.place!=='home'||!world.gems?.droppings?.length)return '';
    return '<details class="game-menu-drops" data-game-details="drop-menu" hidden><summary id="game-drop-summary">落としものを拾う</summary><div class="game-drop-menu-list"></div></details>';
  }
  // Keep the actual pickup button and its revision/ID. Place it on free
  // floor, or put that same button in the existing menu when space runs out.
  // Never hide a bird under an invisible 44px pickup target.
  function placeGemDrops(sweeps=[]){
    if(!alive||panel!=='garden'||world.field.place!=='home'||sheetOpen)return;
    const main=root.querySelector('.game-main'),floor=main?.querySelector('.game-droppings'),menu=main?.querySelector('.game-secondary-menu');
    const disclosure=menu?.querySelector('.game-menu-drops'),list=disclosure?.querySelector('.game-drop-menu-list'),nav=main?.querySelector('#game-nav-open');
    if(!floor||!list||!nav)return;
    const view=root.ownerDocument.defaultView,frame=main.getBoundingClientRect(),plane=floor.getBoundingClientRect();
    const left=Math.max(0,frame.left,plane.left),right=Math.min(view.innerWidth,frame.right,plane.right);
    const top=Math.max(0,frame.top,plane.top),bottom=Math.min(view.innerHeight,frame.bottom,plane.bottom);
    if(right<=left||bottom<=top)return; // No live layout (e.g. Node DOM).
    const focus=root.ownerDocument.activeElement;
    const focusedDrop=focus?.hasAttribute('data-gem-collect')?focus:null;
    const buttons=new Map([...floor.querySelectorAll('[data-gem-collect]'),...list.querySelectorAll('[data-gem-collect]')].map(b=>[b.dataset.gemCollect,b]));
    const ordered=world.gems.droppings.map(drop=>buttons.get(drop.id)).filter(Boolean);
    const menuOpen=menu.open&&menu.getClientRects().length>0;
    const inOrder=parent=>{
      const children=ordered.filter(b=>b.parentElement===parent);
      for(let i=0;i<children.length;i++)if(parent.children[i]!==children[i])parent.insertBefore(children[i],parent.children[i]||null);
    };
    const move=(button,parent)=>{
      if(button.parentElement!==parent)parent.append(button);
    };
    if(menuOpen){
      disclosure.hidden=false;
      for(const button of ordered)move(button,list);
      // Preserve world-order even when some buttons were already overflowed.
      inOrder(list);
      if(focusedDrop&&disclosure.open)focusedDrop.focus({preventScroll:true});
      return;
    }
    // A running autonomous hop has a route based on the old layout.
    // Recheck the new layout only after it returns to its saved contact.
    homeAutonomy.resetActive();
    const doc=root.ownerDocument;
    const obstacles=[...main.querySelectorAll('.game-room-bird,.game-home-role,.finch-cage-guest>span,.game-scene-toolbar,.game-garden-care,.game-bottom-dock,.game-field-nav,.game-field-bar,.game-main>.game-heading,.game-auto-gift,.game-adoption-invitation,.game-pair-invitation,.game-reunion-button,.game-main>.game-first-care,.game-main>.game-first-care-resume,.game-main>.game-welcome,.game-main>.game-scene-caption,.game-home-camera-reset,.life-game-notice,.game-save-strip,.game-message'),doc.querySelector('.game-scene-controls-toggle'),doc.querySelector('.game-world-title'),doc.querySelector('.game-world-exit')]
      .filter(el=>el?.getClientRects().length&&view.getComputedStyle(el).visibility!=='hidden')
      .map(el=>el.getBoundingClientRect());
    obstacles.push(...sweeps);
    const safe={left,right,top:top+(bottom-top)*.60,bottom};
    let overflow=false;
    for(const button of ordered){
      const size=44;
      const preferred={width:size,height:size,left:plane.left+plane.width*parseFloat(button.style.getPropertyValue('--drop-x'))/100-size/2,top:plane.top+plane.height*parseFloat(button.style.getPropertyValue('--drop-y'))/100-size/2};
      const spot=firstCarePlacement(safe,preferred,obstacles,{margin:4,clearance:4});
      if(!spot){overflow=true;move(button,list);continue;}
      move(button,floor);
      button.style.left=`${spot.left-plane.left+size/2}px`;button.style.top=`${spot.top-plane.top+size/2}px`;
      obstacles.push({left:spot.left,top:spot.top,right:spot.left+size,bottom:spot.top+size});
    }
    inOrder(floor);inOrder(list);
    disclosure.hidden=!overflow;
    nav.toggleAttribute('data-drop-overflow',overflow);
    updateHomeMenuLabel(nav);
    if(focusedDrop&&focusedDrop.parentElement===floor)focusedDrop.focus({preventScroll:true});
    else if(focusedDrop)(nav.getClientRects().length?nav:doc.querySelector('.game-scene-controls-toggle'))?.focus({preventScroll:true});
  }
  function showGemReward(amount,origin,gold=0,pickup=false){
    if(pickup)root.querySelectorAll('.game-gem-reward[data-drop-reward]').forEach(node=>node.remove());
    if((!amount&&!gold)||!alive)return;
    const host=sheetOpen?root.querySelector('.game-bird-sheet'):(root.querySelector('.game-panel-overlay[open]')||root.querySelector('.game-app'));
    if(!host)return;
    const reward=root.ownerDocument.createElement('span');reward.className='game-gem-reward';if(pickup)reward.dataset.dropReward='';reward.setAttribute('role','status');reward.textContent=[amount?`✦ +${amount} Gems`:null,gold?`● +${gold} Gold`:null].filter(Boolean).join(" · ");
    const box=host.getBoundingClientRect();if(origin&&!sheetOpen){reward.style.left=`${Math.max(65,Math.min(box.width-65,origin.x-box.left))}px`;reward.style.top=`${Math.max(20,origin.y-box.top)}px`;}
    host.append(reward);setTimeout(()=>reward.remove(),1400);
  }
  async function collectGem(button){
    if(button.disabled)return;button.disabled=true;
    const responseGeneration=careGeneration,fromMenu=!!button.closest('.game-menu-drops');
    const expectedWorld=button.dataset.gemWorld,revision=Number(button.dataset.gemRevision),view=fieldViewRequest,rect=button.getBoundingClientRect();let feedback;
    const committed=await mutate(w=>{feedback=collectDropping(w,button.dataset.gemCollect,revision,Date.now());},'',()=>alive&&world.worldId===expectedWorld,{bump:false,advanceCurrent:false});
    if(committed&&feedback?.changed&&view===fieldViewRequest&&world.field.place==='home'){
      if(responseGeneration===careGeneration){startHomeResponse(feedback,{kind:'drop'});render();}
      showGemReward(feedback.gemAward,{x:rect.left+rect.width/2,y:rect.top},0,true);
      const menu=root.querySelector('.game-secondary-menu[open]');
      if(fromMenu&&menu){
        (menu.querySelector('.game-menu-drops[open]:not([hidden]) [data-gem-collect]')||menu.querySelector('.game-menu-close'))?.focus();
      }else{
        (root.querySelector('.game-droppings [data-gem-collect]')||root.querySelector('#game-nav-open[data-drop-overflow]')||root.querySelector('[data-game-care=clean]')||root.querySelector('#game-open-bird'))?.focus({preventScroll:true});
      }
    }
  }
  function bottomDock(){
    const home=world.field.place==='home';
    const icon=path=>`<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
    return `<nav class="game-bottom-dock" data-home-dock="${home}" aria-label="庭のあそび"><button data-game-panel="decorate" aria-pressed="${panel==='decorate'}">${icon('<path d="M5 12h22v15H5zM3 12l13-8 13 8M11 27v-9h10v9"/>')}<span>おかざり</span></button><button id="game-open-bird" data-game-open-bird${hasHomeOuting()?' aria-label="おにわの つづき"':''}>${icon('<path d="M24 10c-.2-3.3-2.5-5-5.5-5-3.7 0-6 3-6 6.5C9.5 13 7 16 6 19l-3 5 6-2c2 3 7 4 11 1 3-2 4.5-6 4-9m0-4 5 2-5 2zM12 24v4h-2m7-3v3h2"/><path d="M11 15c4-2 8 0 7 4-2 2-6 3-9 1"/><circle cx="20.5" cy="10" r="1" fill="currentColor" stroke="none"/>')}<span>${hasHomeOuting()?'つづき':'ふれあう'}</span></button><button data-game-panel="family" aria-pressed="${panel==='family'}">${icon('<circle cx="10" cy="9" r="4"/><circle cx="23" cy="9" r="4"/><path d="M10 13v5h13v-5M16 18v5"/><circle cx="16" cy="27" r="3"/>')}<span>家族</span></button><button id="game-nav-open" data-game-open-menu>${icon('<circle cx="8" cy="8" r="2"/><circle cx="16" cy="8" r="2"/><circle cx="24" cy="8" r="2"/><circle cx="8" cy="16" r="2"/><circle cx="16" cy="16" r="2"/><circle cx="24" cy="16" r="2"/><circle cx="8" cy="24" r="2"/><circle cx="16" cy="24" r="2"/><circle cx="24" cy="24" r="2"/>')}<span>メニュー</span></button></nav>`;
  }
  function roomGeometry(kind,forCamera=false){
    const win=root.ownerDocument.defaultView,width=win.innerWidth||390,ratio=kind==='tall'?.75:1.6;
    const viewportHeight=document.body.style.getPropertyValue('--game-viewport-height').trim();
    // The chrome uses 100dvh when unobscured. Never read that as 100 pixels.
    const pixelHeight=(world.field.place!=='home'&&!forCamera)||/^[0-9]+(?:\.[0-9]+)?px$/.test(viewportHeight)?Number.parseFloat(viewportHeight):0;
    const height=pixelHeight||win.innerHeight||844;
    const planeWidth=Math.max(width,height*(world.field.place==='friend'?1.6:ratio)),planeHeight=Math.max(height,width/(world.field.place==='friend'?1.6:ratio)),top=Math.max(height-planeHeight,Math.min(0,height*.7-planeHeight*.79));
    // A family nest must remain visible before selecting its eggs or chicks.
    // Share the actual camera crop with every viewport-relative scene actor.
    const nestCamera=world.field.place==='home'&&fieldBirds(world).some(b=>['egg','chick'].includes(b.stage));
    const centerCrop=(planeWidth-width)/2;
    // Reveal the opening, not the entire outer shell. Keep the approved
    // centered composition wherever the opening already fits.
    const left=nestCamera?Math.min(planeWidth-width,Math.max(centerCrop,planeWidth*.89-width+12)):centerCrop;
    const pan=left-centerCrop;
    // In tall tablet crops the wide-art mineral bowl crosses the revealed
    // entrance. Move only that bowl left; keep its size and mounting height.
    const bowlWidth=planeWidth*.09,bowlCenter=Math.max(centerCrop+bowlWidth/2+2,Math.min(planeWidth*.74,planeWidth-centerCrop-bowlWidth/2-2));
    const bowlShift=nestCamera&&kind==='wide'&&pan>0?Math.max(0,bowlCenter+bowlWidth/2-centerCrop-(planeWidth*.78-left)+12):0;
    return {width,height,planeWidth,planeHeight,top,left,pan,bowlShift};
  }
  function visibleFieldPositions(birds,kind,place,forCamera=false){
    if(place==='friend'){const cage=friendCage(world,world.field.hostId);if(cage)return friendCagePositions(birds,cage);}
    const g=roomGeometry(kind,forCamera),fraction=g.width/g.planeWidth,positions=fieldPositions(birds,kind,place,fraction);
    const projected=new Map([...positions].map(([id,p])=>[id,p.interactive?{...p,x:g.left/g.planeWidth+p.x*fraction,width:p.width*fraction}:p]));
    // Slide only a lone idle bird along the same floor. Preserve all
    // shared, feeding and bathing contacts, even in a narrow camera.
    const gap=place==='home'&&birds.length===1&&placedLeafGap();
    if(gap&&homeToyInterest(world,birds[0])){
      const bird=birds[0],p=projected.get(bird.id);
      const [,seat]=trialResponse(world,bird,'leaf',gap);
      if(p?.interactive)projected.set(bird.id,{...p,x:g.left/g.planeWidth+seat*fraction});
    }
    // Only the current rest can carry a reply into the room. A leaf
    // arrangement, other birds, care and family contacts take precedence.
    if(!gap&&place==='home'&&birds.length===1&&settledTap&&settledTap.states===toyLookStates()){
      const b=birds[0],p=projected.get(b.id);
      if(p?.interactive&&b.id===settledTap.birdId&&b.action.startedTick===settledTap.started&&homeToyInterest(world,b)){
        const x=.30+.23*settledTap.seat/(settledTap.spots-1);
        projected.set(b.id,{...p,x:g.left/g.planeWidth+x*fraction});
      }
    }
    // Keep a narrow nest camera's chicks/eggs clear of a neighboring perch.
    // Slide a whole horizontal perch row, never the calibrated nest contact or
    // a saved position. Keep its spacing, height and every other contact.
    if(place==='home'&&kind==='tall'&&!compactLayout?.matches&&birds.some(b=>['egg','chick'].includes(b.stage))){
      const box=p=>{
        const w=p.interactive?Math.max(44,p.width*g.planeWidth):p.width*g.planeWidth,h=w/.85;
        return {left:p.x*g.planeWidth-w*.54,right:p.x*g.planeWidth+w*.46,top:p.y*g.planeHeight-h*.975,bottom:p.y*g.planeHeight+h*.025};
      };
      const overlap=(a,b)=>Math.min(a.right,b.right)>Math.max(a.left,b.left)&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top);
      const young=[...projected.values()].filter(p=>!p.interactive).map(box),rows=new Map();
      for(const [id,p] of projected)if(p.interactive)rows.set(p.y,[...(rows.get(p.y)||[]),{id,p}]);
      for(const row of rows.values()){
        const rects=row.map(({p})=>box(p));
        let shift=0;
        for(const a of rects)for(const b of young)if(overlap(a,b))shift=Math.max(shift,a.right-b.left+2);
        if(!shift)continue;
        const moved=row.map(({id,p})=>({id,p:{...p,x:p.x-shift/g.planeWidth}}));
        const others=[...projected.entries()].filter(([id])=>!row.some(r=>r.id===id)).map(([,p])=>box(p));
        if(moved.every(({p})=>{const a=box(p);return a.left>=g.left+2&&a.right<=g.left+g.width-2&&!others.some(b=>overlap(a,b));})){
          for(const {id,p} of moved)projected.set(id,p);
        }
      }
    }
    return projected;
  }
  // Check the quiet room as well as the open controls. A large optional
  // card must not steal a bird's real tap area just because the hand is closed.
  let guideReading=false;
  function placeFirstCareGuide(main){
    const guide=main?.querySelector(':scope > :is(.game-first-care,.game-first-care-resume)');
    const open=document.body.dataset.sceneControls==='open';
    if(!guide||open)guideReading=false;
    if(!guide)return;
    homeAutonomy.resetActive();
    const active=guide.contains(document.activeElement)?document.activeElement:null,oldCompact=guide.hasAttribute('data-guide-compact');
    for(const key of ['top','bottom','left','right'])guide.style[key]='';
    guide.removeAttribute('data-guide-compact');guide.removeAttribute('data-guide-no-space');
    const compactButton=guide.querySelector('.game-first-care-focus');
    if(compactButton){
      compactButton.setAttribute('aria-label','おせわの あんない');
      if(compactButton.textContent!=='おせわの あんない')compactButton.textContent='おせわの あんない';
    }
    const frame=main.getBoundingClientRect(),style=getComputedStyle(guide);
    const inset=side=>Math.max(0,parseFloat(style.getPropertyValue('--guide-safe-'+side))||0);
    const safeFrame={left:frame.left+inset('left'),right:frame.right-inset('right'),top:frame.top+inset('top'),bottom:frame.bottom-inset('bottom')};
    const toggle=document.querySelector('.game-scene-controls-toggle');
    const restoreFocus=()=>{
      if(!active)return;
      const target=guide.hasAttribute('data-guide-no-space')?toggle:
        guide.hasAttribute('data-guide-compact')?compactButton:
        oldCompact?guide.querySelector('button:not(.game-first-care-focus)'):active;
      target?.focus({preventScroll:true});
    };
    const nodes=[...root.querySelectorAll('.game-room-bird,.game-home-role,.finch-cage-guest>span,.game-scene-toolbar,.game-garden-care,.game-bottom-dock,.game-field-nav,.game-field-bar,.game-main>.game-heading,.game-auto-gift,.game-adoption-invitation,.game-pair-invitation,.game-reunion-button,.game-home-camera-reset,.life-game-notice,.game-save-strip,.game-message'),toggle,document.querySelector('.game-world-title'),document.querySelector('.game-world-exit')].filter(Boolean);
    const obstacles=nodes.filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden').map(el=>el.getBoundingClientRect());
    if(root.ownerDocument.defaultView.performance.now()<homeNoticeSweepUntil)obstacles.push(...homeNoticeSweeps);
    const preferred=guide.getBoundingClientRect();
    // Preserve the familiar closed position if it is still clear. Explicit
    // reading may use the existing full card when no safe passive spot fits.
    const clear=!obstacles.some(b=>b.left<preferred.right&&b.right>preferred.left&&b.top<preferred.bottom&&b.bottom>preferred.top);
    if(!open&&clear&&preferred.left>=safeFrame.left&&preferred.right<=safeFrame.right&&preferred.top>=safeFrame.top&&preferred.bottom<=safeFrame.bottom){
      restoreFocus();
      return;
    }
    let position=firstCarePlacement(safeFrame,preferred,obstacles);
    if(!position&&guideReading&&guide.classList.contains('game-first-care')){
      restoreFocus();
      return;
    }
    if(!position&&guide.classList.contains('game-first-care')){
      guide.setAttribute('data-guide-compact','');
      position=firstCarePlacement(safeFrame,guide.getBoundingClientRect(),obstacles);
      // Keep the full accessible label, but use a short visible label when
      // a large type size cannot fit the long compact button either.
      if(!position&&compactButton){
        compactButton.textContent='おせわ';
        position=firstCarePlacement(safeFrame,guide.getBoundingClientRect(),obstacles);
      }
    }
    if(!position){guide.setAttribute('data-guide-no-space','');restoreFocus();return;}
    guide.style.left=`${position.left-frame.left}px`;guide.style.top=`${position.top-frame.top}px`;guide.style.right=guide.style.bottom='auto';
    restoreFocus();
  }
  function focusFirstCareGuide(){
    guideReading=true;
    document.dispatchEvent(new document.defaultView.CustomEvent('buncho-hide-play-choices'));
    placeSceneCaption();
    root.querySelector('.game-main > .game-first-care button:not(.game-first-care-focus)')?.focus({preventScroll:true});
  }
  function updateHomeMenuLabel(nav){
    if(!nav)return;
    const notices=nav.hasAttribute('data-notice-overflow'),drops=nav.hasAttribute('data-drop-overflow');
    const label=['メニュー',...(notices?['おしらせ']:[]),...(drops?['落としものを拾う']:[])];
    if(label.length>1)nav.setAttribute('aria-label',label.join('・'));else nav.removeAttribute('aria-label');
    const text=nav.querySelector('span');if(text)text.textContent=notices?'おしらせ':'メニュー';
  }
  function updateNoticeCue(main,overflow){
    const nav=main?.querySelector('#game-nav-open'),toggle=document.querySelector('.game-scene-controls-toggle');
    nav?.toggleAttribute('data-notice-overflow',overflow);updateHomeMenuLabel(nav);
    // The existing hand opens the normal controls. A small envelope within
    // its own touch area points to the menu only when the room has no space.
    if(toggle){
      const suffix=' · メニューにおしらせ';
      const label=toggle.getAttribute('aria-label')||'';
      const base=label.endsWith(suffix)?label.slice(0,-suffix.length):label;
      const show=overflow&&document.body.dataset.sceneControls==='closed';
      if(base)toggle.setAttribute('aria-label',base+(show?suffix:''));
    }
  }
  // Move the same native invitation/gift button, with its current token and
  // label, to the existing menu if there is no bird-safe place for it.
  function placeHomeNotices(main){
    if(!main)return;
    const menu=main.querySelector('.game-secondary-menu'),list=menu?.querySelector('.game-menu-notices');
    if(!list)return;
    const notices=[...main.querySelectorAll(':scope > :is([data-adoption-open],.game-auto-gift),.game-menu-notices > :is([data-adoption-open],.game-auto-gift)')]
      .sort((a,b)=>Number(b.hasAttribute('data-auto-gift'))-Number(a.hasAttribute('data-auto-gift')));
    const view=main.ownerDocument.defaultView,focus=main.ownerDocument.activeElement,focused=notices.includes(focus)?focus:null;
    const mobile=!!view.matchMedia?.('(max-width:600px), (max-width:900px) and (max-height:500px)').matches&&!!main.querySelector('.game-room[data-field="home"]');
    const reset=n=>{
      for(const key of ['top','bottom','left','right'])n.style[key]='';
      n.removeAttribute('data-notice-compact');
    };
    const move=(n,parent)=>{if(n.parentElement!==parent)parent.append(n);};
    const finish=()=>{
      list.hidden=!list.children.length;updateNoticeCue(main,!list.hidden);
      if(focused){
        if(focused.parentElement===main||menu.open)focused.focus({preventScroll:true});
        else(document.body.dataset.sceneControls==='open'?main.querySelector('#game-nav-open'):document.querySelector('.game-scene-controls-toggle'))?.focus({preventScroll:true});
      }
    };
    if(!notices.length){finish();return;}
    // During an explicit menu visit use the same calm, readable rows even for
    // notices which normally fit in the room. Keep their scroll/focus stable.
    if(mobile&&menu.open){for(const n of notices){reset(n);move(n,list);}finish();return;}
    const anchor=main.querySelector(':scope > .game-welcome,:scope > .game-message');
    for(const n of notices){
      reset(n);
      if(n.parentElement!==main)main.insertBefore(n,n.hasAttribute('data-auto-gift')?main.querySelector(':scope > [data-adoption-open]')||anchor:anchor);
    }
    if(!mobile){finish();return;}
    homeAutonomy.resetActive();
    const frame=main.getBoundingClientRect();
    if(!frame.width||!frame.height){finish();return;}
    const css=view.getComputedStyle(main),inset=side=>Math.max(0,parseFloat(css.getPropertyValue('--notice-safe-'+side))||0);
    const safe={left:Math.max(0,frame.left)+inset('left'),right:Math.min(view.innerWidth,frame.right)-inset('right'),top:Math.max(0,frame.top)+inset('top'),bottom:Math.min(view.innerHeight,frame.bottom)-inset('bottom')};
    const visible=e=>e?.getClientRects().length&&view.getComputedStyle(e).visibility!=='hidden';
    const obstacles=[...main.querySelectorAll('.game-room-bird,.game-home-role,.finch-cage-guest>span,.game-scene-toolbar,.game-garden-care,.game-bottom-dock,.game-field-nav,.game-field-bar,.game-main>.game-heading,.game-reunion-button,.game-pair-invitation,.game-main>.game-first-care,.game-main>.game-first-care-resume,.game-home-camera-reset,.life-game-notice,.game-save-strip,.game-message'),document.querySelector('.game-scene-controls-toggle'),document.querySelector('.game-world-title'),document.querySelector('.game-world-exit')].filter(visible).map(e=>e.getBoundingClientRect());
    if(view.performance.now()<homeNoticeSweepUntil)obstacles.push(...homeNoticeSweeps);
    for(const n of notices.filter(visible)){
      let spot=firstCarePlacement(safe,n.getBoundingClientRect(),obstacles,{margin:8,clearance:4});
      if(!spot){n.setAttribute('data-notice-compact','');spot=firstCarePlacement(safe,n.getBoundingClientRect(),obstacles,{margin:8,clearance:4});}
      if(!spot){reset(n);move(n,list);continue;}
      n.style.left=(spot.left-frame.left)+'px';n.style.top=(spot.top-frame.top)+'px';n.style.right=n.style.bottom='auto';
      obstacles.push(n.getBoundingClientRect());
    }
    finish();
  }
  // Keep the caption in a free viewport band, including crowded perch rows.
  function placeSceneCaption(){placeSceneText();placeGemDrops();}
  // At enlarged text sizes the destinations use the full bottom rail.
  // Keep the existing watch and pause buttons in the nearest free slots,
  // never on a bird, its name, or another native control.
  function placeReadableRailControls(main){
    const toggle=document.querySelector('.game-scene-controls-toggle'),heading=main?.querySelector(':scope > .game-heading');
    const sides=[toggle,heading].filter(Boolean);
    for(const e of sides)for(const key of ['top','left','bottom','right'])e.style.removeProperty('--readable-rail-'+key);
    const view=main?.ownerDocument.defaultView;
    if(!view||panel!=='garden'||document.body.dataset.sceneControls!=='open'||
       !main.querySelector('.game-room[data-field="home"][data-portrait-packing^="rail"]')||
       parseFloat(view.getComputedStyle(document.documentElement).fontSize)<=16)return;
    const frame=main.getBoundingClientRect(),css=view.getComputedStyle(main);
    const inset=side=>Math.max(0,parseFloat(css.getPropertyValue('--notice-safe-'+side))||0);
    const safe={left:Math.max(0,frame.left)+inset('left'),right:Math.min(view.innerWidth,frame.right)-inset('right'),top:Math.max(0,frame.top)+inset('top'),bottom:Math.min(view.innerHeight,frame.bottom)-inset('bottom')};
    const visible=e=>e?.getClientRects().length&&view.getComputedStyle(e).visibility!=='hidden';
    const blocks=[...main.querySelectorAll('.game-room-bird,.game-home-role,.finch-cage-guest>span,.game-scene-toolbar,.game-garden-care,.game-bottom-dock,.game-field-nav,.game-field-bar,.game-reunion-button,.game-pair-invitation,.game-home-camera-reset,.life-game-notice,.game-save-strip'),document.querySelector('.game-world-title'),document.querySelector('.game-world-exit')].filter(visible).map(e=>e.getBoundingClientRect());
    if(view.performance.now()<homeNoticeSweepUntil)blocks.push(...homeNoticeSweeps);
    const active=sides.filter(visible);
    for(const e of active){
      const box=e.getBoundingClientRect();
      const obstacles=[...blocks,...active.filter(other=>other!==e).map(other=>other.getBoundingClientRect())];
      // Preserve the preferred position when it already has a clear target.
      if(!obstacles.some(r=>r.right>box.left&&r.left<box.right&&r.bottom>box.top&&r.top<box.bottom))continue;
      const spot=firstCarePlacement(safe,box,obstacles,{margin:4,clearance:3});
      if(!spot)continue;
      const origin=e===toggle?{left:0,top:0}:frame;
      e.style.setProperty('--readable-rail-top',(spot.top-origin.top)+'px');
      e.style.setProperty('--readable-rail-left',(spot.left-origin.left)+'px');
      e.style.setProperty('--readable-rail-bottom','auto');
      e.style.setProperty('--readable-rail-right','auto');
    }
  }
  function placeSceneText(){
    if(!alive)return;
    const main=root.querySelector('.game-main');
    placeReadableRailControls(main);
    if(panel!=='garden'){updateNoticeCue(main,false);return;}
    const caption=root.querySelector('.game-main>.game-scene-caption');
    placeHomeNotices(main);
    placeFirstCareGuide(main);
    const note=main?.querySelector(':scope > .game-welcome');
    if(note){homeAutonomy.resetActive();placeWelcomeNote(main,note);return;}
    if(!caption||!main)return;
    placeSpeechBubble(main,caption);
  }
  function placeSpeechBubble(main,caption){
    caption.style.visibility='';
    caption.style.top='';caption.style.bottom='';
    const box=caption.getBoundingClientRect(),frame=main.getBoundingClientRect();
    if(!box.width||!box.height||!frame.height)return;
    const obstacles=[...root.querySelectorAll('.game-room-bird,.game-home-role,.finch-cage-guest>span,.game-scene-toolbar,.game-garden-care,.game-bottom-dock,.game-field-nav,.game-field-bar,.game-main>.game-heading,.game-auto-gift,.game-adoption-invitation,.game-main>.game-first-care,.game-main>.game-first-care-resume'),document.querySelector('.game-scene-controls-toggle'),document.querySelector('.game-world-title')].filter(Boolean);
    if(world.field.place==='home'){
      // Account for the pointed tail, including when only the label grew.
      const rects=obstacles.filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden').map(el=>el.getBoundingClientRect());
      const top=captionClearance({frame,caption:box,obstacles:rects});
      if(top!==null){
        caption.style.top=`${top-frame.top}px`;caption.style.bottom='auto';
        return;
      }
      // Preserve the familiar layout if it clears both controls even where
      // the rest of the room leaves no full band.
      const controls=[main.querySelector('.game-field-nav button[data-game-panel="outdoors"]'),document.querySelector('.game-scene-controls-toggle')];
      if(controls.some(el=>{
        if(!el?.getClientRects().length||getComputedStyle(el).visibility==='hidden')return false;
        const r=el.getBoundingClientRect();
        return r.left<box.right+4&&r.right>box.left-4&&r.top<box.bottom+13&&r.bottom>box.top-4;
      })){caption.style.visibility='hidden';return;}
      return;
    }
    let gaps=[[frame.top+8,frame.bottom-8]];
    for(const node of obstacles){
      if(!node.getClientRects().length||getComputedStyle(node).visibility==='hidden')continue;
      const r=node.getBoundingClientRect();if(r.right<=box.left||r.left>=box.right)continue;
      const top=r.top-4,bottom=r.bottom+4;
      gaps=gaps.flatMap(([a,b])=>bottom<=a||top>=b?[[a,b]]:[[a,Math.max(a,top)],[Math.min(b,bottom),b]]);
    }
    const choices=gaps.filter(([a,b])=>b-a>=box.height).map(([a,b])=>Math.max(a,Math.min(box.top,b-box.height)));
    if(!choices.length)return;
    const top=choices.reduce((a,b)=>Math.abs(a-box.top)<=Math.abs(b-box.top)?a:b);
    caption.style.top=`${top-frame.top}px`;caption.style.bottom='auto';
  }
  // A return letter is optional: the full note stays in a free band, or
  // becomes a small read/dismiss surface. Only an explicit read expands it.
  function placeWelcomeNote(main,note){
    const frame=main.getBoundingClientRect();
    if(!frame.width||!frame.height)return;
    const prevFocus=note.contains(document.activeElement)?document.activeElement.id:null;
    for(const key of ['top','bottom','left','right'])note.style[key]='';
    for(const attr of ['data-welcome-compact','data-welcome-peek-only','data-welcome-title-yield','data-welcome-no-space'])note.removeAttribute(attr);
    const reading=welcomeReadingKey===note.dataset.welcomeView||!!note.querySelector('.game-away-fold[open]');
    note.toggleAttribute('data-welcome-reading',reading);
    if(reading){note.removeAttribute('data-upper');return;}
    const room=main.querySelector('.game-room[data-field="home"]'),bird=room?.querySelector('button.game-room-bird.is-selected')||room?.querySelector('button.game-room-bird');
    const perch=bird?.getBoundingClientRect();
    const high=perch&&frame.height>440&&perch.top-frame.top>frame.height*.51&&!main.querySelector('.game-save-strip');
    note.toggleAttribute('data-upper',!!high);
    const title=document.querySelector('.game-world-title');
    if(high){
      let top=68;
      for(const el of [...main.querySelectorAll('.game-auto-gift,.game-adoption-invitation,.game-pair-invitation,.game-first-care-resume'),title]){
        if(el?.getClientRects().length)top=Math.max(top,el.getBoundingClientRect().bottom-frame.top+10);
      }
      note.style.setProperty('--letter-top',Math.ceil(top)+'px');
      note.style.setProperty('--perch-edge',Math.floor(perch.top-frame.top)+'px');
    }
    const style=getComputedStyle(note),inset=side=>Math.max(0,parseFloat(style.getPropertyValue('--letter-safe-'+side))||0);
    const safe={left:frame.left+inset('left'),right:frame.right-inset('right'),top:frame.top+inset('top'),bottom:frame.bottom-inset('bottom')};
    const nodes=[...main.querySelectorAll('.game-room-bird,.game-home-role,.finch-cage-guest>span,.game-scene-toolbar,.game-bottom-dock,.game-field-nav,.game-field-bar,.game-main>.game-heading,.life-game-notice,.game-auto-gift,.game-adoption-invitation,.game-pair-invitation,.game-reunion-button,.game-home-camera-reset,.game-save-strip,.game-message'),document.querySelector('.game-scene-controls-toggle'),document.querySelector('.game-world-exit')].filter(Boolean);
    const bounds=el=>el?.getClientRects().length&&getComputedStyle(el).visibility!=='hidden'?el.getBoundingClientRect():null;
    const obstacles=nodes.map(bounds).filter(Boolean),logo=bounds(title);
    const find=(keepLogo=true)=>firstCarePlacement(safe,note.getBoundingClientRect(),logo&&keepLogo?[...obstacles,logo]:obstacles,{margin:4,clearance:4});
    const position=spot=>{note.style.left=`${spot.left-frame.left}px`;note.style.top=`${spot.top-frame.top}px`;note.style.right=note.style.bottom='auto';};
    let spot=note.scrollHeight<=note.clientHeight+1?find():null;
    if(spot){position(spot);if(prevFocus==='game-welcome-read')note.querySelector('#game-welcome-close')?.focus({preventScroll:true});return;}
    note.setAttribute('data-welcome-compact','');
    spot=find();
    if(!spot){note.setAttribute('data-welcome-peek-only','');spot=find();}
    if(!spot&&logo){spot=find(false);if(spot)note.setAttribute('data-welcome-title-yield','');}
    if(spot){position(spot);if(prevFocus==='game-welcome-close'&&note.hasAttribute('data-welcome-peek-only'))note.querySelector('#game-welcome-read')?.focus({preventScroll:true});return;}
    // No extra control may cover a bird or another route. The existing
    // menu can carry the same unread letter on the most crowded screens.
    note.setAttribute('data-welcome-no-space','');
    if(prevFocus)(document.body.dataset.sceneControls==='open'?root.querySelector('#game-nav-open'):document.querySelector('.game-scene-controls-toggle'))?.focus({preventScroll:true});
  }
  function readWelcome(){
    const note=root.querySelector('.game-main>.game-welcome');
    if(!note)return;
    const menu=root.querySelector('.game-secondary-menu');if(menu)menu.open=false;
    welcomeReadingKey=note.dataset.welcomeView;placeSceneCaption();
    note.querySelector('#game-welcome-title')?.focus({preventScroll:true});
  }
  function visitWelcomeBird(button){
    if(busy||fieldPending||error||sheetOpen||document.hidden||document.body.dataset.gameViewBlocked||endingPlayer?.active())return;
    const note=button.closest('.game-main>.game-welcome'),key=welcomeViewKey();
    if(!key||note?.dataset.welcomeView!==key)return;
    const bird=welcomeResident(returnMemory(world,Date.now()));
    if(!bird||bird.id!==button.dataset.welcomeBird)return;
    welcomeReadingKey=key;
    openBirdSheet(bird.id,key);
  }
  function toggleWelcomeReports(ev){
    if(alive&&root.contains(ev.target)&&ev.target.matches?.('.game-away-fold')&&ev.target.closest('.game-welcome'))placeSceneCaption();
  }
  function sceneCaption(){
    if(!sheetOpen&&friendVisitPair())return '';
    const active=fieldBirds(world),current=active.find(b=>b.id===selected)||active[0];
    const related=current&&world.events.slice(-8).reverse().find(e=>e.ids.includes(current.id)&&world.tick-e.tick<2&&['play','bath','declined','pair','reconcile'].includes(e.kind));
    const water=waterReturnFor(current);
    const selectedSpeech=related?(related.kind==='declined'?'またあとでね':related.kind==='pair'?'これからも一緒':'いっしょに♪'):'';
    return `${current?`<div class="game-scene-caption" aria-hidden="true"><strong>${escape(current.name)}</strong><span>${water?waterReturnLine(water):current.stage==='egg'?'巣で育っているよ':ACTIONS[current.action.kind]}</span>${selectedSpeech?`<span class="game-bubble">${selectedSpeech}</span>`:''}</div>`:''}`;
  }
  function garden(preserveSelection=false) {
    const active=fieldBirds(world);

    // Returning from a visitor/departed profile must not show a different bird
    // in the picker, scene caption and compact profile.
    if(!preserveSelection&&!active.some(b=>b.id===selected)&&active.length){cancelCareEffects();selected=active[0].id;}
    const current=active.find(b=>b.id===selected)||active[0];
    const friendPlay=renderFriendVisitPlay();
    const atmosphere=homeAtmosphere(world,{selectedId:selected,panel,error:!!error,memory:store.mode==='memory',ending:!!endingPlayer?.active(),hidden:document.hidden,motion:poseEnabled()});
    const cage=world.field.place==='friend'?friendCage(world,world.field.hostId):null,scene=cameraScene(cage);
    const camera=roomGeometry((root.ownerDocument.defaultView.innerWidth||390)<=600?'tall':'wide',!!scene);
    // A rotation can remove the horizontal crop. Discard the old home pan
    // then, so returning to a narrow viewport opens on the occupied nest.
    if(homePanWorld!==scene||(world.field.place==='home'&&camera.planeWidth-camera.width<=1)){homePan=null;homePanWorld=scene;}
    const homeDelta=scene?homeCropOffset(camera,homePan)-camera.left:0;
    const hasNestlings=world.field.place==='home'&&active.some(b=>['egg','chick'].includes(b.stage));
    // Compact mode may simplify adult perches, but must not hide newborns.
    const shown=compactLayout?.matches?active.filter(b=>b.id===current?.id||(hasNestlings&&['egg','chick'].includes(b.stage))):active;
    const cageGuests=world.field.place==='home'?encounterCageActors(world):[],actors=[...shown,...cageGuests];
    const tightFamily=world.field.place==='home'&&!!compactLayout?.matches&&(hasNestlings||cageGuests.length>0)&&
      camera.width>=320&&camera.width<=600&&camera.height>=230&&camera.height<=340&&camera.width>camera.height&&
      !!globalThis.matchMedia?.('(min-width:320px) and (max-width:600px) and (min-height:230px) and (max-height:340px) and (orientation:landscape)').matches;
    // The short portrait has space for controls on the floor, unless a
    // third adult row occupies it. On the narrow boundary split the rails.
    const shortPortrait=world.field.place==='home'&&!!globalThis.matchMedia?.('(min-width:320px) and (max-width:600px) and (min-height:501px) and (max-height:560px) and (orientation:portrait), (min-width:401px) and (max-width:600px) and (min-height:561px) and (max-height:850px) and (min-aspect-ratio:13/20) and (orientation:portrait)').matches;
    const matureCount=actors.filter(actor=>!['egg','chick'].includes(actor.stage)).length;
    const crowdedPortrait=matureCount>8;
    // A single bird uses the real lower tray even before the first care.
    // Keep that contact unobstructed by the short portrait's floor controls.
    // Reuse the existing fixed rail layout; do not move the bird or save.
    const bathFloor=world.field.place==='home'&&!compactLayout?.matches&&!hasNestlings&&!cageGuests.length&&matureCount>=1&&matureCount<=5;
    // A nest appearing beside the only grown bird must not move the hand
    // or change that bird's already clear contact.
    const singleNestFloor=world.field.place==='home'&&!compactLayout?.matches&&hasNestlings&&!cageGuests.length&&matureCount===1;
    const firstFloor=shortPortrait&&(bathFloor||singleNestFloor)&&matureCount===1;
    // Reserve the water tray even before a bath starts. Keep the one-bird
    // entry layout and leave controls anchored throughout the activity.
    const portraitControls=shortPortrait&&!firstFloor?(!crowdedPortrait&&!bathFloor?'floor':globalThis.matchMedia?.('(max-width:400px) and (max-height:550px)').matches?'split':camera.width>400&&!bathFloor?'dense':'normal'):'normal';
    const positions=visibleFieldPositions(actors,'wide',world.field.place,!!scene),mobilePositions=visibleFieldPositions(actors,'tall',world.field.place,!!scene);
    // In a broad short room, keep the existing three physical contacts and
    // fit mature birds between the header, the occupied nest and two low rails.
    // Legacy large families can bring six guests; distribute them over the
    // same three contacts, with the longer species labels above the floor.
    if(portraitControls==='dense'){
      const g=roomGeometry('tall',!!scene),map=mobilePositions,perched=actors.filter(a=>map.get(a.id)?.interactive);
      const guests=perched.filter(a=>cageGuests.includes(a)),residents=perched.filter(a=>!cageGuests.includes(a));
      const sorted=[...guests,...residents],count=sorted.length;
      const first=count<=12?4:Math.ceil(count/3),second=count<=12?4:Math.ceil((count-first)/2);
      const rows=packedSocialRows([sorted.slice(0,first),sorted.slice(first,first+second),sorted.slice(first+second)],new Set(guests.map(guest=>guest.id)));
      const feet=[.371,.552,.79];
      rows.forEach((row,index)=>{
        const left=index===2?.11:.10,right=index===2?.77:index===1?(hasNestlings?.72:.80):.90;
        const cell=(right-left)*g.width/row.length;
        const foot=g.top+feet[index]*g.planeHeight;
        // Japanese species names can use four lines in a narrow cell,
        // depending on the system font. Reserve their full 52px band before
        // sizing the next row's art; keep every native target at least 44px.
        const aboveHasGuests=index>0&&rows[index-1].some(actor=>guests.includes(actor));
        const separation=index>0?(feet[index]-feet[index-1])*g.planeHeight:0;
        const verticalLimit=index===0?(foot-49)*.85:aboveHasGuests?(separation-52)*.85+4:62;
        const size=Math.max(45,Math.min(62,cell-5,verticalLimit));
        row.forEach((actor,i)=>{
          const x=count<=12?[[.20,.40,.60,.78],[.22,.39,.56,hasNestlings?.68:.73],[.21,.40,.59,.76]][index][i]:left+(right-left)*(i+.5)/row.length;
          map.set(actor.id,{...map.get(actor.id),x:(g.left+x*g.width)/g.planeWidth,y:feet[index],width:size/g.planeWidth});
        });
      });
    }
    // Large families on a regular portrait used four rows, including a
    // row passing through the nest. Keep the two calibrated perches and
    // floor; reserve the actual projected nest before sizing the middle row.
    const regularPortrait=portraitControls==='normal'&&world.field.place==='home'&&
      !!globalThis.matchMedia?.('(min-width:320px) and (max-width:900px) and (min-height:551px) and (orientation:portrait)').matches;
    const nestPacking=regularPortrait&&hasNestlings&&matureCount>12;
    // Keep the same low rail on crowded narrow phones and packed nest
    // phones, rather than shifting a button back into a bird at a height
    // boundary. Tall screens may keep the spacious header and caption.
    const railPacking=firstFloor||regularPortrait&&((camera.width<=400&&(crowdedPortrait||bathFloor||singleNestFloor))||(camera.width<=600&&(nestPacking||bathFloor&&shortPortrait)));
    const shortRail=railPacking&&camera.height<=740;
    // The legacy maximum can cover the occupied nest on the short split
    // screen. Keep the split header, but give all birds three clear rows
    // and put the rest of the controls below the floor.
    const microPacking=portraitControls==='split'&&matureCount>12;
    const portraitPacking=microPacking?'micro':railPacking?(shortRail?'rail-short':'rail'):nestPacking?'nest':'normal';
    if(portraitPacking!=='normal'&&!bathFloor&&!singleNestFloor)for(const [kind,map] of [['wide',positions],['tall',mobilePositions]]){
      const g=roomGeometry(kind,!!scene),perched=actors.filter(a=>map.get(a.id)?.interactive);
      const guests=perched.filter(a=>cageGuests.includes(a)),residents=perched.filter(a=>!cageGuests.includes(a));
      // The widest row receives long species names first. This is purely
      // visual; no saved ID, roster, random sequence or guest order changes.
      if(microPacking)guests.sort((a,b)=>b.entry.name.length-a.entry.name.length);
      const sorted=[...guests,...residents];
      const first=microPacking?4:sorted.length<=12?4:5,
        second=microPacking?(hasNestlings?Math.max(4,sorted.length-first-6):Math.ceil((sorted.length-first)/2)):sorted.length<=12?Math.min(4,sorted.length-first):hasNestlings?4:5;
      const rows=packedSocialRows([sorted.slice(0,first),sorted.slice(first,first+second),sorted.slice(first+second)],new Set(guests.map(guest=>guest.id)),{minAdjacentRowSize:3});
      const feet=kind==='tall'?[.371,.552,.79]:[.379,.581,.79];
      // The front of the floor mat stays visible above the two low rails.
      // Lift the contact only within the existing floor, not the nest.
      if(microPacking)feet[2]=Math.min(feet[2],(g.height-136-g.top)/g.planeHeight);
      const nestLeft=Math.min(g.width,...[...map.values()].filter(p=>!p.interactive).map(p=>(p.x-p.width*.54)*g.planeWidth-g.left));
      rows.forEach((row,index)=>{
        if(!row.length)return;
        const left=.025,right=index===1&&hasNestlings?Math.min(microPacking?.84:.74,(nestLeft-5)/g.width):.975;
        const cell=(right-left)*g.width/row.length;
        const separation=index>0?(feet[index]-feet[index-1])*g.planeHeight:0;
        const aboveHasGuests=index>0&&rows[index-1].some(a=>guests.includes(a));
        // The native family name honors text zoom (24px at a 32px
        // root). Reserve its line and padding before the next contact.
        const verticalLimit=index===0&&microPacking?(g.top+feet[index]*g.planeHeight-100)*.85:index===0&&shortRail?(g.top+feet[index]*g.planeHeight-154)*.9:index>0?(separation-(aboveHasGuests?(microPacking?40:52):32))*.85+4:68;
        const size=Math.max(45,Math.min(68,cell-5,verticalLimit));
        row.forEach((actor,i)=>{
          const x=left+(right-left)*(i+.5)/row.length;
          map.set(actor.id,{...map.get(actor.id),x:(g.left+x*g.width)/g.planeWidth,y:feet[index],width:size/g.planeWidth});
        });
      });
    }
    // Short screens crop the upper perches. Keep the selected family bird and
    // its invited guests together on the existing lower, visible floor contacts.
    if(compactLayout?.matches&&cageGuests.length)for(const [kind,map] of [['wide',positions],['tall',mobilePositions]]){
      const geometry=roomGeometry(kind),fraction=geometry.width/geometry.planeWidth;
      if(tightFamily){
        // At most seven mature actors share the actually visible part of the
        // stage. Reserve the occupied nest's upper-right corner on two rows.
        const perched=actors.filter(actor=>map.get(actor.id)?.interactive);
        const oneRow=geometry.width>=480||perched.length<=4;
        const firstCount=oneRow?perched.length:Math.min(hasNestlings?3:4,perched.length);
        const rows=oneRow?[perched]:[perched.slice(0,firstCount),perched.slice(firstCount)];
        rows.forEach((row,index)=>row.forEach((actor,i)=>{
          const xArea=!oneRow&&hasNestlings&&index===0?.75:1;
          const x=xArea*(i+.5)/row.length;
          const foot=oneRow?geometry.height*.68:index===0?Math.max(90,geometry.height*.40-2):Math.min(geometry.height*.70,geometry.height-71);
          map.set(actor.id,{...map.get(actor.id),x:geometry.left/geometry.planeWidth+x*fraction,y:(foot-geometry.top)/geometry.planeHeight});
        }));
      }else if(cageGuests.length<=2){
        const household=visibleFieldPositions(shown,kind,world.field.place);
        for(const b of shown)if(household.get(b.id)?.interactive)map.set(b.id,{...household.get(b.id),x:geometry.left/geometry.planeWidth+.5*fraction});
        cageGuests.forEach((guest,i)=>{const x=cageGuests.length===1?.75:i===0?.25:.75;map.set(guest.id,{...map.get(guest.id),x:geometry.left/geometry.planeWidth+x*fraction,y:.79});});
      }else{
        const perched=actors.filter(actor=>map.get(actor.id)?.interactive),columns=geometry.width>600?perched.length:4,rows=Math.ceil(perched.length/columns);
        perched.forEach((actor,i)=>{const row=Math.floor(i/columns),count=Math.min(columns,perched.length-row*columns),x=(i%columns+1)/(count+1),foot=rows===1?geometry.height*(geometry.width<=600&&geometry.height<=280 ? .57 : .68):geometry.height*.46+row*Math.max(90,geometry.height*.23);map.set(actor.id,{...map.get(actor.id),x:geometry.left/geometry.planeWidth+x*fraction,y:(Math.min(geometry.height-26,foot)-geometry.top)/geometry.planeHeight});});
      }
    }
    // The sole adult's meal belongs to the equipped feeder, not the mat.
    // Match the existing SVG's vessel rim after its tier/form transforms.
    // Use one physical dining place in a small household, prioritizing the
    // most recent real meal. Nestlings keep their woven-nest contacts;
    // larger families and guests keep their approved layout. Never create
    // a second saved feeder or meal.
    const matureForMeal=b=>['adult','juvenile'].includes(b.stage)&&b.home==='resident';
    const eating=actors.filter(b=>matureForMeal(b)&&b.action.kind==='eat');
    if(world.field.place==='home'&&!compactLayout?.matches&&matureCount<=5&&!cageGuests.length&&actors.every(b=>matureForMeal(b)||b.home==='resident'&&['egg','chick'].includes(b.stage))&&eating.length){
      const newestTick=Math.max(...eating.map(b=>b.action.startedTick));
      const latestMeal=world.events.slice().reverse().find(e=>e.kind==='user-feed'&&e.tick===newestTick&&eating.some(b=>b.action.startedTick===newestTick&&e.ids.includes(b.id)));
      const bird=eating.find(b=>b.action.startedTick===newestTick&&latestMeal?.ids.includes(b.id))||eating.find(b=>b.action.startedTick===newestTick);
      const item=world.decor.inventory.find(i=>i.id===world.decor.equipped.feed);
      const safeInset=Math.max(0,Number.parseFloat(root.ownerDocument.defaultView.getComputedStyle(root.querySelector('.game-main')||root).getPropertyValue('--notice-safe-top'))||0);
      if(item)for(const [kind,map] of [['wide',positions],['tall',mobilePositions]]){
        const g=roomGeometry(kind,!!scene),pos=map.get(bird.id),tall=kind==='tall';
        const form=furnitureFormIndex(itemColor(item).hex),tier=DECOR_TIERS.findIndex(t=>t.id===item.tier)+1;
        const width=g.planeWidth*(tall?.14:.12),centerCrop=(g.planeWidth-g.width)/2,unit=width/200;
        const cx=Math.max(centerCrop+width/2+2,Math.min(g.planeWidth*(tall?.26:.25),g.planeWidth-centerCrop-width/2-2))+g.pan;
        // Right-hand rim of the original double bowl is a real food surface.
        const [bowlX,bowlY,rx,ry]=[[100,91,65,18.85],[100,90,58,15.84],[100,104,71,18.96],[100,89,58,15.84],[100,126,71,18.96],[100,76,60,17.4],[137,94.42,40.92,11.87],[100,65,39,11.28]][form];
        // Keep the visible bird proportional to the vessel, independently
        // of the readable native name and tap target on the narrow bowls.
        const artSize=Math.max(40,Math.min(pos.width*g.planeWidth,rx*unit*2.8));
        let size=Math.max(56,artSize);
        const adultRimFraction=Math.max(.55,Math.min(.85,artSize/(rx*unit)*.40-.60));
        // Native young-bird peck frames face right. Use the opposite rim or
        // the nearest visible part of that same rim when the crop is narrow.
        const minRimFraction=(g.left+size*SPRITE_CONTACT.x+2-cx-(bowlX-100)*unit)/(rx*unit);
        const rimFraction=bird.stage==='juvenile'?Math.max(-adultRimFraction,minRimFraction):adultRimFraction;
        if(Math.abs(rimFraction)>.95)continue;
        const rimX=bowlX+rx*rimFraction,rimY=bowlY+ry*Math.sqrt(1-rimFraction**2);
        const y=(tier===2?rimY*.88+6:rimY);
        const x=cx+(rimX-100)*unit,footY=(tall?.49:.50)+(y-170*.94)*unit/g.planeHeight;
        // Do not put the bird underneath the open navigation/picker in a
        // short crop. Keep a single stable choice with the controls open or
        // closed. If the readable minimum cannot fit, retain the old contact.
        const sparseSplit=portraitControls==='split'&&portraitPacking==='normal';
        const floorControls=portraitControls==='floor';
        const headerBottom=(sparseSplit||floorControls?100:portraitPacking==='rail-short'?154:202)+safeInset;
        const headerLeft=Math.max(12,(g.width-600)/2);
        if(x-g.left+size*(1-SPRITE_CONTACT.x)>headerLeft-2){
          size=Math.min(size,(g.top+footY*g.planeHeight-headerBottom)*.85/SPRITE_CONTACT.y);
        }
        if(size>=56&&x-g.left-size*SPRITE_CONTACT.x>=1&&x-g.left+size*(1-SPRITE_CONTACT.x)<=g.width-1){
          const contact={...pos,id:'home-meal-contact',x:x/g.planeWidth,y:footY,width:size/g.planeWidth,mealScale:Math.min(1,artSize/size)};
          // Reserve the space below the dish for this bird's name even
          // when its siblings are on neighbouring branches.
          if(photoVersion([item.id],0)>=10)contact.dishClearance=Math.max(2,(180-y)*unit+2);
          if(actors.length===1){map.set(bird.id,contact);continue;}
          // Keep the genuine dining contact, including its zoomed name, clear
          // of every other bird. Use vacated/unused physical contacts for
          // ordinary displaced birds; never break a bath/play pair.
          const bounds=p=>{
            // Nestlings have no 44px button or visible name badge. Reserve
            // their real sprite and a margin, not a fictitious adult label.
            const w=p.interactive?Math.max(46,p.width*g.planeWidth):p.width*g.planeWidth,h=w/.85,fx=p.x*g.planeWidth-g.left,fy=p.y*g.planeHeight+g.top;
            return {left:fx-w*.54-4,right:fx+w*.46+4,top:fy-h*.975-2,bottom:fy+h*.025+(p.interactive?33+(p.dishClearance||0):4)};
          };
          const overlap=(a,b)=>Math.min(a.right,b.right)>Math.max(a.left,b.left)&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top);
          const chosen=bounds(contact),others=actors.filter(a=>a.id!==bird.id);
          const occupied=others.filter(a=>overlap(chosen,bounds(map.get(a.id))));
          if(!occupied.length){map.set(bird.id,contact);continue;}
          const movableForMeal=a=>matureForMeal(a)&&!['bath','play'].includes(a.action.kind);
          if(occupied.some(a=>!movableForMeal(a)))continue;
          const fraction=g.width/g.planeWidth,headerRight=Math.min(g.width-12,(g.width+600)/2);
          const seats=[pos,...[.20,.40,.60,.78].map((xx,i)=>({id:'field-contact-'+i,x:g.left/g.planeWidth+xx*fraction,y:tall?.371:.379})),...(tall?[.22,.39,.56,.73]:[.29,.435,.58,.725]).map((xx,i)=>({id:'field-contact-'+(i+4),x:g.left/g.planeWidth+xx*fraction,y:tall?.552:.581})),
            ...[.21,.40,.59,.80].map((xx,i)=>({id:'field-contact-'+(i+8),x:g.left/g.planeWidth+xx*fraction,y:.79}))];
          const placeOthers=movable=>{
            const fixed=[chosen,...others.filter(a=>!movable.includes(a)).map(a=>bounds(map.get(a.id)))];
            const assignments=new Map();
            const fit=i=>{
              if(i===movable.length)return true;
              const displaced=movable[i],original=map.get(displaced.id);
              // Try the original contact and size first. A compact move may
              // retain the existing touch size or use a readable 56px target.
              const originalWidth=original.width*g.planeWidth;
              const widths=[originalWidth,Math.min(originalWidth,Math.max(56,originalWidth*.86)),...(sparseSplit?[Math.min(originalWidth,displaced.id===getProtagonistId(world)?50:46)]:[])];
              const options=[original,...seats];
              for(const w of widths)for(const seat of options){
                const p={...original,id:seat.id,x:seat.x,y:seat.y,width:w/g.planeWidth},box=bounds(p);
                if(box.left<0||box.right>g.width||box.bottom>g.height-(floorControls?158:sparseSplit?110:90)||box.top<headerBottom&&box.right>headerLeft&&box.left<headerRight||fixed.some(b=>overlap(box,b)))continue;
                fixed.push(box);assignments.set(displaced.id,p);
                if(fit(i+1))return true;
                fixed.pop();assignments.delete(displaced.id);
              }
              return false;
            };
            return fit(0)?assignments:null;
          };
          // Prefer leaving every other bird where it was. In a narrow room,
          // allow the other ordinary birds to exchange unused native seats
          // if the smaller adjustment cannot leave their labels clear.
          const assignments=placeOthers(occupied)||placeOthers(others.filter(movableForMeal));
          if(assignments){for(const [id,p] of assignments)map.set(id,p);map.set(bird.id,contact);}
        }
      }
    }
    return `${fieldNavigation()}<div class="game-room" style="--nest-camera-pan:${camera.pan}px;--nest-bowl-shift:${camera.bowlShift}px${scene?`;--home-camera-delta:${homeDelta}px`:''}" data-atmosphere="${atmosphere.state}" data-atmosphere-motion="${atmosphere.animate}" data-home-response="${atmosphere.visible?currentHomeResponse()?.kind||'':''}" data-home-response-phase="${currentHomeResponse()?.phase||''}" data-selected-atmosphere="${atmosphere.selectedState}" data-has-nestlings="${hasNestlings}" data-nest-bowl-shift="${camera.bowlShift>0}" data-compact="${!!compactLayout?.matches}" data-tight-family="${tightFamily}" data-portrait-controls="${portraitControls}" data-portrait-packing="${portraitPacking}" data-many-guests="${cageGuests.length>2}" data-home-crowded="${world.field.place==='home'&&(actors.filter(actor=>!['egg','chick'].includes(actor.stage)).length>8||(compactLayout?.matches&&cageGuests.length>0))}" data-field="${world.field.place}" data-friend-cage="${cage?.id??''}"${cage?' data-friend-camera':''} aria-label="${escape(fieldTitle())}。イラストのゲーム用風景です。">
      ${world.field.place==='home'?renderHomeScene({base:GAME_ART,furniture:sceneFurniture(null,true,atmosphere.visible?atmosphere:null)+(roomArt?`<span class="game-room-art" data-room-art="${escape(roomArt.id)}" data-art-theme="${roomArt.theme}"><img src="${escape(roomArt.image)}" alt="工房で作った絵" draggable="false"></span>`:''),atmosphere}):world.field.place==='friend'?`<picture class="game-habitat"><img src="${GAME_ART}${cage.file}" alt="" aria-hidden="true" width="1600" height="1000" decoding="async"></picture>`:`<picture class="game-habitat"><source media="(max-width: 600px)" srcset="${GAME_ART}field-park-tall.webp"><img src="${GAME_ART}field-park-wide.webp" alt="" aria-hidden="true" width="1600" height="1000" decoding="async"></picture>`}
      ${gemCollectibles()}<span class="game-floor-soil" style="--care-soil-opacity:${careFloorOpacity(getCleanliness(world)).toFixed(3)}" aria-hidden="true"></span>
      ${shown.map(b=>{
        const pos=positions.get(b.id),mobile=mobilePositions.get(b.id),isSelected=b.id===selected;
        const pose=poseFor(b,globalThis.matchMedia?.('(max-width: 600px)').matches?mobilePositions:positions,shown);
        const mealScale=(homeKind()==='tall'?mobile:pos).mealScale;
        const style=`--bird-x:${(compactLayout?.matches&&!cageGuests.length&&pos.interactive?(roomGeometry('wide').left+roomGeometry('wide').width*.5)/roomGeometry('wide').planeWidth:pos.x)*100}%;--bird-y:${pos.y*100}%;--bird-width:${pos.width*100}%;--bird-depth:${Math.round(pos.y*100)};--bird-tall-x:${(compactLayout?.matches&&!cageGuests.length&&mobile.interactive?(roomGeometry('tall').left+roomGeometry('tall').width*.5)/roomGeometry('tall').planeWidth:mobile.x)*100}%;--bird-tall-y:${mobile.y*100}%;--bird-tall-width:${mobile.width*100}%;--bird-tall-depth:${Math.round(mobile.y*100)};--foot-x:${SPRITE_CONTACT.x*100}%;--foot-y:${SPRITE_CONTACT.y*100}%${mealScale==null?'':';--meal-art-scale:'+mealScale}`;
        const attrs=`class="game-room-bird ${isSelected?'is-selected':''} ${pos.interactive?'':'game-nestling'}" style="${style}" data-bird-id="${b.id}" data-anchor="${pos.id}" data-tall-anchor="${mobile.id}" data-action="${b.action.kind}"`;
        return pos.interactive?`<button ${attrs} type="button" data-game-select="${b.id}" data-game-scene-select aria-pressed="${isSelected}" aria-label="${escape(b.name)}、${homeRole(world,b)}、${STAGES[b.stage]}、${ACTIONS[b.action.kind]}">${birdSvg(b.color,b.stage,pose)}${homeBadge(homeRole(world,b),b.name,world.field.place==='home',(homeKind()==='tall'?mobile:pos).dishClearance)}${careGesture&&careGesture.birdId===b.id&&careGesture.worldId===world.worldId?'<span class="game-care-cheer" aria-hidden="true">♪</span>':''}</button>`:`<span ${attrs} aria-hidden="true">${birdSvg(b.color,b.stage,pose,world.field.place==='home')}${homeBadge(homeRole(world,b),b.name,world.field.place==='home',(homeKind()==='tall'?mobile:pos).dishClearance)}</span>`;
      }).join('')}
      ${cageGuests.map(guest=>{const p=positions.get(guest.id),m=mobilePositions.get(guest.id);return renderEncounterCageGuest(guest.entry,{base:new URL('../',GAME_ART).href,style:`--bird-x:${p.x*100}%;--bird-y:${p.y*100}%;--bird-width:${p.width*100}%;--bird-depth:${Math.round(p.y*100)};--bird-tall-x:${m.x*100}%;--bird-tall-y:${m.y*100}%;--bird-tall-width:${m.width*100}%;--bird-tall-depth:${Math.round(m.y*100)};--foot-x:50%;--foot-y:100%`}).replace('</button>',`${homeBadge('お友達')}</button>`);}).join('')}

    </div>
    ${scene? `<button type="button" class="game-home-camera-reset" data-home-camera-reset ${homePan==null?'hidden':''}>${hasNestlings?'巣へ戻る':'元の位置へ'}</button>`:''}
    ${friendPlay}
    <div class="game-scene-toolbar"${friendPlay?' style="visibility:hidden"':''}><div class="game-scene-picker game-bird-carousel" aria-label="スワイプで文鳥を選ぶ">${birdSwitchControls()}<div class="game-bird-carousel-face" data-bird-id="${current?.id||''}">${current?smallBird(current):''}<div><strong>${current?escape(current.name):''}</strong><small>${current?colorName[current.color]+'・'+STAGES[current.stage]:''}</small></div></div></div>${world.field.place==='home'?gardenCare():''}</div>${secondaryMenu(tightFamily)}${bottomDock()}`;
  }
  function profile() {
    const b=chosen(),nameSuggestion=suggestLegacyNumberedNames(world).find(item=>item.birdId===b.id),parentNames=b.parents.map(id=>birdName(world,id)),last=world.events.slice().reverse().find(e=>e.ids.includes(b.id));
    const personality=`${b.personality.curiosity>60?'好奇心いっぱい':b.personality.caution>60?'慎重にゆっくり':'おだやか'}・${b.personality.sociability>65?'お話好き':'自分の時間も好き'}`;
    // A portrait identifies this bird even while its garden pose faces away.
    return `<section class="game-profile game-profile-card-screen">${switchableBirds().length>1?birdSwitchControls():''}<h2 class="game-profile-title game-sr-only">${escape(b.name)}の紹介</h2><div class="game-profile-card"><div class="game-profile-heading"><span class="game-mini-bird game-profile-portrait">${birdSvg(b.color,b.stage,'left')}</span><div class="game-profile-identity"><h3>${escape(b.name)}</h3><p class="game-profile-subtitle"><span>${colorName[b.color]}</span> <span>· ${b.sex==='female'?'メス':'オス'}</span> <span>· ${STAGES[b.stage]}</span></p></div></div></div><div class="game-profile-actions"><button id="game-profile-open-bird" type="button" data-game-open-bird aria-label="ふれあう・話す">ふれあう</button><button data-game-art="${b.id}">記念カード</button><button type="button" data-game-panel="diary" data-diary-bird="${escape(b.id)}">この子の思い出</button></div><form class="game-name-form" data-game-form="rename"><label for="game-name">${b.home==='visitor'?'名前をつける':'名前'}</label><input id="game-name" data-game-draft-bird="${b.id}" data-game-draft-world="${escape(world.worldId)}" name="name" maxlength="16" value="${escape(b.name)}" required><button type="submit">名前を保存</button>${nameSuggestion?`<button type="button" data-game-name-suggest="${b.id}" data-name-before="${escape(b.name)}" data-name-world="${escape(world.worldId)}">名前の候補を見る</button><button type="button" data-game-name-cancel="${b.id}">もとの名前</button>`:''}${b.home==='visitor'?'<button type="button" data-game-action="adopt">おうちに迎える</button>':''}</form>${friendGoodbye(b)}${['名前を保存しました。','新しい仲間を迎えたよ。'].includes(message)?`<p class="game-name-feedback" role="status">${message}</p>`:''}<div class="game-profile-about"><p class="game-profile-now"><span>いま</span><strong>${isAlive(world,b)?escape(ACTIONS[b.action.kind]):'思い出の庭'}</strong></p><div class="game-profile-likes"><span>好きなこと</span><strong>${escape(b.preference)}</strong></div><p class="game-profile-personality">${escape(personality)}</p></div><details class="game-profile-details" data-game-details="profile-${b.id}"><summary>性格・家族・思い出</summary><dl class="game-facts"><div><dt>いま</dt><dd>${ACTIONS[b.action.kind]}</dd></div><div><dt>好きなこと</dt><dd>${b.preference}</dd></div><div><dt>性格</dt><dd>${b.personality.curiosity>60?'好奇心いっぱい':b.personality.caution>60?'慎重にゆっくり':'おだやか'}・${b.personality.sociability>65?'お話好き':'自分の時間も好き'}</dd></div><div><dt>家族</dt><dd>${b.partner?`つがい：${escape(birdName(world,b.partner))}`:'つがいはまだいない'}${parentNames.length?`<br>親：${parentNames.map(escape).join(' と ')}`:''}</dd></div></dl><div class="game-meters">${[['気分',b.mood],['元気',b.needs.energy],['おなか',b.needs.food]].map(([label,value])=>`<label>${label}<meter min="0" max="100" value="${value}">${Math.round(value)}%</meter></label>`).join('')}</div>${last?`<p class="game-last-memory">${escape(eventText(world,last))}</p>`:''}${b.milestones.length?`<details class="game-milestones" data-game-details="milestones-${b.id}"><summary>ずっと覚えていること</summary><ul>${b.milestones.map(m=>`<li>${day(m.tick)}：${milestoneName[m.kind]}${m.otherId?`（${escape(birdName(world,m.otherId))}）`:''}</li>`).join('')}</ul></details>`:''}</details><div class="game-links"><button data-game-panel="relations">友達との関係</button><button data-game-panel="family">家族</button><button data-game-article="${b.action.kind==='bath'?'bathing':b.action.kind==='eat'?'food':'behavior'}">本当のしぐさを調べる</button></div><p class="game-profile-disclosure">名前や性格は、ゲームの中のものです。</p></section>`;
  }
  function relations() {
    const key=`${world.worldId}:${selected}`;if(relationshipFocusKey!==key){relationshipPage=0;relationshipFocusKey=key;}
    return renderRelationshipMap(world,selected,{page:relationshipPage,portrait:smallBird,label:relationshipLabel});
  }
  function familyTextScale(){
    const size=parseFloat(document.defaultView?.getComputedStyle(document.documentElement).fontSize)||16;
    return Math.max(1,Math.min(2,size/16));
  }
  function family() {
    const graph=familyLayout(world,selected),focus=findBird(world,graph.focusId),reunion=familyReunionOffer(world,focus.id);
    // The diagram follows the reader's text size, not the width of the family.
    // Wide families remain pannable; automatic zoom must not make names tiny.
    if(!familyZoomManual)familyZoom=1;
    const displayScale=familyZoom*familyTextScale();
    const roster=allBirds(world).map(b=>`<li><button data-family-focus="${b.id}" aria-pressed="${b.id===focus.id}"><strong>${escape(b.name)}</strong><small>${colorName[b.color]}・${STAGES[b.stage]}</small><span>${b.parents.length?'親 '+b.parents.map(id=>escape(birdName(world,id))).join(' と '):'庭の外から来た文鳥'}${b.partner?'／つがい '+escape(birdName(world,b.partner)):''}</span></button></li>`).join('');
    return `<section class="game-family-tree game-family-cards-a">
      <div class="game-family-heading"><h3>${escape(focus.name)}の家系図</h3></div>
      <div class="game-family-tools">
        <details data-game-details="family-text"><summary aria-label="家族の名簿">名前</summary><ul>${roster}</ul><p class="game-small">実線は血縁、点線はつがい。近い親せき同士はつがいになりません。</p></details>
        <div class="game-profile-actions game-family-card-action"><button data-game-art="${focus.id}" aria-label="家族の記念カード">記念カード</button></div>
      </div>
      <p class="game-family-legend"><span>親子</span><span>つがい</span><small data-family-pan-hint hidden>↔ よこに見る</small></p>
      <div class="game-family-pan" tabindex="0" aria-label="家族の図。左右にスクロールできます"><div class="game-family-stage" style="width:${graph.width*displayScale}px;height:${graph.height*displayScale}px"><div class="game-family-canvas" data-family-scale="${displayScale}" style="width:${graph.width}px;height:${graph.height}px;transform:scale(${displayScale})"><svg class="game-family-lines" width="${graph.width}" height="${graph.height}" viewBox="0 0 ${graph.width} ${graph.height}" aria-hidden="true">${graph.edges.map(e=>`<path class="family-edge-${e.kind}" d="${e.path}"/>`).join('')}</svg>${graph.nodes.map(n=>{const b=findBird(world,n.id);return `<button class="game-family-node ${n.role==='focus'?'is-focus':''}" data-family-focus="${b.id}" data-family-role="${n.role}" aria-pressed="${n.role==='focus'}" style="left:${n.x-graph.cardW/2}px;top:${n.y}px" aria-label="${escape(b.name)}、${STAGES[b.stage]}。この文鳥の家族を見る">${n.role==='focus'?'<span class="game-family-selected" aria-hidden="true">✓</span>':''}${smallBird(b)}<strong>${escape(b.name)}</strong><small>${colorName[b.color]}・${STAGES[b.stage]}</small></button>`;}).join('')}</div></div></div>
      <div class="game-family-zoom" aria-label="家系図の大きさ"><button data-family-zoom="-1" aria-label="家系図を縮小" ${familyZoom<=.7?'disabled':''}>−</button><output>${Math.round(familyZoom*100)}%</output><button data-family-zoom="1" aria-label="家系図を拡大" ${familyZoom>=1.2?'disabled':''}>＋</button></div>
      <div class="game-profile-actions"><button data-game-panel="profile">${escape(focus.name)}の紹介</button>${reunion?`<button type="button" data-family-reunion="${focus.id}" data-reunion-world="${escape(world.worldId)}" data-reunion-revision="${world.revision}" ${reunion.available?'':'disabled'}>${escape(reunion.label)}</button>`:''}</div>
      ${pairConsultations()}${protagonistStatus(world).waiting==='no-child'?renderProtagonistSummary(world):''}${independenceConsultations()}
    </section>`;
  }
  function resizeFamily(){if(panel==='family'){render();centerFamily();}else if(panel==='garden'&&!interactionActive())render();}
  function centerFamily(){
    const pan=root.querySelector('.game-family-pan'),canvas=root.querySelector('.game-family-canvas');
    if(!pan||!canvas)return;
    const scale=Number(canvas.dataset.familyScale)||familyZoom,width=parseFloat(canvas.style.width),focus=canvas.querySelector('.is-focus');
    // At enlarged text sizes, center the selected card instead of the empty
    // space between a pair. The unchanged diagram still pans to either edge.
    const center=familyTextScale()>1&&focus?(parseFloat(focus.style.left)+focus.offsetWidth/2)*scale:width*scale/2;
    pan.scrollLeft=Math.max(0,center-pan.clientWidth/2);
  }
  function diaryBirdId(){
    return diaryFocus?.worldId===world.worldId&&findBird(world,diaryFocus.birdId)?diaryFocus.birdId:null;
  }
  function diaryArtReplay(entry){
    if(!canReplayArtGesture(world,entry,roomArt))return null;
    const reply=artReplay?.eventId===entry.id&&artReplay.worldId===world.worldId&&artReplay.frameId===roomArt.id?artReplay.answer:'';
    return {frameId:roomArt.id,reply};
  }
  const diaryDiscoveryAtHome=w=>w.field.place==='home'&&!w.encounters.garden.open;
  function diaryExchangePairs(w,entryId){
    const entry=w.expedition?.entries.find(e=>e.id===entryId&&e.completedTick!==null);
    if(!entry||w.encounters.raptor.active||expeditionObservations(entry).length!==2)return [];
    const residents=new Map(w.birds.filter(b=>b.home==='resident'&&['juvenile','adult'].includes(b.stage)&&
      isAlive(w,b)&&!lifeStatus(w,b)?.condition).map(b=>[b.id,b]));
    const byParent=new Map();
    for(let i=w.journal.length-1;i>=0;i--){
      const event=w.journal[i];
      if(event.kind!=='family-garden-memory'||event.tick<entry.completedTick)continue;
      const child=residents.get(event.ids[1]),memory=familyDiscoveryMemory(event);
      if(!child?.parents.includes(event.ids[0])||memory?.path!==entry.path)continue;
      if(!byParent.has(event.ids[0]))byParent.set(event.ids[0],{listen:new Map(),look:new Map()});
      const heard=byParent.get(event.ids[0])[memory.approach];
      if(!heard.has(child.id))heard.set(child.id,{child,memory,eventId:event.id});
    }
    const pairs=[];
    for(const [parentId,{listen,look}] of byParent)for(const sound of listen.values())for(const sight of look.values()){
      if(sound.child.id===sight.child.id)continue;
      const key=[sound.eventId,sound.child.id,sight.eventId,sight.child.id].join('-');
      pairs.push({key,entryId,worldId:w.worldId,parentId,sound,sight});
    }
    return pairs;
  }
  function diaryExchangePicker(entryId){
    const pairs=diaryExchangePairs(world,entryId);
    if(!pairs.length)return '';
    const atHome=diaryDiscoveryAtHome(world);
    const name=item=>diaryDiscoveryBirdLabel(item.child,world.birds);
    const buttons=pairs.map(({key,parentId,sound,sight})=>`<button type="button" data-diary-exchange-pair="${escape(key)}" id="game-diary-exchange-${escape(key)}" style="min-height:48px;overflow-wrap:anywhere">${name(sound)}と ${name(sight)}<br>${atHome?'まねっこで あそぶ':'おうちへ かえる'}${pairs.length>1?' · '+escape(birdName(world,parentId))+'から':''}</button>`).join('');
    return `<details data-game-details="diary-exchange-${escape(entryId)}" data-diary-exchange="${escape(entryId)}" data-world="${escape(world.worldId)}"><summary style="min-height:44px;padding:.55rem .3rem">おうちで まねっこ</summary><div class="game-talk-choices" style="grid-template-columns:minmax(0,1fr)">${buttons}</div></details>`;
  }
  function focusDiaryExchange(key){
    const button=document.getElementById('game-diary-exchange-'+key);
    if(!button||!root.contains(button)){focusPanel();return;}
    button.closest('details').open=true;
    button.focus({preventScroll:true});
    button.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function openGardenDiary(request){
    fieldViewRequest++;cancelCareEffects();setMessage('');sheetOpen=false;panel='diary';
    if(request?.exchangeKey||request?.companionMemoryId||request?.companionWaterMemoryId)diaryFocus=null;
    render();
    if(request?.exchangeKey)focusDiaryExchange(request.exchangeKey);
    else if(request?.companionMemoryId)focusCompanionMemory(request.companionMemoryId);
    else if(request?.companionWaterMemoryId){
      const card=root.querySelector(`#game-water-diary-${request.companionWaterMemoryId}`);
      if(!card){focusPanel();return;}
      card.open=true;
      const scene=request.parentWaterMemoryId&&card.querySelector('#game-parent-water-'+request.parentWaterMemoryId);
      if(scene)scene.open=true;
      const title=scene?.querySelector('summary')||card.querySelector('summary');
      title.focus({preventScroll:true});title.scrollIntoView({block:'nearest',behavior:'instant'});
    }else focusPanel();
  }
  function currentHomeExchange(b){
    const pick=sheetReturn?.homeExchange;
    if(!pick||!sheetOpen||panel!=='garden'||b.id!==selected||b.id!==sheetReturn.birdId||
      pick.worldId!==world.worldId||!diaryDiscoveryAtHome(world))return null;
    return diaryExchangePairs(world,pick.entryId).find(pair=>pair.key===pick.key&&pair.sound.child.id===b.id)||null;
  }
  function renderHomeExchange(b){
    const pair=currentHomeExchange(b);
    if(!pair)return '';
    const {sound,sight,key}=pair,choice=sheetReturn.homeExchange.choice;
    const name=item=>diaryDiscoveryBirdLabel(item.child,world.birds);
    const button=(id,label)=>`<button type="button" id="game-home-exchange-${id}" data-home-exchange-choice="${id}" aria-pressed="${choice===id}" style="min-height:48px">${label}</button>`;
    let result='';
    if(choice){
      const rhythm=choice==='rhythm';
      const still=item=>item.memory.actions[1]==='rest';
      const action=(item,text,pose)=>`<p data-home-exchange-bird="${escape(item.child.id)}" data-home-exchange-pose="${pose}"><span class="game-mini-bird" aria-hidden="true">${birdSvg(item.child.color,item.child.stage,pose)}</span> <strong>${name(item)}</strong><br>${text}</p>`;
      const first=rhythm?action(sound,still(sound)?'そっと うなずいて、トン。':'ぴっ。おとを まねて、トン。',still(sound)?'rest':'left')
        :action(sight,still(sight)?'しずかに 首を かしげた。':'見つけた けしきを 思いうかべて、くるっ。',still(sight)?'left':'right');
      const next=rhythm?action(sight,'けしきが ゆれた ときみたいに、トン、トン。','right')
        :action(sound,'おとが した ほうを 思い出して、となりで 同じ ほうを むいた。',still(sight)?'left':'right');
      result=`<div class="game-reply" role="status" data-home-exchange-result="${choice}">${first}${next}<strong>${rhythm?'●　●●　 ふたりの リズム':'ふたりで おなじ むきに ならんだよ。'}</strong></div>`;
    }
    return `<section data-home-exchange="${escape(key)}" data-view="${fieldViewRequest}" aria-label="おうちで まねっこ"><p class="game-small">${name(sound)}　${escape(sound.memory.observation)}<br>${name(sight)}　${escape(sight.memory.observation)}</p><div class="game-talk-choices" style="grid-template-columns:minmax(0,1fr)">${button('rhythm','リズムで まねる')}${button('pose','ポーズで まねる')}</div>${result}</section>`;
  }
  function focusDiaryDiscovery(key){
    const picker=[...root.querySelectorAll('[data-diary-discovery]')].find(node=>node.dataset.diaryDiscovery===key);
    if(!picker){focusPanel();return;}
    picker.open=true;const summary=picker.querySelector('summary');
    summary.focus({preventScroll:true});summary.scrollIntoView({block:'nearest'});
  }
  function diaryDiscoveryBirdLabel(b,birds){
    const duplicate=birds.some(other=>other.id!==b.id&&normalizeRosterName(other.name)===normalizeRosterName(b.name));
    return escape(b.name)+(duplicate?'（番号 '+escape(b.id.slice(1))+'）':'');
  }
  function diaryDiscoveryPicker(key){
    if(world.encounters.raptor.active||!diaryDiscovery(world,key))return '';
    const atHome=diaryDiscoveryAtHome(world);
    const choices=atHome?world.birds.filter(b=>homeDiscoveryChoices(world,b).some(o=>o.choice==='discovery:'+key)):[];
    if(atHome&&!choices.length)return '';
    const controls=atHome?choices.map(b=>`<button type="button" data-diary-discovery-bird="${escape(b.id)}">${diaryDiscoveryBirdLabel(b,choices)}の ところへ</button>`).join('')
      :'<button type="button" data-diary-discovery-home>おうちへ かえる</button>';
    return `<details data-game-details="diary-discovery-${escape(key)}" data-diary-discovery="${escape(key)}"><summary style="min-height:44px;padding:.55rem .3rem">うちの子に みせる</summary>${atHome?'<p class="game-small">だれに みせる？</p>':''}<div class="game-talk-choices">${controls}</div></details>`;
  }
  function currentDiaryDiscovery(b){
    const share=sheetReturn?.discovery;
    return share&&sheetOpen&&panel==='garden'&&sheetReturn.worldId===world.worldId&&
      sheetReturn.birdId===b.id&&selected===b.id&&!world.encounters.raptor.active&&
      homeDiscoveryChoices(world,b).some(o=>o.choice===share.choice)?share:null;
  }
  function diaryFamilyChoice(w,parent,share){
    if(!share?.shown||share.taught||w.encounters.raptor.active)return null;
    return homeFamilyDiscoveryChoices(w,parent).find(option=>option.choice==='family-'+share.choice)||null;
  }
  function diaryDiscoveryScene(b,share){
    const family=diaryFamilyChoice(world,b,share);
    const children=family?family.children.map(id=>findBird(world,id)).filter(Boolean):[];
    const choices=children.length?`<div role="group" aria-label="だれに おしえる？"><p class="game-small">だれに おしえる？</p><div class="game-talk-choices">${children.map(child=>`<button type="button" id="game-diary-family-${escape(child.id)}" data-diary-family-child="${escape(child.id)}" style="min-height:44px">${diaryDiscoveryBirdLabel(child,children)}に おしえる</button>`).join('')}</div></div>`:'';
    const show=share.shown?'':`<div class="game-talk-choices"><button type="button" id="game-diary-discovery-confirm" style="min-height:44px">${escape(b.name)}に みせる</button></div>`;
    const taught=findBird(world,share.taught);
    const feedback=(id,answer,prefix='')=>answer?`<p id="${id}" class="game-reply" role="status" tabindex="-1">${prefix}${escape(answer)}</p>`:'';
    return `<section data-diary-discovery-scene style="padding:14px 0" aria-label="日記の はっけん"><p class="game-small"><strong>${escape(share.label)}</strong></p>${show}${feedback('game-diary-discovery-answer',share.answer)}${feedback('game-diary-family-answer',share.familyAnswer,taught?diaryDiscoveryBirdLabel(taught,world.birds)+'に おしえたよ。 ':'')}${choices}</section>`;
  }
  async function bringDiaryHome(available,focus,{recognizeEndings=true}={}){
    if(diaryDiscoveryAtHome(world))return;
    const view=++fieldViewRequest,worldId=world.worldId;
    const field=world.field,garden=world.encounters.garden;
    const current=()=>alive&&panel==='diary'&&view===fieldViewRequest&&world.worldId===worldId;
    const committed=await mutate(w=>{
      const latestGarden=w.encounters.garden;
      if(!w.encounters.raptor.active&&w.field.place===field.place&&w.field.hostId===field.hostId&&
        w.field.enteredTick===field.enteredTick&&latestGarden.id===garden.id&&latestGarden.open===garden.open&&
        latestGarden.visits[garden.id]===garden.visits[garden.id]&&available(w))leaveForHome(w);
    },'',current,{bump:false,advanceCurrent:false,recognizeEndings});
    if(committed&&current()&&diaryDiscoveryAtHome(world)){homePan=null;focus();}
  }
  async function openDiaryExchange(button){
    const picker=button.closest('details[data-diary-exchange][open]');
    if(panel!=='diary'||sheetOpen||document.hidden||document.body.dataset.gameViewBlocked||busy||fieldPending||
      !picker||picker.dataset.world!==world.worldId)return;
    const key=button.dataset.diaryExchangePair,entryId=picker.dataset.diaryExchange;
    const find=w=>diaryExchangePairs(w,entryId).find(pair=>pair.key===key);
    const pair=find(world);
    if(!pair)return;
    if(!diaryDiscoveryAtHome(world)){await bringDiaryHome(find,()=>focusDiaryExchange(key));return;}
    panel='garden';
    openBirdSheet(pair.sound.child.id,null,null,{key,entryId,worldId:world.worldId,previousBird:selected});
    root.querySelector('#game-home-exchange-rhythm')?.focus();
  }
  async function settlePresentationPoll(){
    const flight=pollFlight,expected=economyToken(world);
    if(!flight)return false;
    await flight.promise;
    return !busy&&world.worldId===expected.worldId&&flight.before?.worldId===expected.worldId&&
      flight.before?.revision===expected.revision&&flight.after?.worldId===expected.worldId&&flight.after.revision===world.revision;
  }
  async function openDiaryDiscovery(button){
    const picker=button.closest('details[open][data-diary-discovery]'),key=picker?.dataset.diaryDiscovery;
    const view=fieldViewRequest,birdId=button.dataset.diaryDiscoveryBird;
    const available=()=>alive&&panel==='diary'&&!sheetOpen&&!document.hidden&&!document.body.dataset.gameViewBlocked&&
      view===fieldViewRequest&&!fieldPending&&!world.encounters.raptor.active;
    if(!available()||!picker||!root.contains(picker))return;
    if(busy){
      if(!birdId||!await settlePresentationPoll()||!available())return;
      const openPickers=root.querySelectorAll('details[open][data-diary-discovery]');
      if(![...openPickers].some(detail=>detail.dataset.diaryDiscovery===key))return;
    }
    const discovery=diaryDiscovery(world,key);
    if(!discovery)return;
    if(button.hasAttribute('data-diary-discovery-home')){
      await bringDiaryHome(w=>diaryDiscovery(w,key),()=>focusDiaryDiscovery(key));
      return;
    }
    const bird=findBird(world,birdId);
    if(!bird||!homeDiscoveryChoices(world,bird).some(o=>o.choice===discovery.choice))return;
    panel='garden';
    openBirdSheet(bird.id,null,{...discovery,previousBird:selected,answer:''});
    root.querySelector('#game-diary-discovery-confirm')?.focus();
  }
  function companionDiaryEntry(w,id){
    return w.journal.find(e=>e.id===id&&(e.kind===COMPANION_GARDEN_MEMORY||e.kind===COMPANION_WATER_MEMORY&&e.ids.length===1));
  }
  function familyGladeOuting(w,entry){
    if(entry?.kind!==COMPANION_FAMILY_MEMORY||w.encounters.active||w.encounters.queue.length)return null;
    const [parentId,childId]=entry.ids,parent=findBird(w,parentId);
    const child=companionFamilyChildren(w,parent).find(bird=>bird.id===childId);
    if(!child)return null;
    const crow=crowAtOuting(w,'komorebi',[parentId,childId]);
    return crow?.retreat||crow?.phase==='visiting'?null:{parentId,childId};
  }
  function crowAtOuting(w,place,attendees){
    const garden={...w.encounters.garden,id:place,open:true};
    const gardenFriends={...w.encounters.gardenFriends,attendees};
    return crowScene({...w,encounters:{...w.encounters,garden,gardenFriends}});
  }
  async function revisitFamilyGlade(button){
    const card=button.closest('[data-companion-family-record]');
    const memoryId=button.dataset.familyGladeOuting;
    if(!card||memoryId!==card.dataset.companionFamilyRecord||panel!=='diary'||sheetOpen||fieldPending)return;
    const expected={worldId:button.dataset.outingWorld,revision:Number(button.dataset.outingRevision)},view=fieldViewRequest;
    const current=()=>alive&&panel==='diary'&&!sheetOpen&&view===fieldViewRequest&&!document.hidden&&
      !document.body.dataset.gameViewBlocked&&!endingPlayer?.active();
    if(!current()||busy&&(!await settlePresentationPoll()||!current()))return;
    if(fieldPending||!root.contains(card)||world.worldId!==expected.worldId||world.revision!==expected.revision)return;
    fieldPending=true;button.disabled=true;
    let trip;
    try{
      const committed=await mutate(w=>{
        if(w.worldId!==expected.worldId||w.revision!==expected.revision||encounterController?.hasCrowPending())return w;
        const entry=w.journal.find(row=>row.id===memoryId),pair=familyGladeOuting(w,entry);
        if(!pair)return w;
        const next={...w,encounters:structuredClone(w.encounters)};
        if(!encounterSystem.selectGarden(next,'komorebi',economyToken(next)).changed||next.encounters.active||next.encounters.queue.length)return w;
        next.encounters.gardenFriends.attendees=[pair.parentId,pair.childId];
        trip={...pair,worldId:next.worldId,visits:next.encounters.garden.visits.komorebi,memoryId:entry.id};
        return next;
      },'',current,{bump:false,advanceCurrent:false,recognizeEndings:false,renderAfter:false});
      if(!current())return;
      if(!committed||!trip){render();return;}
      fieldViewRequest++;cancelCareEffects();panel='outdoors';encounterMode='outdoors';setMessage('');render();
      encounterController?.showFamilyGlade(trip);
    }finally{fieldPending=false;if(button.isConnected)button.disabled=false;}
  }
  // The source and both actual parent links are required. A past pose is
  // reconstructed from the recorded words, never from today's preference.
  function familyRelay(w,record){
    if(record?.kind!==COMPANION_FAMILY_MEMORY||record.ids.length!==2||!diaryDiscoveryAtHome(w)||
      w.encounters.active||w.encounters.queue.length||w.encounters.raptor.active)return null;
    const [grandId,parentId]=record.ids,roster=allBirds(w);
    const grand=roster.find(b=>b.id===grandId),parent=w.birds.find(b=>b.id===parentId);
    if(!grand||!parent||grandId===parentId||!parent.parents.includes(grandId))return null;
    const sources=w.journal.filter(e=>e.kind===COMPANION_GARDEN_MEMORY&&e.ids[0]===grandId&&e.data?.choice===record.data?.gardenChoice);
    if(sources.length!==1||!validCompanionMemory(sources[0]))return null;
    const source=sources[0],parentPose=companionFamilyRecall(record,source);
    if(!parentPose)return null;
    const children=companionFamilyChildren(w,parent).filter(b=>b.id!==grandId&&b.id!==parentId);
    if(!children.length)return null;
    return {grand,parent,source,parentPose,grandPose:companionFamilyReply(source,parent,'copy').parentPose,children,roster};
  }
  const relayResting=bird=>bird.needs.energy<60||bird.needs.food<60;
  function familyRelayGardenPlan(w,scene,bird,choice){
    if(!scene||!bird||!['listen','look'].includes(choice)||relayResting(bird)||relayResting(scene.parent))return null;
    const pair=[bird,scene.parent];
    if(!bird.parents.includes(scene.parent.id)||pair.some((member,i)=>{
      const relation=member.relations[pair[1-i].id];
      return member.personality.caution>62&&(relation?.trust??0)<40&&(relation?.meetings??0)<3;
    }))return null;
    return pairGuideSafePlan(w,bird,scene.parent,pairGuideChoices[choice==='listen'?'静かな枝':'探検']);
  }
  function relayGardenButtons(w,scene,bird,choice){
    if(!['copy','own'].includes(choice)||!bird)return '';
    const recorded=scene.source.data.choice,other=recorded==='listen'?'look':'listen';
    const buttons=[recorded,other].map(visit=>{
      if(!familyRelayGardenPlan(w,scene,bird,visit))return '';
      return `<button type="button" data-relay-garden="${visit}" data-relay-garden-child="${escape(bird.id)}" data-relay-garden-parent="${escape(scene.parent.id)}" data-relay-garden-source="${escape(scene.source.id)}" style="min-height:44px;min-width:0;white-space:normal"><small>${visit===recorded?'日記と おなじ':'べつの 発見'}</small><br>${visit==='listen'?'葉の おとを きく':'えだの ひかりを みる'}</button>`;
    }).join('');
    return buttons?`<p class="game-small"><strong>いまの ふたりで 木の そばへ</strong></p><div class="game-talk-choices" role="group" aria-label="にわで なにを みつける？">${buttons}</div>`:'';
  }
  function relayGrandchildReply(scene,bird,choice){
    if(choice==='rest'||relayResting(bird))return ['rest','そばで まあるく なって、ひとやすみ。'];
    if(choice==='copy')return [scene.parentPose,'おやが おぼえた しぐさを まねした。'];
    const own=companionFamilyReply(scene.source,bird,'own');
    return own.childPose===scene.parentPose?['tilt','くびを こてんと かしげて、じぶんの しぐさ。']:[own.childPose,own.line];
  }
  function renderFamilyRelay(w,record){
    const scene=familyRelay(w,record);
    if(!scene)return '';
    const state=diaryRelayChoice,revision=w.revision,view=fieldViewRequest;
    const current=state?.worldId===w.worldId&&state.revision===revision&&state.view===view&&state.id===record.id;
    const bird=current?scene.children.find(b=>b.id===state.childId):null;
    const choice=bird?state.choice:null,name=b=>diaryDiscoveryBirdLabel(b,scene.roster);
    const portrait=(b,pose,label,line='')=>`<div data-relay-bird="${escape(b.id)}" data-pose="${pose}" style="display:flex;align-items:center;gap:.5rem;margin:.35rem 0;overflow-wrap:anywhere"><span class="game-mini-bird" aria-hidden="true" style="width:48px;min-width:48px">${birdSvg(b.color,b.stage,pose)}</span><span style="min-width:0"><small>${label}</small><br><strong>${name(b)}</strong>${line?`<br>${escape(line)}`:''}</span></div>`;
    const children=scene.children.map(b=>`<button type="button" data-relay-child="${escape(b.id)}" aria-pressed="${b.id===bird?.id}" style="min-height:44px;white-space:normal;overflow-wrap:anywhere">${name(b)}にも つたえる</button>`).join('');
    const options=bird?(relayResting(bird)?[['rest','そばで やすむ']]:[['copy','おやの まね'],['own','じぶんの しぐさ'],['rest','そばで やすむ']]):[];
    const controls=bird?`<p>${name(bird)}は どうする？</p><div class="game-talk-choices" role="group" aria-label="しぐさを えらぶ">${options.map(([key,label])=>`<button type="button" data-relay-action="${key}" aria-pressed="${key===choice}" style="min-height:44px;white-space:normal">${label}</button>`).join('')}</div>`:'';
    const reply=choice?relayGrandchildReply(scene,bird,choice):null;
    return `<section class="game-reply" data-family-relay="${escape(record.id)}" data-view="${view}" data-revision="${revision}" aria-label="三代の しぐさリレー"><p><strong>しぐさリレー</strong><br><small>日記の しぐさを いまの 絵で さいげん</small></p>${portrait(scene.grand,scene.grandPose,'庭の 日記',scene.source.result)}${portrait(scene.parent,scene.parentPose,'おぼえた 日記',record.result)}<div class="game-talk-choices" role="group" aria-label="つぎの 子を えらぶ">${children}</div>${controls}${reply?`<div role="status" tabindex="-1" data-relay-result="${choice}">${portrait(bird,reply[0],'いま',reply[1])}</div>`:''}${relayGardenButtons(w,scene,bird,choice)}</section>`;
  }
  async function visitFamilyRelayGarden(button){
    const card=button.closest('[data-family-relay]'),id=card?.dataset.familyRelay;
    const {relayGarden:choice,relayGardenChild:childId,relayGardenParent:parentId,relayGardenSource:sourceId}=button.dataset;
    const state=diaryRelayChoice,worldId=world.worldId,revision=world.revision,view=fieldViewRequest;
    if(!card||!state||!['copy','own'].includes(state.choice))return;
    const current=()=>alive&&panel==='diary'&&!sheetOpen&&fieldViewRequest===view&&world.worldId===worldId&&
      diaryRelayChoice===state&&!document.hidden&&!document.body.dataset.gameViewBlocked&&!endingPlayer?.active()&&
      root.contains(card)&&card.closest('.game-panel-overlay[open]');
    const pre=()=>current()&&!fieldPending&&!economyPending&&!button.disabled&&root.contains(button)&&
      world.revision===revision&&card.dataset.view===String(view)&&card.dataset.revision===String(revision)&&
      card.dataset.familyRelay===id&&state.worldId===worldId&&state.revision===revision&&state.view===view&&
      state.id===id&&state.childId===childId&&button.dataset.relayGarden===choice&&
      button.dataset.relayGardenChild===childId&&button.dataset.relayGardenParent===parentId&&button.dataset.relayGardenSource===sourceId;
    if(!pre()||busy&&(!await settlePresentationPoll()||!pre()))return;
    const offer=w=>{
      const record=w.journal.find(e=>e.id===id),scene=familyRelay(w,record);
      const bird=scene?.children.find(b=>b.id===childId);
      return !bird||scene.parent.id!==parentId||scene.source.id!==sourceId?null:familyRelayGardenPlan(w,scene,bird,choice);
    };
    const plan=offer(world);
    if(!plan)return;
    await commitHomePairGuide(button,childId,parentId,plan,current,offer,
      '[data-family-relay="'+CSS.escape(id)+'"] [data-relay-garden="'+choice+'"]');
  }
  async function playFamilyRelay(button){
    const card=button.closest('[data-family-relay]'),id=card?.dataset.familyRelay;
    const view=fieldViewRequest,revision=world.revision,worldId=world.worldId,prior=diaryRelayChoice;
    const current=()=>alive&&panel==='diary'&&!sheetOpen&&!fieldPending&&!document.hidden&&!document.body.dataset.gameViewBlocked&&root.contains(card)&&
      card.closest('.game-panel-overlay[open]')&&card.dataset.view===String(view)&&card.dataset.revision===String(revision)&&
      world.worldId===worldId&&world.revision===revision&&fieldViewRequest===view&&diaryRelayChoice===prior;
    if(!card||!current()||busy&&(!await settlePresentationPoll()||!current()))return;
    const entry=world.journal.find(e=>e.id===id),scene=familyRelay(world,entry);
    const childId=button.dataset.relayChild,choice=button.dataset.relayAction;
    const same=prior?.worldId===worldId&&prior.revision===revision&&prior.view===view&&prior.id===id;
    const bird=scene?.children.find(b=>b.id===(childId||(same?prior.childId:null)));
    if(!bird||!childId&&(!['copy','own','rest'].includes(choice)||relayResting(bird)&&choice!=='rest'))return;
    diaryRelayChoice={worldId,revision,view,id,childId:bird.id,choice:childId?null:choice};
    render();
    const next=[...root.querySelectorAll('[data-family-relay]')].find(el=>el.dataset.familyRelay===id);
    const target=next?.querySelector(childId?'[data-relay-action]':'[data-relay-result]');
    target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  // An individual memory is a truthful record of that bird, not a past pair.
  // Choose today's companion and route without adding anything to the world.
  function diaryGladePeers(w,entry){
    if(entry?.kind!==COMPANION_GARDEN_MEMORY||!validCompanionMemory(entry))return [];
    const lead=findBird(w,entry.ids[0]);
    const ready=bird=>companionReady(w,bird)&&companionGladeCanObserve(bird);
    if(!ready(lead))return [];
    return homeCompanionCandidates(w,lead).filter(peer=>ready(peer)&&
      [lead,peer].every((bird,i)=>{
        const other=i?lead:peer,relation=bird.relations[other.id];
        return !(bird.personality.caution>62&&(relation?.trust??0)<40&&(relation?.meetings??0)<3);
      })&&pairGuideSafePlan(w,lead,peer,pairGuideChoices['静かな枝']));
  }
  function diaryGladePlan(w,entry,peerId,choice){
    if(!['listen','look'].includes(choice)||!diaryGladePeers(w,entry).some(bird=>bird.id===peerId))return null;
    return pairGuideSafePlan(w,findBird(w,entry.ids[0]),findBird(w,peerId),pairGuideChoices[choice==='listen'?'静かな枝':'探検']);
  }
  function renderDiaryGladeOuting(w,entry){
    const peers=diaryGladePeers(w,entry);
    if(!peers.length)return '';
    const state=diaryGladeChoice,view=fieldViewRequest,revision=w.revision,id=escape(entry.id);
    const open=state?.worldId===w.worldId&&state.revision===revision&&state.view===view&&state.id===entry.id;
    const peer=open&&peers.find(bird=>bird.id===state.peerId);
    const attr=`data-diary-glade-source="${id}"`;
    const candidates=open?peers.map(bird=>`<button type="button" ${attr} data-diary-glade-peer="${escape(bird.id)}" aria-pressed="${peer?.id===bird.id}" style="min-height:44px;min-width:0;white-space:normal;overflow-wrap:anywhere">${diaryDiscoveryBirdLabel(bird,w.birds)}と</button>`).join(''):'';
    const recorded=entry.data.choice,other=recorded==='listen'?'look':'listen';
    const routes=peer?[recorded,other].map(choice=>`<button type="button" ${attr} data-diary-glade-go="${choice}" data-diary-glade-lead="${escape(entry.ids[0])}" data-diary-glade-with="${escape(peer.id)}" style="min-height:44px;min-width:0;white-space:normal"><small>${choice===recorded?'日記と おなじ':'べつの 発見'}</small><br>${choice==='listen'?'葉の おとを きく':'えだの ひかりを みる'}</button>`).join(''):'';
    return `<div data-diary-glade-outing="${id}" data-diary-glade-world="${escape(w.worldId)}" data-diary-glade-view="${view}" data-diary-glade-revision="${revision}"><button type="button" ${attr} data-diary-glade-toggle aria-expanded="${open}" style="min-height:44px;white-space:normal">ふたりで にわへ</button>${open?`<div class="game-reply"><p class="game-small"><strong>いまの ふたりで</strong> だれと いく？</p><div class="game-talk-choices" role="group" aria-label="いっしょに いく子">${candidates}</div>${routes?`<div class="game-talk-choices" role="group" aria-label="にわで なにを みつける？">${routes}</div>`:''}</div>`:''}</div>`;
  }
  async function chooseDiaryGladeOuting(button){
    const card=button.closest('[data-diary-glade-outing]'),id=card?.dataset.diaryGladeOuting;
    const view=fieldViewRequest,revision=world.revision,worldId=world.worldId,prior=diaryGladeChoice;
    const action=button.hasAttribute('data-diary-glade-toggle')?'toggle':button.hasAttribute('data-diary-glade-peer')?'peer':'go';
    const peerId=button.dataset.diaryGladePeer,choice=button.dataset.diaryGladeGo;
    const leadId=button.dataset.diaryGladeLead,withId=button.dataset.diaryGladeWith;
    const current=()=>alive&&panel==='diary'&&!sheetOpen&&view===fieldViewRequest&&world.worldId===worldId&&
      diaryGladeChoice===prior&&!document.hidden&&!document.body.dataset.gameViewBlocked&&!endingPlayer?.active()&&
      root.contains(card)&&card.closest('.game-panel-overlay[open]');
    const pre=()=>current()&&!fieldPending&&!economyPending&&!button.disabled&&card.contains(button)&&
      world.revision===revision&&card.dataset.diaryGladeView===String(view)&&card.dataset.diaryGladeRevision===String(revision)&&
      card.dataset.diaryGladeWorld===worldId&&card.dataset.diaryGladeOuting===id&&
      card.closest('li')?.id==='game-companion-diary-'+id&&button.dataset.diaryGladeSource===id&&
      button.dataset.diaryGladePeer===peerId&&button.dataset.diaryGladeGo===choice&&
      button.dataset.diaryGladeLead===leadId&&button.dataset.diaryGladeWith===withId;
    if(!card||!pre()||busy&&(!await settlePresentationPoll()||!pre()))return;
    const entry=companionDiaryEntry(world,id),peers=diaryGladePeers(world,entry);
    if(!peers.length)return;
    const same=prior?.worldId===worldId&&prior.revision===revision&&prior.view===view&&prior.id===id;
    if(action==='go'){
      if(!same||prior.peerId!==withId||entry.ids[0]!==leadId)return;
      const offer=w=>{
        const source=companionDiaryEntry(w,id);
        return source?.ids[0]===leadId?diaryGladePlan(w,source,withId,choice):null;
      };
      const plan=offer(world);
      if(!plan)return;
      await commitHomePairGuide(button,leadId,withId,plan,current,offer,
        '[data-diary-glade-outing="'+CSS.escape(id)+'"] [data-diary-glade-go="'+choice+'"]');
      return;
    }
    if(action==='peer'&&(!same||!peers.some(bird=>bird.id===peerId)))return;
    diaryGladeChoice=action==='toggle'&&same?null:{worldId,revision,view,id,peerId:action==='peer'?peerId:null};
    render();
    const next=[...root.querySelectorAll('[data-diary-glade-outing]')].find(el=>el.dataset.diaryGladeOuting===id);
    const target=next?.querySelector(action==='peer'?'[data-diary-glade-go]':same?'[data-diary-glade-toggle]':'[data-diary-glade-peer]');
    target?.focus({preventScroll:true});target?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function companionDiary(w,birdId){
    const entries=w.journal.filter(e=>(e.kind===COMPANION_GARDEN_MEMORY||e.kind===COMPANION_FAMILY_MEMORY)&&(!birdId||e.ids.includes(birdId)));
    if(!entries.length)return '';
    const roster=new Map(allBirds(w).map(b=>[b.id,b])),names=new Map();
    for(const bird of roster.values()){
      const key=normalizeRosterName(bird.name);
      names.set(key,(names.get(key)||0)+1);
    }
    return `<section class="leaf-gift leaf-gift-diary" data-companion-diary><h4>木の そばで</h4><ol class="game-diary">${entries.reverse().map(entry=>{
      const bird=roster.get(entry.ids[0]),id=escape(entry.id);
      const light=(entry.data.choice||entry.data.gardenChoice)==='look';
      if(entry.kind===COMPANION_FAMILY_MEMORY){
        const outing=familyGladeOuting(w,entry)?`<button type="button" data-family-glade-outing="${id}" data-outing-world="${escape(w.worldId)}" data-outing-revision="${w.revision}" style="min-height:44px;white-space:normal">この ふたりで 木の そばへ</button>`:'';
        return `<li data-companion-family-record="${id}"><strong>親子で ${light?'えだの ひかり':'葉の おと'}</strong><p>${escape(eventText(w,entry))}</p>${outing}${renderFamilyRelay(w,entry)}</li>`;
      }
      const name=escape(bird.name)+(names.get(normalizeRosterName(bird.name))>1?'（番号 '+escape(bird.id.slice(1))+'）':'');
      const play=companionReady(w,bird)&&!w.encounters.raptor.active
        ?`<button type="button" data-companion-diary-play="${id}" style="min-height:44px">おうちで あそぶ</button>`:'';
      const children=companionFamilyChildren(w,bird);
      const family=children.map(child=>`<button type="button" data-companion-diary-source="${id}" data-companion-diary-child="${escape(child.id)}" style="min-height:44px;overflow-wrap:anywhere">${diaryDiscoveryBirdLabel(child,w.birds)}と あそぶ</button>`).join('');
      return `<li id="game-companion-diary-${id}" tabindex="-1"><strong>${name}と ${light?'えだの ひかり':'葉の おと'}</strong><p><strong>にわで</strong> ${escape(eventText(w,entry))}</p>${play}${family?`<div class="game-talk-choices">${family}</div>`:''}${renderDiaryGladeOuting(w,entry)}</li>`;
    }).join('')}</ol></section>`;
  }
  function focusCompanionMemory(id,childId){
    const water=root.querySelector('#game-water-diary-'+id);
    if(water){
      water.open=true;
      const button=water.querySelector('[data-companion-diary-play]')||water.querySelector('summary');
      button.focus({preventScroll:true});button.scrollIntoView({block:'nearest',behavior:'instant'});return;
    }
    const card=document.getElementById('game-companion-diary-'+id);
    if(!card||!root.contains(card)){focusPanel();return;}
    const target=(childId&&[...card.querySelectorAll('[data-companion-diary-child]')].find(button=>button.dataset.companionDiaryChild===childId))||card;
    target.focus({preventScroll:true});target.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function currentCompanionMemory(bird){
    const memory=sheetReturn?.companionMemory;
    if(!memory||!sheetOpen||panel!=='garden'||sheetReturn.worldId!==world.worldId||sheetReturn.birdId!==bird.id||
      selected!==bird.id||!diaryDiscoveryAtHome(world)||world.encounters.raptor.active||!companionReady(world,bird))return null;
    const entry=companionDiaryEntry(world,memory.id);
    return entry?.ids[0]===bird.id?entry:null;
  }
  function renderCompanionMemoryScene(bird){
    const entry=currentCompanionMemory(bird);
    if(!entry)return '';
    const {choice}=entry.data,water=entry.kind===COMPANION_WATER_MEMORY;
    const [pose,reply]=water?soloWaterHomeReply(bird,choice):companionHomeReply(bird,choice);
    const action=water?(choice==='ripple'?'ゆびで わを かく':'首を かしげてみる'):(choice==='listen'?'トン、トトン':'いっしょに むく');
    const past=water?entry.data.replies[0][1]:eventText(world,entry);
    const played=sheetReturn.companionMemory.played;
    return `<section data-companion-memory-home class="game-reply"><p><strong>にわで</strong> ${escape(past)}</p><div class="game-talk-choices"><button type="button" data-companion-memory-act="${escape(entry.id)}" data-view="${fieldViewRequest}" style="min-height:44px">${action}</button></div>${played?`<p role="status" data-companion-memory-answer="${escape(bird.id)}" data-pose="${pose}"><span class="game-mini-bird" aria-hidden="true">${birdSvg(bird.color,bird.stage,pose)}</span> <strong>おうちで</strong> ${escape(bird.name)}は、${reply}</p>`:''}</section>`;
  }
  function soloWaterHomeReply(bird,choice){
    if(bird.needs.energy<60)return ['rest','まあるく なって、そばで 見ていた。'];
    const [pose]=companionWaterReply(bird,choice);
    const lines={
      preen:'羽を ふるっと ゆらした。',right:'右に ふりむいた。',left:'そっと こっちを むいた。',
      peck:'くちばしを ひょいと 下げた。',tilt:'首を こてんと かしげた。',rest:'まあるく なって、そばで 見ていた。'
    };
    return [pose,lines[pose]];
  }
  function currentCompanionFamily(bird){
    const memory=sheetReturn?.companionMemory;
    if(!memory?.childId||!sheetOpen||panel!=='garden'||sheetReturn.worldId!==world.worldId||
      memory.childId!==bird.id||selected!==bird.id)return null;
    const entry=companionDiaryEntry(world,memory.id);
    const parent=entry?.kind===COMPANION_GARDEN_MEMORY&&findBird(world,entry.ids[0]);
    return parent&&companionFamilyChildren(world,parent).some(child=>child.id===bird.id)?{entry,parent,memory}:null;
  }
  function renderCompanionFamilyScene(bird){
    const scene=currentCompanionFamily(bird);
    if(!scene)return '';
    const {entry,parent,memory}=scene,{approach}=memory;
    const {parentPose,childPose,line}=companionFamilyReply(entry,bird,approach||'copy');
    const portrait=(b,pose)=>`<span class="game-mini-bird" aria-hidden="true" style="width:48px;min-width:0">${birdSvg(b.color,b.stage,pose)}</span>`;
    const option=(key,label)=>`<button type="button" data-companion-family-choice="${key}" aria-pressed="${approach===key}" style="min-height:44px">${label}</button>`;
    const saved=storedCompanionFamilyMemory(world,entry,bird.id);
    const imitation=approach==='own'
      ?`<p data-companion-family-mirror="${escape(parent.id)}">${portrait(parent,childPose)} ${escape(parent.name)}も その しぐさを まねした。</p>`:'';
    const result=approach?`<div role="status" data-companion-family-result="${approach}"><p data-companion-family-child="${escape(bird.id)}">${portrait(bird,childPose)} ${escape(bird.name)}は、${line}</p>${imitation}</div>`:'';
    const record=saved?`<p tabindex="-1" data-companion-family-saved><strong>にっきに のこしたよ</strong> ${escape(eventText(world,saved))}</p>`
      :approach?`<button type="button" data-companion-family-save style="min-height:44px">この しぐさを にっきに のこす</button>`:'';
    return `<section data-companion-family-home="${escape(entry.id)}" data-view="${fieldViewRequest}" class="game-reply">
      <p data-companion-family-teacher="${escape(parent.id)}">${portrait(parent,parentPose)} <strong>にわで</strong> ${escape(eventText(world,entry))}</p>
      <p>${escape(bird.name)}は どうする？</p>
      <div class="game-talk-choices">${option('copy','まねする')}${option('own','じぶんで やってみる')}</div>
      ${result}${record}</section>`;
  }
  async function openCompanionMemory(button){
    const childId=button.dataset.companionDiaryChild;
    const id=childId?button.dataset.companionDiarySource:button.dataset.companionDiaryPlay;
    const available=w=>{
      const entry=companionDiaryEntry(w,id),bird=entry&&findBird(w,entry.ids[0]);
      if(childId)return entry?.kind===COMPANION_GARDEN_MEMORY?companionFamilyChildren(w,bird).find(child=>child.id===childId):null;
      return !w.encounters.raptor.active&&companionReady(w,bird)?bird:null;
    };
    if(panel!=='diary'||sheetOpen||document.hidden||document.body.dataset.gameViewBlocked||busy||fieldPending||
      !button.closest('[data-companion-diary],details[data-water-diary-card][open]')||!available(world))return;
    const begin=()=>{
      const bird=available(world);
      if(!bird)return;
      panel='garden';
      openBirdSheet(bird.id,null,null,null,{id,childId,previousBird:selected,played:false,approach:null});
      root.querySelector(childId?'[data-companion-family-choice]':'[data-companion-memory-act]')?.focus();
    };
    if(!diaryDiscoveryAtHome(world)){
      if(!childId)await bringDiaryHome(available,begin,{recognizeEndings:companionDiaryEntry(world,id).kind!==COMPANION_WATER_MEMORY});
      return;
    }
    begin();
  }
  function waterDiaryReady(w,birds){
    if(w.encounters.raptor.active||!birds.every(bird=>canFollowWaterHome(w,bird)))return false;
    if(diaryDiscoveryAtHome(w))return true;
    const view=companionWaterObservation(w,{selectedBirdId:birds[0].id});
    return !!view&&birds.every(bird=>w.encounters.gardenFriends.attendees.includes(bird.id));
  }
  function waterDiaryFamilies(w,entry){
    return entry.ids.flatMap((parentId,index)=>{
      const parent=findBird(w,parentId);
      return companionFamilyChildren(w,parent).filter(child=>!entry.ids.includes(child.id))
        .map(child=>({parent,child,index,key:parent.id+':'+child.id}));
    });
  }
  function familyWaterOutingButtons(w,pair,scene=null){
    if(!pair||w.encounters.active||w.encounters.queue.length)return '';
    return `<fieldset ${scene?`data-parent-water-days-outing="${escape(scene.id)}"`:''} style="min-width:0;margin:.55rem 0"><legend>${scene?companionWaterScenes[scene.data.choice]+'へ · 今日は どっちを 先に見る？':'水べで どっちを 先に見る？'}</legend><div class="game-talk-choices">${[['parent','親を 先に'],['child','子を 先に']].map(([first,text])=>`<button type="button" data-water-family-outing="${first}" data-water-family-key="${escape(pair.key)}" data-outing-world="${escape(w.worldId)}" data-outing-revision="${w.revision}" style="min-height:44px;white-space:normal">${text}</button>`).join('')}</div></fieldset>`;
  }
  function waterDiaryFamily(w,entry,base){
    const pairs=waterDiaryFamilies(w,entry),solo=entry.ids.length===1;
    if(!pairs.length)return '';
    const state=familyWaterPlay?.worldId===w.worldId&&familyWaterPlay.entryId===entry.id?familyWaterPlay:null;
    const pair=state?pairs.find(candidate=>candidate.key===state.key):pairs.length===1?pairs[0]:null;
    const choice=pair?state?.choice:null;
    const label=({parent,child})=>`親の ${diaryDiscoveryBirdLabel(parent,w.birds)} と 子の ${diaryDiscoveryBirdLabel(child,w.birds)}`;
    const options=pairs.length>1||!pair?`<div class="game-talk-choices">${pairs.map(candidate=>`<button type="button" data-water-family-pair="${candidate.key}" aria-pressed="${pair===candidate}" style="min-height:44px;overflow-wrap:anywhere">${label(candidate)}</button>`).join('')}</div>`:'';
    const surface=(value,text)=>`<button type="button" data-water-family-play="${value}" data-water-family-key="${pair.key}" aria-pressed="${choice===value}" style="min-height:44px;white-space:normal">${text}</button>`;
    const outing=familyWaterOutingButtons(w,pair);
    let now='';
    if(choice){
      const birds=[pair.parent,pair.child],replies=birds.map(bird=>companionWaterReply(bird,choice));
      const before=entry.data.replies[pair.index],same=before[0]===replies[1][0]&&before[1]===replies[1][1];
      const compared=choice===entry.data.choice?`<p data-water-family-match="${same}">子の しぐさは、あの日の 親と ${same?'おなじだね。':'ちがうね。'}</p>`:'';
      now=`<div data-water-family-now tabindex="-1"><p class="game-small"><strong>いまの ${companionWaterScenes[choice]}</strong></p>${renderWaterComparison(birds,choice,{base,replies,roles:['親','子']})}${compared}</div>`;
    }
    return `<details data-game-details="water-family-${escape(entry.id)}" data-water-family><summary style="min-height:44px">親子で 水べを のぞく</summary>${options}${pair?`<div data-water-family-current><p class="game-small" style="overflow-wrap:anywhere">${label(pair)}</p>${solo?'':`<div class="game-talk-choices">${surface('ripple','水の わを つくる')}${surface('mirror','水を そっと のぞく')}</div>`}</div>`:''}${now}${outing}</details>`;
  }
  function playWaterFamily(button){
    const book=button.closest('details[data-water-diary-card][open]'),section=button.closest('details[data-water-family][open]');
    if(panel!=='diary'||sheetOpen||document.hidden||document.body.dataset.gameViewBlocked||!book||!section)return;
    const entry=world.journal.find(row=>row.kind===COMPANION_WATER_MEMORY&&row.id===book.dataset.waterDiaryCard);
    if(!entry)return;
    const key=button.dataset.waterFamilyPair||button.dataset.waterFamilyKey,choice=button.dataset.waterFamilyPlay;
    if(!waterDiaryFamilies(world,entry).some(pair=>pair.key===key)||
      choice!==undefined&&(entry.ids.length===1||!Object.hasOwn(companionWaterScenes,choice)))return;
    familyWaterPlay={worldId:world.worldId,entryId:entry.id,key,choice};
    render();
    const selector=choice?'[data-water-family-now]':entry.ids.length===1?'[data-water-family-outing]':'[data-water-family-play]';
    const target=root.querySelector(`#game-water-diary-${entry.id} ${selector}`);
    target?.focus({preventScroll:true});
    target?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function currentParentWaterPair(w,entry){
    const [parent,child]=entry.ids.map(id=>w.birds.find(bird=>bird.id===id));
    return child?.parents.includes(parent?.id)&&waterDiaryReady(w,[parent,child])?[parent,child]:null;
  }
  const parentWaterPairKey=entry=>entry.ids.join(':');
  function otherParentWaterDay(first,second){
    return second?.kind===PARENT_WATER_MEMORY&&parentWaterPairKey(first)===parentWaterPairKey(second)&&
      Math.floor(first.tick/24)!==Math.floor(second.tick/24);
  }
  function parentWaterDayTitle(entry){
    const {choice,lead}=entry.data;
    return day(entry.tick)+' · '+companionWaterScenes[choice]+' · '+(lead==='parent'?'親':'子')+'が 先';
  }
  function parentWaterDayOuting(w,scene){
    const key=parentWaterSourceKey(scene);
    const source=w.journal.find(entry=>entry.kind===COMPANION_WATER_MEMORY&&
      companionWaterMemoryKey(entry.ids,entry.data.choice)===key);
    if(!source)return null;
    const pair=waterDiaryFamilies(w,source).find(candidate=>candidate.key===parentWaterPairKey(scene));
    return pair?{source,pair}:null;
  }
  function parentWaterDiaryDays(entry,scenes,roster,base){
    if(!scenes.some(candidate=>otherParentWaterDay(entry,candidate)))return '';
    const state=parentWaterDays?.worldId===world.worldId&&parentWaterDays.anchorId===entry.id?parentWaterDays:null;
    if(!state)return '<button type="button" data-parent-water-days="open" style="min-height:44px">この日と くらべる</button>';
    const candidates=scenes.filter(candidate=>otherParentWaterDay(entry,candidate)).sort((a,b)=>b.tick-a.tick);
    const selected=candidates.find(candidate=>candidate.id===state.pickId);
    const options=candidates.map(candidate=>`<button type="button" data-parent-water-day-id="${escape(candidate.id)}" aria-pressed="${candidate===selected}" style="min-height:44px;white-space:normal;overflow-wrap:anywhere">${parentWaterDayTitle(candidate)} · ${escape(candidate.result)}</button>`).join('');
    const panels=selected?[entry,selected].sort((a,b)=>a.tick-b.tick).map(scene=>{
      const {choice,stages,replies}=scene.data;
      const birds=scene.ids.map((id,index)=>({...roster.get(id),stage:stages[index]}));
      return `<section data-parent-water-saved-day="${escape(scene.id)}"><h5 class="game-small" style="margin:.6rem 0 .25rem;overflow-wrap:anywhere">${parentWaterDayTitle(scene)} · ${escape(scene.result)}</h5>${renderWaterComparison(birds,choice,{base,replies,roles:['親','子']})}</section>`;
    }).join(''):'';
    const outing=selected?familyWaterOutingButtons(world,parentWaterDayOuting(world,selected)?.pair,selected):'';
    return `<section data-parent-water-days-picker aria-label="べつの日と くらべる"><p class="game-small">べつの日を えらぼう</p><div class="game-talk-choices" role="group" aria-label="同じ親子の べつの日" style="grid-template-columns:minmax(0,1fr)">${options}</div>${panels?`<div tabindex="-1" data-parent-water-days-result>${panels}</div>`:''}${outing}<button type="button" data-parent-water-days="close" style="min-height:44px">くらべるのを とじる</button></section>`;
  }
  function chooseParentWaterDay(button){
    const scene=button.closest('details[data-parent-water-memory][open]');
    const action=button.dataset.parentWaterDays,id=button.dataset.parentWaterDayId;
    if(panel!=='diary'||sheetOpen||document.hidden||document.body.dataset.gameViewBlocked||!scene||
      !scene.closest('details[data-water-diary-card][open]'))return;
    const anchor=world.journal.find(row=>row.kind===PARENT_WATER_MEMORY&&row.id===scene.dataset.parentWaterMemory);
    if(!anchor)return;
    const state=parentWaterDays?.worldId===world.worldId&&parentWaterDays.anchorId===anchor.id?parentWaterDays:null;
    if(action==='open'){
      if(!world.journal.some(row=>otherParentWaterDay(anchor,row)))return;
      parentWaterDays={worldId:world.worldId,anchorId:anchor.id};
    }else{
      if(!state||!button.closest('[data-parent-water-days-picker]'))return;
      if(action==='close')parentWaterDays=null;
      else{
        if(!world.journal.some(row=>row.id===id&&otherParentWaterDay(anchor,row)))return;
        parentWaterDays={...state,pickId:id};
      }
    }
    render();
    const selector=action==='close'?'[data-parent-water-days="open"]':action==='open'?'[data-parent-water-day-id]':'[data-parent-water-days-result]';
    const target=root.querySelector(`#game-parent-water-${anchor.id} ${selector}`);
    target?.focus({preventScroll:true});
    target?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function parentWaterDiaryScenes(w,entries,roster,base,scenesByPair){
    return entries.map(entry=>{
      const {lead,choice,stages,replies,answer}=entry.data;
      const order=lead==='parent'?[0,1]:[1,0],roles=['親','子'];
      const past=order.map(index=>({...roster.get(entry.ids[index]),stage:stages[index]}));
      const pair=currentParentWaterPair(w,entry);
      const replay=pair&&parentWaterDiaryPlay?.worldId===w.worldId&&parentWaterDiaryPlay.entryId===entry.id
        ?parentWaterDiaryPlay.answer:null;
      const next=replay==='join'?'wait':replay==='wait'?'join':answer;
      const button=pair?`<button type="button" data-parent-water-diary-play="${next}" style="min-height:44px;white-space:normal">${replay?parentWaterAnswers[next]:'いまの ふたりを 見る'}</button>`:'';
      let now='';
      if(replay){
        const currentReplies=parentWaterReplies(pair,choice,lead,replay);
        const growth=order.filter(index=>stages[index]==='juvenile'&&pair[index].stage==='adult')
          .map(index=>`<p class="game-small">${roles[index]}の ${escape(pair[index].name)}は おとなの すがたに。</p>`).join('');
        now=`<div data-parent-water-diary-now="${replay}" tabindex="-1"><p class="game-small"><strong>いま · ${parentWaterAnswers[replay]}</strong></p>${renderWaterComparison(order.map(index=>pair[index]),choice,{base,replies:order.map(index=>currentReplies[index]),roles:order.map(index=>roles[index])})}${growth}</div>`;
      }
      const id=escape(entry.id);
      return `<details id="game-parent-water-${id}" data-game-details="parent-water-${id}" data-parent-water-memory="${id}"><summary style="min-height:44px;overflow-wrap:anywhere">${escape(past[0].name)}（${roles[order[0]]}）を 見て · ${entry.result}</summary><div data-parent-water-diary-past><p class="game-small">このときの すがた</p>${renderWaterComparison(past,choice,{base,replies:order.map(index=>replies[index]),roles:order.map(index=>roles[index])})}</div>${now}${button}${parentWaterDiaryDays(entry,scenesByPair.get(parentWaterPairKey(entry)),roster,base)}</details>`;
    }).join('');
  }
  function playParentWaterDiary(button){
    const card=button.closest('details[data-water-diary-card][open]');
    const scene=button.closest('details[data-parent-water-memory][open]');
    const answer=button.dataset.parentWaterDiaryPlay;
    if(panel!=='diary'||sheetOpen||document.hidden||document.body.dataset.gameViewBlocked||busy||fieldPending||
      !card||!scene||!Object.hasOwn(parentWaterAnswers,answer))return;
    const source=world.journal.find(row=>row.kind===COMPANION_WATER_MEMORY&&row.id===card.dataset.waterDiaryCard);
    const entry=world.journal.find(row=>row.kind===PARENT_WATER_MEMORY&&row.id===scene.dataset.parentWaterMemory);
    if(!source||!entry||parentWaterSourceKey(entry)!==companionWaterMemoryKey(source.ids,source.data.choice)||
      !currentParentWaterPair(world,entry))return;
    const returning=!!scene.querySelector('[data-parent-water-diary-now]');
    parentWaterDiaryPlay={worldId:world.worldId,entryId:entry.id,answer};
    render();
    const result=root.querySelector(`#game-parent-water-${entry.id} ${returning?'[data-parent-water-diary-play]':'[data-parent-water-diary-now]'}`);
    result?.focus({preventScroll:true});
    result?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function trailWaterReturn(w,birdId,eventId){
    const pick=trailPick;
    if(!birdId||!pick||pick.world!==w.worldId||pick.view!==fieldViewRequest||pick.id!==birdId||!pick.a||!pick.b)return '';
    const link=comparisonWaterCardLinks(w,memoryTrailToken(w),birdId,pick.a,pick.b).find(row=>row.eventId===eventId);
    if(!link)return '';
    return '<button type="button" data-trail-return="'+escape(eventId)+'" data-trail-return-view="'+fieldViewRequest+'" data-trail-return-world="'+escape(w.worldId)+'" data-trail-return-rev="'+w.revision+'" style="min-height:44px;max-width:100%;white-space:normal">見くらべに もどる</button>';
  }
  async function returnTrailWater(button){
    const id=diaryBirdId(),view=fieldViewRequest,pick=trailPick,eventId=button.dataset.trailReturn;
    const card=button.closest('details[data-water-diary-card][open]');
    const current=()=>alive&&panel==='diary'&&id&&diaryBirdId()===id&&!button.disabled&&!sheetOpen&&!fieldPending&&!economyPending&&!document.hidden&&!document.body.dataset.gameViewBlocked&&!endingPlayer?.active()&&
      view===fieldViewRequest&&pick===trailPick&&pick?.world===world.worldId&&pick?.id===id&&pick?.view===view&&button.dataset.trailReturnView===String(view)&&button.dataset.trailReturnWorld===world.worldId&&button.dataset.trailReturnRev===String(world.revision)&&
      card?.open&&root.contains(card)&&card.contains(button)&&card.dataset.waterDiaryCard===eventId&&
      comparisonWaterCardLinks(world,memoryTrailToken(world),id,pick.a,pick.b).some(row=>row.eventId===eventId);
    if(!current()||busy&&(!await settlePresentationPoll()||!current()))return;
    const trail=[...root.querySelectorAll('details[data-trail]')].find(value=>value.dataset.trail===id&&value.dataset.trailWorld===world.worldId&&value.dataset.trailView===String(view));
    if(!trail)return;
    trail.open=true;
    const focus=trail.querySelector('[data-trail-body]');
    focus?.focus({preventScroll:true});focus?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function waterDiary(w,birdId){
    const scenesBySource=new Map(),scenesByPair=new Map();
    for(const entry of w.journal){
      if(entry.kind!==PARENT_WATER_MEMORY)continue;
      const pairKey=parentWaterPairKey(entry),pairScenes=scenesByPair.get(pairKey)||[];
      pairScenes.push(entry);scenesByPair.set(pairKey,pairScenes);
      const key=parentWaterSourceKey(entry),scenes=scenesBySource.get(key)||[];
      scenes.push(entry);scenesBySource.set(key,scenes);
    }
    const scenesFor=entry=>scenesBySource.get(companionWaterMemoryKey(entry.ids,entry.data.choice))||[];
    const entries=w.journal.filter(entry=>entry.kind===COMPANION_WATER_MEMORY&&
      (!birdId||entry.ids.includes(birdId)||scenesFor(entry).some(scene=>scene.ids.includes(birdId))));
    if(!entries.length)return '';
    const all=allBirds(w),roster=new Map(all.map(bird=>[bird.id,bird])),base=new URL('../',GAME_ART).href;
    const heading=entries.some(entry=>entry.ids.length===1)?'水べの おもいで':'ふたりの 水べ';
    return `<section class="leaf-gift leaf-gift-diary" aria-label="${heading}"><h4>${heading}</h4><ol class="game-diary">${entries.reverse().map(entry=>{
      const birds=entry.ids.map(id=>roster.get(id)),id=escape(entry.id),{choice,replies,stages}=entry.data;
      const past=birds.map((bird,index)=>({...bird,stage:stages[index]}));
      if(birds.length===1){
        const bird=birds[0],play=companionReady(w,bird)&&!w.encounters.raptor.active
          ?`<button type="button" data-companion-diary-play="${id}" style="min-height:44px">おうちで あそぶ</button>`:'';
        const art=soloWaterArtMemory(entry)&&roomArtMemoryReference(w,entry)?`<button type="button" data-game-event-art="${id}" style="min-height:44px">この日の えを かく</button>`:'';
        return `<li><details id="game-water-diary-${id}" data-water-diary-card="${id}" data-game-details="water-diary-${id}"><summary style="min-height:44px;overflow-wrap:anywhere">${diaryDiscoveryBirdLabel(bird,all)}と ${companionWaterScenes[choice]}</summary><div data-water-diary-past><p class="game-small"><strong>あの日の ${companionWaterScenes[choice]}</strong></p>${renderWaterComparison(past,choice,{base,replies})}</div>${play}${art}${waterDiaryFamily(w,entry,base)}</details></li>`;
      }
      const anchor=birdId||entry.ids[0];
      const canDraw=entry.ids.includes(anchor)&&!w.guestFriendships?.active&&w.field.place!=='friend'&&!w.encounters.raptor.active;
      const paint=canDraw?`<div role="group" aria-label="あの日の 絵を かく" data-water-paint="${escape(anchor)}" data-world="${escape(w.worldId)}" data-rev="${w.revision}" data-view="${fieldViewRequest}" style="display:flex;flex-wrap:wrap;gap:6px;margin-block:10px"><strong style="flex-basis:100%">どっちを 絵にする？</strong><button type="button" data-water-focus="water" style="min-height:46px;white-space:normal">水べの けしき</button><button type="button" data-water-focus="birds" style="min-height:46px;white-space:normal">ふたりの きろく</button></div>`:'';
      const ready=waterDiaryReady(w,birds);
      const replay=ready&&waterDiaryPlay?.worldId===w.worldId&&waterDiaryPlay.entryId===entry.id?waterDiaryPlay.choice:null;
      const button=(value,label)=>`<button type="button" data-water-diary-play="${value}" aria-pressed="${replay===value}" style="min-height:44px;white-space:normal">${label}</button>`;
      const saved=parentWaterDiaryScenes(w,scenesFor(entry).filter(scene=>!birdId||entry.ids.includes(birdId)||scene.ids.includes(birdId)),roster,base,scenesByPair);
      const reunion=friendWaterReunion(w,entry);
      const outing=reunion?`<div role="group" aria-label="${diaryDiscoveryBirdLabel(reunion[0],all)}と また いっしょに にわへ" style="margin:.45rem 0"><p class="game-small"><strong>また いっしょに にわへ</strong></p><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.4rem">${Object.entries(friendGardenOptions).map(([place,{label}])=>`<button type="button" data-water-diary-outing="${place}" data-outing-world="${escape(w.worldId)}" data-outing-revision="${w.revision}" style="min-height:44px;min-width:0;white-space:normal">${label}</button>`).join('')}</div></div>`:'';
      const controls=ready?`<p class="game-small"><strong>ふたりで もういちど</strong></p><div class="game-talk-choices">${button('ripple','水の わを つくる')}${button('mirror','水を そっと のぞく')}</div>`:'<p class="game-small">この日の しぐさを ここで 見られるよ。</p>';
      return `<li><details id="game-water-diary-${id}" data-water-diary-card="${id}" data-game-details="water-diary-${id}"><summary style="min-height:44px;overflow-wrap:anywhere">${birds.map(bird=>diaryDiscoveryBirdLabel(bird,all)).join('と')}と ${companionWaterScenes[choice]}</summary><div data-water-diary-past><p class="game-small"><strong>あの日の ${companionWaterScenes[choice]}</strong></p>${renderWaterComparison(past,choice,{base,replies})}</div>${outing||controls}${replay?`<div data-water-diary-now tabindex="-1"><p class="game-small"><strong>いまの ${companionWaterScenes[replay]}</strong></p>${renderWaterComparison(birds,replay,{base})}</div>`:''}${paint}${trailWaterReturn(w,birdId,entry.id)}${waterDiaryFamily(w,entry,base)}${saved}</details></li>`;
    }).join('')}</ol></section>`;
  }
  async function paintWaterDiary(button){
    const card=button.closest('details[data-water-diary-card][open]'),panelEl=button.closest('[data-water-paint]');
    if(!card||!panelEl||store.mode==='memory')return;
    const {world:worldId,rev,view,waterPaint:subjectId}=panelEl.dataset;
    const eventId=card.dataset.waterDiaryCard,focus=button.dataset.waterFocus,bird=diaryBirdId();
    const current=()=>alive&&panel==='diary'&&!sheetOpen&&!fieldPending&&!economyPending&&!document.hidden&&
      !document.body.dataset.gameViewBlocked&&!endingPlayer?.active()&&!button.disabled&&
      !world.guestFriendships?.active&&world.field.place!=='friend'&&!world.encounters.raptor.active&&
      card.open&&root.contains(card)&&card.contains(button)&&card.dataset.waterDiaryCard===eventId&&
      worldId===world.worldId&&rev===String(world.revision)&&view===String(fieldViewRequest)&&
      bird===diaryBirdId()&&(!bird||bird===subjectId)&&focus===button.dataset.waterFocus&&['water','birds'].includes(focus);
    if(!current()||busy&&(!await settlePresentationPoll()||!current()))return;
    const row=savedPairWaterObservation(world,memoryTrailToken(world),eventId);
    if(!row?.participants.some(p=>p.id===subjectId))return;
    cancelCareEffects();
    goArt({source:'game',event:'pair-water-card',selection:{worldId,revision:world.revision,subjectId,eventId,focus}});
  }
  async function revisitDiaryWater(button){
    const card=button.closest('details[data-water-diary-card][open]');
    const first=button.dataset.waterFamilyOuting,place=first?'mizukagami':button.dataset.waterDiaryOuting;
    const comparison=button.closest('[data-parent-water-days-outing]');
    const anchor=comparison?.closest('details[data-parent-water-memory][open]');
    const selection=comparison?parentWaterDays:null;
    if(comparison&&(!anchor||!comparison.closest('[data-parent-water-days-picker]')||
      selection?.worldId!==world.worldId||selection?.anchorId!==anchor.dataset.parentWaterMemory||
      selection?.pickId!==comparison.dataset.parentWaterDaysOuting))return;
    if(first&&(!['parent','child'].includes(first)||!comparison&&!button.closest('details[data-water-family][open]')))return;
    const expected={worldId:button.dataset.outingWorld,revision:Number(button.dataset.outingRevision)};
    if(!card||panel!=='diary'||sheetOpen||fieldPending||document.hidden||document.body.dataset.gameViewBlocked||
      endingPlayer?.active()||!Object.hasOwn(friendGardenOptions,place))return;
    const view=fieldViewRequest;
    const current=()=>alive&&panel==='diary'&&!sheetOpen&&view===fieldViewRequest&&!document.hidden&&
      !document.body.dataset.gameViewBlocked&&!endingPlayer?.active()&&
      (!selection||parentWaterDays===selection&&anchor.open&&root.contains(comparison));
    if(busy&&(!await settlePresentationPoll()||!current()))return;
    if(fieldPending||!current()||!root.contains(card)||!card.open||
      world.worldId!==expected.worldId||world.revision!==expected.revision)return;
    fieldPending=true;button.disabled=true;
    let trip;
    try{
      const committed=await mutate(w=>{
        if(w.worldId!==expected.worldId||w.revision!==expected.revision)return w;
        const entry=w.journal.find(e=>e.id===card.dataset.waterDiaryCard);
        if(entry?.kind!==COMPANION_WATER_MEMORY||(!first&&entry.ids.length!==2))return w;
        // Keep an incomplete outing out of the saved world.
        const next={...w,encounters:structuredClone(w.encounters)};
        if(first){
          let source=entry,pair;
          if(selection){
            const firstDay=w.journal.find(row=>row.kind===PARENT_WATER_MEMORY&&row.id===selection.anchorId);
            const picked=w.journal.find(row=>row.id===selection.pickId);
            if(!firstDay||!otherParentWaterDay(firstDay,picked)||
              parentWaterSourceKey(firstDay)!==companionWaterMemoryKey(entry.ids,entry.data.choice))return w;
            const outing=parentWaterDayOuting(w,picked);
            if(!outing||outing.pair.key!==button.dataset.waterFamilyKey)return w;
            ({source,pair}=outing);
          }else pair=waterDiaryFamilies(w,source).find(candidate=>candidate.key===button.dataset.waterFamilyKey);
          if(!pair||w.encounters.active||w.encounters.queue.length||encounterController?.hasCrowPending())return w;
          const {parent,child,index}=pair,attendees=[parent.id,child.id];
          const crow=crowAtOuting(w,place,attendees);
          if(crow?.retreat||crow?.phase==='visiting')return w;
          if(!encounterSystem.selectGarden(next,place,economyToken(next)).changed||next.encounters.active||next.encounters.queue.length)return w;
          // Attendees belong to this outing; the regular companion preferences stay in place.
          next.encounters.gardenFriends.attendees=attendees;
          trip={worldId:next.worldId,visits:next.encounters.garden.visits[place],parentId:parent.id,childId:child.id,
            choice:source.data.choice,first,sourceId:source.id,peerId:source.ids[1-index]};
          return next;
        }
        const pair=friendWaterReunion(w,entry);
        if(!pair)return w;
        if(next.encounters.garden.open)encounterSystem.leaveGarden(next,economyToken(next));
        travelTo(next,'friend',pair[0].id);
        if(!encounterSystem.selectGarden(next,place,economyToken(next)).changed||!friendWaterReunion(next,entry))return w;
        const candidate={worldId:next.worldId,enteredTick:next.field.enteredTick,hostId:pair[0].id,guestId:pair[1].id,
          place,visits:next.encounters.garden.visits[place],choice:place==='mizukagami'?entry.data.choice:null};
        if(!friendGardenBirds(next,candidate))return w;
        trip=candidate;
        return next;
      },'',current,{bump:false,advanceCurrent:false,recognizeEndings:false,renderAfter:false});
      if(!current())return;
      if(!committed||!trip){
        if(committed)setMessage('いまは この日の しぐさを 日記で 見よう。');
        render();
        const next=root.querySelector(`#game-water-diary-${card.dataset.waterDiaryCard} summary`);
        next?.focus({preventScroll:true});
        return;
      }
      fieldViewRequest++;cancelCareEffects();panel='outdoors';encounterMode='outdoors';setMessage('');render();
      if(first)encounterController?.showFamilyWater(trip);
      else encounterController?.showFriendGarden(trip);
    }finally{fieldPending=false;if(button.isConnected)button.disabled=false;}
  }
  function playWaterDiary(button){
    const card=button.closest('details[data-water-diary-card][open]'),choice=button.dataset.waterDiaryPlay;
    if(panel!=='diary'||sheetOpen||document.hidden||document.body.dataset.gameViewBlocked||
      !card||!Object.hasOwn(companionWaterScenes,choice))return;
    const entry=world.journal.find(row=>row.kind===COMPANION_WATER_MEMORY&&row.id===card.dataset.waterDiaryCard);
    if(!entry||entry.ids.length!==2||!waterDiaryReady(world,entry.ids.map(id=>findBird(world,id))))return;
    waterDiaryPlay={worldId:world.worldId,entryId:entry.id,choice};
    render();
    const result=root.querySelector(`#game-water-diary-${entry.id} [data-water-diary-now]`);
    result?.focus({preventScroll:true});
    result?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function friendVisitDiary(w,birdId){
    const entries=w.journal.filter(e=>e.kind===FRIEND_VISIT_MEMORY&&(!birdId||e.ids.includes(birdId)));
    if(!entries.length)return '';
    const birds=allBirds(w),byId=new Map(birds.map(b=>[b.id,b]));
    return `<section class="leaf-gift leaf-gift-diary"><h4>友だちの おうち</h4><ol class="game-diary">${entries.reverse().map(entry=>{
      const poses=entry.ids.map((id,i)=>{const bird=byId.get(id);
        return `<span style="display:grid;justify-items:center"><span class="game-mini-bird" style="width:48px" aria-hidden="true">${birdSvg(bird.color,entry.data.stages[i],entry.data.poses[i])}</span><small>${diaryDiscoveryBirdLabel(bird,birds)}</small></span>`;
      }).join('');
      const host=friendHomeHost(w,entry.ids[0]);
      const visit=host&&!w.encounters.raptor.active?`<button type="button" data-friend-diary-visit="${escape(entry.id)}" data-field-travel="friend" style="min-height:44px">${w.field.place==='friend'&&w.field.hostId===host.id?'おへやに もどる':'また あいにいく'}</button>`:'';
      return `<li data-friend-diary-card="${escape(entry.id)}"><strong>${diaryDiscoveryBirdLabel(byId.get(entry.ids[0]),birds)}の おうち</strong><div style="display:flex;justify-content:center;gap:${entry.data.choice==='together'?'.5rem':'1.5rem'}">${poses}</div><p>${escape(entry.result)}</p>${visit}</li>`;
    }).join('')}</ol></section>`;
  }
  function diaryGrowthRecord(birdId){
    const bird=findBird(world,birdId);
    if(bird?.home!=='resident'||!['juvenile','adult'].includes(bird.stage)||
      !isAlive(world,bird)||lifeStatus(world,bird)?.condition)return null;
    const own=entry=>entry.ids[0]===bird.id;
    const entry=world.journal.find(e=>e.kind==='hatch'&&own(e))??
      (bird.stage==='adult'?world.journal.find(e=>e.kind==='grow'&&e.data.stage==='juvenile'&&own(e)):null);
    return entry?{bird,entry,past:entry.kind==='hatch'?'chick':'juvenile'}:null;
  }
  function diaryGrowthKey({bird,entry}){
    return JSON.stringify([world.worldId,bird.id,entry.id,bird.stage,fieldViewRequest]);
  }
  function matchesGrowthRecord(record,memory){
    return record?.entry.id===memory.entryId&&record.bird.stage===memory.stage;
  }
  function growthHomeAvailable(){
    return diaryDiscoveryAtHome(world)&&!world.encounters.raptor.active;
  }
  function focusGrowthDiary(){
    const card=root.querySelector('[data-diary-growth-key]');
    if(!card){focusPanel();return;}
    card.open=true;
    const target=card.querySelector('[data-diary-growth-home]')||card.querySelector('summary');
    target.focus({preventScroll:true});target.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function currentGrowthHome(bird){
    const memory=sheetReturn?.growth;
    if(!memory||!sheetOpen||panel!=='garden'||!growthHomeAvailable()||sheetReturn.worldId!==world.worldId||
      selected!==bird?.id||sheetReturn.birdId!==bird.id)return null;
    return matchesGrowthRecord(diaryGrowthRecord(bird.id),memory)?memory:null;
  }
  function gentleHomeReply(bird,choice){
    if(bird.action.kind==='nest')return ['rest','すの中で そっと すごしたよ。'];
    if(bird.needs.energy<60||bird.needs.food<60)return choice==='wait'
      ?['rest','そばで ふわっと まるく なったよ。']:['left','こえに きづいて、そっと こっちを 見たよ。'];
    return (growthNow[bird.preference]??growthNow['静かな枝'])[choice];
  }
  function homeComparisonPeers(bird){
    if(!sheetOpen||panel!=='garden'||!sheetReturn||sheetReturn.worldId!==world.worldId||
      selected!==bird?.id||world.encounters.raptor.active||
      sheetReturn.discovery||sheetReturn.homeExchange||sheetReturn.companionMemory||sheetReturn.growth)return [];
    return homeCompanionCandidates(world,bird);
  }
  const pairGuideChoices={
    '水浴び':{place:'mizukagami',choice:'ripple',label:'水の わ'},
    'おしゃべり':{place:'mizukagami',choice:'mirror',label:'水に うつる かお'},
    '探検':{place:'komorebi',choice:'look',label:'えだの ひかり'},
    '静かな枝':{place:'komorebi',choice:'listen',label:'ゆれる はっぱ'}
  };
  function pairGuideSafePlan(w,lead,peer,plan){
    const {garden,active,queue,raptor}=w.encounters;
    const ready=bird=>companionReady(w,bird)&&bird.needs.energy>=40&&bird.action.kind!=='nest';
    if(w.field.place!=='home'||garden.open||active||queue.length||raptor.active||
      !ready(lead)||!ready(peer)||lead.id===peer.id)return null;
    if(!plan)return null;
    const crow=crowAtOuting(w,plan.place,[lead.id,peer.id]);
    return crow?.retreat||crow?.phase==='visiting'?null:plan;
  }
  function pairGuideOffer(w,lead,peer){
    return pairGuideSafePlan(w,lead,peer,pairGuideChoices[lead?.preference]);
  }
  function pairGuideButtons(bird,peer){
    const buttons=[[bird,peer],[peer,bird]].map(([lead,other])=>{
      const plan=pairGuideOffer(world,lead,other);
      return plan?`<button type="button" data-home-pair-guide="${escape(lead.id)}" data-guide-choice="${plan.choice}" style="min-height:44px;min-width:0;white-space:normal;overflow-wrap:anywhere"><strong>${diaryDiscoveryBirdLabel(lead,world.birds)}</strong><br>${plan.label}</button>`:'';
    }).join('');
    return buttons?`<div role="group" aria-label="ふたりで にわへ"><p class="game-small"><strong>ふたりで にわへ</strong></p><div class="game-talk-choices">${buttons}</div></div>`:'';
  }
  async function followHomePair(button){
    const card=button.closest('.game-bird-sheet[open] [data-home-compare][open]');
    const origin=sheetReturn,state=origin?.comparison,worldId=world.worldId,view=fieldViewRequest;
    const first=selected,leadId=button.dataset.homePairGuide,choice=button.dataset.guideChoice;
    if(!card||Number(card.dataset.view)!==view||card.dataset.homeCompare!==first||!state?.choice||
      state.view!==view||![first,state.peerId].includes(leadId))return;
    const peerId=leadId===first?state.peerId:first;
    const current=()=>alive&&world.worldId===worldId&&sheetOpen&&panel==='garden'&&selected===first&&
      fieldViewRequest===view&&sheetReturn===origin&&origin.comparison===state&&!document.hidden&&
      !document.body.dataset.gameViewBlocked&&!endingPlayer?.active()&&
      root.querySelector('.game-bird-sheet[open] [data-home-compare][open]')?.dataset.homeCompare===first;
    if(fieldPending||careRub||!current()||busy&&(!await settlePresentationPoll()||!current())||fieldPending)return;
    const plan=pairGuideOffer(world,findBird(world,leadId),findBird(world,peerId));
    if(!plan||plan.choice!==choice)return;
    await commitHomePairGuide(button,leadId,peerId,plan,current,
      w=>pairGuideOffer(w,findBird(w,leadId),findBird(w,peerId)),'[data-home-compare][open] [data-home-pair-guide]');
  }
  async function followFurnitureGarden(button,pair,picks){
    const [first,peer]=pair.birds,leadId=button.dataset.homeFurnitureGuide;
    const peerId=leadId===first.id?peer.id:first.id,worldId=world.worldId,view=fieldViewRequest,origin=sheetReturn;
    const offer=w=>{
      const a=findBird(w,first.id),b=findBird(w,peer.id);
      if(!a||!b||a.bornTick!==first.bornTick||b.bornTick!==peer.bornTick||a.stage!==first.stage||b.stage!==peer.stage)return null;
      return homeFurnitureGardenOffer(w,a,b,picks,leadId);
    };
    const plan=offer(world);
    const current=()=>alive&&world.worldId===worldId&&sheetOpen&&panel==='garden'&&selected===first.id&&
      fieldViewRequest===view&&sheetReturn===origin&&!document.hidden&&!document.body.dataset.gameViewBlocked&&
      !endingPlayer?.active()&&!!root.querySelector('.game-bird-sheet[open] .game-sheet-talk[open]');
    if(!plan||plan.place!==button.dataset.homeFurniturePlace||plan.choice!==button.dataset.homeFurnitureObservation||!current())return;
    const turn=homeFurnitureTurn;
    delete turn.gardenRetry;
    await commitHomePairGuide(button,leadId,peerId,plan,current,offer,'[data-home-furniture-action=pair-garden]',()=>{
      if(homeFurnitureTurn===turn&&turn.peerKey===pair.key)
        turn.gardenRetry=JSON.stringify([leadId,plan.place,plan.choice]);
    });
  }
  async function commitHomePairGuide(button,leadId,peerId,plan,current,offer,focusSelector,onFailure){
    const worldId=world.worldId,choice=plan.choice,expected=economyToken(world);
    let trip,committed;
    fieldPending=true;button.disabled=true;
    try{
      committed=await mutate(w=>{
        if(w.worldId!==expected.worldId||w.revision!==expected.revision||encounterController?.hasCrowPending()||
          offer(w)!==plan)return w;
        const next={...w,encounters:structuredClone(w.encounters)};
        const {place}=plan;
        if(!encounterSystem.selectGarden(next,place,expected).changed||next.encounters.active||next.encounters.queue.length)return w;
        next.encounters.gardenFriends.attendees=[leadId,peerId];
        trip={worldId,place,choice,leadId,peerId,visits:next.encounters.garden.visits[place]};
        return next;
      },'',current,{bump:false,advanceCurrent:false,recognizeEndings:false,renderAfter:false});
    }finally{fieldPending=false;if(button.isConnected)button.disabled=false;}
    if(!current())return;
    if(!committed||!trip){
      if(!committed&&error==='この操作を保存できませんでした。')onFailure?.();
      if(committed)setMessage('いまは おうちで すごそう。');
      render();
      root.querySelector(focusSelector)?.focus({preventScroll:true});
      return;
    }
    fieldViewRequest++;cancelCareEffects();selected=leadId;sheetOpen=false;panel='outdoors';encounterMode='outdoors';setMessage('');
    root.querySelector('.game-bird-sheet[open]')?.close();
    render();
    document.dispatchEvent(new document.defaultView.CustomEvent('buncho-show-play-choices'));
    if(!encounterController?.showPairGuide(trip))focusPanel();
  }
  function renderHomeComparison(bird){
    const peers=homeComparisonPeers(bird),view=fieldViewRequest;
    const state=sheetReturn?.comparison;
    const peer=state?.view===view&&peers.find(item=>item.id===state.peerId);
    if(state&&!peer)delete sheetReturn.comparison;
    if(!peers.length)return '';
    const label=bird=>diaryDiscoveryBirdLabel(bird,world.birds);
    const tile=(item,reply)=>`<span data-home-compare-bird="${escape(item.id)}" data-pose="${reply?.[0]||''}" style="display:block;min-width:0;text-align:center;overflow-wrap:anywhere"><span class="game-mini-bird" aria-hidden="true" style="display:block;width:48px;margin:.15rem auto">${birdSvg(item.color,item.stage,reply?.[0]||'left')}</span><strong>${label(item)}</strong>${reply?`<span style="display:block;margin:.2rem 0">${escape(reply[1])}</span>`:''}</span>`;
    const controls=peer?`<div role="group" aria-label="ふたりに おなじ あいず" class="game-talk-choices" style="grid-template-columns:repeat(2,minmax(0,1fr))">${Object.entries(growthChoices).map(([id,name])=>`<button type="button" data-home-compare-action="${id}" aria-pressed="${state.choice===id}" style="min-height:44px;min-width:0;white-space:normal">${name}</button>`).join('')}</div>
      <div data-home-compare-result="${state.choice||''}" tabindex="-1" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.45rem;margin:.4rem 0" ${state.choice?'role="status"':''}>${tile(bird,state.replies?.[0])}${tile(peer,state.replies?.[1])}</div>
      ${state.choice?pairGuideButtons(bird,peer):''}
      <button type="button" data-home-compare-change style="min-height:44px">あいてを かえる</button>`:
      `<p class="game-small"><strong>${label(bird)}</strong>と、もう 1羽 えらぶ</p><div role="group" aria-label="もう 1羽 えらぶ" class="game-talk-choices">${peers.map(other=>`<button type="button" data-home-compare-peer="${escape(other.id)}" style="min-height:44px;min-width:0;white-space:normal;overflow-wrap:anywhere">${tile(other)}</button>`).join('')}</div>`;
    const opened=root.querySelector('.game-bird-sheet[open] [data-home-compare][open]')?.dataset.view===String(view);
    return `<details data-game-details="home-compare-${view}" data-home-compare="${escape(bird.id)}" data-view="${view}" style="margin:.4rem 0"><summary style="min-height:44px;padding:.45rem 0">ふたりの しぐさを みる</summary>${opened?controls:`<template>${controls}</template>`}</details>`;
  }
  function openHomeComparison(event){
    const card=event.target;
    if(alive&&card.matches('.game-bird-sheet[open] [data-home-compare][open]')){
      const content=card.querySelector('template');
      if(content)content.replaceWith(content.content);
    }
  }
  async function playHomeComparison(button){
    const card=button.closest('.game-bird-sheet[open] [data-home-compare][open]');
    const origin=sheetReturn,birdId=selected,view=fieldViewRequest,before=origin?.comparison;
    if(!card||card.dataset.homeCompare!==birdId||Number(card.dataset.view)!==view)return;
    const current=()=>{
      const open=root.querySelector('.game-bird-sheet[open] [data-home-compare][open]');
      return alive&&origin===sheetReturn&&before===origin?.comparison&&view===fieldViewRequest&&selected===birdId&&
        open?.dataset.homeCompare===birdId&&!document.hidden&&!document.body.dataset.gameViewBlocked&&!fieldPending;
    };
    if(!current()||busy&&(!await settlePresentationPoll()||!current()))return;
    const bird=chosen(),peers=homeComparisonPeers(bird);
    if(!peers.length)return;
    const {homeCompareAction:choice,homeComparePeer:peerId}=button.dataset;
    const peer=peers.find(item=>item.id===(peerId||before?.peerId));
    let target;
    if(peerId&&peer){
      origin.comparison={view,peerId};
      target='[data-home-compare-action]';
    }else if(button.hasAttribute('data-home-compare-change')){
      delete origin.comparison;
      target='[data-home-compare-peer]';
    }else if(peer&&before?.view===view&&Object.hasOwn(growthChoices,choice)){
      origin.comparison={view,peerId:peer.id,choice,replies:[gentleHomeReply(bird,choice),gentleHomeReply(peer,choice)]};
      target='[data-home-compare-result]';
    }else return;
    render();
    const focus=root.querySelector('.game-bird-sheet [data-home-compare] '+target);
    focus?.focus({preventScroll:true});
    focus?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  // A genuine hatch record, and the child's current blood relationship,
  // must both identify the parent. This little encounter never writes a save.
  function growthParents(bird){
    if(!bird||bird.stage!=='adult')return [];
    const record=diaryGrowthRecord(bird.id);
    if(record?.entry.kind!=='hatch')return [];
    return world.birds.filter(parent=>parent.id!==bird.id&&parent.stage==='adult'&&
      bird.parents.includes(parent.id)&&record.entry.ids.slice(1).includes(parent.id)&&companionReady(world,parent));
  }
  function growthParentReplies(bird,parent,choice,signal){
    const resting=b=>b.action.kind==='nest'||b.needs.food<60||b.needs.energy<60;
    const close=choice==='stay'||resting(bird);
    const own=close?['rest','そばで ふわっと まるくなった。']:gentleHomeReply(bird,signal);
    if(resting(parent)||close)return [own,['rest',parent.action.kind==='nest'?'すの中で そっと すごした。':'そばで ゆっくり ひとやすみ。']];
    const reply={
      '水浴び':['preen','羽を すいっと ととのえて こたえた。'],
      '探検':['tilt','くびを かしげて、じっと 見た。'],
      'おしゃべり':['left','「ピピッ」と こえを かえした。'],
      '静かな枝':['left','そっと かおを むけて 見まもった。']
    };
    return [own,reply[parent.preference]??reply['静かな枝']];
  }
  function renderGrowthParents(bird,memory){
    if(!memory.reply)return '';
    const parents=growthParents(bird);
    if(!parents.length){delete memory.parentPlay;return '';}
    const state=memory.parentPlay;
    const parent=parents.find(item=>item.id===state?.id);
    if(state&&!parent)delete memory.parentPlay;
    const choice=parent&&state.revision===world.revision?state.choice:null;
    const name=item=>diaryDiscoveryBirdLabel(item,allBirds(world));
    const buttons=parents.map(item=>`<button type="button" data-growth-parent-select="${escape(item.id)}" aria-pressed="${item.id===parent?.id}" style="min-height:44px;min-width:0;overflow-wrap:anywhere">${name(item)}<br>おや</button>`).join('');
    const actions=parent?`<div class="game-talk-choices" role="group" aria-label="おやと すごす"><button type="button" data-growth-parent-action="show" aria-pressed="${choice==='show'}" style="min-height:44px;white-space:normal">この しぐさを 見せる</button><button type="button" data-growth-parent-action="stay" aria-pressed="${choice==='stay'}" style="min-height:44px;white-space:normal">となりで やすむ</button></div>`:'';
    const replies=choice?growthParentReplies(bird,parent,choice,memory.choice):null;
    const result=replies?`<div data-growth-parent-result="${choice}" role="status" tabindex="-1" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.4rem">${[bird,parent].map((item,i)=>`<div data-growth-parent-bird="${escape(item.id)}" data-pose="${replies[i][0]}" style="min-width:0;text-align:center;overflow-wrap:anywhere"><small>${i?'おやの いま':'おおきく なった いま'}</small><span class="game-mini-bird" aria-hidden="true" style="display:block;width:48px;margin:.15rem auto">${birdSvg(item.color,item.stage,replies[i][0])}</span><strong>${name(item)}</strong><p style="margin:.2rem 0">${escape(replies[i][1])}</p></div>`).join('')}</div>`:'';
    return `<section data-growth-parents="${escape(bird.id)}" aria-label="おやに あう" style="margin-top:.6rem"><p class="game-small"><strong>うまれた日の日記に いる おやへ</strong></p><div role="group" aria-label="おやを えらぶ" class="game-talk-choices">${buttons}</div>${actions}${result}</section>`;
  }
  async function playGrowthParent(button){
    const card=button.closest('.game-bird-sheet[open] [data-growth-home]');
    if(!card||!root.contains(button))return;
    const bird=chosen(),memory=currentGrowthHome(bird),view=fieldViewRequest,prior=memory?.parentPlay;
    const current=()=>alive&&memory?.reply&&currentGrowthHome(chosen())===memory&&memory.parentPlay===prior&&
      fieldViewRequest===view&&Number(card.dataset.growthHomeView)===view&&root.querySelector('.game-bird-sheet[open] [data-growth-parents]')?.dataset.growthParents===bird.id&&
      !fieldPending&&!document.hidden&&!document.body.dataset.gameViewBlocked;
    if(!current()||busy&&(!await settlePresentationPoll()||!current()))return;
    const {growthParentSelect:id,growthParentAction:choice}=button.dataset;
    const parent=growthParents(chosen()).find(item=>item.id===(id||prior?.id));
    if(!parent)return;
    if(id){delete memory.siblingPlay;memory.parentPlay={id:parent.id};}
    else if(['show','stay'].includes(choice))memory.parentPlay={id:parent.id,choice,revision:world.revision};
    else return;
    render();
    const focus=root.querySelector(id?'[data-growth-parent-action]':'[data-growth-parent-result]');
    focus?.focus({preventScroll:true});focus?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  // Both current parent IDs and the two actual hatch records must agree.
  // A missing historical record is not manufactured into a family memory.
  function growthSiblings(bird){
    const first=diaryGrowthRecord(bird?.id);
    if(first?.entry.kind!=='hatch'||!companionReady(world,bird))return [];
    const recorded=bird.parents.filter(id=>first.entry.ids.slice(1).includes(id));
    return world.birds.filter(peer=>{
      if(peer.id===bird.id||!companionReady(world,peer))return false;
      const hatch=diaryGrowthRecord(peer.id)?.entry;
      return hatch?.kind==='hatch'&&recorded.some(id=>peer.parents.includes(id)&&hatch.ids.slice(1).includes(id));
    });
  }
  function growthSiblingReady(bird,peer){
    return [bird,peer].every((item,i)=>{
      const relation=item.relations[(i?bird:peer).id];
      return companionGladeCanObserve(item)&&
        !(item.personality.caution>62&&(relation?.trust??0)<40&&(relation?.meetings??0)<3);
    });
  }
  function growthSiblingReplies(bird,peer,memory,choice){
    const calm=()=>['rest','そばで そっと ひとやすみ。'];
    if(choice==='stay'||!growthSiblingReady(bird,peer))return [calm(),calm()];
    const own=memory.replyRevision===world.revision?memory.reply:gentleHomeReply(bird,memory.choice);
    return [own,choice==='copy'?[own[0],'おなじ しぐさを まねしたよ。']:gentleHomeReply(peer,memory.choice)];
  }
  function renderGrowthSiblings(bird,memory){
    if(!memory.reply)return '';
    const peers=growthSiblings(bird),state=memory.siblingPlay;
    const peer=state?.revision===world.revision&&peers.find(item=>item.id===state.id);
    if(state&&!peer)delete memory.siblingPlay;
    if(!peers.length)return '';
    const label=item=>diaryDiscoveryBirdLabel(item,allBirds(world));
    const buttons=peers.map(item=>`<button type="button" data-growth-sibling-select="${escape(item.id)}" aria-pressed="${item.id===peer?.id}" style="min-height:44px;min-width:0;overflow-wrap:anywhere"><span class="game-mini-bird" aria-hidden="true" style="display:block;width:32px;margin:auto">${birdSvg(item.color,item.stage,'left')}</span>${label(item)}<br>きょうだい</button>`).join('');
    const choice=peer&&state.choice,ready=peer&&growthSiblingReady(bird,peer);
    const actions=peer?`<div class="game-talk-choices" role="group" aria-label="きょうだいと すごす">${ready?`<button type="button" data-growth-sibling-action="copy" aria-pressed="${choice==='copy'}" style="min-height:44px;white-space:normal">まねっこ</button><button type="button" data-growth-sibling-action="own" aria-pressed="${choice==='own'}" style="min-height:44px;white-space:normal">じぶんの しぐさ</button>`:''}<button type="button" data-growth-sibling-action="stay" aria-pressed="${choice==='stay'}" style="min-height:44px;white-space:normal">となりで やすむ</button></div>`:'';
    const replies=choice?growthSiblingReplies(bird,peer,memory,choice):null;
    const result=replies?`<div data-growth-sibling-result="${choice}" role="status" tabindex="-1" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.4rem">${[bird,peer].map((item,i)=>`<div data-growth-sibling-bird="${escape(item.id)}" data-pose="${replies[i][0]}" style="min-width:0;text-align:center;overflow-wrap:anywhere"><small>${i?'きょうだいの しぐさ':'いまの しぐさ'}</small><span class="game-mini-bird" aria-hidden="true" style="display:block;width:48px;margin:.15rem auto">${birdSvg(item.color,item.stage,replies[i][0])}</span><strong>${label(item)}</strong><p style="margin:.2rem 0">${escape(replies[i][1])}</p></div>`).join('')}</div>`:'';
    return `<section data-growth-siblings="${escape(bird.id)}" data-sibling-entry="${escape(memory.entryId)}" data-sibling-world="${escape(world.worldId)}" data-sibling-revision="${world.revision}" data-sibling-view="${fieldViewRequest}" aria-label="きょうだいに あう" style="margin-top:.6rem"><p class="game-small"><strong>きょうだいに しぐさを 見せよう</strong></p><div role="group" aria-label="きょうだいを えらぶ" class="game-talk-choices">${buttons}</div>${actions}${result}</section>`;
  }
  async function playGrowthSibling(button){
    const card=button.closest('.game-bird-sheet[open] [data-growth-siblings]');
    if(!card||!root.contains(button))return;
    const bird=chosen(),memory=currentGrowthHome(bird),view=fieldViewRequest,revision=world.revision,worldId=world.worldId,prior=memory?.siblingPlay;
    const id=button.dataset.growthSiblingSelect,choice=button.dataset.growthSiblingAction;
    const current=()=>alive&&memory?.reply&&currentGrowthHome(chosen())===memory&&memory.siblingPlay===prior&&
      fieldViewRequest===view&&world.revision===revision&&world.worldId===worldId&&card.dataset.growthSiblings===bird.id&&
      card.dataset.siblingEntry===memory.entryId&&card.dataset.siblingWorld===worldId&&
      card.dataset.siblingView===String(view)&&card.dataset.siblingRevision===String(revision)&&
      button.dataset.growthSiblingSelect===id&&button.dataset.growthSiblingAction===choice&&root.contains(card)&&card.contains(button)&&
      !fieldPending&&!economyPending&&!button.disabled&&!document.hidden&&!document.body.dataset.gameViewBlocked&&!endingPlayer?.active();
    if(!current()||busy&&(!await settlePresentationPoll()||!current()))return;
    const peer=growthSiblings(chosen()).find(item=>item.id===(id||prior?.id));
    if(!peer)return;
    if(id){delete memory.parentPlay;memory.siblingPlay={id:peer.id,revision};}
    else if(prior?.revision===revision&&['copy','own','stay'].includes(choice)&&
      (choice==='stay'||growthSiblingReady(chosen(),peer)))memory.siblingPlay={id:peer.id,choice,revision};
    else return;
    render();
    const focus=root.querySelector(id?'[data-growth-sibling-action]':'[data-growth-sibling-result]');
    focus?.focus({preventScroll:true});focus?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function renderGrowthHome(bird){
    const memory=currentGrowthHome(bird);
    if(!memory)return '';
    const {choice,reply}=memory;
    const play=reply?`<p data-growth-home-result="${choice}" tabindex="-1" role="status"><span data-growth-home-bird="${escape(bird.id)}" data-growth-home-pose="${reply[0]}" class="game-mini-bird" aria-hidden="true" style="width:48px">${birdSvg(bird.color,bird.stage,reply[0])}</span> ${escape(reply[1])}</p>`
      :`<button type="button" data-growth-home-action="${choice}" style="min-height:44px">${growthChoices[choice]}</button>`;
    return `<section class="game-reply" aria-label="日記の つづき" data-growth-home="${escape(bird.id)}" data-growth-home-view="${fieldViewRequest}"><p><strong>日記の つづき</strong></p>${play}${renderGrowthParents(bird,memory)}${renderGrowthSiblings(bird,memory)}</section>`;
  }
  function diaryGrowthPlay(birdId){
    const record=diaryGrowthRecord(birdId);
    if(!record)return '';
    const {bird,past}=record,pastReply=growthPast[past],nowReply=growthNow[bird.preference]??growthNow['静かな枝'];
    const key=diaryGrowthKey(record);
    const choice=diaryGrowthChoice?.key===key?diaryGrowthChoice.choice:null;
    const portrait=(stage,label,reply)=>{
      const [pose,line]=reply??['left',''];
      return `<div data-diary-growth-stage="${stage}" style="min-width:0;text-align:center"><strong>${label}</strong><span class="game-mini-bird" style="display:block;width:48px;margin:.15rem auto" aria-hidden="true">${birdSvg(bird.color,stage,pose)}</span>${line?`<p style="margin:0;overflow-wrap:anywhere">${line}</p>`:''}</div>`;
    };
    const buttons=Object.entries(growthChoices).map(([id,label])=>`<button type="button" data-diary-growth-choice="${id}" aria-pressed="${id===choice}" style="min-height:44px;min-width:0;white-space:normal">${label}</button>`).join('');
    return `<details data-game-details="diary-growth-${escape(bird.id)}" data-diary-growth-key="${escape(key)}" class="game-reply" style="margin:.6rem 0;padding:.6rem"><summary style="min-height:44px;padding:.5rem 0">ちいさいころと くらべる</summary><p class="game-small" style="margin:0 0 .25rem">日記の すがたで、しぐさを 想像して あそぼう。</p><div role="group" aria-label="ふたつの ころに おなじ ことを する" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.35rem">${buttons}</div><div data-diary-growth-result="${choice??''}" tabindex="-1" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5rem;margin-top:.4rem">${portrait(past,pastReply.label,pastReply[choice])}${portrait(bird.stage,'いま',nowReply[choice])}</div>${choice&&growthHomeAvailable()?'<button type="button" data-diary-growth-home style="min-height:44px">おうちで やってみる</button>':''}</details>`;
  }
  // Local to this diary view. A comparison never creates a new journal event.
  let trailPick=null;
  function trailPlan(w,id,a,b,source,peer){
    if(encounterController?.hasCrowPending()||w.guestFriendships?.active)return null;
    const pair=compareGardenMemories(w,memoryTrailToken(w),id,a,b);
    if(!pair||![pair.first,pair.second].some(r=>r.participants.some(p=>p.id===peer)))return null;
    const trip=memoryTrailOutingProposal(w,memoryTrailToken(w),id,a,b,source,peer,Date.now());
    if(!trip)return null;
    const plan=Object.values(pairGuideChoices).find(p=>p.place===trip.place&&p.choice===trip.choice);
    const lead=findBird(w,id),other=findBird(w,peer);
    if(!lead||!other||[lead,other].some((bird,i)=>{
      const rel=bird.relations[i?id:peer];
      return bird.personality.caution>62&&(rel?.trust??0)<40&&(rel?.meetings??0)<3;
    }))return null;
    return pairGuideSafePlan(w,lead,other,plan);
  }
  function trailDiary(w,id){
    const token=memoryTrailToken(w),rows=gardenMemoryOptions(w,token,id);
    if(new Set(rows.map(r=>r.choice)).size<2)return '';
    const pick=trailPick?.world===w.worldId&&trailPick.view===fieldViewRequest&&trailPick.id===id?trailPick:null;
    const a=rows.find(r=>r.id===pick?.a),b=a&&rows.find(r=>r.id===pick.b&&r.choice!==a.choice);
    const pair=b&&compareGardenMemories(w,token,id,a.id,b.id);
    const roster=allBirds(w),name=p=>diaryDiscoveryBirdLabel(p,roster);
    const when=r=>'ゲームの '+(1+Math.floor(r.tick/24))+'日目 '+r.tick%24+'時';
    const btn=(key,label)=>'<button type="button" data-trail-pick="'+escape(key)+'" style="display:block;width:100%;min-height:46px;white-space:normal;overflow-wrap:anywhere;margin:5px 0">'+label+'</button>';
    const choices=pair?'':rows.filter(r=>!a||r.choice!==a.choice).map(r=>btn(r.id,escape(r.label)+' <small>'+when(r)+'</small>')).join('');
    const show=r=>'<div class="game-reply"><strong>'+escape(r.label)+'</strong> <small>'+when(r)+'</small>'+r.participants.map(p=>'<p style="overflow-wrap:anywhere">'+name(p)+'　'+escape(p.reaction)+'</p>').join('')+'</div>';
    let body='';
    if(pair){
      const links=comparisonWaterCardLinks(w,token,id,a.id,b.id);
      const rowWithLink=r=>show(r)+links.filter(link=>link.eventId===r.id).map(link=>btn('diary/'+link.eventId,escape(link.label))).join('');
      body=rowWithLink(pair.first)+rowWithLink(pair.second)+'<p class="game-small">名前は いまのもの。しぐさは その日の きろく。</p>';
      const peers=new Map([...a.participants,...b.participants].filter(p=>p.id!==id).map(p=>[p.id,p]));
      for(const p of peers.values()){
        for(const r of [a,b]){
          const plan=trailPlan(w,id,a.id,b.id,r.id,p.id);
          if(plan)body+=btn('go/'+r.id+'/'+p.id,name(p)+'と '+(plan.choice==='listen'?'葉の おとを きく':escape(plan.label)+'を 見にいく'));
        }
      }
    }else body=(a?show(a):'')+'<p>'+(a?'もうひとつ えらぼう':'どれを 覚えてる？')+'</p>'+choices;
    if(a)body+=btn('clear','えらびなおす');
    return '<details data-game-details="trail-'+id+'" data-trail="'+id+'" data-trail-rev="'+w.revision+'" data-trail-world="'+escape(w.worldId)+'" data-trail-view="'+fieldViewRequest+'"><summary style="min-height:44px;padding:12px 0">庭の しぐさを 見くらべる</summary><div data-trail-body tabindex="-1">'+body+'</div></details>';
  }
  async function pickTrail(button){
    const card=button.closest('details[data-trail]'),id=diaryBirdId(),view=fieldViewRequest;
    const prior=trailPick,key=button.dataset.trailPick;
    const pre=()=>alive&&panel==='diary'&&id&&diaryBirdId()===id&&view===fieldViewRequest&&
      !sheetOpen&&!document.hidden&&!document.body.dataset.gameViewBlocked&&!endingPlayer?.active()&&
      card?.open&&root.contains(card)&&card.contains(button)&&button.dataset.trailPick===key&&
      card.dataset.trailWorld===world.worldId&&card.dataset.trail===id&&card.dataset.trailView===String(view)&&
      trailPick===prior;
    const valid=()=>pre()&&!fieldPending&&!economyPending&&!button.disabled&&card.dataset.trailRev===String(world.revision);
    if(!valid()||busy&&(!await settlePresentationPoll()||!valid()))return;
    const rows=gardenMemoryOptions(world,memoryTrailToken(world),id);
    const a=prior?.world===world.worldId&&prior.id===id&&prior.view===view&&rows.find(r=>r.id===prior.a);
    if(key.startsWith('diary/')){
      if(!a||!prior.b)return;
      const eventId=key.slice('diary/'.length);
      const link=comparisonWaterCardLinks(world,memoryTrailToken(world),id,a.id,prior.b).find(value=>value.eventId===eventId);
      if(!link||!valid())return;
      const target=document.getElementById(link.targetId);
      if(!target||!root.contains(target)||target.dataset.waterDiaryCard!==link.eventId||target.closest('[data-diary-focus]')?.dataset.diaryFocus!==id)return;
      target.open=true;
      const summary=target.querySelector('summary');
      summary?.focus({preventScroll:true});
      summary?.scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    if(key.startsWith('go/')){
      if(!a||!prior.b)return;
      const [,source,peer]=key.split('/');
      const offer=w=>trailPlan(w,id,a.id,prior.b,source,peer),plan=offer(world);
      if(plan)await commitHomePairGuide(button,id,peer,plan,pre,offer,'[data-trail] summary');
      return;
    }
    if(key==='clear')trailPick=null;
    else{
      const row=rows.find(x=>x.id===key);
      if(!row||a&&a.choice===row.choice)return;
      trailPick={world:world.worldId,id,view,a:a?a.id:key,b:a?key:null};
    }
    render();
    const focus=root.querySelector('[data-trail][open] [data-trail-body]');
    focus?.focus({preventScroll:true});
    focus?.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function diary(fullLoaded) {
    const birdId=diaryBirdId();
    if(birdId)return renderDiaryPaper(world,{birdId,individualMemories:diaryGrowthPlay(birdId)+branchAlbum(findBird(world,birdId))+friendVisitDiary(world,birdId)+renderGuestVisitDiary(world,birdId)+recallDiaryMarkup(birdId)+trailDiary(world,birdId)+companionDiary(world,birdId)+waterDiary(world,birdId),deferFull:!fullLoaded,artReplay:diaryArtReplay,portrait:b=>`<span class="game-mini-bird">${birdSvg(b.color,b.stage,'left')}</span>`});
    const otherMemories=friendVisitDiary(world)+renderGuestVisitDiary(world)+recallDiaryMarkup()+companionDiary(world)+waterDiary(world)+renderEndingDiary(world)+renderFriendshipMovieDiary(world)+renderLeafDiary(world)+renderExpeditionDiary(world,{shareDiscovery:diaryDiscoveryPicker,playTogether:diaryExchangePicker})+renderShowcaseDiary(world);
    return renderDiaryPaper(world, {otherMemories,deferFull:!fullLoaded,artReplay:diaryArtReplay,portrait:b=>`<span class="game-mini-bird">${birdSvg(b.color,b.stage,'left')}</span>`})+(world.away.reports.length?`<details class="game-away-history" data-game-details="away-history"><summary>留守の小さな記録（直近7日）</summary><ul class="game-away-reports">${world.away.reports.map(r=>`<li><time datetime="${r.day}">${r.day}</time><span>${escape(awayText(r))}</span></li>`).join('')}</ul></details>`:'');
  }
  function roster() {
    const current=chosen(),birds=allBirds(world),byId=new Map(birds.map(b=>[b.id,b])),counts=new Map();
    for(const b of birds){const key=normalizeRosterName(b.name);counts.set(key,(counts.get(key)||0)+1);}
    const identity=b=>counts.get(normalizeRosterName(b.name))>1?`<small class="game-roster-identity">番号 ${escape(b.id.slice(1))}</small>${b.parents.length?`<small class="game-roster-identity">親 ${escape(b.parents.map(id=>byId.get(id)?.name||'文鳥').join('・'))}</small>`:''}`:'';
    // Identification portraits stay face-visible; everyday poses remain in the garden.
    const portrait=b=>`<span class="game-mini-bird">${birdSvg(b.color,b.stage,'left')}</span>`;
    const card=b=>`<button type="button" class="game-roster-card" data-game-select="${b.id}" data-roster-name="${escape(normalizeRosterName(b.name))}" aria-pressed="${b.id===selected}"><span class="game-roster-check" aria-hidden="true">${b.id===selected?'✓':''}</span>${portrait(b)}<strong>${escape(b.name)}</strong><small>${colorName[b.color]} · ${STAGES[b.stage]}</small><small class="game-roster-home">${isAlive(world,b)?homeName[b.home]:'思い出の庭の仲間'}</small>${identity(b)}</button>`;
    const group=home=>{
      const members=birds.filter(b=>b.home===home);
      return `<section class="game-roster-group" data-roster-group="${home}" aria-labelledby="game-roster-${home}"><h4 id="game-roster-${home}"><span>${home==='resident'?'おうちの家族':homeName[home]}</span><span data-roster-count>${members.length}羽</span></h4>${members.length?`<div class="game-roster">${members.map(card).join('')}</div>`:`<p class="game-roster-empty">まだいないよ。${home==='resident'?'名前も、家族も、ここに残っていきます。':'出会いは、これから。'}</p>`}${current?.home===home?`<p class="game-roster-current">✓ いま見ている子 ${escape(current.name)}</p>`:''}</section>`;
    };
    const search=birds.length>=8||rosterQuery?`<div class="game-roster-search"><label for="game-roster-search">名前でさがす</label><div class="game-roster-search-controls"><input type="text" id="game-roster-search" value="${escape(rosterQuery)}" autocomplete="off" spellcheck="false" enterkeyhint="search" maxlength="64"><button type="button" data-roster-clear>全部見る</button></div><p data-roster-results role="status"></p></div>`:'';
    return `<section class="game-roster-catalog"><h3>みんなの名簿</h3><p class="game-roster-intro">名前を押すと、その子の紹介へ。</p>${search}${['resident','visitor','departed'].map(group).join('')}<aside class="game-roster-note">${current?portrait(current):''}<p>少しずつ、にぎやかに。<br>名前も、家族も、<br>ここに残っていきます。</p></aside><details class="game-roster-capacity" data-game-details="roster-capacity"><summary>人数と名簿のしくみ</summary><p>家族は6羽、お友達の来訪は文鳥もほかの鳥も合わせて6羽まで。以前から7〜10羽の家族がいるおうちは、そのまま暮らせます。名簿は128羽まで残します。お迎え・誕生は家族6羽を上限に、新規来訪は名簿に空きがある間楽しめます。</p></details></section>`;
  }
  function applyRosterFilter(){
    const catalog=root.querySelector('.game-roster-catalog'),status=catalog?.querySelector('[data-roster-results]');
    if(!status)return;
    const query=normalizeRosterName(rosterQuery);
    let total=0;
    for(const group of catalog.querySelectorAll('[data-roster-group]')){
      let count=0,currentVisible=false;
      for(const card of group.querySelectorAll('.game-roster-card')){
        card.hidden=!!query&&!card.dataset.rosterName.includes(query);
        if(!card.hidden){count++;if(card.getAttribute('aria-pressed')==='true')currentVisible=true;}
      }
      group.hidden=!!query&&count===0;
      group.querySelector('[data-roster-count]').textContent=count+'羽';
      const current=group.querySelector('.game-roster-current');
      if(current)current.hidden=!!query&&!currentVisible;
      total+=count;
    }
    catalog.querySelector('.game-roster-note').hidden=!!query;
    catalog.querySelector('.game-roster-capacity').hidden=!!query;
    status.textContent=query?(total?total+'羽 見つかったよ':'見つからなかったよ。別の名前でさがしてね。'):'全部で'+total+'羽';
  }
  function settings() {return `<section class="game-settings game-switchbook"><h3 id="game-settings-title" tabindex="-1">暮らしの設定</h3><p class="game-settings-intro">いまの設定が、ひと目で。</p><div data-settings-music></div>${soundControl()}<label class="game-check game-motion-switch game-switch-card"><span class="game-switch-copy"><strong>文鳥の小さな動き</strong><span id="game-motion-state">${world.settings.motion?'動きを表示する':'動きを表示しない'}</span></span><input id="game-motion-switch" type="checkbox" role="switch" aria-label="文鳥の小さな動きを表示" aria-describedby="game-motion-state" data-game-motion ${world.settings.motion?'checked':''}><span class="game-switch-track" aria-hidden="true"></span></label><fieldset class="game-adoption-settings"><legend>友達のお迎え</legend><button id="game-adoption-ask" data-adoption-mode="ask" aria-pressed="${world.settings.adoptionMode==='ask'}"><span class="game-choice-check" aria-hidden="true">${world.settings.adoptionMode==='ask'?'✓':''}</span>そのつど選ぶ</button><button id="game-adoption-auto" data-adoption-mode="auto" aria-pressed="${world.settings.adoptionMode==='auto'}"><span class="game-choice-check" aria-hidden="true">${world.settings.adoptionMode==='auto'?'✓':''}</span>文鳥たちに任せる</button><small>どちらをえらんでも、友だちは遊びに来ます。ひとり立ちした仲間や「また遊ぼう」をえらんだ友だちは、勝手に家族にはなりません。</small></fieldset><details class="game-wallet-details" data-game-details="wallet"><summary>もちものの数</summary><p>Gems：${world.decor.points.toLocaleString('ja-JP')}<br>Gold：${world.economy.gold.toLocaleString('ja-JP')}</p></details><details class="game-settings-management" data-game-details="management"><summary>保存とリセット</summary>${renderPreservationBox(store.mode==='memory')}</details><p class="game-care-disclosure">この声はゲームのために作った音です。本物のおもちの声ではありません。音をOFFにすると、鳴っている音もすぐに止まります。</p><p class="game-settings-time" data-game-time-state>${world.paused?'時間は、一時停止中':'時間は、のんびり進行中'}</p><button data-game-action="pause">${world.paused?'時間を動かす':'時間を一時停止'}</button><details data-game-details="save-help"><summary>保存と時間のしくみ</summary><section class="kids-guide"><h4>ゲームの時計</h4><p>本当の1分で、ゲームの中では1時間が進みます。本当の24分で、ゲームの1日です。</p><h4>卵から大人になるまで</h4><p>下の時間は、本当の時間です。ゲームの時間を止めている間は数えません。</p><ol class="kids-steps"><li>卵をうんでから約5時間36分で、ひなが生まれる</li><li>生まれてから約11時間12分で、巣から出る</li><li>生まれてから約3.5日で大人になり、子どもを作れるようになる</li></ol><p>ごはんによって、大人になるまでの時間が少し短くなります。くわしくは「ごはん」で見られます。</p><p>前のルールで育っていた子は、そのままの時間で育ちます。卵は12分、ひなは24分、巣を出た若い鳥は48分です。本物の鳥の育ち方や、子どもの育て方とはちがいます。</p></section><section class="kids-guide"><h4>画面を閉じている間</h4><p>年れいと成長は進みます。次に開いたときに、進んだ分がわかります。おなかと元気はへらず、新しいお客さんは来ません。</p><p>30分以上お休みすると、家族や知っている友だちの様子が日記にとどくことがあります。日本時間で1日1件、最近の7日分までです。</p><p>この日記だけでGems・Goldや仲のよさがふえることはありません。新しく家族やカップルが決まることもありません。ゲームの時間を止めていた間や、このしくみができる前のお休みは、日記に残りません。</p><h4>時間を止めたとき</h4><p>物語の時間は止まります。ただし、画面を開いて遊んでいる間は、おなかと元気がゆっくりへります。</p><h4>久しぶりに遊ぶとき</h4><p>留守にしたことだけで、鳥が亡くなることはありません。もどったときにごはんや病院が必要でも、その時から少なくとも24時間はお世話できます。</p><p><ruby>寿命<rt aria-hidden="true">じゅみょう</rt></ruby>（生きられる長さ）や事故には、別のルールがあります。</p></section><details><summary>保存のくわしいしくみ（大人の方へ）</summary><p>いくつものタブで開いても、保存は順番に行います。同じ時間が2回進まないようにしています。保存の形式は版${SAVE_VERSION}です。</p><p>使えることを確認した古い保存は、名前・家族・日記・Gem・おかざりを残して引きつぎます。新しいお世話の時刻や名前の情報も加えます。古い画面を開いたままなら、読み直してください。まだ使えない新しい版の保存は、書きかえずに止めます。</p></details><p>羽の色はゲームのためにえらんでいます。親の色が子に伝わる、本物の鳥のしくみを再現したものではありません。</p></details>${new URLSearchParams(location.search).get('qa')==='1'?'<details data-game-details="qa"><summary>検証用（通常の遊びには不要）</summary><button data-game-action="qa-step">1000時間を検証する</button><p>世代・家系・上限の確認用です。先に保存を書き出してください。</p></details>':''}</section>`;}
  function help() {if(carePracticeStep!==null)return renderCarePractice(carePracticeStep);return renderGameHelp({carePractice:true,holidayCoverageKnown:!careWindow(world.careSchedule.seenAt).coverageMessage})+(world.field.place==='home'?'<div class="game-first-care-entry"><button type="button" data-first-care="replay">さいしょの おせわを みる</button></div>':'');}
  function render() {
    if(!alive||!root.isConnected)return;
    if(noticeObservationTurn&&!noticeObservationContext(chosen()))noticeObservationTurn=null;
    if(homeSwing&&!activeHomeSwing(chosen()))homeSwing=null;
    if(homeLadder&&!activeHomeLadder(chosen()))homeLadder=null;
    if(homeBath&&!activeHomeBath(chosen()))homeBath=null;
    if(waterReturn&&(waterReturn.worldId!==world.worldId||world.field.place!=='home'||world.encounters.garden.open||
      waterReturn.familyWater&&!familyWaterHomeParent(world,waterReturn)))waterReturn=null;
    if(gladeReturn&&!gladeReturnAvailable(world,gladeReturn))gladeReturn=null;
    if(pairGuideReturn){
      const pair=pairGuideHomeBirds(world,pairGuideReturn);
      if(!pair)pairGuideReturn=null;
      else if(pairGuideReturn.place==='komorebi'){
        const scene=pairGladeHomeScene(pairGuideReturn,pair);
        if(!scene.canStart||pairGuideReturn.answer==='copy'&&!scene.canCopy)pairGuideReturn.answer=null;
      }
    }
    if(homeBoat&&(homeBoat.worldId!==world.worldId||!canBoatAtHome(chosen())||homeBoat.id!==chosen().id||
      homeBoat.choice&&!currentBoatChoice(world,chosen(),boatView(chosen()),homeBoat.choice)))homeBoat=null;
    if(homeDew&&(homeDew.worldId!==world.worldId||!canLookAtHome(chosen())||homeDew.id!==chosen().id||
      homeDew.turn&&!currentWindowChoice(world,chosen(),windowView(chosen()),homeDew.turn)))homeDew=null;
    if(homeRain&&(!rainAvailable(chosen())||homeRain.worldId!==world.worldId||homeRain.id!==chosen().id||
      homeRain.pieces.join()!==rainSet(world.decor.equipped).join()))homeRain=null;
    if(roomTrial?.turns){
      const b=roomModel(world);
      if(panel!=='decorate'||b?.id!==roomTrial.bird||swingCast(b,roomTrial)?.state.id!==roomTrial.turns.id)delete roomTrial.turns;
    }
    if((separateTrial(roomTrial?.kind)||roomTrial?.kind==='rings')&&(panel!=='decorate'||world.worldId!==roomTrial.worldId||roomModel(world)?.id!==roomTrial.bird))roomTrial=null;
    if(bowlChoice&&!bowlContext(world.decor.inventory.find(i=>i.id===previewItem)))bowlChoice=null;
    if(wish&&(panel!=='decorate'||world.worldId!==wish.worldId||roomModel(world)?.id!==wish.bird))wish=null;
    if(roomBook&&(panel!=='decorate'||world.worldId!==roomBook.worldId||roomModel(world)?.id!==roomBook.bird||
        currentSet(world)!==roomBook.pages[0]||readLeafGap(world)!==roomBook.initialGap||
        roomBook.play&&!ownedSet(world,roomBook.pages[roomBook.slot])))roomBook=null;
    if(seatPlay&&!seatCurrent(seatPlay))seatPlay=null;
    if(album&&(!photoBird()||album.context!==photoContext(photoBird())))album=null;
    if(panel!=='roster')rosterQuery='';
    if(guideWorldId!==world.worldId){guideReading=false;guideWorldId=world.worldId;firstGuide=createFirstCareGuide({storage:guideStorage,worldId:guideWorldId});}
    if(panel!=='family'&&independenceDialogToken)closeIndependenceDialog(false);
    if(successorDialogToken&&panel!==successorDialogToken.panel)closeSuccessorDialog(false);
    // Keep an in-flight stroke attached when an earlier reply/audio timer or
    // unrelated refresh finishes. Navigation cancels the gesture first.
    if(careRub&&careRubCurrent(careRub)){refreshPending=true;return;}
    // A background refresh replaces the panel node. Keep the reader's place
    // only when the same panel remains open; navigation starts at the top.
    const oldApp=root.querySelector('.game-app');
    const sameView=oldApp?.dataset.panel===panel&&oldApp.dataset.worldId===world.worldId&&(panel!=='diary'||(root.querySelector('.diary-paper[data-diary-focus]')?.dataset.diaryFocus||null)===diaryBirdId());
    if(panel!=='diary'||!sameView){waterDiaryPlay=null;familyWaterPlay=null;parentWaterDiaryPlay=null;parentWaterDays=null;}
    const oldPanelScroll=sameView?root.querySelector('.game-panel-overlay[open] > .game-panel')?.scrollTop:undefined;
    const oldOverlayScroll=sameView?root.querySelector('.game-panel-overlay[open]')?.scrollTop:undefined;
    // Native disclosures can be independent scroll surfaces, including the life
    // menu and the odds sheet. Reopen first, then restore after focus/layout.
    const oldDisclosureScroll=new Map(sameView?[...root.querySelectorAll('details[open][data-game-details]')].map(d=>[d.dataset.gameDetails,{top:d.scrollTop,left:d.scrollLeft}]):[]);
    const oldTabs=oldDisclosureScroll.has('navigation')?root.querySelector('.game-tabs'):null;
    const oldTabsScroll=oldTabs?{top:oldTabs.scrollTop,left:oldTabs.scrollLeft}:null;
    const oldWelcome=root.querySelector('.game-welcome');
    const oldWelcomeScroll=sameView&&oldWelcome?.dataset.welcomeView===welcomeViewKey()?{top:oldWelcome.scrollTop,left:oldWelcome.scrollLeft,bodyTop:oldWelcome.querySelector('.game-letter-body')?.scrollTop??0}:null;
    document.dispatchEvent(new document.defaultView.CustomEvent('buncho-game-will-render'));
    if(!poseEnabled())poseClock.hold();
    refreshPending=false;
    const oldFriendScroll=sameView?root.querySelector('.game-friend-houses')?.scrollLeft:undefined;
    if(panel!=='outdoors'){guestOpened=null;guestRecallArrival=null;}
    const oldGuestScroll=sameView?root.querySelector('[data-guest-sheet]')?.scrollTop:0;
    const familyPan=sameView?root.querySelector('.game-family-pan'):null;
    const oldFamilyScroll=familyPan?{left:familyPan.scrollLeft,top:familyPan.scrollTop}:null;
    const decorSlots=root.querySelector('.game-decor-slots');
    const oldDecorScroll=sameView&&panel==='decorate'&&decorSlots?{
      slots:decorSlots.scrollLeft,
      collection:decorSlots.querySelector('[aria-pressed=true]')?.dataset.decorSlot===decorSlot
        &&root.querySelector('[data-decor-tier][aria-pressed=true]')?.dataset.decorTier===decorTier
        &&root.querySelector('[data-decor-filter][aria-pressed=true]')?.dataset.decorFilter===decorFilter
        ?root.querySelector('.game-collection')?.scrollTop:0,
    }:null;
    const openDetails=new Set([...root.querySelectorAll("details[open][data-game-details]")].map(d=>d.dataset.gameDetails));
    // Keep an already opened archive mounted across refresh and close/reopen,
    // so the native disclosure, nested focus and scroll restoration remain
    // unchanged. A fresh diary visit builds only the illustrated highlights.
    const diaryFullLoaded=sameView&&panel==='diary'&&(openDetails.has(diaryBirdId()?'full-diary-'+diaryBirdId():'full-diary')||!!root.querySelector('.game-full-diary .diary-paper-all:not([data-diary-deferred])'));
    homeAutonomy.resetActive();
    const oldSharedMeal=sharedMeal(root.querySelector('.game-room[data-field=home]'));
    const oldBirdPositions=new Map([...root.querySelectorAll('.game-room-bird')].map(el=>[el.dataset.birdId,el.getBoundingClientRect()]));
    const focus=document.activeElement,focusDrop=sameView&&root.contains(focus)?focus.dataset?.gemCollect:null,focusBird=root.contains(focus)?focus.dataset?.gameSelect:null,focusIndex=root.contains(focus)?[...root.querySelectorAll('button,input,select,summary')].indexOf(focus):-1,focusId=root.contains(focus)?focus.id:null,focusValue=focusId&&focusId!=='game-roster-search'&&'value'in focus&&(!focus.dataset.gameDraftBird||(focus.dataset.gameDraftBird===selected&&focus.dataset.gameDraftWorld===world.worldId&&drafts.get(draftKey())?.[focusId]!==undefined))?focus.value:null,selectionStart=focus?.selectionStart,selectionEnd=focus?.selectionEnd;
    const focusRoster=focusBird&&focus.classList.contains('game-roster-card');
    const oldGuide=sameView?focus?.closest?.('.game-main > :is(.game-first-care,.game-first-care-resume)'):null;
    const focusGuide=oldGuide?focus.dataset.firstCare:null;
    const oldGuideScroll=oldGuide?.scrollTop;
    const panels={health:()=>renderLifeCarePanel(world,{birdSvg}),memorial:()=>renderMemorialPanel(world),outdoors:guestPanel,notebook:()=>'<div data-encounter-slot></div>',garden:()=>garden(),decorate:()=>decorationRoom(),friends:()=>friendRooms(),profile:()=>profile(),relations,family,diary:()=>diary(diaryFullLoaded),roster,settings,help};
    if(!root.querySelector('.game-main'))root.innerHTML='<div class="game-app"><div class="game-main"></div><dialog class="game-panel-overlay" aria-label="文鳥ぐらしの遊び"></dialog><dialog class="game-bird-sheet" aria-labelledby="game-sheet-title"></dialog></div>';
    root.querySelector('.game-app').dataset.panel=panel;
    root.querySelector('.game-app').dataset.worldId=world.worldId;
    root.querySelector('.game-main').inert=panel==='outdoors';
    root.querySelector('.game-app').dataset.careMotion=world.settings.motion&&!world.paused&&document.documentElement.dataset.motion!=='off'&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'on':'off';
    root.querySelector('.game-main').innerHTML=`<header class="game-heading"><div class="game-status"><span>${day(world.tick)}</span><span>${world.paused?'おやすみ中':'のんびり進行中'}</span><button data-game-action="pause">${world.paused?'つづける':'一時停止'}</button></div></header>${panel==='garden'?renderRaptorNotice(world):''}${lifeNotice()}${automaticGift()}${adoptionInvitation()}${welcomeCard()}<p class="game-message ${error?'is-error':''}" role="status">${escape(error||message)}</p><div class="${panel==='garden'?'game-panel':'game-scene-base'}">${garden(panel!=='garden')}</div>${panel==='garden'?sceneCaption():''}${firstCareText(false)}${world.field.place==='home'&&panel==='garden'&&!sheetOpen&&!welcomeViewKey()&&firstGuide.canResume?'<button type="button" class="game-first-care-resume" data-first-care="resume">おせわの つづき</button>':''}`;
    const overlay=root.querySelector('.game-panel-overlay');
    overlay.setAttribute('aria-label','文鳥ぐらしの遊び');
    // Removing the host while replacing the overlay resets nested scroll offsets.
    const encounterScroll=encounterRoot?.scrollTop;
    const gardenSelectorScroll=encounterRoot?.querySelector('.finch-garden-selector')?.scrollLeft;
    if(panel!=='garden'){
      overlay.innerHTML=`${renderRaptorNotice(world)}<div class="game-overlay-head"><button data-game-close-panel${panelCloseText()==='おうちへ'?' data-home-icon aria-label="おうちへ" title="おうちへ"':''}>${panelCloseText()==='おうちへ'?'<span class="game-route-label">おうちへ</span>':panelCloseText()}</button></div><div class="game-panel">${error||message?`<p class="game-overlay-message" role="status">${escape(error||message)}</p>`:''}${panels[panel]()}</div>`;
      if(panel==='roster')applyRosterFilter();
      const fullScene=panel==='outdoors';if(overlay.open&&overlay.dataset.scene!==String(fullScene))overlay.close();overlay.dataset.scene=String(fullScene);if(!overlay.open){if(fullScene)overlay.show();else overlay.showModal();}
    }else{if(overlay.open)overlay.close();overlay.innerHTML='';}
    if(['outdoors','notebook'].includes(panel)){
      if(!encounterRoot){
        encounterRoot=document.createElement('div');encounterRoot.className='game-encounter-host';
        encounterController=mountEncounterPanel(encounterRoot,{sharedPredatorClock:true,onCrowWarning:value=>{crowMusicWarning=value;syncEncounterMusic();},initialMode:panel==='outdoors'?'garden':'notebook',getSound:careSoundEnabled,getWorld:()=>world,getSelectedBirdId:()=>selected,onHouseholdBird:id=>openBirdSheet(id),meetFriend:(w,id,action,token)=>meetGardenFriendReward(w,id,action,token),completeEncounter:(w,id,action,token)=>completeEncounterReward(w,id,action,token),onReward:amount=>showGemReward(amount),onHome:returnRaptorHome,onDiary:openGardenDiary,base:new URL('../',GAME_ART).href,transact:async (operation,options={})=>{
          const committed=await mutate(operation,'',()=>alive,{bump:false,advanceCurrent:false,renderAfter:!options.gesture,recognizeEndings:options.recognizeEndings});
          if(!committed)throw new Error('記録できませんでした。');return world;
        },onGardenChanged:({gardenId,worldId})=>document.dispatchEvent(new document.defaultView.CustomEvent('buncho-game-garden',{detail:{gardenId,worldId}}))});
      }
      overlay.querySelector('[data-encounter-slot]').append(encounterRoot);
      if(encounterScroll!==undefined)encounterRoot.scrollTop=encounterScroll;
      const gardenSelector=encounterRoot.querySelector('.finch-garden-selector');
      if(gardenSelector&&gardenSelectorScroll!=null)gardenSelector.scrollLeft=gardenSelectorScroll;
      if(encounterMode!==panel){encounterMode=panel;if(panel==='outdoors')queueMicrotask(()=>{if(alive&&panel==='outdoors')encounterController?.garden();});else encounterController.notebook();}
      else if(!interactionActive())encounterController.refresh();
    }else if(encounterRoot){encounterController?.destroy();encounterController=null;encounterRoot=null;encounterMode=null;document.dispatchEvent(new document.defaultView.CustomEvent('buncho-game-garden',{detail:{gardenId:null,worldId:world.worldId}}));}
    syncEncounterMusic();
    syncDrawResult();
    document.dispatchEvent(new document.defaultView.CustomEvent('buncho-game-panel',{detail:panel}));
    const sheet=root.querySelector('.game-bird-sheet'),opening=sheetOpen&&!sheet.open;
    const oldSheetScroll=sameView&&sheetOpen&&sheet.dataset.birdId===selected?sheet.scrollTop:0;
    if(!sheetOpen||sheet.dataset.birdId!==selected)tapTurn=null;
    disposePerch?.();disposePerch=null;
    if(sheetOpen){sheet.dataset.birdId=selected;sheet.innerHTML=renderRaptorNotice(world)+birdSheet();if(opening)sheet.showModal();bindEncore(sheet);bindLadder(sheet);bindWindow(sheet);bindBoat(sheet);bindStudy(sheet.querySelector('[data-toy-study]'));disposePerch=bindPerchDiscoveryPhoto(sheet.querySelector('[data-perch-discovery]'));}else{if(sheet.open)sheet.close();sheet.innerHTML='';delete sheet.dataset.birdId;}
    paintSaveNotice();
    for(const [id,value] of Object.entries(drafts.get(draftKey())||{})){const input=root.querySelector(`#${id}`);if(input)input.value=value;}
    root.querySelectorAll('details[data-game-details]').forEach(d=>{if(openDetails.has(d.dataset.gameDetails))d.open=true;});
    if(sheetOpen)sheet.scrollTop=oldSheetScroll;
    if(oldPanelScroll!==undefined&&panel!=='garden')overlay.querySelector(':scope > .game-panel').scrollTop=oldPanelScroll;
    if(oldFriendScroll!==undefined&&root.querySelector('.game-friend-houses'))root.querySelector('.game-friend-houses').scrollLeft=oldFriendScroll;
    if(oldGuestScroll&&overlay.querySelector('[data-guest-sheet]'))overlay.querySelector('[data-guest-sheet]').scrollTop=oldGuestScroll;
    bindGuestArtFallbacks(overlay);
    for(const button of overlay.querySelectorAll('[data-guest-action]'))guestActions.set(button,guestToken(world,guestView(),button));
    bindGuestRecall(overlay);
    const renderedFamilyPan=root.querySelector('.game-family-pan');
    if(renderedFamilyPan){
      const hint=root.querySelector('[data-family-pan-hint]');
      if(hint)hint.hidden=renderedFamilyPan.scrollWidth<=renderedFamilyPan.clientWidth+1;
      if(oldFamilyScroll){renderedFamilyPan.scrollLeft=oldFamilyScroll.left;renderedFamilyPan.scrollTop=oldFamilyScroll.top;}
    }
    // Replacing the decoration DOM must not move the next item under a finger.
    // Keep both scroll tracks across preview, equip and background refresh.
    if(panel==='decorate'){
      const slots=root.querySelector('.game-decor-slots'),collection=root.querySelector('.game-collection');
      if(oldDecorScroll&&slots){slots.scrollLeft=oldDecorScroll.slots;if(collection)collection.scrollTop=oldDecorScroll.collection||0;}
      else if(slots){
        const active=slots.querySelector('[aria-pressed=true]'),track=slots.getBoundingClientRect(),item=active?.getBoundingClientRect();
        if(item&&item.right>track.right)slots.scrollLeft+=item.right-track.right;
        else if(item&&item.left<track.left)slots.scrollLeft+=item.left-track.left;
      }
    }
    const room=root.querySelector('.game-room');
    if(room){
      const tall=globalThis.matchMedia?.('(max-width: 600px)').matches;
      room.dataset.layout=tall?'tall':'wide';
    }
    const homeScene=room?.dataset.field==='home',homeFrame=homeScene?root.querySelector('.game-main')?.getBoundingClientRect():null;
    const nextSharedMeal=homeScene?sharedMeal(room):null,mealHandoff=oldSharedMeal!==nextSharedMeal&&!!(oldSharedMeal||nextSharedMeal);
    // The panorama uses its explicit camera transform, not native scroll.
    // Focusing a newly relocated bird must not scroll the whole control rail.
    if(homeScene&&(oldSharedMeal||nextSharedMeal))root.querySelector('.game-main').scrollLeft=0;
    // A new dining assignment invalidates offsets from the old seats. A short
    // dissolve rather than a traveling hit target keeps rapid family care
    // tappable even while visual motion is enabled.
    homeAutonomy.sync(homeScene?room:null,homeScene?world.worldId+'|'+room.dataset.layout+'|'+room.dataset.portraitPacking+'|'+room.clientWidth+'|'+room.clientHeight+(nextSharedMeal?'|meal:'+nextSharedMeal:''):null);
    let homeBirdBoxes=null;
    if(world.settings.motion&&!world.paused&&document.documentElement.dataset.motion!=='off'&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
      for(const el of root.querySelectorAll('.game-room-bird:not(.game-nestling)')){
        const old=oldBirdPositions.get(el.dataset.birdId),next=el.getBoundingClientRect();
        if(!old||!el.animate)continue;
        const dx=old.left-next.left,dy=old.top-next.top;
        if(Math.abs(dx)<1&&Math.abs(dy)<1)continue;
        const base='translate(calc(-1 * var(--foot-x)), calc(-1 * var(--foot-y)))';
        const scene=room?.getBoundingClientRect();
        if(homeScene&&!homeBirdBoxes)homeBirdBoxes=[...room.querySelectorAll('.game-room-bird')].map(other=>{
          const rect=other.getBoundingClientRect(),prior=oldBirdPositions.get(other.dataset.birdId);
          const moved=prior&&(Math.abs(rect.left-prior.left)>=1||Math.abs(rect.top-prior.top)>=1);
          return {el:other,box:moved?homeRoomSweep(prior,rect)||rect:rect};
        });
        const noHomeHop=homeScene&&(mealHandoff||!!root.querySelector('.game-main>.game-welcome')||!homeRoomHopClear(old,next,homeBirdBoxes.filter(b=>b.el!==el).map(b=>b.box),homeFrame));
        if(noHomeHop||scene&&(Math.hypot(dx,dy)>scene.width*.27||Math.abs(dy)>scene.height*.24)){
          // A still sprite cannot show a true flight cycle. Distant changes use
          // a brief dissolve rather than pretending to glide with closed wings.
          el.animate([{opacity:.15},{opacity:1}],{duration:220,easing:'ease-out'});
          continue;
        }
        // One brief arc and landing, not continuous breathing/bobbing or a
        // slow glide. The feet start and finish at verified contact anchors.
        el.animate([
          {transform:`${base} translate(${dx}px,${dy}px)`,offset:0},
          {transform:`${base} translate(${dx*.55}px,${dy*.55-14}px)`,offset:.43},
          {transform:`${base} translate(${dx*.12}px,${dy*.12-5}px)`,offset:.78},
          {transform:base,offset:1},
        ],{duration:420,easing:'cubic-bezier(.25,.6,.3,1)'});
      }
    }
    if(focusBird&&!sheetOpen){const el=root.querySelector(`${focusRoster?'.game-roster-catalog ':''}button[data-game-select="${focusBird}"]`);el?.focus({preventScroll:true});}
    if(!opening&&!focusBird&&!focusDrop&&!focusId&&focusIndex>=0){const el=root.querySelectorAll('button,input,select,summary')[focusIndex];if(el&&el.tagName===focus.tagName&&el.textContent===focus.textContent)el.focus({preventScroll:true});}
    if(focusId){const el=root.querySelector(`#${focusId}`);if(el&&el.tagName===focus.tagName){if(focusValue!==null&&el.type!=='file')el.value=focusValue;el.focus({preventScroll:true});if(typeof selectionStart==='number'&&el.setSelectionRange)try{el.setSelectionRange(selectionStart,selectionEnd);}catch{}}}
    // Keep optional notices outside the same full motion envelopes already
    // used by drop placement, also during a control change mid-hop.
    homeNoticeSweeps=homeBirdBoxes?.map(({box})=>({left:box.left-4,right:box.right+4,top:box.top-14,bottom:box.bottom+24}))||[];
    homeNoticeSweepUntil=homeNoticeSweeps.length?root.ownerDocument.defaultView.performance.now()+450:0;
    placeSceneText();
    if(homeScene&&!poseEnabled())updatePoses(true);
    if(focusGuide&&!opening&&!sheetOpen&&panel==='garden'){
      const guide=root.querySelector('.game-main > :is(.game-first-care,.game-first-care-resume)');
      if(guide){
        const target=guide.hasAttribute('data-guide-no-space')?document.querySelector('.game-scene-controls-toggle'):
          guide.hasAttribute('data-guide-compact')?guide.querySelector('.game-first-care-focus'):
          ([...guide.querySelectorAll('button:not(.game-first-care-focus)')].find(button=>button.dataset.firstCare===focusGuide)||guide.querySelector('button:not(.game-first-care-focus)'));
        target?.focus({preventScroll:true});
        if(oldGuideScroll!==undefined&&guideReading)guide.scrollTop=oldGuideScroll;
      }
    }
    placeGemDrops(homeNoticeSweeps);
    if(focusDrop&&!opening&&!sheetOpen&&panel==='garden'){
      const pickup=[...root.querySelectorAll('[data-gem-collect]')].find(el=>el.dataset.gemCollect===focusDrop);
      if(pickup?.getClientRects().length)pickup.focus({preventScroll:true});
      else if(pickup)(root.querySelector('.game-secondary-menu[open] .game-menu-close')||root.querySelector('#game-nav-open[data-drop-overflow]')||document.querySelector('.game-scene-controls-toggle'))?.focus({preventScroll:true});
    }
    if(opening)root.querySelector('#game-sheet-close')?.focus({preventScroll:true});
    const welcome=root.querySelector('.game-welcome'),welcomeKey=welcomeViewKey();if(welcome&&welcomeKey!==welcomeFocusKey&&panel==='garden'&&!sheetOpen){welcomeFocusKey=welcomeKey;const target=welcome.hasAttribute('data-welcome-no-space')?document.querySelector('.game-scene-controls-toggle'):welcome.hasAttribute('data-welcome-peek-only')?welcome.querySelector('#game-welcome-read'):welcome.querySelector('#game-welcome-close');target?.focus({preventScroll:true});}
    // Focus restoration must not pull an open reading surface back to its top.
    for(const d of root.querySelectorAll('details[open][data-game-details]')){const offset=oldDisclosureScroll.get(d.dataset.gameDetails);if(offset){d.scrollTop=offset.top;d.scrollLeft=offset.left;}}
    const tabs=root.querySelector('.game-secondary-menu[open] .game-tabs');if(tabs&&oldTabsScroll){tabs.scrollTop=oldTabsScroll.top;tabs.scrollLeft=oldTabsScroll.left;}
    const welcomePane=root.querySelector('.game-welcome');if(oldWelcomeScroll&&welcomePane?.dataset.welcomeView===welcomeKey){welcomePane.scrollTop=oldWelcomeScroll.top;welcomePane.scrollLeft=oldWelcomeScroll.left;const letterBody=welcomePane.querySelector('.game-letter-body');if(letterBody)letterBody.scrollTop=oldWelcomeScroll.bodyTop;}
    if(oldPanelScroll!==undefined&&panel!=='garden')overlay.querySelector(':scope > .game-panel').scrollTop=oldPanelScroll;
    if(oldOverlayScroll!==undefined)overlay.scrollTop=oldOverlayScroll;
    if(sheetOpen)sheet.scrollTop=oldSheetScroll;
    raptorReturnPrompt?.sync();
    endingPlayer?.sync();syncFriendshipMovieOffer();
    syncFamilyClockDialog();
    if(homeScene&&(oldSharedMeal||nextSharedMeal))root.querySelector('.game-main').scrollLeft=0;
  }
  function artPayload(b, e) { const seed=gameCardSeed(world,b,e),memory=roomArtMemoryReference(world,e);return memory?{...seed,memory}:seed; }
  // Only our captured poll may advance this gesture's token. Never adopt an
  // arbitrary newer revision: a peer write must still fail the engine guard.
  function reserveCareIntent(token=economyToken(world)){
    if(pendingCareIntent)return null;
    return pendingCareIntent={token,poll:pollFlight};
  }
  function releaseCareIntent(intent){if(pendingCareIntent===intent)pendingCareIntent=null;}
  async function afterCarePoll(intent,current){
    const flight=intent.poll;await flight.promise;
    if(pendingCareIntent!==intent||!current())return null;
    const before=flight.before,after=flight.after;
    if(!before||!after||before.worldId!==intent.token.worldId||before.revision!==intent.token.revision||after.worldId!==intent.token.worldId||world.worldId!==after.worldId||world.revision!==after.revision){
      rejectCareFeedback();
      setMessage('おうちが変わったよ。もう一度選んでね。');render();return null;
    }
    return {worldId:after.worldId,revision:after.revision};
  }
  async function careAction(button) {
    const kind=button.dataset.gameCare, birdId=button.dataset.careBirdId || null;
    const foodId=kind==='feed'?selectedFood(findBird(world,birdId)||{}):'seed';
    const expectedWorldId=world.worldId, expectedSelection=selected, expectedPanel=panel, generation=careGeneration, gestureAt=Date.now();
    if(!['feed','pet','clean'].includes(kind)||button.disabled)return;
    const intent=reserveCareIntent();if(!intent)return;
    try{
      const current=()=>alive&&root.isConnected&&world.worldId===expectedWorldId&&selected===expectedSelection&&panel===expectedPanel&&generation===careGeneration;
      // Unlock starts synchronously in this click; no sound plays before commit.
      const unlocked=careSoundEnabled()?audio.unlockFromGesture():Promise.resolve(false);
      const token=intent.poll?await afterCarePoll(intent,current):intent.token;if(!token)return;
      let feedback;
      const committed=await mutate(w=>{
        if(w.worldId!==expectedWorldId)throw new Error('庭が変わりました。もう一度えらんでね。');
        feedback=kind==='feed'?feedBird(w,birdId,gestureAt,token,foodId):kind==='pet'?petBird(w,birdId,gestureAt,token):cleanGarden(w,gestureAt);
        // Feedback is deliberately NOT returned: transactions require the world.
      },'',()=>alive&&root.isConnected,{bump:false,advancePaused:false,advanceCurrent:false,careIntent:intent});
      releaseCareIntent(intent);
      if(!committed||!feedback||!current())return;
      if(!feedback.birdId&&feedback.kind!=='clean'&&feedback.message){setMessage(feedback.message);render();return;}
      if((kind==='feed'&&feedback.changed)||(kind==='pet'&&(feedback.changed||feedback.reason==='full')))firstCareEarned(birdId,kind);
      if(feedback.changed)trackEvent('game_care',{site_area:'game',action:kind});
      lastReply='';replyBird=null;
      careFeedback={...feedback,gestureAt,saved:store.mode!=='memory',worldId:expectedWorldId,revision:world.revision};setMessage('');
      startHomeResponse(feedback,{kind,birdId});
      if(kind==='pet'&&sheetOpen&&panel==='garden'&&perchWorld!==expectedWorldId&&
         homeResponse?.kind==='pet'&&homeResponse.targets.includes(birdId)){
        perchWorld=expectedWorldId;
        homeResponse.perched=true;
        careFeedback.perched=true;
      }
      if(kind==='pet')careFeedback.petReply=petCareReply(world,findBird(world,birdId),careFeedback);
      if(['pet','feed'].includes(kind)&&(feedback.changed||kind==='pet'&&feedback.reason==='full')){
        careGesture={birdId,worldId:expectedWorldId,kind};clearTimeout(gestureTimer);
        gestureTimer=setTimeout(()=>{if(!current())return;careGesture=null;root.querySelectorAll('.game-care-cheer,.game-sheet-cheer').forEach(node=>node.remove());root.querySelectorAll('.game-care-rub-note').forEach(node=>{node.textContent='';});},850);
      }
      render();
      showGemReward(feedback.gemAward,undefined,feedback.goldAward);
      if(feedback.changed&&careSoundEnabled()){
        const canPlay=()=>current()&&!document.hidden&&Date.now()-gestureAt<=1500&&careSoundEnabled();
        const opened=await unlocked;
        if(!canPlay())return;
        const played=opened&&await audio.chirp(canPlay);
        if(!played&&canPlay()){setMessage('この端末では合成音を鳴らせませんでした。ことばの返事はそのまま楽しめます。');render();}
      }
    }finally{releaseCareIntent(intent);}
  }
  async function changeCareSound(enabled) {
    const request=++soundRequest,expectedWorldId=world.worldId;
    explicitSound=enabled;soundChoice=enabled;cancelCareEffects();audio.setEnabled(enabled);
    try { localStorage.setItem('buncho.care-sound-choice.v1',JSON.stringify({explicit:true,enabled})); } catch { /* The immediate mute remains effective even if device preferences cannot save. */ }
    if(enabled)audio.unlockFromGesture(); // gesture only; enabling does not chirp
    const guard=()=>alive&&root.isConnected&&request===soundRequest&&world.worldId===expectedWorldId;
    const committed=await mutate(w=>{w.settings.careSound=enabled;},enabled?'合成音をONにしました。ふれあいを選ぶと短い音が鳴ります。':'合成音を止めました。',guard);
    if(!guard())return;
    if(committed)soundChoice=null; // failed mute remains muted in this view
    audio.setEnabled(careSoundEnabled());render();
  }
  function closeGameMenu(){const menu=root.querySelector('.game-secondary-menu');if(!menu)return;menu.open=false;menu.scrollTop=0;placeSceneCaption();(root.querySelector('[data-game-open-menu]')||menu.querySelector('summary')).focus({preventScroll:true});}
  function menuKeydown(ev){
    if(ev.key==='Escape'&&ev.target.closest('.game-welcome')){ev.preventDefault();dismissWelcome();return;}
    if(ev.key==='Escape'&&panel==='outdoors'&&!sheetOpen){ev.preventDefault();closePanel();return;}
    if(ev.key==='Escape'&&root.querySelector('.game-successor-dialog[open]')){ev.preventDefault();if(!successorBusy)closeSuccessorDialog();return;}
    if(ev.key==='Escape'&&root.querySelector('.game-independence-dialog[open]')){ev.preventDefault();if(!independenceBusy)closeIndependenceDialog();return;}
    if(ev.key==='Escape'&&root.querySelector('.game-adoption-dialog[open]')){ev.preventDefault();if(!adoptionBusy)closeAdoptionDialog();return;}
    if(ev.key==='Escape'&&root.querySelector('.game-reset-dialog[open]')){ev.preventDefault();if(!resetPending)closeResetDialog();return;}
    const sheet=root.querySelector('.game-reset-dialog[open],.game-adoption-dialog[open],.game-independence-dialog[open],.game-successor-dialog[open],.game-bird-sheet[open]');
    if(sheet&&ev.key==='Tab'){
      const controls=[...sheet.querySelectorAll('button,input,select,textarea,a[href],summary,[tabindex]')].filter(el=>{
        if(el.disabled||el.tabIndex<0||!el.getClientRects().length||el.closest('[hidden],[inert]'))return false;
        for(let node=el.parentElement;node&&node!==sheet;node=node.parentElement){if(node.tagName==='DETAILS'&&!node.open){const summary=node.querySelector(':scope > summary');if(el!==summary&&!summary?.contains(el))return false;}}
        return true;
      });
      const index=controls.indexOf(document.activeElement);
      if(controls.length){ev.preventDefault();const next=index<0?(ev.shiftKey?controls.length-1:0):(index+(ev.shiftKey?-1:1)+controls.length)%controls.length;controls[next].focus();}
      return;
    }
    // WebKit can leave native Tab on an open summary when the first action
    // is below this scrollable dialog. Preserve that one forward DOM-order step.
    if(panel==='health'&&ev.key==='Tab'&&!ev.shiftKey&&!ev.altKey&&!ev.ctrlKey&&!ev.metaKey){
      const summary=ev.target.closest('.life-caretaker-fold[open] > summary');
      const hire=summary?.closest('.game-panel-overlay[open]')&&summary.parentElement.querySelector('.caretaker-recruitment button[data-life-hire]:not(:disabled)');
      if(hire&&!hire.closest('[hidden],[inert]')){ev.preventDefault();hire.focus();return;}
    }
    if(ev.key==='Escape'&&ev.target.closest('.game-secondary-menu[open]')){ev.preventDefault();closeGameMenu();}
  }
  function syncCarePreference(ev) {
    if(!alive||!root.isConnected)return;
    if(ev.key===leafGapKey(world)){render();return;}
    if(ev.key===ROOM_ART_KEY||ev.key===null){roomArt=readRoomArt(guideStorage);render();}
    if(ev.key!=='buncho.care-sound-choice.v1')return;
    try {const p=JSON.parse(ev.newValue||'null');if(p?.explicit!==true||typeof p.enabled!=='boolean')return;explicitSound=p.enabled;soundChoice=null;cancelCareEffects();audio.setEnabled(careSoundEnabled());render();} catch {}
  }
  function unlockCareCapture(ev) {
    if(ev.isTrusted&&alive&&root.isConnected&&ev.target.closest?.('#game-root,[data-game-title-slot],[data-game-world-control]')&&careSoundEnabled())audio.unlockFromGesture();
  }
  let lifeBusy=false;
  async function lifeAction(button){
    if(lifeBusy||button.disabled)return;lifeBusy=true;button.disabled=true;
    const token=economyToken(world),at=Date.now();let result;
    try{const committed=await mutate(w=>{result=button.dataset.lifeTreat?treatBird(w,button.dataset.lifeTreat,token,at):button.dataset.lifeHire?hireCaretaker(w,Number(button.dataset.lifeHire),token,at):honorBird(w,button.dataset.lifeIncense||button.dataset.lifePray,button.dataset.lifeIncense?'incense':'prayer',token,at);},'',()=>alive,{bump:false,advanceCurrent:false});if(committed){setMessage(result?.message||'');render();}}
    finally{lifeBusy=false;if(button.isConnected)button.disabled=false;}
  }
  async function click(ev) {
    const encoreButton=ev.target.closest?.('[data-encore-action]');
    if(encoreButton){await chooseEncore(encoreButton);return;}
    if((encoreOwner||encorePending)&&ev.target.closest?.('button,a,summary,input,select'))clearEncore();
    const studyButton=ev.target.closest?.('[data-study-action]');
    if(studyButton){await studyInput(studyButton);return;}
    if(toyStudy&&ev.target.closest?.('button')){
      const panel=root.querySelector('[data-toy-study]');
      toyStudy=null;studySerial++;
      if(panel){
        const entry=studyControls(chosen(),panel.dataset.toyStudy==='furniture');
        panel.outerHTML=entry;
        bindStudy(root.querySelector('[data-toy-study]'));
      }
    }
    const guestRecallButton=ev.target.closest?.('[data-guest-recall-key]');
    if(guestRecallButton){if(ev.isTrusted)await chooseGuestRecall(guestRecallButton);return;}
    const guestButton=ev.target.closest?.('[data-guest-action]');
    if(guestButton){
      // The existing garden controller may refresh its own observation menu independently.
      if(guestButton.dataset.guestAction==='approach'&&!guestActions.has(guestButton)){
        const scene=guestButton.closest('.finch-garden');
        if(scene?.dataset.gardenWorld!==world.worldId||Number(scene.dataset.gardenRevision)!==world.revision)return;
        guestActions.set(guestButton,guestToken(world,guestView(),guestButton));
      }
      if((guestRecallArrival||guestRecallPlayButtons.has(guestButton))&&!ev.isTrusted)return;
      await chooseGuest(guestButton);return;
    }
    const showcaseDestination=ev.target.closest?.('[data-showcase-go-garden]');
    if(showcaseDestination){
      if(busy||world.encounters.raptor?.active||world.paused||showcaseDestination.dataset.showcaseWorld!==world.worldId)return;
      const expected={worldId:world.worldId,revision:world.revision},gardenId=showcaseDestination.dataset.showcaseGoGarden;let result;
      const committed=await mutate(w=>{if(!w.showcase?.entries.some(e=>e.gardenId===gardenId)||w.encounters.raptor?.active||w.paused)return w;result=encounterSystem.selectGarden(w,gardenId,expected);return w;},'',()=>alive,{bump:false,advanceCurrent:false});
      if(committed&&(result?.changed||result?.resumed)){sheetOpen=false;fieldViewRequest++;cancelCareEffects();panel='outdoors';render();focusPanel();}return;
    }
    const expeditionDestination=ev.target.closest?.('[data-expedition-go-garden]');
    if(expeditionDestination){
      if(busy||world.encounters.raptor?.active||world.paused||expeditionDestination.dataset.expeditionWorld!==world.worldId)return;
      const expected={worldId:world.worldId,revision:world.revision},gardenId=expeditionDestination.dataset.expeditionGoGarden;let result;
      const committed=await mutate(w=>{if(!w.expedition?.entries.some(e=>e.gardenId===gardenId)||w.encounters.raptor?.active||w.paused)return w;result=encounterSystem.selectGarden(w,gardenId,expected);return w;},'',()=>alive,{bump:false,advanceCurrent:false});
      if(committed&&(result?.changed||result?.resumed)){sheetOpen=false;fieldViewRequest++;cancelCareEffects();panel='outdoors';render();focusPanel();}return;
    }
    const leafDestination=ev.target.closest?.('[data-leaf-go-garden]');
    if(leafDestination){
      if(busy||world.encounters.raptor?.active||world.paused||leafDestination.dataset.leafWorld!==world.worldId)return;
      const expected={worldId:world.worldId,revision:world.revision},gardenId=leafDestination.dataset.leafGoGarden;let result;
      const committed=await mutate(w=>{if(w.leafEvent?.entry?.gardenId!==gardenId||w.encounters.raptor?.active||w.paused)return w;result=encounterSystem.selectGarden(w,gardenId,expected);return w;},'',()=>alive,{bump:false,advanceCurrent:false});
      if(committed&&(result?.changed||result?.resumed)){sheetOpen=false;fieldViewRequest++;cancelCareEffects();panel='outdoors';render();focusPanel();}return;
    }
    const movieDismiss=ev.target.closest?.('[data-friendship-movie-dismiss]');
    if(movieDismiss){ev.preventDefault();friendshipMovieOffers.delete(movieDismiss.dataset.friendshipMovieDismiss);syncFriendshipMovieOffer();focusAfterFriendshipOffer(movieDismiss.dataset.friendshipMovieDismiss);return;}
    const movieOpen=ev.target.closest?.('[data-friendship-movie-open]');
    if(movieOpen){ev.preventDefault();const id=movieOpen.dataset.friendshipMovieOpen;if(await endingPlayer?.openFriendship(id,movieOpen)){friendshipMovieOffers.delete(id);movieOpen.closest('[data-friendship-movie-offer]')?.remove();}return;}
    const endingButton=ev.target.closest?.('[data-ending-replay]');if(endingButton){ev.preventDefault();void endingPlayer?.open(endingButton.dataset.endingReplay);return;}
    const suggestionButton=ev.target.closest?.('[data-game-name-suggest],[data-game-name-cancel]');
    if(suggestionButton){
      const b=chosen(),input=root.querySelector('#game-name');
      if(!input||input.dataset.gameDraftBird!==b.id||input.dataset.gameDraftWorld!==world.worldId)return;
      if(suggestionButton.dataset.gameNameCancel){input.value=b.name;const draft=drafts.get(draftKey());if(draft)delete draft['game-name'];nameSuggestionOrigins.delete(draftKey());}
      else{
        const suggestion=suggestLegacyNumberedNames(world).find(item=>item.birdId===b.id);
        if(!suggestion||suggestionButton.dataset.gameNameSuggest!==b.id||suggestionButton.dataset.nameBefore!==b.name||suggestionButton.dataset.nameWorld!==world.worldId){render();return;}
        input.value=suggestion.newSuggestion;rememberDraft({target:input});nameSuggestionOrigins.set(draftKey(),{worldId:world.worldId,birdId:b.id,oldName:b.name});
      }
      input.focus({preventScroll:true});input.select();return;
    }

    if(Date.now()<homeSuppress&&ev.detail!==0&&ev.target.closest?.(cameraRoomSelector)){ev.preventDefault();return;}
    if(ev.target.closest?.('[data-home-camera-reset]')){liveHomeCamera(null);placeReadableRailControls(root.querySelector('.game-main'));placeFirstCareGuide(root.querySelector('.game-main'));placeGemDrops();return;}
    if(Date.now()<suppressSwipeClickUntil){ev.preventDefault();return;}
    if(ev.target.matches('.game-bird-sheet')){const r=ev.target.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)closeBirdSheet();return;}
    const button=ev.target.closest('button');if(!button||!root.contains(button))return;
    if(button.hasAttribute('data-roster-clear')&&panel==='roster'){
      rosterQuery='';const input=root.querySelector('#game-roster-search');if(input){input.value='';applyRosterFilter();input.focus();}return;
    }
    if(button.hasAttribute('data-game-raptor-home')){await returnRaptorHome();return;}
    if(button.hasAttribute('data-friend-garden-go')){
      const card=button.closest('[data-friend-visit-play]'),visit=friendVisit,place=button.dataset.friendGardenGo;
      const answer=visit?.answer;
      const current=()=>{
        const pair=friendVisitPair();
        return alive&&friendVisit===visit&&!!answer&&visit.answer===answer&&card&&pair&&
          root.contains(button)&&root.contains(card)&&!button.disabled&&button.dataset.friendGardenGo===place&&
          !sheetOpen&&!fieldPending&&!document.hidden&&!document.body.dataset.gameViewBlocked&&
          !endingPlayer?.active()&&Object.hasOwn(friendGardenOptions,place)&&card.dataset.friendVisitPlay===pair.host.id&&
          Number(card.dataset.visitView)===fieldViewRequest&&Number(card.dataset.visitRevision)===world.revision;
      };
      if(!current())return;
      if(busy){
        const before=JSON.stringify(world);
        if(!await settleEncorePoll(before,encoreNotice)||JSON.stringify(world)!==before||!current())return;
      }
      const trip={...visit,revision:world.revision},request=++fieldViewRequest;
      cancelCareEffects();panel='outdoors';encounterMode='outdoors';setMessage('');render();
      const opened=await encounterController?.garden(place,trip);
      if(!opened&&alive&&fieldViewRequest===request&&panel==='outdoors'&&!world.encounters.garden.open){
        panel='garden';
        if(world.worldId===trip.worldId&&world.field.hostId===trip.hostId)friendVisit={...trip,view:request};
        render();focusPanel();
      }
      return;
    }
    if(button.hasAttribute('data-friend-visit-save')){
      const card=button.closest('[data-friend-visit-play]'),visit=friendVisit,pair=friendVisitPair();
      const current=()=>alive&&friendVisit===visit&&!!friendVisitPair()&&!sheetOpen&&!document.hidden&&
        !document.body.dataset.gameViewBlocked&&!fieldPending&&!endingPlayer?.active();
      if(!pair||!card||!visit.answer||busy||!current()||card.dataset.friendVisitPlay!==pair.host.id||
         Number(card.dataset.visitView)!==fieldViewRequest||Number(card.dataset.visitRevision)!==world.revision)return;
      const token=economyToken(world),answer=visit.answer;
      let saved;
      const committed=await mutate(w=>{saved=rememberFriendVisit(w,visit,answer,token);},'',current,
        {bump:false,advanceCurrent:false,recognizeEndings:false,renderAfter:false});
      if(committed&&!saved&&current())setMessage('もう一度 しぐさを えらんでね。');
      render();
      if(saved&&current())root.querySelector('[data-friend-visit-saved]')?.focus({preventScroll:true});
      return;
    }
    if(button.hasAttribute('data-friend-visit-answer')){
      const card=button.closest('[data-friend-visit-play]'),answer=button.dataset.friendVisitAnswer,visit=friendVisit;
      const previousAnswer=visit?.answer;
      const current=()=>{
        const pair=friendVisitPair();
        return alive&&friendVisit===visit&&card&&pair&&visit.answer===previousAnswer&&root.contains(button)&&root.contains(card)&&
          !button.disabled&&button.dataset.friendVisitAnswer===answer&&!sheetOpen&&!document.hidden&&!document.body.dataset.gameViewBlocked&&
          !fieldPending&&!endingPlayer?.active()&&card.dataset.friendVisitPlay===pair.host.id&&
          Number(card.dataset.visitView)===fieldViewRequest&&Number(card.dataset.visitRevision)===world.revision&&
          ['together','watch','close'].includes(answer);
      };
      if(!current())return;
      // A read-only observation may overlap the tap. Keep the exact visit,
      // DOM and snapshot; do not carry this choice across another saved world.
      if(busy){
        const before=JSON.stringify(world);
        if(!await settleEncorePoll(before,encoreNotice)||JSON.stringify(world)!==before||!current())return;
      }
      if(answer==='close'){friendVisit=null;render();focusPanel();return;}
      friendVisit.answer=answer;
      render();
      root.querySelector('[data-friend-visit-result]')?.focus({preventScroll:true});
      return;
    }
    if(button.hasAttribute('data-pair-home-starter-choice')||button.hasAttribute('data-pair-home-answer')){
      const card=button.closest('.game-bird-sheet[open] [data-pair-home]');
      const woodland=pairGuideReturnFor(chosen());
      if(woodland?.place==='komorebi'){
        const view=fieldViewRequest,starterId=card?.dataset.pairHomeStarter;
        const pick=button.dataset.pairHomeStarterChoice,answer=button.dataset.pairHomeAnswer;
        const choosing=button.hasAttribute('data-pair-home-starter-choice');
        const valid=()=>{
          if(!alive||!sheetOpen||view!==fieldViewRequest||fieldPending||document.hidden||
            document.body.dataset.gameViewBlocked||pairGuideReturnFor(chosen())!==woodland||!card||
            card.dataset.pairHome!==woodland.leadId||Number(card.dataset.pairHomeView)!==view||
            card.dataset.pairHomeKey!==woodland.key||card.dataset.pairHomeStarter!==starterId)return false;
          const live=root.querySelector('.game-bird-sheet[open] [data-pair-home]');
          if(live?.dataset.pairHomeKey!==woodland.key||live.dataset.pairHomeStarter!==starterId)return false;
          const pair=pairGuideHomeBirds(world,woodland);
          if(!pair)return false;
          const scene=pairGladeHomeScene(woodland,pair);
          if(scene.starter.id!==starterId)return false;
          return choosing?button.closest('[data-pair-home-bird]')?.dataset.pairHomeBird===pick&&pair.some(bird=>bird.id===pick&&pairGladeHomeReady(bird)):
            button.dataset.pairHomeAnswerStarter===starterId&&
            (answer==='copy'?scene.canCopy:answer==='watch'&&scene.canStart);
        };
        if(!card?.isConnected||!valid()||busy&&(!await settlePresentationPoll()||!valid()))return;
        if(choosing){
          if(pick===starterId)return;
          // Replacing the moment also invalidates an in-flight answer for the old role.
          pairGuideReturn={...woodland,starterId:pick,answer:null};
          render();
          const next=[...root.querySelectorAll('[data-pair-home-starter-choice]')].find(el=>el.dataset.pairHomeStarterChoice===pick);
          next?.focus({preventScroll:true});
          next?.scrollIntoView({block:'nearest',behavior:'instant'});
        }else{
          woodland.answer=answer;
          render();
          const result=root.querySelector('[data-pair-home-result]');
          result?.focus({preventScroll:true});
          result?.scrollIntoView({block:'nearest',behavior:'instant'});
        }
        return;
      }
      if(button.hasAttribute('data-pair-home-starter-choice'))return;
      const moment=pairGuideReturnFor(chosen()),view=fieldViewRequest,answer=button.dataset.pairHomeAnswer;
      const current=()=>alive&&sheetOpen&&view===fieldViewRequest&&!fieldPending&&!document.hidden&&
        !document.body.dataset.gameViewBlocked&&pairGuideReturnFor(chosen())===moment&&
        root.querySelector('.game-bird-sheet[open] [data-pair-home]')?.dataset.pairHome===moment.leadId;
      if(!moment||!card||card.dataset.pairHome!==moment.leadId||Number(card.dataset.pairHomeView)!==view||
        !['copy','watch'].includes(answer)||!current()||busy&&(!await settlePresentationPoll()||!current()))return;
      moment.answer=answer;
      render();
      const result=root.querySelector('[data-pair-home-result]');
      result?.focus({preventScroll:true});
      result?.scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    if(button.hasAttribute('data-glade-home-answer')){
      const scene=button.closest('.game-bird-sheet[open] [data-glade-home]'),moment=gladeReturnFor(chosen());
      const answer=button.dataset.gladeHomeAnswer,view=fieldViewRequest;
      const current=()=>alive&&sheetOpen&&view===fieldViewRequest&&!fieldPending&&!document.hidden&&
        !document.body.dataset.gameViewBlocked&&gladeReturnFor(chosen())===moment&&
        root.querySelector('.game-bird-sheet[open] [data-glade-home]')?.dataset.gladeHome===moment.birdId;
      if(!scene||!moment||scene.dataset.gladeHome!==moment.birdId||Number(scene.dataset.gladeView)!==view||
        !['copy','own'].includes(answer)||!current())return;
      if(moment.soloGlade&&busy&&(!await settlePresentationPoll()||!current()))return;
      moment.answer=answer;
      render();
      const reply=root.querySelector('[data-glade-home-result]');
      reply?.focus({preventScroll:true});
      reply?.scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    if(button.hasAttribute('data-water-return-answer')){
      const scene=button.closest('.game-bird-sheet[open] [data-water-return]'),moment=waterReturnFor(chosen());
      const view=fieldViewRequest,answer=button.dataset.waterReturnAnswer;
      const current=()=>alive&&sheetOpen&&view===fieldViewRequest&&!fieldPending&&!document.hidden&&
        !document.body.dataset.gameViewBlocked&&waterReturnFor(chosen())===moment&&
        (moment.familyWater?moment.answer!==answer:!moment.answer);
      if(!moment||scene?.dataset.waterReturn!==moment.birdId||Number(scene.dataset.waterView)!==view||
        !['copy','watch'].includes(answer)||!current())return;
      if(busy&&(!await settlePresentationPoll()||!current()))return;
      moment.answer=answer;
      render();
      const reply=root.querySelector('[data-water-return-result]');
      reply?.focus({preventScroll:true});
      reply?.scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    if(button.matches('[data-sibling-reunion-select],[data-sibling-reunion-action]')){await playSiblingReunion(button);return;}
    if(button.hasAttribute('data-reunion-water')){
      const picker=button.closest('.game-bird-sheet[open] [data-reunion-memories][open]');
      const card=button.closest('[data-reunion-water-scene]'),choice=button.dataset.reunionWater;
      if(!picker||!card||!root.contains(button)||!Object.hasOwn(companionWaterScenes,choice))return;
      const view=fieldViewRequest,revision=Number(picker.dataset.revision),source=card.dataset.reunionWaterScene;
      const childId=chosen()?.id,selection=sheetReturn?.reunionMemory;
      const current=()=>{
        const child=chosen();
        const opened=root.querySelector('.game-bird-sheet[open] [data-reunion-memories][open] [data-reunion-water-scene]');
        return alive&&sheetOpen&&view===fieldViewRequest&&revision===world.revision&&!fieldPending&&!homeGoodbyePending&&
          !document.hidden&&!document.body.dataset.gameViewBlocked&&opened?.dataset.reunionWaterScene===source&&
          child&&child.id===childId&&selection&&sheetReturn?.reunionMemory===selection&&selection.id===source&&
          selection.arrivedTick===child.arrivedTick&&reunionMemories(child).some(item=>item.water&&item.entry.id===source);
      };
      if(Number(picker.dataset.view)!==view||!current())return;
      if(busy&&(!await settlePresentationPoll()||!current()))return;
      selection.waterChoice=choice;
      render();
      const now=root.querySelector('[data-reunion-water-now]');
      now?.focus({preventScroll:true});
      now?.scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    if(button.hasAttribute('data-reunion-memory')){
      const picker=button.closest('.game-bird-sheet[open] [data-reunion-memories][open]');
      const child=chosen(),id=button.dataset.reunionMemory,session=sheetReturn;
      if(!child||!session)return;
      const childId=child.id,arrivedTick=child.arrivedTick,view=fieldViewRequest,revision=world.revision,worldId=world.worldId;
      const previous=session.reunionMemory,sibling=session.siblingReunion;
      const current=()=>{
        const bird=chosen();
        return alive&&sheetOpen&&picker&&picker.open&&root.contains(picker)&&root.contains(button)&&button.closest('.game-bird-sheet[open] [data-reunion-memories][open]')===picker&&
          !button.disabled&&button.dataset.reunionMemory===id&&!document.hidden&&!document.body.dataset.gameViewBlocked&&
          !fieldPending&&!homeGoodbyePending&&view===fieldViewRequest&&revision===world.revision&&worldId===world.worldId&&
          Number(picker.dataset.view)===view&&Number(picker.dataset.revision)===revision&&
          session===sheetReturn&&session.reunionMemory===previous&&session.siblingReunion===sibling&&
          bird?.id===childId&&bird.arrivedTick===arrivedTick&&reunionMemories(bird).some(c=>c.entry.id===id);
      };
      if(!current())return;
      // The memory selection is presentation only. Wait for a normal local
      // observation only when the complete saved snapshot and live picker are unchanged.
      if(busy){
        const before=JSON.stringify(world),notice=encoreNotice;
        if(!await settleEncorePoll(before,notice)||JSON.stringify(world)!==before||!current())return;
      }
      delete session.siblingReunion;
      session.reunionMemory={id,arrivedTick};
      render();
      document.getElementById('game-reunion-memory-'+id)?.focus({preventScroll:true});
      root.querySelector('[data-reunion-scene]')?.scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    if(button.hasAttribute('data-home-pair-guide')){await followHomePair(button);return;}
    if(button.matches('[data-home-compare-peer],[data-home-compare-action],[data-home-compare-change]')){
      await playHomeComparison(button);
      return;
    }
    if(button.hasAttribute('data-diary-growth-home')){
      const card=button.closest('[data-diary-growth-key][open]');
      if(!card||!root.contains(button))return;
      const key=card.dataset.diaryGrowthKey;
      const available=()=>{
        const record=diaryGrowthRecord(diaryBirdId());
        if(!record||!root.querySelector('[data-diary-growth-key][open] [data-diary-growth-home]')||panel!=='diary'||sheetOpen||
          fieldPending||document.hidden||document.body.dataset.gameViewBlocked||!growthHomeAvailable()||
          key!==diaryGrowthKey(record)||diaryGrowthChoice?.key!==key)return null;
        return record;
      };
      if(!available())return;
      const view=fieldViewRequest;
      if(busy&&(!await settlePresentationPoll()||view!==fieldViewRequest))return;
      const record=available();
      if(!record)return;
      const {bird,entry}=record,choice=diaryGrowthChoice.choice;
      panel='garden';
      openBirdSheet(bird.id,null,null,null,null,{entryId:entry.id,stage:bird.stage,choice,previousBird:selected,reply:null});
      root.querySelector('[data-growth-home-action]')?.focus({preventScroll:true});
      return;
    }
    if(button.matches('[data-growth-parent-select],[data-growth-parent-action]')){await playGrowthParent(button);return;}
    if(button.matches('[data-growth-sibling-select],[data-growth-sibling-action]')){await playGrowthSibling(button);return;}
    if(button.hasAttribute('data-growth-home-action')){
      const card=button.closest('.game-bird-sheet[open] [data-growth-home]');
      if(!card||!root.contains(button))return;
      const memory=currentGrowthHome(chosen()),view=fieldViewRequest,choice=button.dataset.growthHomeAction;
      const current=()=>memory&&!memory.reply&&view===fieldViewRequest&&root.querySelector('.game-bird-sheet[open] [data-growth-home]')&&
        Number(card.dataset.growthHomeView)===view&&choice===memory.choice&&!fieldPending&&!document.hidden&&
        !document.body.dataset.gameViewBlocked&&currentGrowthHome(chosen())===memory;
      if(!current())return;
      if(busy&&(!await settlePresentationPoll()||!current()))return;
      memory.reply=gentleHomeReply(chosen(),choice);memory.replyRevision=world.revision;
      render();
      const result=root.querySelector('[data-growth-home-result]');
      result?.focus({preventScroll:true});
      result?.scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    if(button.hasAttribute('data-diary-growth-choice')){
      const card=button.closest('[data-diary-growth-key][open]'),choice=button.dataset.diaryGrowthChoice;
      if(!card||!root.contains(card)||!Object.hasOwn(growthChoices,choice))return;
      const key=card.dataset.diaryGrowthKey,before=diaryGrowthChoice;
      const current=()=>{
        if(!alive||panel!=='diary'||sheetOpen||fieldPending||document.hidden||document.body.dataset.gameViewBlocked||
          before!==diaryGrowthChoice||root.querySelector('[data-diary-growth-key][open]')?.dataset.diaryGrowthKey!==key)return false;
        const record=diaryGrowthRecord(diaryBirdId());
        return record&&diaryGrowthKey(record)===key;
      };
      if(!current()||busy&&(!await settlePresentationPoll()||!current()))return;
      diaryGrowthChoice={key,choice};render();
      const result=root.querySelector('[data-diary-growth-result]');
      result?.focus({preventScroll:true});
      result?.scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    if(button.matches('[data-water-family-pair],[data-water-family-play]')){playWaterFamily(button);return;}
    if(button.matches('[data-water-diary-outing],[data-water-family-outing]')){await revisitDiaryWater(button);return;}
    if(button.matches('[data-parent-water-days],[data-parent-water-day-id]')){chooseParentWaterDay(button);return;}
    if(button.hasAttribute('data-parent-water-diary-play')){playParentWaterDiary(button);return;}
    if(button.hasAttribute('data-water-focus')){await paintWaterDiary(button);return;}
    if(button.hasAttribute('data-trail-pick')){await pickTrail(button);return;}
    if(button.hasAttribute('data-trail-return')){await returnTrailWater(button);return;}
    if(button.hasAttribute('data-water-diary-play')){playWaterDiary(button);return;}
    if(button.matches('[data-diary-glade-toggle],[data-diary-glade-peer],[data-diary-glade-go]')){await chooseDiaryGladeOuting(button);return;}
    if(button.hasAttribute('data-relay-garden')){await visitFamilyRelayGarden(button);return;}
    if(button.matches('[data-relay-child],[data-relay-action]')){await playFamilyRelay(button);return;}
    if(button.hasAttribute('data-family-glade-outing')){await revisitFamilyGlade(button);return;}
    if(button.matches('[data-companion-diary-play],[data-companion-diary-child]')){await openCompanionMemory(button);return;}
    if(button.matches('[data-companion-family-choice],[data-companion-family-save]')){
      const bird=chosen(),scene=currentCompanionFamily(bird);
      const section=button.closest('.game-bird-sheet[open] [data-companion-family-home]');
      if(!scene||!section||section.dataset.companionFamilyHome!==scene.entry.id||
        Number(section.dataset.view)!==fieldViewRequest||document.hidden||document.body.dataset.gameViewBlocked||fieldPending)return;
      const choice=button.dataset.companionFamilyChoice,{entry,memory}=scene;
      if(choice){
        if(!['copy','own'].includes(choice))return;
        if(busy){
          const view=fieldViewRequest;
          if(!await settlePresentationPoll()||!alive||view!==fieldViewRequest||document.hidden||
            document.body.dataset.gameViewBlocked||fieldPending||currentCompanionFamily(chosen())?.memory!==memory)return;
        }
        memory.approach=choice;render();
        const active=root.querySelector('[data-companion-family-choice][aria-pressed="true"]');
        active?.focus({preventScroll:true});
        root.querySelector('[data-companion-family-result]')?.scrollIntoView({block:'nearest',behavior:'instant'});
        return;
      }
      if(busy||!memory.approach||storedCompanionFamilyMemory(world,entry,bird.id))return;
      const approach=memory.approach,token=economyToken(world),view=fieldViewRequest;
      const current=()=>view===fieldViewRequest&&sheetReturn?.companionMemory===memory&&!document.hidden&&!document.body.dataset.gameViewBlocked;
      let saved;
      const committed=await mutate(w=>{saved=rememberCompanionFamily(w,entry.id,bird.id,approach,token);},'',current,{advanceCurrent:false,bump:false,recognizeEndings:false});
      if(current()&&committed){
        if(saved)root.querySelector('[data-companion-family-saved]')?.focus();
        else{error='おうちの ようすが 変わったよ。もう一度 えらんでね。';render();}
      }
      return;
    }
    if(button.hasAttribute('data-companion-memory-act')){
      const entry=currentCompanionMemory(chosen());
      if(!entry||document.hidden||document.body.dataset.gameViewBlocked||busy||
        !button.closest('.game-bird-sheet[open] [data-companion-memory-home]')||
        Number(button.dataset.view)!==fieldViewRequest||button.dataset.companionMemoryAct!==entry.id)return;
      sheetReturn.companionMemory.played=true;render();
      root.querySelector('[data-companion-memory-act]')?.focus({preventScroll:true});
      root.querySelector('[data-companion-memory-answer]')?.scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    if(button.matches('[data-diary-discovery-bird],[data-diary-discovery-home]')){await openDiaryDiscovery(button);return;}
    if(button.hasAttribute('data-diary-exchange-pair')){await openDiaryExchange(button);return;}
    if(button.hasAttribute('data-home-exchange-choice')){
      const scene=button.closest('.game-bird-sheet[open] [data-home-exchange]'),choice=button.dataset.homeExchangeChoice;
      if(!scene||document.hidden||document.body.dataset.gameViewBlocked||busy||fieldPending||
        Number(scene.dataset.view)!==fieldViewRequest||!['rhythm','pose'].includes(choice)||
        currentHomeExchange(chosen())?.key!==scene.dataset.homeExchange)return;
      sheetReturn.homeExchange.choice=choice;
      render();
      root.querySelector('[data-home-exchange-result]')?.scrollIntoView({block:'nearest',behavior:'instant'});
      return;
    }
    if(button.id==='game-diary-discovery-confirm'||button.hasAttribute('data-diary-family-child')){
      const b=chosen(),share=currentDiaryDiscovery(b);
      if(!share||document.hidden||document.body.dataset.gameViewBlocked||!button.closest('.game-bird-sheet[open] [data-diary-discovery-scene]'))return;
      const childId=button.dataset.diaryFamilyChild;
      if(childId){
        const option=diaryFamilyChoice(world,b,share);
        if(option?.children.includes(childId))await talkAction('親子で思い出そう',false,option.choice,childId,null,'diary-family');
      }else if(!share.shown)await talkAction('にわの はっけん',false,share.choice,null,null,'diary-discovery');
      return;
    }
    if(button.dataset.seatAction){await useSeat(button);return;}
    if(button.hasAttribute('data-home-goodbye')){
      if(button.disabled||homeGoodbyePending||(busy&&!pollFlight)||world.field.place!=='home')return;
      const birdId=button.dataset.homeGoodbye,rendered={worldId:button.dataset.goodbyeWorld,revision:Number(button.dataset.goodbyeRevision)},view=fieldViewRequest,inSheet=sheetOpen,sourcePanel=panel,flight=pollFlight;
      homeGoodbyePending=true;button.disabled=true;cancelCareEffects();
      const current=()=>alive&&view===fieldViewRequest&&selected===birdId&&sheetOpen===inSheet&&panel===sourcePanel;
      try{
        let token=rendered,result;
        // A tap or Enter during our own observation must not disappear.
        // Accept only that exact poll's revision, never a peer's newer save.
        if(flight){
          await flight.promise;if(!current())return;
          const before=flight.before,after=flight.after;
          if(busy||!before||!after||before.worldId!==rendered.worldId||before.revision!==rendered.revision||after.worldId!==rendered.worldId||world.worldId!==after.worldId||world.revision!==after.revision){
            setMessage('おうちが変わったよ。もう一度選んでね。');render();return;
          }
          token={worldId:after.worldId,revision:after.revision};
        }
        const committed=await mutate(w=>{result=dismissHomeFriend(w,birdId,token);},'',current,{bump:false,advanceCurrent:false,renderAfter:false});
        if(alive&&current()){
          if(committed&&result?.changed){sheetOpen=false;sheetReturn=null;panel='garden';selected=getProtagonistId(world);fieldViewRequest++;}
          if(committed&&result)setMessage(result.message);render();
          if(committed&&result?.changed)(root.querySelector(`[data-game-scene-select][data-bird-id="${selected}"]`)||root.querySelector('#game-open-bird'))?.focus({preventScroll:true});
        }
      }finally{homeGoodbyePending=false;}
      return;
    }
    if(button.hasAttribute('data-home-close')){
      if(button.disabled||panel!=='garden'||world.field.place!=='home')return;
      button.disabled=true;cancelCareEffects();const token=economyToken(world),view=fieldViewRequest;let result;
      const committed=await mutate(w=>{result=endHomeVisits(w,token);},'',()=>alive&&panel==='garden'&&view===fieldViewRequest,{bump:false,advanceCurrent:false});
      if(committed&&result&&alive&&view===fieldViewRequest){
        setMessage(result.message);render();
        const menu=root.querySelector('.game-secondary-menu[open]');
        if(menu)(menu.querySelector('#game-home-close:not(:disabled)')||menu.querySelector('[data-game-close-menu]'))?.focus();
      }
      return;
    }
    if(button.matches('[data-life-treat],[data-life-hire],[data-life-incense],[data-life-pray]')){await lifeAction(button);return;}
    if(button.hasAttribute('data-draw-result-preview')){
      const item=drawResult?.item;
      if(!item||!world.decor.inventory.some(i=>i.id===item.id))return;
      fieldViewRequest++;decorSlot=item.slot;decorTier=item.tier;previewItem=item.id;decorFilter='owned';
      dismissDrawResult();render();
      const target=root.querySelector(`[data-decor-equip="${item.id}"]`)||root.querySelector(`[data-decor-preview="${item.id}"]`);
      target?.focus({preventScroll:true});target?.scrollIntoView?.({block:'nearest'});return;
    }
    if(button.hasAttribute('data-draw-result-close')){dismissDrawResult();return;}
    if(button.dataset.successorOpen){openSuccessorDialog(button.dataset.successorOpen);return;}
    if(button.hasAttribute('data-successor-cancel')){if(!successorBusy)closeSuccessorDialog();return;}
    if(button.hasAttribute('data-successor-accept')){await successorDecision(button);return;}
    if(button.dataset.independenceOpen){openIndependenceDialog(button.dataset.independenceOpen);return;}
    if(button.hasAttribute('data-independence-cancel')){if(!independenceBusy)closeIndependenceDialog();return;}
    if(button.hasAttribute('data-independence-accept')){await independenceDecision(button);return;}
    if(button.dataset.familyReunion){await callIndependentFamily(button);return;}
    if(button.dataset.reunion){await callHomeGuest(button);return;}
    if(button.dataset.reunionCare){
      const bird=findBird(world,button.dataset.reunionCare);
      if(panel==='garden'&&world.field.place==='home'&&bird?.home==='resident')openBirdSheet(bird.id);
      return;
    }
    if(button.hasAttribute('data-adoption-open')){openAdoptionDialog();return;}
    if(button.hasAttribute('data-adoption-cancel')){if(!adoptionBusy)closeAdoptionDialog();return;}
    if(button.dataset.adoptionDecision){await adoptionDecision(button);return;}
    if(button.dataset.adoptionMode){const token=economyToken(world);await mutate(w=>{setAdoptionMode(w,button.dataset.adoptionMode,token);},'',()=>alive,{bump:false,advanceCurrent:false});return;}
    if(button.dataset.friendStep){const track=root.querySelector('.game-friend-houses'),card=track?.querySelector('.game-friend-house');if(track&&card)track.scrollBy({left:Number(button.dataset.friendStep)*(card.getBoundingClientRect().width+16),behavior:reducedMotion?.matches?'instant':'smooth'});return;}
    if(button.dataset.familyFocus){cancelCareEffects();selected=button.dataset.familyFocus;familyZoomManual=false;const roster=button.closest('[data-game-details=family-text]');if(roster)roster.open=false;render();centerFamily();const card=root.querySelector('.game-family-node.is-focus');card?.focus({preventScroll:true});if(roster||familyTextScale()>1)card?.scrollIntoView?.({block:'nearest',inline:'nearest'});return;}
    if(button.dataset.familyZoom){familyZoomManual=true;familyZoom=Math.max(.7,Math.min(1.2,Math.round((familyZoom+Number(button.dataset.familyZoom)*.1)*10)/10));render();centerFamily();return;}
    if(button.dataset.birdStep){switchBird(Number(button.dataset.birdStep));return;}
    if(button.dataset.gemCollect){await collectGem(button);return;}
    if(button.hasAttribute('data-care-base')||button.hasAttribute('data-family-care')||button.hasAttribute('data-household-income')||button.hasAttribute('data-auto-gift')||button.hasAttribute('data-gold-buy')){await economyAction(button);return;}
    if(button.dataset.carePractice&&panel==='help'){
      const action=button.dataset.carePractice;
      const next=nextCarePractice(carePracticeStep,action);
      if(next===carePracticeStep)return;
      carePracticeStep=next;render();
      const scroller=root.querySelector('.game-panel-overlay[open] > .game-panel');
      if(scroller)scroller.scrollTop=0;
      if(next===null)root.querySelector('[data-care-practice=start]')?.focus({preventScroll:true});else focusPanel();
      return;
    }
    if(button.dataset.firstCare){
      const action=button.dataset.firstCare;
      if(action==='focus'){focusFirstCareGuide();return;}
      if(action==='meet'){
        const bird=getProtagonistBird(world);
        if(panel==='garden'&&world.field.place==='home'&&!sheetOpen&&!welcomeViewKey()&&
           (firstGuide.step==='look'||firstGuide.step==='care')&&bird&&isAlive(world,bird))openBirdSheet(bird.id);
        return;
      }
      if(action==='begin')firstGuide.begin();
      else if(action==='resume')firstGuide.resume();
      else if(action==='hide'){guideReading=false;firstGuide.hide();}
      else if(action==='skip'){guideReading=false;firstGuide.dismiss();}
      else if(action==='signal'){
        if(busy||fieldPending||error||document.hidden||document.body.dataset.gameViewBlocked||endingPlayer?.active()||
           !sheetOpen||firstGuide.step!=='done'||!button.closest('.game-bird-sheet[open]'))return;
        const choice=button.dataset.firstCareChoice;
        if(!['copy','stay'].includes(choice)||Number(button.dataset.firstCareView)!==fieldViewRequest||
           !firstCareLead(chosen(),choice))return;
        const exchange=firstCareExchange;
        firstGuide.dismiss();cancelCareEffects();lastReply='';replyBird=null;setMessage('');
        firstCareExchange={...exchange,choice,playing:true};
        render();root.querySelector('#game-signal-'+choice)?.focus();
        return;
      }
      else if(action==='finish'){
        if(firstGuide.step!=='done'||panel!=='garden'||world.field.place!=='home')return;
        firstGuide.dismiss();
        if(sheetOpen)closeBirdSheet(false);else render();
        if(!welcomeViewKey()&&!document.body.dataset.gameViewBlocked){
          document.dispatchEvent(new document.defaultView.CustomEvent('buncho-show-play-choices'));
          root.querySelector('.game-field-nav [data-game-panel="outdoors"]')?.focus({preventScroll:true});
        }
        return;
      }
      else if(action==='replay'&&panel==='help'&&world.field.place==='home'){
        fieldViewRequest++;cancelCareEffects();selected=getProtagonistId(world);sheetOpen=false;panel='garden';if(firstGuide.canResume)firstGuide.resume();else if(!firstGuide.step)firstGuide.replay();
      }
      render();
      if(['begin','resume','replay'].includes(action)&&root.querySelector('.game-main>.game-first-care:is([data-guide-compact],[data-guide-no-space])')){focusFirstCareGuide();return;}
      const target=sheetOpen?root.querySelector('#game-sheet-close'):root.querySelector(`button[data-game-scene-select][data-bird-id="${getProtagonistId(world)}"]`);
      target?.focus({preventScroll:true});return;
    }
    if(button.hasAttribute('data-game-open-menu')){const menu=root.querySelector('.game-secondary-menu');menu.open=!menu.open;placeSceneCaption();if(menu.open){menu.scrollTop=0;menu.querySelector('button')?.focus({preventScroll:true});}return;}
    if(button.hasAttribute('data-game-close-panel')){closePanel({returnHome:button.hasAttribute('data-home-icon')});return;}
    if(button.hasAttribute('data-game-close-bird')){closeBirdSheet();return;}
    if(button.hasAttribute('data-game-open-bird')){openBirdSheet(selected);return;}
    if(button.hasAttribute('data-game-close-menu')){closeGameMenu();return;}
    if(button.dataset.gamePanel==='garden'&&world.field.place==='home'&&
      !(panel==='outdoors'&&button.dataset.fieldTravel==='home')){fieldViewRequest++;cancelCareEffects();panel='garden';render();}
    if(button.hasAttribute('data-field-travel')||button.dataset.fieldInvite||button.dataset.decorDraw||button.dataset.decorEquip){await fieldAction(button);return;}
    if(button.dataset.bowl){observeBowl(button);return;}
    if(button.dataset.wish){useWish(button);return;}
    if(button.dataset.book){await useBook(button);return;}
    if(button.dataset.leafGap){
      const gap=button.dataset.leafGap;
      if(panel==='decorate'&&!fieldPending&&roomTrial&&hasLeaf(roomTrial)&&['near','far'].includes(gap)){
        roomTrial={...roomTrial,gap};render();
        root.querySelector(`[data-leaf-gap="${gap}"]`)?.focus({preventScroll:true});
      }
      return;
    }
    if(button.dataset.branchPhoto){await useBranchPhoto(button);return;}
    if(button.dataset.waterPaper){
      const b=chosen(),moment=waterReturnFor(b);
      if(!alive||!sheetOpen||!moment?.answer||!root.contains(button)||document.hidden||fieldPending||economyPending||
        document.body.dataset.gameViewBlocked||moment.choice!==button.dataset.waterPaper||
        roomModel(world)?.id!==b.id||button.dataset.waterOwner!==b.id)return;
      waterReturn=null;roomTrial=null;sheetOpen=false;sheetReturn=null;cancelCareEffects();panel='decorate';decorSlot='paper';
      tryRoom(moment.choice);
      return;
    }
    if(button.dataset.rainAction){useRain(button);return;}
    if(button.dataset.dewAction){if(panel==='garden')await visitWindow(button);else useDew(button);return;}
    if(button.dataset.boatAction){useBoat(button);return;}
    if(button.hasAttribute('data-pond-spot')){
      const spot=Number(button.dataset.pondSpot),trial=roomTrial;
      if(!alive||panel!=='decorate'||fieldPending||economyPending||document.hidden||!root.contains(button)||
        ![0,1,2].includes(spot)||trial?.worldId!==world.worldId||roomModel(world)?.id!==trial.bird||
        button.closest('[data-pond]')?.dataset.pond!==trial.paper)return;
      roomTrial={...trial,spot,previous:trial.spot===spot?null:trial.spot,echo:trial.spot===spot};
      render();
      root.querySelector(`[data-pond-spot="${spot}"]`)?.focus({preventScroll:true});
      return;
    }
    if(button.closest('[data-home-swing]')&&SWING_INVITATION_IDS.includes(world.decor.equipped.swing)){
      await swingInput(button);return;
    }
    if(button.dataset.homeSwingAction){useHomeSwingEntry(button);return;}
    if(button.dataset.homeLadderAction){await useHomeLadder(button);return;}
    if(button.dataset.homeBathAction){useHomeBath(button);return;}
    if(button.dataset.homeFurnitureAction){await useHomeFurniture(button);return;}
    if(button.dataset.swingAct){useSwing(button);return;}
    if(button.hasAttribute('data-ring-spot')){answerRingPractice(button);return;}
    if(button.dataset.naturalSpot){useNaturalPerch(button);return;}
    if(button.dataset.roomTry){tryRoom(button.dataset.roomTry);return;}
    if(button.hasAttribute('data-room-place')){await placeRoom();return;}
    if(button.hasAttribute('data-room-undo')){if(!fieldPending){roomTrial=null;render();}return;}
    if(button.matches('[data-decor-filter],[data-decor-slot],[data-decor-tier],[data-decor-preview],[data-decor-cancel],[data-decor-equip]'))roomTrial=null;
    if(button.matches('[data-decor-slot],[data-decor-tier],[data-decor-preview]'))showRoomPicks=false;
    if(button.dataset.decorFilter)showRoomPicks=true;
    if(button.dataset.decorFilter){
      if(!['owned','all'].includes(button.dataset.decorFilter)||fieldPending||economyPending)return;
      fieldViewRequest++;decorFilter=button.dataset.decorFilter;keepOwnedDecorSelection();render();
      const panelScroll=root.querySelector('.game-panel-overlay > .game-panel');if(panelScroll)panelScroll.scrollTop=0;
      root.querySelector('[data-decor-filter][aria-pressed=true]')?.focus({preventScroll:true});return;
    }
    if(button.dataset.decorTier){fieldViewRequest++;decorTier=button.dataset.decorTier;render();return;}
    if(button.dataset.gachaMachine){if(!fieldPending){const m=gachaMachine(button.dataset.gachaMachine);if(decorLevel(world)>=m.level){machineChoice=m.id;try{localStorage.setItem('buncho.gacha-machine.v1',m.id);}catch{}drawResult=null;drawMotion?.destroy();drawMotion=null;render();}}return;}
    if(button.dataset.decorSlot){fieldViewRequest++;decorSlot=button.dataset.decorSlot;previewItem=null;drawResult=null;keepOwnedDecorSelection();setMessage('');render();return;}
    if(button.dataset.decorPreview){if(decorFilter==='owned'&&!world.decor.inventory.some(i=>i.id===button.dataset.decorPreview&&i.slot===decorSlot))return;fieldViewRequest++;previewItem=button.dataset.decorPreview;setMessage('');render();return;}
    if(button.hasAttribute('data-decor-cancel')){fieldViewRequest++;previewItem=null;drawResult=null;render();return;}
    if(button.dataset.gameCare){if(button.hasAttribute('data-care-rub')&&ev.detail>0){ev.preventDefault();return;}await careAction(button);return;}
    if(button.dataset.goalStory){
      const story=button.dataset.goalStory;
      if(!['leaf-gift','expedition','showcase','shop'].includes(story))return;
      const request=++fieldViewRequest,worldId=world.worldId,gardenId=button.dataset.goalGarden||world.encounters.garden.id;
      const menu=root.querySelector('.game-secondary-menu');if(menu)menu.open=false;
      sheetOpen=false;cancelCareEffects();panel='outdoors';encounterMode='outdoors';setMessage('');render();
      const controller=encounterController;
      const opened=await controller?.garden(gardenId);
      if(!opened||!alive||request!==fieldViewRequest||world.worldId!==worldId||panel!=='outdoors'||controller!==encounterController)return;
      const target=encounterRoot?.querySelector(`[data-garden-details="${story==='shop'?'showcase':story}"]`);
      if(target){target.open=true;if(story==='shop'){const shop=target.querySelector('[data-garden-details="showcase-shop"]');if(shop)shop.open=true;}target.querySelector('summary')?.focus({preventScroll:true});target.scrollIntoView?.({block:'nearest'});}
      return;
    }
    if(button.dataset.gamePanel||button.dataset.goalPanel){if(button.dataset.gamePanel==='owner')return;const menu=root.querySelector('.game-secondary-menu');if(menu)menu.open=false;sheetOpen=false;fieldViewRequest++;cancelCareEffects();panel=button.dataset.gamePanel||button.dataset.goalPanel;diaryFocus=panel==='diary'&&button.dataset.diaryBird&&findBird(world,button.dataset.diaryBird)?{worldId:world.worldId,birdId:button.dataset.diaryBird}:null;if(panel==='help')carePracticeStep=null;if(panel==='decorate'){showRoomPicks=true;decorFilter='owned';previewItem=null;if(DECOR_SLOTS.some(s=>s.id===button.dataset.goalSlot))decorSlot=button.dataset.goalSlot;keepOwnedDecorSelection();}setMessage('');render();focusPanel();if(panel==='notebook'&&encounterSystem.catalog.some(e=>e.id===button.dataset.goalEncounter))encounterController?.entry(button.dataset.goalEncounter);if(panel==='family')centerFamily();return;}
    if(button.hasAttribute('data-cage-guest')){const id=button.dataset.cageGuest;panel='notebook';render();encounterController?.entry(id);return;}
    if(button.dataset.gameSelect&&button.hasAttribute('data-game-scene-select')){openBirdSheet(button.dataset.gameSelect);return;}
    if(button.dataset.gameSelect){sheetOpen=false;fieldViewRequest++;cancelCareEffects();selected=button.dataset.gameSelect;panel='profile';diaryFocus=null;lastReply='';render();focusPanel();if(panel==='family')centerFamily();return;}
    if(button.dataset.gameArticle){cancelCareEffects();goArticle(button.dataset.gameArticle);return;}
    if(button.dataset.gameArt){cancelCareEffects();const b=findBird(world,button.dataset.gameArt);if(b)goArt(artPayload(b));return;}
    if(button.dataset.gameExpeditionArt){const seed=expeditionStudioSeed(world,button.dataset.gameExpeditionArt);if(seed){cancelCareEffects();goArt(seed);}return;}
    if(button.hasAttribute('data-game-memory-back')&&memoryGarden){backFromMemoryGarden();return;}
    if(button.matches('[data-first-garden-bird],[data-signal-garden]')){
      await followSignalToGarden(button);
      return;
    }
    if(button.hasAttribute('data-game-memory-outing')){
      if(busy||careRub||!button.closest('.game-bird-sheet[open] [data-home-signal-offer]'))return;
      const bird=chosen(),signal=signalFor(bird);
      if(!homeMemoryGarden(world,bird,signal))return;
      memoryGarden={...signal,choice:null,exchange:null};render();
      const sheet=root.querySelector('.game-bird-sheet');
      if(sheet)sheet.scrollTop=0;
      sheet?.querySelector('#game-sheet-title')?.focus({preventScroll:true});
      return;
    }
    if(button.dataset.gameMemoryObserve){
      const choice=button.dataset.gameMemoryObserve;
      if(!button.closest('.game-bird-sheet[open] [data-home-memory-garden]')||!memoryGardenFor(chosen(),choice,null))return;
      memoryGarden.choice=choice;memoryGarden.exchange=null;render();
      root.querySelector('#'+button.id)?.focus({preventScroll:true});
      return;
    }
    if(button.dataset.gameMemoryFirst){
      if(!memoryGarden||!button.closest('.game-bird-sheet[open] [data-home-memory-garden]'))return;
      const exchange={first:button.dataset.gameMemoryFirst,friendId:button.dataset.memoryFriend};
      if(!memoryGardenFor(chosen(),memoryGarden.choice,exchange))return;
      memoryGarden.exchange=exchange;render();
      root.querySelector('#'+button.id)?.focus({preventScroll:true});
      return;
    }
    if(button.dataset.signalAnswer){
      const offer=button.closest('.game-bird-sheet[open] [data-home-signal-offer]');
      if(careRub||!offer)return;
      const bird=chosen(),view=fieldViewRequest;
      let current=signalFor(bird);
      if(!current)return;
      const choice=button.dataset.signalAnswer;
      if(!!current.firstCare!==offer.hasAttribute('data-first-play'))return;
      if((current.companion?current.memoryId:null)!==(offer.dataset.companionSignal||null))return;
      if(current.companion&&(Number(offer.dataset.companionView)!==fieldViewRequest||
        Number(offer.dataset.companionRevision)!==world.revision))return;
      if((current.water?current.memoryId:null)!==(offer.dataset.waterSignal||null))return;
      if(current.water&&(Number(offer.dataset.waterSignalView)!==fieldViewRequest||
        Number(offer.dataset.waterSignalRevision)!==world.revision))return;
      if(busy){
        const {worldId,memoryId}=current;
        if(!memoryId){
          if(!isNativeOrdinary(button,current)||!await settleEncorePoll(JSON.stringify(world),encoreNotice)||
            !alive||view!==fieldViewRequest||world.worldId!==worldId||selected!==bird.id||careRub)return;
          current=signalFor(chosen());
          if(!isNativeOrdinary(button,current))return;
        }else{
          if(current.companion||current.water||!await settlePresentationPoll()||!alive||
            view!==fieldViewRequest||world.worldId!==worldId||selected!==bird.id||careRub)return;
          current=signalFor(chosen());
          if(current?.memoryId!==memoryId||current.companion||current.water)return;
        }
      }
      if(current.firstCare){
        if(!['copy','stay'].includes(choice)||Number(offer.dataset.firstPlay)!==fieldViewRequest||!firstCareLead(bird,choice))return;
        firstCareExchange.choice=choice;render();
        root.querySelector('#'+button.id)?.focus({preventScroll:true});
        return;
      }
      const currentBird=chosen(),genuine=!encoreUsed&&isNativeOrdinary(button,current);
      const next=current.memoryId?homeMemorySignal(world,currentBird,choice,current)
        :homeSignal(world,currentBird,choice,current);
      if(!next)return;
      if(next.memoryId)playedMemorySignals.add(next.memoryId);
      signalReply=next;render();
      root.querySelector('#'+button.id)?.focus({preventScroll:true});
      if(genuine)void openEncoreAfterNative(currentBird,current,next);
      return;
    }
    if(button.dataset.perchAction){await usePerch(button);return;}
    if(button.dataset.noticeObservation){await useNoticeObservation(button);return;}
    if(button.hasAttribute('data-tap-spot')){answerTap(button);return;}
    if(button.dataset.gameToyInvitation){
      const birdId=selected,view=fieldViewRequest,choice=button.dataset.gameToyInvitation;
      const current=()=>alive&&sheetOpen&&panel==='garden'&&world.field.place==='home'&&selected===birdId&&
        view===fieldViewRequest&&!fieldPending&&!document.hidden&&!document.body.dataset.gameViewBlocked&&
        root.querySelector('.game-bird-sheet[open] [data-home-toy-invitation]');
      if(!current())return;
      const states=toyLookStates(),plan=homeToyInterest(world,chosen());
      if(!plan||states.get(birdId)!=='noticed')return;
      if(busy){
        if(choice!=='watch'||!await settlePresentationPoll()||!current()||toyLookStates()!==states||
          states.get(birdId)!=='noticed'||homeToyInterest(world,chosen())?.choice!==plan.choice)return;
      }
      if(choice==='watch'){
        noticeObservationTurn=null;states.set(birdId,'done');signalLead=roomSignal(chosen());render();
        root.querySelector('#game-sheet-close')?.focus({preventScroll:true});
        return;
      }
      if(button.dataset.gameToyInvitation!=='join')return;
      noticeObservationTurn=null;
      const talk=root.querySelector('.game-bird-sheet .game-sheet-talk');
      if(talk)talk.open=true;
      const joined=await talkAction('おもちゃを いっしょに見よう',false,plan.choice,null,null,'toy-interest');
      if(joined&&selected===birdId&&toyLookStates()===states){
        states.set(birdId,'done');render();revealTalkResult();
      }
      return;
    }
    if(button.dataset.gameArtInvitation){
      if(busy||!sheetOpen||!roomArt||panel!=='garden'||world.field.place!=='home')return;
      const birdId=selected,frameId=roomArt.id,states=artLookStates();
      if(states.get(birdId)!=='noticed')return;
      if(button.dataset.gameArtInvitation==='watch'){
        states.set(birdId,'done');signalLead=roomSignal(chosen());
        render();
        root.querySelector('#game-sheet-close')?.focus({preventScroll:true});
        return;
      }
      if(button.dataset.gameArtInvitation!=='join')return;
      const talk=root.querySelector('.game-bird-sheet .game-sheet-talk');
      if(talk)talk.open=true;
      const joined=await talkAction('えを いっしょに見よう',false,'art:'+frameId,null,null,'art-gaze');
      if(joined&&selected===birdId&&roomArt?.id===frameId&&artLookStates()===states){
        states.set(birdId,'done');
        render();
        revealTalkResult();
      }
      return;
    }
    if(button.dataset.gameReplayArt){
      if(busy||panel!=='diary'||world.field.place!=='home')return;
      const eventId=button.dataset.gameReplayArt,frameId=button.dataset.gameReplayFrame;
      const token=economyToken(world),generation=careGeneration;
      const current=()=>alive&&panel==='diary'&&world.worldId===token.worldId&&careGeneration===generation;
      let response;
      const committed=await mutate(w=>{
        const frame=readRoomArt(guideStorage);
        if(frame?.id===frameId)response=replayArtGesture(w,eventId,frame,token);
      },'',current,{bump:false,advanceCurrent:false,renderAfter:false});
      if(!current())return;
      const answer=committed&&!response?.reason&&response?.topic
        ? response.answer : response?.answer||'いまは そっと見守ろう。';
      artReplay={eventId,frameId,worldId:world.worldId,answer};
      render();
      root.querySelector('[data-diary-now="'+eventId+'"]')?.focus();
      return;
    }
    if(button.hasAttribute('data-game-art-gesture')){
      if(busy||!artGesture||!sheetOpen||replyBird!==selected||panel!=='garden'||world.field.place!=='home')return;
      const moment=artGesture,token=economyToken(world);
      await mutate(w=>{rememberArtGesture(w,moment,token);},'',()=>alive&&artGesture===moment,{bump:false,advanceCurrent:false});
      return;
    }
    if(button.dataset.gameEventArt){cancelCareEffects();const e=[...(world.journal||[]),...world.events].find(e=>e.id===button.dataset.gameEventArt);if(e)goArt(artPayload(findBird(world,e.ids[0]),e));return;}
    if(button.dataset.pairDecision){let result;const committed=await mutate(w=>{result=resolvePairProposal(w,button.dataset.pairEvent,button.dataset.pairDecision==='accept',economyToken(w));return w;},'',undefined,{bump:false});if(committed&&result?.changed){setMessage(result.message);render();}return;}
    if(button.dataset.gameTalk){await talkAction(button.dataset.gameTalk,button.id==='game-talk-call',button.dataset.homePlay||button.dataset.homeCompanionToy,button.dataset.homeCompanion||button.dataset.homeToyCompanion,button.dataset.homeArtApproach??null);return;}
    const action=button.dataset.gameAction;
    if(button.dataset.resetKind){if(!resetPending){resetKind=button.dataset.resetKind;resetStage=1;resetDialogContent();}return;}
    if(action==='reset-back'){if(!resetPending){resetKind=null;resetStage=0;resetDialogContent();}return;}
    if(action==='restore-before-import'){await importGarden(null);return;}
    if(action==='reset-state'){openResetDialog();return;}
    if(action==='reset-cancel'){if(!resetPending)closeResetDialog();return;}
    if(action==='reset-confirm'){await confirmStateReset();return;}
    if((action==='pause'||action==='resume-events')&&world.paused&&familyMinutesLeft(world)<=1440){
      const minutes=familyMinutesLeft(world);
      const when=minutes<60?'あと'+minutes+'分':'あと'+Math.floor(minutes/60)+'時間'+(minutes%60?minutes%60+'分':'');
      if(!confirm('物語を進めると、ほんとうの時間で'+when+'ほどで家族の子が寿命をむかえるよ。時間を進める？'))return;
    }
    if(action==='resume-events')await mutate(w=>{if(w.paused){w.paused=false;markCurrentTime(w);}},'じかんが また すすみはじめたよ。');
    if(action==='pause')await mutate(w=>{w.paused=!w.paused;markCurrentTime(w);});
    if(action==='read-welcome'){readWelcome();return;}
    if(action==='visit-welcome-bird'){visitWelcomeBird(button);return;}
    if(action==='dismiss-welcome')await dismissWelcome();
    if(action==='adopt'){const name=root.querySelector('#game-name')?.value,birdId=selected;await mutate(w=>{adoptBird(w,birdId,name);},'新しい仲間を迎えたよ。');}
    if(Object.hasOwn(legacyBackupActions,action)){
      const status=root.querySelector('[data-preservation-legacy-status]');
      // Keep feedback immediately below the action the player used.
      if(status){button.after(status);status.textContent='';}
      const onThisAction=()=>alive&&status?.isConnected&&status.previousElementSibling===button;
      try{
        const [version,filename]=legacyBackupActions[action],saved=await store.migrationBackup(version);
        if(!alive||!root.isConnected)return;
        if(!saved){if(onThisAction())status.textContent='この更新前の保存はありません。';return;}
        const url=URL.createObjectURL(new Blob([JSON.stringify(saved)],{type:'application/json'})),a=document.createElement('a');
        a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
        if(onThisAction())status.textContent='更新前の原本のダウンロードを始めました。端末でファイルを確認してください。';
      }catch(e){if(onThisAction())status.textContent=`原本を書き出せませんでした。保存は変更していません。${e.message||''}`;}
      return;
    }
    if(action==='save-ack'){saveIssue=null;paintSaveNotice();return;}
    if(action==='save-download'){
      const status=text=>{const el=root.querySelector('[data-save-result]');if(el)el.textContent=text;};
      try{
        let text,rescue=false;
        try{text=await store.exportSnapshot();}
        catch{if(!world)throw Error();text=serializeWorld(world);rescue=true;}
        if(!alive||!root.isConnected)return;
        downloadSave(text);
        status((rescue?'この画面で最後に確認した庭の':'')+'ダウンロードを始めました。端末で確認してね。');
      }catch{status('書き出せませんでした。この画面を閉じずに、もう一度試してね。');}
      return;
    }
    if(action==='export') {
      const status=root.querySelector('[data-preservation-export-status]');
      try{
        status?.closest('.game-preservation-export')?.querySelector('[data-save-compare]')?.remove();
        const text=await store.exportSnapshot();if(!alive||!root.isConnected)return;
        downloadSave(text);
        if(status?.isConnected)offerExportCheck(status,text);
        if(status?.isConnected)status.textContent=store.mode==='memory'?'このタブの庭のダウンロードを始めました。閉じる前に端末でファイルを確認してね。':'最後に保存できた庭のダウンロードを始めました。端末でファイルを確認してね。保存に失敗した変更は含まれません。';
      }catch(e){if(alive&&status?.isConnected)status.textContent=`書き出せませんでした。保存は変更していません。${e.message||''}`;}
      return;
    }
    if(action==='qa-step'&&new URLSearchParams(location.search).get('qa')==='1')await mutate(w=>{const paused=w.paused;w.paused=false;advanceTicks(w,1000);w.paused=paused;markCurrentTime(w);},'検証用に1000時間を進めました。');
  }
  async function talkAction(text,callName=false,playChoice=null,companionId=null,artApproach=null,invitation=null){
    const birdId=selected,generation=careGeneration,worldId=world.worldId,expectedPanel=panel,gestureAt=Date.now();
    const diaryFamily=invitation==='diary-family',fromDiary=diaryFamily||invitation==='diary-discovery';
    const diaryShare=fromDiary?currentDiaryDiscovery(chosen()):null;
    if(fromDiary&&!diaryShare)return false;
    const intent=reserveCareIntent();if(!intent)return false;
    try{
      let answer,gemAward,goldAward,careChanged=false,responseResult,voice;
      const eligible=['adult','juvenile'].includes(findBird(world,birdId)?.stage)&&findBird(world,birdId)?.home!=='departed';
      const unlocked=eligible&&careSoundEnabled()?audio.unlockFromGesture():Promise.resolve(false);
      const current=()=>alive&&root.isConnected&&generation===careGeneration&&selected===birdId&&world.worldId===worldId&&panel===expectedPanel&&
        (!diaryShare||(!document.hidden&&!document.body.dataset.gameViewBlocked&&currentDiaryDiscovery(chosen())===diaryShare));
      const token=intent.poll?await afterCarePoll(intent,current):intent.token;if(!token)return false;
      const committed=await mutate(w=>{
        let reply;
        if(diaryFamily){
          const option=diaryFamilyChoice(w,findBird(w,birdId),diaryShare);
          if(!option||option.choice!==playChoice||!option.children.includes(companionId))return w;
          reply=inviteHomeCompanion(w,birdId,companionId,token,option.choice);
        }else if(invitation==='toy-interest')reply=inviteHomeToyFromInterest(w,birdId,playChoice,token);
        else if(playChoice?.startsWith('art:')){
          const currentArt=readRoomArt(guideStorage);
          const art=currentArt?.id===playChoice.slice(4)?currentArt:null;
          reply=invitation==='art-gaze'?inviteHomeArtFromGaze(w,birdId,art,token):
            companionId?inviteHomeArtTogether(w,birdId,companionId,art,token,artApproach):
            inviteHomeArt(w,birdId,art,token,artApproach);
        }else if(companionId)reply=inviteHomeCompanion(w,birdId,companionId,token,playChoice??null);
        else if(playChoice?.startsWith('discovery:'))reply=inviteHomeDiscovery(w,birdId,playChoice,token);
        else reply=playChoice?inviteHomePlay(w,birdId,playChoice,gestureAt,token):talkToBird(w,birdId,text,gestureAt,token,{callName});
        responseResult=reply;({answer,gemAward,goldAward,careChanged}=reply);
      },'',diaryShare?current:()=>alive,{bump:false,advanceCurrent:false,careIntent:intent});
      releaseCareIntent(intent);
      if(committed&&responseResult&&generation===careGeneration&&selected===birdId&&world.worldId===worldId&&(!diaryShare||current())){
        if(current()){
          if(callName&&responseResult?.topic&&!responseResult.reason)firstCareEarned(birdId,'name');
          startHomeResponse(responseResult,{kind:callName?'name':'talk',birdId,contact:!!String(text).trim()});
          if(callName&&responseResult?.topic==='hello'){
            voice=nameCallReply(world,currentHomeResponse(),findBird(world,birdId),careFeedback,gestureAt,replyBird===birdId?lastReply:'');
          }
        }
        artGesture=responseResult?.artGesture??null;
        careFeedback=null;
        if(diaryShare){
          const accepted=!!responseResult.topic&&!responseResult.reason;
          if(diaryFamily){diaryShare.familyAnswer=answer||'';diaryShare.taught=accepted?companionId:null;}
          else{diaryShare.answer=answer||'';diaryShare.shown=accepted;}
          lastReply='';replyBird=null;
        }
        else{lastReply=voice?.text??answer;replyBird=birdId;replyInTalk=!callName;}
        render();
        if(diaryShare&&current()){
          const feedback=root.querySelector(diaryFamily?'#game-diary-family-answer':'#game-diary-discovery-answer');
          feedback?.focus({preventScroll:true});
          feedback?.scrollIntoView({block:'nearest'});
        }
        showGemReward(gemAward,undefined,goldAward);
      }
      if(!diaryShare&&!callName&&current())revealTalkResult();
      if(committed&&eligible&&careChanged&&careSoundEnabled()){
        const current=()=>alive&&root.isConnected&&generation===careGeneration&&selected===birdId&&world.worldId===worldId&&!document.hidden&&careSoundEnabled()&&Date.now()-gestureAt<=1500;
        if(await unlocked&&current())await audio.chirp(current,voice?.tone);
      }
      // A stale economy token can commit a read of another tab's world.
      // Only an accepted conversation may consume the child's draft.
      return committed&&!!responseResult?.topic&&!responseResult.reason;
    }finally{releaseCareIntent(intent);}
  }
  async function submit(ev){
    const form=ev.target.closest('form');if(!form)return;ev.preventDefault();

    const data=new FormData(form),birdId=selected,key=draftKey(birdId);
    if(form.dataset.gameForm==='rename'){
      const value=data.get('name'),origin=nameSuggestionOrigins.get(key);let nameConflict=false,nameConflictWorld=null;
      const committed=await mutate(w=>{
        if(origin&&(w.worldId!==origin.worldId||birdId!==origin.birdId||findBird(w,birdId)?.name!==origin.oldName)){nameConflict=true;nameConflictWorld=w;throw new Error('名前が変わったよ。今の名前を見て、もう一度選んでね。');}
        renameBird(w,birdId,value);
      },store.mode==='memory'?'このタブで名前を変えたよ。':'名前を保存しました。');
      if(nameConflict){if(nameConflictWorld)latest(nameConflictWorld);const draft=drafts.get(key);if(draft)delete draft['game-name'];nameSuggestionOrigins.delete(key);render();}
      else if(committed){nameSuggestionOrigins.delete(key);if(drafts.get(key)?.['game-name']===value)delete drafts.get(key)['game-name'];}
    }
    if(form.dataset.gameForm==='talk'){
      const value=data.get('words');
      if(!String(value||'').trim()){lastReply='ひとこと入れてね。';replyBird=birdId;replyInTalk=true;render();revealTalkResult();return;}
      const sent=await talkAction(value);
      if(sent&&drafts.get(key)?.['game-words']===value){delete drafts.get(key)['game-words'];if(key===draftKey()){const input=root.querySelector('#game-words');if(input)input.value='';}}
    }
  }
  // The browser owns the download. Only a file chosen back by the player
  // can confirm what actually arrived. Never pass this input to importGarden.
  function offerExportCheck(status, text){
    const box=status?.closest('.game-preservation-export');
    if(!box||!box.isConnected||!globalThis.crypto?.subtle)return;
    box.querySelector('[data-save-compare]')?.remove();
    const bytes=new TextEncoder().encode(text);
    const fingerprint=crypto.subtle.digest('SHA-256',bytes).then(b=>new Uint8Array(b),()=>null);
    const length=bytes.length;
    const label=document.createElement('label'),field=document.createElement('input');
    label.className='game-import-label';label.setAttribute('data-save-compare','');
    label.textContent='書き出したファイルを 確かめる（庭はそのまま）';
    field.type='file';field.accept='application/json,.json';
    label.append(field);box.append(label);
    let attempt=0;
    const cancel=()=>{attempt++;if(label.isConnected)status.textContent='照合はお休みします。庭はそのままです。';};
    field.addEventListener('cancel',cancel);
    field.addEventListener('change',async()=>{
      const file=field.files?.[0];field.value='';
      if(!file){cancel();return;}
      const id=++attempt;
      status.textContent='ファイルを確かめています。';
      let result='直前に書き出した内容と違います。庭はそのままです。';
      try{
        if(file.size===length&&file.size<=MAX_SAVE_BYTES){
          const expected=await fingerprint,buffer=await file.arrayBuffer();
          if(!expected)throw Error();
          const observed=new Uint8Array(await crypto.subtle.digest('SHA-256',buffer));
          if(expected.every((n,i)=>n===observed[i])){
            parseSave(new TextDecoder('utf-8',{fatal:true}).decode(buffer));
            result='直前に書き出した内容と一致しました。庭はそのままです。';
          }
        }
      }catch{result='照合できませんでした。庭はそのままです。';}
      if(alive&&id===attempt&&label.isConnected)status.textContent=result;
    });
  }
  async function importGarden(file){
    cancelCareEffects();
    const request=++importRequest;
    const currentRequest=()=>alive&&root.isConnected&&request===importRequest&&panel==='settings';
    // Let the current save complete, then suspend our own polling while the
    // file is being read and confirmed. Compare again inside the write lock.
    busy++;
    try {
      if(pollFlight)await pollFlight.promise;
      if(!currentRequest())return;
      const expectedWorld=world.worldId,expectedRevision=world.revision,expectedSnapshot=JSON.stringify(world);
      let imported;
      if(file){
        if(file.size>MAX_SAVE_BYTES)throw new Error('64MB以下の保存ファイルを選んでね。');
        const text=await file.text();
        if(!currentRequest())return;
        imported=parseSave(text);
      }else{
        imported=await store.readImportBackup();
        if(!currentRequest())return;
        if(!imported){error='';setMessage('まだ読み込み前の庭はありません。');render();return;}
      }
      const label=w=>`「${getProtagonistBird(w)?.name||w.birds[0]?.name||'この庭'}」の庭（${allBirds(w).length}羽）`;
      const keep=store.mode==='memory'?'この画面を閉じるまで':'このブラウザに';
      const date=new Date(imported.lastUpdated).toLocaleString('ja-JP');
      if(!confirm(`${file?'ファイルの庭を読み込みますか？':'ファイルを読み込む前の庭に戻しますか？'}\n今の庭　${label(world)}\n開く庭　${label(imported)}　${date}\n今の庭と入れ替えます。今の庭は${keep}１件残り、前の控えと入れ替わります。`))return;
      const now=Date.now();
      if(!Number.isSafeInteger(now)||now<0||now>8640000000000000)throw new Error('端末の日時を確認してから、もう一度読み込んでください。');
      const replacement=await store.replaceWorld(expectedWorld,imported,now,{guard:currentRequest,expectedRevision,expectedSnapshot});
      if(!currentRequest())return;
      latest(replacement);
      error='';
      setMessage(file?'保存ファイルから庭を復元しました。':'読み込み前の庭に戻しました。');
      channel?.postMessage({revision:world.revision});
      render();
    }catch(e){
      if(!currentRequest())return;
      error=`読み込めませんでした。今の保存はそのままです。 ${e.message}`;
      render();
    }finally{busy--;}
  }
  async function change(ev){if(ev.target.matches('[data-game-food-choice]')){const b=chosen();if(b?.id===ev.target.dataset.foodBird&&FOOD_CATALOG.some(f=>f.id===ev.target.value)){foodChoices.set(foodChoiceKey(b),ev.target.value);render();root.querySelector('[data-game-food-choice]')?.focus({preventScroll:true});}return;}if(ev.target.matches('[data-game-care-sound]')){await changeCareSound(ev.target.checked);return;}if(ev.target.matches('[data-game-choose], [data-game-scene-choose]')){cancelCareEffects();selected=ev.target.value;render();}if(ev.target.matches('[data-game-motion]'))await mutate(w=>{w.settings.motion=ev.target.checked;});if(ev.target.id==='game-import'&&ev.target.files?.[0]){const file=ev.target.files[0];ev.target.value='';await importGarden(file);}}
  const worldAction=event=>{if(!alive||!root.isConnected||!['settings','help','music'].includes(event.detail))return;sheetOpen=false;fieldViewRequest++;cancelCareEffects();panel=event.detail==='music'?'settings':event.detail;if(panel==='help')carePracticeStep=null;setMessage('');render();focusPanel();};
  document.addEventListener('buncho-world-action',worldAction);
  root.ownerDocument.defaultView.addEventListener('storage',syncCarePreference);
  document.addEventListener('click',unlockCareCapture,true);
  root.ownerDocument.defaultView.addEventListener('pagehide',cancelCareEffects);root.ownerDocument.defaultView.addEventListener('pagehide',suspendAtmosphere);
  const disposeRelations=bindRelationshipNavigation(root,action=>{
    if(panel!=='relations')return;const focusId=document.activeElement?.id;
    const next=navigateRelationships(world,{selectedId:selected,page:relationshipPage},action);
    cancelCareEffects();fieldViewRequest++;selected=next.selectedId;relationshipPage=next.page;relationshipFocusKey=`${world.worldId}:${selected}`;lastReply='';replyBird=null;render();
    const control=focusId?root.querySelector(`#${focusId}`):null;
    (control&&!control.disabled?control:root.querySelector('[data-rel-map]'))?.focus({preventScroll:true});
  });
  const openFullDiary=event=>{
    const details=event.target;
    if(alive&&panel==='diary'&&root.contains(details)&&details.matches('.diary-paper details.game-full-diary[data-game-details]'))populateFullDiary(details,world,diaryArtReplay);
    if(alive&&panel==='garden'&&root.contains(details)&&details.matches('details[data-game-details="navigation"]'))placeGemDrops();
    if(alive&&(homeSwing||homeLadder||homeBath||homeBoat||homeFurnitureTurn||noticeObservationTurn||perchTurn||toyStudy)&&root.contains(details)&&details.matches('details[data-game-details="sheet-talk"]')&&!details.open){toyStudy=null;clearPerch();homeSwing=null;homeLadder=null;homeBath=null;homeBoat=null;homeFurnitureTurn=null;noticeObservationTurn=null;render();}
  };
  root.addEventListener('toggle',openFullDiary,true);root.addEventListener('toggle',toggleWelcomeReports,true);root.addEventListener('toggle',openHomeComparison,true);
  for(const type of ['click','keydown','input'])root.addEventListener(type,noteInteraction,true);
  for(const [type,handler,options] of resetTouchBindings)root.addEventListener(type,handler,options);
  root.addEventListener('cancel',sheetCancel,true);root.addEventListener('keydown',menuKeydown);root.addEventListener('click',click);root.addEventListener('submit',submit);root.addEventListener('change',change);root.addEventListener('input',rememberDraft);root.addEventListener('pointerdown',pointerStart);root.addEventListener('dragstart',preventHomeNativeDrag,true);root.addEventListener('keydown',careRubKey);root.addEventListener('lostpointercapture',lostCareRub);root.addEventListener('load',careArtLoaded,true);root.addEventListener('load',photoFurnitureState,true);root.addEventListener('error',photoFurnitureState,true);root.ownerDocument.defaultView.addEventListener('blur',blurCareRub);document.addEventListener('pointermove',moveCareRub,{passive:false});document.addEventListener('pointermove',moveHomeCamera,{passive:false});document.addEventListener('pointerup',pointerEnd);document.addEventListener('pointercancel',pointerEnd);
  if(globalThis.BroadcastChannel){channel=new BroadcastChannel('buncho-garden-updates');channel.onmessage=()=>{encoreNotice++;if(guestRecallRender||guestRecallArrival){guestRecallRender=null;guestRecallArrival=null;refreshPending=true;}if(encoreOwner||encorePending){clearEncore();refreshPending=true;}else if(sheetOpen&&root.querySelector('.game-bird-sheet[open] [data-home-signal-offer]'))refreshPending=true;if(homeBoat){homeBoat=null;if(busy||interactionActive())refreshPending=true;else render();}void poll(false,true);};}
  let awayReturnRequest=null;
  async function poll(returning=false,encoreExternal=false){
    if(returning===true)awayReturnRequest={at:Date.now()};
    if(!alive||busy||document.hidden)return;
    if(endingPlayer?.active()){
      busy++;
      try{const next=await store.transact(w=>w);if(alive){const replaced=next.worldId!==world.worldId;latest(next);endingPlayer.sync();if(replaced)render();}}
      catch(e){if(alive)error=e.message;}
      finally{busy--;}
      return;
    }
    const request=awayReturnRequest,observedAt=request?.at??Date.now();
    busy++;const flight={before:null,after:null,promise:null,encoreNotice};pollFlight=flight;
    // A home-room poll can start just before a new bird sheet opens. Capture
    // its bytes too, so only a byte-identical own poll may migrate fresh DOM receipts.
    if(!request&&!encoreExternal&&(sheetOpen||friendVisit||(panel==='garden'&&world.field.place==='home')))flight.encoreStart=JSON.stringify(world);
    flight.promise=(async()=>{
      try{
        const next=await store.transact(w=>{flight.before=economyToken(w);
          const recall=guestRecallRender;
          if(!request&&!encoreExternal&&recall&&recall.notice===encoreNotice&&JSON.stringify(w)===recall.snapshot)flight.guestRecall=recall;
          if(flight.encoreStart!==undefined&&flight.encoreNotice===encoreNotice&&JSON.stringify(w)===flight.encoreStart)flight.encoreRead=flight.encoreStart;
          if(!request&&encoreOwner&&!encorePending&&JSON.stringify(w)===JSON.stringify(world))flight.encore=encoreOwner;
          if(!request&&homeBoat?.choice&&JSON.stringify(w)===JSON.stringify(world))flight.boat=homeBoat;
          if(!request&&homeDew?.turn&&JSON.stringify(w)===JSON.stringify(world))flight.dew=homeDew;
          if(!request&&homeLadder?.turn&&JSON.stringify(w)===JSON.stringify(world))flight.ladder=homeLadder;
          if(!request&&(toyStudy||homeFurnitureTurn||noticeObservationTurn)&&w.worldId===world.worldId&&w.revision===world.revision&&
            JSON.stringify(w)===JSON.stringify(world))flight.study=captureStudy();
          advanceObservedWorld(w,Date.now(),{returning:!!request,active:Date.now()-lastInteractionAt<=300000,advance:!independenceDialogToken&&!successorDialogToken,observedAt});syncCollectionEndings(w);return w;});
        if(awayReturnRequest===request)awayReturnRequest=null;
        flight.after=economyToken(next);
        if(homeSwing&&flight.before?.worldId===homeSwing.worldId&&flight.before.revision===homeSwing.revision&&next.worldId===homeSwing.worldId)homeSwing.revision=next.revision;
        if(homeLadder&&flight.before?.worldId===homeLadder.worldId&&flight.before.revision===homeLadder.revision&&next.worldId===homeLadder.worldId){
          if(!homeLadder.turn)homeLadder.revision=next.revision;
          else if(next.revision!==homeLadder.revision){
            const b=chosen(),after=next.birds.find(bird=>bird.id===b?.id),context=activeHomeLadder(b);
            const turn=after&&context&&flight.ladder===homeLadder&&refreshOwnLadderPoll(next,after,
              {...ladderView(after,context),sameOwnerPoll:true},homeLadder.turn,homeLadder.revision);
            homeLadder=turn?{...homeLadder,turn,revision:next.revision}:null;
          }
        }
        if(homeBoat?.choice&&(request||flight.boat!==homeBoat||next.revision!==homeBoat.choice.revision)){
          const after=next.birds.find(b=>b.id===selected);
          const choice=after&&flight.boat===homeBoat&&refreshOwnBoatPoll(next,after,
            {...boatView(chosen()),sameOwnerPoll:true},homeBoat.choice,homeBoat.choice.revision);
          homeBoat=choice?{...homeBoat,choice}:null;
        }
        if(homeDew?.turn&&(request||flight.dew!==homeDew||next.revision!==homeDew.turn.revision)){
          const after=next.birds.find(b=>b.id===selected);
          const turn=after&&flight.dew===homeDew&&refreshOwnWindowPoll(next,after,
            {...windowView(chosen()),sameOwnerPoll:true},homeDew.turn,homeDew.turn.revision);
          homeDew=turn?{...homeDew,turn}:null;
        }
        if(homeBath&&flight.before?.worldId===homeBath.worldId&&flight.before.revision===homeBath.revision&&next.worldId===homeBath.worldId)homeBath.revision=next.revision;
        if(seatPlay&&seatCurrent(seatPlay)&&flight.before?.worldId===world.worldId&&
          flight.before.revision===seatPlay.revision&&seatPair(next,seatPlay.guestId)?.signature===seatPlay.signature){
          seatPlay.revision=next.revision;
        }
        // Keep the review readable across our own clock ticks only. A
        // different save, intervening write or changed balance invalidates it.
        if(wish&&wish.review!=null){
          wish.review=flight.before?.worldId===wish.worldId&&flight.before.revision===wish.review&&
            next.worldId===wish.worldId&&next.economy.gold===world.economy.gold?next.revision:null;
        }
        // Normal same-tab presence observations can change save bytes without
        // changing gameplay revision. Move only the genuine current receipt
        // whose exact pre-transaction bytes and external epoch were proved.
        if(guestRecallRender){
          const owner=guestRecallRender;
          if(flight.guestRecall===owner&&owner.notice===encoreNotice&&next.worldId===owner.worldId&&next.revision===owner.revision)
            owner.snapshot=JSON.stringify(next);
          else if(owner.snapshot!==JSON.stringify(next)||owner.notice!==encoreNotice){guestRecallRender=null;guestRecallArrival=null;refreshPending=true;}
        }
        const replaced=next.worldId!==world.worldId,changed=replaced||next.revision!==world.revision||next.paused!==world.paused||awayViewKey(next)!==awayViewKey(world)||refreshPending;
        if(!alive)return;
        const observation=changed&&flight.study&&flight.study.session===toyStudy&&
          flight.study.selection===homeFurnitureTurn&&(flight.study.notice??null)===noticeObservationTurn&&!interactionActive()?flight.study:null;
        let encoreRefresh=null;
        const o=encoreOwner;
        if(o&&flight.encore===o&&currentEncore()&&next.worldId===world.worldId&&next.revision!==world.revision){
          const b=next.birds.find(bird=>bird.id===selected);
          const turn=b&&refreshOwnHomeEncorePoll(next,b,encoreView(chosen(),o.serial,{sameOwnerPoll:true}),o.turn,world.revision);
          const reply=turn&&homeSignal(next,b,turn.firstChoice,homeSignal(next,b));
          if(reply)encoreRefresh={...o,turn,reply,snapshot:JSON.stringify(next)};
        }
        // A no-op local poll replaces the parsed world object, not its contents.
        // Only migrate receipts for the current genuine rendered buttons, and
        // only if every saved byte and the notification epoch still match.
        if(flight.encoreRead!==undefined&&flight.encoreNotice===encoreNotice&&!awayReturnRequest&&
          JSON.stringify(world)===flight.encoreRead&&JSON.stringify(next)===flight.encoreRead){
          flight.encoreUnchanged=flight.encoreRead;
          for(const button of root.querySelectorAll('.game-bird-sheet[open] [data-home-signal-offer] [data-signal-answer]')){
            const receipt=nativeSignalButtons.get(button);
            if(receipt?.snapshot===world&&receipt.notice===encoreNotice)receipt.snapshot=next;
          }
        }
        const consentId=independenceDialogToken?.ids[0],successorId=successorDialogToken?.birdId;latest(next,{preserveEncore:!!encoreRefresh});
        if(encoreRefresh&&encoreOwner===o){encoreOwner=encoreRefresh;signalReply=encoreRefresh.reply;}
        if(encoreOwner&&!currentEncore())clearEncore();
        resumeStudy(observation);
        if(changed)refreshSwingOffer();
        if(changed){if(!replaced&&interactionActive())refreshPending=true;else{render();if(consentId&&!independenceDialogToken)focusIndependence(consentId);if(successorId&&!successorDialogToken)focusSuccessor(successorId);}}
      }catch(e){if(alive){error=saveErrorKind(e)?'保存できませんでした。':e.message;render();}}
      finally{busy--;if(pollFlight===flight)pollFlight=null;}
    })();
    await flight.promise;endingPlayer?.sync();syncFriendshipMovieOffer();
  }
  function rememberPresence(){if(!alive)return;const expected=world.worldId,at=Date.now();void store.transact(w=>{if(w.worldId===expected&&!familyTimeHeld(w)&&!crossesFamilyLifetime(w,at))notePresence(w,at);return w;}).catch(()=>{});}
  function observeVisibility(){if(document.hidden){guestRecallRender=null;guestRecallArrival=null;refreshPending=true;clearEncore();toyStudy=null;clearPerch();homeSwing=null;homeLadder=null;homeBath=null;homeFurnitureTurn=null;noticeObservationTurn=null;homeDew=null;homeBoat=null;rememberPresence();}else {if(root.querySelector('[data-boat-play=home], [data-dew-play=home], [data-toy-study], [data-swing-turn-token], [data-home-swing] [data-swing-play], [data-ladder-play], [data-bath-play], [data-home-furniture-result], [data-home-furniture-natural], [data-home-furniture-tap], [data-home-furniture-item], [data-toy-observation]'))render();void poll(true);}}
  function observePageShow(event){pagePresent=true;if(sheetOpen&&!homeBoat&&root.querySelector('[data-boat-play=home]'))render();syncCareLife();updatePoses(true);if(event.persisted)void poll(true);}
  document.addEventListener('visibilitychange',observeVisibility);
  root.ownerDocument.defaultView.addEventListener('pagehide',rememberPresence);
  root.ownerDocument.defaultView.addEventListener('pageshow',observePageShow);
  const captionObserver=new document.defaultView.MutationObserver(placeSceneCaption);
  captionObserver.observe(document.body,{attributes:true,attributeFilter:['data-scene-controls']});
  const guideViewport=root.ownerDocument.defaultView;guideViewport.addEventListener('resize',placeSceneCaption);guideViewport.visualViewport?.addEventListener('resize',placeSceneCaption);
  raptorReturnPrompt=mountRaptorReturnPrompt(root,{getWorld:()=>world,onHome:returnRaptorHome,onStay:async(expected,current)=>{
    let result;
    const committed=await mutate(w=>{result=remainWithGardenRaptor(w,Date.now(),{...expected,revision:w.revision});return w;},'もう少し見よう。時間になったら、いっしょにおうちに帰るよ。',current,{bump:false,advanceCurrent:false});
    return committed&&result?.changed;
  }});
  const canPresentEnding=()=>!busy&&!lifeBusy&&!interactionActive()&&!document.hidden&&!document.body.dataset.gameViewBlocked&&!['settings','health'].includes(panel)&&!sheetOpen&&!adoptionDialogToken&&!independenceDialogToken&&!successorDialogToken&&!resetPending&&!drawResult&&!world.encounters.raptor?.active&&!crowScene(world)&&!world.encounters.active&&!world.encounters.queue.length&&!['loading','shown'].includes(document.body.dataset.gameIntro);
  function syncFriendshipMovieOffer(){
    const old=root.querySelector('[data-friendship-movie-offer]');
    if(!friendshipMovieOffers.size&&!old)return;
    const id=unlockedFriendshipMovies(world).find(key=>friendshipMovieOffers.has(key));
    if(!id||!canPresentEnding()||endingPlayer?.active()){if(!interactionActive())old?.remove();return;}
    const surface=root.querySelector('.game-panel-overlay[open]')||root.querySelector('.game-main');
    if(!surface||old?.parentElement===surface&&old.dataset.friendshipMovieOffer===id)return;
    old?.remove();
    const state=friendshipMovieOffers.get(id);
    surface.insertAdjacentHTML('beforeend',renderFriendshipMovieOffer(id,{announce:!state.announced}));
    state.announced=true;
  }
  function focusAfterFriendshipOffer(id){
    (root.querySelector(`.game-friendship-movie-card [data-friendship-movie-open="${id}"]`)||root.querySelector('.game-panel-overlay[open] [data-game-close-panel]')||root.querySelector('[data-game-open-bird]'))?.focus({preventScroll:true});
  }
  endingPlayer=mountCollectionEndingPlayer(root,{getWorld:()=>world,transact:async fn=>{
    const committed=await mutate(fn,'',()=>alive,{bump:false,advanceCurrent:false,renderAfter:false});if(!committed)throw new Error('保存できませんでした。');return world;
  },canPresent:canPresentEnding,onActive:value=>{if(value)cancelCareEffects();},onClose:session=>{if(!alive)return;if(session.friendship){syncFriendshipMovieOffer();if(document.activeElement===document.body)focusAfterFriendshipOffer(session.id);}else render();}});
  let raptorController;
  const disposeGame=()=>{clearPerch();cancelResetTouch();for(const [type,handler] of resetTouchBindings)root.removeEventListener(type,handler);homeAutonomy.destroy();endingPlayer?.destroy();document.removeEventListener('visibilitychange',observeVisibility);root.ownerDocument.defaultView.removeEventListener('pagehide',rememberPresence);root.ownerDocument.defaultView.removeEventListener('pageshow',observePageShow);pendingGachaAudio?.close()?.catch(()=>{});drawMotion?.destroy();feedbackTimer.destroy();raptorController?.destroy();raptorReturnPrompt.destroy();captionObserver.disconnect();guideViewport.removeEventListener('resize',placeSceneCaption);guideViewport.visualViewport?.removeEventListener('resize',placeSceneCaption);const resultDialog=root.querySelector('.game-draw-result');if(resultDialog?.open)resultDialog.close();resultDialog?.remove();closeAdoptionDialog(false);closeIndependenceDialog(false);closeSuccessorDialog(false);encounterController?.destroy();encounterController=null;encounterRoot=null;document.dispatchEvent(new document.defaultView.CustomEvent('buncho-game-garden',{detail:{gardenId:null,worldId:world.worldId}}));closeResetDialog(false);document.removeEventListener('buncho-world-action',worldAction);disposeRelations();root.ownerDocument.defaultView.removeEventListener('storage',syncCarePreference);document.removeEventListener('click',unlockCareCapture,true);root.ownerDocument.defaultView.removeEventListener('pagehide',cancelCareEffects);root.ownerDocument.defaultView.removeEventListener('pagehide',suspendAtmosphere);alive=false;importRequest++;soundRequest++;cancelCareEffects();audio.close();clearInterval(timer);clearInterval(poseTimer);root.ownerDocument.defaultView.removeEventListener('resize',resizeFamily);document.removeEventListener('visibilitychange',holdPoses);document.removeEventListener(GAME_VIEW_EVENT,observeGameView);reducedMotion?.removeEventListener?.('change',changeReducedMotion);poseLayout?.removeEventListener?.('change',reframePoses);compactLayout?.removeEventListener?.('change',reframeCompact);channel?.close();store.close();root.querySelector('.game-bird-sheet')?.close();for(const type of ['click','keydown','input'])root.removeEventListener(type,noteInteraction,true);root.removeEventListener('toggle',openFullDiary,true);root.removeEventListener('toggle',toggleWelcomeReports,true);root.removeEventListener('toggle',openHomeComparison,true);root.removeEventListener('cancel',sheetCancel,true);root.removeEventListener('keydown',menuKeydown);root.removeEventListener('click',click);root.removeEventListener('submit',submit);root.removeEventListener('change',change);root.removeEventListener('input',rememberDraft);root.removeEventListener('pointerdown',pointerStart);root.removeEventListener('dragstart',preventHomeNativeDrag,true);root.removeEventListener('keydown',careRubKey);root.removeEventListener('lostpointercapture',lostCareRub);root.removeEventListener('load',careArtLoaded,true);root.removeEventListener('load',photoFurnitureState,true);root.removeEventListener('error',photoFurnitureState,true);root.ownerDocument.defaultView.removeEventListener('blur',blurCareRub);document.removeEventListener('pointermove',moveCareRub);document.removeEventListener('pointermove',moveHomeCamera);document.removeEventListener('pointerup',pointerEnd);document.removeEventListener('pointercancel',pointerEnd);clearTimeout(releaseTimer);pressedPointers.clear();drafts.clear();};
  failedMountCleanup=disposeGame;
  timer=setInterval(poll,3000);render();document.dispatchEvent(new document.defaultView.CustomEvent('buncho-game-ready'));
  raptorController=mountGardenRaptors(root,{onActiveTime:delta=>gardenAnalytics.active(delta),getWorld:()=>world,random:raptorRandom,predatorRandom,canStartCrowWarning:()=>encounterController?.canStartCrowWarning()||false,startCrowWarning:id=>encounterController?.startCrowWarning(id)||false,isAvailable:()=>!busy&&!endingPlayer?.active(),hasCrowPending:()=>encounterController?.hasCrowPending()||false,transact:async operation=>{
    const committed=await mutate(operation,'',()=>alive,{bump:false,advanceCurrent:false,renderAfter:false});if(!committed)throw new Error('保存できませんでした。');return world;
  },onChange:({result,structural,error:raptorError})=>{
    if(raptorError){error='猛禽との記録を保存できませんでした。残り時間と保存を保持しています。おうちへ戻ってもう一度試してください。';render();return;}
    if(structural){
      if(result?.autoReturned&&world.field.place==='home'&&!world.encounters.garden.open){
        if(panel==='outdoors'||panel==='notebook')panel='garden';
        setMessage('みんなでおうちに帰ったよ。ここなら安心。');
      }
      render();
    }
    updateRaptorNotice(root,world);raptorReturnPrompt.sync();
  }});
  poseTimer=setInterval(updatePoses,600);
  root.ownerDocument.defaultView.addEventListener('resize',resizeFamily);
  document.addEventListener('visibilitychange',holdPoses);document.addEventListener(GAME_VIEW_EVENT,observeGameView);reducedMotion?.addEventListener?.('change',changeReducedMotion);poseLayout?.addEventListener?.('change',reframePoses);compactLayout?.addEventListener?.('change',reframeCompact);
  return disposeGame;
  } catch(error) {
    // A partial mount must not keep polling, writing or replacing recovery UI.
    alive=false;clearInterval(timer);clearInterval(poseTimer);
    try{failedMountCleanup?.();}catch{}
    try{channel?.close();}catch{}
    try{store.close();}catch{}
    feedbackTimer.destroy();
    throw error;
  }
}

