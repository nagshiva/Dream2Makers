// The build embeds the public assets, editor assets and first-deployment content.
const recordKey='cms/website.json';
function storage(bucket) {
  return {
    async read(){const obj=await bucket.get(recordKey);return obj?{revision:obj.etag,state:currentPalette(await obj.json())}:{revision:'initial',state:INITIAL_STATE};},
    async save(state,revision){
      const onlyIf=revision==='initial'?{etagDoesNotMatch:'*'}:{etagMatches:revision};
      const result=await bucket.put(recordKey,JSON.stringify(state),{onlyIf,httpMetadata:{contentType:'application/json'}});
      if(!result)throw Error('This site changed in another editor. Reload before applying changes.');
      return result.etag;
    },
    async upload(id,bytes,type){await bucket.put('media/'+id,bytes,{httpMetadata:{contentType:type}});}
  };
}
const baseHeaders={'X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'};
const response=(value,type,status=200,extra={})=>new Response(value,{status,headers:{...baseHeaders,'Content-Type':type,...extra}});
function bundled(path,req){
  const item=ASSETS[path];
  if(!item)return response('Not found','text/plain',404);
  const bytes=req.method==='HEAD'?null:Uint8Array.from(atob(item.body),s=>s.charCodeAt(0));
  return response(bytes,item.type,200,{'Cache-Control':path.startsWith('/admin/')?'no-store':'public, max-age=300'});
}
export default {
 async fetch(req,env){
  const url=new URL(req.url),path=url.pathname;
  const admin=path==='/admin'||path.startsWith('/admin/');
  try {
    if(admin){
      const id=req.headers.get('oai-authenticated-user-id');
      const email=req.headers.get('oai-authenticated-user-email')||'';
      if(!id||!env.D2M_ADMIN_EMAIL||email.toLowerCase()!==env.D2M_ADMIN_EMAIL.toLowerCase()){
        if(!id&&(path==='/admin'||path==='/admin/'))return response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="color-scheme" content="dark"><style>body{background:#080808;color:#f7f7f7;font-family:Arial,sans-serif}a{color:#ff8738}</style><title>Dream2Makers site editor</title><main><h1>Dream2Makers site editor</h1><a target="_top" href="/signin-with-chatgpt?return_to=%2Fadmin%2F">Sign in with the owner account</a></main></html>','text/html; charset=utf-8',401,{'Cache-Control':'no-store'});
        return json({error:'The site owner account is required.'},403);
      }
      if(path.startsWith('/admin/api/'))return adminAPI(req,storage(env.BUCKET));
      if(path==='/admin')return Response.redirect(url.origin+'/admin/',302);
      if(!['HEAD','GET'].includes(req.method))return json({error:'Method unavailable.'},405);
      return bundled(path==='/admin/'?'/admin/index.html':path,req);
    }
    if(!['HEAD','GET'].includes(req.method))return response('Method unavailable','text/plain',405);
    if(path.startsWith('/uploads/')){
      if(!/^\/uploads\/[a-f0-9-]+\.(png|jpg|webp|gif|avif|mp4|webm)$/.test(path))return response('Not found','text/plain',404);
      const obj=await env.BUCKET.get('media/'+path.slice(9),{range:req.headers});
      if(obj){const headers=new Headers(baseHeaders);obj.writeHttpMetadata(headers);headers.set('Accept-Ranges','bytes');headers.set('ETag',obj.httpEtag);headers.set('Cache-Control','public, max-age=31536000, immutable');
        const partial=obj.range&&typeof obj.range.offset==='number'&&typeof obj.range.length==='number';
        if(partial)headers.set('Content-Range','bytes '+obj.range.offset+'-'+(obj.range.offset+obj.range.length-1)+'/'+obj.size);
        headers.set('Content-Length',String(partial?obj.range.length:obj.size));
        return new Response(req.method==='HEAD'?null:obj.body,{status:partial?206:200,headers});
      }
    }
    if(Object.hasOwn(ASSETS,path))return bundled(path,req);
    const {state}=await storage(env.BUCKET).read();
    const site=siteModel(state),origin=state.data.company.publicOrigin||url.origin;
    if(path==='/sitemap.xml')return response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+site.index.filter(p=>p.path!=='/404.html').map(p=>'<url><loc>'+escapeText(origin+p.path)+'</loc></url>').join('')+'</urlset>','application/xml');
    if(path==='/robots.txt')return response('User-agent: *\n'+(state.data.company.publicOrigin?'Allow: /\nDisallow: /admin/':'Disallow: /')+'\nSitemap: '+origin+'/sitemap.xml\n','text/plain');
    const route=path.replace(/index\.html$/,'');
    if(!route.endsWith('/')&&site.index.some(p=>p.path===route+'/'))return Response.redirect(url.origin+route+'/'+url.search,308);
    const ok=route!=='/404.html'&&site.index.some(p=>p.path===route);
    return response(req.method==='HEAD'?null:site.render(ok?route:'/404.html'),'text/html; charset=utf-8',ok?200:404,{'Cache-Control':'no-cache'});
  }catch{return response('The website is temporarily unavailable.','text/plain',503,{'Cache-Control':'no-store'});}
 }
};
