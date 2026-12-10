import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, extname, relative, sep } from 'node:path';
import { projectRoot, readRecord } from './cms-store.mjs';
const modules=['src/components/ui.mjs','src/pages.mjs','src/cms/composer.mjs','src/cms/model.mjs','src/cms/api.mjs','src/cms/hosted.mjs'];
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.gif':'image/gif','.avif':'image/avif','.mp4':'video/mp4','.webm':'video/webm','.vtt':'text/vtt'};
const assets={};
for(const folder of ['public','admin']){
 const root=join(projectRoot,folder);
 for(const f of readdirSync(root,{recursive:true,withFileTypes:true})){
  if(!f.isFile())continue;
  const file=join(f.parentPath,f.name),name=relative(root,file).split(sep).join('/');
  assets[(folder==='public'?'/':'/admin/')+name]={type:types[extname(file)]||'application/octet-stream',body:readFileSync(file).toString('base64')};
 }
}
const source=modules.map(name=>readFileSync(join(projectRoot,name),'utf8').replace(/^import .+?;\r?\n/gm,'').replace(/^export (?!default)/gm,'')).join('\n');
const server=join(projectRoot,'dist','server');mkdirSync(server,{recursive:true});
writeFileSync(join(server,'index.js'),'const ASSETS='+JSON.stringify(assets)+';\nconst INITIAL_STATE='+JSON.stringify(readRecord().state)+';\n'+source);
console.log('Built hosted site and owner editor.');
