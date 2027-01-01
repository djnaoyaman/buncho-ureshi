// Diary cards are a read-only presentation of committed F3 garden activity.
// Buttons are only rendered for viable exact-resident tokens; the host still
// authenticates actual rendered DOM and checks eligibility in its transaction.
import {guestGardenDiaryRows,guestGardenRecallToken} from './guest-garden-recall.js';
import {GUEST_HOMES} from './guest-friend-story-data.js';

const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const day=tick=>`ゲームの ${Math.floor(tick/24)+1}日目 ${tick%24}時`;
const species={'society-finch':'十姉妹','cockatiel':'オカメインコ'};
const controlStyle='box-sizing:border-box;display:block;width:100%;min-height:44px;padding:8px;white-space:normal;overflow-wrap:anywhere;line-height:1.45';

export function renderGuestGardenRecallDiary(world,birdId=null,ui){
  const rows=guestGardenDiaryRows(world,birdId);
  if(!rows.length)return '';
  const resident=ui?.diaryBird??ui?.selected;
  // Keep the selected resident's actionable cards above archived read-only rows.
  const head=rows.filter(m=>m.residentId===resident);
  const ordered=[...head,...rows.filter(m=>m.residentId!==resident)];
  const row=m=>{
    const token=m.residentId===resident&&guestGardenRecallToken(world,ui,m.sourceKey,'same');
    const other=token&&guestGardenRecallToken(world,ui,m.sourceKey,'other');
    const next=GUEST_HOMES[m.householdId].cues.find(c=>c.id!==m.cueId);
    const button=(mode,label,topic)=>`<button type="button" data-guest-recall-key="${esc(m.sourceKey)}" data-guest-recall-mode="${mode}" style="${controlStyle}">${label}<br><small>${esc(topic)}</small></button>`;
    const controls=token&&other?`<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:6px;margin-top:6px">${button('same','おなじものを 見にいく',m.cueLabel)}${button('other','べつのものを さがしにいく',next.label)}</div>`:'';
    return `<li data-guest-garden-memory="${esc(m.sourceKey)}" style="overflow-wrap:anywhere"><strong>${esc(m.gardenLabel)}</strong>
      <p><bdi>${esc(m.residentName)}</bdi>（文鳥・番号 ${esc(m.residentNumber)}）</p>
      <p>${esc(m.speakerName)}（${esc(species[m.speakerSpeciesId])}）と ${esc(m.cueLabel)}</p>
      <p>${esc(m.choiceLabel)}</p><time>${esc(day(m.tick))}</time>${controls}</li>`;
  };
  return `<section class="leaf-gift leaf-gift-diary" data-guest-garden-diary="${esc(birdId??'all')}"><h4>さいごの 庭の おもいで</h4>
    <ol class="game-diary" style="overflow-wrap:anywhere">${ordered.slice(0,4).map(row).join('')}</ol>
    ${ordered.length>4?`<details data-game-details="guest-garden-recall-rest"><summary>つづきの きろくも みる</summary><ol class="game-diary" style="overflow-wrap:anywhere">${ordered.slice(4).map(row).join('')}</ol></details>`:''}</section>`;
}
