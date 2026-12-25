import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { siteModel } from '../src/cms/model.mjs';
import { readRecord } from './cms-store.mjs';
const {state}=readRecord();
const {projects,categories,jobs=[],contact}=state.data;

const dist=fileURLToPath(new URL('../dist/', import.meta.url));
const fileFor=path=>join(dist,path.endsWith('/')?path+'index.html':path);
const seen=new Set();
let links=0;
for (const page of siteModel(state).index) {
  const html=readFileSync(fileFor(page.path),'utf8');
  const title=html.match(/<title>([^<]+)<\/title>/)?.[1];
  assert(title&&!seen.has(title),'Missing or duplicate title '+page.path);
  seen.add(title);
  assert.equal((html.match(/<h1>/g)||[]).length,1,page.path);
  for (const match of html.matchAll(/\b(?:href|src|srcset|poster)="([^"]+)"/g)) {
    const url=new URL(match[1].replaceAll('&amp;','&'),'https://example.invalid'+page.path);
    if (url.origin!=='https://example.invalid') continue;
    const file=fileFor(url.pathname);
    assert(existsSync(file),page.path+' leads to missing '+url.pathname);
    if(url.hash) assert(readFileSync(file,'utf8').includes('id="'+url.hash.slice(1)+'"'),page.path+' refers to missing '+url.hash);
    links++;
  }
  for(const match of html.matchAll(/<img\b[^>]*>/g)) assert(/\balt="/.test(match[0]),'Missing alt in '+page.path);
}
for(const cat of categories) {
 const path=cat.slug==='all'?'/projects/':'/projects/category/'+cat.slug+'/';
 const html=readFileSync(fileFor(path),'utf8');
 assert.equal((html.match(/class="project-card"/g)||[]).length,projects.filter(p=>p.published&&(cat.slug==='all'||p.filter===cat.slug)).length,path);
}
for(const p of projects) assert.equal(existsSync(fileFor('/projects/'+p.slug+'/')),p.published,'Project visibility '+p.slug);
for(const j of jobs) assert.equal(existsSync(fileFor('/careers/'+j.slug+'/')),j.published,'Job visibility '+j.slug);
const homeHtml=readFileSync(fileFor('/'),'utf8');
assert(homeHtml.includes('careers/index.html')||homeHtml.includes('/careers/'),'Header missing Careers link');
for(const [,url] of Object.entries(contact.social||{}).filter(([,v])=>v)){
 assert(homeHtml.includes(url.replaceAll('&','&amp;')),'Footer missing social link '+url);
}
if(contact.emails?.general) assert(homeHtml.includes('mailto:'+contact.emails.general),'Footer missing email '+contact.emails.general);
const contactHtml=readFileSync(fileFor('/contact/'),'utf8');
assert(contactHtml.includes('id="enquiry-form"'),'Contact page missing enquiry form');
assert(contactHtml.includes('Send enquiry'),'Contact page missing Send enquiry button');
assert(contactHtml.includes('data-endpoint="/api/enquiries"')||contact.formEndpoint,'Contact page missing enquiry endpoint');
if(Object.values(contact.social||{}).some(Boolean)) assert(contactHtml.includes('class="social-row"'),'Contact page missing social icon row');
console.log('Verified '+seen.size+' page titles, heading structure, image descriptions, '+links+' local links/assets/anchors, every project filter, jobs, contact form, and footer links.');
