import {gardenStoryArt,storyRewardNote,storyFriendPicker} from './garden-story-art-ui.js';
import {pausedEventMessage} from './garden-event-status-ui.js';
import {gardenById} from './data/gardens.js';
import {GARDEN_REGULARS} from './garden-friends.js';
import {expeditionStatus,expeditionObservation,expeditionObservations,familyDiscoveryMemory} from './garden-expedition.js';
import {renderGardenBirdSprite} from './garden-bird-motion.js';
import {lifeStatus} from './life-care.js';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const title='<ruby>鳥<rt>とり</rt></ruby>たちの<ruby>小<rt>ちい</rt></ruby>さな<ruby>探検<rt>たんけん</rt></ruby>';
export const EXPEDITION_PATH_LABELS=Object.freeze({brook:'みずべの ほとり',grove:'こかげの こみち',flower:'はなの まわり'});
const hints={brook:'ひかりや おとの かけらを さがそう',grove:'かげと かたちを たどってみよう',flower:'いろと かおりの おたよりを みつけよう'};
const favorites={chat:'おはなしが すき',watch:'よく みるのが すき',play:'あそぶのが すき'};
const bird=id=>GARDEN_REGULARS.find(r=>r.id===id);
const art=()=>'<svg class="leaf-gift-art expedition-art" viewBox="0 0 96 96" aria-hidden="true" focusable="false"><path d="M14 20 37 13 61 21 82 14V74L60 82 36 74 14 82Z" fill="#f2e5bd" stroke="#807454" stroke-width="2"/><path d="M37 14v60M61 22v59" stroke="#c5b98b" fill="none"/><path d="M23 63Q67 66 69 31" stroke="#759078" stroke-width="3" stroke-dasharray="4 5" fill="none"/><circle cx="69" cy="30" r="6" fill="#b77f55"/></svg>';
const eventIcon=(base)=>`<img class="leaf-gift-art garden-botanical-icon" data-event-icon="06-compass" src="${esc(base)}game-art/event-icons/botanical-compass-v1.png" width="192" height="192" alt="" aria-hidden="true" draggable="false" decoding="async">`;
const portrait=(b,base,right=false)=>b?`<figure class="leaf-gift-bird ${right?'leaf-gift-right':'leaf-gift-left'}"><img src="${esc(base)}game-art/${['white','sakura','silver','cinnamon'].includes(b.appearance?.color)?b.appearance.color:'white'}.webp" width="1160" height="1359" alt="" draggable="false"><figcaption>${esc(b.name)}</figcaption></figure>`:'';
const scene=(e,base,keepsake=false)=>gardenStoryArt('expedition',{base,actors:e.actorIds.map(bird),keepsake:keepsake?expeditionKeepsakeArt(e,base):''});
export function expeditionNarrative(entry){
 if(!entry)return '';
 const a=bird(entry.actorIds[0]),b=bird(entry.actorIds[1]);
 const first={chat:'「なにが あるかな？」と、はなしながら みちを えらんだ。',watch:'ちいさな ちがいに きづいて、そっと たちどまった。',play:'ぴょん、と はずんで、みんなの あしどりを かるくした。'};
 const second={chat:'その はっけんに なまえを つけて、ふたりの おはなしにした。',watch:'そばで じっくり みると、ひとりでは みえなかった もようが あった。',play:'みつけた かたちを まねして あそぶと、ふたりとも にっこり。'};
 const place={brook:'みずには はいらず、あんぜんな ほとりから ながめよう。',grove:'いつもの こかげも、ともだちとなら ちがって みえる。',flower:'はなを つまずに、そばから そっと ながめよう。'};
 const memory=entry.leafMemory==='deliver'?'あの はっぱを いっしょに とどけたことを おもいだして、こんども ふたりで はっけんを わけあった。':entry.leafMemory==='display'?'あの はっぱを かざったときのように、あわてず まわりを みてみた。しずかな はっけんが あった。':'';
 return `<p>${place[entry.path]||''}</p><p>${esc(a?.name||'ともだち')}は、${first[a?.favorite]||first.watch}</p><p>${esc(b?.name||'ともだち')}は、${second[b?.favorite]||second.chat}</p>${approachNarrative(entry)}${memory?`<p class="expedition-leaf-memory">${memory}</p>`:''}`;
}
const discoveries={
 brook:{'chat-chat':['せせらぎの うたカード','ふたりの おしゃべりが みずの おとと かさなって、みじかい うたが できた。'],'chat-play':['しずくの リズムカード','こえと あしぶみを あわせると、みずべの リズムに なった。'],'chat-watch':['なみの おはなしカード','まるい なみが ひろがるところを、ふたりの おはなしに した。'],'play-play':['はねる ひかりの スケッチ','ひかりを おいかける ふたりの ポーズを、おもいでの えに した。'],'play-watch':['ゆれる もようの スケッチ','ゆれる ひかりを よく みてから、その かたちを まねして あそんだ。'],'watch-watch':['みずの かがみの スケッチ','しずかに ならんで みると、みずに うつる ふたりを みつけた。']},
 grove:{'chat-chat':['こかげの おはなしカード','こかげで かわした おはなしが、ふたりだけの ちいさな ものがたりに なった。'],'chat-play':['こだまの リズムカード','よびかけと あしおとが、ふたりだけの あいずに なった。'],'chat-watch':['はっぱの ちずカード','はっぱの すじを みながら、ふたりで たんけんの ちずを かいた。'],'play-play':['かげあそびの スケッチ','ふたりで ちがう ポーズを して、ならんだ かげを えに した。'],'play-watch':['こもれびの パズルカード','ひかりと かげの すきまを みつけて、かたちあてで あそんだ。'],'watch-watch':['こけの もようの スケッチ','ちいさな もようを ふたりで みつけて、そっと えに のこした。']},
 flower:{'chat-chat':['はなの おたよりカード','はなの いろに ことばを そえて、ともだちへの おたよりを つくった。'],'chat-play':['はなかぜの うたカード','はなの ゆれに あわせた あそびに、みじかい うたを つけた。'],'chat-watch':['いろの おはなしカード','よく みると ちがう はなの いろに、ふたりで なまえを つけた。'],'play-play':['はなまねの スケッチ','はなの ゆれを まねした ふたりの ポーズを、えに した。'],'play-watch':['はなびらの かたちカード','おちている はなびらの かたちを みつけて、かたちあてで あそんだ。'],'watch-watch':['ちいさな いろずかん','ふたりで しずかに くらべた はなの いろを、ちいさな ずかんに した。']}
};
export function expeditionDiscovery(entry){const combo=entry.discovery.slice(entry.path.length+1);return discoveries[entry.path]?.[combo]||['ふたりの おもいで','ふたりで みつけた ちいさな はっけんを、えに のこした。'];}
const approachStories={
 brook:{listen:'みずの「ぽちゃん」と、こいしの「ころん」。ふたりで おとを まねしたら、みずべの ちいさな うたを みつけた。',look:'きらりと ひかった ところを、ふたりで よく みた。まるい なみの なかに、もうひとつの そらが あった。'},
 grove:{listen:'さらさら、かさこそ。ふたりで みみを すますと、かぜが はっぱを めくる おとが きこえた。',look:'こもれびを ふたりで たどると、はっぱの すきまに ちいさな ハートの かげが あった。'},
 flower:{listen:'そよそよと ゆれる はなに あわせて、ふたりで ちいさく はなうた。かぜの テンポを みつけた。',look:'はなを つまずに、ふたりで いろを くらべた。にている はなにも、すこしずつ ちがう もようが あった。'}
};
function approachNarrative(e){return ['listen','look'].includes(e.approach)?`<p class="expedition-choice-memory"><strong>${e.approach==='listen'?'みみを すませたら':'よく みてみたら'}</strong><br>${approachStories[e.path][e.approach]}</p>`:'';}
function trailConversation(e){
 const a=bird(e.actorIds[0]),b=bird(e.actorIds[1]);
 const questions={brook:'「あれ？ みずの そばで、なにか きらっと したよ」',grove:'「あれ？ はっぱの むこうに、ちいさな かげが あるよ」',flower:'「あれ？ はなが ゆれるたびに、いろが かわって みえるよ」'};
 const replies={chat:'「いっしょに しらべよう。なにが みつかるかな？」',watch:'「あわてずに みてみよう。ちいさな ひみつが ありそう」',play:'「おもしろそう！ おとや かたちを まねしてみようよ」'};
 return `<div class="expedition-conversation"><p><strong>${esc(a?.name||'ともだち')}</strong>${questions[e.path]}</p><p><strong>${esc(b?.name||'ともだち')}</strong>${replies[b?.favorite]||replies.watch}</p></div><p class="expedition-question">ふたりと いっしょに、どうやって しらべる？</p><div class="leaf-gift-choices"><button type="button" data-expedition-choice="listen">みみを すます<small>おとと リズムを みつけよう</small></button><button type="button" data-expedition-choice="look">じっくり みる<small>いろと かたちを みつけよう</small></button><button type="button" data-expedition-later>つづきは あとで</button></div><p class="leaf-gift-note">どちらも せいかい。おれいは おなじだよ。</p>`;
}
// Picture the actual clue, including a visible rhythm for muted play.
const observationPictures={
 brook:{listen:['ぽちゃん・ころん・ぽちゃん','<circle cx="25" cy="25" r="12"/><circle cx="65" cy="25" r="5"/><circle cx="105" cy="25" r="12"/>'],look:['まるい なみと そら','<ellipse cx="65" cy="25" rx="48" ry="18" fill="#bfdde3"/><ellipse cx="65" cy="25" rx="34" ry="12"/><ellipse cx="65" cy="25" rx="18" ry="6"/><path d="M29 25h72" stroke="#fffdf6" stroke-width="3"/>']},
 grove:{listen:['さらさら・かさこそ・さらさら','<path d="M12 37Q12 9 38 9Q38 37 12 37ZM51 32Q52 15 69 15Q68 32 51 32ZM82 37Q82 9 108 9Q108 37 82 37Z" fill="#8aa77e"/><path d="m12 37 26-28m13 23 18-17m13 22 26-28"/>'],look:['ハートの かげ','<path d="M65 42 29 18Q23 2 42 4Q54 3 65 16Q76 3 88 4Q107 2 101 18Z" fill="#d5b78a"/><path d="M65 42 65 16" stroke="#fffdf6" stroke-width="2"/>']},
 flower:{listen:['そよ・そよ・ふわり','<path d="M10 25q12-15 24 0m14 0q12-15 24 0m12 5q15-27 36 0" stroke="#a47984"/><circle cx="22" cy="25" r="4" fill="#edc6ca"/><circle cx="60" cy="25" r="4" fill="#edc6ca"/><circle cx="102" cy="30" r="7" fill="#edc6ca"/>'],look:['ちがう はなびらの もよう','<g fill="#edc6ca"><ellipse cx="31" cy="25" rx="17" ry="11" transform="rotate(-35 31 25)"/><ellipse cx="98" cy="25" rx="13" ry="17" transform="rotate(25 98 25)"/></g><path d="m20 31 23-12m46-5 17 21" stroke="#a47984"/><path d="m59 25 12 0" stroke="#aaa28c" stroke-dasharray="2 4"/>']}
};
function observationStamp(e,wide=false,inline=false){
 const picture=observationPictures[e.path]?.[e.approach],label=expeditionObservation(e);
 if(!picture||!label)return '';
 return `<span class="expedition-observation" data-expedition-observation="${e.approach}"${inline?' style="position:static;display:grid;grid-template-columns:62px minmax(0,1fr);align-items:center;gap:.4rem;transform:none"':wide?' style="left:18%;right:18%"':''}><svg viewBox="0 0 130 50" aria-hidden="true" focusable="false" fill="none" stroke="#567d71" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${picture[1]}</svg><span>${picture[0]}</span></span>`;
}
// A short observation in the remembered landscape with the household bird.
export function renderMemoryGarden(view,{base,portrait}){
 const {path,choice,bird,known,friend,exchange}=view;
 const nearby={
  brook:{listen:'きしべに みずが あたっている。',look:'きしべで みずが ゆれている。'},
  grove:{listen:'かぜが はっぱを ゆらしている。',look:'はっぱの あいだから ひかりが さす。'},
  flower:{listen:'はなの あいだを かぜが とおる。',look:'はなが ゆれるたびに いろが かわる。'}
 };
 const pick=(value,label)=>`<button id="game-memory-${value}" type="button" data-game-memory-observe="${value}" aria-pressed="${choice===value}">${label}</button>`;
 const picture=known?observationStamp({path,approach:choice},true):'';
 const firstButton=(side,name)=>`<button id="game-memory-first-${side}" type="button" data-game-memory-first="${side}" data-memory-friend="${esc(friend.id)}" aria-pressed="${exchange?.[0].id===(side==='home'?bird.id:friend.id)}">${bird.name===friend.name?(side==='home'?'うちの ':'にわの '):''}${esc(name)}から</button>`;
 const options=friend?`<div class="game-small"><strong id="game-memory-first-label">あいずは どちらから？</strong><div class="game-talk-choices" role="group" aria-labelledby="game-memory-first-label">${firstButton('home',bird.name)}${firstButton('friend',friend.name)}</div></div>`:'';
 const observation=choice?`<div role="status" class="game-small"><strong>${esc(known||nearby[path][choice])}</strong>${exchange?exchange.map((move,i)=>`<p data-memory-move="${esc(move.id)}"><strong>${i?'おへんじ':'さいしょ'}　${esc(move.name)}</strong><br>${esc(move.line)}</p>`).join(''):`<br>${esc(bird.name)}は、${esc(view.line)}`}</div>`:'';
 const homePose=exchange?.find(move=>move.id===bird.id)?.pose||view.pose;
 const guest=exchange?`<span class="keepsake-bird keepsake-bird-1" data-memory-portrait="${esc(friend.id)}" aria-hidden="true">${portrait({color:friend.appearance.color,stage:'adult'},exchange.find(move=>move.id===friend.id).pose)}</span>`:'';
 return `<header class="game-sheet-heading"><div><h2 id="game-sheet-title" tabindex="-1">${esc(EXPEDITION_PATH_LABELS[path])}</h2><p>${esc(gardenById(view.gardenId)?.name)} · ${esc(bird.name)}と</p></div><button id="game-memory-back" type="button" data-game-memory-back>おへやに もどる</button></header><section aria-label="おもいでの にわ" data-home-memory-garden="${esc(view.gardenId)}" data-memory-path="${path}"><div class="game-talk-choices">${pick('look','じっくり みる')}${pick('listen','耳を すます')}</div>${options}${observation}<div class="expedition-keepsake"><div class="expedition-keepsake-art" data-keepsake-place="${path}"><img class="keepsake-paper" src="${esc(base)}game-art/keepsakes/${path}.webp" width="960" height="960" alt="" draggable="false"><span class="keepsake-bird" data-memory-portrait="${esc(bird.id)}" aria-hidden="true">${portrait(bird,homePose)}</span>${guest}${picture}<span class="keepsake-lettering"><span class="keepsake-title">${esc(known||view.remembered)}</span></span></div></div></section>`;
}

