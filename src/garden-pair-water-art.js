// C candidate: editable artwork *draft*, derived from real pair water journal.
// No change to current canvas, studio storage, saved frame, gallery or World.
import {savedPairWaterObservation} from './garden-memory-trail.js';
import {STUDIO_PALETTES} from './studio.js';
const focusOptions=Object.freeze([
 Object.freeze({id:'water',label:'水べの けしき'}),
 Object.freeze({id:'birds',label:'ふたりの きろく'})
]);
export function pairWaterArtOptions(w,token,sourceId){
 return savedPairWaterObservation(w,token,sourceId)?focusOptions.map(x=>({...x})):[];
}
const clean=(s,n)=>String(s).replace(/[\u0000-\u001f\u007f]/g,' ').slice(0,n);
// Match main normalizeRosterName for identity labels only; do not rename birds.
const nameKey=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)).replace(/\s+/g,'');
const layouts=Object.freeze({
 // Portrait Studio v1: canvas 1000×1250, content top 235, height 921.
 // Name (up to two lines), number (separate item), reply (up to three
 // lines) each reserve their own row, including Studio selection handles.
 water:Object.freeze({birdY:.155,birdW:220,nameY:.39,numberY:.55,replyY:.735}),
 birds:Object.freeze({birdY:.185,birdW:280,nameY:.405,numberY:.56,replyY:.76})
});

// Existing Studio v1 schema, for a NEW explicitly requested draft only.
// Full text and participant IDs are also available for a readable DOM transcript.
export function pairWaterArtDraft(w,token,sourceId,focus){
 if(!focusOptions.some(x=>x.id===focus))return null;
 const row=savedPairWaterObservation(w,token,sourceId);
 if(!row)return null;
 const pal=2,p=STUDIO_PALETTES[pal],items=[];
 const add=(kind,x,y,width,extra={})=>items.push({
  id:'c-water-'+row.id+'-'+focus+'-'+(items.length+1),kind,x,y,w:width,r:0,tint:0,color:p[3],...extra
 });
 const water=focus==='water',ripple=row.choice==='ripple',L=layouts[focus];
 if(water){
  // Shared motif in the gap between the two birds, away from the text rows.
  if(ripple)for(const size of [210,140,70])add('medallion',.5,.155,size);
  else {add('medallion',.5,.155,210);add('ribbon',.5,.155,160);}
 }else{
  // Individual small motifs below the two portraits and their full records.
  for(const x of [.25,.75]){
   add('medallion',x,.945,70);
   if(ripple)add('medallion',x,.945,60);
   else add('ribbon',x,.945,60);
  }
 }
 const counts=new Map();
 for(const b of [...w.birds,...(w.archive||[])])counts.set(nameKey(b.name),(counts.get(nameKey(b.name))||0)+1);
 const transcript=[];
 for(const [i,b] of row.participants.entries()){
  const x=i?.75:.25,number=counts.get(nameKey(b.name))>1?'番号 '+b.id.slice(1):null;
  const name=clean(b.name,16),reply=clean(b.reaction,48);
  add('bird',x,L.birdY,L.birdW,{birdColor:b.color,birdStage:b.stage,birdName:name});
  add('text',x,L.nameY,420,{text:name,color:p[2]});
  if(number)add('text',x,L.numberY,420,{text:number,color:p[2]});
  add('text',x,L.replyY,420,{text:reply,color:p[2]});
  transcript.push({id:b.id,name,number,stage:b.stage,reaction:b.reaction});
 }
 const state={version:1,format:'portrait',background:water?4:7,palette:pal,title:row.label+'を 見た ふたり',items};
 return {source:{eventId:row.id,at:row.at,ids:row.participants.map(b=>b.id),choice:row.choice,
   worldId:w.worldId,focus},state,transcript,
   note:'名前・色はいま。絵は 日記に 残った 成長段階の イメージ。しぐさは 記録文。'};
}
