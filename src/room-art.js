// A single, explicitly chosen snapshot, separate from both the studio draft
// and the game world. The reduced-size PNG contains the original credit panel.
export const ROOM_ART_KEY='buncho-ureshi-room-art-v1';
const ROOM_ART_LIMIT=360000,ROOM_ART_SIZE=256;
const themes=Object.freeze({bird:'friends',egg:'friends',nest:'friends',flower:'nature',leaf:'nature',branch:'nature'});
export function studioRoomTheme(state){
 const motif=(state?.items??[]).filter(o=>Object.hasOwn(themes,o.kind)).reduce((best,o)=>!best||o.w>=best.w?o:best,null);
 return motif?themes[motif.kind]:'quiet';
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
  if(!raw||raw.length>ROOM_ART_LIMIT+200)return null;
  const art=JSON.parse(raw);
  return validRoomArt(art)?art:null;
 }catch{return null;}
}
export function writeRoomArt(storage,art){
 if(!validRoomArt(art))return false;
 try{storage.setItem(ROOM_ART_KEY,JSON.stringify({version:1,id:art.id,theme:art.theme,image:art.image}));return true;}catch{return false;}
}
export function clearRoomArt(storage){
 try{storage.removeItem(ROOM_ART_KEY);return true;}catch{return false;}
}
