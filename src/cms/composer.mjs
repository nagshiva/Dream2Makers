// Trusted page templates supply the HTML. Editor values are plain text or validated links.
const escapeText = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const decodeText = value => value.replace(/&(amp|lt|gt|quot|#39|nbsp);/g,(_,c)=>({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'",nbsp:' '})[c]);
export function editorURL(value, media=false) {
  const url = String(value || '').trim();
  if (!url) return '';
  if (/[\s\\\u0000-\u001f]/.test(url) || url.startsWith('//')) throw Error('Use a website path or a full HTTPS URL.');
  if (url.startsWith('/') || /^https:\/\//i.test(url)) return url;
  if (!media && /^(#|\?|mailto:|tel:)/i.test(url)) return url;
  throw Error('Use a website path starting with / or a full HTTPS URL.');
}
const titleOf = html => decodeText((html.match(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/i)?.[1] || html.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i)?.[1] || 'Section').replace(/<br\s*\/?>/gi,' ').replace(/<[^>]+>/g,'').trim());
export function splitSections(html) {
  const list=[];
  let depth=0,start=0;
  for (const m of html.matchAll(/<\/?section\b[^>]*>/gi)) {
    if (m[0][1]!=='/') {
      if (depth++===0) start=m.index;
    } else if (--depth===0) list.push(html.slice(start,m.index+m[0].length));
  }
  if (depth!==0) throw Error('Unbalanced page sections.');
  return list;
}
export function editFragment(html, overrides={}) {
  const fields=[];
  const counts=new Map(),stack=[];
  const field=(kind,label,raw)=>{
    const original=decodeText(raw);
    const id=kind+':'+original;
    const n=counts.get(id)||0;
    counts.set(id,n+1);
    const key=JSON.stringify([kind,original,n]);
    const value=Object.hasOwn(overrides,key)?overrides[key]:original;
    fields.push({key,kind,label,value});
    return escapeText(kind==='link'||kind==='media'?editorURL(value,kind==='media'):value);
  };
  const empty=new Set(['img','br','input','hr','source','meta','link','track','area','wbr']);
  const out=html.replace(/<svg\b[\s\S]*?<\/svg>|<[^>]+>|[^<]+/gi,token=>{
    if (/^<svg\b/i.test(token)) return token;
    if (token.startsWith('</')) {stack.pop();return token;}
    if (token.startsWith('<')) {
      const tag=token.match(/^<([a-z0-9]+)/i)?.[1]?.toLowerCase();
      if (tag && !empty.has(tag) && !token.endsWith('/>')) stack.push(tag);
      return token.replace(/\s(href|src|srcset|poster|alt|aria-label|placeholder)="([^"]*)"/g,(_,name,raw)=>{
        const kind=name==='href'?'link':['src','srcset','poster'].includes(name)?'media':'text';
        const labels={href:'Link destination',src:'Media file',srcset:'Mobile artwork',poster:'Video poster',alt:'Image description','aria-label':'Accessible label',placeholder:'Placeholder'};
        return ' '+name+'="'+field(kind,labels[name],raw)+'"';
      });
    }
    const raw=token.trim();
    if (!raw||raw==='/') return token;
    const tag=stack.at(-1);
    const label=({h1:'Page heading',h2:'Section heading',h3:'Heading',a:'Link text',p:'Text',small:'Small print',button:'Button text',label:'Field label'})[tag]||'Text';
    return token.replace(raw,()=>field('text',label,raw));
  });
  return {html:out,fields};
}
export function customSection(block) {
  const e=escapeText;
  const kind=['paper','light-grey','dark'].includes(block.theme)?block.theme:'paper';
  const intro=block.eyebrow?'<p class="eyebrow"><span></span>'+e(block.eyebrow)+'</p>':'';
  const body=String(block.body||'').split(/\n\s*\n/).filter(Boolean).map(p=>'<p>'+e(p).replaceAll('\n','<br>')+'</p>').join('');
  const media=(block.media||[]).filter(m=>m.src).map(m=>'<figure>'+(m.type==='video'?'<video controls playsinline preload="metadata" aria-label="'+e(m.alt)+'" src="'+e(editorURL(m.src,true))+'"></video>':'<img loading="lazy" src="'+e(editorURL(m.src,true))+'" alt="'+e(m.alt)+'">')+(m.caption?'<figcaption>'+e(m.caption)+'</figcaption>':'')+'</figure>').join('');
  const links=(block.links||[]).filter(l=>l.label&&l.href).map(l=>'<a class="btn btn-solid" href="'+e(editorURL(l.href))+'">'+e(l.label)+'</a>').join('');
  return '<section class="section '+kind+' cms-block"><div class="wrap">'+intro+(block.title?'<h2>'+e(block.title)+'</h2>':'')+(body?'<div class="prose">'+body+'</div>':'')+(media?'<div class="gallery">'+media+'</div>':'')+(links?'<div class="actions">'+links+'</div>':'')+'</div></section>';
}
export function composePage(page, config={}, inspect=false) {
  const sections=splitSections(page.content);
  const built=sections.map((html,i)=>({id:(page.sectionKeys||[])[i]||'section-'+(i+1),label:titleOf(html),html}));
  const extra=(config.blocks||[]).map(b=>({id:b.id,label:b.title||b.type||'New block',html:customSection(b),custom:true}));
  const map=new Map([...built,...extra].map(b=>[b.id,b]));
  const ordered=[...new Set([...(config.order||[]),...map.keys()])].filter(id=>map.has(id));
  const blocks=ordered.map(id=>{
    const b=map.get(id),hidden=(config.hidden||[]).includes(id);
    const fragment=b.custom?{html:b.html,fields:[]}:editFragment(b.html,config.edits?.[id]);
    return {id,label:b.label,custom:!!b.custom,hidden,fields:fragment.fields,html:fragment.html};
  });
  const result={...page,title:config.title??page.title,description:config.description??page.description,content:blocks.filter(b=>!b.hidden).map(b=>b.html).join('')};
  if(inspect) result.blocks=blocks.map(({html,...b})=>b);
  return result;
}
