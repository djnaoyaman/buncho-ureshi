import {cp, mkdir, mkdtemp, rm, symlink, writeFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';

const exec=promisify(execFile);
export const repository=fileURLToPath(new URL('../../',import.meta.url));
const scripts=fileURLToPath(new URL('./room-trail-checks/',import.meta.url));

// Test-only temporary worktree: reuse exact sources and verified build by
// reference; keep generated fixtures and screenshots out of the repository.
export async function prepareRoomTrailWorkspace(outputDirectory){
 const cwd=await mkdtemp(path.join(tmpdir(),'buncho-room-trail-'));
 try{
  for(const name of ['src','public','tests','fixtures','node_modules','dist','package.json'])
   await symlink(path.join(repository,name),path.join(cwd,name));
  await cp(scripts,cwd,{recursive:true});
  if(outputDirectory)await mkdir(outputDirectory,{recursive:true});
  return cwd;
 }catch(error){await rm(cwd,{recursive:true,force:true});throw error}
}
export async function runRoomTrailScript(cwd,script,args=[],env={},outputDirectory){
 try{
  const r=await exec(process.execPath,[...(script.endsWith('.test.mjs')?['--test']:[]),path.join(cwd,script),...args],{cwd,env:{...process.env,...env},maxBuffer:16*1024*1024,timeout:360000});
  if(outputDirectory)await writeFile(path.join(outputDirectory,'stdout.txt'),r.stdout+'\n'+r.stderr);
  return r.stdout;
 }catch(error){
  if(outputDirectory)await writeFile(path.join(outputDirectory,'stdout.txt'),String(error.stdout||'')+'\n'+String(error.stderr||''));
  throw error;
 }
}
export async function retainRoomTrailEvidence(cwd,outputDirectory){
 if(!outputDirectory)return;
 const {readdir}=await import('node:fs/promises');
 for(const e of await readdir(cwd,{withFileTypes:true})){
  if(e.isSymbolicLink())continue;
  if(e.isDirectory()&&/^(?:caption|hanging)-evidence$/.test(e.name))
   await cp(path.join(cwd,e.name),path.join(outputDirectory,e.name),{recursive:true});
  else if(e.isFile()&&/\.(?:png|json)$/.test(e.name)&&!['targets.json','hanging-48.json','world.json'].includes(e.name))
   await cp(path.join(cwd,e.name),path.join(outputDirectory,e.name));
 }
}
