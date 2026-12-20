import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,advanceTo,claimCareBase,claimHouseholdIncome,careBaseStatus,householdIncomeStatus,economyToken,validateWorld,serializeWorld,parseSave,prepareWorldReplacement,reconcileImportedCare} from '../src/engine.js';
import {savedAllowanceAmount} from '../src/care-schedule.js';
const NOW=Date.parse('2026-12-21T12:00:00+09:00'),DAY=86400000;
function world(at=NOW){const w=createWorld(at);w.paused=true;return w;}
function receive(w,at){return [claimCareBase(w,economyToken(w),at).gemAward,claimHouseholdIncome(w,economyToken(w),at).goldAward];}
for(const days of [1,7,30])test(`resting ${days} days collects the same basic allowance as daily visits`,()=>{
 const a=world(),b=structuredClone(a);for(const w of [a,b]){w.birds[0].needs.food=40;w.birds[0].needs.energy=40;w.care.cleanliness=20;assert.deepEqual(receive(w,NOW),[30,30]);}
 for(let d=1;d<=days;d++)assert.deepEqual(receive(b,NOW+d*DAY),[30,30]);
 const at=NOW+days*DAY;advanceTo(a,at);const baseline=structuredClone(a);
 assert.equal(careBaseStatus(a).amount,days*30);assert.equal(householdIncomeStatus(a).amount,days*30);
 assert.deepEqual(receive(a,at),[days*30,days*30]);assert.equal(a.decor.points,b.decor.points);assert.equal(a.economy.gold,b.economy.gold);
 const expected=structuredClone(baseline);expected.decor.points+=30*days;expected.decor.lifetimePoints+=30*days;expected.economy.gold+=30*days;expected.economy.lifetimeGold+=30*days;expected.careRules.lastBaseDay=a.careRules.day;expected.economy.household.lastClaimedDay=a.economy.day;expected.revision+=2;
 assert.deepEqual(a,expected);const reload=parseSave(serializeWorld(a));assert.deepEqual(receive(reload,at),[0,0]);assert.deepEqual(receive(reload,NOW),[0,0]);validateWorld(reload);
});
test('rollout bounds historical eligibility; new households start on their own day',()=>{
 const a=world(NOW-30*DAY);assert.deepEqual(receive(a,NOW-15*DAY),[30,30]);
 advanceTo(a,NOW+7*DAY);assert.deepEqual(receive(a,NOW+7*DAY),[240,240]);
 const fresh=world(NOW+3*DAY);assert.deepEqual(receive(fresh,NOW+7*DAY),[150,150]);
 assert.equal(savedAllowanceAmount('2026-12-21','2026-12-22',null),0);
 assert.equal(savedAllowanceAmount('2026-12-21','2026-12-01','2026-12-21'),0);
});
test('full wallets retain all claimable amounts without partial credit or stamp changes',()=>{
 const w=world();receive(w,NOW);w.decor.points=w.decor.lifetimePoints=999999995;w.economy.gold=w.economy.lifetimeGold=999999995;
 const at=NOW+7*DAY;advanceTo(w,at);const old=structuredClone(w);
 assert.equal(careBaseStatus(w).amount,210);assert.equal(householdIncomeStatus(w).amount,210);assert.deepEqual(receive(w,at),[0,0]);assert.deepEqual(w,old);
 w.decor.points-=210;w.economy.gold-=210;assert.deepEqual(receive(w,at),[210,210]);assert.equal(w.decor.points,999999995);assert.equal(w.economy.gold,999999995);validateWorld(w);
});
test('stale tokens and same-world reconciliation cannot repeat a receipt; whole restoration keeps its exact matching wallet and receipt',()=>{
 const w=world();receive(w,NOW);const old=structuredClone(w),at=NOW+7*DAY;
 const token=economyToken(w);assert.equal(claimCareBase(w,token,at).gemAward,210);assert.equal(claimCareBase(w,token,at).gemAward,0);
 const goldToken=economyToken(w);assert.equal(claimHouseholdIncome(w,goldToken,at).goldAward,210);assert.equal(claimHouseholdIncome(w,goldToken,at).goldAward,0);
 const current=structuredClone(w),stale=structuredClone(old);reconcileImportedCare(stale,w,at);
 assert.deepEqual(receive(stale,at),[0,0]);assert.deepEqual(w,current);validateWorld(stale);
 const restored=prepareWorldReplacement(w,old,at,'restored-allowance-test');assert.equal(restored.decor.points,old.decor.points);assert.equal(restored.economy.gold,old.economy.gold);
 assert.equal(restored.careRules.startedAt,old.careRules.startedAt);assert.equal(restored.careRules.lastBaseDay,old.careRules.lastBaseDay);assert.deepEqual(restored.economy.household,old.economy.household);
 assert.deepEqual(receive(restored,at),[210,210]);assert.equal(restored.decor.points,w.decor.points);assert.equal(restored.economy.gold,w.economy.gold);validateWorld(restored);
});
