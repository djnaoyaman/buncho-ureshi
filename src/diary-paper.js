import {allBirds} from './world-birds.js';
import { eventText } from './engine.js';
import {homeDiscoveryMemory,familyDiscoveryMemory} from './garden-expedition.js';
import { FURNITURE_FORMS } from './furniture-forms.js';
import {soloWaterArtMemory,companionWaterScenes} from './garden-companion-memory.js';

const IMPORTANT = new Set(['pair', 'egg', 'hatch', 'grow', 'adopt', 'movein', 'depart','death','succession']);
const CARD = new Set(['egg', 'hatch', 'grow', 'pair']);
const SOCIAL_CARD = new Set(['play', 'bath']);
// Everyday play records retain participant IDs, not their historical appearance.
function socialParticipants(e,roster){
  if(!(SOCIAL_CARD.has(e?.kind)||familyDiscoveryMemory(e))||!Array.isArray(e.ids)||e.ids.length!==2||e.ids[0]===e.ids[1])return null;
  const pair=e.ids.map(id=>roster.get(id));
  return pair.every(b=>b&&['egg','chick','juvenile','adult'].includes(b.stage))?pair:null;
}
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const day = tick => Number.isFinite(tick) ? `${Math.floor(tick / 24) + 1}日目 ${tick % 24}時` : '時刻の記録なし';

// The journal stores IDs and growth stages, not a second copy of the save.
// As in the diary, display the current name; don't infer a former name.
export function gameCardSeed(world,b,e) {
  const roster=new Map(allBirds(world).map(member=>[member.id,member]));
  const cast=new Map();
  const add=(member,stage=member?.stage)=>{
    if(member && !cast.has(member.id) && ['egg','chick','juvenile','adult'].includes(stage)){
      const {id,name,color}=member;
      cast.set(id,{id,name,color,stage});
    }
  };
  const social=socialParticipants(e,roster),family=familyDiscoveryMemory(e),discovery=homeDiscoveryMemory(e);
  const water=soloWaterArtMemory(e);
  if(water){
    add(roster.get(e.ids[0]),water.stage);
  }else if(discovery){
    add(roster.get(e.ids[0]));
  }else if(social){
    for(const member of social)add(member);
  }else if(e){
    const stage=e.kind==='egg'?'egg':e.kind==='hatch'?'chick':e.kind==='pair'?'adult':e.data?.stage;
    if(stage)add(b,stage);
    // Only adults can pair and become parents. Don't add a later partner.
    const others=e.kind==='pair'?e.ids.slice(1,2):e.ids.length>1?e.ids.slice(1,3):b?.parents||[];
    for(const id of others)add(roster.get(id),'adult');
  }else if(b){
    add(b);
    add(roster.get(b.partner));
    for(const id of b.parents)add(roster.get(id));
    // A profile card belongs to this bird. Only add relatives from the same home,
    // never unrelated housemates (even when two birds share a name).
    for(const member of roster.values()){
      if(member.home!=='resident')continue;
      if(member.parents?.includes(b.id)){
        add(member);
        for(const id of member.parents){
          const parent=roster.get(id);
          if(parent?.home==='resident')add(parent);
        }
      }else if(member.parents?.some(id=>b.parents.includes(id))){
        add(member);
      }
    }
  }
  const birds=[...cast.values()];
  // The event remembers the toy and both actual reactions. Never substitute
  // today's equipped toy or guess a reaction for an older play record.
  const reunion=social&&typeof e.condition==='string'&&e.condition.startsWith('再会：');
  const condition=reunion?e.condition.slice('再会：'.length):e?.condition;
  const toyName=social&&e.kind==='play'&&typeof condition==='string'&&condition.startsWith('おもちゃ：')?condition.slice('おもちゃ：'.length):null;
  const toyMemory=FURNITURE_FORMS.toy.includes(toyName)&&typeof e.result==='string'&&/^(おしゃべり|たんけん|そっと見ていた)／(おしゃべり|たんけん|そっと見ていた)$/.test(e.result)
    ?{name:toyName,reactions:e.result.split('／')}:null;
  return {
    title:water?companionWaterScenes[water.choice]+'を 見た日':family?family.observation+'を うけついだ日':discovery?discovery.observation+'を見せた日':reunion?(toyMemory?toyMemory.name+'でまた会えた日':e.kind==='bath'?'また会えた日の水浴び':'また会えた日'):toyMemory?toyMemory.name+'で遊んだ日':social?(e.kind==='bath'?'いっしょに水浴び':'いっしょに遊んだ日'):e?eventText(world,{...e,data:e.data||{}}):b.name+'の家族',
    name:b?.name||'',names:birds.map(member=>member.name),birds,
    date:day(e?.tick??world.tick),event:e?.kind||'family',
    ...(family?{observation:family.path+':'+family.approach,familyReactions:family.reactions}:{}),
    ...(discovery?{observation:discovery.path+':'+discovery.approach,homeReaction:e.result}:{}),
    ...(toyMemory?{toyMemory}:{}),
    ...(water?{waterMemory:{choice:water.choice,reaction:water.reply[1]}}:{}),source:'game',caption:'おもちの文鳥ぐらし・ゲームの記念カード'
  };
}

