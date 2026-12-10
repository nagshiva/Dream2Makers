import { existsSync, readFileSync, writeFileSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { currentPalette } from '../src/cms/model.mjs';
import { seed } from '../src/cms/seed.mjs';
export const projectRoot=fileURLToPath(new URL('../',import.meta.url));
const folder=join(projectRoot,'content');
const file=join(folder,'website.json');
export function readRecord(){
  if (!existsSync(file)) return {revision:'initial',state:structuredClone(seed)};
  const record=JSON.parse(readFileSync(file,'utf8'));
  return {...record,state:currentPalette(record.state)};
}
export function saveRecord(state,expected) {
  mkdirSync(folder,{recursive:true});
  const lock=join(folder,'.saving');
  try {writeFileSync(lock,String(process.pid),{flag:'wx'});} catch {throw Error('Another save is running. Try again after it finishes.');}
  const staged=join(folder,'.pending-'+randomUUID()+'.json');
  try {
    const old=readRecord();
    if(old.revision!==expected) throw Error('This site changed in another editor. Reload the panel before saving.');
    const record={revision:randomUUID(),state};
    writeFileSync(staged,JSON.stringify(record,null,2)+'\n');
    const build=spawnSync(process.execPath,[join(projectRoot,'scripts/build.mjs')],{cwd:projectRoot,env:{...process.env,D2M_BUILD_RECORD:staged},encoding:'utf8'});
    if(build.status!==0) throw Error('Could not build the update. '+(build.stderr||'Check page settings.').split('\n').find(s=>s.startsWith('Error:')));
    try {renameSync(staged,file);} catch(e){
      spawnSync(process.execPath,[join(projectRoot,'scripts/build.mjs')],{cwd:projectRoot});
      throw e;
    }
    return record;
  } finally {rmSync(staged,{force:true});rmSync(lock,{force:true});}
}
