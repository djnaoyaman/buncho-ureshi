export const FIRST_CARE_GUIDE_KEY='buncho.first-care-guide.v1';
const steps=new Set(['offer','look','care','done','skip']);
const active=new Set(['offer','look','care']);
const clean=(text)=>String(text).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

export function createFirstCareGuide({storage,worldId,newSave=false}){
 let persistent=null, replay=null, shown=false;
 try{
  const saved=JSON.parse(storage?.getItem(FIRST_CARE_GUIDE_KEY)||'null');
  if(saved?.worldId===worldId&&steps.has(saved.step)&&typeof saved.shown==='boolean'){
   persistent=saved.step;shown=active.has(persistent)&&saved.shown;
  }
 }catch{}
 function write(){
  try{storage?.setItem(FIRST_CARE_GUIDE_KEY,JSON.stringify({worldId,step:persistent,shown}));}catch{}
 }
 if(newSave&&!persistent){persistent='offer';shown=true;write();}
 function stage(){return replay??persistent;}
 function set(step){
  if(replay!==null){replay=step;return;}
  persistent=step;shown=step!=='skip';write();
 }
 const visible=()=>replay!==null||shown;
 return {
  get step(){return visible()?stage():null;},
  get canResume(){return replay===null&&!shown&&active.has(persistent);},
  begin(){if(visible()&&stage()==='offer')set('look');},
  observe(){if(visible()&&['offer','look'].includes(stage()))set('care');},
  complete(){if(visible()&&stage()==='care')set('done');},
  hide(){
   if(replay!==null){replay=null;return;}
   shown=false;if(active.has(persistent))write();
  },
  resume(){if(!shown&&active.has(persistent)){shown=true;write();}},
  dismiss(){
   if(replay!==null){replay=null;return;}
   if(active.has(persistent)){persistent='skip';shown=false;write();}
   else shown=false;
  },
  replay(){replay='look';}
 };
}

/** Find a stable viewport position without obscuring any active controls.
 * No game state, clock, storage or random values enter this calculation. */
export function firstCarePlacement(frame,preferred,obstacles,{margin=8,clearance=6}={}){
 const {width,height}=preferred;
 const left=frame.left+margin,right=frame.right-margin-width;
 const top=frame.top+margin,bottom=frame.bottom-margin;
 if(!(width>0&&height>0)||right<left||bottom-top<height)return null;
 const blocks=obstacles.filter(b=>b.right>b.left&&b.bottom>b.top);
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
 const xs=[preferred.left,left,right,...blocks.flatMap(b=>[b.left-width-clearance,b.right+clearance])].map(x=>clamp(x,left,right));
 let best=null;
 for(const x of new Set(xs)){
  let gaps=[[top,bottom]];
  for(const b of blocks){
   if(b.right+clearance<=x||b.left-clearance>=x+width)continue;
   const lo=b.top-clearance,hi=b.bottom+clearance;
   gaps=gaps.flatMap(([a,z])=>hi<=a||lo>=z?[[a,z]]:[[a,Math.max(a,lo)],[Math.min(z,hi),z]]);
  }
  for(const [a,z] of gaps){
   if(z-a<height)continue;
   const y=clamp(preferred.top,a,z-height),distance=(x-preferred.left)**2+(y-preferred.top)**2;
   if(!best||distance<best.distance)best={left:x,top:y,distance};
  }
 }
 return best&&{left:best.left,top:best.top};
}

export function firstCareGuideMarkup({step,name,sheetOpen=false,food=false,signal=false,portrait=()=>''}){
 if(!step||step==='skip'||(sheetOpen&&(step==='offer'||step==='look')))return '';
 const heading={offer:'はじめまして。',look:'この子を タップしてね',care:sheetOpen?'ひとつ おせわ':'おせわの つづき',done:'これから、いっしょに。'}[step];
 const n=clean(name);
 const copy={offer:n+'の おせわ、してみる？',
  care:food?'「ごはん」を あげてみよう。':'ごはんを いそがなくても いいよ。なまえを よんでね。',
  done:sheetOpen?'おせわが できたね。':'おせわが できたね。'}[step];
 const meet=!sheetOpen&&(step==='look'||step==='care');
 const prompt=meet
   ?`<button class="game-meet-bird" type="button" data-first-care="meet">${portrait()}<span>${n}と ふれあう</span><svg width="16" height="20" aria-hidden="true" viewBox="0 0 16 20"><path d="M5 4l6 6-6 6" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linejoin="round" stroke-linecap="round"/></svg></button>`
   :`<p aria-live="polite">${copy}${step==='done'&&sheetOpen&&signal?`<br><span data-first-care-cue>${clean(signal.line)}</span>`:''}</p>`;
 const buttons=step==='offer'?'<button type="button" data-first-care="begin">はじめる</button><button type="button" data-first-care="skip">いまは しない</button>':
  step==='done'?((signal&&sheetOpen?`<button type="button" data-first-care="signal" data-first-care-choice="copy" data-first-care-view="${clean(signal.view)}">まねする</button><button type="button" data-first-care="signal" data-first-care-choice="stay" data-first-care-view="${clean(signal.view)}">そばにいる</button>`:'')+'<button type="button" data-first-care="finish">あそびを えらぶ</button>'):
  '<button type="button" data-first-care="hide">あとで つづける</button><button type="button" data-first-care="skip">おわる</button>';
 return `<section class="game-first-care${sheetOpen?' game-first-care--sheet':''}" data-first-care-step="${step}" aria-label="さいしょの おせわ"><strong>${heading}</strong>${prompt}<div>${buttons}</div>${sheetOpen?'':'<button class="game-first-care-focus" type="button" data-first-care="focus">おせわの あんない</button>'}</section>`;
}
