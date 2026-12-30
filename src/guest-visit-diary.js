// C-F3-DIARY01: read-only projection of the last committed home activity.
// Input must be the host's already validated World. This module never initializes
// the namespace, writes a journal row, grants an invitation, or makes a visit.
import {guestSprite} from './friend-sprites.js';
import {allBirds} from './world-birds.js';
import {validateGuestFriendships} from './guest-friend-story.js';
import {GUEST_BIRDS,GUEST_HOMES,GUEST_HOUSE_KEYS} from './guest-friend-story-data.js';

const speciesLabel=Object.freeze({'society-finch':'十姉妹','cockatiel':'オカメインコ'});
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const day=tick=>`ゲームの ${Math.floor(tick/24)+1}日目 ${tick%24}時`;
const guestLabel=id=>{
  const b=GUEST_BIRDS[id];
  return {id,name:b.name,speciesId:b.speciesId,speciesLabel:speciesLabel[b.speciesId]};
};

/**
 * null/omitted birdId = everyone; non-null = exact historical resident ID.
 * One row per household and resident, only if lastVisit exists. A later visit
 * without an activity must not overwrite the previous saved choice.
 * Names are current roster labels, not an alleged historical name or pose.
 * Guest IDs remain separate from real bird IDs; these DTOs are NOT journal
 * events, album seeds, or instructions to migrate or modify a save.
 */
export function guestVisitDiaryProjection(world,birdId=null){
  if(!world||!Object.hasOwn(world,'guestFriendships'))return [];
  if(birdId!==null&&typeof birdId!=='string')return [];
  const s=world.guestFriendships;
  try {
    // Validate once, even in a large historical archive. Do not call the
    // per-memory validator for every row or recover selected pieces of a bad save.
    validateGuestFriendships(s,world);
    const roster=new Map(allBirds(world).map(b=>[b.id,b]));
    if(birdId!==null&&!roster.has(birdId))return [];
    const rows=[];
    for(const key of GUEST_HOUSE_KEYS){
      const home=GUEST_HOMES[key];
      for(const book of s.homes[key]){
        if(birdId!==null&&book.birdId!==birdId)continue;
        const mark=book.lastVisit;
        if(!mark)continue;
        const resident=roster.get(book.birdId),play=home.plays.find(p=>p.id===mark.playId);
        rows.push({
          memoryKey:`f3:${key}:${book.birdId}:${mark.visitNo}`,
          worldId:world.worldId,
          householdId:key,householdTitle:home.title,
          residentId:book.birdId,residentDisplayName:resident.name,
          residentNumber:book.birdId.slice(1),
          guestIds:[...home.hostIds],speaker:guestLabel(mark.speakerId),
          playId:mark.playId,playLabel:play.label,
          choice:mark.choice,choiceLabel:play[mark.choice],
          visitNo:mark.visitNo,tick:mark.tick,dayLabel:day(mark.tick)
        });
      }
    }
    // Same-tick rows have no recorded global sequence. Use a stable identity
    // tie-break only, not visit count (counts from different homes are unrelated).
    return rows.sort((a,b)=>b.tick-a.tick||
      Number(a.residentNumber)-Number(b.residentNumber)||
      GUEST_HOUSE_KEYS.indexOf(a.householdId)-GUEST_HOUSE_KEYS.indexOf(b.householdId));
  }catch{return [];}
}

/**
 * Optional pure HTML adapter for renderDiaryPaper's trusted otherMemories /
 * individualMemories slots. No controls, image replay, event IDs or timestamps
 * that the save does not contain. User-visible names are always escaped.
 */
export function renderGuestVisitDiary(world,birdId=null){
  const rows=guestVisitDiaryProjection(world,birdId);
  if(!rows.length)return '';
  const portrait=id=>{
    const sprite=guestSprite(id,null,{context:'memory'});
    const path=new URL('../game-art/guest-friends/'+sprite.file,import.meta.url).href;
    return `<img data-guest-diary-art="${id}" src="${path}" alt="${esc(sprite.name)}" width="55" height="66" style="display:inline-block;width:55px!important;height:66px!important;max-width:55px!important;max-height:66px!important;object-fit:contain;vertical-align:bottom" loading="lazy">`;
  };
  const row=m=>`<li data-guest-diary-memory="${esc(m.memoryKey)}">
    <div style="display:flex;gap:6px;flex-wrap:wrap">${m.guestIds.map(portrait).join('')}</div>
    <strong>${esc(m.householdTitle)}</strong>
    <p>${esc(m.residentDisplayName)}（文鳥・番号 ${esc(m.residentNumber)}）</p>
    <p>${esc(m.speaker.name)}（${esc(m.speaker.speciesLabel)}）と ${esc(m.playLabel)}</p>
    <p>えらんだ 遊び　${esc(m.choiceLabel)}</p>
    <time>${esc(m.dayLabel)}</time>
  </li>`;
  return `<section class="leaf-gift leaf-gift-diary" data-guest-visit-diary="${esc(birdId??'all')}">
    <h4>庭で 出会った 友だちのおうち</h4>
    <p class="game-small">おうちごとに、さいごに あそんだ日の きろく。</p>
    <ol class="game-diary" style="overflow-wrap:anywhere">${rows.slice(0,4).map(row).join('')}</ol>
    ${rows.length>4?`<details data-game-details="guest-diary-rest"><summary>つづきの きろくも みる</summary><ol class="game-diary" style="overflow-wrap:anywhere">${rows.slice(4).map(row).join('')}</ol></details>`:''}
  </section>`;
}
