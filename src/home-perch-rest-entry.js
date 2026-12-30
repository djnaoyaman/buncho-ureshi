// B02 rest-entry bridge. Presentation only. Does not implement the existing
// discovery/response module and never updates the game state or session map.
import {homeSignal} from './home-care-response.js';

export const B02_REST_ENTRY_IDS=Object.freeze([
 'perch-rose-cozy','perch-sky-cozy','perch-lemon-cozy','perch-lavender-cozy',
 'perch-peach-cozy','perch-cream-cozy','perch-aqua-cozy'
]);
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const validKey=k=>typeof k==='string'&&k.length>0&&k.length<=512;
const validRect=r=>r&&['left','right','top','bottom'].every(k=>finite(r[k]))&&r.right>r.left&&r.bottom>r.top;
// Only a visible portion of the real mounted object and bird counts; a
// 1px intersection or an offscreen decorative duplicate is not a notice.
export function perchRestRectVisible(rect,clip){
 if(!validRect(rect)||!validRect(clip))return false;
 const w=rect.right-rect.left,h=rect.bottom-rect.top;
 const x=Math.min(rect.right,clip.right)-Math.max(rect.left,clip.left);
 const y=Math.min(rect.bottom,clip.bottom)-Math.max(rect.top,clip.top);
 return x>=Math.min(24,w*.5)&&y>=Math.min(24,h*.5);
}

function eligible(world,bird,view){
 if(!world||!bird||!view||view.allowed!==true||!validKey(view.parentViewKey)||
    view.selectedBirdId!==bird.id||!world.birds?.includes(bird)||bird.home!=='resident'||
    !['adult','juvenile'].includes(bird.stage)||world.field?.place!=='home'||world.field.hostId!==null||
    world.guestFriendships?.active||world.encounters?.garden?.open||world.encounters?.raptor?.active||
    world.encounters?.active||world.encounters?.queue?.length||
    bird.action?.kind!=='rest'||bird.action.target!==null||
    !finite(bird.needs?.energy)||!finite(bird.needs?.food)||bird.needs.energy<60||bird.needs.food<60)
   return null;
 const id=world.decor?.equipped?.perch;
 if(!B02_REST_ENTRY_IDS.includes(id))return null;
 const color=id.split('-')[1];
 const matches=world.decor?.inventory?.filter(i=>i.id===id&&i.slot==='perch'&&i.color===color&&i.tier==='cozy');
 if(matches?.length!==1||!homeSignal(world,bird))return null;
 // The saved rest action is genuine. No approach, contact, enjoyment or
 // intention is inferred from it. The child may simply choose to observe.
 const key=JSON.stringify(['B02-rest-entry-v1',world.worldId,world.revision,
  bird.id,bird.bornTick,bird.stage,bird.color,bird.preference,
  bird.personality.caution,bird.personality.curiosity,bird.personality.sociability,
  bird.needs.food,bird.needs.energy,bird.action.kind,bird.action.target,bird.action.startedTick,
  id,view.parentViewKey]);
 return {id,key};
}

/** Called only during a visible live home-room presentation of the selected
 * bird, with controller-derived geometry and blocking state. Never call this
 * on a preview/album, click button dataset, or synthetic fallback portrait.
 * parentViewKey identifies the observed room-to-sheet transition. */
export function capturePerchRestNotice(world,bird,view){
 const e=eligible(world,bird,view);
 if(!e||view.phase!=='room'||view.renderedBirdId!==bird.id||view.renderedPerchId!==e.id||
    !perchRestRectVisible(view.birdRect,view.clip)||!perchRestRectVisible(view.perchRect,view.clip))return null;
 return Object.freeze({key:e.key,birdId:bird.id,itemId:e.id,parentViewKey:view.parentViewKey});
}

// Bind once when the intended selected sheet opens. The controller must
// discard the unbound notice at that point; the bound object is ephemeral.
export function bindPerchRestNoticeToSheet(world,bird,view,notice){
 const e=eligible(world,bird,view);
 if(!e||view.phase!=='sheet'||!validKey(view.sheetKey)||!notice||
    Object.hasOwn(notice,'sheetKey')||notice.key!==e.key||notice.birdId!==bird.id||
    notice.itemId!==e.id||notice.parentViewKey!==view.parentViewKey)return null;
 return Object.freeze({...notice,sheetKey:view.sheetKey});
}

/** Revalidate an in-memory bound notice in the selected bird's sheet on each render
 * and each click. The live controller supplies sheetKey; do not accept a key
 * from HTML or copy a rest notice into a different sheet. Returns a bridge
 * object for the existing B02 module, not a response or a move instruction. */
export function perchRestSheetOffer(world,bird,view,notice){
 const e=eligible(world,bird,view);
 if(!e||view.phase!=='sheet'||!validKey(view.sheetKey)||!notice||
    notice.sheetKey!==view.sheetKey||notice.key!==e.key||notice.birdId!==bird.id||notice.itemId!==e.id||notice.parentViewKey!==view.parentViewKey)return null;
 const viewKey=JSON.stringify(['B02-rest-sheet-v1',e.key,view.sheetKey]);
 if(viewKey.length>4096)return null;
 return {birdId:bird.id,itemId:e.id,source:'resting',observedRest:true,
  viewKey,
  label:'止まり木を そっと みる',canStop:true};
}
