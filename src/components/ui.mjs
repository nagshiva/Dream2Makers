export const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
export const paragraphs = list => list.map(s => `<p>${esc(s)}</p>`).join('');
const paths = {
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>', diagonal:'<path d="M6 18 18 6M7 6h11v11"/>',
  down:'<path d="M12 4v15m-6-6 6 6 6-6"/>', chevron:'<path d="m9 5 7 7-7 7"/>',
  menu:'<path d="M3 7h18M3 12h18M3 17h18"/>', close:'<path d="m5 5 14 14M19 5 5 19"/>',
  headset:'<path d="M5.5 6h13l1.9 2.3 1 7.9a2 2 0 0 1-2 2.3h-3l-2.3-3h-4.2l-2.3 3h-3a2 2 0 0 1-2-2.3l1-7.9L5.5 6Z"/><path d="M6 10h4m4 0h4"/>',
  game:'<path d="M7 7h10c2 0 3 1.7 3.5 4l1 5a2.5 2.5 0 0 1-4.2 2.2L14 15h-4l-3.3 3.2A2.5 2.5 0 0 1 2.5 16l1-5C4 8.7 5 7 7 7Z"/><path d="M6 11h4m-2-2v4m7-2h.01m3 2h.01"/>',
  flask:'<path d="M9 3h6m-5 0v7L4 19a1.4 1.4 0 0 0 1.2 2h13.6a1.4 1.4 0 0 0 1.2-2l-6-9V3M7 15h10"/>',
  layers:'<path d="m12 3 10 5-10 5L2 8l10-5Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',
  book:'<path d="M3 4c4-1 6 0 9 2 3-2 5-3 9-2v14c-4-1-6 0-9 2-3-2-5-3-9-2V4Zm9 2v14"/>',
  briefcase:'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M8 7V4h8v3M2 12c6 4 14 4 20 0m-10 0v3"/>',
  people:'<circle cx="9" cy="7" r="3"/><path d="M2 21v-2a7 7 0 0 1 14 0v2m0-17a3 3 0 0 1 0 6m2 4a5 5 0 0 1 4 5v2"/>',
  code:'<path d="m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16"/>',
  mail:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
  instagram:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>',
  linkedin:'<path fill="currentColor" stroke="none" d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.17 8.22C14.37 8.22 13.48 9.21 13.02 9.95V8.5H9.65C9.7 9.45 9.65 19.5 9.65 19.5H13.02V13.36C13.02 13.02 13.05 12.69 13.15 12.45C13.42 11.78 14.03 11.09 15.07 11.09C16.41 11.09 17.07 12.11 17.07 13.61V19.5H20.44V13.02Z"/>',
  youtube:'<path fill="currentColor" stroke="none" d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.78 12 4.78 12 4.78s-5.93 0-7.64.46a2.75 2.75 0 0 0-1.94 1.95C2 8.9 2 12 2 12s0 3.1.42 4.81a2.75 2.75 0 0 0 1.94 1.95c1.71.46 7.64.46 7.64.46s5.93 0 7.64-.46a2.75 2.75 0 0 0 1.94-1.95C22 15.1 22 12 22 12s0-3.1-.42-4.81ZM10 15.15V8.85L15.45 12 10 15.15Z"/>',
  x:'<path fill="currentColor" stroke="none" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117l11.966 15.644Z"/>',
  cross:'<path d="M12 5v14m-7-7h14"/>'
};
export const icon = (name,size=18) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${paths[name]||paths.arrow}</svg>`;
export const eyebrow = text => `<p class="eyebrow"><span></span>${esc(text)}</p>`;
export const button = (label,href,style='solid',arrow='arrow') => `<a class="btn btn-${style}" href="${esc(href)}">${esc(label)}${icon(arrow,17)}</a>`;
export const textLink = (label,href) => `<a class="text-link" href="${esc(href)}">${esc(label)}${icon('diagonal',15)}</a>`;
export function createUI(data, settings) {
const { company,navigation,divisions,contact }=data;
const logoQualifier = String(company.qualifier || 'Interactive').replace(/\s*(?:pvt\.?\s*ltd\.?|private\s+limited)\.?\s*$/i, '').trim() || 'Interactive';
const brand = () => `<a class="brand" href="/" aria-label="${esc(company.name)} home">${company.logo?`<img src="${esc(company.logo)}" alt="${esc(company.name)}">`:`<span class="brand-type">${esc(company.name).replace("2","<span>2</span>")}</span><small>${esc(logoQualifier)}</small>`}</a>`;
function header(path) {
  const items = navigation.map(([label,url])=>{
    const active = url==='/'?path==='/':path.startsWith(url);
    return `<a href="${esc(url)}" ${active?`class="active" aria-current="${path===url?'page':'location'}"`:''}>${esc(label)}${url==='/contact/'?icon('diagonal',14):''}</a>`;
  }).join('');
  return `<a class="skip-link" href="#main">Skip to content</a><header class="header"><div class="wrap nav-wrap">${brand()}<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="navigation" aria-label="Open navigation">${icon('menu',23)}${icon('close',23)}</button><nav id="navigation" class="nav" aria-label="Main navigation">${items}</nav></div></header>`;
}
function footer() {
 const renderLink = ([label,url]) => {
   const ext = /^https:\/\//i.test(url);
   return `<a href="${esc(url)}"${ext?' target="_blank" rel="noopener noreferrer"':''}>${esc(label)}</a>`;
 };
 const links = (rows) => rows.map(renderLink).join('');
 const socialIconName = (label) => {
   const k = String(label||'').trim().toLowerCase();
   if (k.includes('insta')) return 'instagram';
   if (k.includes('linked')) return 'linkedin';
   if (k.includes('you')) return 'youtube';
   if (k === 'x' || k.includes('twit')) return 'x';
   return 'diagonal';
 };
 const socialRow = (includeEmail=true, cls='footer-social') => {
   const socials = Object.entries(contact.social).filter(([,url])=>url);
   const email = includeEmail ? (contact.emails.general || contact.emails.business || contact.emails.careers || '') : '';
   if (!socials.length && !email) return '';
   return `<div class="${esc(cls)}" aria-label="Social media and email">${socials.map(([label,url])=>`<a class="social-btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(label)}" title="${esc(label)}">${icon(socialIconName(label),18)}</a>`).join('')}${email?`<a class="social-btn" href="mailto:${esc(email)}" aria-label="Email ${esc(email)}" title="${esc(email)}">${icon('mail',18)}</a>`:''}</div>`;
 };
 const email = contact.emails.general || contact.emails.business || contact.emails.careers || '';
 const iconRow = socialRow(true, 'footer-social');
 const footerBrand = `<a class="brand footer-brand" href="/" aria-label="${esc(company.name)} home">${company.logo?`<img src="${esc(company.logo)}" alt="${esc(company.name)}">`:`<span class="brand-type">${esc(company.name).replace("2","<span>2</span>")}</span><small>${esc(logoQualifier)}</small>`}</a>`;
 const exploreRows = navigation.filter(([label])=>!['Home','Contact'].includes(label));
 return `<footer class="footer"><div class="wrap"><div class="footer-grid"><div class="footer-brand-col">${footerBrand}<p class="footer-tag">${esc(company.tagline)}</p><p class="footer-summary">Engineering immersive simulations, interactive worlds, and experimental software—crafted to turn bold ideas into lasting impact.</p>${iconRow}</div><div class="footer-col"><h2>Studio</h2>${links(exploreRows)}</div><div class="footer-col"><h2>Divisions</h2>${links(divisions.map(d=>[d.name,'/divisions/'+d.slug+'/']))}</div><div class="footer-col"><h2>Get in Touch</h2>${links([['Start a Conversation','/contact/'],['Partner With Us','/contact/?type=partnerships'],['Explore Open Roles','/careers/']])}${email?`<a class="footer-mail" href="mailto:${esc(email)}">${esc(email)}</a>`:''}</div></div><div class="foot-base"><div class="foot-copy"><span>© ${new Date().getUTCFullYear()} ${esc(company.legalName)}. All rights reserved.</span><span class="foot-credit">Engineered by <a href="https://www.speedopus.com" target="_blank" rel="noopener noreferrer">SpeedOpus Global</a></span></div><div class="foot-legal">${links([['Privacy Policy','/privacy/'],['Terms of Use','/terms/']])}</div></div></div></footer>`;
}
function crumbs(trail) {
 return `<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a>${trail.map(([label,href])=>`<span aria-hidden="true">/</span>${href?`<a href="${esc(href)}">${esc(label)}</a>`:`<span aria-current="page">${esc(label)}</span>`}`).join('')}</nav>`;
}
function pageHero({trail,kicker,title,body=[],image,alt='',caption='',actions=''}) {
 return `<section class="inner-hero"><div class="wrap">${crumbs(trail)}<div class="inner-split ${image?'has-art':''}"><div>${eyebrow(kicker)}<h1>${esc(title)}</h1><div class="lead">${paragraphs(body)}</div>${actions?`<div class="actions">${actions}</div>`:''}</div>${image?`<figure class="inner-art"><img src="${esc(image)}" alt="${esc(alt)}" fetchpriority="high">${caption?`<figcaption>${esc(caption)}</figcaption>`:''}</figure>`:''}</div></div></section>`;
}
function divisionCard(d) {
 return `<a class="division-card" href="/divisions/${esc(d.slug)}/"><div class="card-art"><img src="${esc(d.image)}" alt="${esc(d.alt)}" width="764" height="508" loading="lazy"></div><div class="card-content"><span class="mini">${esc(d.discipline)}</span><h3>${esc(d.name)}</h3><p>${esc(d.summary)}</p><span class="card-link">Explore division ${icon('diagonal',15)}</span></div></a>`;
}
function projectCard(p) {
 const d=divisions.find(d=>d.slug===p.division);
 return `<a class="project-card" href="/projects/${esc(p.slug)}/"><div class="card-art"><img src="${esc(p.image)}" alt="${esc(p.alt)}" width="764" height="508" loading="lazy"><span class="badge">${esc(p.status)}</span></div><div class="project-body"><span class="mini">${esc(d.name)} <i>/</i> ${esc(p.category)}</span><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p><span class="card-link">View details ${icon('diagonal',15)}</span></div></a>`;
}
const sectionTitle=(kicker,title,aside='')=>`<div class="section-head"><div>${eyebrow(kicker)}<h2>${esc(title)}</h2></div>${aside}</div>`;
const list = items=>`<ul class="line-list">${items.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`;
const steps = entries=>`<ol class="step-list">${entries.map(([h,p],i)=>`<li><span class="step-num">${String(i+1).padStart(2,'0')}</span><div><h3>${esc(h)}</h3>${p?`<p>${esc(p)}</p>`:''}</div></li>`).join('')}</ol>`;
function callout(kicker,title,body,actions) {
 return `<section class="callout"><div class="wrap callout-wrap"><div>${eyebrow(kicker)}<h2>${esc(title)}</h2><p>${esc(body)}</p></div><div class="callout-actions">${actions}</div></div></section>`;
}
function gallery(media) {
 if(!media.length)return '<p class="media-note">Project screenshots and video will appear here when approved for publication.</p>';
 return `<div class="gallery">${media.map(m=>`<figure>${m.type==='video'?`<video controls preload="none" aria-label="${esc(m.alt)}" ${m.poster?`poster="${esc(m.poster)}"`:''}><source src="${esc(m.src)}">${m.captions?`<track kind="captions" src="${esc(m.captions)}" srclang="en" label="English" default>`:''}</video>`:`<img src="${esc(m.src)}" loading="lazy" alt="${esc(m.alt)}">`}<figcaption>${esc(m.caption)}</figcaption></figure>`).join('')}</div>`;
}
function intro(){
 if (!settings.introEnabled) return '';
 const video = settings.introVideo ? `<video class="intro-video" preload="none" data-src="${esc(settings.introVideo)}" muted playsinline aria-label="Brand introduction"></video>` : '';
 return `<dialog id="intro" aria-label="${esc(company.name)} introduction">${video}<div class="intro-light"></div><div class="intro-type"><strong>${esc(company.name)}</strong><small>${esc(company.qualifier)}</small><p>${esc(company.tagline)}</p></div><button type="button" id="skip-intro">${esc(settings.introSkip)} ${icon('arrow',16)}</button></dialog>`;
}
function layout({path,title,description,content,art='/images/hero.webp',home=false,noindex=false,shared={}}){
 const origin=company.publicOrigin||company.previewOrigin;
 const faviconHref=settings.favicon||'/assets/favicon.svg';
 const faviconMime=/\.png$/i.test(faviconHref)?'image/png':/\.jpe?g$/i.test(faviconHref)?'image/jpeg':/\.webp$/i.test(faviconHref)?'image/webp':'image/svg+xml';
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="${settings.dark}"><title>${esc(title)} | ${esc(company.name)}</title><meta name="description" content="${esc(description)}"><meta property="og:site_name" content="${esc(company.name)}"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)} | ${esc(company.name)}"><meta property="og:description" content="${esc(description)}"><meta property="og:image" content="${esc(origin+art)}"><meta property="og:url" content="${esc(origin+path)}"><meta name="twitter:card" content="summary_large_image">${company.publicOrigin?`<link rel="canonical" href="${esc(company.publicOrigin+path)}">`:''}${noindex||!company.publicOrigin?'<meta name="robots" content="noindex,follow">':''}<link rel="icon" type="${faviconMime}" href="${esc(faviconHref)}"><link rel="apple-touch-icon" href="/assets/aistudio/Logo_Black_Bg_9573ff84.jpg"><link rel="stylesheet" href="/assets/site.css"><script src="/assets/site.js" defer></script><script type="application/json" id="site-interface">${JSON.stringify({...settings.interfaceText,brand:company.name}).replaceAll('<','\\u003c')}</script><style>:root{--orange:${settings.accent};--canvas:${settings.background};--night:${settings.dark};--body:${settings.bodyColour};--sans:"${settings.font}","Helvetica Neue",Arial,sans-serif}</style><script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'Organization',name:company.legalName,alternateName:[company.name,'Dream 2 Makers',company.name+' '+company.qualifier],url:origin,slogan:company.tagline,description:company.description,address:{'@type':'PostalAddress',addressLocality:'Hyderabad',addressRegion:'Telangana',addressCountry:'IN'}}).replaceAll('<','\\u003c')}</script></head><body>${home?intro():''}${shared.header??header(path)}<main id="main" tabindex="-1">${content}</main>${shared.footer??footer()}</body></html>`;
}

return { esc, icon, eyebrow, paragraphs, button, textLink, crumbs, pageHero, divisionCard, projectCard, sectionTitle, list, steps, callout, gallery, header, footer, layout };
}
