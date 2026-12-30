/** F3-01 B lane. Presentation-only fixed NPC reactions.
 * The caller owns legal entry, live-world token, persistence and exits.
 * No imports, clock, RNG, writes, rewards, audio, or NPC creation.
 */
const table = Object.freeze({
  finches:Object.freeze({
    gardenId:'komugi',
    friends:Object.freeze(['kibi','awa']),
    choices:Object.freeze([
      Object.freeze({id:'kibi-tap',label:'きびと トントン'}),
      Object.freeze({id:'awa-sway',label:'あわと ゆらゆら'}),
      Object.freeze({id:'watch',label:'そっと みる'})
    ])
  }),
  cockatiel:Object.freeze({
    gardenId:'kazaguruma',
    friends:Object.freeze(['edo-cockatiel']),
    choices:Object.freeze([
      Object.freeze({id:'edo-whistle',label:'くちぶえの まね'}),
      Object.freeze({id:'edo-windmill',label:'かざぐるまを みる'}),
      Object.freeze({id:'watch',label:'そっと みる'})
    ])
  })
});
const names=Object.freeze({kibi:'きび',awa:'あわ','edo-cockatiel':'エド'});
const species=Object.freeze({kibi:'十姉妹',awa:'十姉妹','edo-cockatiel':'オカメインコ'});
const sex=Object.freeze({kibi:'male',awa:'female','edo-cockatiel':'male'});
const colors=new Set(['white','sakura','silver','cinnamon']);
const preferences=new Set(['水浴び','おしゃべり','探検','静かな枝']);
function trait(v){return Number.isFinite(v)&&v>=0&&v<=100;}
function guestProfile(b){
  if(!b||typeof b.id!=='string'||!/^b[1-9]\d{0,8}$/.test(b.id)||
    b.home!=='resident'||!['adult','juvenile'].includes(b.stage)||
    !colors.has(b.color)||!preferences.has(b.preference)||typeof b.name!=='string'||
    !b.name.trim()||!b.personality)return null;
  const {caution,curiosity,sociability}=b.personality;
  if(![caution,curiosity,sociability].every(trait))return null;
  const style=b.preference==='静かな枝'||caution>Math.max(curiosity,sociability)?'quiet':
    (b.preference==='探検'||curiosity>=55&&curiosity>=sociability)?'curious':
    (b.preference==='おしゃべり'||sociability>=55&&sociability>curiosity)?'social':'calm';
  // No age, relationship or preferences of the fixed friends are inferred.
  return {id:b.id,name:b.name,stage:b.stage,color:b.color,style};
}
function checkContext(c){
  if(!c||typeof c.household!=='string'||!Object.hasOwn(table,c.household))return null;
  const family=table[c.household];
  // This only checks the presentation contract. It does NOT permit outing,
  // visiting or recording. A caller must revalidate the real route and safety.
  if(c.scene!=='garden'&&c.scene!=='visit')return null;
  if(c.scene==='garden'&&c.gardenId!==family.gardenId)return null;
  if(c.scene==='visit'&&(c.gardenId!==null||c.invited!==true))return null;
  const guest=guestProfile(c.guest);
  if(!guest)return null;
  return {household:c.household,scene:c.scene,guest,family};
}
function options(f){return f.choices.map(({id,label})=>({id,label}));}
function npc(id,gesture,facing,x,y,crest=null){
  // assetIntent is a semantic lookup key for A's separate approved art.
  // No mirroring, recoloring, or reuse of the retired yellow Edo atlas crop.
  const approvedReference=id==='edo-cockatiel'?
    (facing==='front'?'edo-cockatiel-natural-front':'edo-cockatiel-natural-side'):id;
  return {role:'fixed-friend',id,name:names[id],species:species[id],sex:sex[id],
    gesture,facing,foot:{x,y},crest,assetIntent:id+':'+gesture,approvedReference};
}
function resident(b,gesture,pose,x,y,look){
  return {role:'resident',id:b.id,name:b.name,species:'文鳥',stage:b.stage,color:b.color,
    gesture,pose,look,foot:{x,y}};
}
function residentReaction(guest,choice,household){
  const side=household==='finches'?'left':'right',quiet=guest.style==='quiet',watch=choice==='watch';
  const x=household==='finches'?
    (quiet?309:watch?305:guest.style==='social'?274:guest.style==='curious'?268:291):
    (quiet?54:watch?58:guest.style==='social'?98:guest.style==='curious'?104:78);
  const y=quiet||watch?166:152;
  if(quiet)return {actor:resident(guest,'look-from-here',side,x,y,side),
    line:'は、すこし はなれて かおを むけたよ。'};
  if(watch)return {actor:resident(guest,'rest','rest',x,y,null),line:'は、ここで ゆっくり ひとやすみ。'};
  if(guest.style==='social'){
    const answers={
      'kibi-tap':'は、小さな「ピッ」で あいずを かえしたよ。',
      'awa-sway':'は、あわと おなじ ほうを むいたよ。',
      'edo-whistle':'は、「ピッ」と こえを かえしたよ。',
      'edo-windmill':'は、エドと おなじ ほうを むいたよ。'
    };
    return {actor:resident(guest,'reply',side,x,y,side),line:answers[choice]};
  }
  if(guest.style==='curious')return {actor:resident(guest,'observe-near',side,x,y,side),
    line:'は、すこし ちかい ところから よく みたよ。'};
  return {actor:resident(guest,'look',side,x,y,side),line:'は、そばで おだやかに みているよ。'};
}
// Coordinates are a local, aspect-preserving 360×200 play vignette, not garden
// map coordinates. Align the real foot anchor to the point, not image bottom.
function focus(kind,x,y,label){return {kind,x,y,label};}
function frames(family,scene,choice){
  const garden=scene==='garden';
  if(family==='finches'){
    switch(choice){
      case 'kibi-tap':return {
        cue:focus('wood',216,106,garden?'木の さく':'木の えだ'),
        actors:[npc('awa','listen','right',73,160),npc('kibi','tap','right',153,145)],
        observation:'きびが トン、トン。あわも きいて、そちらを むいた。'
      };
      case 'awa-sway':return {
        cue:focus('wheat',218,85,garden?'ゆれる ほ':'にわの ほ'),
        actors:[npc('kibi','look','right',65,160),npc('awa','sway','right',145,145)],
        observation:'あわが ゆれる ほを みたよ。きびも いっしょに そちらを むいた。'
      };
      case 'watch':return {
        cue:focus('wheat',233,103,garden?'しずかな ほ':'にわの ほ'),
        actors:[npc('awa','look','right',70,160),npc('kibi','settle','right',168,158)],
        observation:'あわと きびは ならんで ほを みているよ。'
      };
    }
  }else{
    switch(choice){
      case 'edo-whistle':return {
        cue:focus('call',162,90,'くちぶえの あいず'),
        actors:[npc('edo-cockatiel','whistle','front',254,158,'upright')],
        observation:'エドが ひょいっと かんうを たてた。くちぶえの あいずだよ。'
      };
      case 'edo-windmill':return {
        cue:focus('windmill',157,85,'かざぐるま'),
        actors:[npc('edo-cockatiel','windmill','left',263,158,'swept-back')],
        observation:'エドが かざぐるまの ほうを むいた。かんうが うしろへ なびいたよ。'
      };
      case 'watch':return {
        cue:focus('windmill',174,105,'かざぐるま'),
        actors:[npc('edo-cockatiel','settle','left',266,169,'swept-back')],
        observation:'エドは ゆっくり かざぐるまを みているよ。'
      };
    }
  }
  return null;
}
export function guestFriendPlayOptions(context){
  const checked=checkContext(context);
  if(!checked)return null;
  const {household,scene,guest,family}=checked;
  return {household,scene,guestId:guest.id,choices:options(family),
    cue:household==='finches'?'きびと あわは、なにを みつけたのかな？':'エドは、どんな あいずを するかな？',
    closeLabel:'おしまい'};
}
export function guestFriendReaction(context,choiceId){
  const checked=checkContext(context);
  if(!checked||!checked.family.choices.some(o=>o.id===choiceId))return null;
  const {household,scene,guest,family}=checked;
  const frame=frames(household,scene,choiceId);
  const reaction=residentReaction(guest,choiceId,household);
  if(!frame)return null;
  return {
    household,scene,guestId:guest.id,choiceId,
    board:{width:360,height:200},
    cue:frame.cue,actors:[...frame.actors,reaction.actor],
    observation:frame.observation,residentLine:reaction.line,
    // Record/advance only through C's authoritative live-world transition. No
    // timestamps, scores, invitation claims, journal IDs or save fields here.
    nextChoices:options(family),closeLabel:'おしまい'
  };
}
