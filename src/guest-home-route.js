// Director adapter. Existing friend cards and travelTo keep their original IDs.
// Accept only the normalized projection from the independent friendship module.
import {gardenById} from './data/gardens.js';
import {isAlive,lifeStatus} from './life-care.js';
import {GUEST_HOMES as homes} from './guest-friend-story-data.js';
const species=Object.freeze({kibi:'十姉妹',awa:'十姉妹','edo-cockatiel':'オカメインコ'});
export function guestCard(key,invited){
 if(typeof key!=='string'||!Object.hasOwn(homes,key)||typeof invited!=='boolean')return null;
 const h=homes[key],place=gardenById(h.gardenId);
 if(!place)return null;
 return {key,hosts:[...h.hostIds],title:h.title,subtitle:species[h.hostIds[0]],garden:h.gardenId,
   spot:h.spot,gardenName:place.name,action:invited?'visit':'meet',button:invited?'会いに行く':'庭で 会う'};
}
export function guestRoute(w,token,invited,ui){
 const card=guestCard(token?.key,invited);
 if(!card||!w||token.action!==card.action||!ui||ui.busy!==false||ui.panel!=='friends'||ui.pendingReturn!==false||
    token.view!==ui.view||!Number.isSafeInteger(ui.view)||w.worldId!==token.worldId||w.revision!==token.revision||
    w.field.place!=='home'||w.field.hostId!==null||w.encounters.garden.open||w.encounters.raptor.active||
    w.encounters.active||ui.selected!==token.birdId)return null;
 const b=w.birds.find(b=>b.id===token.birdId);
 if(!b||b.home!=='resident'||!['adult','juvenile'].includes(b.stage)||!isAlive(w,b)||
    lifeStatus(w,b)?.condition||b.action.kind==='nest')return null;
 // A destination proposal cannot grant an invitation or bypass travel checks.
 return invited?{kind:'guest-home',key:card.key,birdId:b.id}:{kind:'select-garden',key:card.key,gardenId:card.garden,birdId:b.id};
}

// This is a projection onto the existing friend carousel, not a second roster.
// Each portrait uses an isolated image. No adjacent atlas cell can bleed into a narrow card.
const portraits=new URL('../game-art/guest-friends/',import.meta.url).href;
const frame={
 awa:['awa-idle.webp',688,390,'あわ'],kibi:['kibi-listen.webp',423,429,'きび'],
 'edo-cockatiel':['edo-cockatiel-front.webp',408,688,'エド']
};
function guestPortrait(id){
 const [file,width,height,name]=frame[id];
 const [x,y,w,h]=id==='edo-cockatiel'?[-12,-30,432,748]:[-8,-8,width+16,height+16];
 return `<span style="display:grid;align-content:end;gap:4px;min-width:0;text-align:center">
  <svg viewBox="${x} ${y} ${w} ${h}" overflow="hidden" aria-hidden="true" style="display:block;margin:auto;width:100%;height:126px;max-width:${126*w/h}px" preserveAspectRatio="xMidYMax meet">
   <image href="${portraits}${file}" width="${width}" height="${height}"/>
  </svg><span style="font-size:1rem">${name}</span></span>`;
}
export function guestHouseCards(invited={finches:false,cockatiel:false}){
 return Object.keys(homes).map(key=>{
  const card=guestCard(key,invited?.[key]);
  if(!card)return '';
  const label=card.action==='visit'?card.subtitle:card.subtitle+' · '+card.gardenName;
  return `<article class="game-friend-house" data-guest-house="${key}">
   <div style="display:grid;grid-template-columns:repeat(${card.hosts.length},minmax(0,1fr));gap:6px;align-items:end;min-height:156px">${card.hosts.map(guestPortrait).join('')}</div>
   <h4>${card.title}</h4><p style="font-size:1rem">${label}</p>
   <div><button type="button" style="min-height:44px;font-size:1rem" data-guest-destination="${key}" data-guest-action="${card.action}" aria-label="${card.subtitle}・${card.title}　${card.button}">${card.button}</button></div>
  </article>`;
 }).join('');
}
