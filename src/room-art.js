// A single, explicitly chosen snapshot, separate from both the studio draft
// and the game world. The reduced-size PNG contains the original credit panel.
import {homeDiscoveryMemory,familyDiscoveryMemory} from './garden-expedition.js';
export const ROOM_ART_KEY='buncho-ureshi-room-art-v1';
const ROOM_ART_LIMIT=360000,ROOM_ART_SIZE=256;
const themes=Object.freeze({bird:'friends',egg:'friends',nest:'friends',flower:'nature',leaf:'nature',branch:'nature'});
export function studioRoomTheme(state){
 const motif=(state?.items??[]).filter(o=>Object.hasOwn(themes,o.kind)).reduce((best,o)=>!best||o.w>=best.w?o:best,null);
 return motif?themes[motif.kind]:'quiet';
}
// Optional source reference only: the original journal remains authoritative.
// No copies of names, reactions, or journal entries are added to either save.
const memoryId=id=>typeof id==='string'&&/^[eb][1-9]\d{0,15}$/.test(id);
export function validRoomArtMemory(ref){
 return !!ref&&typeof ref==='object'&&!Array.isArray(ref)&&Object.keys(ref).length===4&&
  typeof ref.worldId==='string'&&ref.worldId.length>0&&ref.worldId.length<=120&&!/[\u0000-\u001f\u007f]/.test(ref.worldId)&&
  memoryId(ref.eventId)&&ref.eventId.startsWith('e')&&Number.isSafeInteger(ref.at)&&ref.at>=0&&
  Array.isArray(ref.ids)&&ref.ids.length>=1&&ref.ids.length<=2&&ref.ids.every(id=>memoryId(id)&&id.startsWith('b'))&&new Set(ref.ids).size===ref.ids.length;
}
export function roomArtMemoryReference(world,event){
 if(!event||!world?.journal?.includes(event)||!(homeDiscoveryMemory(event)||familyDiscoveryMemory(event)))return null;
 const ref={worldId:world.worldId,eventId:event.id,at:event.at,ids:[...event.ids]};
 return validRoomArtMemory(ref)?ref:null;
}
export function roomArtMemory(world,bird,ref){
 if(!validRoomArtMemory(ref)||ref.worldId!==world?.worldId||!ref.ids.includes(bird?.id))return null;
 const e=world.journal?.find(e=>e.id===ref.eventId&&e.at===ref.at&&e.ids.length===ref.ids.length&&e.ids.every((id,i)=>id===ref.ids[i]));
 if(!e)return null;
 const personal=homeDiscoveryMemory(e),family=familyDiscoveryMemory(e);
 return personal|| (family?{...family,action:family.actions[e.ids.indexOf(bird.id)]}:null);
}
export function validRoomArt(art){
 if(!art||art.version!==1||typeof art.id!=='string'||!/^[-a-zA-Z0-9]{1,100}$/.test(art.id)||
    !['friends','nature','quiet'].includes(art.theme)||typeof art.image!=='string'||art.image.length>ROOM_ART_LIMIT||
    !/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+={0,2}$/.test(art.image))return false;
 try{
  const head=atob(art.image.slice(22,54));
  if(head.slice(12,16)!=='IHDR')return false;
  const dimension=i=>head.charCodeAt(i)*16777216+head.charCodeAt(i+1)*65536+head.charCodeAt(i+2)*256+head.charCodeAt(i+3);
  return [dimension(16),dimension(20)].every(n=>n>0&&n<=ROOM_ART_SIZE);
 }catch{return false;}
}
export function readRoomArt(storage){
 try{
  const raw=storage?.getItem(ROOM_ART_KEY);
  if(!raw||raw.length>ROOM_ART_LIMIT+600)return null;
  const art=JSON.parse(raw);
  if(!validRoomArt(art))return null;
  if(!validRoomArtMemory(art.memory))delete art.memory;
  return art;
 }catch{return null;}
}
export function writeRoomArt(storage,art){
 if(!validRoomArt(art))return false;
 try{storage.setItem(ROOM_ART_KEY,JSON.stringify({version:1,id:art.id,theme:art.theme,image:art.image,...(validRoomArtMemory(art.memory)?{memory:art.memory}:{})}));return true;}catch{return false;}
}
export function clearRoomArt(storage){
 try{storage.removeItem(ROOM_ART_KEY);return true;}catch{return false;}
}
