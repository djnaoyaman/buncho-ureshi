// F3-02 B: presentation-only adapter for an AUTHORITATIVELY committed topic.
// Keep B01/F3-01 generic toy APIs unchanged. Never validate or commit a route here.
import {guestFriendReaction} from './guest-friend-reaction.js';
import {guestSprite} from './friend-sprites.js';

const topics=Object.freeze({
  'song-echo':{house:'finches',speaker:'kibi',action:'kibi-tap',cue:{kind:'song',x:216,y:106,label:'きびの うた'},
    listen:'きびの うたが とまると、あわが きびの ほうを みた。',
    chat:'きびが うたの さいごを みじかく くりかえした。',
    together:'きびが「ピッ、ピッ」と うたった。あわも きいている。'},
  'stalk-observation':{house:'finches',speaker:'awa',action:'awa-sway',cue:{kind:'wheat',x:216,y:85,label:'ゆれる ほ'},
    listen:'ほが ゆれると、あわと きびが ほの さきを みた。',
    chat:'あわが ほの さきを みた。きびも 同じ ほを みつけた。',
    together:'あわが ほの ゆれに かおを むけると、きびも そちらを むいた。'},
  'whistle-echo':{house:'cockatiel',speaker:'edo-cockatiel',action:'edo-whistle',cue:{kind:'call',x:162,y:90,label:'くちぶえの あいず'},
    listen:'エドの くちぶえ。あたまの はねが すっと たった。',
    chat:'エドが くちぶえで おへんじ。あたまの はねが すっと たった。',
    together:'エドが「ピウ、ピウ」と くちぶえ。あたまの はねが すっと たった。'},
  'windmill-observation':{house:'cockatiel',speaker:'edo-cockatiel',action:'edo-windmill',cue:{kind:'windmill',x:162,y:85,label:'かざぐるま'},
    listen:'風車が ゆっくり とまった。エドは じっと みている。',
    chat:'エドが 風車の ほうへ かおを むけた。あたまの はねは うしろへ。',
    together:'エドが 風車の ほうを むいた。あたまの はねは うしろへ。'}
});
const choices={garden:['watch','chat','play'],visit:['watch','together']};
export function guestTopicReaction(context,playId,choice,available){
  if(!context||!Object.hasOwn(choices,context.scene)||!choices[context.scene].includes(choice)||
    !Object.hasOwn(topics,playId))return null;
  const t=topics[playId];
  if(context.household!==t.house)return null;
  const base=guestFriendReaction(context,t.action);
  if(!base)return null;
  const watch=choice==='watch',chat=choice==='chat',pair=t.house==='finches';
  const self=base.actors.at(-1),quiet=self.gesture==='look-from-here';
  // Watching never secretly performs the action, even for a talkative guest.
  // Keep a cautious guest's original distance in every interaction.
  if(watch&&!quiet){
    const calm=self.gesture==='look';
    self.gesture='observe';
    const listening=playId==='song-echo'||playId==='whistle-echo';
    // Listening can be quiet with closed eyes; a visual observation retains
    // its real side-facing pose and looks toward the matching subject.
    if(listening){self.pose='rest';self.look=null;}
    self.foot.x=!listening&&calm?(pair?303:66):(pair?291:78);self.foot.y=166;
  }else if(chat&&!quiet){
    self.gesture='reply';self.foot.x+=pair?9:-9;self.foot.y=152;
  }
  let residentLine=base.residentLine;
  if(quiet)residentLine='は、すこし はなれて かおを むけたよ。';
  else if(watch)residentLine=playId==='song-echo'||playId==='whistle-echo'?
    'は、そばで ひとやすみ しながら きいていたよ。':'は、すこし はなれて ゆっくり ながめていたよ。';
  else if(chat)residentLine='は、小さく「ピッ」と ごあいさつ。';
  else if(playId==='song-echo'){
    residentLine=self.gesture==='reply'?'は、「ピッ」と うたの あいずを かえしたよ。':
      'は、きびの うたの あいずに かおを むけたよ。';
  }
  const fixed=base.actors.filter(a=>a.role==='fixed-friend').map(actor=>{
    let a={...actor,foot:{...actor.foot}},pose;
    if(playId==='song-echo'){
      // A song is not the B01 wood-tapping activity. Kibi's listening
      // portrait is the approved still showing an attentive, upright bird.
      pose=a.id==='kibi'?'listen':'calm';
      a.gesture=a.id==='kibi'?'settle':'listen';
    }else if(playId==='stalk-observation'){
      pose=a.id==='awa'?'watch':'idle';
      a.gesture=a.id==='awa'?'sway':'look';
    }else{
      // Use the already approved color-corrected crest poses, not an old atlas.
      const whistle=playId==='whistle-echo';
      pose=whistle?'crest-up':'crest-relaxed';
      a.gesture=whistle?'whistle':'windmill';
      a.crest=whistle?'upright':'swept-back';
      a.facing='left';a.foot.x=whistle?254:263;
    }
    const sprite=guestSprite(a.id,pose,{context:context.scene,available});
    // The same individual may fall back to another already-approved pose.
    // Never claim an unshown crest shape in the DTO, and never mirror.
    if(sprite?.kind==='image'){
      a.facing=sprite.facing;
      if(a.id==='edo-cockatiel'){
        a.approvedReference=sprite.facing==='front'?'edo-cockatiel-natural-front':'edo-cockatiel-natural-side';
        if(!sprite.file.includes(pose))a.crest=null;
      }
    }else if(a.id==='edo-cockatiel')a.crest=null;
    return {...a,assetIntent:a.id+':'+a.gesture,sprite};
  });
  let observation=watch?t.listen:chat?t.chat:t.together;
  if(!pair&&fixed[0].crest===null)observation=playId==='whistle-echo'?
    'エドの くちぶえを きいたよ。':'エドが 風車の ほうを みていたよ。';
  return {playId,choice,speakerId:t.speaker,cue:{...t.cue},actors:[...fixed,self],observation,residentLine};
}
