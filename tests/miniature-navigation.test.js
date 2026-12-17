import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
test('miniature navigation art remains light PNG decoration',()=>{for(const name of ['bird','house','family','menu','book','observe','friends','companion','garden']){const b=readFileSync(new URL(`../public/game-art/miniature-nav/${name}-v1.png`,import.meta.url));assert.equal(b.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(b.readUInt32BE(16),160);assert.equal(b.readUInt32BE(20),160);assert.ok(b.length<40000)}});
test('miniature garden decorations do not restyle opened tools or event entrances',()=>{
 let source=readFileSync(new URL('../src/game.css',import.meta.url),'utf8');
 const returnClearance=JSON.parse(readFileSync(new URL('../docs/qa/return-clearance-scope.json',import.meta.url),'utf8')).cssAppend;
 assert.ok(returnClearance&&source.endsWith(returnClearance));
 assert.ok(!returnClearance.includes('garden-story')&&!returnClearance.includes('finch-garden'));
 const returnSelectors=[...returnClearance.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{/g)].map(m=>m[1].trim());
 assert.equal(returnSelectors.length,14);
 for(const selector of returnSelectors)for(const branch of selector.split(',\n')){
  assert.ok(branch.startsWith('body[data-world="buncho"]'),branch);
  assert.ok(branch.includes('.game-welcome')||branch.endsWith('.game-menu-letter'),branch);
  if(branch.includes('.game-world-title'))assert.ok(branch.includes(':has(.game-main>.game-welcome[data-welcome-title-yield])'),branch);
 }
 source=source.slice(0,-returnClearance.length);
 const microPortrait=JSON.parse(readFileSync(new URL('../docs/qa/micro-portrait-scope.json',import.meta.url),'utf8')).cssAppend;
 assert.ok(microPortrait&&source.endsWith(microPortrait));
 assert.ok(!microPortrait.includes('garden-story')&&!microPortrait.includes('finch-garden'));
 const microSelectors=[...microPortrait.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{/g)].map(m=>m[1].trim());
 assert.equal(microSelectors.length,9);
 for(const selector of microSelectors)assert.ok(selector.includes('.game-room[data-field="home"][data-portrait-controls="split"][data-portrait-packing="micro"]'),selector);
 source=source.slice(0,-microPortrait.length);
 const packedPortrait=JSON.parse(readFileSync(new URL('../docs/qa/packed-portrait-scope.json',import.meta.url),'utf8')).cssAppend;
 assert.ok(packedPortrait&&source.endsWith(packedPortrait));
 assert.ok(!packedPortrait.includes('garden-story')&&!packedPortrait.includes('finch-garden'));
 const packedSelectors=[...packedPortrait.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{/g)].map(m=>m[1].trim());
 assert.equal(packedSelectors.length,39);
 for(const selector of packedSelectors)for(const branch of selector.split(',\n'))assert.ok(branch.includes('.game-room[data-field="home"][data-portrait-packing'),branch);
 source=source.slice(0,-packedPortrait.length);
 const denseRepair=JSON.parse(readFileSync(new URL('../docs/qa/dense-portrait-repair-scope.json',import.meta.url),'utf8')).cssAppend;
 assert.ok(denseRepair&&source.endsWith(denseRepair));
 const repairSelectors=[...denseRepair.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{/g)].map(m=>m[1].trim());
 assert.equal(repairSelectors.length,1);
 assert.ok(repairSelectors[0].includes('.game-room[data-field="home"][data-portrait-controls][data-portrait-controls="dense"] .finch-cage-guest>span'));
 source=source.slice(0,-denseRepair.length);
 const densePortrait=JSON.parse(readFileSync(new URL('../docs/qa/dense-portrait-scope.json',import.meta.url),'utf8')).cssAppend;
 assert.ok(densePortrait&&source.endsWith(densePortrait));
 assert.ok(!densePortrait.includes('garden-story')&&!densePortrait.includes('finch-garden'));
 const denseSelectors=[...densePortrait.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{/g)].map(m=>m[1].trim());
 assert.equal(denseSelectors.length,32);
 for(const selector of denseSelectors)assert.ok(selector.includes('.game-room[data-field="home"][data-portrait-controls][data-portrait-controls="dense"]'),selector);
 source=source.slice(0,-densePortrait.length);
 const midPortrait=JSON.parse(readFileSync(new URL('../docs/qa/mid-portrait-scope.json',import.meta.url),'utf8')).cssAppend;
 assert.ok(midPortrait&&source.endsWith(midPortrait));
 assert.ok(!midPortrait.includes('garden-story')&&!midPortrait.includes('finch-garden'));
 const portraitSelectors=[...midPortrait.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{/g)].map(m=>m[1].trim()).filter(s=>!s.startsWith('@media'));
 assert.equal(portraitSelectors.length,35);
 for(const selector of portraitSelectors)for(const branch of selector.split(',\n')){
  assert.ok(branch.includes('body[data-world="buncho"][data-scene-controls="open"]')&&branch.includes('.game-app[data-panel="garden"]')&&branch.includes('.game-room[data-field="home"][data-portrait-controls'),branch);
 }
 source=source.slice(0,-midPortrait.length);
 const healthHome=JSON.parse(readFileSync(new URL('../docs/qa/health-home-scope.json',import.meta.url),'utf8')).cssAppend;
 // Keep the notice and all related layout overrides inside the actual home.
 assert.ok(healthHome&&source.endsWith(healthHome));
 assert.ok(!healthHome.includes('garden-story')&&!healthHome.includes('finch-garden'));
 const noticeSelectors=[...healthHome.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{/g)].map(m=>m[1].trim()).filter(s=>!s.startsWith('@media'));
 assert.equal(noticeSelectors.length,10);
 for(const selector of noticeSelectors){
  assert.ok(selector.includes('body[data-world="buncho"]')&&selector.includes('.game-app[data-panel="garden"]')&&selector.includes('.life-game-notice'),selector);
  assert.ok(selector.includes('.game-room[data-field="home"]')||selector.includes('.game-room[data-tight-family="true"]'),selector);
 }
 source=source.slice(0,-healthHome.length);
 const tight=JSON.parse(readFileSync(new URL('../docs/qa/tight-family-scope.json',import.meta.url),'utf8')).cssAppend;
 // Only the reviewed tight-family home and narrow portrait suffix may use
 // these selectors; do not relax any earlier miniature decoration guard.
 assert.ok(tight&&source.endsWith(tight));
 assert.ok(!tight.includes('garden-story')&&!tight.includes('finch-garden'));
 const tightSelectors=[...tight.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{/g)].map(m=>m[1].trim()).filter(s=>!s.startsWith('@media'));
 assert.equal(tightSelectors.length,41);
 for(const selector of tightSelectors){
  if(selector==='.game-app .game-tight-wallet')continue;
  assert.ok(selector.includes('.game-room[data-tight-family="true"]')||selector.includes('.game-room[data-field="home"][data-tight-family="true"]')||selector.includes('.game-room[data-field="home"][data-compact="true"]'),selector);
  for(const branch of selector.split(',\n'))assert.ok(branch.includes('[data-tight-family="true"]')||branch.includes('[data-field="home"][data-compact="true"]'),branch);
  if(selector.includes('[data-field="home"][data-compact="true"]'))assert.ok(selector.includes('.game-scene-toolbar'),selector);
 }
 source=source.slice(0,-tight.length);
 const short=JSON.parse(readFileSync(new URL('../docs/qa/short-home-scope.json',import.meta.url),'utf8')).cssAppend;
 // Preserve every prior guard and allow only these exact isolated home rules.
 assert.ok(short&&source.endsWith(short));
 assert.ok(!short.includes('garden-story')&&!short.includes('finch-garden'));
 const shortSelectors=short.split('\n').filter(line=>line.trimStart().startsWith('body['));
 assert.equal(shortSelectors.length,7);
 for(const selector of shortSelectors){
  assert.ok(selector.includes('body[data-world="buncho"]'));
  assert.ok(selector.includes('.game-room[data-field="home"][data-compact="true"][data-home-crowded="false"][data-has-nestlings="false"]'));
  assert.ok(selector.includes('.game-scene-toolbar')||selector.includes('.game-home-role')||selector.includes('.game-reunion-button[data-reunion="first"]'));
  if(selector.includes(':has('))assert.ok(selector.includes('.game-app[data-panel="garden"]')&&selector.includes('.game-reunion-button[data-reunion="first"]'));
 }
 source=source.slice(0,-short.length);
 const drop=JSON.parse(readFileSync(new URL('../docs/qa/drop-routing-scope.json',import.meta.url),'utf8')).cssAppend;
 // The exact pickup-only suffix must not restyle the garden or ordinary menu.
 assert.ok(drop&&source.endsWith(drop));
 assert.ok(!drop.includes(':has(')&&!drop.includes('garden-story'));
 const dropSelectors=[...drop.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{/g)].map(m=>m[1].trim());
 assert.ok(dropSelectors.length>0);
 for(const selector of dropSelectors)assert.match(selector,/^(?:\.game-droppings \.game-drop-name|body\[data-world="buncho"\] (?:\.game-menu-drops|\.game-drop-menu-list|\.game-bottom-dock\[data-home-dock="true"\]>#game-nav-open\[data-drop-overflow\]))/);
 source=source.slice(0,-drop.length);
 const profile=JSON.parse(readFileSync(new URL('../docs/qa/profile-readable-scope.json',import.meta.url),'utf8')).cssAppend;
 // The reviewed profile-only suffix does not alter the miniature garden or family tools.
 assert.ok(profile&&source.endsWith(profile));
 assert.ok(!profile.includes(':has(')&&!profile.includes('garden-story'));
 const profileSelectors=profile.split('\n').filter(line=>line.startsWith('body['));
 assert.ok(profileSelectors.length>0);
 for(const selector of profileSelectors)assert.match(selector,/^body\[data-world="buncho"\] .*(?:\.game-profile-|\.game-app\[data-panel="profile"\])/);
 source=source.slice(0,-profile.length);
 const family=JSON.parse(readFileSync(new URL('../docs/qa/family-readable-scope.json',import.meta.url),'utf8')).cssAppend;
 // The exact family-only suffix is reviewed separately and must not reach the garden.
 assert.ok(family&&source.endsWith(family));
 assert.ok(!family.includes(':has(')&&!family.includes('garden-story'));
 const familySelectors=family.split('\n').filter(line=>line.startsWith('body['));
 assert.ok(familySelectors.length>0);
 for(const selector of familySelectors)assert.match(selector,/^body\[data-world="buncho"\] .*(?:\.game-family-|\.game-app\[data-panel="family"\])/);
 source=source.slice(0,-family.length);
 const home=JSON.parse(readFileSync(new URL('../docs/qa/home-upper-perch-controls-scope.json',import.meta.url),'utf8')).cssAppend;
 // The separate, reviewed home-perch block is not miniature garden decoration.
 // Require its entire exact suffix and keep the previous no-:has guard on every other rule.
 assert.ok(home&&source.endsWith(home));
 assert.ok(home.includes('Keep the upper perch visible'));
 const selectors=[...home.matchAll(/([^{}]+)\{/g)].map(m=>m[1].trim()).filter(s=>s.includes(':has('));
 assert.equal(selectors.length,11);
 for(const selector of selectors){
  assert.equal((selector.match(/:has\(/g)||[]).length,1);
  assert.match(selector,/:has\((?:\.game-app\[data-panel="garden"\] )?\.game-room\[data-field="home"\]\)/);
  assert.ok(selector.includes('body[data-world="buncho"]'));assert.ok(selector.includes('.game-app[data-panel="garden"]'));assert.ok(!selector.includes('garden-story'));
 }
 const css=source.slice(0,-home.length).split('/* 10 小さな舞台:')[1];
 assert.ok(css);assert.ok(css.includes('details:not([open]) > summary'));assert.ok(!css.includes('garden-story'));assert.ok(!css.includes(':has('));assert.ok(css.includes('focus-visible'));assert.ok(css.includes('max-height:500px'));
});