// Read-only presentation. portrait is trusted application HTML, never saved HTML.
function diaryRows(world, portrait = () => '', birdId = null, artReplay = () => null) {
  const birds = Array.isArray(world?.birds) ? allBirds(world) : [];
  // Index the read-only roster once. eventText only needs the participants
  // of the current event; do not rebuild the full archive for every name.
  const byId = new Map(birds.map(b => [b.id, b]));
  const dates = new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric'
  });
  const events = Array.isArray(world?.events) ? world.events : [];
  const all=[...new Map([...(world.journal||[]),...events].map(e=>[e.id,e])).values()].sort((a,b)=>b.tick-a.tick||Number(b.id.slice(1))-Number(a.id.slice(1))).filter(e=>!birdId||(Array.isArray(e.ids)&&e.ids.includes(birdId)));
  const journalIds=new Set((world.journal||[]).map(e=>e.id));
  const important = all.filter(e => IMPORTANT.has(e?.kind)).slice(0, 12);
  const row = (record, scope, keyScope = scope) => {
    const e = record && typeof record === 'object' ? record : {};
    const ids = Array.isArray(e.ids) ? e.ids : [];
    // Normalization is local only; old/error records are still visible and never repaired here.
    const text = eventText({ birds: ids.map(id => byId.get(id)).filter(Boolean) }, { ...e, ids, data: e.data || {} });
    const date = typeof e.at === 'number' && Number.isFinite(e.at) ? new Date(e.at) : null;
    const validDate = date && Number.isFinite(date.getTime());
    const legacy=e.id?.startsWith('legacy-pair-')||Number(e.id?.slice(1))<=(world.clock?.legacyEventMax??-1);
    const dateLabel = validDate ? dates.format(date)+(legacy?'（旧時計の記録）':'') : '日時の記録なし';
    const subject = byId.get(ids[0]);
    const stage = e.kind === 'egg' ? 'egg' : e.kind === 'hatch' ? 'chick' : e.kind === 'grow' && ['chick','juvenile','adult'].includes(e.data?.stage) ? e.data.stage : subject?.stage;
    // Pass only copied visual fields, not a mutable reference to a saved bird.
    const art = scope === 'milestone' && subject ? portrait({ id: subject.id, name: subject.name, color: subject.color, stage }) : '';
    const image = scope === 'milestone' ? (art ? `<figure class="diary-paper-portrait"><div aria-hidden="true">${art}</div><figcaption>${esc(subject.name)}</figcaption></figure>` : `<p class="diary-paper-no-portrait">${esc(subject?.name || '文鳥')}の記録</p>`) : '';
    const original=e.kind==='room-art-gesture'&&journalIds.has(e.data?.sourceId);
    const comparison=original?artReplay(e):null;
    const replay=comparison?`<button type="button" data-game-replay-art="${esc(e.id)}" data-game-replay-frame="${esc(comparison.frameId)}">いまの しぐさを 見る</button>${comparison.reply?`<p class="diary-paper-event" data-diary-now="${esc(e.id)}" role="status" tabindex="-1"><strong>いま</strong> ${esc(comparison.reply)}</p>`:''}`:'';
    return `<li class="diary-paper-entry"><time${validDate ? ` datetime="${date.toISOString()}"` : ''}>${esc(day(e.tick))}<span class="diary-paper-date">${esc(dateLabel)}</span></time><p class="diary-paper-event">${comparison?'<strong>まえ</strong> ':''}${esc(text)}</p>${replay}${image}<details data-game-details="diary-${keyScope}-${esc(e.id)}"><summary>くわしく</summary><p>${esc(e.condition)}。${esc(e.result)}。</p><p>${esc(dateLabel)}</p></details>${(CARD.has(e.kind)||scope==='all'&&!keyScope.endsWith('-highlight')&&(socialParticipants(e,byId)||homeDiscoveryMemory(e))) ? `<button type="button"${SOCIAL_CARD.has(e.kind)?' class="diary-social-card"':''} data-game-event-art="${esc(e.id)}">${SOCIAL_CARD.has(e.kind)?'今のすがたで記念カード':'記念カード'}</button>` : ''}${original?`<button type="button" data-game-event-art="${esc(e.data.sourceId)}">もとの思い出を 工房でひらく</button>`:''}</li>`;
  };
  // Give a short choice of real recent moments, without a second diary or save.
  const recent=[];
  for(const e of all){
    const pair=socialParticipants(e,byId)||(homeDiscoveryMemory(e)&&byId.has(e.ids[0])?[byId.get(e.ids[0])]:null);
    if(pair)recent.push({e,pair});
    if(recent.length===3)break;
  }
  const recentPlay=recent.length?`<h4>いっしょに遊んだ思い出</h4><p class="game-small">今のすがたで、思い出の絵をつくろう。</p><ul class="game-diary diary-paper-play">${recent.map(({e,pair})=>`<li><p class="diary-paper-event">${esc(eventText({birds:pair},{...e,data:e.data||{}}))}</p><p>${esc(day(e.tick))}</p><button type="button" class="diary-social-card" data-game-event-art="${esc(e.id)}">記念カードをつくる</button></li>`).join('')}</ul>`:'';
  const gestures=all.filter(e=>e.kind==='room-art-gesture').slice(0,3);
  const savedGestures=gestures.length?`<section data-diary-art-gestures><h4>絵を見たときの しぐさ</h4><ol class="game-diary diary-paper-pages">${gestures.map(e=>row(e,'gesture')).join('')}</ol></section>`:'';
  return {all, important, row, recentPlay,savedGestures};
}

