import test from 'node:test';
import assert from 'node:assert/strict';
import {PERCH_DISCOVERY_IDS,startPerchDiscovery,answerPerchDiscovery,perchSceneGeometry} from '../src/home-perch-discovery.js';
import {renderPerchDiscoveryOffer,renderPerchDiscoveryPanel,perchPhotoState,bindPerchDiscoveryPhoto} from '../src/home-perch-discovery-ui.js';
import {gameBirdSvg} from '../src/game.js';
import {furnitureSvg} from '../src/field-visuals.js';
import {DECOR_COLORS,serializeWorld} from '../src/engine.js';
import {perchWorld,profiles,freezeTree} from './fixtures/perch-discovery.js';
const options={birdSvg:gameBirdSvg,fallbackArt:id=>furnitureSvg('perch',DECOR_COLORS.find(c=>c.id===id.split('-')[1]).hex,1),assetBase:'/game-art/furniture/'};
for(const id of PERCH_DISCOVERY_IDS)for(const stage of ['adult','juvenile'])for(const profile of Object.keys(profiles)){
 test(id+' '+stage+' '+profile+' native markup and image gate',()=>{
  const {world,bird,resting}=perchWorld(id,profile,stage);
  const before=serializeWorld(world);freezeTree(world);
  const plan=startPerchDiscovery(world,bird,resting);
  assert.match(renderPerchDiscoveryOffer(plan),/data-perch-action="open"/);
  const responses=[null,...plan.options.map(o=>answerPerchDiscovery(world,bird,resting,plan.key,o.id))];
  for(const reply of responses){
   const g=perchSceneGeometry(plan,reply,true),f=perchSceneGeometry(plan,reply,false);
   assert.ok(g&&f);assert.equal(g.pose,reply?.pose??'rest');
   assert.equal(f.feet,null);assert.equal(f.focus,null);
   const html=renderPerchDiscoveryPanel(bird,plan,reply,options);
   assert.match(html,/data-perch-photo-state="pending"/);
   assert.match(html,/data-perch-photo-actor data-perch-pose="[^"]+" hidden/);
   assert.match(html,new RegExp('data-pose="'+g.pose+'"'));
   assert.match(html,new RegExp('src="/game-art/furniture/'+plan.asset.replace('.','\\.')+'"'));
   assert.equal((html.match(/data-perch-action="choice"/g)||[]).length,2);
   assert.equal((html.match(/data-perch-action="close"/g)||[]).length,1);
   assert.equal((html.match(/min-height:44px/g)||[]).length,3);
   assert.equal((html.match(/aria-pressed="true"/g)||[]).length,reply?1:0);
   assert.equal((html.match(/data-perch-focus hidden/g)||[]).length,reply?1:0);
   assert.ok(g.feet.every(x=>x>=0&&x<=1));
   assert.match(html,/data-perch-fallback/);
   assert.ok(!/localStorage|onclick=|onerror=|onload=/.test(html));
   if(reply?.kind==='approach'){
    const safe=html.match(/<span data-perch-safe-caption>([^<]*)<\/span>/)?.[1];
    assert.ok(safe?.includes('気になるみたい'));assert.ok(!safe.includes('ぴょん'));
   }
  }
  assert.equal(serializeWorld(world),before);
 });
}
test('invalid plan / wrong bird / forged geometry not rendered; disabled button labels',()=>{
 const {world,bird,resting}=perchWorld('perch-cream-cozy','social');
 const p=startPerchDiscovery(world,bird,resting),r=answerPerchDiscovery(world,bird,resting,p.key,'arch');
 assert.equal(renderPerchDiscoveryPanel({...bird,id:'other'},p,r,options),'');
 assert.equal(renderPerchDiscoveryPanel(bird,{...p,asset:'another.webp'},r,options),'');
 assert.equal(renderPerchDiscoveryPanel(bird,{...p,assetSize:[1,1]},r,options),'');
 assert.equal(renderPerchDiscoveryPanel(bird,p,{...r,birdId:'other'},options),'');
 assert.equal(renderPerchDiscoveryPanel(bird,p,{...r,pose:'peck'},options),'');
 assert.equal(renderPerchDiscoveryPanel(bird,p,{...r,feet:[.2,.2]},options),'');
 assert.equal(renderPerchDiscoveryPanel(bird,p,undefined,options),'');
 assert.equal(renderPerchDiscoveryPanel(bird,p,r,{...options,birdSvg:null}),'');
 const h=renderPerchDiscoveryPanel({...bird,name:'<おもち&"きび">'},p,r,{...options,disabled:true});
 assert.ok(h.includes('&lt;おもち&amp;&quot;きび&quot;&gt;'));
 assert.equal((h.match(/ disabled>/g)||[]).length,3);
 const longContext={...resting,viewKey:'v'.repeat(4096)};
 const longPlan=startPerchDiscovery(world,bird,longContext);assert.ok(longPlan.key.length>4096);assert.ok(renderPerchDiscoveryOffer(longPlan));
 const furniture={...p,source:'furniture'};
 assert.equal(renderPerchDiscoveryOffer(furniture),'');
 assert.match(renderPerchDiscoveryPanel(bird,furniture,r,options),/どっち？に もどる/);
});
test('photo state rejects error, wrong file, wrong dimensions, pending and null',()=>{
 const url='https://b02.test/game-art/furniture/arch-perch-v7.webp';
 const good={complete:true,naturalWidth:480,naturalHeight:188,requested:url,currentSrc:url,expected:url,width:480,height:188};
 assert.equal(perchPhotoState(good),'ready');
 assert.equal(perchPhotoState({...good,complete:false,naturalWidth:0,naturalHeight:0,currentSrc:''}),'pending');
 for(const delta of [{error:true},{currentSrc:''},{currentSrc:'https://b02.test/old.webp'},{requested:'https://b02.test/old.webp'},{naturalWidth:479},{naturalHeight:0},{expected:null},{width:0,naturalWidth:0}]){
  assert.equal(perchPhotoState({...good,...delta}),'failed');
 }
});
// This is a deliberately small DOM double: verifies transitions, cleanup and
// stale event rejection, not browser layout or network behavior.
function mockPanel({initial='pending',withFocus=true}={}){
 const raw='/game-art/furniture/arch-perch-v7.webp',url='https://b02.test'+raw;
 const listeners=new Map(),nodes={};
 const image={ownerDocument:{baseURI:'https://b02.test/'},src:url,currentSrc:'',complete:false,naturalWidth:0,naturalHeight:0,style:{visibility:'hidden'},
  getAttribute:k=>({'data-perch-expected':raw,width:'480',height:'188'}[k]),
  addEventListener:(k,fn)=>listeners.set(k,fn),removeEventListener:(k,fn)=>{if(listeners.get(k)===fn)listeners.delete(k);}};
 const actor={hidden:true},focus=withFocus?{hidden:true}:null,fallback={style:{display:'flex'}},ready={hidden:true},safe={hidden:false};
 Object.assign(nodes,{'[data-perch-photo]':image,'[data-perch-photo-actor]':actor,'[data-perch-focus]':focus,
 '[data-perch-fallback]':fallback,'[data-perch-ready-caption]':ready,'[data-perch-safe-caption]':safe});
 const panel={isConnected:true,dataset:{},matches:s=>s==='[data-perch-discovery]',querySelector:s=>nodes[s]||null,contains:n=>Object.values(nodes).includes(n)};
 const loaded=()=>Object.assign(image,{complete:true,naturalWidth:480,naturalHeight:188,currentSrc:url});
 if(initial==='ready')loaded();
 if(initial==='failed')image.complete=true;
 return {image,panel,actor,focus,fallback,ready,safe,listeners,nodes,loaded};
}
test('image pending→ready→error; both visuals are mutually exclusive',()=>{
 const m=mockPanel(),dispose=bindPerchDiscoveryPhoto(m.panel);
 assert.equal(m.panel.dataset.perchPhotoState,'pending');assert.equal(m.actor.hidden,true);assert.equal(m.fallback.style.display,'flex');
 m.loaded();m.listeners.get('load')({type:'load'});
 assert.equal(m.panel.dataset.perchPhotoState,'ready');assert.equal(m.actor.hidden,false);assert.equal(m.focus.hidden,false);assert.equal(m.fallback.style.display,'none');
 assert.equal(m.ready.hidden,false);assert.equal(m.safe.hidden,true);
 m.listeners.get('error')({type:'error'});
 assert.equal(m.panel.dataset.perchPhotoState,'failed');assert.equal(m.actor.hidden,true);assert.equal(m.focus.hidden,true);assert.equal(m.fallback.style.display,'flex');
 assert.equal(m.ready.hidden,true);assert.equal(m.safe.hidden,false);dispose();assert.equal(m.listeners.size,0);
});
test('cached ready or cached error before binding and no initial marker',()=>{
 const a=mockPanel({initial:'ready',withFocus:false}),b=mockPanel({initial:'failed'});
 const da=bindPerchDiscoveryPhoto(a.panel),db=bindPerchDiscoveryPhoto(b.panel);
 assert.equal(a.panel.dataset.perchPhotoState,'ready');assert.equal(a.actor.hidden,false);
 assert.equal(b.panel.dataset.perchPhotoState,'failed');assert.equal(b.actor.hidden,true);da();db();
});
test('old callback after rerender/rebind/detach cannot change current view',()=>{
 const a=mockPanel(),d=bindPerchDiscoveryPhoto(a.panel),old=a.listeners.get('load');
 const d2=bindPerchDiscoveryPhoto(a.panel);a.loaded();old({type:'load'});
 assert.equal(a.panel.dataset.perchPhotoState,'pending');
 a.panel.isConnected=false;a.listeners.get('load')({type:'load'});
 assert.equal(a.panel.dataset.perchPhotoState,'pending');
 a.panel.isConnected=true;a.nodes['[data-perch-photo]']={};
 a.listeners.get('load')({type:'load'});assert.equal(a.panel.dataset.perchPhotoState,'pending');
 d();d2();assert.equal(a.listeners.size,0);
});
