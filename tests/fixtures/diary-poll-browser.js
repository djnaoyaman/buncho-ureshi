// Queue a normal save observation behind a read-only hold on the world store.
export async function clickWhileWorldIsBeingChecked(page,button){
 await page.evaluate(()=>new Promise((resolve,reject)=>{
  const open=indexedDB.open('buncho-ureshi-garden-v1',1);
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
   const db=open.result,transaction=IDBDatabase.prototype.transaction;
   const hold=transaction.call(db,'world','readwrite'),records=hold.objectStore('world');
   const channel=new BroadcastChannel('buncho-garden-updates');
   let held=true,posted=false;
   window.familyPollQueued=false;
   window.releaseFamilyPoll=()=>{held=false;};
   const deadline=setTimeout(window.releaseFamilyPoll,12000);
   IDBDatabase.prototype.transaction=function(names,mode,...options){
    const tx=transaction.call(this,names,mode,...options);
    if(this.name===db.name&&names==='world'&&mode==='readwrite')window.familyPollQueued=true;
    return tx;
   };
   hold.oncomplete=()=>{
    clearTimeout(deadline);
    IDBDatabase.prototype.transaction=transaction;
    channel.close();db.close();
   };
   hold.onerror=()=>reject(hold.error);
   function keepReadTransaction(){
    if(!held)return;
    records.get('current').onsuccess=()=>{
     if(!posted){posted=true;channel.postMessage({revision:'synthetic check'});resolve();}
     keepReadTransaction();
    };
   }
   keepReadTransaction();
  };
 }));
 try{
  await page.waitForFunction(()=>window.familyPollQueued);
  await button.click();
 }finally{await page.evaluate(()=>window.releaseFamilyPoll());}
}
