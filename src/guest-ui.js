import {guestGardenProjection,guestVisitProjection} from './guest-friend-story.js';
import {GUEST_HOMES,GUEST_HOUSE_KEYS} from './guest-friend-story-data.js';
import {guestMoment} from './guest-moment.js';
import {guestSprite} from './friend-sprites.js';
import {gardenById} from './data/gardens.js';
import {SPRITE_CONTACT} from './habitat-layout.js';

const art=new URL('../game-art/',import.meta.url).href;
const escapeName=name=>String(name).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function person(w,id,key){
 const name=w.birds.find(b=>b.id===id)?.name||'うちの子';
 const names=key==='finches'?['きび','あわ']:['エド'];
 return `${names.includes(name)?'文鳥の ':''}<bdi>${escapeName(name)}</bdi>`;
}
const line=text=>`<p style="margin:0;font-size:1rem;line-height:1.55;text-align:left">${text}</p>`;
const grid='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px';
function button(key,action,text,fields='',color='var(--play-yellow,#f7e3b1)'){
 return `<button type="button" data-guest-key="${key}" data-guest-action="${action}" ${fields} style="min-width:44px;min-height:46px;width:100%;padding:7px 5px;white-space:normal;overflow-wrap:anywhere;line-height:1.4;font-size:1rem;font-weight:700;color:#513f33;background:${color};border:1px solid #61432826;border-radius:18px;box-shadow:none">${text}</button>`;
}

// Every cue has a visual equivalent, including when sound and motion are off.
function cueSign(play,choice){
 const together=choice==='play'||choice==='together';
 const pinwheel=play==='windmill-observation',stalk=play==='stalk-observation';
 const sign=pinwheel?`<path d="M24 25v47" stroke="#8c5931" stroke-width="4"/>${['#d96550','#e9a934','#648e87','#4e798d'].map((c,i)=>`<g transform="rotate(${i*90} 24 25)"><path fill="${c}" d="M24 25L4 6h20q14 7 0 19Z"/><path fill="#fff" opacity=".52" d="M24 25L4 6q11 1 20 19Z"/></g>`).join('')}<circle cx="24" cy="25" r="4" fill="#ffefab"/>`:
  stalk?`<path d="M30 74Q28 49 20 6M28 61Q23 45 5 43Q16 60 28 61M28 52Q33 37 45 34Q39 50 28 52" fill="#7c9344" stroke="#637846" stroke-width="2"/><g fill="#eac260" stroke="#a77736" transform="rotate(-10 21 27)">${[0,1,2,3].map(i=>`<path d="M21 ${43-8*i}q-10 -2 -10 -12q10 1 10 12q10 -2 10 -12q-10 1 -10 12"/>`).join('')}<ellipse cx="21" cy="10" rx="3" ry="7"/></g>`:
  '<path fill="#965033" d="M11 19L38 12V42c0 9-16 12-16 3q0-7 12-7V23l-19 5v21c0 9-16 12-16 3q0-7 12-7Z"/>';
 // Keep a cautious bird's chosen distance. Change only the shared object.
 let shown=sign;
 if(pinwheel&&together)shown+='<circle cx="18" cy="12" r="4.5" fill="#fff" stroke="#593b26" stroke-width="2"/>';
 else if(stalk&&together)shown=`<g transform="translate(48 0) scale(-1 1)">${sign}</g>`;
 else if(!pinwheel&&!stalk&&choice==='watch')shown='<path fill="#965033" d="M24 13q17 5 16 21l-12-6v21c0 12-21 13-21 3q0-10 17-9Z"/>';
 return `<svg viewBox="0 0 48 72" width="48" height="72" style="position:absolute;left:${pinwheel||play==='whistle-echo'?39:54}%;bottom:26%;width:12%;height:auto;filter:drop-shadow(0 0 2px #fff)">${shown}</svg>`;
}

