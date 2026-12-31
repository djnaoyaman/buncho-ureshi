import {companionReady,companionClues,companionGardenReply,companionGladeCanObserve,companionGardenObservation,companionWaterReply,companionWaterScenes,parentWaterAnswers,parentWaterReplies,storedCompanionWaterMemory,storedCompanionMemory} from './garden-companion-memory.js';
import {renderFriendshipMovieCard} from './collection-ending-player.js';
import {actorTerrainFor} from './data/garden-actor-terrain.js';
import {allBirds} from './world-birds.js';
import {terrainFor} from './garden-terrain-plan.js';
import {renderShowcase} from './garden-showcase-ui.js';
import {renderExpedition} from './garden-expedition-ui.js';
import {leafFriendRecollection} from './garden-friends.js';
import {renderLeafGift,renderLeafKeepsake} from './garden-leaf-event-ui.js';
import {encounterBodyArt} from './encounter-body-art.js';
import {renderGardenFriendCards} from './garden-friend-cards.js';
import {renderGardenAboutBooklet} from './garden-about-booklet.js';
import {renderCompanionSettings} from './garden-companion-ui.js';
import {raptorScene,raptorTarget} from './garden-raptors.js';
import {renderRaptorScene} from './garden-raptor-ui.js';
import {getProtagonistBird} from './protagonist.js';
import {isAlive} from './life-care.js';
import {crowScene} from './garden-crows.js';
import {renderCrowNotice,renderCrowScene} from './garden-crow-ui.js';
import {trailTerrainFor} from './data/garden-trail-terrain.js';
import {renderGardenBirdSprite} from './garden-bird-motion.js';
/** Render-only notebook / event surfaces. Caller owns atomic actions and focus lifecycle. */
import { encounterSystem,FRIENDSHIP_RULES,cageVisitorCount,getGardenVisitingBird,getGardenEncounterAvailability } from './encounters.js';
import {GARDENS,gardenById,gardenFriendRoster,gardenCompanionRoster} from './data/gardens.js';
import {PUBLISHED_JAVA_BASELINE} from './data/encounter-catalog.js';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const asset=(base,path)=>typeof path==='string'&&(/^(?:game-art\/finches\/[A-Za-z0-9/_-]+(?:\.(?:screen|thumb))?\.(png|webp|jpe?g)|game-art\/sakura\.webp)$/.test(path))&&!path.includes('..')?esc(base+path):'';
const link=url=>typeof url==='string'&&/^https:\/\/[^\s<>"']+$/.test(url)?esc(url):'';
const delivery=(path,thumbnail=false)=>/^game-art\/finches\/[a-z0-9_-]+\.png$/.test(path)?path.replace(/\.png$/,thumbnail?'.thumb.webp':'.screen.webp'):path;
const mediaStatus='<span class="finch-media-status" aria-hidden="true"><span class="finch-loading-bird">♪</span><span data-media-label>読み込み中…</span></span>';
const plainPicture=(entry,base)=>`<img src="${asset(base,delivery(entry.art.src))}" width="${entry.art.width}" height="${entry.art.height}" alt="${esc(entry.art.alt)}" draggable="false" decoding="async" class="finch-art">`;
const picture=(entry,base,hidden=false,thumbnail=false,observing=false)=>`<span class="finch-media" data-media-state="pending"><img ${thumbnail?'':'src="'+asset(base,delivery(entry.art.src))+'"'} data-media-src="${asset(base,delivery(entry.art.src,thumbnail))}" ${thumbnail?'data-media-lazy="true"':''} width="${entry.art.width}" height="${entry.art.height}" alt="${hidden?'':esc(entry.art.alt)}" draggable="false" decoding="async" class="finch-art${hidden&&!observing?' is-silhouette':''}">${mediaStatus}</span>`;
// Scene actors use head-to-feet height; notebook illustrations retain full-image fitting.
export function renderEncounterActorArt(entry,base='/buncho-ureshi/',loading=true){
 const body=encounterBodyArt(entry);
 if(!body)return picture(entry,base);
 return `<span class="finch-media finch-body-art" data-media-state="${loading?'pending':'ready'}" data-body-art="${esc(entry.id)}" style="position:relative;display:block;top:auto;max-width:none;width:100%;height:${loading?'100%':'auto'};aspect-ratio:7 / 8;overflow:visible"><img src="${asset(base,delivery(entry.art.src))}" data-media-src="${asset(base,delivery(entry.art.src))}" width="${entry.art.width}" height="${entry.art.height}" alt="${esc(entry.art.alt)}" draggable="false" decoding="async" class="finch-art" style="${body.style}">${loading?mediaStatus:''}</span>`;
}
/** Search text follows the actual first-meeting conditions, not arrival story text. */
const observationHints=Object.freeze({
 grass:'草をそっと見ていたら',water:'水のそばをそっと見ていたら',
 branch:'えだを見上げていたら',song:'歌を聞いていたら',quiet:'ひとやすみしていたら'
});
export function encounterSearchHint(entry,{compact=false}={}){
 const event=entry.gardenEvent,names=[...new Set(event?.gardenIds||[])].map(id=>gardenById(id)?.name).filter(Boolean),action=observationHints[event?.scene];
 if(!names.length||!action)return entry.hint||'にわをそっとのぞいてみよう。';
 const shown=compact?names.slice(0,2):names,places=shown.join('・')+(shown.length<names.length?'など':'');
 return `にわの友だちより「${places}で、${action}、${entry.searchClue||'小さなお客さん'}を見たよ」`;
}
export function renderEncounterFriendship(w,id,{system=encounterSystem}={}){
 const s=system.status(w,id);if(!s.discovery)return '';
 const full=cageVisitorCount(w)>=FRIENDSHIP_RULES.visitors;
 return `<section class="finch-friendship" aria-label="親しみの記録" data-finch-friendship><div class="finch-bond-heading"><strong>${esc(s.level)}</strong><span>仲よくなった回数 <b data-finch-visits>${s.visits}</b> 回</span></div><label>親しみ <output data-finch-points>${s.points}</output> ポイント<meter min="0" max="100" value="${Math.min(100,s.points)}">${Math.min(100,s.points)} / 100</meter></label><p>${s.canVisit?'大のなかよし！ おうちにも遊びに来てくれるよ。':`おうちに呼べるまで あと ${FRIENDSHIP_RULES.cagePoints-s.points} ポイント`}</p><div class="finch-friendship-actions"><button type="button" data-encounter-invite-garden="${esc(id)}">庭に呼ぶ</button>${s.inCage?`<button type="button" data-finch-go-home>おうちを見に行く</button><button type="button" data-encounter-dismiss-cage="${esc(id)}" data-goodbye-world="${esc(w.worldId)}" data-goodbye-revision="${w.revision}" aria-label="${esc(system.catalog.find(e=>e.id===id)?.name||'友達')}とお別れする。自分のおうちへ帰ってもらう">お別れする</button>`:`<button type="button" data-encounter-invite-cage="${esc(id)}" ${s.canVisit&&!full?'':'disabled'}>おうちに呼ぶ${!s.canVisit?' · 100ポイントから':full?' · お客さま6羽':''}</button>`}</div></section>`;
}
export function encounterCageActors(w,{system=encounterSystem}={}){return (w.encounters.cageVisitors||[]).map(v=>system.catalog.find(e=>e.id===v.id)).filter(Boolean).map(e=>({id:`encounter-${e.id}`,stage:'adult',action:{kind:'visit',target:null,startedTick:0},entry:e}));}
export function renderEncounterCageGuest(entry,{base='/buncho-ureshi/',style=''}={}){return `<button type="button" class="game-room-bird finch-cage-guest" data-cage-guest="${esc(entry.id)}" style="${esc(style)}" aria-label="${esc(entry.name)}。おうちに遊びに来た友達。庭の鳥図鑑をひらく">${encounterBodyArt(entry)?renderEncounterActorArt(entry,base,false):plainPicture(entry,base)}<span>${esc(entry.name)}</span></button>`;}
export function renderEncounterClues(w,{system=encounterSystem,base='/buncho-ureshi/'}={}){
  if(!system.catalog.length)return '';
  if(w.encounters.garden.guestGardenId!==w.encounters.garden.id)return '';
  const active=w.encounters.active;
  const ids=(active?[active.id]:w.encounters.queue).filter(id=>system.catalog.some(e=>e.id===id));
  if(!ids.length)return '';
  return `<section class="finch-clues" aria-label="庭のお客さま">${ids.map(id=>{const entry=system.catalog.find(e=>e.id===id);return `<button type="button" data-encounter-open="${esc(id)}">${picture(entry,base,true)}<span>${active?'さっきのお客さま':esc(entry.hint)}</span><small>${active?'つづきを見る':'そっと見に行く'}</small></button>`;}).join('')}</section>`;
}
export function renderEncounterNotebook(w,{system=encounterSystem,base='/buncho-ureshi/'}={}){
  const seen=system.catalog.filter(e=>system.status(w,e.id).discovered).length;
  const waiting=system.catalog.filter(e=>{const state=system.status(w,e.id);return state.ready||state.active;});
  const invitations=waiting.length?`<section class="finch-clues" aria-label="庭で待っているお客さま">${waiting.map(entry=>{const state=system.status(w,entry.id);return `<button type="button" data-encounter-open="${esc(entry.id)}">${picture(entry,base,!state.discovered)}<span>${esc(gardenById(state.gardenId)?.name||'庭')}で待っているよ</span><small>${state.active?'つづきを見る':'そっと見に行く'}</small></button>`;}).join('')}</section>`:'';
  return `<section class="finch-notebook" aria-labelledby="finch-notebook-title"><header><h3 id="finch-notebook-title" tabindex="-1">庭の鳥図鑑</h3><p>出会い ${seen} / ${system.catalog.length} 図鑑項目</p></header><p class="finch-notebook-intro">庭で出会った鳥と、仲よくなった記録。</p>${invitations}<div class="finch-page-actions"><button type="button" data-finch-go-garden>庭をのぞく</button><button type="button" data-crow-notebook>天敵の記録</button></div>${system.catalog.length?`<div class="finch-catalog">${system.catalog.map((entry,i)=>{const state=system.status(w,entry.id);return `<button type="button" class="finch-card${state.discovered?' is-discovered':''}" data-encounter-page="${esc(entry.id)}" aria-label="${state.discovered?esc(entry.name):`まだ出会っていない鳥 ${i+1}`}">${picture(entry,base,!state.discovered,true)}<span class="finch-number">${String(i+1).padStart(2,'0')}</span><strong>${state.discovered?esc(entry.name):'？？？'}</strong><small>${state.discovered?`${esc(state.level||'また会える仲間')} · ${state.visits||state.discovery?.visits||0}回`:state.ready?'庭で待っているよ':esc(encounterSearchHint(entry,{compact:true}))}</small></button>`;}).join('')}</div>`:'<p>出会いのページを準備しているよ。</p>'}</section>`;
}
export function renderEncounterPage(w,id,{system=encounterSystem,base='/buncho-ureshi/',showPhoto=false}={}){
  const entry=system.catalog.find(e=>e.id===id);if(!entry)return '<p role="status">このページはまだ準備中です。</p>';
  const state=system.status(w,id);
  const resume=state.ready||state.active?`<button type="button" data-encounter-open="${esc(id)}">${esc(gardenById(state.gardenId)?.name||'庭')}で${state.active?'つづきを見る':'会う'}</button>`:'';
  if(!state.discovered){
    const place=(entry.gardenEvent?.gardenIds||[]).map(gardenById).find(Boolean),bg=place?.background;
    const art=bg?.landscape||bg;
    const landscape=(bg?.releaseReady||bg?.trialAvailable)&&art?.src?`<img class="finch-mystery-landscape" src="${esc(base+art.src.replace(/\.png$/,'.screen.webp'))}" width="${art.width}" height="${art.height}" alt="" aria-hidden="true" decoding="async" draggable="false">`:'';
    return `<section class="finch-entry finch-mystery-postcard"><h3 tabindex="-1">庭からの小さな便り</h3><p class="finch-mystery-intro">まだ出会っていない鳥のこと。</p><div class="finch-mystery-letter"><div class="finch-mystery-picture">${landscape}<div class="finch-mystery-stamp" aria-label="まだ名前の分からない鳥の影">${picture(entry,base,true)}<span aria-hidden="true">？？？</span></div></div><h4>${esc(place?place.name+'より':'庭の友達より')}</h4><p data-encounter-search-hint>${esc(encounterSearchHint(entry))}</p></div><p class="finch-mystery-note">ゲームの庭に伝わる目撃ばなしだよ。いつもいるとはかぎらないけれど、庭の「観察する」から試してみてね。すぐに会えないときは、少し待ってまた観察してみよう。</p><div class="finch-page-actions">${resume||`<button type="button" data-finch-go-garden="${esc(place?.id||'')}">庭へ行く</button>`}<button type="button" data-encounter-back>庭の鳥図鑑へ戻る</button></div></section>`;
  }
  const p=entry.photo;
  const petAttrs=state.discovery?`data-encounter-rub="${esc(id)}" tabindex="0" role="button" aria-label="${esc(entry.name)}の画像をなでる。指やマウスでこする、またはEnterキー"`:'';
  const visual=showPhoto?`<figure class="finch-photo" data-photo-unaltered="${p.noDerivatives===true}"><span class="finch-media" data-media-state="pending" ${petAttrs}><img src="${asset(base,p.src)}" data-media-src="${asset(base,p.src)}" decoding="async" width="${p.width}" height="${p.height}" alt="${esc(p.alt)}" draggable="false" loading="lazy" style="object-fit:contain;object-position:center;filter:none;clip-path:none;transform:none;border-radius:0;opacity:1">${mediaStatus}</span><figcaption>${p.caption?`<p>${esc(p.caption)}</p>`:''}${esc(p.creator)} / <a href="${link(p.source)}" target="_blank" rel="noopener noreferrer">写真の原典</a> / <a href="${link(p.licenseUrl)}" target="_blank" rel="noopener noreferrer">${esc(p.license)}</a><small>${esc(p.modifications)}</small></figcaption></figure>`:`<figure class="finch-record-portrait"><div ${petAttrs}>${picture(entry,base)}</div><figcaption>ゲームのために描いたイラスト${state.discovery?' · 画像をこすってなでよう':''}</figcaption></figure>`;
  return `<article class="finch-entry finch-record-card" aria-labelledby="finch-entry-title"><h3 id="finch-entry-title" tabindex="-1">${esc(entry.name)}</h3><p>${esc(entry.english)}</p>${visual}<div class="finch-view-toggle" role="group" aria-label="鳥の見かた"><button type="button" data-encounter-view="art" aria-pressed="${!showPhoto}"><span aria-hidden="true">${!showPhoto?'✓ ':''}</span>イラスト</button><button type="button" data-encounter-view="photo" aria-pressed="${showPhoto}"><span aria-hidden="true">${showPhoto?'✓ ':''}</span>写真で見る</button></div>${state.discovery?renderEncounterFriendship(w,id,{system})+renderFriendshipMovieCard(w,id):''}<details class="finch-record-description" data-notebook-reading="description"><summary>どんな鳥？</summary><p class="finch-summary">${esc(entry.summary)}</p><dl><dt>区分</dt><dd>${entry.kind==='domestic-variety'?'飼育品種・品種群':'鳥の種'}</dd><dt>学名</dt><dd><i>${esc(entry.scientific)}</i></dd><dt>なかま</dt><dd>${esc(entry.family)}</dd></dl><p>${esc(entry.appearance)}</p></details><details data-notebook-reading="sources"><summary>資料と出典</summary><p>庭での出会いはゲームの創作です。鳥の説明は下記の資料を参考にしています。</p><ul>${entry.sources.map(s=>`<li><a href="${link(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a></li>`).join('')}</ul></details>${state.discovery?'<details class="finch-friendship-rules" data-notebook-reading="rules"><summary>親しみと招待のルール</summary><p>会話はいつでも楽しめます。出会いの親しみは8分に1回、10ポイント増えます。画像をなでても仲よくなれます。なでている間の親しみは1秒に最大1ポイントです。おうちのお客さまは文鳥も合わせて6羽まで。しばらく遊ぶと帰ります。お別れしても親しみや図鑑は残り、また招けます。</p></details>':''}<div class="finch-page-actions">${resume}${entry.kind==='baseline-species'?'<p>いつもいっしょの文鳥</p>':`<button type="button" data-finch-go-garden>庭をのぞく</button>`}<button type="button" data-encounter-back>庭の鳥図鑑へ戻る</button></div></article>`;
}
export function renderEncounterScene(w,{system=encounterSystem,base='/buncho-ureshi/'}={}){
  const active=w.encounters.active,entry=active&&system.catalog.find(e=>e.id===active.id);if(!entry)return '';
  const step=entry.steps[active.step],known=system.status(w,entry.id).discovered,firstReward=!!w.economy&&!known&&active.step===entry.steps.length-1&&!w.economy.firstMeetingClaimed.includes(entry.id);
  return `<section class="finch-event" aria-labelledby="finch-event-title" data-encounter-instance="${active.instanceId}" data-encounter-revision="${w.revision}" data-encounter-world="${esc(w.worldId)}"><h3 id="finch-event-title" tabindex="-1">${esc(entry.eventTitle)}</h3><div class="finch-study" role="group" aria-label="鳥のすがたを よくみよう">${picture(entry,base,!known,false,true)}</div><p>${known?esc(entry.revisit):esc(step.text)}</p><div class="finch-page-actions"><button type="button" data-encounter-act="${esc(step.action)}">${firstReward?'庭の鳥図鑑をひらく · 5 Gems':esc(step.label)}</button><button type="button" data-encounter-close>あとでつづける</button></div><small>この出会いはゲームの物語です。</small></section>`;
}

/** Familiar bird page: no discovery, spawn, reward, migration or counter mutation. */
export function renderJavaBaselinePage(w,{baseline=PUBLISHED_JAVA_BASELINE,base='/buncho-ureshi/',showPhoto=false}={}){
 if(!baseline||baseline.id!=='java-sparrow'||baseline.kind!=='baseline-species')return '<p role="status">文鳥の資料ページを準備しているよ。</p>';
 return renderEncounterPage(w,baseline.id,{base,showPhoto,system:{catalog:[baseline],status:()=>({discovered:true})}});
}

/** Presentation-only preview option is for the isolated QA fixture; never changes readiness. */
export function renderGardenStage(w,{system=encounterSystem,base='/buncho-ureshi/',previewBackgrounds=false,selectedBirdId=null,crowWarning=null,now=Date.now()}={}){
 const crow=crowScene(w,now),raptor=raptorScene(w);
 const place=gardenById(w.encounters.garden.id),bg=place.background,companions=gardenCompanionRoster(w);
 const art=(bg.releaseReady||bg.trialAvailable||previewBackgrounds)&&bg.src;
 // CSS consumes the same source anchor and cover clamp as gardenStageGeometry.
 const anchor=bg.friendFeet[Math.min(1,bg.friendFeet.length-1)],ratio=bg.width/bg.height;
 const artRecord=b=>({src:base+b.src.replace(/\.png$/,'.screen.webp')+'?v='+b.sha256.slice(0,12),width:b.width,height:b.height,anchor:b.friendFeet[Math.min(1,b.friendFeet.length-1)]});
 const responsive=bg.landscape?` data-garden-portrait="${esc(JSON.stringify(artRecord(bg)))}" data-garden-landscape="${esc(JSON.stringify(artRecord(bg.landscape)))}" data-garden-min-aspect="${bg.landscapeMinAspect}"`:'';
 const artSrc=bg.landscape?artRecord(bg).src:base+bg.src?.replace(/\.png$/,'.screen.webp');
 const backdrop=()=>art?`<img class="finch-garden-background"${responsive} src="${esc(artSrc)}" decoding="async" fetchpriority="high" alt="${esc(place.description)}" width="${bg.width}" height="${bg.height}" draggable="false">`:place.objects.map((name,i)=>`<span class="garden-prop garden-prop-${i}" aria-hidden="true"><span>${esc(name)}</span></span>`).join('');
 const offsets=place.id==='mizukagami'?[[-1.15,-.65],[1.15,-.65],[-1.15,.15],[1.15,.15]]:[[-1.2,-.55],[1.2,-.55],[-1.2,.75],[1.2,.75]];
 const eligible=b=>b.home==='resident'&&['juvenile','adult'].includes(b.stage);
 const protagonist=getProtagonistBird(w);
 const allHouseholdBirds=companions;
 const householdBirds=raptor?.hostile?[]:raptor?allHouseholdBirds.filter(b=>b.birdId!==raptorTarget(w)?.id):crow?.retreat?(crow.phase==='visiting'?[]:allHouseholdBirds.filter(b=>b.birdId===crow.targetBirdId)):crow?.phase==='visiting'?allHouseholdBirds.filter(b=>b.birdId!==crow.targetBirdId):allHouseholdBirds;
 const householdIds=new Set(householdBirds.map(b=>b.birdId));
 // A raptor or crow scene can represent the protagonist separately. Only
 // reserve the household contact if that bird is drawn in the household row.
 const lead=protagonist&&eligible(protagonist)&&householdIds.has(protagonist.id)?protagonist:null;
 const friends=(crow?.retreat||raptor?.hostile?[]:gardenFriendRoster(w,place.id)).filter(f=>!f.birdId||!householdIds.has(f.birdId));
 const g=w.encounters.garden, waiting=w.encounters.active?.id||w.encounters.queue[0], lingering=!waiting?g.lastGuest:null;
 const guestId=!raptor?.hostile&&!crow?.retreat&&g.guestGardenId===place.id?(waiting||lingering):null,guest=guestId&&system.catalog.find(e=>e.id===guestId);
 const visiting=!raptor?.hostile&&!crow?.retreat?getGardenVisitingBird(w):null;
 const count=friends.length+householdBirds.length+(guest?1:0)+(visiting?1:0),compact=count>6;
 // Keep the established six terrain positions; companions occupy any unused positions.
 const slots=[...offsets,[0,place.id==='mizukagami'?.15:.75],[0,place.id==='mizukagami'?-.65:-.55]];
 const occupied=new Set([...friends.map((_,i)=>i),...(lead?[4]:[]),...(guest?[5]:[])]);
 const visitingSlot=visiting?(slots.findIndex((_,i)=>!occupied.has(i))):null;
 if(visitingSlot!==null)occupied.add(visitingSlot);
 const free=slots.map((_,i)=>i).filter(i=>!occupied.has(i));
 const dense=[[-1.15,0],[0,0],[1.15,0],[-1.5,1],[-.5,1],[.5,1],[1.5,1],[-1.15,2],[0,2],[1.15,2]];
 let denseIndex=0;
 const position=slot=>{
  const [dx,dy]=compact?dense[denseIndex++]:slots[slot];
  const y=compact?`calc(var(--garden-anchor-y) * 100% + ${place.id==='mizukagami'?'.15':'.75'} * min(calc(17 * var(--game-cqh,1cqh)),110px) - ${2-dy} * var(--garden-row-gap))`:`calc(var(--garden-anchor-y) * 100% + ${dy} * min(calc(17 * var(--game-cqh,1cqh)),110px))`;
  return `left:calc(var(--garden-anchor-x) * 100% + ${dx} * min(calc(22 * var(--game-cqw,1cqw)),120px));top:${y}`;
 };
 const flat=actorTerrainFor(place.id);
 const trail=!flat&&!!trailTerrainFor(place.id);
 // Repaint only surveyed foreground pixels from the very same image in its
 // existing projection. It is decorative (never clips native input).
 const foreground=art&&flat?.foreground&&!bg.landscape?`<span class="garden-actor-foreground" aria-hidden="true" style="position:absolute;inset:0;pointer-events:none;z-index:1100;background-image:url(${esc(JSON.stringify(artSrc))});background-position:center;background-size:cover;background-repeat:no-repeat;clip-path:polygon(${flat.foreground.map(([x,y])=>x*100+'% '+y*100+'%').join(',')})"></span>`:'';
 const actorAttr=(id,color,fallback)=>(flat||trail)?` data-garden-actor-id="${esc(id||fallback)}"${id===lead?.id?' data-garden-actor-lead="true"':''}${(!id||allBirds(w).find(b=>b.id===id)?.stage==='adult')&&['white','sakura','silver','cinnamon'].includes(color)?' data-garden-actor-flight="adult"':''}`:'';
 const flightAttr=(id,color)=>terrainFor(place.id)&&color==='white'&&(!id||allBirds(w).find(b=>b.id===id)?.stage==='adult')?' data-garden-flight="white-adult"':'';
 const bird=(f,index)=>{const color=['white','sakura','silver','cinnamon'].includes(f.color)?f.color:'white';return `<button type="button" class="finch-garden-friend"${flightAttr(f.birdId,color)}${actorAttr(f.birdId,color,f.friendId)} style="${position(index)}" data-garden-friend="${esc(f.friendId)}" data-garden-friend-action="chat" aria-label="${esc(f.name)}と庭でおしゃべり">${renderGardenBirdSprite(color,f.friendId,{base})}<span class="finch-friend-name">${esc(f.name)}</span></button>`;};
 const friendMarkup=friends.map(bird).join('');
 const household=householdBirds.map(b=>`<button type="button" class="finch-garden-household"${flightAttr(b.birdId,b.color)}${actorAttr(b.birdId,b.color,b.birdId)} data-garden-household="${esc(b.birdId)}" aria-label="${esc(b.name)}とふれあう" style="${position(b.birdId===lead?.id?4:free.shift())}">${renderGardenBirdSprite(b.color,b.birdId,{base})}<span class="finch-friend-name">${esc(b.name)}</span></button>`).join('');
 const visitor=guest?`<button type="button" class="finch-garden-visitor" ${waiting?`data-encounter-open="${esc(guest.id)}"`:`data-encounter-page="${esc(guest.id)}"`} aria-label="${waiting?'庭に来たお客さまに会う':'庭の鳥図鑑でお客さまを見る'}" style="${position(5)}">${renderEncounterActorArt(guest,base)}<span>${guest.gardenEvent?.gardenIds?.includes(place.id)?'この庭の鳥':'遊びに来た友達'}</span></button>`:'';
 const visitingMarkup=visiting?`<button type="button" class="finch-garden-visitor" data-garden-visiting-friend="${esc(visiting.id)}" data-encounter-page="${esc(visiting.id)}" aria-label="遊びに来た友達・${esc(visiting.name)}の図鑑を見る" style="${position(visitingSlot)}">${renderEncounterActorArt(visiting,base)}<span>遊びに来た友達</span></button>`:'';
 // Match the actual rendered scale scenes; a crow warning shadow is not
 // the full-size scene, and flight still has its independent predator guard.
 const crowMarkup=renderCrowScene(w,{base,warning:crowWarning,now});
 const raptorMarkup=renderRaptorScene(w,{base});
 const maskedPane=trail&&place.id==='bird-masked-finch'&&count===10&&
  (crowWarning||crow?.phase!=='visiting')&&!raptorMarkup;
 return `<div class="finch-garden-scenery finch-garden-stage" data-scene-state="loading" data-garden-id="${place.id}"${trail?' data-garden-trail="true"':''} data-garden-count="${count}"${maskedPane?' data-garden-masked-pane="eligible"':''} data-garden-density="${compact?'compact':'regular'}" data-garden-fit="cover" aria-label="${esc(place.description)}"><div class="finch-garden-carousel"><div class="finch-garden-slide"><div class="finch-garden-image-plane" style="--garden-image-ratio:${ratio};--garden-anchor-x:${anchor.x};--garden-anchor-y:${anchor.y}" data-image-width="${bg.width}" data-image-height="${bg.height}">${backdrop()}${friendMarkup}${household}${visitor}${visitingMarkup}${foreground}</div></div></div>${renderLeafKeepsake(w,{base})}${crowMarkup}${raptorMarkup}<div class="finch-garden-loading" role="status"><span class="finch-loading-bird" aria-hidden="true">♪</span><span data-media-label>小鳥たちが庭を準備しているよ…</span><button type="button" data-media-retry hidden>もう一度読み込む</button></div></div>`;
}

/** Explain the native encounter without changing visits, clocks or discoveries. */
export function renderGardenEncounterNotice(w,{now=Date.now(),system=encounterSystem}={}){
 if(raptorScene(w)?.hostile||crowScene(w,now)?.retreat)return '<p class="finch-garden-empty" data-garden-encounter-notice="sheltering">いまは鳥たちが身を隠しているよ。落ち着いたら、また会おう。<button type="button" data-finch-go-home>おうちへ帰る</button></p>';
 const availability=getGardenEncounterAvailability(w);
 if(!availability?.bird||!system.catalog.some(entry=>entry.id===availability.bird.id))return '';
 const {reason,bird,gardenId,scene}=availability;
 const clues={grass:'草の あいだに…？',water:'水の そばに…？',branch:'えだの 上に…？',song:'鳥の 歌を 聞こう。',quiet:'「ひとやすみ」 しよう。'};
 if(reason==='pending-elsewhere')return `<p class="finch-garden-empty" data-garden-encounter-notice="${reason}">${esc(bird.name)}は、別の庭で待っているよ。<button type="button" data-garden-select="${esc(gardenId)}">${esc(gardenById(gardenId)?.name||'待っている庭')}へ行く</button></p>`;
 if(reason==='at-home')return `<p class="finch-garden-empty" data-garden-encounter-notice="${reason}">${esc(bird.name)}は、いまおうちに遊びに来ているよ。<button type="button" data-finch-go-home>おうちを見に行く</button></p>`;
 if(reason==='pending-here')return `<p class="finch-garden-empty" data-garden-encounter-notice="${reason}">まずは、待っているお客さまとの時間を楽しもう。<button type="button" data-encounter-open="${esc(w.encounters.active?.id||w.encounters.queue[0]||bird.id)}">出会いのつづきを見る</button></p>`;
 return `<p class="finch-garden-empty" data-garden-encounter-notice="ready">${esc(clues[scene]||clues.quiet)}</p>`;
}

export function renderWaterComparison(birds,choice,{base,followBird,replies,roles,compact=false}={}){
 const paired=birds.map((bird,index)=>{
  const [pose,reply]=replies?.[index]||companionWaterReply(bird,choice);
  const portrait=renderGardenBirdSprite(bird.color,bird.id,{base,stage:bird.stage,pose})
   .replace('data-garden-bird-id=','data-companion-observation-portrait=');
  const left=birds.length===1?'50%':index===0?'25%':'75%';
  const width=compact?36:42;
  const position=`position:absolute;width:${width}px;left:calc(${left} - ${width/2}px)`;
  const figure=`<span data-companion-water-bird="${esc(bird.id)}" data-water-pose="${pose}" style="${position};bottom:51%">${portrait}</span>`;
  const reflection=`<span data-companion-water-reflection style="${position};top:49%;transform:scaleY(-1);opacity:.64">${portrait}</span>`;
  const name=birds.length===1?esc(bird.name):`${esc(roles?.[index]??(index===0?'左':'右'))}の ${esc(bird.name)}`;
  const pressed=followBird===bird.id;
  const follow=followBird===undefined?'':`<div class="finch-garden-actions" style="display:block;overflow:visible"><button type="button" data-companion-water-follow="${esc(bird.id)}" aria-label="${name}と おうちで" aria-pressed="${pressed}" style="width:100%;min-height:44px;white-space:normal;overflow-wrap:anywhere">${pressed?'この子に きめた':'この子と おうちで'}</button></div>`;
  const response=`<div data-companion-water-reply="${esc(bird.id)}" style="min-width:0;display:flex;flex-direction:column;justify-content:space-between;gap:.35rem"><p class="finch-garden-empty" style="margin:0;text-align:left;overflow-wrap:anywhere"><strong>${name}</strong><br>${esc(reply)}</p>${follow}</div>`;
  return {figure,reflection,response};
 });
 const rings='<span data-companion-water-rings style="position:absolute;left:27%;right:27%;top:63%;height:24%;border:2px solid #356779;border-radius:50%;display:grid;place-items:center"><span style="width:55%;height:62%;border:2px solid #356779;border-radius:50%"></span></span>';
 const ripple=choice==='ripple';
 const text=ripple?'ふたりの 前に、水の わが ひろがった。':'水に ふたりの かおが うつった。';
 return `<div data-companion-water-art="${choice}"><div aria-hidden="true" style="${waterSceneStyle}${compact?';height:76px':''}">${paired.map(bird=>bird.figure).join('')}${ripple?rings:paired.map(bird=>bird.reflection).join('')}</div>${followBird===undefined?'':`<p class="finch-garden-empty" role="status"><strong>${text}</strong></p>`}<div style="display:grid;grid-template-columns:repeat(${birds.length},minmax(0,1fr));gap:.55rem">${paired.map(bird=>bird.response).join('')}</div></div>`;
}

const waterSceneStyle='position:relative;height:100px;border-radius:.55rem;overflow:hidden;background:linear-gradient(#ecf2dd 0 48%,#568394 48% 50%,#b4deea 50%)';
function renderPairGuide(w,pair){
 if(!pair)return '';
 return `<p class="finch-bookmark-title" data-pair-guide tabindex="-1" style="overflow-wrap:anywhere">${pair.map((bird,index)=>{
  const duplicate=w.birds.some(other=>other.id!==bird.id&&other.name.normalize('NFKC')===bird.name.normalize('NFKC'));
  return `<span data-guide-bird="${esc(bird.id)}">${index===0?'あんない':'いっしょ'}　${esc(bird.name)}${duplicate?'（番号 '+esc(bird.id.slice(1))+'）':''}</span>`;
 }).join('<br>')}</p>`;
}
function renderSoloGardenArrival(bird,arrival,base){
 const water=arrival==='ripple';
 const [pose]=water?companionWaterReply(bird,arrival):companionGardenReply(bird,arrival);
 const portrait=renderGardenBirdSprite(bird.color,bird.id,{base,stage:bird.stage,pose})
  .replace('data-garden-bird-id=','data-companion-observation-portrait=');
 const cue=water?'水の そばで 羽を ふるった。':arrival==='look'?'えだの すきまを 見上げた。':
  bird.preference==='おしゃべり'?'はっぱの ほうを むいて、小さく ピッ。':'耳を すました。';
 return `<p class="finch-bookmark-title" data-solo-garden-arrival="${arrival}" data-solo-arrival-bird="${esc(bird.id)}" tabindex="-1" style="display:flex;align-items:center;gap:.5rem;overflow-wrap:anywhere"><span aria-hidden="true" style="width:36px;flex:none">${portrait}</span><span>${esc(bird.name)}が ${cue}</span></p>`;
}
function renderCompanionWater(w,{bird,key,birds,guidePair,arrival},choice,base,followBird){
 const button=(id,label)=>`<button type="button" data-companion-observe="${id}" aria-pressed="${choice===id}" style="min-height:44px;white-space:normal;overflow-wrap:anywhere">${label}</button>`;
 const pair=birds.length===2;
 const title=pair?'ふたりと 水べで':`${esc(bird.name)}と 水べで`;
 let result='';
 if(choice&&pair)result=renderWaterComparison(birds,choice,{base,followBird:followBird??null});
 else if(choice){
  const [pose,reply]=companionWaterReply(bird,choice);
  const portrait=renderGardenBirdSprite(bird.color,bird.id,{base,stage:bird.stage,pose})
   .replace('data-garden-bird-id=','data-companion-observation-portrait=');
  const reflection=`<span data-companion-water-reflection style="position:absolute;width:42px;top:49%;left:calc(47% - 21px);transform:scaleY(-1);opacity:.64">${portrait}</span>`;
  const rings=`<span data-companion-water-rings style="position:absolute;left:54%;right:8%;top:63%;height:24%;border:2px solid #356779;border-radius:50%;display:grid;place-items:center"><span style="width:55%;height:62%;border:2px solid #356779;border-radius:50%"></span></span>`;
  const text=choice==='ripple'?'水の わが ひろがった。':`水に ${esc(bird.name)}の かおが うつった。`;
  result=`<div data-companion-water-art="${choice}" role="status"><div aria-hidden="true" style="${waterSceneStyle}"><span data-companion-water-bird="${esc(bird.id)}" style="position:absolute;width:42px;bottom:51%;left:calc(47% - 21px)">${portrait}</span>${choice==='ripple'?rings:reflection}</div><p class="finch-garden-empty"><strong>${text}</strong><br>${esc(bird.name)}は、${esc(reply)}</p></div>`;
 }
 if(choice){
  const saved=storedCompanionWaterMemory(w,birds.map(bird=>bird.id),choice);
  const action=saved?'data-companion-water-diary':'data-companion-water-save';
  const label=saved?'にっきを みる':'にっきに のこす';
  result+=`<div class="finch-garden-actions" data-companion-water-record><button type="button" ${action} style="min-height:44px">${label}</button></div>`;
 }
 const heading=arrival?renderSoloGardenArrival(bird,arrival,base):`<p class="finch-bookmark-title">${title}</p>`;
 return `<section data-companion-observation-key="${esc(key)}" data-companion-water style="padding-bottom:.65rem">${renderPairGuide(w,guidePair)}${heading}<div class="finch-garden-actions" role="group" aria-label="${title}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,7.25rem),1fr));overflow:visible">${button('ripple','水の わを つくる')}${button('mirror','水を そっと のぞく')}</div>${result}</section>`;
}

function renderPairGladeObservation(w,pair,choice,base){
 return `<div data-companion-observation-memory><div data-companion-observation-result="${choice}" data-companion-observation-bird="${esc(pair[0].id)}" role="status"><p class="finch-garden-empty"><strong>${companionClues[choice]}</strong></p><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.55rem">${pair.map((bird,index)=>{
   const ready=companionGladeCanObserve(bird);
   const [pose,line]=ready?companionGardenReply(bird,choice):['rest','ここで そっと ひとやすみ。'];
   const duplicate=w.birds.some(other=>other.id!==bird.id&&other.name.normalize('NFKC')===bird.name.normalize('NFKC'));
   const name=esc(bird.name)+(duplicate?'（番号 '+esc(bird.id.slice(1))+'）':'');
   const portrait=renderGardenBirdSprite(bird.color,bird.id,{base,stage:bird.stage,pose})
     .replace('data-garden-bird-id=','data-companion-observation-portrait=');
   const saved=ready&&storedCompanionMemory(w,bird.id,choice);
   const target=ready&&companionGardenObservation(w,{selectedBirdId:bird.id});
   const action=saved?'diary':'save',label=saved?'にっきを みる':'この子を のこす';
   const button=ready&&target?.bird.id===bird.id?`<div class="finch-garden-actions" style="display:block;overflow:visible"><button type="button" data-companion-glade-${action}="${esc(bird.id)}" data-companion-glade-choice="${choice}" data-companion-glade-key="${esc(target.key)}" ${index===0?'data-companion-memory-'+action:''} aria-label="${name}の ${label}" style="width:100%;min-height:44px;white-space:normal;overflow-wrap:anywhere">${label}</button></div>`:'';
   return `<div data-companion-glade-bird="${esc(bird.id)}" data-companion-glade-pose="${pose}" style="min-width:0;display:flex;flex-direction:column;justify-content:space-between;gap:.35rem"><div><span aria-hidden="true" style="display:block;width:48px;margin:auto">${portrait}</span><p class="finch-garden-empty" style="margin:0;text-align:left;overflow-wrap:anywhere"><strong>${name}</strong><br>${esc(line)}</p></div>${button}</div>`;
 }).join('')}</div></div></div>`;
}
function renderCompanionObservation(w,{bird,key,guidePair,arrival},choice,base){
 const button=(id,label)=>`<button type="button" data-companion-observe="${id}" aria-pressed="${choice===id}" style="min-height:44px">${label}</button>`;
 const [pose,reply]=companionGardenReply(bird,choice||'listen');
 const portrait=renderGardenBirdSprite(bird.color,bird.id,{base,stage:bird.stage,pose})
  .replace('data-garden-bird-id=','data-companion-observation-portrait=');
 const saved=choice&&storedCompanionMemory(w,bird.id,choice);
 const recordButton=saved?'<button type="button" data-companion-memory-diary style="min-height:44px">にっきを みる</button>'
  :'<button type="button" data-companion-memory-save style="min-height:44px">にっきに のこす</button>';
 const result=choice?(guidePair?renderPairGladeObservation(w,guidePair,choice,base):`<div data-companion-observation-memory><p data-companion-observation-result="${choice}" data-companion-observation-bird="${esc(bird.id)}" class="finch-garden-empty" role="status"><strong>${companionClues[choice]}</strong><br>${esc(bird.name)}は、${esc(reply)}</p><div class="finch-garden-actions">${recordButton}</div></div>`):'';
 const heading=guidePair?'<p class="finch-bookmark-title">ふたりと 木の そばで</p>':arrival?renderSoloGardenArrival(bird,arrival,base):`<p class="finch-bookmark-title" style="display:flex;align-items:center;gap:.5rem"><span style="width:32px;flex:none" aria-hidden="true">${portrait}</span>${esc(bird.name)}と 木の そばで</p>`;
 return `<section data-companion-observation-key="${esc(key)}" style="padding-bottom:.8rem">${renderPairGuide(w,guidePair)}${heading}<div class="finch-garden-actions" role="group" aria-label="${guidePair?'ふたりと えらぶ':esc(bird.name)+'と えらぶ'}">${button('listen','みみを すます')}${button('look','じっくり みる')}</div>${result}</section>`;
}
export const friendGardenOptions={
 mizukagami:{label:'みずの そばへ',choices:{ripple:'水の わ',mirror:'水かがみ'}},
 komorebi:{label:'しずかな えだへ',choices:{listen:'ゆれる はっぱ',look:'えだの ひかり'}}
};
function renderFriendGardenObservation({birds,place,choice,saved},base){
 const choices=friendGardenOptions[place].choices;
 const roles=['ともだち','うちの子'];
 const nature={ripple:'水に まるい わが ひろがった。',mirror:'水に ふたりの かおが うつった。',
  listen:'風で はっぱが ゆれた。',look:'はっぱの あいだから ひかりが みえた。'};
 const scene=place==='mizukagami'?renderWaterComparison(birds,choice,{base,roles,compact:true}):
  `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.55rem">${birds.map((bird,index)=>{
    const [pose,line]=companionGardenReply(bird,choice);
    const portrait=renderGardenBirdSprite(bird.color,bird.id,{base,stage:bird.stage,pose})
      .replace('data-garden-bird-id=','data-companion-observation-portrait=');
    return `<div data-friend-garden-bird="${esc(bird.id)}" data-friend-garden-pose="${pose}"><span aria-hidden="true" style="display:block;width:48px;margin:auto">${portrait}</span><p class="finch-garden-empty" style="margin:0;text-align:left;overflow-wrap:anywhere"><strong>${roles[index]}の ${esc(bird.name)}</strong><br>${esc(line)}</p></div>`;
  }).join('')}</div>`;
 const buttons=Object.entries(choices).map(([id,label])=>`<button type="button" data-friend-garden-choice="${id}" aria-pressed="${choice===id}" style="min-height:44px;white-space:normal">${label}</button>`).join('');
 const record=place==='mizukagami'?`<div class="finch-garden-actions" style="margin-top:.35rem"><button type="button" ${saved?'data-friend-water-diary':'data-friend-water-save'} data-friend-water-choice="${choice}" style="min-height:44px;white-space:normal">${saved?'にっきを みる':'にっきに のこす'}</button></div>`:'';
 return `<section data-friend-garden-host="${esc(birds[0].id)}" aria-label="${esc(birds[0].name)}と みつけた"><div data-friend-garden-result="${choice}" tabindex="-1"><p class="finch-bookmark-title">${esc(birds[0].name)}と みつけた</p><div class="finch-garden-actions" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));margin:.15rem 0" role="group" aria-label="もうすこし みる">${buttons}</div><p class="finch-garden-empty" style="margin:.2rem 0">${nature[choice]}</p>${scene}${record}</div></section>`;
}

function renderFamilyWater({watching,parent,child,choice,past,pastPose,solo,answer,saved},base){
 const roles={parent:'親',child:'子'},partner=watching==='parent'?'child':'parent';
 const lead=watching==='parent'?parent:child,response=partner==='parent'?parent:child;
 const isPair=answer==='join'||answer==='wait';
 const birds=isPair?[lead,response]:[lead];
 const replies=isPair?parentWaterReplies([parent,child],choice,watching,answer):undefined;
 const same=solo&&isPair?replies[1][0]===pastPose:null;
 const comparison=same===null?'':`<p class="finch-garden-empty" data-family-water-similarity="${same}">${esc(child.name)}は、あの日の 親と ${same?'おなじ しぐさ。':'ちがう しぐさ。'}</p>`;
 if(replies&&watching==='child')replies.reverse();
 const buttons=Object.entries(roles).map(([id,label])=>`<button type="button" data-family-water-watch="${id}" aria-pressed="${id===watching}" style="min-height:44px;white-space:normal">${label}を 見る</button>`).join('');
 const answers=Object.entries(parentWaterAnswers).map(([id,label])=>`<button type="button" data-family-water-answer="${id}" data-family-water-watching="${watching}" aria-pressed="${id===answer}" style="min-height:44px;white-space:normal">${label}</button>`).join('');
 const hint=answer==='join'?`${roles[partner]}も おなじ 水べを 見たよ。`:answer==='wait'?`${roles[partner]}は となりで ゆっくり すごしたよ。`:'';
 const buttonsStyle='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));overflow:visible';
 const record=isPair&&!solo?`<div class="finch-garden-actions"><button type="button" ${saved?'data-parent-water-diary':'data-parent-water-save'} data-parent-water-lead="${watching}" data-parent-water-answer="${answer}" style="min-height:44px;white-space:normal">${saved?'にっきを みる':'この しぐさを にっきに のこす'}</button></div>`:'';
 const scene=renderWaterComparison(birds,choice,{base,replies,roles:birds.map((_,index)=>roles[index?partner:watching]),compact:true});
 return `<section data-family-water-garden aria-label="親子と 水べで"><p class="finch-bookmark-title">親子と ${companionWaterScenes[choice]}</p><div class="finch-garden-actions" role="group" aria-label="どっちを 見る？" style="${buttonsStyle}">${buttons}</div><div class="finch-garden-actions" role="group" aria-label="もう一羽と どう すごす？" style="${buttonsStyle}">${answers}</div><div data-family-water-result="${watching}"${isPair?` data-family-water-response="${answer}"`:''} tabindex="-1">${hint?`<p class="finch-garden-empty" style="margin:.25rem 0">${hint}</p>`:''}${scene}${comparison}${record}</div><details data-garden-details="family-water-past" style="margin-top:.4rem"><summary style="min-height:44px">日記の 親の しぐさ</summary><p class="finch-garden-empty">${esc(past)}</p></details></section>`;
}

function renderFamilyGlade({parent,child,remembered,pose,choice},base){
 const options=[['listen','葉の おとを きく'],['look','ひかりを さがす']];
 const buttons=options.map(([id,label])=>`<button type="button" data-family-glade-choice="${id}" aria-pressed="${choice===id}" style="min-height:44px;white-space:normal">${label}</button>`).join('');
 let result='';
 if(choice){
  const rows=[child,parent].map((bird,index)=>{
   const [replyPose,reply]=companionGardenReply(bird,choice);
   const recalled=index===0&&choice===remembered;
   const line=recalled?(choice==='listen'?'おうちで した しぐさで、おとの ほうを おしえた。':'おうちで した しぐさで、ひかりを おしえた。'):reply;
   const gesture=recalled?pose:replyPose;
   const portrait=renderGardenBirdSprite(bird.color,bird.id,{base,stage:bird.stage,pose:gesture})
    .replace('data-garden-bird-id=','data-companion-observation-portrait=');
   return `<div data-family-glade-bird="${esc(bird.id)}" data-family-glade-pose="${gesture}" style="min-width:0"><span aria-hidden="true" style="display:block;width:48px;margin:auto">${portrait}</span><p class="finch-garden-empty" style="margin:0;text-align:left;overflow-wrap:anywhere"><strong>${index===0?'子':'親'}の ${esc(bird.name)}</strong><br>${esc(line)}</p></div>`;
  }).join('');
  result=`<div data-family-glade-result="${choice}" tabindex="-1"><p class="finch-garden-empty" style="margin:.3rem 0">${esc(child.name)}が さきに みつけた。 ${companionClues[choice]}</p><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.55rem">${rows}</div></div>`;
 }
 return `<section data-family-glade aria-label="子が 木の そばを あんない"><p class="finch-bookmark-title" style="overflow-wrap:anywhere">${esc(child.name)}が 親を あんない</p><div class="finch-garden-actions" role="group" aria-label="どっちを 見つける？" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));overflow:visible">${buttons}</div>${result}</section>`;
}

// The exact current outing, never the projected fallback roster or a known/departed reference.
export function gardenFriendSignalContext(w,selectedBirdId){
 const {garden:g,gardenFriends:s,active,queue,raptor}=w.encounters;
 if(w.field.place!=='home'||!g.open||active||queue.length||raptor?.active)return null;
 const visit=s.visits.find(v=>v.gardenId===g.id&&v.visit===g.visits[g.id]);
 if(!visit)return null;
 const attendees=s.attendees.map(id=>w.birds.find(b=>b.id===id)).filter(b=>companionReady(w,b));
 const bird=attendees.find(b=>b.id===selectedBirdId)||attendees[0];
 const friends=s.regulars.filter(f=>visit.friendIds.includes(f.id));
 if(!bird||!friends.length)return null;
 const resting=bird.needs.energy<40||bird.needs.food<40||bird.action.kind==='nest';
 const name=w.birds.some(b=>b.id!==bird.id&&b.name===bird.name)||friends.some(f=>f.name===bird.name)
  ?bird.name+'（'+bird.id+'）':bird.name;
 return {bird,name,friends,resting,key:JSON.stringify([w.worldId,g.id,visit.visit,bird.id,bird.preference,resting])};
}
const houseSignal={
 '探検':['right','くるっと ふりむいて、あそびに さそった。'],
 '水浴び':['preen','羽を ふわっと ひろげて、あいずを した。'],
 'おしゃべり':['left','小さく「ピッ、ピッ」と よんだ。'],
 '静かな枝':['rest','えだに とまって、となりを そっと あけた。']
};
const friendSignal={
 watch:{lead:['tilt','首を かしげて、なにかを 見つけた。'],reply:['left','さそわれた ほうを、じっと 見つめた。']},
 play:{lead:['right','くるっと むいて、あそびに さそった。'],reply:['peck','くちばしで トン、と こたえた。']},
 chat:{lead:['left','「ピピッ」と 小さく よんだ。'],reply:['right','そちらを むいて「ピッ」と こたえた。']}
};
const houseAnswer={
 '探検':{watch:['left','いっしょに さがして、見つけた！'],play:['peck','トン、と まねして あそんだ。'],chat:['right','声の ほうへ くるっと むいた。']},
 '水浴び':{watch:['tilt','羽を とめて いっしょに のぞいた。'],play:['right','羽を ふるっと ゆらして こたえた。'],chat:['left','声を きいて そっと ふりむいた。']},
 'おしゃべり':{watch:['left','見つけたものへ 小さく「ピッ」。'],play:['tilt','リズムに あわせて 首を かしげた。'],chat:['right','「ピピッ」と おへんじを した。']},
 '静かな枝':{watch:['left','となりで おなじ ほうを 見た。'],play:['rest','あそぶ 友だちを そっと 見ていた。'],chat:['tilt','じっと 耳を すませた。']}
};
/** A voluntary, two-way encounter; choices have no save, time, RNG, or reward effect. */
export function gardenFriendSignalExchange(context,friendId,choice){
 const f=context?.friends.find(friend=>friend.id===friendId);
 if(!f||!(context.resting?choice==='rest':choice==='house'||choice==='friend'))return null;
 const {bird,name}=context,preference=Object.hasOwn(houseSignal,bird.preference)?bird.preference:'静かな枝';
 const regular=friendSignal[f.favorite];
 if(!regular)return null;
 const house=(reply,role)=>({id:bird.id,name,color:bird.color,stage:bird.stage,role,pose:reply[0],line:reply[1]});
 const friend=(reply,role)=>({id:f.id,name:f.name,color:f.appearance.color,stage:'adult',role,pose:reply[0],line:reply[1]});
 if(choice==='rest')return [house(['rest','となりで ひとやすみ。'],'rest'),friend(['rest','そっと そばに いてくれた。'],'rest')];
 return choice==='house'?[house(houseSignal[preference],'lead'),friend(regular.reply,'reply')]
  :[friend(regular.lead,'lead'),house(houseAnswer[preference][f.favorite],'reply')];
}
function renderGardenFriendSignal(context,selection,friendId,base){
 const friend=context?.friends.find(f=>f.id===friendId);
 if(!friend)return '';
 const choice=selection?.key===context.key&&selection.friendId===friendId?selection.choice:null;
 const exchange=choice?gardenFriendSignalExchange(context,friendId,choice):null;
 const choices=context.resting?[['rest','となりで やすむ']]:[['house','うちの子から あいず'],['friend','友だちを まつ']];
 const buttons=choices.map(([id,label])=>`<button type="button" data-friend-signal-choice="${id}" aria-pressed="${!!exchange&&choice===id}" style="min-height:44px;white-space:normal;overflow-wrap:anywhere">${label}</button>`).join('');
 const result=exchange?`<div data-friend-signal-result="${choice}" tabindex="-1" role="status" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.55rem">${exchange.map(beat=>{
  const portrait=renderGardenBirdSprite(beat.color,beat.id,{base,stage:beat.stage,pose:beat.pose}).replace('data-garden-bird-id=','data-companion-observation-portrait=');
  return `<div data-friend-signal-bird="${esc(beat.id)}" data-friend-signal-role="${beat.role}" data-friend-signal-pose="${beat.pose}"><span aria-hidden="true" style="display:block;width:48px;margin:auto">${portrait}</span><p class="finch-garden-empty" style="margin:0;text-align:left;overflow-wrap:anywhere"><strong>${esc(beat.name)}</strong><br>${esc(beat.line)}</p></div>`;
 }).join('')}</div>`:'';
 return `<section data-friend-signal-key="${esc(context.key)}" style="margin-top:.65rem"><p class="finch-bookmark-title">${esc(context.name)}と あいず</p><div class="finch-garden-actions" style="display:grid;grid-template-columns:repeat(${choices.length},minmax(0,1fr));margin:.15rem 0" role="group" aria-label="${esc(friend.name)}と あいず">${buttons}</div>${result}</section>`;
}

export function renderFinchGarden(w,{system=encounterSystem,base='/buncho-ureshi/',selectedBirdId=null,crowWarning=null,companionDraft=null,companionMessage='',expeditionCelebration=null,showcaseCelebration=null,familyGuide=null,guideChoice=null,companionObservation=null,companionChoice=null,companionWaterBird=null,friendObservation=null,familyWater=null,familyGlade=null,friendSignalContext=null,friendSignalSelection=null,now=Date.now()}={}){
 const g=w.encounters.garden,place=gardenById(g.id),scenes=[['grass','草を観察する'],['water','水辺を観察する'],['branch','枝を見上げる'],['song','歌を聴く'],['quiet','ひとやすみ']];
 const crow=crowScene(w,now),friends=crow?.retreat?[]:gardenFriendRoster(w,g.id);
 const encounterNotice=g.open?renderGardenEncounterNotice(w,{now,system}):'';
 // Offer the genuine local clue first, without adding an extra action or changing
 // any engine rule. The remaining observations always keep their relative order.
 const availability=g.open?getGardenEncounterAvailability(w):null;
 const hinted=encounterNotice&&availability?.reason==='ready'&&!crow?.retreat&&!raptorScene(w)?.hostile?availability.scene:null;
 const choices=hinted?[...scenes.filter(([id])=>id===hinted),...scenes.filter(([id])=>id!==hinted)]:scenes;
 return `<section class="finch-garden"${g.open?' data-garden-dock-readable':''}${actorTerrainFor(place.id)?'':place.id==='bird-zebra-finch'?' data-garden-shared-play="proof"':place.id==='bird-masked-finch'?' data-garden-masked-play="candidate"':''} data-garden-world="${esc(w.worldId)}" data-garden-revision="${w.revision}" aria-labelledby="finch-garden-title"><header><h3 id="finch-garden-title" tabindex="-1">${esc(place.name)}</h3><button type="button" data-encounter-back aria-label="庭の鳥図鑑"><span>庭の鳥</span><span>図鑑</span></button></header><div class="finch-garden-selector-wrap"><button type="button" class="finch-garden-scroll" data-garden-scroll="previous" aria-label="前の庭を表示">‹</button><nav class="finch-garden-selector garden-jog" data-garden-jog aria-label="遊びに行く庭。上下に回すと移動"><div class="garden-jog-cylinder"><span data-jog-before aria-hidden="true"></span><button type="button" data-jog-center data-garden-select="${g.id}" aria-current="page">${esc(place.name)}</button><span data-jog-after aria-hidden="true"></span></div><small data-jog-count aria-hidden="true"></small></nav><button type="button" class="finch-garden-scroll" data-garden-scroll="next" aria-label="次の庭を表示">›</button></div>${renderGardenStage(w,{system,base,selectedBirdId,crowWarning,now})}${renderCrowNotice(w,{warning:crowWarning,now})}${renderLeafGift(w,{base})}${renderExpedition(w,{base,celebrationId:expeditionCelebration,familyGuide,guideChoice})}${renderShowcase(w,{base,celebration:showcaseCelebration})}${`<p class="finch-garden-empty">${friends.length?'友達とゆっくり過ごそう。':'いまは静かな庭。ゆっくり観察してみよう。'}</p>`}<div class="finch-garden-dock"><details name="garden-tools" data-garden-details="observe" class="finch-observe-menu">${g.open?'<summary><span class="finch-dock-closed-label"><span class="finch-dock-wide">さがす</span><span class="finch-dock-narrow">みる</span></span><span class="finch-dock-open-label">観察する</span></summary>':'<summary>観察する</summary>'}${g.open&&['komugi','kazaguruma'].includes(g.id)&&!w.paused&&!w.encounters.active&&!w.encounters.queue.length&&!w.encounters.raptor.active&&!crowWarning&&!crowScene(w,now)?.retreat&&!w.guestFriendships?.active&&w.field.place==='home'?'<button type="button" data-guest-action="approach" data-guest-key="'+(g.id==='komugi'?'finches':'cockatiel')+'" style="min-height:44px;white-space:normal">'+(g.id==='komugi'?'きびと あわに 会う':'オカメインコの エドに 会う')+'</button>':''}${friendObservation?renderFriendGardenObservation(friendObservation,base):familyWater?renderFamilyWater(familyWater,base):familyGlade?renderFamilyGlade(familyGlade,base):''}${encounterNotice||'<p class="finch-bookmark-title">庭のしおり</p>'}${!friendObservation&&!familyWater&&companionObservation?.surface==='water'?renderCompanionWater(w,companionObservation,companionChoice,base,companionWaterBird):''}<div class="finch-garden-actions" role="group" aria-label="庭で過ごす">${choices.map(([id,label])=>`<button type="button" data-garden-observe="${id}" aria-pressed="${g.turn>0&&g.scene===id}" ${w.encounters.active||w.encounters.queue.length?'disabled':''}><span class="finch-bookmark-check" aria-hidden="true">${g.turn>0&&g.scene===id?'✓':''}</span><span>${label}</span><span class="finch-bookmark-next" aria-hidden="true">›</span></button>`).join('')}</div>${!friendObservation&&companionObservation&&companionObservation.surface!=='water'?renderCompanionObservation(w,companionObservation,companionChoice,base):''}</details>${renderGardenFriendCards({
  gardenId: place.id,
  gardenName: place.name,
  readableDock: g.open,
  base,
  friends: friends.map(f => ({
    friendId: f.friendId,
    name: f.name,
    affinity: f.affinity,
    personality: f.personality,
    portraitFile: `${f.birdId && w.birds.find(b => b.id === f.birdId)?.stage === 'juvenile' ? 'juvenile-' : ''}${f.color}.webp`,
    memories: f.memories.slice(-3),
    recollection: leafFriendRecollection(w,f.friendId),
    signalHtml: renderGardenFriendSignal(friendSignalContext,friendSignalSelection,f.friendId,base),
    actions: place.actions.map(([kind, label]) => ({kind, label, disabled: false, disabledReason: ''}))
  }))
})}${renderCompanionSettings(w,{draft:companionDraft,message:companionMessage,base,readableDock:g.open})}${renderGardenAboutBooklet({themeId:place.music.themeId,base,readableDock:g.open,name:place.name,description:place.description,landform:place.landform,art:(place.background.releaseReady||place.background.trialAvailable)?(()=>{const a=place.background.landscape||place.background;return {src:new URL(base,'https://booklet.invalid/').pathname+a.src.replace(/\.png$/,'.screen.webp')+'?v='+a.sha256.slice(0,12),width:a.width,height:a.height,alt:place.description};})():null})}</div></section>`;
}
