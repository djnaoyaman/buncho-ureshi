import test from 'node:test';
import assert from 'node:assert/strict';
import {guestTopicReaction} from '../src/guest-topic-reaction.js';
import {guestFriendReaction,guestFriendPlayOptions} from '../src/guest-friend-reaction.js';
import {GUEST_HOMES} from '../src/guest-friend-story-data.js';

const profiles={
  quiet:{preference:'静かな枝',personality:{caution:91,curiosity:35,sociability:28}},
  cautious:{preference:'おしゃべり',personality:{caution:94,curiosity:31,sociability:60}},
  social:{preference:'おしゃべり',personality:{caution:12,curiosity:42,sociability:88}},
  curious:{preference:'探検',personality:{caution:12,curiosity:91,sociability:30}},
  calm:{preference:'水浴び',personality:{caution:35,curiosity:45,sociability:47}}
};
const choices={garden:['watch','chat','play'],visit:['watch','together']};
const expectations={
  'song-echo':['song','kibi','うた','kibi-listen.webp'],
  'stalk-observation':['wheat','awa','ほ','awa-watch.webp'],
  'whistle-echo':['call','edo-cockatiel','くちぶえ','edo-cockatiel-crest-up.webp'],
  'windmill-observation':['windmill','edo-cockatiel','風車','edo-cockatiel-crest-relaxed.webp']
};
function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;}
function context(key,scene,profile,stage='adult',color='white'){
  const h=GUEST_HOMES[key];return freeze({household:key,scene,gardenId:scene==='garden'?h.gardenId:null,invited:scene==='visit',
    guest:{id:'b1',name:'エド',home:'resident',stage,color,...structuredClone(profiles[profile])}});
}

for(const [key,h] of Object.entries(GUEST_HOMES)){
 for(const play of h.plays)for(const [scene,modes] of Object.entries(choices)){
  for(const mode of modes)for(const profile of Object.keys(profiles))for(const stage of ['adult','juvenile']){
   test([play.id,scene,mode,profile,stage].join(' '),()=>{
    const c=context(key,scene,profile,stage),before=JSON.stringify(c);
    const m=guestTopicReaction(c,play.id,mode);
    const [cue,speaker,word,sprite]=expectations[play.id];
    assert.equal(m.playId,play.id);assert.equal(m.choice,mode);assert.equal(m.speakerId,speaker);
    assert.equal(m.cue.kind,cue);assert.ok(m.observation.includes(word));
    const fixed=m.actors.filter(a=>a.role==='fixed-friend');
    assert.deepEqual(fixed.map(a=>a.id).sort(),[...h.hostIds].sort());
    assert.equal(fixed.find(a=>a.id===speaker).sprite.file,sprite);
    for(const a of fixed){
      assert.equal(a.sprite.id,a.id);assert.equal(a.sprite.mirrored,false);
      assert.equal(a.facing,a.sprite.facing);assert.equal(a.sprite.kind,'image');
    }
    const b=m.actors.at(-1);assert.equal(b.id,'b1');assert.equal(b.name,'エド');
    if(mode==='watch'){assert.ok(['observe','look-from-here'].includes(b.gesture));assert.ok(!m.residentLine.includes('ごあいさつ'));}
    if(['quiet','cautious'].includes(profile)){
      assert.equal(b.gesture,'look-from-here');assert.equal(b.foot.x,key==='finches'?309:54);
      assert.match(m.residentLine,/はなれて/);
    }
    if(mode!=='watch'&&profile==='social')assert.equal(b.gesture,'reply');
    if(mode==='watch'&&profile==='social')assert.equal(b.foot.x,key==='finches'?291:78);
    assert.equal(JSON.stringify(c),before);
    assert.deepEqual(guestTopicReaction(c,play.id,mode),m);
   });
  }
 }
}

test('watch/listen with visual asset unavailable refuses claims about unshown crest and preserves subject',()=>{
 for(const p of GUEST_HOMES.cockatiel.plays){
  const c=context('cockatiel','visit','social');
  const absent=guestTopicReaction(c,p.id,'watch',[]);
  assert.equal(absent.actors[0].sprite.kind,'label');assert.equal(absent.actors[0].crest,null);
  assert.match(absent.observation,p.id==='whistle-echo'?/くちぶえ/:/風車/);
  assert.doesNotMatch(absent.observation,/あたまの はね/);
  const fallback=guestTopicReaction(c,p.id,'watch',['edo-cockatiel-side.webp']);
  assert.equal(fallback.actors[0].sprite.file,'edo-cockatiel-side.webp');assert.equal(fallback.actors[0].crest,null);
 }
});
test('wood tapping remains a genuinely separate generic reaction',()=>{
 const c=context('finches','garden','social');
 const wood=guestFriendReaction(c,'kibi-tap'),song=guestTopicReaction(c,'song-echo','play');
 assert.equal(wood.cue.kind,'wood');assert.equal(song.cue.kind,'song');
 assert.equal(wood.actors.find(a=>a.id==='kibi').gesture,'tap');
 assert.equal(song.actors.find(a=>a.id==='kibi').sprite.file,'kibi-listen.webp');
 assert.notDeepEqual(song.observation,wood.observation);
 assert.deepEqual(guestFriendPlayOptions(c).choices.map(o=>o.id),['kibi-tap','awa-sway','watch']);
});
test('no cross-house, invalid committed mode, stale context or real roster substitute',()=>{
 const c=context('finches','garden','quiet');
 for(const [ctx,p,m] of [
   [c,'whistle-echo','watch'],[c,'song-echo','together'],[c,'nothing','watch'],
   [{...c,gardenId:'kazaguruma'},'song-echo','watch'],
   [{...c,guest:{...c.guest,id:'edo-cockatiel'}},'song-echo','watch'],
   [{...context('finches','visit','quiet'),invited:false},'song-echo','watch']
 ])assert.equal(guestTopicReaction(ctx,p,m),null);
});
test('each subject has a distinct cue, fixed pose and visible response even without sound or motion',()=>{
 const a=guestTopicReaction(context('finches','garden','social'),'song-echo','watch');
 const b=guestTopicReaction(context('finches','garden','social'),'stalk-observation','watch');
 const e=guestTopicReaction(context('cockatiel','visit','social'),'whistle-echo','watch');
 const f=guestTopicReaction(context('cockatiel','visit','social'),'windmill-observation','watch');
 assert.equal(new Set([a,b,e,f].map(r=>r.cue.kind)).size,4);
 assert.notDeepEqual(a.actors.map(x=>x.sprite?.file),b.actors.map(x=>x.sprite?.file));
 assert.notEqual(e.actors[0].sprite.file,f.actors[0].sprite.file);
 assert.equal(e.actors[0].crest,'upright');assert.equal(f.actors[0].crest,'swept-back');
});
