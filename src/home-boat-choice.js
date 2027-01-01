// B07 | Read-only extension of the existing white-boat home panel.
// No persistent state, clock, RNG, reward, audio, DOM or storage access.
export const BOAT_CHOICE_ID='bath-cream-cozy';
export const BOAT_CHOICE_PHOTO='boat-bath-v6.webp';
const states=['start','send','return','peek','mid','mid-watch','child-return'];
const nativeStates=states.slice(0,4);
const stages=['adult','juvenile'],colors=['white','sakura','silver','cinnamon'];
const itemColors=['mint','rose','sky','lemon','lavender','peach','cream','aqua'],tiers=['cozy','lovely','special'];
const prefs=['探検','水浴び','おしゃべり','静かな枝'];
const validKey=x=>typeof x==='string'&&x.length>0&&x.length<=4096;
const int=x=>Number.isSafeInteger(x)&&x>=0;
const stat=x=>Number.isFinite(x)&&x>=0&&x<=100;
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const traits=b=>[b.personality?.curiosity,b.personality?.sociability,b.personality?.caution];

function owned(w,slot){
 const id=w.decor?.equipped?.[slot];
 if(!validKey(id)||!Array.isArray(w.decor?.inventory))return null;
 const hits=w.decor.inventory.filter(x=>x?.id===id);
 return hits.length===1&&hits[0].slot===slot&&itemColors.includes(hits[0].color)&&tiers.includes(hits[0].tier)&&id===slot+'-'+hits[0].color+'-'+hits[0].tier?id:null;
}
function live(w,b,c){
 if(!w||!b||!c||c.nativeReady!==true||c.alive!==true||c.visible!==true||c.tabCurrent!==true||
   c.sheetOpen!==true||c.pending!==false||c.moving!==false||c.panel!=='garden'||c.selectedId!==b.id||
   ![c.viewKey,c.turnKey,c.tabKey,w.worldId,b.id].every(validKey)||!int(w.revision)||!int(b.bornTick)||
   !Array.isArray(w.birds)||!w.birds.includes(b)||w.birds.filter(x=>x?.id===b.id).length!==1||
   b.home!=='resident'||!stages.includes(b.stage)||!colors.includes(b.color)||!prefs.includes(b.preference)||
   !traits(b).every(stat)||![b.needs?.food,b.needs?.energy].every(x=>stat(x)&&x>=60)||
   !validKey(b.action?.kind)||b.action.kind==='nest'||w.field?.place!=='home'||w.field.hostId!==null||
   w.guestFriendships?.active||w.encounters?.garden?.open||w.encounters?.raptor?.active||
   w.encounters?.active||w.encounters?.queue?.length||!Array.isArray(w.lifecycle?.birds))return null;
 const life=w.lifecycle.birds.filter(x=>x?.birdId===b.id);
 if(life.length!==1||life[0].death||life[0].condition||
    w.lifecycle.birds.some(x=>x.condition&&w.birds.some(y=>y.id===x.birdId&&y.home==='resident')))return null;
 const bath=owned(w,'bath'),paper=owned(w,'paper');
 if(bath!==BOAT_CHOICE_ID||!paper)return null;
 const [curiosity,sociability,caution]=traits(b);
 const profile=caution>Math.max(curiosity,sociability)||b.preference==='静かな枝'?'quiet':
    b.preference==='水浴び'?'water':b.preference==='おしゃべり'?'social':'explorer';
 // Readiness is threshold-gated across a proven local poll; identity covers every
 // visual dependency. All other mutations (including same-revision imports)
 // are refused by the controller via full current snapshot comparison.
 const identity=JSON.stringify(['B07',w.worldId,b.id,b.bornTick,b.stage,b.color,b.preference,...traits(b),
    bath,paper,c.viewKey,c.turnKey,c.tabKey]);
 return {identity,key:JSON.stringify([identity,w.revision]),revision:w.revision,
   birdId:b.id,stage:b.stage,itemId:bath,paperId:paper,profile};
}
const position={start:67,send:176,return:67,peek:87,mid:128,'mid-watch':128,'child-return':67};
function scene(l,state){
 const boatX=position[state],surface=l.paperId==='paper-sky-cozy'?'mirror':l.paperId==='paper-aqua-cozy'?'ripple':'plain';
 const base={boatX,surface,wakeRadii:surface==='ripple'?[12,26,44]:[19],target:'boat',
   boatY:92,birdWidth:24,birdBottom:49,mark:null,markAnchor:null,markPosition:null,gaze:null,
   shore:'child',reverseHull:false,nativeTurn:nativeStates.includes(state)?state:null};
 if(nativeStates.includes(state)){
   // Exact legacy boatPlay decision for ready birds (no change to fixture/trial).
   const away=state==='send',back=state==='return',peek=state==='peek',quiet=l.profile==='quiet';
   const response=quiet?['tilt','soft','そっと ひとおし。すいーっ。']:
     l.profile==='water'?['preen','splash','はねで ぱしゃっ！ かえってきた！']:
     l.profile==='social'?['left','song','ピピッ！ おへんじと いっしょに！']:
     ['peck','tap','くちばしで ちょん！ かえってきた！'];
   const pose=back?response[0]:peek?'tilt':away?'peck':'left';
   return {...base,birdWidth:25,pose,birdX:peek?(quiet?57:38):away?78:back?66:81,
     birdBottom:away||back?40:49,shore:away?'bird':'child',reverseHull:back,
     mark:back?response[1]:null,markAnchor:back?'native':null,
     line:back?response[2]:away?'とどいたよ。そっと まってみる？':
       peek?(quiet?'すこし はなれて じーっ。':'こぶねを のぞきこんだよ。'):'こぶねを とどけてみよう。'};
 }
 if(state==='child-return')return {...base,pose:'left',gaze:'left',birdX:81,reverseHull:true,
   line:'こちらの きしに もどしたよ。'};
 if(state==='mid')return {...base,shore:'middle',pose:'left',gaze:'left',birdX:81,
   line:'まんなかで ぷかぷか。'};
 // One stationary scene, genuine bird-specific spatial response; no forced
 // contact. Width 24% of a 300-unit scene; center at x=69% minimum gives
 // bird left edge 171, at least 8 beyond the hull's right edge (163).
 const moment=l.profile==='quiet'?{birdX:81,pose:'preen',gaze:null,target:'self',line:'ここで 羽づくろい。'}:
   l.profile==='water'?{birdX:73,pose:'left',target:'wake',line:'水の わを 見てる。'}:
   l.profile==='social'?{birdX:77,pose:'left',mark:'song',markAnchor:'bird',markPosition:[173,27],line:'ピピッ。こぶねを 見てる。'}:
   {birdX:69,pose:'left',line:'すこし ちかくで 見てる。'};
 return {...base,shore:'middle',gaze:'left',...moment};
}
function options(state,closed){
 if(closed)return [];
 return [{id:'push',label:'こぶねを おす'},{id:'wait',label:'そっと まつ'},
   ...(!['mid','mid-watch'].includes(state)?[{id:'mid',label:'まんなかまで'}]:[]),
   ...(['send','mid','mid-watch'].includes(state)?[{id:'return-child',label:'こちらへ もどす'}]:[]),
   {id:'close',label:'おしまい'}];
}
function snap(l,state,seq,closed){
 return freeze({version:1,key:l.key,identity:l.identity,revision:l.revision,birdId:l.birdId,
   itemId:l.itemId,paperId:l.paperId,profile:l.profile,stage:l.stage,
   state,seq,closed,token:JSON.stringify([l.key,state,seq,closed]),scene:scene(l,state),
   options:options(state,closed),canStop:true});
}
function canonical(l,t){
 if(!l||t?.version!==1||t.key!==l.key||t.identity!==l.identity||t.revision!==l.revision||
    t.birdId!==l.birdId||t.itemId!==l.itemId||t.paperId!==l.paperId||t.profile!==l.profile||t.stage!==l.stage||
    !states.includes(t.state)||!int(t.seq)||typeof t.closed!=='boolean')return null;
 const expected=snap(l,t.state,t.seq,t.closed);
 return t.token===expected.token?expected:null;
}
export function openBoatChoice(w,b,c){const l=live(w,b,c);return l?snap(l,'start',0,false):null;}
export function currentBoatChoice(w,b,c,t){return canonical(live(w,b,c),t);}
export function advanceBoatChoice(w,b,c,t,expected,action){
 const l=live(w,b,c),s=canonical(l,t);
 if(!s||s.closed||s.token!==expected||s.seq===Number.MAX_SAFE_INTEGER||!s.options.some(o=>o.id===action))return null;
 if(action==='close')return snap(l,s.state,s.seq+1,true);
 const next=action==='push'?'send':action==='mid'?'mid':action==='return-child'?'child-return':
   s.state==='mid'||s.state==='mid-watch'?'mid-watch':
   s.state==='send'||s.state==='return'?'return':'peek';
 // Waiting at midpoint never sends the boat or accumulates trust/rewards.
 return snap(l,next,s.seq+1,false);
}
export function refreshOwnBoatPoll(w,b,c,t,previousRevision){
 const l=live(w,b,c);
 if(!l||c.sameOwnerPoll!==true||!int(previousRevision)||l.revision<=previousRevision||
    t?.identity!==l.identity||t.revision!==previousRevision)return null;
 const prev=canonical({...l,key:JSON.stringify([l.identity,previousRevision]),revision:previousRevision},t);
 return prev&&!prev.closed?snap(l,prev.state,prev.seq,false):null;
}
