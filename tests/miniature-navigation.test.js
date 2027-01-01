import {previousDecorShelfCss} from './fixtures/guest-cue-fallback-protection.js';
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
test('miniature navigation art remains light PNG decoration',()=>{for(const name of ['bird','house','family','menu','book','observe','friends','companion','garden']){const b=readFileSync(new URL(`../public/game-art/miniature-nav/${name}-v1.png`,import.meta.url));assert.equal(b.toString('hex',0,8),'89504e470d0a1a0a');assert.equal(b.readUInt32BE(16),160);assert.equal(b.readUInt32BE(20),160);assert.ok(b.length<40000)}});
test('miniature garden decorations do not restyle opened tools or event entrances',()=>{
 let source=previousDecorShelfCss(readFileSync(new URL('../src/game.css',import.meta.url),'utf8'));
 // First certify the exact short-nest label-only edge and restore the
 // prior stylesheet so every existing miniature and navigation guard runs.
 const nest=JSON.parse(readFileSync(new URL('../docs/qa/home-bath-observation-scope.json',import.meta.url),'utf8'));
 const nestEdge=nest.changedSource['src/game.css'],nestEdits=nest.sourceEdits['src/game.css'],nestSha=text=>createHash('sha256').update(text).digest('hex');
 assert.equal(nest.baseCommit,'b5eb4c847febbbb61173b0db535ca18a7de1a8ba');
 assert.equal(nestSha(source),nestEdge.after);assert.equal(nestEdits.length,1);
 const nestEdit=nestEdits[0];
 assert.ok(nestEdit.before&&nestEdit.after.startsWith(nestEdit.before)&&source.endsWith(nestEdit.after));
 const nestAppend=nestEdit.after.slice(nestEdit.before.length).replace(/\/\*[\s\S]*?\*\//g,'').trim();
 const nestMedia='@media (max-width:400px) and (min-height:501px) and (max-height:520px) and (orientation:portrait){';
 assert.ok(nestAppend.startsWith(nestMedia)&&nestAppend.endsWith('}'));
 const nestRules=[...nestAppend.slice(nestMedia.length,-1).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m=>[m[1].trim(),m[2].trim()]);
 assert.deepEqual(nestRules,[[ '.game-app .game-room[data-field="home"][data-portrait-packing="rail-short"]:not(:has(.game-room-bird:not(.game-nestling)~.game-room-bird:not(.game-nestling))) .game-room-bird:is([data-tall-anchor="field-contact-0"],[data-tall-anchor="field-contact-11"][data-action="bath"])>.game-home-role:not([hidden])','top:auto;bottom:100%;']]);
 source=source.slice(0,-nestEdit.after.length)+nestEdit.before;assert.equal(nestSha(source),nestEdge.before);
 {
 const roomArt=JSON.parse(readFileSync(new URL('../docs/qa/room-art-scope.json',import.meta.url),'utf8'));
 const roomEdge=roomArt.changedSource['src/game.css'],roomSha=text=>createHash('sha256').update(text).digest('hex');
 assert.equal(roomArt.baseCommit,'a4b22a10d6e75222a7cc4fe251d6be433b5f32ca');
 assert.equal(roomSha(source),roomEdge.after);
 assert.ok(roomArt.cssAppend&&source.endsWith(roomArt.cssAppend));
 // The new rules address only the non-interactive picture in the home plane.
 const css=roomArt.cssAppend.replace(/\/\*[\s\S]*?\*\//g,'').replace('@media(max-width:600px){','').replace(/\}\s*$/,'');
 const rules=[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
 const frame='.game-app .game-room[data-field="home"] .game-room-art';
 assert.deepEqual(rules.map(m=>m[1].trim()),[frame,'.game-room-art>img',frame,'.game-room-art>img']);
 assert.ok(rules[0][2].includes('pointer-events:none')&&rules[1][2].includes('pointer-events:none'));
 assert.ok(roomArt.cssAppend.includes('@media(max-width:600px)'));
 source=source.slice(0,-roomArt.cssAppend.length);
 assert.equal(roomSha(source),roomEdge.before);
 }
 const welcomeFold=JSON.parse(readFileSync(new URL('../docs/qa/welcome-away-presentation-scope.json',import.meta.url),'utf8'));
 const foldEdge=welcomeFold.changedSource['src/game.css'],foldSha=text=>createHash('sha256').update(text).digest('hex');
 assert.equal(welcomeFold.baseCommit,'d9639de7a0f704413bbd0570959faee8aab7ef2f');
 assert.equal(foldSha(source),foldEdge.after);
 assert.ok(welcomeFold.cssAppend&&source.endsWith(welcomeFold.cssAppend));
 const foldRules=[...welcomeFold.cssAppend.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m=>m[1].trim());
 assert.deepEqual(foldRules,['.game-welcome .game-away-reports .game-away-dates','.game-welcome .game-away-reports .game-away-dates>time','body[data-world="buncho"] .game-welcome #game-away-summary']);
 source=source.slice(0,-welcomeFold.cssAppend.length);
 assert.equal(foldSha(source),foldEdge.before);
 // Validate the reversible wide quiet home route edge and its exact selectors.
 const wideOutbound=JSON.parse(readFileSync(new URL('../docs/qa/wide-quiet-home-outbound-scope.json',import.meta.url),'utf8'));
 const wideOutboundEdge=wideOutbound.changedSource['src/game.css'],wideOutboundSha=text=>createHash('sha256').update(text).digest('hex');
 assert.equal(wideOutbound.baseCommit,'ca5af6f91d86001be8f203decc515d41bb87f2f5');
 assert.deepEqual(Object.keys(wideOutbound.changedSource),['src/game.css']);
 assert.equal(wideOutboundSha(source),wideOutboundEdge.after);
 assert.ok(wideOutbound.cssAppend&&source.endsWith(wideOutbound.cssAppend));
 const wideOutboundRules=[...wideOutbound.cssAppend.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m=>m[1].trim());
 const wideOutboundNav="body[data-world=\"buncho\"][data-scene-controls=\"closed\"] .game-app[data-panel=\"garden\"]:not(:has(.game-bird-sheet[open])) .game-main:has(.game-room[data-field=\"home\"][data-portrait-packing=\"normal\"][data-portrait-controls=\"normal\"][data-home-crowded=\"false\"][data-has-nestlings=\"false\"]):not(:has(>.game-welcome,>.game-first-care,>.game-first-care-resume,>.life-game-notice,>.game-save-strip,>.game-message:not(:empty),.game-menu-notices:not([hidden]),.game-auto-gift,.finch-cage-guest,[data-adoption-open],.game-pair-invitation,.game-reunion-button,.game-home-camera-reset:not([hidden]))) .game-field-nav";
 assert.deepEqual(wideOutboundRules,[wideOutboundNav,wideOutboundNav+'>button:not([data-game-panel="outdoors"])',wideOutboundNav+'>button[data-game-panel="outdoors"]',wideOutboundNav+'>button[data-game-panel="outdoors"]>.game-nav-miniature']);
 assert.ok(wideOutbound.cssAppend.includes('@media(min-width:401px) and (max-width:600px) and (min-height:741px) and (max-aspect-ratio:13/20) and (orientation:portrait)'));
 source=source.slice(0,-wideOutbound.cssAppend.length);
 assert.equal(wideOutboundSha(source),wideOutboundEdge.before);
 // Validate the reversible quiet home route edge and its exact selectors.
 const outbound=JSON.parse(readFileSync(new URL('../docs/qa/quiet-home-outbound-scope.json',import.meta.url),'utf8'));
 const outboundEdge=outbound.changedSource['src/game.css'],outboundSha=text=>createHash('sha256').update(text).digest('hex');
 assert.equal(outbound.baseCommit,'b1bfbcd5dba0f00ed991ef730f425543508c9066');
 assert.deepEqual(Object.keys(outbound.changedSource),['src/game.css']);
 assert.equal(outboundSha(source),outboundEdge.after);
 assert.ok(outbound.cssAppend&&source.endsWith(outbound.cssAppend));
 const outboundRules=[...outbound.cssAppend.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m=>m[1].trim());
 const outboundNav="body[data-world=\"buncho\"][data-scene-controls=\"closed\"] .game-app[data-panel=\"garden\"]:not(:has(.game-bird-sheet[open])) .game-main:has(.game-room[data-field=\"home\"][data-portrait-packing^=\"rail\"][data-portrait-controls=\"normal\"][data-home-crowded=\"false\"][data-has-nestlings=\"false\"]):not(:has(>.game-welcome,>.game-first-care,>.game-first-care-resume,>.life-game-notice,>.game-save-strip,>.game-message:not(:empty),.game-menu-notices:not([hidden]),.game-auto-gift,[data-adoption-open],.game-pair-invitation,.game-reunion-button,.game-home-camera-reset:not([hidden]))) .game-field-nav";
 assert.deepEqual(outboundRules,[outboundNav,outboundNav+'>button:not([data-game-panel="outdoors"])',outboundNav+'>button[data-game-panel="outdoors"]',outboundNav+'>button[data-game-panel="outdoors"]>.game-nav-miniature']);
 assert.ok(outbound.cssAppend.includes('@media(min-width:320px) and (max-width:600px) and (min-height:501px) and (orientation:portrait)'));
 source=source.slice(0,-outbound.cssAppend.length);
 assert.equal(outboundSha(source),outboundEdge.before);
 // Validate and peel off the exact quiet garden route edge. Its only targets
 // are the existing exit head, exit button, miniature and hidden label.
 const quiet=JSON.parse(readFileSync(new URL('../docs/qa/quiet-garden-return-scope.json',import.meta.url),'utf8'));
 const quietEdge=quiet.changedSource['src/game.css'],quietSha=text=>createHash('sha256').update(text).digest('hex');
 assert.equal(quiet.baseCommit,'3a256354895a5a49270b9a9896bb3bbc313899df');
 assert.deepEqual(Object.keys(quiet.changedSource),['src/game.css']);
 assert.equal(quietSha(source),quietEdge.after);
 assert.ok(quiet.cssAppend&&source.endsWith(quiet.cssAppend));
 const quietRules=[...quiet.cssAppend.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m=>m[1].trim());
 const head="body[data-world=\"buncho\"][data-scene-controls=\"closed\"] .game-app[data-panel=\"outdoors\"] .game-panel-overlay[open][data-scene=\"true\"]:has(.finch-garden-stage[data-garden-density=\"regular\"]):not(:has(.finch-crow-scale-scene,.finch-raptor-scale-scene,.game-raptor-notice,.finch-crow-notice,.leaf-gift[open],.finch-garden-dock>details[open])) > .game-overlay-head",button="body[data-world=\"buncho\"][data-scene-controls=\"closed\"] .game-app[data-panel=\"outdoors\"] .game-panel-overlay[open][data-scene=\"true\"]:has(.finch-garden-stage[data-garden-density=\"regular\"]):not(:has(.finch-crow-scale-scene,.finch-raptor-scale-scene,.game-raptor-notice,.finch-crow-notice,.leaf-gift[open],.finch-garden-dock>details[open])) > .game-overlay-head [data-game-close-panel][data-home-icon]";
 assert.deepEqual(quietRules,[head,button,button+'::before',button+'>.game-route-label']);
 assert.ok(quiet.cssAppend.includes('@media(min-width:320px) and (max-width:600px) and (min-height:501px) and (orientation:portrait)'));
 source=source.slice(0,-quiet.cssAppend.length);
 assert.equal(quietSha(source),quietEdge.before);
 // Certify the exact selected home bird name-only append, then preserve
 // every miniature decoration and preceding source guard on original bytes.
 const selected=JSON.parse(readFileSync(new URL('../docs/qa/home-selected-name-scope.json',import.meta.url),'utf8'));
 const selectedEdge=selected.changedSource['src/game.css'],selectedSha=text=>createHash('sha256').update(text).digest('hex');
 assert.deepEqual(Object.keys(selected.changedSource),['src/game.css']);
 assert.equal(selectedSha(source),selectedEdge.after);
 assert.ok(selected.cssAppend&&source.endsWith(selected.cssAppend));
 const selectedRules=selected.cssAppend.replace(/\/\*[\s\S]*?\*\//g,'').trim();
 assert.match(selectedRules,/^\.game-app \.game-room\[data-field="home"\] button\.game-room-bird\[aria-pressed="true"\]>\.game-home-role\{\s*background:#[\da-f]+!important;color:#[\da-f]+;border-color:#[\da-f]+;\s*box-shadow:inset 0 0 0 1px #[\da-f]+;\s*\}$/);
 source=source.slice(0,-selected.cssAppend.length);
 assert.equal(selectedSha(source),selectedEdge.before);
 // Certify only startup-recovery selectors and reverse this exact suffix.
 const recovery=JSON.parse(readFileSync(new URL('../docs/qa/initial-open-retry-scope.json',import.meta.url),'utf8'));
 const recoveryEdge=recovery.changedSource['src/game.css'],recoverySha=text=>createHash('sha256').update(text).digest('hex');
 assert.equal(recoverySha(source),recoveryEdge.after);
 assert.ok(recovery.cssAppend&&source.endsWith(recovery.cssAppend));
 const recoveryRules=[...recovery.cssAppend.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m=>m[1].trim());
 assert.deepEqual(recoveryRules,[
  'body[data-world="buncho"] #game-root > .game-start-recovery',
  '.game-start-recovery-card',
  '.game-start-recovery-card h2',
  '.game-start-recovery-card p',
  '.game-start-recovery-card button',
  '.game-start-recovery-card .game-start-retry',
  '.game-start-recovery-card button:focus-visible',
  'body[data-world="buncho"]:has(#game-root > .game-start-recovery) .game-scene-controls-toggle'
 ]);
 source=source.slice(0,-recovery.cssAppend.length);
 assert.equal(recoverySha(source),recoveryEdge.before);
 // Verify the roster's exact suffix and its selectors before all older guards.
 const roster=JSON.parse(readFileSync(new URL('../docs/qa/roster-search-scope.json',import.meta.url),'utf8'));
 const rosterEdge=roster.changedSource['src/game.css'],rosterEdits=roster.sourceEdits['src/game.css'];
 const rosterSha=text=>createHash('sha256').update(text).digest('hex');
 assert.equal(rosterSha(source),rosterEdge.after);
 assert.equal(rosterEdits.length,1);
 const rosterEdit=rosterEdits[0];
 assert.ok(rosterEdit.before&&rosterEdit.after.startsWith(rosterEdit.before)&&source.endsWith(rosterEdit.after));
 const rosterAppend=rosterEdit.after.slice(rosterEdit.before.length).replace(/\/\*[\s\S]*?\*\//g,'');
 const rosterSelectors=[...rosterAppend.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m=>m[1].trim());
 assert.deepEqual(rosterSelectors,[
  '.game-roster-catalog [hidden]',
  '.game-roster-catalog .game-roster-search',
  '.game-roster-catalog .game-roster-search label',
  '.game-roster-search-controls',
  '.game-app .game-roster-search-controls input',
  '.game-app .game-roster-search-controls button',
  '.game-roster-catalog [data-roster-results]',
  '.game-roster-catalog .game-roster-card>.game-roster-identity',
  '.game-roster-catalog .game-roster'
 ]);
 assert.ok(rosterAppend.includes('@media(max-width:480px)'));
 source=source.slice(0,-rosterEdit.after.length)+rosterEdit.before;
 assert.equal(rosterSha(source),rosterEdge.before);
 // Verify the latest decoration-only rules and restore the exact preceding
 // stylesheet, keeping every prior scene/miniature selector guard intact.
 const decor=JSON.parse(readFileSync(new URL('../docs/qa/decor-owned-first-scope.json',import.meta.url),'utf8'));
 const decorEdge=decor.changedSource['src/game.css'],decorSha=text=>createHash('sha256').update(text).digest('hex');
 assert.equal(decorSha(source),decorEdge.after);
 assert.ok(decor.cssAppend&&source.endsWith(decor.cssAppend));
 const decorRules=[...decor.cssAppend.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m=>m[1].trim());
 assert.equal(decorRules.length,47);
 for(const selector of decorRules.slice(0,40))assert.match(selector,/^body\[data-world="buncho"\] (?:\.game-app )?\.game-decoration\[data-decor-mode(?:="(?:owned|all)")?\]/);
 const railBody='body[data-world="buncho"][data-scene-controls="open"]:has(.game-app[data-panel="garden"] .game-room[data-field="home"][data-portrait-packing^="rail"])';
 const railRoot='body[data-world="buncho"][data-scene-controls="open"] .game-app[data-panel="garden"]:has(.game-room[data-field="home"][data-portrait-packing^="rail"])';
 const railDock=railRoot+' .game-bottom-dock[data-home-dock="true"]';
 assert.deepEqual(decorRules.slice(40),[railBody,railDock,railDock+'>:is(button,#game-open-bird,#game-nav-open)',railDock+'>button>span',railDock+'>button::before',railBody+' .game-scene-controls-toggle',railRoot+' .game-main>.game-heading']);
 source=source.slice(0,-decor.cssAppend.length);
 assert.equal(decorSha(source),decorEdge.before);
 // Certify the exact limited badge spacing CSS; no other artwork or layout selectors.
 const badge=JSON.parse(readFileSync(new URL('../docs/qa/room-name-clearance-scope.json',import.meta.url),'utf8'));
 const badgeEdge=badge.changedSource['src/game.css'],badgeSha=text=>createHash('sha256').update(text).digest('hex');
 assert.equal(badgeSha(source),badgeEdge.after);
 assert.ok(source.endsWith(badge.cssAppend));
 assert.equal(badge.cssAppend.replace(/\/\*[\s\S]*?\*\//g,'').trim(),".game-app .game-room[data-field=\"home\"][data-home-crowded=\"false\"][data-portrait-packing=\"rail-short\"] .game-room-bird>.game-home-role[data-home-name][data-home-role=\"family\"]{\n max-width:min(104px,calc(100% + 8px));\n}\n@media (max-width:600px) and (min-height:501px) and (max-height:568px) and (orientation:portrait){\n .game-app .game-room[data-field=\"home\"][data-home-crowded=\"false\"][data-portrait-packing=\"normal\"] .game-room-bird>.game-home-role[data-home-name][data-home-role=\"family\"]{\n  line-height:max(14.4px,1.05em);padding-block:clamp(0px,calc(4px - .125rem),2px);\n }\n .game-app .game-room[data-field=\"home\"][data-home-crowded=\"false\"][data-portrait-packing=\"normal\"] .game-room-bird>.game-home-role[data-home-role=\"self\"]{\n  padding-block:clamp(0px,calc(2px - .0625rem),1px);\n }\n}");
 source=source.slice(0,-badge.cssAppend.length);
 assert.equal(badgeSha(source),badgeEdge.before);
 // The quiet-scene guide uses only the two existing compact/no-space states.
 // Certify that narrow CSS scope and reverse the exact source edge.
 const clearance=JSON.parse(readFileSync(new URL('../docs/qa/first-care-clearance-scope.json',import.meta.url),'utf8'));
 const clearanceEdge=clearance.changedSource['src/game.css'],clearanceEdits=clearance.sourceEdits['src/game.css'];
 const clearanceSha=text=>createHash('sha256').update(text).digest('hex');
 assert.equal(clearanceSha(source),clearanceEdge.after);
 assert.equal(clearanceEdits.length,1);
 const clearanceEdit=clearanceEdits[0];
 assert.ok(clearanceEdit.before&&clearanceEdit.after.startsWith(clearanceEdit.before)&&source.endsWith(clearanceEdit.after));
 const clearanceAppend=clearanceEdit.after.slice(clearanceEdit.before.length).replace(/\/\*[\s\S]*?\*\//g,'');
 const clearanceRules=[...clearanceAppend.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m=>m[1].trim());
 assert.deepEqual(clearanceRules,[
  'body[data-world="buncho"][data-scene-controls="closed"] .game-app .game-main > .game-first-care[data-guide-compact]',
  'body[data-world="buncho"][data-scene-controls="closed"] .game-app .game-main > [data-guide-no-space]'
 ]);
 source=source.slice(0,-clearanceEdit.after.length)+clearanceEdit.before;
 assert.equal(clearanceSha(source),clearanceEdge.before);
 // Prove that the latest append targets only the nestling watch card, then
 // restore the exact earlier stylesheet before all pre-existing assertions.
 const watch=JSON.parse(readFileSync(new URL('../docs/qa/nestling-watch-scope.json',import.meta.url),'utf8'));
 const watchEdge=watch.changedSource['src/game.css'],watchEdits=watch.sourceEdits['src/game.css'];
 const watchSha=text=>createHash('sha256').update(text).digest('hex');
 assert.equal(watchSha(source),watchEdge.after);
 assert.equal(watchEdits.length,1);
 const watchEdit=watchEdits[0];
 assert.ok(watchEdit.before&&watchEdit.after.startsWith(watchEdit.before)&&source.endsWith(watchEdit.after));
 const watchAppend=watchEdit.after.slice(watchEdit.before.length).replace(/\/\*[\s\S]*?\*\//g,'');
 const watchRules=[...watchAppend.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m=>m[1].trim());
 assert.equal(watchRules.length,18);
 for(const selector of watchRules)assert.match(selector,/^(?:body\[data-world="buncho"\] \.game-app )?\.game-bird-sheet \.game-nest-watch(?:[\s.:>\[-]|$)/);
 source=source.slice(0,-watchEdit.after.length)+watchEdit.before;
 assert.equal(watchSha(source),watchEdge.before);

 // Certify the exact appended meal-only sprite transform, then retain
 // every prior miniature and room stylesheet assertion.
 const meal=JSON.parse(readFileSync(new URL('../docs/qa/home-meal-contact-scope.json',import.meta.url),'utf8'));
 const mealEdge=meal.changedSource['src/game.css'],mealEdits=meal.sourceEdits['src/game.css'];
 const mealSha=text=>createHash('sha256').update(text).digest('hex');
 assert.equal(mealSha(source),mealEdge.after);
 assert.equal(mealEdits.length,1);
 const mealEdit=mealEdits[0];
 assert.ok(mealEdit.before&&mealEdit.after.startsWith(mealEdit.before)&&source.endsWith(mealEdit.after));
 const mealAppend=mealEdit.after.slice(mealEdit.before.length);
 const mealRules=[...mealAppend.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m=>[m[1].trim(),m[2].trim()]);
 assert.deepEqual(mealRules,[
  ['.game-app .game-room[data-field="home"] .game-room-bird:is([data-anchor="home-meal-contact"],[data-tall-anchor="home-meal-contact"])>.game-sprite','transform:scale(var(--meal-art-scale,1));transform-origin:54% 97.5%;']
 ]);
 source=source.slice(0,-mealEdit.after.length)+mealEdit.before;
 assert.equal(mealSha(source),mealEdge.before);
 // The two new sparse-home rules preserve a visible bath name and
 // a stable closed rail. Reverse this exact reviewed source edge first.
 const bath=JSON.parse(readFileSync(new URL('../docs/qa/home-bath-contact-scope.json',import.meta.url),'utf8'));
 const bathEdge=bath.changedSource['src/game.css'],bathEdits=bath.sourceEdits['src/game.css'];
 const bathSha=text=>createHash('sha256').update(text).digest('hex');
 assert.equal(bathSha(source),bathEdge.after);
 assert.equal(bathEdits.length,1);
 const bathEdit=bathEdits[0];
 assert.ok(bathEdit.before&&bathEdit.after.startsWith(bathEdit.before)&&source.endsWith(bathEdit.after));
 const bathAppend=bathEdit.after.slice(bathEdit.before.length);
 const bathRules=[...bathAppend.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m=>[m[1].trim(),m[2].trim()]);
 assert.deepEqual(bathRules,[
  ['.game-app .game-room[data-field="home"][data-home-crowded="false"][data-portrait-controls="split"][data-portrait-packing="normal"] .game-room-bird[data-action="bath"]>.game-home-role','top:auto;bottom:calc(100% + 2px);'],
  ['body[data-world="buncho"][data-scene-controls="closed"]:has(.game-app[data-panel="garden"] .game-room[data-field="home"][data-home-crowded="false"][data-portrait-controls="split"][data-portrait-packing="normal"]) .game-scene-controls-toggle','top:auto!important;bottom:calc(4px + env(safe-area-inset-bottom,0px))!important;left:max(4px,env(safe-area-inset-left,0px))!important;right:auto!important;width:44px;min-width:44px;height:52px;min-height:44px;padding:4px;']
 ]);
 source=source.slice(0,-bathEdit.after.length)+bathEdit.before;
 assert.equal(bathSha(source),bathEdge.before);
 // Only the reviewed portrait name badge may follow the notice
 // suffix. Certify its exact bytes, media range and three name selectors,
 // then restore the immediately preceding notice stylesheet.
 const nameRoom=JSON.parse(readFileSync(new URL('../docs/qa/self-name-room-scope.json',import.meta.url),'utf8'));
 const nameEdge=nameRoom.changedSource['src/game.css'],nameEdits=nameRoom.sourceEdits['src/game.css'];
 const nameSha=text=>createHash('sha256').update(text).digest('hex');
 assert.equal(nameSha(source),nameEdge.after);
 assert.equal(nameEdits.length,1);
 const nameEdit=nameEdits[0];
 assert.ok(nameEdit.before&&nameEdit.after.startsWith(nameEdit.before)&&source.endsWith(nameEdit.after));
 const nameAppend=nameEdit.after.slice(nameEdit.before.length);
 const nameCss=nameAppend.replace(/\/\*[\s\S]*?\*\//g,'').trim();
 const nameMedia='@media(max-width:600px) and (min-height:501px) and (orientation:portrait){';
 assert.ok(nameCss.startsWith(nameMedia)&&nameCss.endsWith('}'));
 const nameBody=nameCss.slice(nameMedia.length,-1);
 const nameRules=[...nameBody.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m=>m[1].trim());
 assert.deepEqual(nameRules,[
  '.game-app .game-room[data-field="home"][data-home-crowded][data-portrait-packing] .game-room-bird>.game-home-role[data-home-role="self"]',
  '.game-app .game-room[data-field="home"] .game-home-role[data-home-role="self"] .game-home-self-prefix',
  '.game-app .game-room[data-field="home"] .game-home-role[data-home-role="self"] svg'
 ]);
 assert.ok(!nameAppend.includes('garden-story')&&!nameAppend.includes('finch-garden'));
 source=source.slice(0,-nameEdit.after.length)+nameEdit.before;
 assert.equal(nameSha(source),nameEdge.before);
 // The reviewed event notice block deliberately styles only its own cards.
 // Prove the exact append and its selectors, then run every earlier guard on
 // the byte-identical stylesheet they previously certified.
 const notices=JSON.parse(readFileSync(new URL('../docs/qa/home-event-notices-scope.json',import.meta.url),'utf8'));
 const edge=notices.changedSource['src/game.css'],edits=notices.sourceEdits['src/game.css'];
 const sha=text=>createHash('sha256').update(text).digest('hex');
 assert.equal(sha(source),edge.after);
 assert.equal(edits.length,1);
 const {before,after}=edits[0];
 assert.ok(before&&after.startsWith(before)&&source.endsWith(after));
 const append=after.slice(before.length);
 assert.ok(append&&!append.includes('garden-story')&&!append.includes('finch-garden'));
 const rules=[...append.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m=>[m[1].trim(),m[2].trim()]);
 assert.equal(rules.length,11);
 const prefix='body[data-world="buncho"]';
 assert.deepEqual(rules.map(([selector])=>selector),[
  prefix+' .game-app .game-main',
  prefix+' .game-app .game-main > :is([data-adoption-open],.game-auto-gift)[data-notice-compact]',
  prefix+' .game-menu-notices[hidden]',
  prefix+' .game-menu-notices',
  prefix+' .game-menu-notices > :is(.game-auto-gift,.game-adoption-invitation)',
  prefix+' .game-menu-notices > .game-auto-gift',
  prefix+' .game-menu-notices button > span',
  prefix+' .game-menu-notices button > svg',
  prefix+'[data-scene-controls="closed"]:has(.game-app[data-panel="garden"] .game-menu-notices:not([hidden])) .game-scene-controls-toggle::after',
  prefix+' .game-auto-gift .game-gift-menu-label',
  prefix+' .game-menu-notices .game-auto-gift .game-gift-menu-label'
 ]);
 // The only broad selector is a declaration of four notice insets, not a style change.
 assert.deepEqual(rules[0][1].split(';').map(s=>s.trim()).filter(Boolean),[
  '--notice-safe-left:env(safe-area-inset-left,0px)','--notice-safe-right:env(safe-area-inset-right,0px)',
  '--notice-safe-top:env(safe-area-inset-top,0px)','--notice-safe-bottom:env(safe-area-inset-bottom,0px)'
 ]);
 source=source.slice(0,-after.length)+before;
 assert.equal(sha(source),edge.before);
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

