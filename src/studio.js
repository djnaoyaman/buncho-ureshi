import {planStudioExit,chooseStudioExit} from './studio-draft-exit.js';
import {createStudioDraftGate} from './studio-draft-gate.js';
import { ROOM_ART_KEY,validRoomArtMemory,studioRoomTheme,readRoomArt,writeRoomArt,clearRoomArt } from './room-art.js';
import { trackEvent } from './analytics.js';
import { BRAND_ASSET, BRAND_SIZE } from './visuals.js';
import { FURNITURE_FORMS } from './furniture-forms.js';
/* Original browser-local Java sparrow atelier. No service calls or image uploads. */
// Muting is an immediate state change, not an asymptotic automation target.
// Cancel queued gain changes so a suspended/resumed context cannot restore them.
export function applyStudioMasterGain(master, audio, muted, volume) {
  if (!master || !audio) return;
  const value = muted ? 0 : Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0)) * .22;
  const time = Math.max(0, Number.isFinite(audio.currentTime) ? audio.currentTime : 0);
  master.gain.cancelScheduledValues(time);
  master.gain.value = value;
  master.gain.setValueAtTime(value, time);
}
export const STUDIO_PALETTES=[
 ['植物園','#f5efdf','#214d40','#739681','#dda9a6'],
 ['さくら','#fff0ec','#71404c','#9dafa1','#d68b9c'],
 ['月の池','#e5eef0','#28445a','#7b9d9c','#b6a3c7'],
 ['たんぽぽ','#fff6d9','#53512d','#869a56','#e2b84d'],
 ['すみれ','#f0eaf7','#514263','#9aa18e','#ac90be'],
 ['あさつゆ','#edf4ea','#36584b','#93b49c','#b9c9e2'],
 ['ゆうやけ','#f9e7da','#754a3a','#9b9b73','#d79270'],
 ['白い花','#fffdfa','#343e3b','#a7b5ac','#d8cbb4']
];
export const STUDIO_ART_BACKGROUNDS=Object.freeze([
 {index:8,name:'アール・ヌーヴォー',file:'art-nouveau.png'},
 {index:9,name:'バウハウス',file:'bauhaus.png'},
 {index:10,name:'琳派',file:'rinpa.png'}
]);
export const STUDIO_BACKGROUNDS=['植物の縁飾り','花のメダリオン','しなやかな帯','木の実の庭','水の波紋','葉の便り','花びらの窓','静かな紙',...STUDIO_ART_BACKGROUNDS.map(x=>x.name)];
export const STUDIO_TEMPLATES=['文鳥ポスター','植物図譜','家族の肖像','孵化のお祝い','お名前の花園','季節の便り'];
const STORE='buncho-ureshi-studio-v1',MAX_ITEMS=36,MAX_PHOTOS=6,HISTORY=50,MAX_SAVE_CHARS=64000;
const STATE_KEYS=new Set(['version','format','background','palette','title','items','memory']);
const ITEM_KEYS=new Set(['id','kind','x','y','w','r','tint','color','birdColor','birdStage','birdName','text','photoId','clip']);
const isRecord=v=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const boundedText=(v,n)=>typeof v==='string'&&v.length<=n&&!/[\u0000-\u001f\u007f]/.test(v);
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),clone=x=>JSON.parse(JSON.stringify(x));
const clean=(s,n=36)=>String(s??'').replace(/[\u0000-\u001f\u007f]/g,' ').slice(0,n);
// Canvas and textContent do not interpret markup: keep literal author credits intact.
const plain=s=>String(s??'').replace(/[\u0000-\u001f\u007f]/g,' ');
const safeURL=s=>{try{const u=new URL(s);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password?u.href:'';}catch{return '';}};
function uid(){return globalThis.crypto?.randomUUID?.()||'a-'+Date.now()+'-'+Math.random().toString(36).slice(2);}
function item(kind,x,y,w=280,extra={}){return {id:uid(),kind,x,y,w,r:0,tint:0,color:'#739681',...extra};}
export function makeStudioTemplate(index=0,seed={}){
 if(!Number.isInteger(index)||index<0||index>=STUDIO_TEMPLATES.length)index=0;
 if(!isRecord(seed))seed={};
 const birds=Array.isArray(seed.birds)?seed.birds.filter(isRecord).slice(0,9):[];
 const names=(Array.isArray(seed.names)?seed.names.slice(0,9):birds.map(b=>b.name)).map(x=>clean(x,16));
 const title=clean(seed.title||(seed.name?seed.name+'の記念日':names.length?names.join(' と ')+'の記念日':''));
 const s={version:1,format:'square',background:index%8,palette:0,title:title||['文鳥と、花のある日','文鳥の小さな植物園','みんなで、ひとやすみ','ようこそ、小さないのち','おもちの花園','季節をはこぶ文鳥'][index],items:[]};
 const bird=(x,y,w=350,color='white',stage='adult',name='')=>item('bird',x,y,w,{birdColor:['white','sakura','silver','cinnamon','juvenile'].includes(color)?color:'white',birdStage:['egg','chick','juvenile','adult'].includes(stage)?stage:'adult',birdName:clean(name,16)});
 if(index===0)s.items=[item('branch',.5,.7,700),bird(.5,.42,460),item('flower',.19,.23,150),item('flower',.83,.72,130)];
 if(index===1){s.format='portrait';s.background=5;s.palette=5;s.items=[item('branch',.23,.5,650,{r:72}),bird(.57,.42,450),item('text',.57,.78,390,{text:'Lonchura oryzivora',color:'#36584b'}),item('leaf',.8,.16,160,{r:30})];}
 if(index===2){
  s.background=2;s.palette=2;
  const shared=seed.source==='game'&&birds.length===2&&['play','bath'].includes(seed.event);
  if(shared){s.background=seed.event==='bath'?4:5;s.palette=seed.event==='bath'?2:5;}
  if(!birds.length && seed.source!=='game'){
   s.items=[item('branch',.5,.75,850),bird(.25,.4,850/3),bird(.5,.52,850/3,'sakura'),bird(.75,.4,850/3)];
  }else{
   // Six housemates fit two rows. Keep an extra row for parents living elsewhere.
   const rows=Math.ceil(birds.length/3);
   if(rows>1)s.format='portrait';
   const size=rows===3?155:rows===2?218:birds.length===3?270:312;
   const start=rows===3 ? .112 : rows===2 ? .16 : .31;
   const step=rows===3 ? .225 : .34;
   const nameGap=rows===3 ? .09 : rows===2 ? .125 : .205;
   s.items=shared?(seed.event==='bath'
    ?[item('leaf',.15,.7,120,{r:-20}),item('leaf',.85,.7,120,{r:20})]
    :[item('branch',.5,.67,600),item('flower',.16,.24,100),item('flower',.84,.24,100)])
    :[item('branch',.2,.78,190,{r:18}),item('branch',.8,.78,190,{r:-18})];
   // For a birth, place the little one between the parents.
   const order=birds.length===3 && ['egg','hatch','grow'].includes(seed.event)?[1,0,2]:birds.map((_,i)=>i);
   let cursor=0;
   for(let row=0;row<rows;row++){
    const count=Math.ceil((birds.length-cursor)/(rows-row));
    const y=start+step*row;
    for(let col=0;col<count;col++){
     const i=order[cursor++],b=birds[i],x=.5+(col-(count-1)/2)*.30;
     const name=clean(b.name||names[i],16);
     s.items.push(bird(x,y,size,b.color,b.stage,name));
     if(name)s.items.push(item('text',x,y+nameGap,260,{text:name,color:STUDIO_PALETTES[s.palette][2]}));
    }
   }
  }
 }
 if(index===3){s.background=6;s.palette=3;s.items=[item('nest',.5,.65,530),item('egg',.5,.43,210),item('flower',.22,.28,160),item('flower',.79,.31,150),item('ribbon',.5,.84,580)];}
 if(index===4){s.background=1;s.palette=1;s.items=[item('medallion',.5,.45,630),bird(.5,.45,350),item('flower',.17,.75,180),item('flower',.82,.23,180)];}
 if(index===5){s.format='portrait';s.background=3;s.palette=6;s.items=[item('ribbon',.5,.2,760),bird(.43,.48,420),item('branch',.52,.76,800),item('leaf',.8,.57,180,{r:25}),item('flower',.22,.78,170)];}
 // The discovered pattern becomes real editable objects, not a flattened card.
 // Reuse the existing composition, editing, undo and export format.
 const homeDiscovery=seed.event==='garden-memory'&&birds.length===1,familyDiscovery=seed.event==='family-garden-memory'&&birds.length===2;
 if(index===2&&seed.source==='game'&&(seed.event==='expedition'&&birds.length===2||homeDiscovery||familyDiscovery)){
  const motifs={
   'brook:listen':{bg:4,pal:2,shapes:[['medallion',.23,.76,180],['medallion',.5,.76,90],['medallion',.77,.76,180]]},
   'brook:look':{bg:4,pal:2,shapes:[['medallion',.5,.79,310],['medallion',.5,.79,205],['medallion',.5,.79,100]]},
   'grove:listen':{bg:5,pal:5,shapes:[['leaf',.24,.76,190,-35],['leaf',.5,.76,110,35],['leaf',.76,.76,190,-35]]},
   'grove:look':{bg:5,pal:5,shapes:[['leaf',.49,.81,270,-35],['leaf',.51,.81,270,35]]},
   'flower:listen':{bg:6,pal:1,shapes:[['flower',.22,.76,105],['flower',.49,.76,105],['flower',.76,.76,220]]},
   'flower:look':{bg:6,pal:1,shapes:[['flower',.3,.75,240,-35],['flower',.7,.75,190,25],['leaf',.5,.83,125,30]]}
  };
  const clue=Object.hasOwn(motifs,seed.observation)?motifs[seed.observation]:null;
  if(clue){
   s.background=clue.bg;s.palette=clue.pal;
   const p=STUDIO_PALETTES[s.palette];
   s.items=clue.shapes.map(([kind,x,y,w,r=0])=>item(kind,x,y,w,{r,color:p[3]}));
   birds.forEach((b,i)=>{
    const x=homeDiscovery?.5:familyDiscovery?(i?.75:.25):i?.65:.35,name=clean(b.name,16);
    s.items.push(bird(x,homeDiscovery||familyDiscovery?.30:.37,homeDiscovery?330:285,b.color,homeDiscovery||familyDiscovery?b.stage:'adult',name));
    if(name)s.items.push(item('text',x,homeDiscovery||familyDiscovery?.49:.57,330,{text:name,color:p[2]}));
    if(familyDiscovery&&seed.familyReactions?.[i])s.items.push(item('text',x,.60,420,{text:clean(seed.familyReactions[i],48),color:p[2]}));
    if(homeDiscovery&&seed.homeReaction)s.items.push(item('text',x,.60,650,{text:clean(seed.homeReaction,48),color:p[2]}));
   });
  }
 }
 // A saved toy memory becomes a little illustrated scene, not a screenshot.
 // All motifs and each bird's reaction are separate editable studio objects.
 const memory=seed.toyMemory;
 const toyIndex=FURNITURE_FORMS.toy.indexOf(memory?.name);
 const toyScene=index===2&&seed.source==='game'&&seed.event==='play'&&birds.length===2&&
  toyIndex>=0&&Array.isArray(memory.reactions)&&memory.reactions.length===2&&
  memory.reactions.every(action=>['おしゃべり','たんけん','そっと見ていた'].includes(action));
 if(toyScene){
  const scenes=[
   {bg:5,pal:5,shapes:[['medallion',.5,.23,135],['ribbon',.5,.41,155,90],['flower',.5,.60,150]]},
   {bg:4,pal:1,shapes:[['medallion',.5,.22,145],['medallion',.5,.43,145],['medallion',.5,.64,145]]},
   {bg:2,pal:0,shapes:[['branch',.5,.42,365,90],['ribbon',.5,.27,175],['ribbon',.5,.43,175],['ribbon',.5,.59,175]]},
   {bg:6,pal:3,shapes:[['flower',.5,.31,245],['medallion',.5,.61,160]]},
   {bg:2,pal:4,shapes:[['ribbon',.5,.22,270],['medallion',.43,.43,125],['medallion',.57,.43,125],['medallion',.5,.65,105]]},
   {bg:5,pal:6,shapes:[['branch',.5,.42,365,90],['leaf',.44,.36,155,-45],['leaf',.56,.50,155,45],['leaf',.5,.65,130]]},
   {bg:3,pal:7,shapes:[['ribbon',.5,.25,175,-10],['ribbon',.5,.44,175,10],['ribbon',.5,.63,175,-10]]},
   {bg:1,pal:2,shapes:[['medallion',.5,.29,180],['flower',.5,.29,105],['medallion',.5,.60,180],['flower',.5,.60,105]]}
  ];
  const scene=scenes[toyIndex];s.background=scene.bg;s.palette=scene.pal;
  const p=STUDIO_PALETTES[s.palette];
  s.items=scene.shapes.map(([kind,x,y,w,r=0])=>item(kind,x,y,w,{r,color:kind==='flower'?p[4]:p[3]}));
  birds.forEach((b,i)=>{
   const x=i?.79:.21,name=clean(b.name||names[i],16),reaction=memory.reactions[i];
   s.items.push(bird(x,reaction==='たんけん'?.29:.32,265,b.color,b.stage,name));
   if(name)s.items.push(item('text',x,.55,330,{text:name,color:p[2]}));
   s.items.push(item('text',x,.68,330,{text:reaction,color:p[2]}));
  });
 }
 // Editable motifs: a reflection is not a second participant.
 const waterScene=index===2&&seed.source==='game'&&seed.event==='companion-water-memory'&&birds.length===1&&
  ['ripple','mirror'].includes(seed.waterMemory?.choice)&&typeof seed.waterMemory?.reaction==='string';
 if(waterScene){
  s.background=4;s.palette=2;
  const b=birds[0],p=STUDIO_PALETTES[s.palette],name=clean(b.name,16);
  const shapes=seed.waterMemory.choice==='ripple'
   ?[['medallion',.5,.70,360],['medallion',.5,.70,235],['medallion',.5,.70,110]]
   :[['medallion',.5,.70,360],['ribbon',.5,.70,240]];
  s.items=shapes.map(([kind,x,y,w])=>item(kind,x,y,w,{color:p[3]}));
  s.items.push(bird(.5,.28,320,b.color,b.stage,name));
  if(name)s.items.push(item('text',.5,.48,330,{text:name,color:p[2]}));
  s.items.push(item('text',.5,.57,650,{text:clean(seed.waterMemory.reaction,48),color:p[2]}));
 }
 if(index===2&&seed.source==='game'&&(['garden-memory','family-garden-memory','pair','egg','hatch','grow'].includes(seed.event)||waterScene)&&validRoomArtMemory(seed.memory))s.memory=clone(seed.memory);
 if(seed.event||seed.date){
  const label=new Map([['egg','たまごの記念日'],['hatch','ひながかえった日'],['grow','成長した日'],['pair','つがいになった日'],['family','家族の記念日'],['play','いっしょに遊んだ日'],['bath','水浴びの思い出']]).get(seed.event);
  const date=seed.date && seed.source==='game'?'ゲームの'+seed.date:seed.date;
  const message=clean([label,date].filter(Boolean).join('　'),48);
  if(message)s.items.push(item('text',.5,(homeDiscovery||familyDiscovery||waterScene)?.93:toyScene?.87:.82,298,{text:message,color:STUDIO_PALETTES[s.palette][2]}));
 }
 return s;
}
export function validateStudioState(v,photoIds=[]){
 const photos=new Set(photoIds),ids=new Set();
 if(!isRecord(v)||Object.keys(v).some(k=>!STATE_KEYS.has(k))||v.version!==1||!['square','portrait'].includes(v.format)||!Number.isInteger(v.background)||v.background<0||v.background>=STUDIO_BACKGROUNDS.length||!Number.isInteger(v.palette)||v.palette<0||v.palette>7||!boundedText(v.title,36)||!Array.isArray(v.items)||v.items.length>MAX_ITEMS||v.memory!==undefined&&!validRoomArtMemory(v.memory))return false;
 for(const o of v.items){if(!isRecord(o)||Object.keys(o).some(k=>!ITEM_KEYS.has(k))||!boundedText(o.id,100)||!o.id.length||ids.has(o.id)||!['bird','photo','branch','leaf','flower','ribbon','medallion','egg','nest','text'].includes(o.kind)||!['x','y','w','r','tint'].every(k=>Number.isFinite(o[k]))||o.x<0||o.x>1||o.y<0||o.y>1||o.w<60||o.w>900||Math.abs(o.r)>360||o.tint<0||o.tint>.8||!/^#[0-9a-f]{6}$/i.test(o.color))return false;ids.add(o.id);if(o.text!==undefined&&!boundedText(o.text,48)||o.birdName!==undefined&&!boundedText(o.birdName,16)||o.birdColor!==undefined&&!['white','sakura','silver','cinnamon','juvenile'].includes(o.birdColor)||o.birdStage!==undefined&&!['egg','chick','juvenile','adult'].includes(o.birdStage)||o.photoId!==undefined&&!boundedText(o.photoId,100)||o.clip!==undefined&&!['rectangle','oval','leaf'].includes(o.clip))return false;if(o.kind==='photo'&&(!boundedText(o.photoId,100)||!photos.has(o.photoId)||(o.clip&&!['rectangle','oval','leaf'].includes(o.clip))))return false;if(o.kind==='text'&&(!boundedText(o.text,48)))return false;if(o.kind==='bird'&&(!['white','sakura','silver','cinnamon','juvenile'].includes(o.birdColor)||(o.birdStage&&!['egg','chick','juvenile','adult'].includes(o.birdStage))||(o.birdName!==undefined&&(!boundedText(o.birdName,16)))))return false;}
 return new Set(v.items.filter(o=>o.kind==='photo').map(o=>o.photoId)).size<=MAX_PHOTOS;
}
function ellipse(c,x,y,rx,ry,rot=0){c.beginPath();c.ellipse(x,y,rx,ry,rot,0,Math.PI*2);c.fill();}
function leaf(c,x,y,w,h,r,color){c.save();c.translate(x,y);c.rotate(r);c.fillStyle=color;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-w/2,-h/3,-w/3,-h,0,-h);c.bezierCurveTo(w/2,-h*.7,w/2,-h*.25,0,0);c.fill();c.restore();}
function flower(c,x,y,r,p){c.save();c.translate(x,y);c.fillStyle=p[4];for(let j=0;j<5;j++){c.save();c.rotate(j*Math.PI*2/5);ellipse(c,0,-r*.52,r*.38,r*.64);c.restore();}c.fillStyle=p[1];ellipse(c,0,0,r*.2,r*.2);c.fillStyle=p[2];ellipse(c,0,0,r*.075,r*.075);c.restore();}
function vine(c,x,y,w,h,p,mirror=1){c.save();c.translate(x,y);c.scale(mirror,1);c.strokeStyle=p[3];c.lineWidth=3;c.beginPath();c.moveTo(0,h);c.bezierCurveTo(w,-h*.1,-w*.5,h*.2,w*.25,0);c.stroke();for(let j=0;j<6;j++){const t=j/6;leaf(c,Math.sin(t*5)*w*.22,h*(1-t),w*.32,h*.19,j%2?-.8:.8,p[3]);}flower(c,w*.25,0,w*.17,p);c.restore();}
function drawBird(c,color='white',stage='adult'){
 if(stage==='egg'){c.fillStyle='#fffdf2';c.strokeStyle='#9c9e8a';c.lineWidth=2;c.beginPath();c.ellipse(0,0,24,34,0,0,Math.PI*2);c.fill();c.stroke();return;}
 const sakura=color==='sakura',silver=color==='silver',cinnamon=color==='cinnamon',young=color==='juvenile'||stage==='juvenile'||stage==='chick';
 if(stage==='chick')c.scale(.72,.72);
 c.strokeStyle='#c4746e';c.lineWidth=3;c.lineCap='round';for(const x of [-15,9]){c.beginPath();c.moveTo(x,22);c.lineTo(x-2,46);c.lineTo(x-15,50);c.moveTo(x-2,46);c.lineTo(x+9,49);c.stroke();}
 c.fillStyle=sakura?'#4a5056':silver?'#a3adb1':cinnamon?'#a58e78':color==='juvenile'?'#7d7465':'#d8e0dc';c.beginPath();c.moveTo(-34,0);c.lineTo(-79,26);c.lineTo(-67,9);c.lineTo(-76,4);c.lineTo(-28,-15);c.fill();
 c.fillStyle=sakura?'#9a9ca0':silver?'#d5dadd':cinnamon?'#d8c3aa':color==='juvenile'?'#b6aa92':'#fffefa';ellipse(c,-8,0,46,34,-.15);
 c.fillStyle=sakura?'#6d7379':silver?'#b8c1c4':cinnamon?'#b7a18b':color==='juvenile'?'#928775':'#e8ede7';ellipse(c,-23,-1,29,16,-.25);
 c.fillStyle=sakura?(young?'#77746e':'#262d32'):silver?'#9da7ad':cinnamon?'#927c68':color==='juvenile'?'#a99d85':'#fffefa';ellipse(c,24,-25,26,27,-.1);
 if(sakura||silver||cinnamon){c.fillStyle='#fffdfa';ellipse(c,29,-16,15,13,-.15);}
 c.fillStyle=young?'#655d53':'#d44f58';c.beginPath();c.moveTo(44,-32);c.quadraticCurveTo(60,-30,66,-21);c.quadraticCurveTo(53,-13,43,-18);c.closePath();c.fill();
 c.strokeStyle=young?'#5c544a':'#a73642';c.lineWidth=1;c.beginPath();c.moveTo(47,-25);c.lineTo(65,-21);c.stroke();
 c.fillStyle=young?'#8a7766':'#e46770';ellipse(c,32,-30,6.1,6.1);c.fillStyle='#202a29';ellipse(c,32,-30,3.7,3.7);c.fillStyle='#fff';ellipse(c,33.3,-31.3,1.1,1.1);
}
// Draw the same approved bitmap, with its original palette and aspect ratio.
function logo(c, image) {
 if (!image.complete || !image.naturalWidth) return;
 const w=295,h=w*BRAND_SIZE.height/BRAND_SIZE.width;
 c.save();c.drawImage(image,(1000-w)/2,8,w,h);c.restore();
}
function wrap(c,text,width){const out=[];let line='';for(const ch of String(text)){if(line&&c.measureText(line+ch).width>width){out.push(line);line='';}line+=ch;}if(line)out.push(line);return out;}
function background(c,index,p,H,art=null){
 c.fillStyle=p[1];c.fillRect(0,0,1000,H);
 if(index>=8){if(art?.complete&&art.naturalWidth){const scale=Math.max(1000/art.naturalWidth,H/art.naturalHeight),w=art.naturalWidth*scale,h=art.naturalHeight*scale;c.drawImage(art,(1000-w)/2,(H-h)/2,w,h);}return;}
 c.save();
 if(index===0){vine(c,65,190,155,H-380,p);vine(c,935,190,155,H-380,p,-1);}
 if(index===1){c.strokeStyle=p[3];c.lineWidth=2;for(const d of [0,15]){c.beginPath();c.ellipse(500,H*.49,350+d,H*.32+d,0,0,Math.PI*2);c.stroke();}for(let i=0;i<8;i++){const a=i*Math.PI/4;flower(c,500+355*Math.cos(a),H*.49+H*.325*Math.sin(a),22,p);}}
 if(index===2){c.globalAlpha=.28;c.strokeStyle=p[3];c.lineWidth=95;for(let i=0;i<3;i++){c.beginPath();c.moveTo(-60,270+i*290);c.bezierCurveTo(300,130+i*270,650,600+i*220,1100,250+i*280);c.stroke();}}
 if(index===3){c.globalAlpha=.5;for(let i=0;i<9;i++)vine(c,50+i*115,H*.72,65,H*.2,p,i%2?-1:1);}
 if(index===4){c.strokeStyle=p[3];c.globalAlpha=.34;c.lineWidth=2;for(let i=0;i<15;i++){c.beginPath();c.ellipse(500,H*.67,80+i*48,25+i*18,0,0,Math.PI*2);c.stroke();}}
 if(index===5){c.globalAlpha=.18;for(let y=100;y<H;y+=160)for(let x=60;x<1000;x+=180)leaf(c,x+(y%3)*8,y,70,130,.65,p[3]);}
 if(index===6){c.fillStyle=p[4];c.globalAlpha=.2;for(let i=0;i<8;i++){c.save();c.translate(500,H*.48);c.rotate(i*Math.PI/4);ellipse(c,0,-H*.26,125,H*.22);c.restore();}}
 if(index===7){c.strokeStyle=p[3];c.globalAlpha=.3;c.lineWidth=1;c.beginPath();c.moveTo(45,160);c.bezierCurveTo(250,80,750,230,955,150);c.moveTo(45,H-160);c.bezierCurveTo(250,H-230,750,H-80,955,H-150);c.stroke();}
 c.restore();
}
function shape(c,o,p){
 const col=o.color||p[3];c.save();c.scale(o.w/200,o.w/200);
 if(o.kind==='bird'){c.scale(1.2,1.2);drawBird(c,o.birdColor,o.birdStage||'adult');}
 if(o.kind==='leaf')leaf(c,0,65,90,160,.1,col);
 if(o.kind==='flower')flower(c,0,0,85,[...p.slice(0,4),col]);
 if(o.kind==='branch'){c.strokeStyle=col;c.lineWidth=4;c.beginPath();c.moveTo(-95,30);c.bezierCurveTo(-35,-20,30,60,95,-20);c.stroke();for(let i=0;i<5;i++)leaf(c,-75+i*36,17+Math.sin(i)*8,24,47,i%2?-.7:.6,col);}
 if(o.kind==='ribbon'){c.fillStyle=col;c.beginPath();c.moveTo(-100,-23);c.bezierCurveTo(-35,-65,35,28,100,-23);c.lineTo(85,5);c.lineTo(100,25);c.bezierCurveTo(35,75,-35,-20,-100,25);c.lineTo(-85,0);c.closePath();c.fill();}
 if(o.kind==='medallion'){c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.ellipse(0,0,90,80,0,0,Math.PI*2);c.stroke();for(let j=0;j<8;j++){const a=j*Math.PI/4;leaf(c,90*Math.cos(a),80*Math.sin(a),17,34,a,col);}}
 if(o.kind==='egg'){c.fillStyle='#fffcf0';c.strokeStyle='#9c9e8a';c.lineWidth=2;c.beginPath();c.moveTo(0,-90);c.bezierCurveTo(65,-83,95,77,0,80);c.bezierCurveTo(-95,77,-65,-83,0,-90);c.fill();c.stroke();}
 if(o.kind==='nest'){c.strokeStyle=col;c.lineWidth=5;for(let i=0;i<8;i++){c.beginPath();c.ellipse(0,i*3,95-i*6,26-i*.8,-.07+i*.02,0,Math.PI);c.stroke();}leaf(c,-65,10,22,60,-.8,p[3]);leaf(c,65,10,22,60,.8,p[3]);}
 c.restore();
}

export function mountStudio(root,{photos=[],birdSvg,seed}={}){
 let destroyed=false,selected=null,undo=[],redo=[],drag=null,prepared=null,preparedRoom=null,exportURL=null,revision=0;
 const sourceURL=s=>{try{if(!boundedText(s,2048)||!s)return '';const u=new URL(s.replace(/^\/photos\//,'photos/'),document.baseURI),folder=new URL('photos/',document.baseURI);return /^https?:$/.test(u.protocol)&&u.origin===location.origin&&!u.username&&!u.password&&u.pathname.startsWith(folder.pathname)&&/\.(?:webp|png|jpe?g)$/i.test(u.pathname)?u.href:'';}catch{return '';}};
 const seenPhotos=new Set();
 const safePhotos=(Array.isArray(photos)?photos:[]).filter(p=>{if(!isRecord(p)||p.artAllowed!==true||!boundedText(p.id,100)||!p.id||seenPhotos.has(p.id)||!boundedText(p.author,512)||!p.author||!boundedText(p.license,32)||!/^(CC0|CC BY (2\.0|3\.0|4\.0))$/.test(p.license)||!boundedText(p.source,2048)||!boundedText(p.licenseUrl,2048)||!safeURL(p.source)||!safeURL(p.licenseUrl)||!sourceURL(p.src)||['title','credit','modifications','alt'].some(k=>p[k]!==undefined&&!boundedText(p[k],1024)))return false;seenPhotos.add(p.id);return true;}).map(p=>({...p,src:sourceURL(p.src),author:plain(p.author),license:plain(p.license),credit:plain(p.credit),source:safeURL(p.source),licenseUrl:safeURL(p.licenseUrl)}));
 const photoMap=new Map(safePhotos.map(p=>[p.id,p])),images=new Map();
 const incomingWater=seed?.event==='pair-water-card'&&seed.source==='game';
 const waterSelection=incomingWater?seed.selection:null;
 if(incomingWater)seed=null;
 const readRaw=()=>{try{return localStorage.getItem(STORE);}catch{return undefined;}};
 let expectedRaw,waterPending=null,waterClosed=false,checkingWater=false;
 let state=makeStudioTemplate(seed?2:0,seed),invalidSaved=false,restored=false;
 let activeSeed=seed,pendingCard=null,protectDraft=!!seed;
 try{const raw=expectedRaw=localStorage.getItem(STORE);if(raw!==null){const saved=typeof raw==='string'&&raw.length<=MAX_SAVE_CHARS?JSON.parse(raw):null;if(validateStudioState(saved,safePhotos.map(p=>p.id))){
  // Keep the existing draft and its exact stored bytes until the visitor
  // explicitly chooses the new memorial. No save-format migration.
  if(seed){pendingCard=state;activeSeed=null;}
  state=saved;restored=true;protectDraft=true;
 }else invalidSaved=true;}}catch{invalidSaved=true;}
 selected=state.items.at(-1)?.id??null;
 const abort=new AbortController(),signal=abort.signal;
 root.innerHTML='<section class="studio" aria-label="文鳥アート工房">'
 +'<nav class="studio-steps" id="studio-work" tabindex="-1" aria-label="作品づくり"><a href="#studio-materials" aria-label="素材をふやす">そざい</a><a href="#studio-tools" aria-label="素材をうごかす">うごかす</a><a href="#studio-templates" aria-label="お手本をえらぶ">みほん</a><a href="#studio-save" aria-label="作品を保存する">ほぞん</a></nav>'
 +'<div class="studio-layout"><div class="studio-preview"><div class="studio-status" role="group" aria-label="今の作品と記念カード" data-studio="incoming-card" hidden><p>つくりかけの作品があるよ。</p><div class="studio-history"><button type="button" data-action="keep-work">今の作品を続ける</button><button type="button" data-action="use-card">記念カードをつくる</button></div></div><div class="studio-canvas-wrap"><canvas width="1000" height="1000" data-studio="canvas" tabindex="0" aria-label="作品。矢印キーで選んだ素材を移動、Deleteで削除。Tabで素材一覧へ。"></canvas></div>'
 +'<p class="studio-canvas-hint">作品の上の素材を、指でうごかせるよ。</p>'
 +'<div class="studio-history"><button type="button" data-action="undo">↶ もどす</button><button type="button" data-action="redo">↷ やりなおす</button><button type="button" data-action="reset">作り直す</button></div>'
 +'<p class="studio-status" role="status" aria-live="polite" data-studio="status">お手本から、すぐにつくれます。</p>'
 +'<details class="studio-audio studio-sound"><summary>音楽・操作音</summary><div class="studio-music-controls"><p class="studio-small">音なしでもつくれます。工房のための合成音で、本物の鳴き声ではありません。</p><label>音楽<select data-studio="music"><option value="0">花のワルツ</option><option value="1">朝のしずく</option><option value="2">月の温室</option></select></label><div class="studio-edit-row"><button type="button" data-action="play">音楽を再生</button><button type="button" data-action="stop">音楽をオフ</button></div>'
 +'<label>音量<input type="range" min="0" max="100" value="25" data-studio="volume"></label><div class="studio-edit-row"><button type="button" data-action="mute" aria-pressed="false">ミュート</button><button type="button" data-action="sfx" aria-pressed="false">操作音をつける</button></div><p class="studio-small" data-studio="audio-status" role="status">再生を押すまで音は出ません。</p></div></details>'
 +'<section id="studio-tools" class="studio-tools" tabindex="-1"><div class="studio-section-heading"><h3>えらんだものをうごかす</h3><a class="studio-back-to-work" href="#studio-work">作品へ</a></div><label>素材をえらぶ<select data-studio="layers" aria-label="作品内の素材"></select></label><p data-studio="selected" class="studio-selected"></p>'
 +'<div class="studio-move"><button type="button" data-action="left" aria-label="左へ移動">← 左</button><button type="button" data-action="up" aria-label="上へ移動">↑ 上</button><button type="button" data-action="down" aria-label="下へ移動">↓ 下</button><button type="button" data-action="right" aria-label="右へ移動">右 →</button></div>'
 +'<label>大きさ<input type="range" min="60" max="900" step="10" data-studio="size"><output data-studio="size-value"></output></label><label>回転<input type="range" min="-180" max="180" step="5" data-studio="rotation"><output data-studio="rotation-value"></output></label>'
 +'<div class="studio-edit-row"><button type="button" data-action="smaller">小さく</button><button type="button" data-action="larger">大きく</button><button type="button" data-action="rotate-left">左回り</button><button type="button" data-action="rotate-right">右回り</button></div>'
 +'<label>素材の色<input type="color" data-studio="color" value="#739681"></label><label>写真の色を重ねる<input type="range" min="0" max="0.8" step="0.1" data-studio="tint"><output data-studio="tint-value"></output></label><label>写真の切り抜き<select data-studio="clip"><option value="rectangle">四角い写真</option><option value="oval">まるい切り抜き</option><option value="leaf">葉っぱの切り抜き</option></select></label>'
 +'<div class="studio-edit-row"><button type="button" data-action="back">ひとつ後ろ</button><button type="button" data-action="front">ひとつ前</button><button type="button" data-action="duplicate">コピー</button><button type="button" data-action="delete">消す</button></div>'
 +'<p class="studio-small">写真の色を変えた作品はアートです。図鑑の羽色とは区別してね。</p></section>'
 +'<section id="studio-save" class="studio-save" tabindex="-1"><div class="studio-section-heading"><h3>作品をほぞん</h3><a class="studio-back-to-work" href="#studio-work">作品へ</a></div><label>かたち<select data-studio="format"><option value="square">正方形（1400 × 1400）</option><option value="portrait">縦長（1400 × 1750）</option></select></label><button type="button" class="studio-primary" data-action="export">画像をつくる・保存</button>'
 +'<p class="studio-small">画像には作品名・ロゴ・写真のクレジットも入ります。音楽は入りません。</p><div data-studio="export-panel" hidden><img data-studio="export-preview" alt="保存する完成作品"><a data-studio="download" download="buncho-art.png">PNG画像を保存</a><button type="button" data-action="share">画像を共有</button><button type="button" data-action="room-art">おうちにかざる</button><p data-studio="share-help" class="studio-small"></p></div><div data-studio="room-frame" hidden><p class="studio-small">この端末のおうちに作品をかざっています。</p><a href="game/">おうちへ</a> <button type="button" data-action="remove-room-art">かざりをはずす</button></div></section>'
 +'</div><aside class="studio-options" aria-label="作品の材料と設定">'
 +'<section id="studio-templates" tabindex="-1"><div class="studio-section-heading"><h3>お手本をえらぶ</h3><a class="studio-back-to-work" href="#studio-work">作品へ</a></div><div data-studio="templates" class="studio-template-grid"></div></section>'
 +'<section><h3>背景といろ</h3><div class="studio-art-backgrounds" data-studio="art-backgrounds" role="group" aria-label="3つのアート背景"></div><label>すべての背景<select data-studio="background"></select></label><div class="studio-palettes" data-studio="palettes" aria-label="配色"></div><p class="studio-small" data-studio="palette-name"></p><label>作品のタイトル<input type="text" data-studio="title" maxlength="36" autocomplete="off"></label><button type="button" data-action="title">タイトルを入れる</button></section>'
 +'<section id="studio-materials" tabindex="-1"><div class="studio-section-heading"><h3>そざいをふやす</h3><a class="studio-back-to-work" href="#studio-work">作品へ</a></div><p class="studio-small">写真は一般の文鳥です。実在のおもち本人の写真ではありません。</p><div class="studio-material-grid" data-studio="shapes"></div><details class="studio-photo-details"><summary>文鳥の写真をえらぶ</summary><div class="studio-photo-grid" data-studio="photos"></div></details>'
 +'<label>短いことば<input type="text" data-studio="text" maxlength="48" placeholder="おたんじょうび おめでとう" autocomplete="off"></label><button type="button" data-action="text">ことばを追加</button><button type="button" data-action="apply-text">選んだことばを変更</button><p class="studio-small">素材は36個、写真は6種類まで。一部の素材は自由に色を変えられます。</p></section>'

 +'<details class="studio-help"><summary>あそび方・保存と写真のきまり</summary><p>お手本を選んだあと、素材をさわって動かします。下のボタンでも同じことができます。素材一覧で選び、矢印キーでも動かせます。もどす・やりなおすは50回まで。作り直す操作も「もどす」で取り消せます。</p>'
 +'<p>作品はこのブラウザ内に自動保存します。他の端末とは自動で同期しません。個人情報を書かず、完成した画像を手元に保存してね。共有ボタンは使える端末だけ表示されます。使えない場合は画像を保存してから共有できます。</p>'
 +'<p>図鑑写真の作者と利用条件を完成画像の下に入れます。共有するときも切り取らずに残してください。工房にはCC BYまたはCC0の写真だけを使っています。作者・元写真・ライセンスのリンクを残して共有してください。写真の出典・条件は素材台帳でも読めます。</p></details>'
 +'</aside></div></section>';
 const q=s=>root.querySelector(s),el=n=>q('[data-studio="'+n+'"]'),btn=n=>q('[data-action="'+n+'"]'),on=(target,type,fn)=>target.addEventListener(type,fn,{signal});
 // Jump between editing sections without remounting the studio or adding
 // dozens of fragment-only history entries (which would discard the undo stack).
 function bindStudioJump(a){
  const hash=a.getAttribute('href');a.setAttribute('href',location.pathname+location.search+hash);
  on(a,'click',event=>{
   if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
   const target=root.querySelector(hash);if(!target)return;
   event.preventDefault();history.replaceState(history.state,'',location.pathname+location.search+hash);
   target.focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:'instant'});
  });
 }
 root.querySelectorAll('.studio-steps a').forEach(bindStudioJump);
 root.querySelectorAll('.studio-back-to-work').forEach(bindStudioJump);
 const canvas=el('canvas'),ctx=canvas.getContext('2d');
 if(!ctx){root.textContent='この環境では画像を描く機能が使えません。別のブラウザで工房を開いてください。';return()=>{};}
 trackEvent('studio_open',{site_area:'studio',source:seed?'game':'direct'});
 let editTracked=false;
 const noteEdit=()=>{protectDraft=true;if(!editTracked){editTracked=true;trackEvent('studio_edit_start',{site_area:'studio'});}};
 const tell=t=>{if(!destroyed)el('status').textContent=t;},current=()=>state.items.find(o=>o.id===selected);
 const artBackgroundImages=new Map();
 function getArtBackground(index){
  const data=STUDIO_ART_BACKGROUNDS.find(x=>x.index===index);if(!data)return null;
  if(artBackgroundImages.has(index))return artBackgroundImages.get(index);
  const img=new Image();img.decoding='async';img.onload=()=>{if(!destroyed)draw();};img.onerror=()=>{if(!destroyed&&state.background===index)tell('背景を読み込めませんでした。通信を確かめて選び直してください。');};
  img.src=new URL('studio-backgrounds/'+data.file,document.baseURI).href;artBackgroundImages.set(index,img);return img;
 }
 const brandImage=new Image();brandImage.decoding='async';
 brandImage.onload=()=>{if(!destroyed)draw();};
 brandImage.onerror=()=>{if(!destroyed)tell('ロゴを読み込めません。通信を確かめて、もう一度開いてください。');};
 brandImage.src=new URL(BRAND_ASSET,document.baseURI).href;

 const gate=createStudioDraftGate({
   initialRaw:expectedRaw,readRaw,
   // In WebKit two queued writes can observe the same cached localStorage
   // value even after the first lock is released. Claim intent before queuing.
   // A competing tab waits for the same barrier but must never retry stale work.
   requestLock:(name,fn)=>navigator.locks.request(name+'-intent',{ifAvailable:true},intent=>
     navigator.locks.request(name,()=>intent?fn():{kind:'retain',reason:'stored-draft-changed'})),
   writeRaw:raw=>{localStorage.setItem(STORE,raw);expectedRaw=raw;},
   validateState:value=>validateStudioState(value,[...photoMap.keys()])
 });
 function warnDraft(reason){
   if(reason==='invalid-prior-preserve'||invalidSaved)tell('元の作品を残しています。今の絵はPNGで保存できます。');
   else if(reason==='stored-draft-changed')tell('別の画面の作品を残しました。今の絵はPNGで保存できます。');
   else tell('自動保存できません。PNGで残せます。「画像をつくる・保存」を押してね。');
 }
 // Normal edits remain mounted until their last write is confirmed.
 let pendingWrites=0,authored=!!seed&&!restored,requestId=0,attempt=null,epoch=0,titleTyped=false,typed=false;
 let listening=false,skipUnload=false,writeEpoch=0;
 // Keep the exact last intentional field display separate from the canvas.
 // Some restored/prefilled form values arrive without an input event.
 const displayed={title:el('title').value,text:el('text').value};
 const observed={...displayed};
 function acknowledgeField(name){displayed[name]=observed[name]=el(name).value;}
 function showField(name,value){el(name).value=value;acknowledgeField(name);}
 function observeFields(){
   for(const name of ['title','text']){
     const value=el(name).value;
     if(value!==observed[name]){observed[name]=value;epoch++;}
   }
 }
 const titlePending=()=>titleTyped||el('title').value!==displayed.title;
 const textPending=()=>typed||!!el('text').value&&el('text').value!==displayed.text;
 const exitBox=document.createElement('dialog');
 exitBox.setAttribute('aria-label','作品の保存');
 exitBox.style.cssText='width:min(90vw,22rem);max-height:85dvh;overflow:auto;border:0;border-radius:18px;padding:18px;color:#403328;background:#fffbf3';
 exitBox.innerHTML='<p role="status"></p><div style="display:grid;gap:10px"><button type="button" data-stay autofocus>絵にもどる</button><button type="button" data-png>画像をつくる・保存</button><button type="button" data-leave>保存せずに移動する</button></div>';
 root.append(exitBox);
 for(const button of exitBox.querySelectorAll('button'))button.style.cssText='min-height:48px;font-size:16px;line-height:1.4;white-space:normal';
 function snapshot(){
   observeFields();
   return {requestId,revision:epoch,authored,pendingWrites,applyingCard:checkingWater,
     inputPending:composing.size>0||titlePending()||textPending(),dragPending:!!drag?.moved,
     currentRaw:authored?JSON.stringify(state):null,storedRaw:readRaw(),
     draftValid:authored&&validateStudioState(state,[...photoMap.keys()])===true};
 }
 function unload(e){
   if(!skipUnload&&planStudioExit(snapshot()).kind!=='leave'){e.preventDefault();e.returnValue='';}
 }
 function syncUnload(){
   // The native editor saves through a queued Web Lock, not synchronously
   // inside the click handler. Expose queue settlement separately from draft
   // validity: idle may still mean the write was rejected (e.g. quota/conflict).
   const pending=String(!destroyed&&(pendingWrites>0||checkingWater));
   if(el('status').getAttribute('data-draft-pending')!==pending)
     el('status').setAttribute('data-draft-pending',pending);
   const need=!destroyed&&!skipUnload&&planStudioExit(snapshot()).kind!=='leave';
   if(need===listening)return;
   if(need)window.addEventListener('beforeunload',unload);
   else window.removeEventListener('beforeunload',unload);
   listening=need;
 }
 // A page that returns from history may still have a cancelled request waiting on a lock.
 // Only writes started in the current display period can block leaving or exporting.
 function cancelQueuedWrites(){writeEpoch++;pendingWrites=0;}
 function finishExit(allow,discardUnconfirmed=false){
   const current=attempt;if(!current)return;
   // History can already point away from the departure that opened this
   // dialog. Its old consent may not cancel writes or suppress unload on
   // the still-mounted editor. Re-check before either effect, not in go().
   if(!current.isCurrent()){cancelExit();return;}
   attempt=null;
   if(exitBox.open)exitBox.close();
   if(allow){
     if(discardUnconfirmed)cancelQueuedWrites();
     skipUnload=true;syncUnload();
     current.go();
     if(!destroyed)setTimeout(()=>{skipUnload=false;syncUnload();},1000);
   }else current.cancel();
 }
 function checkExit(){
   if(destroyed)return;
   syncUnload();
   if(!attempt)return;
   const plan=planStudioExit(snapshot());
   if(plan.kind==='leave'){finishExit(true);return;}
   attempt.plan=plan;
   exitBox.querySelector('p').textContent=plan.kind==='wait'?'絵を保存しています。終わったら移動するよ。':
     plan.reason==='unfinished-edit'?'書きかけのことばや、動かしている素材があるよ。':
     'この絵はまだ保存できていないよ。画像にして残せるよ。';
   exitBox.querySelector('[data-png]').hidden=plan.kind==='wait'||plan.reason==='unfinished-edit';
   if(!exitBox.open)exitBox.showModal();
 }
 function requestExit(go,cancel=()=>{},isCurrent=()=>true){
   requestId++;attempt={go,cancel,isCurrent};checkExit();
 }
 // The browser returned to this already mounted history entry. Close the
 // obsolete route attempt without invoking its cancel callback or cancelling
 // pending writes. Keep composition, drag, memory, undo and save protection.
 function cancelExit(){
   attempt=null;skipUnload=false;
   if(exitBox.open)exitBox.close();
   syncUnload();
 }
 on(exitBox,'cancel',e=>{e.preventDefault();finishExit(false);});
 on(exitBox.querySelector('[data-stay]'),'click',()=>finishExit(false));
 on(exitBox.querySelector('[data-png]'),'click',()=>{finishExit(false);btn('export').click();});
 on(exitBox.querySelector('[data-leave]'),'click',()=>{
   if(!attempt)return;
   const consent={...attempt.plan,action:'leave-without-confirmed-save'};
   const chosen=chooseStudioExit(snapshot(),consent);
   if(chosen.kind==='leave')finishExit(true,chosen.reason==='explicit-unconfirmed-save');
   else checkExit();
 });
 on(window,'pagehide',()=>{
   cancelQueuedWrites();attempt=null;if(exitBox.open)exitBox.close();
 });
 // A non-cooperating older tab may not deliver a StorageEvent before this
 // editor resumes. Compare actual bytes at observable resumption boundaries.
 // If a difference is seen, preserve that conflict for this mount even if
 // the other tab later restores equal bytes. Never write or create a new key.
 function recheckResumedDraft(){
   const actual=readRaw();
   const readable=raw=>raw===null||typeof raw==='string';
   if(readable(expectedRaw)&&readable(actual)&&actual!==expectedRaw)
     gate.noteExternalStorageChange();
   checkExit();
 }
 on(window,'pageshow',()=>{skipUnload=false;recheckResumedDraft();});
 on(window,'focus',recheckResumedDraft);
 on(document,'visibilitychange',()=>{if(!document.hidden)recheckResumedDraft();});
 on(window,'storage',event=>{
   if(event.key!==STORE&&event.key!==null)return;
   try{
     if(event.storageArea!==localStorage)return;
     // clear() with an absent draft cannot itself invalidate this mount.
     // An observed insertion/deletion of STORE always marks the editor stale.
     if(event.key===STORE||expectedRaw!==null)gate.noteExternalStorageChange();
   }catch{/* an unavailable store is already fail-closed by readRaw */}
   checkExit();
 });
 // Keep provisional Japanese text in the field until an explicit edit.
 const composing=new Map();
 for(const name of ['title','text']){
   const field=el(name);
   on(field,'compositionstart',()=>{
     if(!composing.has(name))composing.set(name,{value:field.value,pending:textPending()});
     epoch++;syncUnload();
   });
   const changed=previous=>{
     epoch++;observed[name]=field.value;
     if(name==='title')titleTyped=field.value!==displayed.title;
     else typed=previous?.value===field.value?previous.pending:!!field.value;
     syncUnload();
   };
   on(field,'input',()=>changed(composing.get(name)));
   on(field,'change',()=>{if(field.value!==observed[name])changed(composing.get(name));else syncUnload();});
   on(field,'compositionend',()=>{
     const previous=composing.get(name);
     composing.delete(name);changed(previous);
   });
 }
 function persist(explicitReset=false){
   const token=revision,writeToken=writeEpoch;
   if(invalidSaved){warnDraft('invalid-prior-preserve');checkExit();return false;}
   const nextRaw=JSON.stringify(state);
   pendingWrites++;syncUnload();
   gate.submit({nextRaw,explicitReset,stillCurrent:()=>!destroyed&&root.isConnected&&writeToken===writeEpoch}).then(result=>{
     if(writeToken===writeEpoch&&result.kind==='retain'&&!destroyed&&token===revision)warnDraft(result.reason);
   }).finally(()=>{if(writeToken===writeEpoch){pendingWrites--;checkExit();}});
   return true;
 }
 function remember(){authored=true;undo.push(clone(state));if(undo.length>HISTORY)undo.shift();redo=[];}
 function invalidate(){epoch++;if(incomingWater&&!waterClosed)discardWater();revision++;prepared=null;preparedRoom=null;el('export-panel').hidden=true;if(exportURL){URL.revokeObjectURL(exportURL);exportURL=null;}}
 function edit(fn,msg='作品を変えました。',saveMode='auto'){if(drag)finishDrag({pointerId:drag.pointer});remember();fn();noteEdit();invalidate();refresh();const savedOK=saveMode==='handled'||persist(saveMode==='reset');tone('change');if(savedOK)tell(msg);}
 function label(o){if(o.kind==='photo')return photoMap.get(o.photoId)?.alt||'文鳥の写真';if(o.kind==='text')return 'ことば「'+o.text+'」';return {bird:(o.birdName?o.birdName+' · ':'')+({white:'白文鳥',sakura:'桜文鳥',silver:'シルバー文鳥',cinnamon:'シナモン文鳥',juvenile:'幼鳥'}[o.birdColor]||'文鳥')+' · '+({egg:'卵',chick:'ひな',juvenile:'幼鳥',adult:'成鳥'}[o.birdStage||'adult'])+'のイラスト',branch:'葉の枝',leaf:'ひとひらの葉',flower:'花',ribbon:'曲線の帯',medallion:'花のメダリオン',egg:'たまご',nest:'巣'}[o.kind]||'素材';}
 function getImage(pid){if(images.has(pid))return images.get(pid);const p=photoMap.get(pid);if(!p)return null;const img=new Image();img.decoding='async';img.onload=()=>{if(!destroyed)draw();};img.onerror=()=>{if(!destroyed)tell('読み込めない写真があります。通信を確かめて、もう一度開いてください。');};img.src=p.src;images.set(pid,img);return img;}
 function creditLines(c){
  const used=[...new Set(state.items.filter(o=>o.kind==='photo').map(o=>o.photoId))],lines=[];c.save();c.font='11px sans-serif';
  used.forEach((pid,i)=>{const p=photoMap.get(pid);if(!p)return;const changed=state.items.some(o=>o.photoId===pid&&o.tint>0);let source=p.source;try{source=decodeURI(source);}catch{}
   const credit='['+(i+1)+'] '+(p.title?plain(p.title)+' / ':'')+p.author+(p.credit&&p.credit!==p.author?' / '+p.credit:'')+' / '+p.license+' / '+source+' / '+p.licenseUrl+' / '+(changed?'配置・切り取り・回転・色調整':'配置・切り取り・回転')+'（元写真からの変更）'+(p.modifications?' / 素材準備: '+plain(p.modifications):'');lines.push(...wrap(c,credit,900));});
  c.restore();return lines;
 }
 function layout(c=ctx){const H=state.format==='portrait'?1250:1000,lines=creditLines(c),requiredFooter=80+lines.length*14,overflow=requiredFooter>H-509,footer=overflow?108:requiredFooter,height=H-footer-249;return {H,lines:overflow?['クレジットが長いため画像を作れません。写真を減らしてから保存してください。']:lines,footer,overflow,top:235,bottom:H-footer-14,height,fit:Math.min(1,height/620)};}
 function dimensions(o,L){let h=o.w;if(o.kind==='photo'){const img=getImage(o.photoId);h=img?.naturalWidth?o.w*img.naturalHeight/img.naturalWidth:o.w*.72;h=o.clip&&o.clip!=='rectangle'?o.w:Math.min(h,o.w*1.6);}else if(o.kind==='text')h=o.w*.16*Math.ceil(o.text.length/12);else if(['branch','ribbon','nest'].includes(o.kind))h=o.w*.35;else if(o.kind==='bird')h=o.w*.72;return {w:o.w*L.fit,h:h*L.fit};}
 function position(o,L){const d=dimensions(o,L),rad=Math.min(Math.hypot(d.w,d.h)/2,Math.min(470,L.height/2));return {x:clamp(o.x*1000,rad+10,990-rad),y:clamp(L.top+o.y*L.height,L.top+rad,L.bottom-rad),...d};}
 function drawItem(c,o,L,selection){
  const p=STUDIO_PALETTES[state.palette],pos=position(o,L);c.save();c.translate(pos.x,pos.y);c.rotate(o.r*Math.PI/180);
  if(o.kind==='photo'){const img=getImage(o.photoId);c.fillStyle='#fffdfa';if(!o.clip||o.clip==='rectangle')c.fillRect(-pos.w/2-5,-pos.h/2-5,pos.w+10,pos.h+10);
   if(img?.complete&&img.naturalWidth){c.save();c.beginPath();if(o.clip==='oval')c.ellipse(0,0,pos.w/2,pos.h/2,0,0,Math.PI*2);else if(o.clip==='leaf'){c.moveTo(-pos.w/2,pos.h/2);c.bezierCurveTo(-pos.w*.7,-pos.h*.6,pos.w*.4,-pos.h*.7,pos.w/2,-pos.h/2);c.bezierCurveTo(pos.w*.7,pos.h*.6,-pos.w*.4,pos.h*.7,-pos.w/2,pos.h/2);}else c.rect(-pos.w/2,-pos.h/2,pos.w,pos.h);c.clip();const ratio=pos.w/pos.h,iw=img.naturalWidth,ih=img.naturalHeight,cw=iw/ih>ratio?ih*ratio:iw,ch=iw/ih>ratio?ih:iw/ratio;c.drawImage(img,(iw-cw)/2,(ih-ch)/2,cw,ch,-pos.w/2,-pos.h/2,pos.w,pos.h);if(o.tint){c.globalAlpha=o.tint;c.fillStyle=o.color;c.fillRect(-pos.w/2,-pos.h/2,pos.w,pos.h);}c.restore();}
   else{c.fillStyle=p[2];c.font='18px sans-serif';c.textAlign='center';c.fillText('写真を読みこみ中',0,0);}
  }else if(o.kind==='text'){c.fillStyle=o.color;c.font='600 '+Math.max(14,pos.w/13)+'px "Noto Serif JP", "Yu Mincho", serif';c.textAlign='center';c.textBaseline='middle';const lines=wrap(c,o.text,pos.w);lines.forEach((t,i)=>c.fillText(t,0,(i-(lines.length-1)/2)*pos.w/10));}
  else shape(c,{...o,w:pos.w},p);
  if(selection){c.strokeStyle='#ba5d48';c.lineWidth=3;c.setLineDash([8,6]);c.strokeRect(-pos.w/2-8,-pos.h/2-8,pos.w+16,pos.h+16);c.setLineDash([]);c.fillStyle='#ba5d48';for(const x of [-pos.w/2-8,pos.w/2+8])for(const y of [-pos.h/2-8,pos.h/2+8])c.fillRect(x-4,y-4,8,8);}c.restore();
 }
 function draw(c=ctx,selection=true){
  const L=layout(c),p=STUDIO_PALETTES[state.palette];if(c===ctx&&canvas.height!==L.H)canvas.height=L.H;background(c,state.background,p,L.H,getArtBackground(state.background));logo(c,brandImage);
  c.fillStyle=p[2];c.font='500 35px "Noto Serif JP", "Yu Mincho", serif';c.textAlign='center';c.textBaseline='middle';let size=35;while(c.measureText(state.title).width>880&&size>20)c.font='500 '+(--size)+'px "Noto Serif JP", "Yu Mincho", serif';c.fillText(state.title,500,202);
  c.save();c.beginPath();c.rect(0,L.top,1000,L.height);c.clip();state.items.forEach(o=>drawItem(c,o,L,selection&&o.id===selected));c.restore();c.fillStyle=p[1];c.fillRect(0,L.H-L.footer,1000,L.footer);c.strokeStyle=p[3];c.lineWidth=1;c.beginPath();c.moveTo(50,L.H-L.footer+8);c.lineTo(950,L.H-L.footer+8);c.stroke();
  c.fillStyle=p[2];c.textAlign='left';c.textBaseline='top';c.font='13px sans-serif';c.fillText('文鳥アート工房 ｜ 文鳥♬文鳥♬文鳥って嬉しいな♪',50,L.H-L.footer+19);c.font='11px sans-serif';c.fillText('写真の色・構図の加工を含むアート作品です。実在のおもちの写真ではありません。',50,L.H-L.footer+39);
  L.lines.forEach((t,i)=>c.fillText(t,50,L.H-L.footer+57+i*14));if(!L.lines.length)c.fillText('オリジナルの文鳥・植物イラスト。作品は端末内で制作され、投稿・送信されません。',50,L.H-L.footer+57);return L;
 }
 function refresh(){
  const words=q('[data-water-transcript]');
  if(words)words.hidden=!state.items.some(it=>it.id.startsWith('c-water-'+waterSelection.eventId+'-'+waterSelection.focus+'-'));
  draw();const o=current();el('layers').replaceChildren();state.items.forEach((it,i)=>{const option=document.createElement('option');option.value=it.id;option.textContent=(i+1)+'. '+label(it);el('layers').append(option);});if(o)el('layers').value=o.id;
  el('selected').textContent=o?label(o):'そざいをえらんでね';el('size').value=o?.w||280;el('rotation').value=o?.r||0;el('color').value=o?.color||STUDIO_PALETTES[state.palette][3];el('tint').value=o?.tint||0;
  el('size-value').textContent=o?Math.round(o.w/10)+'%':'';el('rotation-value').textContent=o?o.r+'°':'';el('tint-value').textContent=o?.kind==='photo'?Math.round(o.tint*100)+'%':'';
  for(const n of ['size','rotation','color'])el(n).disabled=!o;el('color').disabled=!o||['bird','egg'].includes(o.kind);el('tint').disabled=o?.kind!=='photo';el('clip').disabled=o?.kind!=='photo';el('clip').value=o?.clip||'rectangle';btn('apply-text').disabled=o?.kind!=='text';for(const n of ['left','right','up','down','smaller','larger','rotate-left','rotate-right','back','front','duplicate','delete'])btn(n).disabled=!o;
  btn('undo').disabled=!undo.length;btn('redo').disabled=!redo.length;el('format').value=state.format;el('background').value=String(state.background);if(!titlePending()&&!composing.has('title'))showField('title',state.title);el('palette-name').textContent=STUDIO_PALETTES[state.palette][0];el('art-backgrounds').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.artBackground)===state.background)));el('palettes').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===state.palette)));syncUnload();
 }
 function add(o){
  if(state.items.length>=MAX_ITEMS){tell('そざいは36個まで。いらないものを消してから入れてね。');return false;}
  if(o.kind==='photo'&&!state.items.some(x=>x.photoId===o.photoId)&&new Set(state.items.filter(x=>x.kind==='photo').map(x=>x.photoId)).size>=MAX_PHOTOS){tell('写真は6種類まで。クレジットを読みやすく残すための上限です。');return false;}
  edit(()=>{state.items.push(o);selected=o.id;},label(o)+'を追加しました。');tone('add');trackEvent('studio_material_add',{site_area:'studio',material_type:o.kind});return true;
 }
 STUDIO_TEMPLATES.forEach((name,i)=>{
  const b=document.createElement('button');b.type='button';b.className='studio-template';b.dataset.template=String(i);const mini=document.createElement('canvas');mini.width=160;mini.height=160;mini.setAttribute('aria-hidden','true');const saved=state;state=makeStudioTemplate(i);const mc=mini.getContext('2d');mc.scale(.16,.16);background(mc,state.background,STUDIO_PALETTES[state.palette],1000);mc.translate(500,510);mc.scale(2.6,2.6);drawBird(mc,i===2?'sakura':'white');state=saved;
  const text=document.createElement('span');text.textContent=name;b.append(mini,text);on(b,'click',()=>{
   if((protectDraft||drag?.moved||el('title').value!==state.title)&&!confirm('今の作品を新しいお手本に変えますか？\nキャンセルで今の作品を残せます。')){
    tell('今の作品はそのままです。');return;
   }
   edit(()=>{state=makeStudioTemplate(i,activeSeed||{});selected=state.items.at(-1)?.id;},name+'を開きました。前の作品は「もどす」で戻せます。');
   // Fresh, unedited templates can be browsed without repeated prompts.
   protectDraft=!!activeSeed;
  });el('templates').append(b);
 });
 STUDIO_ART_BACKGROUNDS.forEach(data=>{const b=document.createElement('button');b.type='button';b.dataset.artBackground=String(data.index);b.setAttribute('aria-pressed',String(state.background===data.index));const img=new Image();img.src=new URL('studio-backgrounds/'+data.file,document.baseURI).href;img.alt='';img.loading='lazy';img.width=1254;img.height=1254;const text=document.createElement('span');text.textContent=data.name;b.append(img,text);on(b,'click',()=>edit(()=>{state.background=data.index;},data.name+'の背景にしました。'));el('art-backgrounds').append(b);});
 STUDIO_BACKGROUNDS.forEach((name,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent=name;el('background').append(option);});
 STUDIO_PALETTES.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.style.background='linear-gradient(135deg,'+p[1]+' 0 45%,'+p[3]+' 45% 75%,'+p[4]+' 75%)';b.setAttribute('aria-label',p[0]+'の配色');b.title=p[0];on(b,'click',()=>edit(()=>{state.palette=i;state.items.filter(o=>!['photo','bird','egg'].includes(o.kind)).forEach(o=>o.color=o.kind==='flower'?p[4]:p[3]);},p[0]+'のいろにしました。'));el('palettes').append(b);});
 const materials=[['bird','白文鳥','white'],['bird','桜文鳥','sakura'],['bird','幼鳥','juvenile'],['bird','シルバー','silver'],['bird','シナモン','cinnamon'],['branch','葉の枝'],['flower','お花'],['leaf','葉っぱ'],['ribbon','曲線の帯'],['medallion','花の輪'],['nest','巣'],['egg','たまご']];
 materials.forEach(([kind,name,color])=>{const b=document.createElement('button');b.type='button';b.textContent='＋ '+name;b.dataset.material=kind+(color?'-'+color:'');on(b,'click',()=>add(item(kind,.5,.5,kind==='branch'?600:300,{birdColor:color||'white',color:kind==='flower'?STUDIO_PALETTES[state.palette][4]:STUDIO_PALETTES[state.palette][3]})));el('shapes').append(b);});
 safePhotos.forEach(p=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',p.alt+'を追加');b.dataset.photo=p.id;const img=new Image();img.src=p.src;img.alt=p.alt;img.loading='lazy';img.decoding='async';const span=document.createElement('span');span.textContent=String(p.alt).slice(0,28);b.append(img,span);on(b,'click',()=>add(item('photo',.5,.5,420,{photoId:p.id})));el('photos').append(b);});
 if(!safePhotos.length){const note=document.createElement('p');note.textContent='この環境では工房用写真を読み込めませんでした。イラストと図形は使えます。';el('photos').append(note);}
 on(el('layers'),'change',()=>{const next=el('layers').value;if(drag)finishDrag({pointerId:drag.pointer});selected=next;if(!textPending()&&!composing.has('text')&&current()?.kind==='text')showField('text',current().text);refresh();});
 on(el('background'),'change',()=>edit(()=>state.background=Number(el('background').value),'背景を変えました。'));
 on(el('format'),'change',()=>edit(()=>state.format=el('format').value,'作品のかたちを変えました。'));
 on(btn('title'),'click',()=>{if(composing.has('title'))return;const value=clean(el('title').value);titleTyped=false;acknowledgeField('title');edit(()=>state.title=value,'タイトルを入れました。');});on(el('title'),'keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&!e.repeat&&e.keyCode!==229&&!composing.has('title'))btn('title').click();});
 on(btn('text'),'click',()=>{if(composing.has('text'))return;const t=clean(el('text').value,48).trim();if(t){if(add(item('text',.5,.5,480,{text:t,color:STUDIO_PALETTES[state.palette][2]}))){typed=false;acknowledgeField('text');syncUnload();}}else tell('入れたいことばを書いてね。');});
 on(el('clip'),'change',()=>{if(current()?.kind==='photo')edit(()=>current().clip=el('clip').value,'写真を切り抜きました。');});
 on(btn('apply-text'),'click',()=>{if(composing.has('text'))return;const t=clean(el('text').value,48).trim();if(current()?.kind==='text'&&t){typed=false;acknowledgeField('text');edit(()=>current().text=t,'選んだことばを変えました。');}else tell('変えたいことばを入力してね。');});
 for(const [key,prop] of [['size','w'],['rotation','r'],['color','color'],['tint','tint']])on(el(key),'change',()=>{if(current())edit(()=>current()[prop]=prop==='color'?el(key).value:Number(el(key).value));});
 const transform=(fn,msg)=>{if(current())edit(()=>fn(current()),msg);};
 for(const [name,dx,dy]of [['left',-.035,0],['right',.035,0],['up',0,-.035],['down',0,.035]])on(btn(name),'click',()=>transform(o=>{o.x=clamp(o.x+dx,0,1);o.y=clamp(o.y+dy,0,1);},'場所を動かしました。'));
 for(const [name,delta]of [['smaller',-30],['larger',30]])on(btn(name),'click',()=>transform(o=>o.w=clamp(o.w+delta,60,900),'大きさを変えました。'));
 for(const [name,delta]of [['rotate-left',-15],['rotate-right',15]])on(btn(name),'click',()=>transform(o=>o.r=((o.r+delta+540)%360)-180,'回転しました。'));
 for(const [name,delta]of [['back',-1],['front',1]])on(btn(name),'click',()=>{const index=state.items.findIndex(o=>o.id===selected),next=clamp(index+delta,0,state.items.length-1);if(index>=0&&index!==next)edit(()=>{[state.items[index],state.items[next]]=[state.items[next],state.items[index]];},'重なり順を変えました。');});
 on(btn('duplicate'),'click',()=>{if(current())add({...clone(current()),id:uid(),x:clamp(current().x+.05,0,1),y:clamp(current().y+.05,0,1)});});
 on(btn('delete'),'click',()=>{if(current())edit(()=>{state.items=state.items.filter(o=>o.id!==selected);selected=state.items.at(-1)?.id??null;},'素材を消しました。「もどす」で戻せます。');});
 on(btn('undo'),'click',()=>{if(drag)finishDrag({pointerId:drag.pointer});if(!undo.length)return;redo.push(clone(state));state=undo.pop();protectDraft=true;selected=state.items.at(-1)?.id;invalidate();refresh();const savedOK=persist();tone('undo');if(savedOK)tell('ひとつ前にもどりました。');});
 on(btn('redo'),'click',()=>{if(drag)finishDrag({pointerId:drag.pointer});if(!redo.length)return;undo.push(clone(state));state=redo.pop();protectDraft=true;selected=state.items.at(-1)?.id;invalidate();refresh();const savedOK=persist();tone('add');if(savedOK)tell('やりなおしました。');});
 const closeCardChoice=()=>{pendingCard=null;el('incoming-card').hidden=true;canvas.focus({preventScroll:true});};
 function discardWater(){
   waterClosed=true;waterPending=null;
   el('incoming-card').hidden=true;
 }
 function here(){return !destroyed&&root.isConnected&&!waterClosed;}
 async function previewWater(){
   const token=revision;
   try{
     const api=await import('./water-workshop.js');
     const selection={...waterSelection},photoIds=[...photoMap.keys()];
     const pending=api.preparePairWaterCard(await api.readWaterDiary(),selection,photoIds);
     if(!here()||revision!==token)return;
     if(!pending||expectedRaw===undefined||expectedRaw!==readRaw())throw new Error();
     waterPending={api,pending,selection,token,raw:expectedRaw};
     const box=el('incoming-card'),paragraph=box.querySelector('p');
     paragraph.style.cssText='white-space:pre-line;overflow-wrap:anywhere;font-size:16px;line-height:1.5';
     paragraph.textContent=(selection.focus==='water'?'水べの けしき':'ふたりの きろく')+'を 絵にする？';
     btn('use-card').textContent='この絵を かく';
     btn('keep-work').textContent='今のままにする';
     box.hidden=false;
     tell('「もどす」で 今の作品に もどれるよ。');
   }catch{if(here()){discardWater();tell('今の絵は そのまま。日記を ひらいて もう一度 えらんでね。');}}
 }
 async function useWater(){
   if(checkingWater||!waterPending||!here())return;
   observeFields();
   const request=waterPending,inputEpoch=epoch,writeToken=writeEpoch,{api,pending,selection,token,raw}=request;
   const valid=()=>{observeFields();return here()&&waterPending===request&&revision===token&&epoch===inputEpoch&&writeToken===writeEpoch&&!composing.size&&!document.hidden&&!drag&&
     !titlePending()&&!textPending();};
   if(!valid()){tell('動かしている素材や、書きかけのことばを 確かめてね。');return;}
   checkingWater=true;syncUnload();
   try{
     let result;
     const decision=await gate.submit({requiredRaw:raw,stillCurrent:valid,prepare:async()=>{
       const w=await api.readWaterDiary();
       if(!valid())return null;
       result=api.decidePairWaterCard(w,pending,{selection,action:'use-card',photoIds:[...photoMap.keys()],
         dragActive:!!drag,previewRaw:raw,currentRaw:readRaw(),currentStudioState:state});
       return result.kind==='apply-via-native-edit'?JSON.stringify(result.state):null;
     }});
     if(!valid())return;
     if(result?.kind!=='apply-via-native-edit'||(decision.kind==='retain'&&
        !['write-failed','invalid-prior-preserve'].includes(decision.reason)))throw new Error();
     if(result.persistence==='png-only-preserve-raw')invalidSaved=true;
     discardWater();
     edit(()=>{state=clone(result.state);selected=state.items.at(-1)?.id??null;},'あの日の 絵が できたよ。「もどす」で 前の作品に もどれるよ。','handled');
     if(decision.kind==='retain')warnDraft(decision.reason);
       const words=document.createElement('div');
       words.dataset.waterTranscript='';words.style.cssText='font-size:16px;line-height:1.5;overflow-wrap:anywhere';
       for(const line of [...result.transcript.map(b=>[b.name,b.number,b.reaction].filter(Boolean).join('　')),result.note]){
         const p=document.createElement('p');p.textContent=line;words.append(p);
       }
     el('status').after(words);canvas.focus({preventScroll:true});
   }catch{if(here()){discardWater();tell('作品か 日記が 変わったかも。今の絵は そのままにしたよ。');}}
   finally{checkingWater=false;checkExit();}
 }
 if(incomingWater){
   on(window,'pagehide',discardWater);
   on(btn('keep-work'),'click',()=>{if(!here())return;discardWater();canvas.focus({preventScroll:true});tell('今の作品を続けよう。');});
 }
 on(btn('keep-work'),'click',()=>{if(!pendingCard)return;closeCardChoice();tell('今の作品を続けよう。');});
 on(btn('use-card'),'click',()=>{
  if(incomingWater){void useWater();return;}
  if(!pendingCard)return;
  const card=pendingCard;activeSeed=seed;closeCardChoice();
  edit(()=>{state=card;selected=state.items.at(-1)?.id??null;},'記念カードをつくりました。前の作品は「もどす」で戻せます。');
 });
 on(btn('reset'),'click',()=>{if(drag)finishDrag({pointerId:drag.pointer});if(!confirm('作品をまっさらにして、作り直しますか？\nやめると今の作品を残します。作り直したあとも「もどす」で戻せます。')){tell('作り直すのをやめました。作品はそのままです。');return;}invalidSaved=false;edit(()=>{state=makeStudioTemplate(0);state.items=[];state.title='わたしの文鳥アート';selected=null;},'まっさらな作品にしました。「もどす」で戻せます。','reset');});
 function point(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*1000/r.width,y:(e.clientY-r.top)*canvas.height/r.height};}
 function hit(p){const L=layout();return [...state.items].reverse().find(o=>{const d=position(o,L),a=-o.r*Math.PI/180,x=p.x-d.x,y=p.y-d.y;return Math.abs(x*Math.cos(a)-y*Math.sin(a))<=d.w/2+12&&Math.abs(x*Math.sin(a)+y*Math.cos(a))<=d.h/2+12;});}
 on(canvas,'pointerdown',e=>{if(e.button>0||drag)return;const p=point(e),o=hit(p);if(!o){selected=null;refresh();return;}selected=o.id;if(!textPending()&&!composing.has('text')&&o.kind==='text')showField('text',o.text);refresh();const L=layout(),pos=position(o,L);drag={pointer:e.pointerId,itemId:o.id,start:clone(state),x:p.x,y:p.y,ox:pos.x/1000,oy:(pos.y-L.top)/L.height,moved:false};canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});e.preventDefault();});
 on(canvas,'pointermove',e=>{if(!drag||drag.pointer!==e.pointerId)return;const o=state.items.find(o=>o.id===drag.itemId);if(!o)return;const p=point(e),L=layout();if(Math.hypot(p.x-drag.x,p.y-drag.y)<=3&&!drag.moved)return;const x=clamp(drag.ox+(p.x-drag.x)/1000,0,1),y=clamp(drag.oy+(p.y-drag.y)/L.height,0,1);if(o.x===x&&o.y===y)return;drag.moved=true;syncUnload();o.x=x;o.y=y;invalidate();draw();});
 function finishDrag(e,cancel=false){if(!drag||e.pointerId!==drag.pointer)return;const finished=drag;drag=null;if(cancel){state=finished.start;invalidate();refresh();tell('移動を取り消しました。');}else if(finished.moved){authored=true;noteEdit();undo.push(finished.start);if(undo.length>HISTORY)undo.shift();redo=[];invalidate();refresh();const savedOK=persist();tone('move');if(savedOK)tell('素材を動かしました。');}if(canvas.hasPointerCapture?.(finished.pointer))canvas.releasePointerCapture(finished.pointer);syncUnload();}
 on(canvas,'pointerup',e=>finishDrag(e));on(canvas,'pointercancel',e=>finishDrag(e,true));on(canvas,'lostpointercapture',e=>{if(drag)finishDrag(e,true);});
 on(canvas,'keydown',e=>{const map={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Delete:'delete',Backspace:'delete'};if(map[e.key]){e.preventDefault();btn(map[e.key]).click();}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();btn(e.shiftKey?'redo':'undo').click();}});
 async function loadNeeded(){await Promise.all([brandImage,...(state.background>=8?[getArtBackground(state.background)]:[]),...[...new Set(state.items.filter(o=>o.kind==='photo').map(o=>o.photoId))].map(getImage)].map(img=>new Promise((resolve,reject)=>{if(!img){reject(new Error('photo'));return;}let timer,settled=false;const finish=error=>{if(settled)return;settled=true;clearTimeout(timer);img.removeEventListener('load',loaded);img.removeEventListener('error',failed);signal.removeEventListener('abort',cancelled);error?reject(new Error(img===brandImage&&error==='photo'?'brand':error)):resolve();},loaded=()=>{if(!img.naturalWidth){finish('photo');return;}try{Promise.resolve(typeof img.decode==='function'?img.decode():undefined).then(()=>finish(),()=>finish('photo'));}catch{finish('photo');}},failed=()=>finish('photo'),cancelled=()=>finish('cancelled');timer=setTimeout(()=>finish('timeout'),15000);signal.addEventListener('abort',cancelled,{once:true});if(signal.aborted){cancelled();return;}if(img.complete)loaded();else{img.addEventListener('load',loaded,{once:true});img.addEventListener('error',failed,{once:true});}})));}
 on(btn('export'),'click',async()=>{
  if(drag)finishDrag({pointerId:drag.pointer});const ticket=revision;btn('export').disabled=true;tell('写真と文字をたしかめて、画像をつくっています。');
  try{await loadNeeded();if(document.fonts?.ready)await document.fonts.ready;if(destroyed)return;if(ticket!==revision)throw new Error('changed');if(layout().overflow)throw new Error('credits');
   const out=document.createElement('canvas');out.width=1400;out.height=state.format==='portrait'?1750:1400;const c=out.getContext('2d');c.scale(1.4,1.4);draw(c,false);
   const blob=await new Promise((resolve,reject)=>out.toBlob(b=>b?resolve(b):reject(new Error('encode')),'image/png'));if(destroyed)return;if(ticket!==revision)throw new Error('changed');
   if(exportURL)URL.revokeObjectURL(exportURL);prepared=blob;preparedRoom={canvas:out,theme:studioRoomTheme(state),memory:state.memory};exportURL=URL.createObjectURL(blob);el('export-preview').src=exportURL;el('download').href=exportURL;el('download').download='buncho-'+state.format+'.png';el('export-panel').hidden=false;
   let share=false;try{share=!!navigator.canShare?.({files:[new File([blob],'buncho-art.png',{type:'image/png'})]});}catch{}btn('share').hidden=!share;el('share-help').textContent=share?'共有先は次の画面でえらべます。':'このブラウザでは直接共有に対応していません。「PNG画像を保存」で保存してから共有してね。';
   trackEvent('studio_export',{site_area:'studio',format:state.format});
   tell('画像ができました。クレジットまで入っています。「PNG画像を保存」を押してね。');tone('save');
  }catch(e){tell(e.message==='changed'?'作品が変わりました。もう一度「画像をつくる・保存」を押してください。':e.message==='credits'?'写真のクレジットが長すぎて、読みやすく入りません。写真を減らすか、縦長にして保存してください。':e.message==='brand'?'採用ロゴを読み込めず、画像を作れませんでした。通信を確かめて、もう一度開いてください。':'写真をすべて読み込めず、画像を作れませんでした。通信を確かめるか、読み込めない写真を消してやりなおしてください。');}
  finally{if(!destroyed)btn('export').disabled=false;}
 });
 function syncRoomFrame(){let art=null;try{art=readRoomArt(localStorage);}catch{}el('room-frame').hidden=!art;}
 syncRoomFrame();
 if(root.ownerDocument?.defaultView?.addEventListener)on(root.ownerDocument.defaultView,'storage',e=>{if(e.key===ROOM_ART_KEY||e.key===null)syncRoomFrame();});
 on(btn('room-art'),'click',()=>{
  if(!preparedRoom||el('export-panel').hidden)return;
  try{
   if(localStorage.getItem(ROOM_ART_KEY)!==null&&!confirm('おうちの絵を、この作品にかえますか？ 工房の作品はそのままです。'))return;
   const source=preparedRoom.canvas,scale=256/Math.max(source.width,source.height),thumb=document.createElement('canvas');
   thumb.width=Math.round(source.width*scale);thumb.height=Math.round(source.height*scale);
   thumb.getContext('2d').drawImage(source,0,0,thumb.width,thumb.height);
   const art={version:1,id:uid(),theme:preparedRoom.theme,image:thumb.toDataURL('image/png'),memory:preparedRoom.memory};
   if(!writeRoomArt(localStorage,art))throw Error('storage');
   syncRoomFrame();tell('おうちに かざったよ。文鳥と いっしょに 見てみよう。');
  }catch{tell('絵をかざれませんでした。前のかざりと工房の作品はそのままです。');}
 });
 on(btn('remove-room-art'),'click',()=>{
  try{
   if(!confirm('おうちの絵だけを はずしますか？ 工房の作品はそのままです。'))return;
   if(!clearRoomArt(localStorage))throw Error('storage');
   syncRoomFrame();tell('おうちの絵を はずしました。');
  }catch{tell('かざりをはずせませんでした。工房の作品はそのままです。');}
 });
 on(el('download'),'click',()=>{if(prepared)trackEvent('studio_download',{site_area:'studio',format:state.format});});
 on(btn('share'),'click',async()=>{if(!prepared)return;try{await navigator.share({files:[new File([prepared],'buncho-art.png',{type:'image/png'})],title:state.title||'文鳥アート工房'});trackEvent('studio_share',{site_area:'studio',format:state.format});tell('共有画面を閉じました。');}catch(e){tell(e.name==='AbortError'?'共有を取り消しました。作品はそのままです。':'この環境では共有できません。「PNG画像を保存」を使ってください。');}});
 let audio=null,master=null,musicTimer=null,noteIndex=0,muted=false,sfx=false,volume=.25;const oscillators=new Set();
 function audioReady(){try{if(!audio){const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AC)throw new Error('no audio');audio=new AC();master=audio.createGain();applyStudioMasterGain(master,audio,muted,volume);master.connect(audio.destination);}if(audio.state==='suspended')audio.resume().catch(()=>{});return true;}catch{el('audio-status').textContent='この環境は音の再生に対応していません。作品づくりは使えます。';return false;}}
 function playNote(freq,duration=.3,delay=0,type='sine',gain=.25){if(!audio||!master)return;const t=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(master);oscillators.add(o);o.start(t);o.stop(t+duration+.05);o.onended=()=>{oscillators.delete(o);o.disconnect();g.disconnect();};}
 function tone(name){if(!sfx||!audio)return;const notes={add:[659,880],change:[523],move:[440],undo:[392,330],save:[523,659,784]};(notes[name]||[523]).forEach((f,i)=>playNote(f,.2,i*.075,'sine',.18));}
 function stopMusic(){if(musicTimer){clearInterval(musicTimer);musicTimer=null;}for(const o of oscillators){try{o.stop();}catch{}}oscillators.clear();noteIndex=0;el('audio-status').textContent='音楽を停止しました。';btn('play').textContent='音楽を再生';}
 function musicStep(){const melodies=[[60,64,67,69,67,64,62,65,69,71,69,65],[72,67,74,69,76,72,67,69],[48,55,60,62,55,64,60,55]],which=Number(el('music').value),m=melodies[which],n=m[noteIndex%m.length];playNote(440*2**((n-69)/12),which===2?1.5:.7,0,which===1?'sine':'triangle',.18);if(noteIndex%3===0)playNote(440*2**((n-81)/12),1.1,0,'sine',.14);noteIndex++;}
 on(btn('play'),'click',()=>{if(!audioReady())return;stopMusic();musicStep();musicTimer=setInterval(musicStep,Number(el('music').value)===2?800:450);btn('play').textContent='はじめから再生';el('audio-status').textContent=el('music').selectedOptions[0].text+'を再生中。';});
 on(btn('stop'),'click',()=>{stopMusic();if(audio&&!sfx)audio.suspend().catch(()=>{});});on(el('music'),'change',()=>{stopMusic();el('audio-status').textContent='曲をえらびました。再生を押すと始まります。';});
 on(el('volume'),'input',()=>{volume=Number(el('volume').value)/100;applyStudioMasterGain(master,audio,muted,volume);});
 on(btn('mute'),'click',()=>{muted=!muted;applyStudioMasterGain(master,audio,muted,volume);btn('mute').setAttribute('aria-pressed',String(muted));btn('mute').textContent=muted?'音をもどす':'ミュート';el('audio-status').textContent=muted?'すべての音をミュートしました。':'ミュートを解除しました。';});
 on(btn('sfx'),'click',()=>{if(!sfx&&!audioReady())return;sfx=!sfx;btn('sfx').setAttribute('aria-pressed',String(sfx));btn('sfx').textContent=sfx?'操作音を消す':'操作音をつける';el('audio-status').textContent=sfx?'操作に合わせた合成音が鳴ります。':'操作音を消しました。';tone('add');});
 on(document,'visibilitychange',()=>{if(document.hidden){stopMusic();if(audio)audio.suspend().catch(()=>{});}else if(audio&&sfx)audio.resume().catch(()=>{});});
 refresh();if(!restored&&!incomingWater)persist();
 el('incoming-card').hidden=!pendingCard;
 if(incomingWater)void previewWater();
 if(invalidSaved)tell('以前の保存を読み込めませんでした。元のデータは上書きせず残しています。今の作品はPNGで保存できます。「作り直す」を確認すると端末の保存を置き換えます。');else if(pendingCard)tell('前の作品を残しています。記念カードにするかえらんでね。');else if(seed)tell('ゲームの記念カードをつくりました。');
 syncUnload();
 const dispose=()=>{destroyed=true;attempt=null;syncUnload();if(exitBox.open)exitBox.close();abort.abort();if(musicTimer)clearInterval(musicTimer);if(audio)audio.close().catch(()=>{});if(exportURL)URL.revokeObjectURL(exportURL);images.forEach(img=>{img.onload=null;img.onerror=null;});artBackgroundImages.forEach(img=>{img.onload=null;img.onerror=null;});};
 return Object.assign(dispose,{requestExit,cancelExit});
}
