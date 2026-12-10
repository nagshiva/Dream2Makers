import { currentPalette, siteModel } from './model.mjs';
export const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export const mediaTypes={png:'image/png',jpg:'image/jpeg',webp:'image/webp',gif:'image/gif',avif:'image/avif',mp4:'video/mp4',webm:'video/webm'};
export function fileFormat(bytes){
  const b=new Uint8Array(bytes,0,Math.min(bytes.byteLength,40));
  const at=(n,text)=>[...text].every((v,i)=>b[n+i]===v.charCodeAt(0));
  if(b[0]===137 && at(1,'PNG\r\n\x1a\n'))return 'png';
  if(b[0]===255 && b[1]===216 && b[2]===255)return 'jpg';
  if(at(0,'RIFF')&&at(8,'WEBP'))return 'webp';
  if(at(0,'GIF87a')||at(0,'GIF89a'))return 'gif';
  if(at(4,'ftyp')&&(at(8,'avif')||at(8,'avis')))return 'avif';
  if(at(4,'ftyp')&&['isom','iso2','mp41','mp42','M4V ','avc1','MSNV','dash'].some(x=>at(8,x)))return 'mp4';
  if(b[0]===26&&b[1]===69&&b[2]===223&&b[3]===163)return 'webm';
  throw Error('Choose a PNG, JPG, WebP, GIF, AVIF, MP4 or WebM file.');
}
async function limitedBody(req,max) {
  if(Number(req.headers.get('content-length')||0)>max)throw Error('File exceeds the upload limit.');
  if(!req.body)throw Error('Empty request.');
  const reader=req.body.getReader(),chunks=[];
  let size=0;
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;
    if(size>max){await reader.cancel();throw Error('File exceeds the upload limit.');}chunks.push(value);}
  const merged=new Uint8Array(size);let i=0;for(const part of chunks){merged.set(part,i);i+=part.byteLength;}return merged.buffer;
}
export async function adminAPI(req,store){
  const url=new URL(req.url),action=url.pathname.slice('/admin/api/'.length);
  try {
    if(req.method==='GET'&&action==='state')return json(await store.read());
    if(req.method!=='POST')return json({error:'Method unavailable.'},405);
    if(req.headers.get('Origin')!==url.origin||req.headers.get('X-D2M-Editor')!=='1')return json({error:'Open the editor in its own window.'},403);
    if(action==='upload'){
      const bytes=await limitedBody(req,32*1024*1024);
      const ext=fileFormat(bytes),id=crypto.randomUUID()+'.'+ext;
      await store.upload(id,bytes,mediaTypes[ext]);
      return json({src:'/uploads/'+id,name:(url.searchParams.get('name')||id).slice(0,150),type:mediaTypes[ext].startsWith('video/')?'video':'image',size:bytes.byteLength},201);
    }
    const body=JSON.parse(new TextDecoder().decode(await limitedBody(req,4*1024*1024)));
    if(!body.state||body.state.version!==1)throw Error('This editor could not read the site data.');
    body.state=currentPalette(body.state);
    const site=siteModel(body.state);
    if(action==='inspect'){
      if(body.path==='@global')return json(site.shared());
      if(!body.path)return json(site.index);
      const {blocks,title,description}=site.describe(body.path);
      return json({blocks,title,description});
    }
    if(action==='preview')return json({html:site.render(body.path||'/')});
    if(action==='save'){
      for(const {path} of site.index) site.render(path);
      const revision=await store.save(body.state,body.revision);
      return json({revision});
    }
    return json({error:'Unknown action.'},404);
  }catch(error){
    const message=error.message||'Could not complete the operation.';
    return json({error:message},/another editor|another save|conflict/i.test(message)?409:400);
  }
}
