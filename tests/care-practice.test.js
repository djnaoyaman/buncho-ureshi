import test from 'node:test';
import assert from 'node:assert/strict';
import {nextCarePractice,renderCarePractice,renderGameHelp} from '../src/game-help.js';

test('Help offers practice before the reading guide only when enabled',()=>{
 assert.doesNotMatch(renderGameHelp(),/data-care-practice=/);
 const help=renderGameHelp({carePractice:true});
 assert(help.indexOf('data-care-practice="start"')>0);
 assert(help.indexOf('data-care-practice="start"')<help.indexOf('game-help-guide-map'));
});
test('Practice can be quit and repeated, but cannot skip actions',()=>{
 let step=nextCarePractice(null,'start');
 for(const [i,action] of ['bird','food','call','restart'].entries()){
   assert.equal(step,i);
   const html=renderCarePractice(step);
   assert(html.includes('data-care-practice="'+action+'"'));
   assert.doesNotMatch(html,/data-game-(care|action)|data-first-care/);
   assert.equal(nextCarePractice(step,'exit'),null);
   assert.equal(nextCarePractice(step,'unexpected'),step);
   step=nextCarePractice(step,action);
 }
 assert.equal(step,0);
});
