import { MAX_SAVE_BYTES, SAVE_VERSION, createWorld, parseSave, serializeWorld, validateWorld, readCompatibleWorld, prepareWorldReplacement } from './engine.js';

export const STORAGE_KEY = 'buncho-ureshi-world-v1';
export const DB_NAME = 'buncho-ureshi-garden-v1';
const BACKUP_KEY = 'reset-backup';
const BEFORE_IMPORT_KEY = 'before-file-import';
const LOCAL_FORMAT = 'buncho-world-with-reset-backup-v1';
// Keep raw source copies before migration; the current format is never migrated here.
function migrationVersion(version){return version<12?11:version;}
function backupVersion(version){
 if(!Number.isInteger(version)||version<11||version>SAVE_VERSION)throw new Error('対応していないバックアップの版です。');
 return version;
}
function preserveMigration(store,raw){
 if(!raw||raw.version>=SAVE_VERSION)return;
 const key=`migration-backup-v${migrationVersion(raw.version)}`,q=store.get(key);
 q.onsuccess=()=>{try{if(q.result===undefined)store.put(raw,key);}catch{store.transaction.abort();}};
}
function preserveLocalMigration(storage,raw){
 if(!raw)return;const parsed=JSON.parse(raw),world=parsed.current??parsed;
 if(world.version>=SAVE_VERSION)return;
 const key=STORAGE_KEY+`-migration-v${migrationVersion(world.version)}`;
 if(storage.getItem(key)===null)storage.setItem(key,raw);
}
function snapshotText(raw){
 if(raw===undefined)throw new Error('書き出せる保存が見つかりません。保存は変更していません。');
 // Validate a compatible copy, but export the original version and values.
 readCompatibleWorld(raw);
 const text=JSON.stringify(raw);
 if(new TextEncoder().encode(text).byteLength>MAX_SAVE_BYTES)throw new Error('保存ファイルは64MB以下のJSONを選んでください。');
 return text;
}

