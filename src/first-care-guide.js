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

export function firstCareGuideMarkup({step,name,sheetOpen=false,food=false,portrait=()=>''}){
 if(!step||step==='skip'||(sheetOpen&&(step==='offer'||step==='look')))return '';
 const heading={offer:'はじめまして。',look:'この子を タップしてね',care:sheetOpen?'ひとつ おせわ':'おせわの つづき',done:'これから、いっしょに。'}[step];
 const n=clean(name);
 const copy={offer:n+'の おせわ、してみる？',
  care:food?'「ごはん」を あげてみよう。':'ごはんを いそがなくても いいよ。なまえを よんでね。',
  done:sheetOpen?'おせわが できたね。':'おせわが できたね。つぎは、すきなことを してみよう。'}[step];
 const meet=!sheetOpen&&(step==='look'||step==='care');
 const prompt=meet
   ?`<button class="game-meet-bird" type="button" data-first-care="meet">${portrait()}<span>${n}と ふれあう</span><svg width="16" height="20" aria-hidden="true" viewBox="0 0 16 20"><path d="M5 4l6 6-6 6" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linejoin="round" stroke-linecap="round"/></svg></button>`
   :`<p aria-live="polite">${copy}</p>`;
 const buttons=step==='offer'?'<button type="button" data-first-care="begin">はじめる</button><button type="button" data-first-care="skip">いまは しない</button>':
  step==='done'?'<button type="button" data-first-care="finish">じゆうに あそぶ</button>':
  '<button type="button" data-first-care="hide">あとで つづける</button><button type="button" data-first-care="skip">おわる</button>';
 return `<section class="game-first-care${sheetOpen?' game-first-care--sheet':''}" data-first-care-step="${step}" aria-label="さいしょの おせわ"><strong>${heading}</strong>${prompt}<div>${buttons}</div></section>`;
}
