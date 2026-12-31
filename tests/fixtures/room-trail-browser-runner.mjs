import {expect} from '@playwright/test';
import {rm,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {prepareRoomTrailWorkspace,runRoomTrailScript,retainRoomTrailEvidence} from './room-trail-runner.mjs';

export function reviewedRoomTrail(name,script,args=(project)=>[project],{world=false,scenarioEnv=()=>({})}={}){
 // Register with test(...reviewedRoomTrail(...)) in the actual spec so
 // Playwright file selection and sharding retain every case.
 return [name,async({},info)=>{
  info.setTimeout(420000);
  const project=info.project.name;
  expect(['chrome','webkit']).toContain(project);
  const output=info.outputPath('room-trail');
  const cwd=await prepareRoomTrailWorkspace(output);
  try{
   if(world){
    const data=await runRoomTrailScript(cwd,'synthetic-world.mjs');
    await writeFile(path.join(cwd,'world.json'),JSON.stringify(JSON.parse(data)));
   }
   await runRoomTrailScript(cwd,script,args(project),{ENGINE:project,BROWSER:project,...scenarioEnv(project)},output);
  }finally{
   try{await retainRoomTrailEvidence(cwd,output)}
   finally{await rm(cwd,{recursive:true,force:true})}
  }
 }];
}
