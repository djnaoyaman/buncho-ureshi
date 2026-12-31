// B06: a view-only extension of the existing swing-sky-cozy window game.
// No DOM, storage, clock, world mutation, currency, reward or randomness.
export const WINDOW_CHOICE_ID = 'swing-sky-cozy';
export const WINDOW_CHOICE_PHOTO = 'dew-swing-v6.webp';
const sides = ['leaf','water'];
const stages = ['adult','juvenile'];
const colors = ['white','sakura','silver','cinnamon'];
const preferences = ['水浴び','おしゃべり','探検','静かな枝'];
const styles = ['legacy','ask','watch'];
const validKey = x => typeof x === 'string' && x.length > 0 && x.length <= 4096;
const integer = x => Number.isSafeInteger(x) && x >= 0;
const stat = x => Number.isFinite(x) && x >= 0 && x <= 100;
const traits = b => [b.personality?.curiosity,b.personality?.sociability,b.personality?.caution];
const freeze = x => {
  if(x && typeof x === 'object' && !Object.isFrozen(x)){
    Object.values(x).forEach(freeze);
    Object.freeze(x);
  }
  return x;
};
function ownedWindow(w){
  const id=w.decor?.equipped?.swing;
  if(id!==WINDOW_CHOICE_ID || !Array.isArray(w.decor?.inventory))return false;
  const items=w.decor.inventory.filter(x=>x?.id===id);
  return items.length===1 && items[0].slot==='swing' && items[0].color==='sky' && items[0].tier==='cozy';
}
// All live booleans/keys belong to the actual controller (never the DOM).
// Conservative addition: when this extra game can't open, keep native entry.
function live(w,b,c){
  if(!w || !b || !c || c.nativeReady!==true || c.alive!==true || c.visible!==true ||
    c.tabCurrent!==true || c.sheetOpen!==true || c.pending!==false || c.moving!==false ||
    c.panel!=='garden' || c.selectedId!==b.id ||
    ![c.viewKey,c.turnKey,c.tabKey,w.worldId,b.id].every(validKey) ||
    !integer(w.revision) || !integer(b.bornTick) ||
    !Array.isArray(w.birds) || !w.birds.includes(b) ||
    w.birds.filter(x=>x?.id===b.id).length!==1 ||
    b.home!=='resident' || !stages.includes(b.stage) || !colors.includes(b.color) ||
    !preferences.includes(b.preference) || !traits(b).every(stat) ||
    ![b.needs?.food,b.needs?.energy].every(x=>stat(x)&&x>=60) ||
    typeof b.action?.kind!=='string' || b.action.kind==='nest' ||
    w.field?.place!=='home' || w.field.hostId!==null || w.guestFriendships?.active ||
    w.encounters?.garden?.open || w.encounters?.raptor?.active || w.encounters?.active ||
    w.encounters?.queue?.length || !Array.isArray(w.lifecycle?.birds) || !ownedWindow(w))return null;
  const life = w.lifecycle.birds.filter(x=>x?.birdId===b.id);
  if(life.length!==1 || life[0].death || life[0].condition ||
    w.lifecycle.birds.some(x=>x.condition && w.birds.some(a=>a.id===x.birdId&&a.home==='resident')))return null;
  const [curiosity,social,caution]=traits(b);
  const nativeShy=caution>Math.max(curiosity,social);
  const quiet=nativeShy||b.preference==='静かな枝';
  const profile=quiet?'quiet':b.preference==='水浴び'?'water':b.preference==='おしゃべり'?'social':'explorer';
  // Same ordinary idle tick is allowed only through explicit verified own-poll.
  // Values that affect the frame (identity, readiness, preference, personality,
  // stage, selected equipment and view generation) must still match.
  const identity=JSON.stringify(['B06',w.worldId,b.id,b.bornTick,b.stage,b.color,b.preference,
    ...traits(b),WINDOW_CHOICE_ID,c.viewKey,c.turnKey,c.tabKey]);
  return {identity,key:JSON.stringify([identity,w.revision]),revision:w.revision,birdId:b.id,
    profile,nativeShy,likesLeaf:nativeShy||b.preference==='静かな枝'||b.preference==='おしゃべり',stage:b.stage};
}
const start={leaf:0,water:0,last:null,focus:null,style:'legacy'};
function validFrame(f){
  return !!f&&[f.leaf,f.water].every(n=>integer(n)&&n<=2)&&
    (f.last===null||sides.includes(f.last))&&(f.focus===null||sides.includes(f.focus))&&
    styles.includes(f.style)&&(f.last===null||f[f.last]>0)&&
    (f.style!=='legacy'||f.focus===f.last)&&
    (f.style==='legacy'||f.focus!==null);
}
function subject(l,f){
  if(l.profile==='quiet'||l.profile==='social')return 'leaf';
  if(l.profile==='water')return 'water';
  if(f.leaf!==f.water)return f.leaf<f.water?'leaf':'water';
  if(f.focus)return f.focus==='leaf'?'water':'leaf';
  return l.likesLeaf?'leaf':'water';
}
function nativeCaption(f){
  return !f.last?'あかい てん。なにかな？':f.last==='leaf'?
    (f.leaf===2?'はねが ひらいた！':'てんとうむしだ！'):
    (f.water===2?'くるりと ふりむいた！':'きんぎょだ！');
}
function scene(l,f){
  // These are the EXISTING dewPlay two lenses and existing pose names.
  const target=f.focus||(l.likesLeaf?'leaf':'water'),left=target==='leaf';
  const distant=f.style==='legacy'?l.nativeShy:l.profile==='quiet';
  const caption=nativeCaption(f);
  const noun=target==='leaf'?'木のは':'水べ';
  const glimpse=f[target]===0?'あかい てん。':nativeCaption({...f,last:target});
  let line=caption+(f.last&&f.leaf<2&&f.water<2?' もういちど おすと？':'');
  if(f.style==='ask'){
    line=l.profile==='quiet'?noun+'を はなれて じーっ。':
      l.profile==='social'?'ピピッ。'+noun+'を 見てる。 '+glimpse:
      l.profile==='water'?'水べを のぞきこんだよ。 '+glimpse:
      noun+'に きょうみしんしん。 '+glimpse;
  }else if(f.style==='watch'){
    line=(l.profile==='quiet'?'すこし はなれて いっしょに。 ':'いっしょに じーっ。 ')+glimpse+
      (f[target]===2?' そのまま ながめてる。':'');
  }
  return {target,pose:left?'left':'right',marginLeft:distant?(left?29:46):(left?14:61),
    distance:distant?'far':'near',focusLabel:noun+'を 見てる',caption:line,
    lensStages:{leaf:f.leaf,water:f.water},last:f.last};
}
function options(asked,closed){
  if(closed)return [];
  return [{id:'leaf',label:'木のは'},{id:'water',label:'水べ'},
    ...(!asked?[{id:'ask-bird',label:'どっちが きになる？'}]:[]),
    {id:'watch',label:'いっしょに じっと みる'},{id:'close',label:'おしまい'}];
}
function snapshot(l,f,seq,asked,closed){
  const frame={leaf:f.leaf,water:f.water,last:f.last,focus:f.focus,style:f.style};
  return freeze({version:1,key:l.key,identity:l.identity,revision:l.revision,
    birdId:l.birdId,profile:l.profile,seq,asked,closed,frame,
    token:JSON.stringify([l.key,seq,asked,closed,frame]),scene:scene(l,frame),
    options:options(asked,closed),canStop:true});
}
function canonical(l,t){
  if(!l || t?.version!==1 || t.key!==l.key || t.identity!==l.identity || t.revision!==l.revision ||
    t.birdId!==l.birdId || t.profile!==l.profile || !integer(t.seq) ||
    typeof t.asked!=='boolean' || typeof t.closed!=='boolean' || !validFrame(t.frame) ||
    (t.frame.style==='ask'&&!t.asked))return null;
  const s=snapshot(l,t.frame,t.seq,t.asked,t.closed);
  return s.token===t.token?s:null;
}
export function openWindowChoice(w,b,c){
  const l=live(w,b,c);
  return l?snapshot(l,start,0,false,false):null;
}
export function currentWindowChoice(w,b,c,t){return canonical(live(w,b,c),t);}
export function advanceWindowChoice(w,b,c,t,expected,action){
  const l=live(w,b,c),s=canonical(l,t);
  if(!s||s.closed||s.token!==expected||s.seq===Number.MAX_SAFE_INTEGER||
    !s.options.some(x=>x.id===action))return null;
  const f={...s.frame};
  let asked=s.asked;
  if(action==='close')return snapshot(l,f,s.seq+1,asked,true);
  if(sides.includes(action)){
    // Original useDew semantics, including repeated 1 <-> 2.
    f[action]=f[action]===1?2:1;
    f.last=f.focus=action;
    f.style='legacy';
  }else if(action==='ask-bird'){
    // One self-led choice per opening. Quiet birds can keep their distance:
    // a glance (not forced approach, not a failed attempt).
    asked=true;
    const chosen=subject(l,f);
    f.focus=chosen;
    if(l.profile!=='quiet'){
      f[chosen]=Math.max(1,f[chosen]);
      f.last=chosen;
    }
    f.style='ask';
  }else if(action==='watch'){
    // Watch the SAME focus; no surprise swap. Stages saturate at two.
    const target=f.focus||subject(l,f);
    f.focus=f.last=target;
    f[target]=Math.min(2,f[target]+1);
    f.style='watch';
  }else return null;
  return snapshot(l,f,s.seq+1,asked,false);
}
// Controller may perform this only after it proves *its own* completed poll
// with no concurrent mutation, import, tab switch, movement or stale DOM event.
export function refreshOwnWindowPoll(w,b,c,t,previousRevision){
  const l=live(w,b,c);
  if(!l||c.sameOwnerPoll!==true||!integer(previousRevision)||l.revision<=previousRevision||
    t?.identity!==l.identity||t.revision!==previousRevision)return null;
  const prev=canonical({...l,key:JSON.stringify([l.identity,previousRevision]),revision:previousRevision},t);
  return prev&&!prev.closed?snapshot(l,prev.frame,prev.seq,prev.asked,false):null;
}