// Keep toes together on the foreground perch. The .79 anchor on Ed's
// side view leaves the rest of his tail below it without clipping.
function stage(home,visit,resident,play,moment,offeredCue=null){
 const pair=home.id==='finches',actors=moment?.actors;
 const bg=visit?art+'friend-cages/cage-'+(pair?'05':'06')+'-v1.webp':
  new URL('../'+gardenById(home.gardenId).background.src,import.meta.url).href;
 const x=actors?.find(a=>a.role==='resident')?.foot.x??(pair?289:77);
 const sprites=home.hostIds.map(id=>{
  const actor=actors?.find(a=>a.id===id);
  const pose=({awa:offeredCue==='swaying-stalks'?'watch':'idle',kibi:offeredCue==='little-song'?'tap':'listen','edo-cockatiel':play==='whistle-echo'?'crest-up':'crest-relaxed'})[id];
  const img=actor?.sprite||guestSprite(id,pose,{context:visit?'visit':'garden'});
  const left=actor?.foot.x??({awa:67,kibi:151,'edo-cockatiel':252})[id];
  return `<img data-guest-actor="${id}" src="${art}guest-friends/${img.file}" draggable="false" alt="${img.name}" width="${img.width}" height="${img.height}" style="position:absolute;display:block;left:${left/3.6}%;top:74%;width:${img.displayWidth390/3.6}%;height:auto;transform:translate(${-100*img.foot[0]}%,${-100*img.foot[1]}%);filter:drop-shadow(0 2px 1px #412b2038)">`;
 }).join('');
 return `<div aria-hidden="true" style="position:relative;aspect-ratio:360/145;isolation:isolate;overflow:hidden;border-radius:14px;background:#ede4d1;pointer-events:none">
  <div style="position:absolute;inset:-5px;background:url('${bg}') center ${visit?'55':'68'}%/cover;filter:blur(1.2px);opacity:.79"></div>
  <div style="position:absolute;top:73%;width:100%;height:9%;background:linear-gradient(#f3d39488,transparent 55%,#63351bbc),url('${art}furniture/natural-wood-v1.webp') center/cover,#b88552;box-shadow:0 4px 4px #472b2738"></div>
  ${cueSign(play,moment?.choice)}${sprites}
  <span style="position:absolute;display:block;left:${x/3.6}%;top:74%;width:17%;transform:translate(${-100*SPRITE_CONTACT.x}%,${-100*SPRITE_CONTACT.y}%);line-height:0">${resident||''}</span>
 </div>`;
}
function section(where,home,status,heading,html){
 return `<style>body:has([data-guest-sheet]) .game-scene-controls-toggle{display:none!important}
  .game-panel-overlay[data-scene=true]:has([data-guest-sheet])>.game-overlay-head{top:calc(6px + env(safe-area-inset-top,0px))!important;bottom:auto!important}
  .game-panel-overlay:has([data-guest-sheet]):not(:has(.finch-crow-notice,.game-raptor-notice,.finch-raptor-scale-scene,.finch-crow-scale-scene))>.game-panel{
   background:linear-gradient(#fff2d622,#52341040),url('${new URL('../'+gardenById(home.gardenId).background.src,import.meta.url).href}') center/cover,#e6d9bd;
  }
  .game-panel-overlay:has([data-guest-sheet]):not(:has(.finch-crow-notice,.game-raptor-notice,.finch-raptor-scale-scene,.finch-crow-scale-scene)) [data-encounter-slot]{display:none!important}
  .game-panel-overlay:has(.finch-crow-notice,.game-raptor-notice,.finch-raptor-scale-scene,.finch-crow-scale-scene) [data-guest-sheet]{display:none!important}
  </style><section data-guest-${where}="${home.id}" data-guest-stage="${status}" aria-label="${heading}" style="box-sizing:border-box;width:100%;max-width:440px;margin:0 auto;display:grid;grid-template-columns:minmax(0,1fr);gap:9px;overflow-wrap:anywhere;border-radius:20px;padding:12px;color:#513f33;background:#fffaf0">
  <h4 style="margin:0;color:#513f33;font-size:1.1rem;line-height:1.45;text-align:center">${heading}</h4>${html}</section>`;
}
const reactions={
 'little-song':['きびの 歌を きく','きび「ピッ、ピッ。さいごの ひとつ、いっしょに 歌う？」',GUEST_HOMES.finches.plays.find(p=>p.id==='song-echo').together],
 'swaying-stalks':['あわの そばへ','あわ「ほら、あの 麦のほ。右に ゆれたら、きびの 顔も 右！」','ゆれを まねる'],
 whistle:['口ぶえを きく','エド「ぼくの 口ぶえ、まねできる？　ピウ、ピウッ！」','口ぶえを まねる'],
 windmill:['風車の そばへ','エド「風車が とまったら、ぼくの 頭の 羽は どうなると 思う？」','風車と にらめっこ']
};
function result(moment,name){
 return moment?line(`${moment.observation} ${name}${moment.residentLine}`):'';
}

