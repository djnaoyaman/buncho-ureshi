import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,renameBird,talkToBird,economyToken,validateWorld} from '../src/engine.js';

test('a name call is always a greeting and free text still triggers the selected topic',()=>{
 const now=Date.UTC(2026,11,15,7);
 for(const [name,topic] of [['みずき','bath'],['ねむ','rest'],['ともだち','friend'],['あそぼう','play'],['ごはん','food']]){
  const w=createWorld(now),bird=w.birds[0];
  renameBird(w,bird.id,name);
  const chat=structuredClone(w),before=bird.needs.play,seed=w.seed;
  const hello=talkToBird(w,bird.id,'名前を呼ぶ',now,economyToken(w),{callName:true});
  assert.equal(hello.topic,'hello');
  assert.ok(hello.answer.startsWith(name+'だよ。'));
  assert.equal(bird.needs.play,before);
  assert.equal(w.seed,seed);
  validateWorld(w);
  assert.equal(talkToBird(chat,bird.id,name,now,economyToken(chat)).topic,topic);
  validateWorld(chat);
 }
});