let generation = 0;
const staleError = () => new Error('別のタブで庭が変わりました。画面を更新して、もう一度確認してください。');
const noBackupError = () => new Error('復元できるリセット前の庭はありません。');
function resetResult(current, expectedWorldId, backup, restore, now=Date.now()) {
  if (typeof expectedWorldId !== 'string' || current.worldId !== expectedWorldId) throw staleError();
  if (restore && !backup) throw noBackupError();
  const next = restore ? readCompatibleWorld(backup,now) : createWorld(now);
  next.settings = {...next.settings,motion:current.settings.motion,careSound:current.settings.careSound};
  // A new identity is mandatory even for same-millisecond reset/restore cycles.
  const nonce = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${++generation}-${Math.random().toString(36).slice(2)}`;
  const newWorldId=`garden-reset-${nonce}`;
  if(restore)return prepareWorldReplacement(current,next,now,newWorldId);
  next.worldId = newWorldId;
  return validateWorld(next);
}
function replacementResult(current,expectedWorldId,replacement,now,{expectedRevision,expectedSnapshot}){
 if(typeof expectedWorldId!=='string'||current.worldId!==expectedWorldId)throw staleError();
 if(expectedRevision!==undefined&&current.revision!==expectedRevision)throw staleError();
 if(expectedSnapshot!==undefined&&JSON.stringify(current)!==expectedSnapshot)throw staleError();
 const nonce=globalThis.crypto?.randomUUID?.()||`${Date.now()}-${++generation}-${Math.random().toString(36).slice(2)}`;
 return prepareWorldReplacement(current,replacement,now,`garden-import-${nonce}`);
}
const closedError = () => new Error('この保存画面は閉じられました。');

export function saveErrorKind(error){
  const name=error?.name;
  if(name==='QuotaExceededError'||name==='NS_ERROR_DOM_QUOTA_REACHED'||error?.code===22||error?.code===1014)return 'full';
  if(name==='SecurityError'||name==='NotAllowedError'||name==='NoModificationAllowedError')return 'denied';
  if(['UnknownError','InvalidStateError','AbortError','NotReadableError'].includes(name))return 'blocked';
  return null;
}

// Older callers pass only worldId. Keep their last read revision per handle,
// not globally, so another tab's edit cannot silently replace what they saw.
export async function openGameStore(platform = globalThis, onStorage=()=>{}) {
  let seen,issue=null;
  const notify=state=>{try{onStorage(state);}catch{/* UI errors cannot alter a committed write. */}};
  const failed=err=>{
    const code=saveErrorKind(err);
    if(code&&code!==issue){issue=code;notify(code);}
    throw err;
  };
  // A successful read, export or no-op polling pass is not proof we can write.
  const committed=()=>{if(issue){issue=null;notify('recovered');}};
  const store=await openBackend(platform,committed);
  if(store.mode==='memory')notify(store.memoryReason||'temporary');
  const remember=world=>{
    seen={id:world.worldId,revision:world.revision};
    return world;
  };
  return {
    ...store,
    transact:fn=>store.transact(fn).then(remember,failed),
    resetWorld:id=>store.resetWorld(id).then(remember,failed),
    restoreResetBackup:id=>store.restoreResetBackup(id).then(remember,failed),
    replaceWorld(id,next,now,options={}){
      const expectedRevision=seen?.id===id?seen.revision:undefined;
      return store.replaceWorld(id,next,now,{expectedRevision,...options}).then(remember,failed);
    },
  };
}

/** One world has one backend: an IndexedDB failure must never silently open another world. */
async function openBackend(platform,committed) {
  const locks = platform.navigator?.locks;
  let storage, unavailable;
  try { storage = platform.localStorage; } catch (e) { unavailable=saveErrorKind(e)||'denied'; }
  let hasLocalSave = false;
  try { hasLocalSave = storage?.getItem(STORAGE_KEY) !== null && storage?.getItem(STORAGE_KEY) !== undefined; } catch (e) { storage = undefined;unavailable=saveErrorKind(e)||'denied'; }

  // A world created by the locked fallback stays there after a browser upgrade.
  // Never overwrite or ignore a possibly corrupt existing fallback world.
  if (hasLocalSave) {
    if (!locks || !storage) throw new Error('以前の保存を安全に開けません。このブラウザの保存機能を有効にして、もう一度開いてください。保存は変更していません。');
    return lockedLocalStore(storage, locks, committed);
  }
  if (platform.indexedDB) {
    let settled = false;
    const db = await new Promise((resolve, reject) => {
      let request;
      const fail = error => { if (!settled) { settled = true; reject(error); } };
      try { request = platform.indexedDB.open(DB_NAME, 1); }
      catch (error) { fail(error); return; }
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains('world')) request.result.createObjectStore('world');
      };
      request.onsuccess = () => {
        if (settled) { request.result.close(); return; }
        settled = true; resolve(request.result);
      };
      request.onerror = () => fail(request.error || new Error('保存を開けませんでした。'));
      request.onblocked = () => fail(new Error('ほかのタブで保存を更新しています。ほかのタブを閉じて再読み込みしてください。別の庭には切り替えていません。'));
    });
    let closed = false;
    db.onversionchange = () => { closed = true; db.close(); };
    function resetTransaction(expectedWorldId, restore = false) {
      if (closed) return Promise.reject(closedError());
      return new Promise((resolve, reject) => {
        let tx;
        try { tx = db.transaction('world', 'readwrite'); } catch (error) { reject(error); return; }
        const store = tx.objectStore('world'), request = store.get('current');
        let result, failure;
        const abort = error => { failure = error; tx.abort(); };
        request.onsuccess = () => {
          try {
            if (request.result === undefined) throw staleError();
            const current = readCompatibleWorld(request.result);
            preserveMigration(store,request.result);
            if (current.worldId !== expectedWorldId) throw staleError();
            if (restore) {
              const saved = store.get(BACKUP_KEY);
              saved.onsuccess = () => {
                try { result = resetResult(current, expectedWorldId, saved.result, true); store.put(result, 'current'); store.delete(BACKUP_KEY); }
                catch (error) { abort(error); }
              };
              saved.onerror = () => { failure = saved.error; };
            } else {
              result = resetResult(current, expectedWorldId, null, false);
              store.put(current, BACKUP_KEY); store.put(result, 'current');
            }
          } catch (error) { abort(error); }
        };
        request.onerror = () => { failure = request.error; };
        tx.oncomplete = () => {committed();resolve(result);};
        tx.onerror = tx.onabort = event => reject(failure || tx.error || event?.target?.error || new Error('保存を中止しました。今の庭は変更していません。'));
      });
    }
    return {
      mode: 'device',
      async exportSnapshot(){
        if(closed)throw closedError();
        return new Promise((resolve,reject)=>{
          const tx=db.transaction('world','readonly'),q=tx.objectStore('world').get('current');let text,failure;
          q.onsuccess=()=>{try{text=snapshotText(q.result);}catch(error){failure=error;tx.abort();}};
          q.onerror=()=>{failure=q.error;};
          tx.oncomplete=()=>resolve(text);
          tx.onerror=tx.onabort=()=>reject(failure||tx.error||new Error('保存を読み取れませんでした。保存は変更していません。'));
        });
      },
      async migrationBackup(version=11){if(closed)throw closedError();const key=`migration-backup-v${backupVersion(version)}`;return new Promise((resolve,reject)=>{const tx=db.transaction('world','readonly'),q=tx.objectStore('world').get(key);let result;q.onsuccess=()=>{result=q.result||null;};tx.oncomplete=()=>resolve(result);tx.onerror=tx.onabort=()=>reject(tx.error||new Error('バックアップを読み取れませんでした。'));});},
      async readImportBackup(){
        if(closed)throw closedError();
        return new Promise((resolve,reject)=>{
          const tx=db.transaction('world','readonly'),q=tx.objectStore('world').get(BEFORE_IMPORT_KEY);
          tx.oncomplete=()=>resolve(q.result??null);
          tx.onerror=tx.onabort=()=>reject(tx.error||new Error('読み込み前の庭を確認できませんでした。'));
        }).then(raw=>raw===null?null:readCompatibleWorld(raw));
      },
      replaceWorld(expectedWorldId,replacement,now=Date.now(),{guard=()=>true,...expected}={}){
        if(closed)return Promise.reject(closedError());
        return new Promise((resolve,reject)=>{
          let tx;try{tx=db.transaction('world','readwrite');}catch(error){reject(error);return;}
          const store=tx.objectStore('world'),request=store.get('current');let result,failure,wrote=false;
          request.onsuccess=()=>{try{
            const current=request.result===undefined?createWorld(now):readCompatibleWorld(request.result,now);
            if(!guard()){result=current;return;}
            if(request.result===undefined)throw staleError();
            result=replacementResult(current,expectedWorldId,replacement,now,expected);
            preserveMigration(store,request.result);
            // Both writes commit together. Keep the reset and migration copies separate.
            store.put(request.result,BEFORE_IMPORT_KEY);
            store.put(result,'current');wrote=true;
          }catch(error){failure=error;tx.abort();}};
          request.onerror=()=>{failure=request.error;};
          tx.oncomplete=()=>{if(wrote)committed();resolve(result);};
          tx.onerror=tx.onabort=event=>reject(failure||tx.error||event?.target?.error||new Error('保存を中止しました。今の庭は変更していません。'));
        });
      },
      resetWorld: expectedWorldId => resetTransaction(expectedWorldId),
      restoreResetBackup: expectedWorldId => resetTransaction(expectedWorldId, true),
      async hasResetBackup() {
        if (closed) throw closedError();
        return new Promise((resolve, reject) => {
          let tx;
          try { tx = db.transaction('world', 'readonly'); } catch (error) { reject(error); return; }
          const request = tx.objectStore('world').get(BACKUP_KEY); let found = false, failure;
          request.onsuccess = () => { try { if (request.result !== undefined) { readCompatibleWorld(request.result); found = true; } } catch (error) { failure = error; tx.abort(); } };
          tx.oncomplete = () => resolve(found);
          tx.onerror = tx.onabort = () => reject(failure || tx.error || new Error('バックアップを確認できませんでした。'));
        });
      },
      async transact(fn) {
        if (closed) throw closedError();
        return new Promise((resolve, reject) => {
          let tx;
          try { tx = db.transaction('world', 'readwrite'); } catch (error) { reject(error); return; }
          const store = tx.objectStore('world'), request = store.get('current');
          let result, failure, wrote=false;
          request.onsuccess = () => {
            try {
              const exists = request.result !== undefined;
              const current = exists ? readCompatibleWorld(request.result) : createWorld();
              const beforeWorldId = current.worldId, beforeRevision = current.revision, beforeTime = current.lastUpdated, beforeCareTime=current.careSchedule?.seenAt,beforeAway=JSON.stringify(current.away),beforeRules=JSON.stringify(current.careRules);
              result = validateWorld(fn(current,{created:!exists}));
              if(exists)preserveMigration(store,request.result);
              // Compare against the raw persisted schema, not the already-migrated object.
              if (!exists || request.result.version !== result.version || request.result.encounters?.version !== result.encounters?.version || result.worldId !== beforeWorldId || result.revision !== beforeRevision || result.lastUpdated !== beforeTime || result.careSchedule?.seenAt !== beforeCareTime || JSON.stringify(result.away)!==beforeAway || JSON.stringify(result.careRules)!==beforeRules) {store.put(result,'current');wrote=true;}
            } catch (error) { failure = error; tx.abort(); }
          };
          request.onerror = () => { failure = request.error; };
          tx.oncomplete = () => {if(wrote)committed();resolve(result);};
          tx.onerror = event => reject(failure || tx.error || event?.target?.error || new Error('保存できませんでした。'));
          tx.onabort = () => reject(failure || tx.error || new Error('保存を中止しました。'));
        });
      },
      close() { if (!closed) { closed = true; db.close(); } },
    };
  }
  if (locks && storage) {
    try { storage.setItem(`${STORAGE_KEY}-test`, '1'); storage.removeItem(`${STORAGE_KEY}-test`); }
    catch (e) { return memoryStore(saveErrorKind(e)||'blocked'); }
    return lockedLocalStore(storage, locks, committed);
  }
  return memoryStore(unavailable);
}

function decodeLocal(raw){
  // The locked fallback stores the current, reset and import copies in a
  // single atomic write. Existing single worlds and reset envelopes still read.
  if(raw.length>MAX_SAVE_BYTES*3+256)throw new Error('保存データが大きすぎます。');
  const parsed=JSON.parse(raw);
  if(parsed?.format===LOCAL_FORMAT){
    const fields=Object.hasOwn(parsed,'beforeImport')?4:3;
    if(Object.keys(parsed).length!==fields||!Object.hasOwn(parsed,'current')||!Object.hasOwn(parsed,'backup'))throw new Error('保存の項目が不正です。');
  }
  return parsed;
}
function localRecord(raw) {
  if (raw === null) return { current: createWorld(), backup: null, envelope: false };
  const parsed = decodeLocal(raw);
  if (parsed?.format === LOCAL_FORMAT) {
    return { current: readCompatibleWorld(parsed.current), backup: parsed.backup === null ? null : readCompatibleWorld(parsed.backup), beforeImport: parsed.beforeImport, envelope: true };
  }
  return { current: parseSave(raw), backup: null, envelope: false };
}
function encodeRecord(current, backup, beforeImport) { return JSON.stringify({ format: LOCAL_FORMAT, current: validateWorld(current), backup: backup === null ? null : validateWorld(backup), beforeImport }); }
function lockedLocalStore(storage, locks, committed) {
  let closed = false;
  const locked = fn => {
    if (closed) return Promise.reject(closedError());
    return locks.request(STORAGE_KEY, () => { if (closed) throw closedError(); return fn(); });
  };
  const reset = (expected, restore = false) => locked(() => {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) throw staleError();
    const { current, backup, beforeImport } = localRecord(raw);
    const result = resetResult(current, expected, backup, restore);
    preserveLocalMigration(storage,raw);
    // One key, one atomic storage operation: quota/security errors preserve both old values.
    storage.setItem(STORAGE_KEY, encodeRecord(result, restore ? null : current, beforeImport));committed();
    return result;
  });
  return {
    mode: 'locked-local',
    exportSnapshot:()=>locked(()=>{
      const raw=storage.getItem(STORAGE_KEY);
      if(raw===null)return snapshotText(undefined);
      const parsed=decodeLocal(raw);
      if(parsed?.format===LOCAL_FORMAT){
        return snapshotText(parsed.current);
      }
      if(new TextEncoder().encode(raw).byteLength>MAX_SAVE_BYTES)throw new Error('保存ファイルは64MB以下のJSONを選んでください。');
      snapshotText(parsed);return raw;
    }),
    migrationBackup:(version=11)=>locked(()=>{const raw=storage.getItem(STORAGE_KEY+`-migration-v${backupVersion(version)}`);return raw?(JSON.parse(raw).current??JSON.parse(raw)):null;}),
    readImportBackup:()=>locked(()=>{
      const {beforeImport}=localRecord(storage.getItem(STORAGE_KEY));
      return beforeImport===undefined?null:readCompatibleWorld(beforeImport);
    }),
    replaceWorld(expectedWorldId,replacement,now=Date.now(),{guard=()=>true,...expected}={}){
      return locked(()=>{
        const raw=storage.getItem(STORAGE_KEY),record=localRecord(raw);
        if(!guard())return record.current;
        if(raw===null)throw staleError();
        const result=replacementResult(record.current,expectedWorldId,replacement,now,expected);
        preserveLocalMigration(storage,raw);
        storage.setItem(STORAGE_KEY,encodeRecord(result,record.backup,record.current));committed();
        return result;
      });
    },
    resetWorld: expected => reset(expected),
    restoreResetBackup: expected => reset(expected, true),
    hasResetBackup: () => locked(() => localRecord(storage.getItem(STORAGE_KEY)).backup !== null),
    transact(fn) {
      return locked(() => {
        const raw = storage.getItem(STORAGE_KEY), record = localRecord(raw);
        const result = validateWorld(fn(record.current,{created:raw===null}));
        const encoded = record.envelope ? encodeRecord(result, record.backup, record.beforeImport) : serializeWorld(result);
        preserveLocalMigration(storage,raw);
        if (encoded !== raw){storage.setItem(STORAGE_KEY, encoded);committed();}
        return result;
      });
    },
    close() { closed = true; },
  };
}

function memoryStore(memoryReason='temporary') {
  let world = createWorld(), backup = null, beforeImport = null, closed = false, created = false;
  const reset = async (expected, restore = false) => {
    if (closed) throw closedError();
    const result = resetResult(world, expected, backup, restore);
    backup = restore ? null : structuredClone(world);
    world = result;
    return structuredClone(world);
  };
  return {
    mode: 'memory', memoryReason,
    async exportSnapshot(){if(closed)throw closedError();return snapshotText(world);},
    async migrationBackup(version=11){if(closed)throw closedError();backupVersion(version);return null;},
    async readImportBackup(){if(closed)throw closedError();return structuredClone(beforeImport);},
    async replaceWorld(expectedWorldId,replacement,now=Date.now(),{guard=()=>true,...expected}={}){
      if(closed)throw closedError();if(!guard())return structuredClone(world);
      const result=replacementResult(world,expectedWorldId,replacement,now,expected);
      beforeImport=structuredClone(world);world=result;return structuredClone(world);
    },
    resetWorld: expected => reset(expected),
    restoreResetBackup: expected => reset(expected, true),
    async hasResetBackup() { if (closed) throw closedError(); return backup !== null; },
    async transact(fn) {
      if (closed) throw closedError();
      const result = validateWorld(fn(structuredClone(world),{created:!created}));
      world = result;created=true;
      return structuredClone(world);
    },
    close() { closed = true; },
  };
}