export function guestGardenHTML(w,s,ui,residentHTML,offer=null){
 const key=GUEST_HOUSE_KEYS.find(id=>GUEST_HOMES[id].gardenId===w.encounters.garden.id);
 const g=key&&guestGardenProjection(w,s,key,ui);
 if(!g)return '';
 const h=GUEST_HOMES[key],pair=key==='finches',name=person(w,g.birdId,key);
 // Only the host's verified arrival offer can steer the next cue; it is a
 // presentation of the host bird's own signal, not a resident's saved choice.
 const offered=g.stage==='invited'&&g.previous?.gardenVisit!==w.encounters.garden.visits[h.gardenId]&&
  g.cues.find(c=>c.id===offer?.cueId&&c.playId===offer?.playId&&c.speakerId===offer?.speakerId);
 const cue=offered||g.cues.find(c=>c.id===(g.previous||g.firstMeeting)?.cueId)||g.cues[0];
 const moment=guestMoment(w,s,key,ui,'garden');
 let body=stage(h,false,residentHTML,cue.playId,moment,offered?.id);
 if(g.stage==='new'){
  body+=line(pair?'麦のほが ゆれるたび、ピッ。歌っているのは 十姉妹の きび。となりで 耳を すましているのは あわだよ。':
   '風が やんでも、ピウ、ピウッ。風車の うしろから、オカメインコの エドが 顔を 出したよ。');
  body+=`<div style="${grid}">${g.cues.map(c=>button(key,'meet',reactions[c.id][0],`data-guest-cue="${c.id}"`)).join('')}</div>`;
 }else if(g.previous?.gardenVisit!==w.encounters.garden.visits[h.gardenId]){
  body+=offered?`<p data-guest-recall-offer="${cue.id}" style="margin:0;font-size:1rem;line-height:1.55;text-align:left">${escapeName(offer.prompt)}</p>`:
   line(g.stage==='met'?reactions[cue.id][1]:`「${name}、また 会えたね！」`);
  const reply=(id,text,color)=>button(key,'garden-play',text,`data-guest-cue="${cue.id}" data-guest-choice="${id}"`,color);
  body+=reply('play',reactions[cue.id][2])+`<div style="${grid}">${reply('chat','おはなしする','#f7d4c5')}${reply('watch',h.plays.find(p=>p.id===cue.playId).watch,'#e2ecdf')}</div>`;
  // Only on a later outing. Keep the first invitation and the last home visit.
  if(g.previous){
   const other=g.cues.find(c=>c.id!==cue.id);
   const watch={'little-song':'きびの 歌を きく','swaying-stalks':'あわと 麦のほを みる',whistle:'エドの 口ぶえを きく',windmill:'エドと 風車を みる'};
   body+=button(key,'garden-play',watch[other.id],`data-guest-cue="${other.id}" data-guest-choice="watch"`,'#e2ecdf');
  }
 }else{
  const returning=s.homes[key].find(b=>b.birdId===g.birdId)?.invitation?.gardenVisit!==g.previous.gardenVisit;
  body+=result(moment,name);
  if(returning)body+=line(pair?'きびと あわ「うちでも また あそぼうね」':'エド「また うちに おいでよ」');
  else body+=line(pair?`あわ「${name}、今度は うちに おいでよ」<br>きび「三羽で 並べる 枝が あるんだ！」`:
   `エド「${name}、うちに おいでよ。窓ぎわに 小さな 風車が あるんだ」`);
  body+=line('あとでも「友達のおうち」から 会えるよ。')+button(key,'garden-return','友達のおうちを えらぶ');
 }
 return section('garden',h,g.stage,gardenById(h.gardenId).name+'の '+(pair?'きびと あわ':'エド'),body);
}

