// B03 view-only adapter for the initial/watching branch. Actual accepted
// boarding reuses native swingView, never an independent seat coordinate.
// Caller provides trusted native watchScene renderer for installed objects.
const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const style='min-height:44px;min-width:0;white-space:normal;overflow-wrap:anywhere;font-size:max(15px,.96rem)';
const profiles=['quiet','curious','social','calm'];
const poses=['left','right','tilt','preen','rest'];
/** Only generated plan/reply from the SAME current world/view should reach
 * this function. Buttons are descriptive, never authorization. Controller
 * revalidates answerSwingInvitation on every action including handing over
 * to the existing swing renderer. The watcher view has no motion button.
 */
export function renderSwingInvitationPanel(bird,plan,reply,{watchScene,disabled=false}={}){
 if(!bird||bird.id!==plan?.birdId||bird.stage!==plan.stage||
    !['initial','swap'].includes(plan.phase)||!profiles.includes(plan.profile)||
    typeof plan.key!=='string'||!plan.key||typeof watchScene!=='function'||
    !Array.isArray(plan.options)||plan.options.map(x=>x.id).join('/')!=='invite/watch')return '';
 if(reply&&(reply.key!==plan.key||reply.itemId!==plan.itemId||reply.birdId!==bird.id||
   reply.phase!==plan.phase||reply.profile!==plan.profile||reply.angle!==0||
   !poses.includes(reply.pose)||!['invite','watch'].includes(reply.choiceId)))return '';
 // A positive answer is handled by the native existing swingView, with its
 // own verified cast and start/stop. No duplicate "start" or reward button.
 if(reply?.canRock===true)return '';
 if(reply&&(reply.position!=='perch'||reply.next!=='finish'||reply.canRock!==false))return '';
 const scene=watchScene({bird,position:'perch',pose:reply?.pose??plan.initial.pose,angle:0,gaze:reply?reply.gaze:'left',
   itemId:plan.itemId,perchId:plan.perchId,paperId:plan.paperId});
 const blocked=disabled===true?' disabled':'';
 const button=(id,label)=>'<button type="button" data-swing-invitation-action="'+id+'" style="'+style+'"'+blocked+'>'+esc(label)+'</button>';
 return '<section data-swing-invitation-key="'+esc(plan.key)+'" data-swing-invitation-bird="'+esc(bird.id)+'" style="display:grid;gap:6px;min-width:0;width:100%;max-width:335px;margin:auto">'+
  scene+'<p role="status" tabindex="-1" style="margin:0;min-width:0;overflow-wrap:anywhere;line-height:1.5;font-size:max(15px,.96rem)">'+
  (reply?esc(bird.name)+'、'+esc(reply.line):esc(plan.phase==='swap'?'えだの '+bird.name+'、のるかな？':plan.prompt))+'</p>'+
  (reply?'':'<div role="group" aria-label="ブランコに さそう" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">'+plan.options.map(o=>button(o.id,o.label)).join('')+'</div>')+
  button('close','おしまい')+'</section>';
}

import {currentSwingTurn} from './home-swing-invitation.js';
/** Render only canonical current turn. watchScene and boardScene are native
 * noninteractive render adapters: no nested legacy swing buttons. The latter
 * draws projected native cast at 0 degrees without mutating actual trial.
 * Controller routes these buttons only through advanceSwingTurn; it consumes
 * handoff once and THEN calls existing native start/stop/swap machinery. */
export function renderSwingTurnPanel(world,bird,context,turn,{watchScene,boardScene}={}){
 const current=currentSwingTurn(world,bird,context,turn);
 if(!current||['closed','handoff'].includes(current.stage))return '';
 const {plan,reply,nativeCast}=current;
 const scene=nativeCast
  ?typeof boardScene==='function'&&boardScene({...nativeCast,itemId:plan.itemId,perchId:plan.perchId,paperId:plan.paperId})
  :typeof watchScene==='function'&&watchScene({bird,position:'perch',pose:reply?.pose??plan.initial.pose,angle:0,
   gaze:reply?reply.gaze:'left',itemId:plan.itemId,perchId:plan.perchId,paperId:plan.paperId});
 if(typeof scene!=='string'||!scene.trim())return '';
 const button=o=>'<button type="button" data-swing-turn-action="'+esc(o.id)+'" style="'+style+'">'+esc(o.label)+'</button>';
 return '<section data-swing-turn-token="'+esc(current.token)+'" data-swing-turn-bird="'+esc(bird.id)+'" data-swing-turn-stage="'+current.stage+'" style="display:grid;gap:6px;min-width:0;width:100%;max-width:335px;margin:auto">'+
  scene+'<p role="status" tabindex="-1" style="margin:0;min-width:0;overflow-wrap:anywhere;line-height:1.5;font-size:max(15px,.96rem)">'+
  (reply?esc(bird.name)+'、'+esc(reply.line):esc(plan.phase==='swap'?'えだの '+bird.name+'、のるかな？':plan.prompt))+'</p>'+
  '<div role="group" aria-label="ブランコで すごす" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">'+
  current.options.map(button).join('')+'</div></section>';
}
