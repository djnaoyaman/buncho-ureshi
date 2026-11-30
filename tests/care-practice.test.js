import test from 'node:test';
import assert from 'node:assert/strict';
import {nextCarePractice,renderCarePractice,renderGameHelp} from '../src/game-help.js';

test('Help offers practice before the reading guide only when enabled',()=>{
 assert.doesNotMatch(renderGameHelp(),/data-care-practice=/);
 const html=renderGameHelp({carePractice:true});
 assert(html.indexOf('data-care-practice="start"')>0);
 assert(html.indexOf('data-care-practice="start"')<html.indexOf('game-help-guide-map'));
});
test('Practice supports the full route, feedback, an explicit garden choice and no real actions',()=>{
 let state=nextCarePractice(null,'start');assert.equal(state,0);
 for(const [action,expected] of [['begin',1],['bird',101],['continue',2],['food',102],['continue',3],['call',103],['continue',4],['clean',104],['continue',5],['garden',205],['choose',105],['continue',6],['safe',106],['continue',7],['map',0]]){
   const html=renderCarePractice(state);
   assert(html.includes('data-care-practice="'+action+'"'),state+': '+action);
   assert.doesNotMatch(html,/data-game-(care|action|panel|talk)|data-first-care/);
   assert.equal(nextCarePractice(state,'exit'),null);
   assert.equal(nextCarePractice(state,'unexpected'),state);
   state=nextCarePractice(state,action);
   assert.equal(state,expected);
 }
});
test('Any lesson can be opened from the map without write access or false success',()=>{
 for(let i=1;i<=6;i++)assert.equal(nextCarePractice(0,'go-'+i),i);
 assert.equal(nextCarePractice(0,'go-7'),0);
 assert.equal(nextCarePractice(2,'continue'),2);
 assert.equal(nextCarePractice(2,'go-6'),2);
 assert.equal(nextCarePractice(6,'map'),0);
 assert.match(renderCarePractice(102),/value="100"/);
 assert.match(renderCarePractice(106),/is-home/);
});
