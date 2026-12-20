import test from 'node:test';
import assert from 'node:assert/strict';
import {renderWelcomeAwayReports} from '../src/game.js';
import {awayText} from '../src/away-reports.js';
const row=(day,birdId='b1',name='もち',kind='family')=>Object.freeze({day,birdId,name,kind,at:Date.parse(day+'T09:00:00Z')});
const dates=html=>[...html.matchAll(/<time datetime="([^"]+)"/g)].map(m=>m[1]);
const count=html=>(html.match(/<li>/g)||[]).length;
test('seven consecutive identical observations keep every date and one sentence, even across months',()=>{
 const reports=Object.freeze(['2026-10-30','2026-10-31','2026-11-01','2026-11-02','2026-11-03','2026-11-04','2026-11-05'].map(day=>row(day)));
 const before=JSON.stringify(reports),html=renderWelcomeAwayReports(reports);
 assert.equal(count(html),1);assert.deepEqual(dates(html),reports.map(r=>r.day));
 assert.equal(html.split(awayText(reports[0])).length,2);
 assert.match(html,/>2026年10月30日<\/time>/);assert.match(html,/>31日<\/time>/);assert.match(html,/>11月1日<\/time>/);
 assert.equal(JSON.stringify(reports),before);
});
test('same name different bird, renamed snapshot, changed kind and date gap stay separate',()=>{
 const reports=Object.freeze([row('2026-12-26'),row('2026-12-27','b2'),row('2026-12-28','b2','はな'),row('2026-12-29','b2','はな','friend'),row('2026-12-31','b2','はな','friend'),row('2027-01-01','b2','はな','friend'),row('2027-01-02',null,null,'garden')]);
 const html=renderWelcomeAwayReports(reports);
 assert.equal(count(html),6);assert.deepEqual(dates(html),reports.map(r=>r.day));assert.match(html,/>2027年1月1日<\/time>/);
 assert.equal(renderWelcomeAwayReports([]),'');
 assert.match(renderWelcomeAwayReports([row('2026-12-31','b1','<もち&>')]),/&lt;もち&amp;&gt;/);
});
