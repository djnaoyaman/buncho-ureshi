import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=file=>readFileSync(new URL('../'+file, import.meta.url),'utf8');
const sha=text=>createHash('sha256').update(text).digest('hex');
test('only the three entrance captions and scoped closed-story layout advance the exact source protection edge',()=>{
 const doc=JSON.parse(read('docs/qa/garden-story-labels-scope.json'));
 assert.equal(doc.baseCommit,'a1833d7f923d021a60f4da400ee6bf4da9cb2b80');
 const files=['src/garden-leaf-event-ui.js','src/garden-expedition-ui.js','src/garden-showcase-ui.js','src/garden-story-scenes.css'];
 assert.deepEqual(Object.keys(doc.changedSource),files);assert.deepEqual(Object.keys(doc.sourceEdits),files);
 for(const [i,file] of files.entries()){
  const edge=doc.changedSource[file],edits=doc.sourceEdits[file];let source=read(file);
  // Replay the newer observation edge before checking the original labels.
  // Both the current bytes and reconstructed historical bytes must match.
  if(file==='src/garden-expedition-ui.js'){
   const homePairScope=JSON.parse(read('docs/qa/home-family-exchange-scope.json'));
   assert.equal(homePairScope.baseCommit,'401562bab4741f9ce1f98bb8181f9a85466e4576');
   const homePairEdge=homePairScope.changedSource[file];
   assert.equal(sha(source),homePairEdge.after);
   for(const edit of [...homePairScope.sourceEdits[file]].reverse()){
    assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
    assert.equal(source.split(edit.after).length,2);
    source=source.replace(edit.after,()=>edit.before);
   }
   assert.equal(sha(source),homePairEdge.before);
   const exchangeScope=JSON.parse(read('docs/qa/garden-family-exchange-scope.json'));
   assert.equal(exchangeScope.baseCommit,'362adde883b0e3ec69b9b9d6bf0fbe5a5f863cae');
   const partnerExchangeEdge=exchangeScope.changedSource[file];
   assert.equal(sha(source),partnerExchangeEdge.after);
   for(const edit of [...exchangeScope.sourceEdits[file]].reverse()){
    assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
    assert.equal(source.split(edit.after).length,2);
    source=source.replace(edit.after,()=>edit.before);
   }
   assert.equal(sha(source),partnerExchangeEdge.before);
   const siblingsScope=JSON.parse(read('docs/qa/family-guide-siblings-scope.json'));
   assert.equal(siblingsScope.baseCommit,'74df909aaf4c46d25d3f948a4606bdd79c881f3e');
   const siblingsEdge=siblingsScope.changedSource[file];
   assert.equal(sha(source),siblingsEdge.after);
   for(const edit of [...siblingsScope.sourceEdits[file]].reverse()){
    assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
    assert.equal(source.split(edit.after).length,2);
    source=source.replace(edit.after,()=>edit.before);
   }
   assert.equal(sha(source),siblingsEdge.before);
   const gestureScope=JSON.parse(read('docs/qa/family-guide-gesture-scope.json'));
   assert.equal(gestureScope.baseCommit,'7bd4d341355aa25d3b10573368df45a4d43160c3');
   const gestureEdge=gestureScope.changedSource[file];
   assert.equal(sha(source),gestureEdge.after);
   for(const edit of [...gestureScope.sourceEdits[file]].reverse()){
    assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
    assert.equal(source.split(edit.after).length,2);
    source=source.replace(edit.after,()=>edit.before);
   }
   assert.equal(sha(source),gestureEdge.before);
   const choiceShare=JSON.parse(read('docs/qa/family-guide-memory-choice-scope.json'));
   assert.equal(choiceShare.baseCommit,'37a893f29e808181b3332404b76bac0e2be1597e');
   const choiceEdge=choiceShare.changedSource[file];
   assert.equal(sha(source),choiceEdge.after);
   for(const edit of [...choiceShare.sourceEdits[file]].reverse()){
    assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
    assert.equal(source.split(edit.after).length,2);
    source=source.replace(edit.after,()=>edit.before);
   }
   assert.equal(sha(source),choiceEdge.before);
   const diaryShare=JSON.parse(read('docs/qa/diary-discovery-share-scope.json'));
   assert.equal(diaryShare.baseCommit,'9223aacde017eb8dba7c84d71b0db5d1e5b40d20');
   const diaryEdge=diaryShare.changedSource[file];
   assert.equal(sha(source),diaryEdge.after);
   for(const edit of [...diaryShare.sourceEdits[file]].reverse()){
    assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
    assert.equal(source.split(edit.after).length,2);
    source=source.replace(edit.after,()=>edit.before);
   }
   assert.equal(sha(source),diaryEdge.before);
   const familyGuide=JSON.parse(read('docs/qa/family-garden-guide-scope.json'));
   assert.equal(familyGuide.baseCommit,'6090fcb40a5aed5b38af6157fe4a4e6c53af4ada');
   const familyGuideEdge=familyGuide.changedSource[file];
   assert.equal(sha(source),familyGuideEdge.after);
   for(const edit of [...familyGuide.sourceEdits[file]].reverse()){
    assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
    assert.equal(source.split(edit.after).length,2);
    source=source.replace(edit.after,()=>edit.before);
   }
   assert.equal(sha(source),familyGuideEdge.before);
   const exchange=JSON.parse(read('docs/qa/memory-garden-exchange-scope.json'));
   assert.equal(exchange.baseCommit,'2ec02548301643af957c2426e0774fb616a514d2');
   const exchangeEdge=exchange.changedSource[file];
   assert.equal(sha(source),exchangeEdge.after);
   for(const edit of [...exchange.sourceEdits[file]].reverse()){
    assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
    assert.equal(source.split(edit.after).length,2);
    source=source.replace(edit.after,()=>edit.before);
   }
   assert.equal(sha(source),exchangeEdge.before);
   const visit=JSON.parse(read('docs/qa/memory-garden-visit-scope.json'));
   assert.equal(visit.baseCommit,'5b0682b841f05d61cac33cdeae562b5918467982');
   const visitEdge=visit.changedSource[file];
   assert.equal(sha(source),visitEdge.after);
   for(const edit of [...visit.sourceEdits[file]].reverse()){
    assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
    assert.equal(source.split(edit.after).length,2);
    source=source.replace(edit.after,()=>edit.before);
   }
   assert.equal(sha(source),visitEdge.before);
   const play=JSON.parse(read('docs/qa/garden-discovery-play-scope.json'));
   assert.equal(play.baseCommit,'cab23207738fb27b6bd0e20f9dd06e3a8e274b08');
   assert.deepEqual(Object.keys(play.changedSource),[file]);
   const playEdge=play.changedSource[file];
   assert.equal(sha(source),playEdge.after);
   const playEdits=play.sourceEdits[file];
   assert.ok(playEdits.length);
   for(const edit of [...playEdits].reverse()){
    assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
    assert.equal(source.split(edit.after).length,2);
    source=source.replace(edit.after,()=>edit.before);
   }
   assert.equal(sha(source),playEdge.before);
   const second=JSON.parse(read('docs/qa/garden-second-observation-scope.json'));
   assert.equal(second.baseCommit,'75e89970296a9d719df16d391d710e7148f6a483');
   const secondEdge=second.changedSource[file];assert.equal(sha(source),secondEdge.after);
   for(const edit of [...second.sourceEdits[file]].reverse()){
    assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
    assert.equal(source.split(edit.after).length,2);source=source.replace(edit.after,()=>edit.before);
   }
   assert.equal(sha(source),secondEdge.before);
   const revisit=JSON.parse(read('docs/qa/garden-revisit-scope.json'));
   assert.equal(revisit.baseCommit,'b5e3ac890154d39a89c46dfc2ab38cfda689ac01');
   const revisitEdge=revisit.changedSource[file];assert.equal(sha(source),revisitEdge.after);
   for(const edit of [...revisit.sourceEdits[file]].reverse()){
    assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
    assert.equal(source.split(edit.after).length,2);source=source.replace(edit.after,edit.before);
   }
   assert.equal(sha(source),revisitEdge.before);
   const studio=JSON.parse(read('docs/qa/garden-studio-scope.json'));
   assert.equal(studio.baseCommit,'0b1ef6e09dd4b095bffff789bfde1da4a395af7c');
   const studioEdge=studio.changedSource[file];assert.equal(sha(source),studioEdge.after);
   for(const edit of [...studio.sourceEdits[file]].reverse()){
    assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
    assert.equal(source.split(edit.after).length,2);source=source.replace(edit.after,edit.before);
   }
   assert.equal(sha(source),studioEdge.before);
   const newer=JSON.parse(read('docs/qa/garden-observation-scope.json'));
   assert.equal(newer.baseCommit,'2bad7ed09fa0b785ee9f5a20dc726cc0f8ca9495');
   const latest=newer.changedSource[file];assert.equal(sha(source),latest.after);
   for(const edit of [...newer.sourceEdits[file]].reverse()){
    assert.ok(edit.before&&edit.after&&edit.before!==edit.after);
    assert.equal(source.split(edit.after).length,2);source=source.replace(edit.after,edit.before);
   }
   assert.equal(sha(source),latest.before);assert.equal(latest.before,edge.after);
  }
  assert.equal(sha(source),edge.after);assert.notEqual(edge.after,edge.before);assert.equal(edits.length,1);
  const {before,after}=edits[0];assert.ok(after.startsWith(before.slice(0,i===3?before.length:before.indexOf('</summary>'))));
  assert.equal(source.split(after).length,2);
  if(i<3)assert.equal(after,before.replace('</summary>',`<span class="garden-story-label" aria-hidden="true">${['はっぱ','たんけん','発表会'][i]}</span></summary>`));
  else{const css=after.slice(before.length).replace(/\/\*[\s\S]*?\*\//g,'');const selectors=[...css.matchAll(/([^{}]+)\{/g)].map(m=>m[1].trim());const scope='body[data-world="buncho"] .game-encounter-host .finch-garden > details.leaf-gift[name="garden-story"]:not([open]) > summary';assert.deepEqual(selectors,[scope,scope+' > .garden-botanical-icon',scope+' > .garden-story-label']);assert.match(css,/height:52px; min-height:52px/);}
  source=source.replace(after,before);assert.equal(sha(source),edge.before);
 }
});
