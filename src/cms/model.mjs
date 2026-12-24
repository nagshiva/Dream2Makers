import { siteTemplates } from '../pages.mjs';
import { composePage, editFragment, editorURL } from './composer.mjs';

const siteColours={accent:'#ff8738',background:'#101010',dark:'#080808',bodyColour:'#d2d2d2'};

export function currentPalette(state) {
  const withJobs = state?.data && !Array.isArray(state.data.jobs)
    ? { ...state, data: { ...state.data, jobs: [] } }
    : state;
  if (withJobs.paletteVersion === 2) return withJobs;
  return { ...withJobs, paletteVersion: 2, settings: { ...withJobs.settings, ...siteColours } };
}

export function freshState(data) {
  return {version:1,paletteVersion:2,data:{...data,jobs:Array.isArray(data.jobs)?data.jobs:[]},settings:{...siteColours,font:'Arial',introSkip:'Skip intro',interfaceText:{menuOpen:'Open navigation',menuClose:'Close navigation',send:'Send enquiry',email:'Continue to email',download:'Download enquiry draft',sending:'Sending your enquiry...',received:'Your enquiry was received. Thank you for getting in touch.',failed:'We could not confirm delivery. Your message is still here. Please check your connection before trying again.',emailReady:'Continue in your email app to send the message.',draftReady:'Your enquiry draft is ready to save. No message has been sent.'},heroImage:'/images/hero.webp',heroMobile:'/images/hero-mobile.webp',introEnabled:true,introVideo:'',favicon:'/assets/favicon.svg'},pages:{},newPages:[],global:{header:{},footer:{}},media:[]};
}
export function siteModel(state) {
  state=currentPalette(state);
  const {data,settings}=state;
  if (![settings.accent,settings.background,settings.dark,settings.bodyColour].every(c=>/^#[a-f0-9]{6}$/i.test(c))) throw Error('Choose a six-digit theme colour.');
  if(!['Arial','Inter','Segoe UI','Verdana','Georgia'].includes(settings.font)) throw Error('Choose a supported typeface.');
  const safeSlug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  for(const name of ['divisions','projects','categories','researchEntries','jobs']) {
    const seen=new Set();
    for(const row of data[name]) {
      if(!safeSlug.test(row.slug)||seen.has(row.slug)) throw Error(name+': each entry needs a unique URL slug using lowercase letters, digits and hyphens.');
      seen.add(row.slug);
    }
  }
  if(!data.categories.some(c=>c.slug==='all')) throw Error('Keep the All Projects category with slug all.');
  for(const p of data.projects){
    if(!data.divisions.some(d=>d.slug===p.division)) throw Error('Select an existing division for '+p.title+'.');
    if(!data.categories.some(c=>c.slug===p.filter&&c.slug!=='all')) throw Error('Select a project category for '+p.title+'.');
  }
  for(const j of data.jobs){
    if(!String(j.title||'').trim()) throw Error('Every job needs a title.');
  }
  for(const [label,url] of data.navigation){if(!label||!url) throw Error('Every navigation item needs a label and destination.');editorURL(url);}
  for(const url of [settings.heroImage,settings.heroMobile,settings.introVideo,settings.favicon,data.company.logo]) editorURL(url,true);
  for(const url of [data.contact.applicationUrl,data.contact.formEndpoint,...Object.values(data.contact.social)]) editorURL(url);
  for(const origin of [data.company.publicOrigin,data.company.previewOrigin]) if(origin&&!/^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(origin)) throw Error('Use an HTTPS site origin without a trailing slash.');
  const templates=siteTemplates(data,settings);
  const custom=state.newPages.map(p=>{
    if(!/^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)+$/.test(p.path)||/^\/(admin|api|assets|uploads|images|server)(\/|$)/.test(p.path)) throw Error('Choose a unique page path, such as /education/.');
    return {path:p.path,title:p.title,description:p.description,content:templates.pageHero({trail:[[p.title]],kicker:p.kicker||'',title:p.title,body:[]})};
  });
  const pages=[...templates.allPages(),...custom,templates.notFound()];
  // Optional portfolio and audience sections keep their own identities as collections change.
  for(const p of pages){
    if(p.path==='/')p.sectionKeys=['hero','introduction','divisions',...(data.projects.some(x=>x.featured&&x.published)?['featured']:[]),'philosophy','collaboration'];
    const d=data.divisions.find(x=>p.path==='/divisions/'+x.slug+'/');
    if(d)p.sectionKeys=['hero','focus',...(d.audiences.length?['audiences']:[]),...(data.projects.some(x=>x.division===d.slug&&x.published)?['projects']:[]),'collaboration'];
    if(p.path==='/research/')p.sectionKeys=['hero','domains','process',...(data.researchEntries.some(x=>x.published)?['updates']:[]),'collaboration'];
    if(p.path==='/careers/')p.sectionKeys=['hero','openings','reasons','areas','who','collaboration'];
  }
  const routes=new Set(pages.map(p=>p.path));
  if(routes.size!==pages.length) throw Error('Two pages use the same URL. Choose another page path.');
  const footer=editFragment(templates.footer(),state.global.footer);
  function describe(path) {
    const p=pages.find(x=>x.path===path);
    if(!p) throw Error('Unknown page.');
    return composePage(p,state.pages[path],true);
  }
  function render(path) {
    const p=pages.find(x=>x.path===path)||pages.at(-1);
    const page=composePage(p,state.pages[p.path]);
    const head=editFragment(templates.header(p.path),state.global.header);
    return templates.layout({...page,shared:{header:head.html,footer:footer.html}});
  }
  const index=pages.map(p=>({path:p.path,title:state.pages[p.path]?.title??p.title,description:state.pages[p.path]?.description??p.description}));
  return {index,describe,render,shared:()=>({header:editFragment(templates.header('/'),state.global.header).fields,footer:footer.fields})};
}
