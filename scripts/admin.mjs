import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { extname, join, relative, resolve, sep } from 'node:path';
import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { Readable } from 'node:stream';
import { projectRoot, readRecord, saveRecord, readApplicants, deleteApplicant, readEnquiries, deleteEnquiry } from './cms-store.mjs';
import { adminAPI, mediaTypes } from '../src/cms/api.mjs';
let key=randomBytes(32).toString('hex');
const session=randomBytes(32).toString('hex');
const dist=resolve(projectRoot,'dist'),admin=resolve(projectRoot,'admin');
const mime={...mediaTypes,html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',svg:'image/svg+xml',xml:'application/xml',txt:'text/plain; charset=utf-8'};
const mediaDir=join(projectRoot,'public','uploads');
const store={read:readRecord,save:(s,v)=>saveRecord(s,v).revision,listApplicants:readApplicants,removeApplicant:deleteApplicant,listEnquiries:readEnquiries,removeEnquiry:deleteEnquiry,upload(id,bytes){mkdirSync(mediaDir,{recursive:true});writeFileSync(join(mediaDir,id),new Uint8Array(bytes),{flag:'wx'});}};
const server=createServer(async (req,res)=>{
 try{
  const origin='http://127.0.0.1:'+server.address().port;
  if(req.headers.host!==new URL(origin).host){res.writeHead(403).end();return;}
  const url=new URL(req.url,origin);
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  if(url.pathname==='/admin/unlock'&&key&&url.searchParams.get('key')===key){
    key=null;
    res.writeHead(303,{'Set-Cookie':'d2m_admin='+session+'; HttpOnly; SameSite=Strict; Path=/admin/','Location':'/admin/','Cache-Control':'no-store'}).end();return;
  }
  const privatePath=url.pathname==='/admin'||url.pathname.startsWith('/admin/');
  if(privatePath&&!req.headers.cookie?.split(/;\s*/).includes('d2m_admin='+session)){
    res.writeHead(403,{'Content-Type':'text/plain'}).end('Open Open-Admin.cmd in the Dream2Makers project folder to start an owner session.');return;
  }
  if(url.pathname.startsWith('/admin/api/')){
    const options={method:req.method,headers:req.headers};
    if(req.method!=='GET'&&req.method!=='HEAD'){options.body=Readable.toWeb(req);options.duplex='half';}
    const response=await adminAPI(new Request(url,options),store);
    res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;
  }
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return;}
  if(url.pathname==='/admin'){res.writeHead(302,{Location:'/admin/'}).end();return;}
  let base=privatePath?admin:dist, name=decodeURIComponent(url.pathname.slice(privatePath?7:1));
  if(url.pathname.startsWith('/uploads/')){base=mediaDir;name=url.pathname.slice(9);}
  if(name.includes('\\')||name.includes('\0')){res.writeHead(400).end();return;}
  let path=resolve(base,name||'.');
  if(path!==base&&!path.startsWith(base+sep)){res.writeHead(403).end();return;}
  const workerPath=relative(join(dist,'server'),path);
  if(base===dist&&workerPath!=='..'&&!workerPath.startsWith('..'+sep)){res.writeHead(404).end();return;}
  if(existsSync(path)&&statSync(path).isDirectory())path=join(path,'index.html');
  if(!existsSync(path)||!statSync(path).isFile()){res.writeHead(404).end('Page unavailable');return;}
  const size=statSync(path).size;
  res.writeHead(200,{'Content-Type':mime[extname(path).slice(1)]||'application/octet-stream','Content-Length':size,'Cache-Control':'no-store'});
  if(req.method==='HEAD')res.end();else createReadStream(path).on('error',()=>res.destroy()).pipe(res);
 }catch{if(!res.headersSent)res.writeHead(400);res.end();}
});
server.listen(Number(process.env.D2M_ADMIN_PORT||0),'127.0.0.1',()=>{
  const url='http://127.0.0.1:'+server.address().port+'/admin/unlock?key='+key;
  console.log('Dream2Makers site editor. Keep this window open while editing.\n'+url);
  if(process.argv.includes('--open')&&process.platform==='win32'){
    const proc=spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{detached:true,stdio:'ignore',windowsHide:true});proc.unref();
  }
});
