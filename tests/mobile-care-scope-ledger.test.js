import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cpSync,mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
function isolate(t){
 const dir=mkdtempSync(join(tmpdir(),'buncho-ledger-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 mkdirSync(join(dir,'docs'),{recursive:true});mkdirSync(join(dir,'tests/fixtures'),{recursive:true});
 for(const file of ['src','docs/qa','tests/fixtures/mobile-care-scope.js','package.json'])cpSync(join(root,file),join(dir,file),{recursive:true});
 const run=()=>spawnSync(process.execPath,['tests/fixtures/mobile-care-scope.js'],{cwd:dir,encoding:'utf8',timeout:30000});
 const change=(path,rewrite)=>{const file=join(dir,path);writeFileSync(file,rewrite(readFileSync(file,'utf8')));};
 return {run,change};
}
test('optimized protection chain still validates the genuine complete history',t=>{
 const f=isolate(t),r=f.run();assert.equal(r.error,undefined);assert.equal(r.status,0,r.stderr);
});
for(const [label,path,rewrite] of [
 ['rest floor reversible src/engine.js','docs/qa/rest-floor-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/engine.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['rest floor runtime src/engine.js','src/engine.js',text=>text+'\n/* synthetic tamper */'],
 ['rest floor reversible src/care-rules.js','docs/qa/rest-floor-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/care-rules.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['rest floor runtime src/care-rules.js','src/care-rules.js',text=>text+'\n/* synthetic tamper */'],
 ['rest floor reversible src/game-help.js','docs/qa/rest-floor-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/game-help.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['rest floor runtime src/game-help.js','src/game-help.js',text=>text+'\n/* synthetic tamper */'],
 ['rest care reversible src/engine.js','docs/qa/rest-care-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/engine.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['rest care runtime src/engine.js','src/engine.js',text=>text+'\n/* synthetic tamper */'],
 ['rest care reversible src/care-rules.js','docs/qa/rest-care-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/care-rules.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['rest care runtime src/care-rules.js','src/care-rules.js',text=>text+'\n/* synthetic tamper */'],
 ['rest care reversible src/care-schedule.js','docs/qa/rest-care-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/care-schedule.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['rest care runtime src/care-schedule.js','src/care-schedule.js',text=>text+'\n/* synthetic tamper */'],
 ['rest care reversible src/game-help.js','docs/qa/rest-care-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/game-help.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['rest care runtime src/game-help.js','src/game-help.js',text=>text+'\n/* synthetic tamper */'],
 ['family reunion reversible src/engine.js','docs/qa/family-reunion-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/engine.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['family reunion runtime src/engine.js','src/engine.js',text=>text+'\n/* synthetic tamper */'],
 ['family reunion reversible src/game.js','docs/qa/family-reunion-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/game.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['family reunion runtime src/game.js','src/game.js',text=>text+'\n/* synthetic tamper */'],
 ['family reunion reversible src/diary-paper.js','docs/qa/family-reunion-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/diary-paper.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['family reunion runtime src/diary-paper.js','src/diary-paper.js',text=>text+'\n/* synthetic tamper */'],
 ['family toy studio reversible src/diary-paper.js','docs/qa/family-toy-studio-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/diary-paper.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['family toy studio runtime src/diary-paper.js','src/diary-paper.js',text=>text+'\n/* synthetic tamper */'],
 ['family toy studio reversible src/studio.js','docs/qa/family-toy-studio-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/studio.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['family toy studio runtime src/studio.js','src/studio.js',text=>text+'\n/* synthetic tamper */'],
 ['family toy reversible src/game.js','docs/qa/family-toy-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/game.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['family toy runtime src/game.js','src/game.js',text=>text+'\n/* synthetic tamper */'],
 ['family toy reversible src/engine.js','docs/qa/family-toy-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/engine.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['family toy runtime src/engine.js','src/engine.js',text=>text+'\n/* synthetic tamper */'],
 ['family toy reversible src/home-care-response.js','docs/qa/family-toy-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/home-care-response.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['family toy runtime src/home-care-response.js','src/home-care-response.js',text=>text+'\n/* synthetic tamper */'],
 ['family toy reversible src/field-visuals.js','docs/qa/family-toy-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/field-visuals.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['family toy runtime src/field-visuals.js','src/field-visuals.js',text=>text+'\n/* synthetic tamper */'],
 ['home toy reversible src/game.js','docs/qa/home-toy-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/game.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['home toy runtime src/game.js','src/game.js',text=>text+'\n/* synthetic tamper */'],
 ['home toy reversible src/home-care-response.js','docs/qa/home-toy-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/home-care-response.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['home toy runtime src/home-care-response.js','src/home-care-response.js',text=>text+'\n/* synthetic tamper */'],
 ['home toy reversible src/home-autonomy.js','docs/qa/home-toy-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/home-autonomy.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['home toy runtime src/home-autonomy.js','src/home-autonomy.js',text=>text+'\n/* synthetic tamper */'],
 ['garden studio reversible src/game.js','docs/qa/garden-studio-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/game.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['garden studio runtime src/game.js','src/game.js',text=>text+'\n/* synthetic tamper */'],
 ['garden studio reversible src/garden-expedition-ui.js','docs/qa/garden-studio-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/garden-expedition-ui.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['garden studio runtime src/garden-expedition-ui.js','src/garden-expedition-ui.js',text=>text+'\n/* synthetic tamper */'],
 ['garden studio reversible src/studio.js','docs/qa/garden-studio-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/studio.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['garden studio runtime src/studio.js','src/studio.js',text=>text+'\n/* synthetic tamper */'],
 ['garden observation reversible src/garden-expedition.js','docs/qa/garden-observation-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/garden-expedition.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['garden observation runtime src/garden-expedition.js','src/garden-expedition.js',text=>text+'\n/* synthetic tamper */'],
 ['garden observation reversible src/garden-expedition-ui.js','docs/qa/garden-observation-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/garden-expedition-ui.js'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['garden observation runtime src/garden-expedition-ui.js','src/garden-expedition-ui.js',text=>text+'\n/* synthetic tamper */'],
 ['garden observation reversible src/game-keepsake-card.css','docs/qa/garden-observation-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/game-keepsake-card.css'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['garden observation runtime src/game-keepsake-card.css','src/game-keepsake-card.css',text=>text+'\n/* synthetic tamper */'],
 ['shared memory reversible diary edge','docs/qa/shared-memory-card-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/diary-paper.js'][0].before+='\n// synthetic tamper';return JSON.stringify(doc);}],
 ['shared memory reversible presentation edge','docs/qa/shared-memory-card-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/diary-paper.css'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['shared memory runtime presentation bytes','src/diary-paper.css',text=>text+'\n/* synthetic tamper */'],
 ['shared memory reversible studio edge','docs/qa/shared-memory-card-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/studio.js'][0].before+='\n// synthetic tamper';return JSON.stringify(doc);}],
 ['shared memory runtime diary bytes','src/diary-paper.js',text=>text+'\n// synthetic tamper'],
 ['shared memory runtime studio bytes','src/studio.js',text=>text+'\n// synthetic tamper'],
 ['shared play reversible engine edge','docs/qa/home-companion-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/engine.js'][0].before+='\n// synthetic tamper';return JSON.stringify(doc);}],
 ['shared play reversible game edge','docs/qa/home-companion-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/game.js'][0].before+='\n// synthetic tamper';return JSON.stringify(doc);}],
 ['shared play runtime engine bytes','src/engine.js',text=>text+'\n// synthetic tamper'],
 ['home recall reversible game edge','docs/qa/home-play-recall-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/game.js'][0].before+='\n// synthetic tamper';return JSON.stringify(doc);}],
 ['home recall reversible response edge','docs/qa/home-play-recall-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/home-care-response.js'][0].before+='\n// synthetic tamper';return JSON.stringify(doc);}],
 ['home invitation reversible game edge','docs/qa/home-play-invitations-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/game.js'][0].before+='\n// synthetic tamper';return JSON.stringify(doc);}],
 ['home invitation reversible pose edge','docs/qa/home-play-invitations-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/home-care-response.js'][0].before+='\n// synthetic tamper';return JSON.stringify(doc);}],
 ['home invitation runtime bytes','src/home-care-response.js',text=>text+'\n// synthetic tamper'],
 ['welcome report reversible game edge','docs/qa/welcome-away-presentation-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/game.js'][0].before+='\n// synthetic tamper';return JSON.stringify(doc);}],
 ['welcome report reversible CSS edge','docs/qa/welcome-away-presentation-scope.json',text=>{const doc=JSON.parse(text);doc.cssAppend+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['wide quiet home outbound reversible CSS edge','docs/qa/wide-quiet-home-outbound-scope.json',text=>{const doc=JSON.parse(text);doc.cssAppend+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['quiet home outbound reversible CSS edge','docs/qa/quiet-home-outbound-scope.json',text=>{const doc=JSON.parse(text);doc.cssAppend+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['quiet home outbound runtime CSS bytes','src/game.css',text=>text+'\n/* synthetic tamper */'],
 ['quiet garden return reversible CSS edge','docs/qa/quiet-garden-return-scope.json',text=>{const doc=JSON.parse(text);doc.cssAppend+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['quiet garden return runtime CSS bytes','src/game.css',text=>text+'\n/* synthetic tamper */'],
 ['home selected name reversible CSS edge','docs/qa/home-selected-name-scope.json',text=>{const doc=JSON.parse(text);doc.cssAppend+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['home selected name runtime CSS bytes','src/game.css',text=>text+'\n/* synthetic tamper */'],
 ['pet pose reversible edge','docs/qa/pet-personality-pose-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/home-care-response.js'][0].before+='\n// synthetic tamper';return JSON.stringify(doc);}],
 ['pet pose runtime bytes','src/home-care-response.js',text=>text+'\n// synthetic tamper'],
 ['pet reply reversible game edge','docs/qa/pet-personality-reply-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/game.js'][0].before+='\n// synthetic tamper';return JSON.stringify(doc);}],
 ['pet reply reversible presentation edge','docs/qa/pet-personality-reply-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/home-care-response.js'][0].before+='\n// synthetic tamper';return JSON.stringify(doc);}],
 ['pet reply runtime bytes','src/home-care-response.js',text=>text+'\n// synthetic tamper'],
 ['generic mount recovery reversible app edge','docs/qa/game-mount-retry-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/app.js'][0].before+='\n// synthetic tamper';return JSON.stringify(doc);}],
 ['generic mount cleanup reversible game edge','docs/qa/game-mount-retry-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/game.js'][0].before+='\n// synthetic tamper';return JSON.stringify(doc);}],
 ['generic mount recovery runtime bytes','src/app.js',text=>text+'\n// synthetic tamper'],
 ['initial open retry reversible edge','docs/qa/initial-open-retry-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/game.js'][0].before+='\n// synthetic tamper';return JSON.stringify(doc);}],
 ['initial open retry presentation edge','docs/qa/initial-open-retry-scope.json',text=>{const doc=JSON.parse(text);doc.cssAppend+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['studio draft guard reversible edge','docs/qa/studio-draft-guard-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/studio.js'][0].before+='\n// synthetic tamper';return JSON.stringify(doc);}],
 ['studio draft guard runtime bytes','src/studio.js',text=>text+'\n// synthetic tamper'],
 ['roster search reversible input edge','docs/qa/roster-search-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/game.js'][0].before+='\n// synthetic tamper';return JSON.stringify(doc);}],
 ['roster search reversible presentation edge','docs/qa/roster-search-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/game.css'][0].after+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['individual diary bytes','src/diary-paper.js',text=>text+'\n// synthetic tamper\n'],
 ['individual diary reversible edge','docs/qa/bird-diary-focus-scope.json',text=>{const doc=JSON.parse(text);doc.sourceEdits['src/diary-paper.css'][0].before+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['latest protected runtime bytes','src/game.js',text=>text+'\n// synthetic tamper\n'],
 ['latest protected presentation bytes','src/game.css',text=>text+'\n/* synthetic tamper */\n'],
 ['latest reversible presentation edge','docs/qa/decor-owned-first-scope.json',text=>{const doc=JSON.parse(text);doc.cssAppend+='\n/* synthetic tamper */';return JSON.stringify(doc);}],
 ['older protected runtime bytes','src/preservation-box.js',text=>text+'\n// synthetic tamper\n'],
 ['reconstructed previous version','docs/qa/return-clearance-scope.json',text=>{const doc=JSON.parse(text);doc.jsEdits[0].before+='\n// synthetic tamper';return JSON.stringify(doc);}],
 ['earlier ledger edge','docs/qa/talk-retry-scope.json',text=>{const doc=JSON.parse(text);doc.changedSource['src/preservation-box.js'].before='0'.repeat(64);return JSON.stringify(doc);}]
])test('optimized protection chain rejects '+label,t=>{
 const f=isolate(t);f.change(path,rewrite);const r=f.run();
 assert.equal(r.error,undefined);assert.notEqual(r.status,0);assert.match(r.stderr,/AssertionError/);
});
