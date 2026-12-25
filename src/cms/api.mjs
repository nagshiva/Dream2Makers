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
const trustedOrigins = new Set([
  'https://www.dream2makers.com',
  'https://dream2makers.com',
  'https://admin.dream2makers.com'
]);
export function sameHostOrigin(req,url){
  const origin=req.headers.get('Origin');
  if(!origin) return false;
  try {
    const parsed=new URL(origin);
    const forwardedHost=(req.headers.get('X-Forwarded-Host')||'').split(',')[0].trim();
    const host=forwardedHost||req.headers.get('Host')||url.host;
    return parsed.host===host||origin===url.origin||trustedOrigins.has(parsed.origin);
  } catch {
    return false;
  }
}
export function validateApplication(payload,jobs=[]){
  const jobSlug=String(payload?.jobSlug||'').trim();
  const job=(jobs||[]).find(j=>j.published&&j.slug===jobSlug);
  if(!job) throw Error('This job posting is no longer accepting applications.');
  const name=String(payload?.name||'').trim().replace(/[\u0000-\u001f\u007f]/g,' ');
  const email=String(payload?.email||'').trim().toLowerCase();
  const phone=String(payload?.phone||'').trim().replace(/[\u0000-\u001f\u007f]/g,' ');
  const portfolioUrl=String(payload?.portfolioUrl||'').trim();
  const message=String(payload?.message||'').trim().replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'');
  if(!name||name.length>150) throw Error('Please enter your full name (up to 150 characters).');
  if(!email||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Error('Please enter a valid email address.');
  if(phone.length>40) throw Error('Phone number must be 40 characters or fewer.');
  if(portfolioUrl){
    if(portfolioUrl.length>500) throw Error('Portfolio or resume URL is too long.');
    let parsedUrl;
    try { parsedUrl=new URL(portfolioUrl); } catch { throw Error('Enter a valid http:// or https:// URL.'); }
    if(!['https:','http:'].includes(parsedUrl.protocol)) throw Error('Enter a valid http:// or https:// URL.');
  }
  if(!message||message.length>8000) throw Error('Please include a short cover note (up to 8,000 characters).');
  return {
    id:crypto.randomUUID(),
    jobSlug:job.slug,
    jobTitle:String(job.title||job.slug).slice(0,200),
    name,
    email,
    phone,
    portfolioUrl,
    message,
    submittedAt:new Date().toISOString()
  };
}
function csvCell(value){
  let s=String(value??'');
  if(/^[=+\-@\t\r]/.test(s)) s="'"+s;
  return '"'+s.replaceAll('"','""')+'"';
}
export function applicantsToCsv(rows){
  const header=['Application ID','Job Slug','Job Title','Applicant Name','Email','Phone','Portfolio / Resume URL','Message','Submitted At'];
  const lines=[header.map(csvCell).join(',')];
  for(const r of rows){
    lines.push([r.id,r.jobSlug,r.jobTitle,r.name,r.email,r.phone,r.portfolioUrl,r.message,r.submittedAt].map(csvCell).join(','));
  }
  return '\uFEFF'+lines.join('\r\n')+'\r\n';
}
function csvFilename(jobSlug){
  const safe=jobSlug&&/^[a-z0-9-]+$/.test(jobSlug)?jobSlug:'all-jobs';
  return 'dream2makers-applicants-'+safe+'.csv';
}
export function validateEnquiry(payload,categories=[]){
  const name=String(payload?.name||'').trim().replace(/[\u0000-\u001f\u007f]/g,' ');
  const email=String(payload?.email||'').trim().toLowerCase();
  const organisation=String(payload?.organisation||'').trim().replace(/[\u0000-\u001f\u007f]/g,' ');
  const rawType=String(payload?.type||'').trim();
  const message=String(payload?.message||'').trim().replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'');
  const match=(categories||[]).find(c=>c[0]===rawType);
  const type=match?match[0]:(categories?.[0]?.[0]||'general');
  const typeLabel=match?match[1]:(rawType||'General Enquiry');
  if(!name||name.length>150) throw Error('Please enter your name (up to 150 characters).');
  if(!email||email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Error('Please enter a valid email address.');
  if(organisation.length>200) throw Error('Organisation name must be 200 characters or fewer.');
  if(!message||message.length>10000) throw Error('Please enter your message (up to 10,000 characters).');
  return {
    id:crypto.randomUUID(),
    type:String(type).slice(0,80),
    typeLabel:String(typeLabel).slice(0,120),
    name,
    email,
    organisation,
    message,
    submittedAt:new Date().toISOString()
  };
}
export function enquiriesToCsv(rows){
  const header=['Enquiry ID','Type','Name','Email','Organisation','Message','Submitted At'];
  const lines=[header.map(csvCell).join(',')];
  for(const r of rows){
    lines.push([r.id,r.typeLabel||r.type,r.name,r.email,r.organisation,r.message,r.submittedAt].map(csvCell).join(','));
  }
  return '\uFEFF'+lines.join('\r\n')+'\r\n';
}
export async function adminAPI(req,store){
  const url=new URL(req.url),action=url.pathname.slice('/admin/api/'.length);
  try {
    if(req.method==='GET'&&action==='state')return json(await store.read());
    if(req.method==='GET'&&action==='applicants'){
      const job=(url.searchParams.get('job')||'').trim();
      const all=store.listApplicants?await store.listApplicants():[];
      const filtered=job&&job!=='all'?all.filter(a=>a.jobSlug===job):all;
      return json({applicants:filtered,total:all.length});
    }
    if(req.method==='GET'&&action==='applicants.csv'){
      const job=(url.searchParams.get('job')||'').trim();
      const all=store.listApplicants?await store.listApplicants():[];
      const filtered=job&&job!=='all'?all.filter(a=>a.jobSlug===job):all;
      const csv=applicantsToCsv(filtered);
      return new Response(csv,{status:200,headers:{
        'Content-Type':'text/csv; charset=utf-8',
        'Content-Disposition':'attachment; filename="'+csvFilename(job)+'"',
        'Cache-Control':'no-store',
        'X-Content-Type-Options':'nosniff'
      }});
    }
    if(req.method==='GET'&&action==='enquiries'){
      const type=(url.searchParams.get('type')||'').trim();
      const all=store.listEnquiries?await store.listEnquiries():[];
      const filtered=type&&type!=='all'?all.filter(e=>e.type===type):all;
      return json({enquiries:filtered,total:all.length});
    }
    if(req.method==='GET'&&action==='enquiries.csv'){
      const type=(url.searchParams.get('type')||'').trim();
      const all=store.listEnquiries?await store.listEnquiries():[];
      const filtered=type&&type!=='all'?all.filter(e=>e.type===type):all;
      const safe=type&&/^[a-z0-9-]+$/.test(type)?type:'all';
      return new Response(enquiriesToCsv(filtered),{status:200,headers:{
        'Content-Type':'text/csv; charset=utf-8',
        'Content-Disposition':'attachment; filename="dream2makers-enquiries-'+safe+'.csv"',
        'Cache-Control':'no-store',
        'X-Content-Type-Options':'nosniff'
      }});
    }
    if(req.method!=='POST')return json({error:'Method unavailable.'},405);
    if(!sameHostOrigin(req,url)||req.headers.get('X-D2M-Editor')!=='1')return json({error:'Open the editor in its own window.'},403);
    if(action==='upload'){
      const bytes=await limitedBody(req,32*1024*1024);
      const ext=fileFormat(bytes),id=crypto.randomUUID()+'.'+ext;
      await store.upload(id,bytes,mediaTypes[ext]);
      return json({src:'/uploads/'+id,name:(url.searchParams.get('name')||id).slice(0,150),type:mediaTypes[ext].startsWith('video/')?'video':'image',size:bytes.byteLength},201);
    }
    const body=JSON.parse(new TextDecoder().decode(await limitedBody(req,4*1024*1024)));
    if(action==='applicants/delete'){
      const id=String(body?.id||'').trim();
      if(!id||!store.removeApplicant)throw Error('Invalid applicant.');
      await store.removeApplicant(id);
      return json({ok:true});
    }
    if(action==='enquiries/delete'){
      const id=String(body?.id||'').trim();
      if(!id||!store.removeEnquiry)throw Error('Invalid enquiry.');
      await store.removeEnquiry(id);
      return json({ok:true});
    }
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