// Only recall what the last saved choice proves, including for a quiet companion.
const welcomeBack={
 'song-echo':{together:'この前の 歌、さいごの ピッを もう一度 やってみる？',watch:'この前みたいに、ここで 歌を きく？'},
 'stalk-observation':{together:'麦のほ、きょうは どっちに ゆれるかな？',watch:'この前 いっしょに 見た 麦のほ、また ゆれてるよ。'},
 'whistle-echo':{together:'ピウ、ピウッ。この前の あいず、もう一度 やってみる？',watch:'ここ、口ぶえが よく きこえるよ。また となりに すわる？'},
 'windmill-observation':{together:'この前の 風車、きょうは どの 色が 上かな？',watch:'この前 風車を ながめた 窓ぎわ、あいてるよ。'}
};
export function guestVisitHTML(w,s,ui,residentHTML){
 const v=guestVisitProjection(w,s,ui);
 if(!v)return '';
 const h=GUEST_HOMES[v.key],name=person(w,v.birdId,v.key);
 let body='';
 if(v.status==='return-required'){
  body=line('きょうは ここまで。また 遊びに 来てね。');
 }else{
  const play=v.suggestedPlayId,moment=guestMoment(w,s,v.key,ui,'visit');
  body=stage(h,true,residentHTML,play,moment);
  if(v.status==='spent'){
   body+=result(moment,name)+line(v.key==='finches'?'きびと あわ「また ここに すわってね！」':
     play==='whistle-echo'?'エド「つぎも この 口ぶえで むかえるね！」':'エド「風が なくても、いつでも おいでよ！」');
  }else{
   body+=line(v.previous?`「${name}、おかえり！　${welcomeBack[play][v.previous.choice]}」`:
    `「いらっしゃい、${name}！　${v.key==='finches'?'ここ、あけて おいたよ。':'ここから 風車が よく 見えるよ。'}」`);
   body+=[...v.plays].sort((a,b)=>Number(b.id===play)-Number(a.id===play)).map(p=>{
    const act=(choice,label,color)=>button(v.key,'home-play',label,`data-guest-play="${p.id}" data-guest-choice="${choice}"`,color);
    return `<div style="${grid}">${act('together',p.together)}${act('watch',p.watch,'#e2ecdf')}</div>`;
   }).join('');
  }
 }
 body+=button(v.key,'return','おうちに 帰る','','#fffdf8');
 return section('visit',h,v.status,h.title,body);
}

// Let a failed image leave a readable perch, without affecting the visit.
export function bindGuestArtFallbacks(panel){
 for(const image of panel.querySelectorAll('img[data-guest-actor],img[data-guest-diary-art]')){
  const fallback=()=>{
   if(!image.parentNode)return;
   if(image.hasAttribute('data-guest-diary-art')){
    image.hidden=true;image.style.display='none';return;
   }
   const scene=image.parentElement;
   // Missing portraits use their own row below the vignette. Enlarged
   // names must never cover the other bird, the resident or the topic icon.
   let names=scene.nextElementSibling;
   if(!names?.hasAttribute('data-guest-fallback-row')){
    names=image.ownerDocument.createElement('div');
    names.setAttribute('data-guest-fallback-row','');
    names.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;justify-items:center;align-items:center';
    // Keep finch names under the left part of the perch, not under the
    // resident on the right. Edo is on the right, with the resident left.
    if(image.dataset.guestActor!=='edo-cockatiel')names.style.gridTemplateColumns='repeat(2,minmax(0,1fr)) 38%';
    scene.after(names);
   }
   const label=image.ownerDocument.createElement('span');
   label.dataset.guestLabel=image.dataset.guestActor;
   label.textContent=image.alt;
   label.style.cssText='box-sizing:border-box;max-width:100%;text-align:center;overflow-wrap:anywhere;background:#fffbeb;color:#512d21;padding:.12em .24em;border-radius:6px;font-weight:bold;font-size:.9rem';
   // Use the same left/right arrangement regardless of image failure order.
   label.style.gridColumn=parseFloat(image.style.left)<30?'1':'2';
   label.style.gridRow='1';
   names.append(label);
   image.remove();
  };
  image.addEventListener('error',fallback,{once:true});
  if(image.complete&&!image.naturalWidth)fallback();
 }
}
