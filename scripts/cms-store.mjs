import { existsSync, readFileSync, writeFileSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { currentPalette } from '../src/cms/model.mjs';
import { seed } from '../src/cms/seed.mjs';
export const projectRoot=fileURLToPath(new URL('../',import.meta.url));
const folder=join(projectRoot,'content');
const file=join(folder,'website.json');
const applicantsFile=join(folder,'applicants.json');
const enquiriesFile=join(folder,'enquiries.json');
const authFile=join(folder,'admin-auth.json');

function withLock(name,fn){
  mkdirSync(folder,{recursive:true});
  const lock=join(folder,'.'+name+'.lock');
  try {writeFileSync(lock,String(process.pid),{flag:'wx'});} catch {throw Error('Another save is running. Try again after it finishes.');}
  try {return fn();} finally {rmSync(lock,{force:true});}
}
function atomicWriteJson(target,data){
  mkdirSync(folder,{recursive:true});
  const tmp=target+'.tmp-'+randomUUID();
  try {
    writeFileSync(tmp,JSON.stringify(data,null,2)+'\n',{mode:0o600});
    renameSync(tmp,target);
  } finally {
    rmSync(tmp,{force:true});
  }
}

export function readRecord(){
  if (!existsSync(file)) return {revision:'initial',state:structuredClone(seed)};
  const record=JSON.parse(readFileSync(file,'utf8'));
  return {...record,state:currentPalette(record.state)};
}
export function saveRecord(state,expected) {
  return withLock('saving',()=>{
    const staged=join(folder,'.pending-'+randomUUID()+'.json');
    try {
      const old=readRecord();
      if(old.revision!==expected) throw Error('This site changed in another editor. Reload the panel before saving.');
      const record={revision:randomUUID(),state:currentPalette(state)};
      writeFileSync(staged,JSON.stringify(record,null,2)+'\n');
      const build=spawnSync(process.execPath,[join(projectRoot,'scripts/build.mjs')],{cwd:projectRoot,env:{...process.env,D2M_BUILD_RECORD:staged},encoding:'utf8'});
      if(build.status!==0) throw Error('Could not build the update. '+(build.stderr||'Check page settings.').split('\n').find(s=>s.startsWith('Error:')));
      try {renameSync(staged,file);} catch(e){
        spawnSync(process.execPath,[join(projectRoot,'scripts/build.mjs')],{cwd:projectRoot});
        throw e;
      }
      return record;
    } finally {rmSync(staged,{force:true});}
  });
}

export function readApplicants(){
  if(!existsSync(applicantsFile)) return [];
  try {
    const parsed=JSON.parse(readFileSync(applicantsFile,'utf8'));
    return Array.isArray(parsed)?parsed:[];
  } catch {
    return [];
  }
}
export function addApplicant(entry){
  return withLock('applicants',()=>{
    const list=readApplicants();
    list.unshift(entry);
    atomicWriteJson(applicantsFile,list);
    return entry;
  });
}
export function deleteApplicant(id){
  return withLock('applicants',()=>{
    const list=readApplicants();
    const next=list.filter(item=>item.id!==id);
    if(next.length===list.length) return false;
    atomicWriteJson(applicantsFile,next);
    return true;
  });
}

export function readEnquiries(){
  if(!existsSync(enquiriesFile)) return [];
  try {
    const parsed=JSON.parse(readFileSync(enquiriesFile,'utf8'));
    return Array.isArray(parsed)?parsed:[];
  } catch {
    return [];
  }
}
export function addEnquiry(entry){
  return withLock('enquiries',()=>{
    const list=readEnquiries();
    list.unshift(entry);
    atomicWriteJson(enquiriesFile,list);
    return entry;
  });
}
export function deleteEnquiry(id){
  return withLock('enquiries',()=>{
    const list=readEnquiries();
    const next=list.filter(item=>item.id!==id);
    if(next.length===list.length) return false;
    atomicWriteJson(enquiriesFile,next);
    return true;
  });
}

const envPasscode=()=>String(process.env.D2M_ADMIN_PASSCODE||'').trim();
export function adminAuthStatus(){
  const envManaged=envPasscode().length>0;
  const claimed=existsSync(authFile);
  return {envManaged,needsSetup:!envManaged&&!claimed};
}
function hashPassword(password,saltHex){
  return scryptSync(String(password),saltHex,64).toString('hex');
}
function safeEqualText(a,b){
  const ab=Buffer.from(String(a),'utf8'),bb=Buffer.from(String(b),'utf8');
  if(ab.length!==bb.length){timingSafeEqual(ab,ab);return false;}
  return timingSafeEqual(ab,bb);
}
export function claimAdminPassword(password){
  if(envPasscode()) throw Error('Admin passcode is managed via environment configuration.');
  const pw=String(password||'');
  if(pw.length<8||pw.length>200) throw Error('Choose a password between 8 and 200 characters.');
  mkdirSync(folder,{recursive:true});
  const salt=randomBytes(16).toString('hex');
  const hash=hashPassword(pw,salt);
  try {
    writeFileSync(authFile,JSON.stringify({salt,hash,createdAt:new Date().toISOString()},null,2)+'\n',{flag:'wx',mode:0o600});
  } catch {
    throw Error('Admin access has already been set up. Please sign in.');
  }
  return true;
}
export function verifyAdminPassword(password){
  const pw=String(password||'');
  if(!pw) return false;
  const configured=envPasscode();
  if(configured) return safeEqualText(pw,configured);
  if(!existsSync(authFile)) return false;
  try {
    const stored=JSON.parse(readFileSync(authFile,'utf8'));
    if(!stored?.salt||!stored?.hash) return false;
    const candidate=hashPassword(pw,stored.salt);
    return safeEqualText(candidate,stored.hash);
  } catch {
    return false;
  }
}
