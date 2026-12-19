import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeRosterName} from '../src/game.js';

test('roster name lookup handles common input forms without rewriting the original',()=>{
 const name='　オﾓﾁ ';
 assert.equal(normalizeRosterName(name),'おもち');
 assert.equal(name,'　オﾓﾁ ');
 assert.equal(normalizeRosterName('ＭｏＣＨＩ'),'mochi');
 assert.equal(normalizeRosterName('か\u3099'),'が');
 assert.equal(normalizeRosterName('ガ'),'が');
 assert.equal(normalizeRosterName('うち の 子'),'うちの子');
 assert.equal(normalizeRosterName('　 '),'');
 assert.equal(normalizeRosterName('<友&"子>'),'<友&"子>');
});
