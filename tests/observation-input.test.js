import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// Run the real input checks up to the point where a valid action is dispatched.
// Keep the read poll pending while restoring the clicked element, as in WebKit.
const source=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
const start=source.indexOf('async function useHomeFurniture(button){');
const end=source.indexOf('const b=chosen(),context=homeFurnitureContext(b);',start);
assert.ok(start>0&&end>start);
const check=new Function('state',`
 const alive=true,busy=true,document={hidden:false},root={contains:()=>true};
 const fieldPending=false,economyPending=false,homeGoodbyePending=false,error=false,careRub=false;
 const chosen=()=>({id:'b1'}),homeFurnitureContext=()=>({key:'room'});
 const homeFurnitureTurn={observation:{key:'current'}};
 const settlePresentationPoll=()=>state.poll;
 ${source.slice(start,end)}
 return true;
 }
 return useHomeFurniture(state.button);
`);
for(const action of ['observe','observe-back']){
 for(const field of ['observationKey','observationSource','toyObservation']){
  test(action+' rejects '+field+' changed before or during a read poll',async()=>{
   const box={dataset:{homeFurnitureKey:'room'}};
   const scene={dataset:{observationKey:'current',observationSource:'furniture',toyObservation:'toy-lemon-cozy'}};
   const button={
    dataset:{homeFurnitureAction:action,homeFurnitureDestination:'toy-lemon-cozy',observationChoice:'flower'},
    getClientRects:()=>[{}],closest:selector=>selector==='[data-toy-observation]'?scene:box
   };
   const {promise:poll,resolve}=Promise.withResolvers();
   const correct=scene.dataset[field];
   scene.dataset[field]='stale';
   const invalid=check({button,poll});
   scene.dataset[field]=correct;resolve(true);
   assert.equal(await invalid,undefined);
   const changed=check({button,poll});
   scene.dataset[field]='stale';
   assert.equal(await changed,undefined);
   scene.dataset[field]=correct;
   assert.equal(await check({button,poll}),true);
  });
 }
}
