import {GUEST_HOMES,GUEST_HOUSE_KEYS} from './guest-friend-story-data.js';
import {guestRoute,guestHouseCards} from './guest-home-route.js';
import {initialGuestFriendships,guestInvitationProjection,guestGardenProjection,guestStoryTransition} from './guest-friend-story.js';
import {guestGardenHTML,guestVisitHTML} from './guest-ui.js';
import {guestMoment} from './guest-moment.js';
import {encounterSystem} from './encounters.js';
import {bumpRevision} from './engine.js';

const state=w=>w.guestFriendships??initialGuestFriendships(w);
const place=w=>GUEST_HOUSE_KEYS.find(key=>GUEST_HOMES[key].gardenId===w.encounters.garden.id);
const invitations=(w,id)=>guestInvitationProjection(w,state(w),id);
export function gardenGuestCards(w,id){return guestHouseCards(invitations(w,id));}
function resident(w,ui,key,birdSvg,context){
  const b=w.birds.find(b=>b.id===ui.selected);
  if(!b)return '';
  const actor=guestMoment(w,state(w),key,ui,context)?.actors?.find(a=>a.role==='resident'&&a.id===b.id);
  return birdSvg(b.color,b.stage,actor?.pose??(key==='finches'?'left':'right'));
}
export function guestStay(w,ui,birdSvg){
  const s=state(w);
  return guestVisitHTML(w,s,ui,resident(w,ui,s.active.key,birdSvg,'visit'));
}
export function gardenGuestSheet(w,ui,birdSvg,opened,offer=null){
  const key=place(w);
  if(!key||!w.encounters.garden.open||w.guestFriendships?.active||w.encounters.raptor.active||
     w.field.place!=='home'||w.encounters.active||w.encounters.queue.length||ui.crowPending||w.paused)return '';
  const scene=opened===key&&guestGardenHTML(w,state(w),ui,resident(w,ui,key,birdSvg,'garden'),offer);
  if(!scene)return '';
  return '<div data-guest-sheet style="position:absolute;z-index:35;inset:calc(65px + env(safe-area-inset-top,0px)) 8px max(10px,env(safe-area-inset-bottom,0px));max-width:444px;margin:auto;overflow:auto;overscroll-behavior:contain;border-radius:21px;height:fit-content;max-height:calc(100% - 88px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));padding:2px;box-sizing:border-box;box-shadow:0 6px 24px #39291c4d;background:#fffaf0">'+scene+
    '<button type="button" data-guest-key="'+key+'" data-guest-action="fold" style="display:block;min-height:44px;margin:0 auto 6px;border:0;background:transparent;color:#605041">庭を みる</button></div>';
}
export function guestToken(w,ui,button){
  const d=button.dataset,action=d.guestAction,key=d.guestDestination||d.guestKey;
  if(!GUEST_HOUSE_KEYS.includes(key))return null;
  const s=state(w);
  return {key,worldId:w.worldId,revision:w.revision,view:ui.view,seq:s.seq,
    birdId:action==='return'?s.active?.birdId:ui.selected,action,route:!!d.guestDestination,
    visitNo:s.active?.visitNo,gardenVisit:w.encounters.garden.visits[GUEST_HOMES[key].gardenId],
    cueId:d.guestCue,choice:d.guestChoice,playId:d.guestPlay};
}
// Recheck the rendered revision, address, selected bird and story sequence inside the save transaction.
export function commitGuestChoice(w,t,ui){
  const s=state(w);
  if(!t||w.worldId!==t.worldId||w.revision!==t.revision||s.seq!==t.seq||t.view!==ui.view)return;
  const h=GUEST_HOMES[t.key];
  if(!h)return;
  if(t.route||t.action==='approach'){
    if(s.active||ui.busy||ui.pendingReturn||ui.crowPending||w.paused||w.encounters.queue.length||
       w.encounters.active||w.encounters.raptor.active||w.field.place!=='home'||t.birdId!==ui.selected)return;
    if(t.route){
      const plan=guestRoute(w,t,invitations(w,t.birdId)?.[t.key],ui);
      if(!plan)return;
      if(plan.kind==='guest-home')t={...t,action:'start-visit'};
    }else if(ui.panel!=='outdoors'||place(w)!==t.key||!w.encounters.garden.open)return;
    if(t.action!=='start-visit'){
      const next={...w,encounters:structuredClone(w.encounters)};
      if(t.route&&!encounterSystem.selectGarden(next,h.gardenId,t).changed)return;
      const attendees=next.encounters.gardenFriends.attendees;
      if(!attendees.includes(t.birdId)){
        if(attendees.length>=4)return;
        attendees.push(t.birdId);
        if(!t.route)bumpRevision(next);
      }
      if(!guestGardenProjection(next,s,t.key,{...ui,panel:'outdoors'}))return;
      return {world:next,kind:'garden'};
    }
  }
  const result=guestStoryTransition(w,s,t,ui);
  if(result.changed){
    w.guestFriendships=result.state;
    bumpRevision(w);
    return {world:w,kind:result.kind};
  }
}
