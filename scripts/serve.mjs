import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync, watch } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../',import.meta.url));
const dist = resolve(root,'dist');
const production = process.argv.includes('--production');
const build = () => spawnSync(process.execPath,[join(root,'scripts','build.mjs')],{stdio:'inherit'}).status === 0;
if ((!production || !existsSync(join(dist,'index.html'))) && !build()) process.exit(1);
if (!production) {
  let timer;
  for (const dir of ['src','public']) watch(join(root,dir),{recursive:true},()=>{
    clearTimeout(timer);
    timer=setTimeout(build,200);
  });
}
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.xml':'application/xml','.txt':'text/plain; charset=utf-8','.mp4':'video/mp4','.webm':'video/webm','.vtt':'text/vtt','.woff2':'font/woff2'};
const server=createServer((req,res)=>{
  if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405,{Allow:'GET, HEAD'}).end(); return; }
  let url,pathname;
  try { url=new URL(req.url,'http://localhost'); pathname=decodeURIComponent(url.pathname); } catch {res.writeHead(400).end();return;}
  if (pathname.includes('\\')||pathname.includes('\0')) {res.writeHead(400).end();return;}
  let file=resolve(dist,'.'+pathname);
  if (file!==dist && !file.startsWith(dist+sep)) {res.writeHead(403).end();return;}
  const workerPath=relative(join(dist,'server'),file);
  if (workerPath!=='..'&&!workerPath.startsWith('..'+sep)) {res.writeHead(404).end();return;}
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!pathname.endsWith('/')) {res.writeHead(308,{Location:url.pathname+'/'+url.search}).end();return;}
    file=join(file,'index.html');
  }
  const ok=existsSync(file) && statSync(file).isFile();
  if (!ok) file=join(dist,'404.html');
  res.writeHead(ok?200:404,{'Content-Type':mime[extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'});
  if (req.method==='HEAD') res.end();
  else createReadStream(file).on('error',()=>res.destroy()).pipe(res);
});
const port=Number(process.env.PORT || 4173);
server.listen(port,'127.0.0.1',()=>console.log('Dream2Makers: http://127.0.0.1:'+server.address().port+'/'));