/** Every retained entry stays in the native full-diary disclosure, in its
 * original order. The live screen may defer these rows until the child opens
 * it; the default full markup is also useful for static consumers.
 * otherMemories and individualMemories are trusted application-rendered HTML, never saved HTML. */
export function renderDiaryPaper(world, {portrait = () => '', deferFull = false, otherMemories = '', individualMemories = '', birdId = null, artReplay} = {}) {
  const bird=birdId&&Array.isArray(world?.birds)?allBirds(world).find(b=>b.id===birdId):null;
  const {all, important, row, recentPlay,savedGestures} = diaryRows(world, portrait, bird?.id,artReplay);
  if(bird){
    const art=portrait({id:bird.id,name:bird.name,color:bird.color,stage:bird.stage});
    const key=esc(bird.id),highlights=important.length?important:all.slice(0,6);
    return `<section class="diary-paper" data-diary-focus="${key}"><header class="diary-paper-heading diary-paper-focus-heading">${art?`<figure class="diary-paper-portrait diary-paper-focus-portrait" aria-hidden="true"><div>${art}</div></figure>`:''}<h3>${esc(bird.name)}の思い出</h3></header><div class="diary-paper-focus-nav"><button type="button" data-game-select="${key}">紹介へ戻る</button><button type="button" data-game-panel="diary">みんなの日記</button></div><details class="game-full-diary" data-game-details="full-diary-${key}" data-diary-bird="${key}"><summary>この子の日記 · ${all.length}件</summary><ol class="game-diary diary-paper-all"${deferFull?' data-diary-deferred':''}>${deferFull?'':all.map(e=>row(e,'all','bird-'+key+'-all')).join('')}</ol></details>${individualMemories}${savedGestures}${recentPlay}<h4 class="diary-paper-milestone-heading">${important.length?'大切なできごと':'最近のできごと'}</h4><ol class="game-diary diary-paper-pages">${highlights.map(e=>row(e,important.length?'milestone':'all','bird-'+key+'-highlight')).join('')||'<li class="diary-paper-empty">これから、この子の思い出が残っていくよ。</li>'}</ol></section>`;
  }
  return `<section class="diary-paper"><header class="diary-paper-heading"><h3>文鳥たちの日記</h3></header><details class="game-full-diary" data-game-details="full-diary"><summary>すべての日記 · ${all.length}件</summary><ol class="game-diary diary-paper-all"${deferFull?' data-diary-deferred':''}>${deferFull?'':all.map(e => row(e, 'all')).join('')}</ol><p class="game-small">日常は新しい240件、大切な出来事はずっと保存します。名前と家系は名簿にも残ります。</p></details>${otherMemories}${savedGestures}${recentPlay}<h4 class="diary-paper-milestone-heading">大切なできごと</h4><ol class="game-diary diary-paper-pages">${important.map(e => row(e, 'milestone')).join('') || '<li class="diary-paper-empty">家族の節目が、ここに残ります。</li>'}</ol></section>`;
}

export function populateFullDiary(details, world,artReplay) {
  if(!details?.open || !details.isConnected) return false;
  const list=details.querySelector(':scope > .diary-paper-all[data-diary-deferred]');
  if(!list) return false;
  const birdId=details.dataset.diaryBird||null;
  if(birdId&&!allBirds(world).some(b=>b.id===birdId))return false;
  const {all, row} = diaryRows(world,undefined,birdId,artReplay);
  list.innerHTML=all.map(e=>row(e,'all',birdId?'bird-'+esc(birdId)+'-all':'all')).join('');
  list.removeAttribute('data-diary-deferred');
  return true;
}
