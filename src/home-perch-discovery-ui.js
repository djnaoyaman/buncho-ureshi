// B02 display-only adapter. Keep authoritative plan/reply and all interactions
// in the existing controller. No action, saves, random, time or currency.
import {perchSceneGeometry} from './home-perch-discovery.js';

const escape=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const percent=n=>(n*100).toFixed(5)+'%';
const coord=(x,y)=>'left:'+percent(x)+';top:'+percent(y);
const disabledAttr=disabled=>disabled===true?' disabled':'';
const actionStyle='min-height:44px;min-width:0;white-space:normal;overflow-wrap:anywhere;font-size:max(15px,.96rem)';

function fallbackLine(reply,observation){
 if(!reply)return '';
 // With no real photograph don't claim a particular physical landing.
 if(reply.kind==='approach')return observation+'が 気になるみたい。';
 return reply.line;
}
export function renderPerchDiscoveryOffer(plan,disabled=false){
 if(plan?.source!=='resting'||!perchSceneGeometry(plan,null,false))return '';
 return '<button type="button" data-perch-action="open" data-perch-key="'+escape(plan.key)+'" data-perch-item="'+escape(plan.itemId)+'" style="'+actionStyle+'"'+disabledAttr(disabled)+'>止まり木を いっしょに みる</button>';
}
// Trusted callbacks: birdSvg is the game's existing native sprite renderer;
// fallbackArt is existing *non-positioned* itemArt for the exact installed ID.
// Never derive authorization from markup, and never call this with saved text.
export function renderPerchDiscoveryPanel(bird,plan,reply,{birdSvg,fallbackArt,assetBase,disabled=false}={}){
 if(!bird||bird.id!==plan?.birdId||!['adult','juvenile'].includes(bird.stage)||
    typeof birdSvg!=='function'||typeof fallbackArt!=='function'||typeof assetBase!=='string'||
    !['furniture','resting'].includes(plan.source))return '';
 const g=perchSceneGeometry(plan,reply,true),f=perchSceneGeometry(plan,reply,false);
 if(!g||!f)return '';
 const [left,top,width,height]=g.box, [w,h]=plan.assetSize;
 const src=assetBase.replace(/\/?$/,'/')+plan.asset;
 const actorWidth=bird.stage==='juvenile'?18:19;
 const actor=birdSvg(bird.color,bird.stage,g.pose);
 const label=reply?escape(bird.name)+'、'+escape(reply.line):escape(plan.prompt);
 const safeLabel=reply?escape(bird.name)+'、'+escape(fallbackLine(reply,f.observation)):escape(plan.prompt);
 const close=plan.source==='furniture'?'どっち？に もどる':'おしまい';
 const attrs=disabledAttr(disabled);
 return `<section data-perch-discovery="${escape(plan.itemId)}" data-perch-key="${escape(plan.key)}" data-perch-source="${plan.source}" data-perch-bird="${escape(bird.id)}" data-perch-photo-state="pending" aria-label="${escape(plan.title)}" style="display:grid;gap:6px;min-width:0;width:100%;max-width:335px;margin:auto">
  <div data-perch-stage aria-hidden="true" style="width:100%;aspect-ratio:1.25;position:relative;overflow:hidden;border-radius:14px;background:linear-gradient(#d1e7dc,#fff4d9)">
   <img data-perch-photo data-perch-expected="${escape(src)}" src="${escape(src)}" width="${w}" height="${h}" alt="" draggable="false" decoding="sync" style="position:absolute;visibility:hidden;left:${percent(left)};top:${percent(top)};width:${percent(width)};height:${percent(height)};object-fit:fill">
   <span data-perch-photo-actor data-perch-pose="${g.pose}" hidden style="position:absolute;${coord(...g.feet)};width:${actorWidth}%;transform:translate(-54%,-97.5%);pointer-events:none">${actor}</span>
   ${g.focus?`<span data-perch-focus hidden style="position:absolute;${coord(...g.focus)};width:16px;height:16px;box-sizing:border-box;transform:translate(-50%,-50%);border:2px dashed #72501d;border-radius:50%;pointer-events:none"></span>`:''}
   <div data-perch-fallback style="position:absolute;inset:8%;align-items:center;justify-content:center;gap:10px;display:flex;flex-direction:${g.pose==='left'?'row-reverse':'row'}">
    <span data-perch-side="${g.pose==='left'?'right':'left'}" style="width:25%;min-width:0;flex-shrink:0;position:relative"><span style="position:absolute;bottom:0;left:20%;width:60%;height:6%;background:#84623940;border-radius:50%"></span>${actor}</span><span style="width:62%;min-width:0">${fallbackArt(plan.itemId)}</span>
   </div>
  </div>
  <p role="status" tabindex="-1" style="min-width:0;margin:0;font-size:max(15px,.96rem);line-height:1.5;overflow-wrap:anywhere"><span data-perch-ready-caption hidden>${label}</span><span data-perch-safe-caption>${safeLabel}</span></p>
  <div role="group" aria-label="どこを みる？" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">
   ${plan.options.map(o=>`<button type="button" data-perch-action="choice" data-perch-choice="${escape(o.id)}" aria-pressed="${reply?.choiceId===o.id}" style="${actionStyle}"${attrs}>${escape(o.label)}</button>`).join('')}
  </div>
  <button type="button" data-perch-action="close" style="${actionStyle}"${attrs}>${close}</button>
 </section>`;
}

