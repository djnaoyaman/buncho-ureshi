import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
function gate(name,stop,context){
 const start=source.indexOf('async function '+name+'(button){'),end=source.indexOf(stop,start);
 assert.ok(start>=0&&end>start);
 return new Function('state',`
 const alive=true,busy=true,document={hidden:false},root={contains:()=>true};
 const fieldPending=false,economyPending=false,homeGoodbyePending=false,error=false,careRub=false;
 const selected='b1',chosen=()=>({id:selected}),homeFurnitureContext=()=>({key:'room'});
 const homeFurnitureTurn={tap:state.tap},settlePresentationPoll=()=>state.poll;
 ${context}
 ${source.slice(start,end)}
 return true;
 }
 return ${name}(state.button);
 `);
}
const tapGate=gate('useHomeFurniture','const b=chosen(),context=homeFurnitureContext(b);','');
const noticeGate=gate('useNoticeObservation',"if(action==='open'&&!scene)",'const noticeObservationContext=()=>({plan:{key:"view",itemId:"toy-lemon-cozy"},states:1});');
for(const action of ['tap','tap-back','again','noticed']){
 const notice=action==='noticed',reply=action==='again';
 const props=notice?{observationKey:'view',toyObservation:'toy-lemon-cozy',observationSource:'noticed'}:
  {homeFurnitureTap:'toy-mint-cozy',homeFurnitureTapBird:'b1',tapPhase:reply?'reply':'call',tapSeat:reply?'0':'1'};
 for(const field of [...Object.keys(props),'replace'])test(action+' validates '+field+' across the read poll',async()=>{
  const tap=reply?{first:1,result:{seat:0}}:{first:1};
  const original={dataset:{...props}},box={dataset:{homeFurnitureKey:'room',birdId:'b1'}};
  let scene=original;
  const button={dataset:notice?{noticeObservation:'choice',observationChoice:'flower'}:{
   homeFurnitureDestination:'toy-mint-cozy',homeFurnitureAction:reply?'tap':action,homeFurnitureTapSpot:reply?'again':'0'},
   get previousElementSibling(){return scene;},getClientRects:()=>[{}],
   closest:q=>['[data-home-furniture-tap]','[data-toy-observation]'].includes(q)?scene:box};
  const enter=()=> (notice?noticeGate:tapGate)({button,poll:Promise.resolve(true),tap});
  if(field!=='replace'){
   scene.dataset[field]='stale';
   const early=enter();
   scene.dataset[field]=props[field];
   assert.equal(await early,undefined);
  }
  const pending=enter();
  if(field==='replace')scene={dataset:{...props}};
  else scene.dataset[field]='stale';
  assert.equal(await pending,undefined);
  scene=original;scene.dataset={...props};
  assert.equal(await enter(),true);
 });
}