/** Art is a pure projection of the original participants; no save/reward changes. */
export function expeditionKeepsakeArt(e,base='/buncho-ureshi/'){
 const path=['brook','grove','flower'].includes(e.path)?e.path:'grove';
 const name=expeditionDiscovery(e)[0],artTitle=name.replace(/(?:の)? スケッチ$|カード$/,'').trim();
 const actors=(e.actorIds||[]).map(bird).filter(Boolean);
 const pair=e.discovery.slice(path.length+1);
 const pose={'chat-chat':'conversation','chat-play':'rhythm','chat-watch':'discovery','play-play':'play','play-watch':'wonder','watch-watch':'quiet'}[pair]||'quiet';
 const portraits=actors.map((b,i)=>{
  const color=['white','sakura','silver','cinnamon'].includes(b.appearance?.color)?b.appearance.color:'white';
  const src=`${esc(base)}game-art/${color}.webp`;
  return `<span class="keepsake-bird keepsake-bird-${i}" data-keepsake-actor="${esc(b.id)}" data-keepsake-color="${color}"><img src="${src}" alt="" width="1160" height="1359" loading="lazy" draggable="false">${path==='brook'?`<img class="keepsake-reflection" src="${src}" alt="" width="1160" height="1359" loading="lazy" draggable="false">`:''}</span>`;
 }).join('');
 return `<div class="expedition-keepsake-art" data-expedition-art="${esc(e.discovery)}" data-keepsake-place="${path}" data-keepsake-pose="${pose}"${expeditionObservation(e)?` data-keepsake-approach="${e.approach}"`:''} role="img" aria-label="${esc(name)}の え${expeditionObservation(e)?'。'+esc(expeditionObservation(e))+'。'+esc(observationPictures[e.path][e.approach][0]):''}${actors.length?'。'+actors.map(b=>esc(b.name)).join(' と '):''}"><img class="keepsake-paper" src="${esc(base)}game-art/keepsakes/${path}.webp" width="960" height="960" alt="" loading="lazy" draggable="false"><span class="keepsake-scene">${portraits}</span>${observationStamp(e)}<span class="keepsake-lettering"><span class="keepsake-title">${esc(artTitle)}</span><span class="keepsake-signature">${actors.map(b=>esc(b.name)).join(' と ')}${actors.length?' の おもいで':'ふたりの おもいで'}</span></span></div>`;
}
const discoveryLabel=e=>esc(expeditionDiscovery(e)[0]);
const result=(e,base)=>`<div class="expedition-discovery"><div class="expedition-keepsake">${expeditionKeepsakeArt(e,base)}</div><p><strong>ふたりの はっけん：${discoveryLabel(e)}</strong><br>${esc(expeditionDiscovery(e)[1])}</p></div>`;
const diaryButton=()=>'<button type="button" data-expedition-diary>にっきで おもいでを みる</button>';
const revisitChoices=(w,s)=>{
 const choices=(w.expedition?.entries||[]).filter(e=>e.completedTick!==null&&e.gardenId===w.encounters.garden.id&&!e.revisitApproach&&['listen','look'].includes(e.approach));
 if(!s.safe||!choices.length)return '';
 return `<div class="expedition-revisit"><p>もういちど たんけん</p><div class="leaf-gift-choices">${choices.map(e=>`<button type="button" data-expedition-revisit="${esc(e.id)}">${esc(EXPEDITION_PATH_LABELS[e.path])}で ${e.approach==='listen'?'こんどは よく みる':'こんどは みみを すます'}</button>`).join('')}</div></div>`;
};
function returnConversation(e){const a=bird(e.actorIds[0]),b=bird(e.actorIds[1]);return `<div class="expedition-conversation"><p><strong>${esc(a?.name||'ともだち')}</strong>「${e.approach==='listen'?'いっしょに きいた おと、わすれないよ':e.approach==='look'?'ふたりで みつけた もよう、すてきだったね':'いっしょに みつけられて、うれしいな'}」</p><p><strong>${esc(b?.name||'ともだち')}</strong>「にっきを ひらけば、また この おもいでに あえるね」</p></div>`;}
// These are scenes with the two birds from the saved outing. A native
// disclosure lets the player switch between them without touching the world.
function discoveryPlay(w,base){
 const groups=[];
 for(const entry of w.expedition.entries){
  if(entry.completedTick===null||entry.gardenId!==w.encounters.garden.id)continue;
  const observations=expeditionObservations(entry),actors=entry.actorIds.map(bird);
  if(!observations.length||actors.length!==2||actors.some(b=>!b))continue;
  const options=observations.map(({approach,label})=>{
   const listen=approach==='listen',favorite=listen?'play':'watch';
   const leader=actors.find(b=>b.favorite===favorite)||actors[listen?0:1];
   const partner=actors.find(b=>b!==leader);
   const pose=(b,frame)=>renderGardenBirdSprite(b.appearance.color,b.id,{base,pose:frame})
    .replace('data-garden-bird-id=', 'data-expedition-play-bird=')
    .replace('decoding="sync"', 'loading="lazy" decoding="async"');
   const poses=listen?['tilt','tilt']:['peck','rest'];
   const response=listen?'が こてん。'+partner.name+'も こてん。':'が ぐっと のぞく。'+partner.name+'は じっと 見ている。';
   const key=entry.id+'-'+approach;
   return `<details name="${esc(entry.id)}-play" data-garden-details="play-${esc(key)}" data-expedition-play="${approach}"><summary style="min-height:44px;padding:8px 4px;cursor:pointer">${esc(label)}${listen?'を まねる':'を ながめる'}</summary><div data-expedition-play-result="${approach}"><div style="display:flex;gap:12px;--garden-bird-width:58px" aria-hidden="true">${pose(leader,poses[0])}${pose(partner,poses[1])}</div><p>${esc(leader.name+response)}</p></div></details>`;
  });
  const names=actors.map(b=>b.name).join(' と ');
  groups.push(`<section data-expedition-play-path="${esc(entry.id)}"><p><strong>${EXPEDITION_PATH_LABELS[entry.path]}</strong><br>${esc(names)}の おもいで</p>${options.join('')}</section>`);
 }
 return groups.length?`<section aria-label="はっけんで あそぶ" data-expedition-play-area><h4>はっけんで あそぶ</h4>${groups.join('')}</section>`:'';
}
function revisitResult(entry,base){
 const view={...entry,approach:entry.revisitApproach};
 return `<div class="expedition-celebration" data-expedition-revisit-result="${esc(entry.id)}"><h4 tabindex="-1">${esc(expeditionObservation(view))}を みつけた！</h4>${scene(view,base)}${approachNarrative(view)}<div class="expedition-keepsake">${expeditionKeepsakeArt(view,base)}</div>${returnConversation(view)}</div><div class="leaf-gift-choices">${diaryButton()}<button type="button" data-expedition-next>たんけんに もどる</button></div>`;
}
// Actual attendees are fixed at entry, unlike preferences for a later visit.
export function gardenFamilyGuide(w,{blocked=false,selection=null}={}){
 const {garden,gardenFriends,active,raptor}=w.encounters;
 const attendees=gardenFriends?.attendees;
 if(blocked||!garden.open||!attendees||attendees.length<2||active||raptor?.active)return null;
 const entries=w.expedition?.entries||[];
 if(entries.some(entry=>entry.completedTick===null))return null;
 const local=entries.filter(entry=>entry.gardenId===garden.id&&expeditionObservations(entry).length);
 if(!local.length)return null;
 const resident=id=>{
  if(!attendees.includes(id))return null;
  const bird=w.birds.find(b=>b.id===id),health=lifeStatus(w,bird);
  return bird?.home==='resident'&&['adult','juvenile'].includes(bird.stage)&&!health?.death&&!health?.condition?bird:null;
 };
 let guide=null;
 const memories=[];
 const guidesByMemory=new Map();
 for(let i=w.journal.length-1;i>=0;i--){
  const event=w.journal[i],memory=familyDiscoveryMemory(event);
  if(!memory)continue;
  if(guide&&event.ids[0]!==guide.parent.id)continue;
  const parent=guide?.parent||resident(event.ids[0]);
  const child=guide?.child.id===event.ids[1]?guide.child:resident(event.ids[1]);
  if(!parent||!child||!child.parents.includes(parent.id))continue;
  if(!local.some(entry=>entry.path===memory.path&&entry.completedTick<=event.tick&&expeditionObservations(entry).some(o=>o.approach===memory.approach)))continue;
  const memoryKey=memory.path+':'+memory.approach;
  guide??={parent,child,memoryKey,memory,memories,key:JSON.stringify([w.worldId,garden.id,garden.visits[garden.id],parent.id,child.id])};
  if(!guidesByMemory.has(memoryKey))guidesByMemory.set(memoryKey,new Map());
  const known=guidesByMemory.get(memoryKey);
  if(known.has(child.id))continue;
  known.set(child.id,{child,memory,eventId:event.id});
  if(child.id===guide.child.id)memories.push({memoryKey,memory});
 }
 if(!guide)return null;
 const remembered=selection?.key===guide.key?memories.find(item=>item.memoryKey===selection.memoryKey):null;
 const memoryKey=remembered?.memoryKey??guide.memoryKey,known=guidesByMemory.get(memoryKey);
 const selected=(remembered&&known.get(selection.childId))||known.get(guide.child.id);
 const sounds=guidesByMemory.get(selected.memory.path+':listen');
 const sights=guidesByMemory.get(selected.memory.path+':look');
 let exchange=null;
 if(sounds&&sights)for(const sound of sounds.values()){
  const sight=[...sights.values()].find(item=>item.child.id!==sound.child.id);
  if(!sight)continue;
  const key=JSON.stringify([guide.key,selected.memory.path,sound.child.id,sound.eventId,sight.child.id,sight.eventId]);
  const order=selection?.exchange?.key===key&&['listen','look'].includes(selection.exchange.order)?selection.exchange.order:null;
  exchange={key,order,sound,sight};
  break;
 }
 return {...guide,...selected,memoryKey,candidates:[...known.values()],exchange};
}
const familyGuideGestures={
 explore:{short:'さきへ ぴょん',cue:'さきへ ぴょん。おやを ふりむいた。',pose:'right',follow:'子が さきへ。おやも となりに ならんだ。',stay:'子が そのばで みつけた ほうを むいた。おやも そちらを むいた。'},
 talk:{short:'おやに ピッ',cue:'おやに ピッと よびかけた。',pose:'left',follow:'子が ピッ。よばれた おやが そばに きた。',stay:'子が ピッ。おやも そのばで ピッと こたえた。'},
 rest:{short:'そっと たちどまる',cue:'おやの そばで そっと たちどまった。',pose:'rest',follow:'子が そっと ひとあし。ふたりで たちどまった。',stay:'子が そのばで ゆったり。おやも となりで おちついた。'}
};
const exchangeClues={
 brook:{listen:['こいしの そばで「ぽちゃん」。','おとが した ところに、そらを うつす 小さな わ。'],look:['大きな わの なかに、小さな わ。','小さな わが ひろがる とき、「ころん」と きこえた。']},
 grove:{listen:['風が はっぱを「かさこそ」。','ゆれた はっぱの すきまに、ハートの ひかり。'],look:['ハートの ひかりが ふっと ゆれた。','ひかりが ゆれた ほうから、はっぱの「さらさら」。']},
 flower:{listen:['はなの あいだを 風が「そよそよ」。','風で ゆれた はなびらに、ちがう もようが 見えた。'],look:['ちがう もようの はなびらが、いっしょに ゆれた。','ゆれに あわせて、風が「そよ、そよ、ふわり」。']}
};
const exchangeMoves={talk:'ピッと よびかけた。',explore:'ぽんと さきへ すすんだ。',rest:'そっと たちどまった。'};
function familyExchangeMarkup({key,order,sound,sight}){
 const sameName=sound.child.name.normalize('NFKC').replace(/\s+/g,'')===sight.child.name.normalize('NFKC').replace(/\s+/g,'');
 const label=({child})=>esc(child.name)+(sameName?'（番号 '+esc(child.id.slice(1))+'）':'');
 const options=[sound,sight].map(item=>{
  const {approach,observation}=item.memory;
  return `<button type="button" data-family-exchange-order="${approach}" aria-pressed="${order===approach}" style="min-height:48px;text-align:left;overflow-wrap:anywhere">${label(item)}と ${approach==='listen'?'きく':'みる'}<small>${esc(observation)}</small></button>`;
 }).join('');
 const path=sound.memory.path;
 const steps=order?(order==='listen'?[sound,sight]:[sight,sound]).map((item,i)=>{
  const title=i?'つぎ':'さいしょ',clue=exchangeClues[path][order][i],move=exchangeMoves[item.memory.actions[1]];
  return `<p data-family-exchange-bird="${esc(item.child.id)}"><strong>${title}　${label(item)}</strong><br>${move} ${clue}</p>`;
 }).join(''):'';
 return `<details data-garden-details="family-exchange" data-family-exchange-key="${esc(key)}"><summary style="min-height:44px;padding:.6rem 0;cursor:pointer">ふたりの はっけん</summary><div class="leaf-gift-choices" style="grid-template-columns:minmax(0,1fr)">${options}</div>${order?`<div class="expedition-choice-memory" data-family-exchange-result="${order}" role="status">${observationStamp({path,approach:order},false,true)}${steps}</div><div class="leaf-gift-choices"><button type="button" data-family-exchange-diary>おうちで まねっこ</button></div>`:''}</details>`;
}
const familyGuideDetails={
 brook:{listen:['すぐ そばで、みずが いしに ぽちゃん。','ここからは、ころん、ぽちゃんと おとが かさなる。'],look:['ちかくでは、いしの まわりに ちいさな わ。','ここからは、なみの むこうに そらが うつる。']},
 grove:{listen:['すぐ そばで、いちまいの はっぱが さらさら。','ここからは、あちこちで はっぱが かさこそ。'],look:['ちかくでは、かげの ふちが すこし ゆれる。','ここからは、かげが ハートの かたちに みえる。']},
 flower:{listen:['すぐ そばで、ひとつの はなが そよっ。','ここからは、はなから はなへ おとが つづく。'],look:['ちかくでは、はなびらに ほそい すじ。','ここからは、ちがう もようが ならんで みえる。']}
};
function familyGardenGuideMarkup(guide,choice,base){
 const {parent,child,memory,key,memoryKey,memories,candidates}=guide,listen=memory.approach==='listen';
 const observations=memories.length>1?`<div class="leaf-gift-choices" role="group" aria-label="どの おもいで？">${memories.map(item=>{
  const pressed=item.memoryKey===memoryKey;
  return `<button type="button" data-family-guide-memory="${esc(item.memoryKey)}" aria-pressed="${pressed}">${pressed?'<span aria-hidden="true">✓ </span>':''}${esc(item.memory.observation)}</button>`;
 }).join('')}</div>`:'';
 const button=(id,label)=>`<button type="button" data-family-guide-choice="${id}" aria-pressed="${id===choice}">${label}</button>`;
 const follow=choice==='follow';
 const portrait=(bird,pose,attribute)=>renderGardenBirdSprite(bird.color,bird.id,{base,pose,stage:bird.stage}).replace('data-garden-bird-id=',attribute+'=');
 const sprite=(bird,role,pose,left,top)=>`<span class="keepsake-bird" data-family-guide-role="${role}" style="left:${left}%;top:${top}%" aria-hidden="true">${portrait(bird,pose,'data-family-guide-bird')}</span>`;
 const childAction=memory.actions[1],gesture=familyGuideGestures[childAction];
 const name=observations?'':`<strong>${esc(memory.observation)}</strong><br>`;
 const comparable=b=>b.name.normalize('NFKC').replace(/\s+/g,'');
 const label=b=>esc(b.name)+(candidates.some(item=>item.child.id!==b.id&&comparable(item.child)===comparable(b))?'（番号 '+esc(b.id.slice(1))+'）':'');
 const options=candidates.length>1?`<div role="group" aria-label="あんないは だれ？">${name}<span>あんないは だれ？</span><div class="leaf-gift-choices" style="grid-template-columns:minmax(0,1fr)">${candidates.map(item=>{
  const hint=familyGuideGestures[item.memory.actions[1]],pressed=item.child.id===child.id;
  return `<button type="button" data-family-guide-child="${esc(item.child.id)}" aria-pressed="${pressed}" style="display:grid;grid-template-columns:28px minmax(0,1fr);align-items:center;gap:.45rem;text-align:left"><span aria-hidden="true">${portrait(item.child,hint.pose,'data-family-guide-candidate-bird')}</span><span>${pressed?'<span aria-hidden="true">✓ </span>':''}${label(item.child)}<small>${hint.short}</small></span></button>`;
 }).join('')}</div></div>`:'';
 const cue=options||`<p data-family-guide-cue="${childAction}" style="display:grid;grid-template-columns:36px minmax(0,1fr);align-items:center;gap:.45rem"><span aria-hidden="true">${portrait(child,gesture.pose,'data-family-guide-cue-bird')}</span><span>${name}${esc(child.name)}が ${gesture.cue}</span></p>`;
 const childPose=follow?(childAction==='talk'?'left':childAction==='rest'?'right':listen?'right':'peck'):childAction==='rest'?'rest':listen||childAction==='talk'?'left':'right';
 const parentPose=follow?'right':parent.personality.caution>parent.personality.curiosity?'rest':'tilt';
 const detail=familyGuideDetails[memory.path][memory.approach][follow?0:1];
 const scene=choice?`<div role="status" data-family-guide-result="${choice}"><p>${gesture[choice]} <span data-family-guide-detail>${detail}</span></p><div class="expedition-keepsake"><div class="expedition-keepsake-art" data-keepsake-place="${memory.path}"><img class="keepsake-paper" src="${esc(base)}game-art/keepsakes/${memory.path}.webp" width="960" height="960" alt="" loading="lazy" draggable="false">${sprite(parent,'parent',parentPose,follow?12:19,follow?17:9)}${sprite(child,'child',childPose,follow?57:46,9)}${observationStamp(memory,follow)}<span class="keepsake-lettering"><span class="keepsake-title">${esc(memory.observation)}</span></span></div></div></div>`:'';
 return `<section data-family-guide-key="${esc(key)}" data-family-guide-selected="${esc(memoryKey)}" data-family-guide-selected-child="${esc(child.id)}"><h4 tabindex="-1">${label(child)}が あんないするよ</h4>${observations}${cue}<div class="leaf-gift-choices">${button('follow','あとを ついていく')}${button('stay',listen?'ここで いっしょに きく':'ここで いっしょに みる')}</div>${scene}</section>`;
}
export function renderExpedition(w,{base='/buncho-ureshi/',celebrationId=null,familyGuide=null,guideChoice=null}={}){
 if(!w.encounters.garden.open)return '';
 const s=expeditionStatus(w),e=s.entry;
 const active=e&&e.completedTick===null;
 const revisited=w.expedition?.entries.find(entry=>entry.revisitApproach&&entry.gardenId===w.encounters.garden.id&&celebrationId===`${entry.id}:revisit`);
 const blocked=w.paused?'いまは おやすみちゅう。さいかいしたら つづきを みよう。':!s.safe?'いまは ほかの とりとの やりとりちゅう。おちついたら ここへ もどってね。':'';
 let body='';
 if(w.paused)body='<div data-expedition-unavailable>'+pausedEventMessage()+'</div>';
 else if(blocked)body=`<p data-expedition-unavailable>${blocked}</p>`;
 else if(revisited)body=revisitResult(revisited,base);
 else if(active&&e.gardenId!==w.encounters.garden.id)body=`<p>たんけんの つづきは「${esc(gardenById(e.gardenId)?.name||'もとの にわ')}」にあるよ。いつ もどっても だいじょうぶ。</p><button type="button" data-expedition-go-garden="${esc(e.gardenId)}">つづきの にわへ</button>`;
 else if(active&&e.approach===null)body=scene(e,base)+`<p class="expedition-step">たんけんちゅう · ${EXPEDITION_PATH_LABELS[e.path]}</p>`+trailConversation(e);
 else if(active)body=scene(e,base)+`<h4>${EXPEDITION_PATH_LABELS[e.path]}</h4>`+expeditionNarrative(e)+result(e,base)+`<p>この はっけんを にっきに のこそう。</p><div class="leaf-gift-choices"><button type="button" data-expedition-complete>おもいでを もちかえる</button>${expeditionObservation(e)?`<button type="button" data-expedition-choice="${e.approach==='listen'?'look':'listen'}">${e.approach==='listen'?'こんどは よく みる':'こんどは みみを すます'}</button>`:''}<button type="button" data-expedition-later>つづきは あとで</button></div>`;
 else if(e&&e.completedTick!==null&&e.id===celebrationId)body=`<div class="expedition-celebration" role="status"><p class="expedition-step">たんけんの おもいで</p><h4>いっしょに みつけたね！</h4>${scene(e,base)}${result(e,base)}${returnConversation(e)}<p class="leaf-gift-note">${e.goldAward} Gold を うけとりずみ。おもいでは にっきに のこったよ。</p></div><div class="leaf-gift-choices">${diaryButton()}<button type="button" data-expedition-next>${s.remaining.length?'べつの たんけんを みる':'にわへ もどる'}</button></div>`;
 else if(s.phase==='complete')body=`<p>みっつの たんけんが、おもいでに なったよ。ふたりで みつけたものは、にっきで いつでも よみかえせるよ。</p>${e?scene(e,base)+result(e,base):''}${diaryButton()}`;
 else if(s.known.length<2)body='<p>にわの ともだちと おはなししたり、あそんだりしてみよう。ふたりと こうりゅうしたら、たんけんに さそえるよ。</p><p class="leaf-gift-note">なかよしの てんすうは ひつようないよ。いそがなくて だいじょうぶ。</p>';
 else {
 const choose=i=>storyFriendPicker('expedition',i,s.known,{base});
 body=`${e?'<p>おもいでを にっきに のこしたよ。べつの みちも、すきなときに たのしもう。</p>'+diaryButton():''}<p>こうりゅうした ともだちを ふたり さそおう。すきなことが ちがうと、はっけんも かわるよ。</p><div class="expedition-invitations">${choose(0)}${choose(1)}</div><p>どこを たんけんする？</p><div class="leaf-gift-choices">${s.remaining.map(path=>`<button type="button" data-expedition-start="${path}">${EXPEDITION_PATH_LABELS[path]}<small>${hints[path]}</small></button>`).join('')}<button type="button" data-expedition-later>いまは みおくる</button></div>${storyRewardNote('どの みちも おれいは おなじ。ひとつの みちは いちどだけ、2 Gold と ふたりの なかよし +1。Gems は つかわないよ。まちじかんも ないよ。','expedition-reward')}`;
 }
 if(s.safe&&!active)body=discoveryPlay(w,base)+body;
 if(!revisited)body+=revisitChoices(w,s);
 if(!body.includes('data-story-scene='))body=gardenStoryArt('expedition',{base,actors:e?e.actorIds.map(bird):[]})+body;
 if(familyGuide)body=(familyGuide.exchange?familyExchangeMarkup(familyGuide.exchange):'')+familyGardenGuideMarkup(familyGuide,guideChoice,base)+body;
 return `<details name="garden-story" class="leaf-gift expedition-gift" data-garden-details="expedition" data-expedition-world="${esc(w.worldId)}" data-expedition-revision="${w.revision}"><summary aria-label="鳥たちの小さな探検をひらく" title="鳥たちの小さな探検">${eventIcon(base)}<span class="garden-story-label" aria-hidden="true">たんけん</span></summary><div class="leaf-gift-content"><header class="garden-story-header"><h3 class="garden-story-title">${title}</h3><button type="button" class="garden-story-close" data-garden-story-close aria-label="探検を閉じる"><span aria-hidden="true">×</span><span>とじる</span></button></header>${body}</div></details>`;
}
// Read only the completed, actually observed memory. No new reward or save fields.
export function expeditionStudioSeed(w,key){
 const [id,requested]=String(key||'').split(':');
 const source=w.expedition?.entries?.find(entry=>entry.id===id);
 const approach=requested||source?.approach,e=source&&{...source,approach};
 if(!e||!Number.isSafeInteger(e.completedTick)||e.completedTick<0||!expeditionObservation(e)||!Array.isArray(e.actorIds)||e.actorIds.length!==2||e.actorIds[0]===e.actorIds[1])return null;
 if(!expeditionObservations(source).some(x=>x.approach===approach))return null;
 const actors=e.actorIds.map(bird);
 if(actors.some(b=>!b))return null;
 const picture=observationPictures[e.path]?.[e.approach];
 if(!picture)return null;
 return {source:'game',event:'expedition',observation:e.path+':'+e.approach,title:picture[0],birds:actors.map(b=>({id:b.id,name:b.name,color:b.appearance.color,stage:'adult'}))};
}
export function diaryDiscovery(w,key){
 for(const entry of w.expedition?.entries||[]){
  if(entry.completedTick===null)continue;
  for(const observation of expeditionObservations(entry)){
   const recordedKey=observation.approach===entry.approach?entry.id:entry.id+':'+observation.approach;
   if(recordedKey===key)return {key,label:observation.label,choice:'discovery:'+key};
  }
 }
 return null;
}
export function renderExpeditionDiary(w,{base='/buncho-ureshi/',shareDiscovery=()=>'',playTogether=()=>''}={}){
 const entries=w.expedition?.entries||[];if(!entries.length)return '';
 return `<section class="leaf-gift leaf-gift-diary expedition-diary"><h3>${title}</h3><ol>${entries.map(e=>`<li><h4>${EXPEDITION_PATH_LABELS[e.path]}</h4>${e.completedTick!==null?playTogether(e.id):''}<p>${e.actorIds.map(id=>esc(bird(id)?.name||'ともだち')).join(' と ')}</p>${e.approach===null?'<p>ふたりで みちの ひみつを さがしているよ。はっけんは、つづきを たのしんでから。</p>':expeditionObservations(e).map(o=>{const view={...e,approach:o.approach},key=o.approach===e.approach?e.id:e.id+':'+o.approach;return `<div data-expedition-diary-observation="${o.approach}">${expeditionNarrative(view)}${result(view,base)}${e.completedTick!==null?shareDiscovery(key):''}${expeditionStudioSeed(w,key)?`<button type="button" data-game-expedition-art="${esc(key)}">${esc(o.label)}を こうぼうで えにする</button>`:''}</div>`}).join('')}${e.completedTick===null?`<p>つづきは いつでも だいじょうぶ。</p><button type="button" data-expedition-go-garden="${esc(e.gardenId)}" data-expedition-world="${esc(w.worldId)}">たんけんの にわへ</button>`:`<p class="leaf-gift-note">おもいでを もちかえったよ。${e.goldAward} Gold を うけとりずみ。おれいは いちどだけだよ。</p>`}</li>`).join('')}</ol></section>`;
}