// A minimal, deterministic photo gate. Dimensions alone are insufficient:
// the actual resolved currentSrc must be the intended asset. No state survives
// a removed/replaced panel. 'ready' is visual only, never input authorization.
export function perchPhotoState({complete,naturalWidth,naturalHeight,requested,currentSrc,expected,width,height,error=false}){
 if(error===true||requested!==expected||typeof expected!=='string'||!expected)return 'failed';
 if(!complete)return 'pending';
 return currentSrc===expected&&naturalWidth===width&&naturalHeight===height&&width>0&&height>0?'ready':'failed';
}
const bindings=new WeakMap();
export function bindPerchDiscoveryPhoto(panel){
 if(!panel?.querySelector||!panel.matches?.('[data-perch-discovery]'))return ()=>{};
 bindings.get(panel)?.();
 const image=panel.querySelector('[data-perch-photo]');
 const actor=panel.querySelector('[data-perch-photo-actor]'),focus=panel.querySelector('[data-perch-focus]');
 const fallback=panel.querySelector('[data-perch-fallback]'),readyCaption=panel.querySelector('[data-perch-ready-caption]'),safeCaption=panel.querySelector('[data-perch-safe-caption]');
 if(!image||!actor||!fallback||!readyCaption||!safeCaption)return ()=>{};
 const base=image.ownerDocument.baseURI;
 const expectedRaw=image.getAttribute('data-perch-expected');
 let expected=null;
 try { if(expectedRaw)expected=new URL(expectedRaw,base).href; } catch {}
 const width=Number(image.getAttribute('width')),height=Number(image.getAttribute('height'));
 let disposed=false;
 function update(event){
  if(disposed||!panel.isConnected||!panel.contains(image)||panel.querySelector('[data-perch-photo]')!==image)return;
  const state=perchPhotoState({complete:image.complete,naturalWidth:image.naturalWidth,naturalHeight:image.naturalHeight,
    requested:image.src,currentSrc:image.currentSrc,expected,width,height,error:event?.type==='error'});
  const ready=state==='ready';
  panel.dataset.perchPhotoState=state;image.style.visibility=ready?'visible':'hidden';
  actor.hidden=!ready;if(focus)focus.hidden=!ready;
  // The fallback has an inline flex display, so do not rely on hidden alone.
  fallback.style.display=ready?'none':'flex';readyCaption.hidden=!ready;safeCaption.hidden=ready;
 }
 image.addEventListener('load',update); image.addEventListener('error',update);
 const dispose=()=>{if(disposed)return;disposed=true;image.removeEventListener('load',update);image.removeEventListener('error',update);
  if(bindings.get(panel)===dispose)bindings.delete(panel);};
 bindings.set(panel,dispose);update();
 return dispose;
}
