import { createUI } from './components/ui.mjs';
export function siteTemplates(data,settings) {
const {company,divisionPage,divisions,projects,categories,projectPage,domains,researchEntries,researchPage,careers,contact}=data;
const ui=createUI(data,settings);
const {esc,icon,eyebrow,paragraphs,button,textLink,crumbs,pageHero,divisionCard,projectCard,sectionTitle,list,steps,callout,gallery}=ui;
const block=(body,kind='paper',extras='')=>`<section class="section ${kind}" ${extras}><div class="wrap">${body}</div></section>`;
const split=(heading,body)=>`<div class="editorial-split"><div>${heading}</div><div class="prose">${body}</div></div>`;
const grid=(items,columns=3)=>`<div class="grid cols-${columns}">${items.join('')}</div>`;
const page=(path,title,description,content,extra={})=>({path,title,description,content,...extra});
const visibleProjects=projects.filter(p=>p.published);
const visibleResearch=researchEntries.filter(r=>r.published);
const partner=button('Partner With Us','/contact/?type=partnerships');
const collaboration=()=>callout('Collaborate',company.home.collaborationHeading,company.home.collaboration,partner+button('Join Our Team','/careers/','outline'));
const focusPanel=(heading,items)=>`<div class="info-panel"><h3>${esc(heading)}</h3>${list(items)}</div>`;

function home() {
 const h=company.home;
 const hero=`<section class="home-hero"><div class="hero-grid-lines"></div><div class="wrap hero-stage"><div class="hero-copy">${eyebrow('Creative technology organisation')}<h1>Dream it.<br><em>Make it.</em></h1><p class="hero-description">${esc(company.hero)}</p><div class="actions">${button('Explore Our Work','/projects/')}${button('Discover Dream2Makers','/about/','outline')}</div></div><figure class="hero-art"><picture><source media="(max-width: 650px)" srcset="${esc(settings.heroMobile || settings.heroImage)}"><img src="${esc(settings.heroImage)}" width="1200" height="1200" fetchpriority="high" alt="Concept rendering of a floating graphite assembly with an exposed orange core"></picture><span class="reticle r1"></span><span class="reticle r2"></span><span class="reticle r3"></span><span class="reticle r4"></span><figcaption><span class="figure-bar"></span>FIG. 01 <i>/</i> ASSEMBLY STUDY</figcaption></figure></div><div class="wrap hero-index"><div class="index-intro"><span class="tiny-dot"></span>OUR DIVISIONS</div>${divisions.map(d=>`<a href="/divisions/${esc(d.slug)}/">${icon(d.icon,20)}<span>${esc(d.short==='VR'?'Virtual Reality':d.short)}</span>${icon('diagonal',14)}</a>`).join('')}</div></section>`;
 const intro=block(split(eyebrow('About Dream2Makers')+`<h2>${esc(h.introHeading)}</h2>`,paragraphs(h.intro)+textLink('Our story','/about/')),'paper intro-section');
 const divs=block(sectionTitle('Our divisions',h.divisionsHeading,textLink('All divisions','/divisions/'))+grid(divisions.map(divisionCard)),'light-grey');
 const feat=visibleProjects.filter(p=>p.featured);
 const feature=feat.length?block(sectionTitle('Featured projects',h.projectsHeading,textLink('All projects','/projects/'))+grid(feat.map(projectCard),2),'dark'):'';
 const phil=block(sectionTitle('Our philosophy',h.philosophyHeading)+grid(h.principles.map(([t,b],i)=>`<div class="principle"><span class="principle-icon">${icon(['layers','code','flask'][i],27)}</span><h3>${esc(t)}</h3><p>${esc(b)}</p></div>`)));
 return page('/','Dream it. Make it.',company.description,hero+intro+divs+feature+phil+collaboration(),{home:true});
}
function about(){
 const a=company.about;
 return page('/about/','About Dream2Makers',a.intro[0],pageHero({trail:[['About']],kicker:'Our organisation',title:'About Dream2Makers',body:a.intro,image:settings.heroImage,alt:'An exploded engineering assembly with an orange core'})+
 block(split(eyebrow('Our story')+`<h2>${esc(a.storyHeading)}</h2>`,paragraphs(a.story)))+
 block(grid([['Vision',a.vision],['Mission',a.mission]].map(([t,b])=>`<article class="statement">${eyebrow('Our '+t)}<h2>${esc(t)}</h2><p>${esc(b)}</p></article>`),2),'dark')+
 block(split(eyebrow('Our principles')+'<h2>Core Values.</h2>',list(a.values)))+
 block(split(eyebrow('Our approach')+`<h2>${esc(a.approachHeading)}</h2>`,steps(a.stages)),'light-grey')+collaboration());
}
function divisionPages(){
 const overview=page('/divisions/','Our Divisions',divisionPage.intro,pageHero({trail:[['Divisions']],kicker:'Our divisions',title:divisionPage.heading,body:[divisionPage.intro]})+
 block(grid(divisions.map(divisionCard)))+callout('Shared philosophy',divisionPage.philosophyHeading,divisionPage.philosophy,button('Explore Our Work','/projects/')));
 return [overview,...divisions.map(d=>{
   const entries=visibleProjects.filter(p=>p.division===d.slug);
   return page('/divisions/'+d.slug+'/',d.name,d.summary,pageHero({trail:[['Divisions','/divisions/'],[d.short]],kicker:d.name,title:d.tagline,body:d.intro,image:d.image,alt:d.alt,actions:button(d.cta,d.href)})+
    block(split(eyebrow(d.discipline)+'<h2>Focus areas.</h2>',list(d.focus)))+
    (d.audiences.length?block(split(eyebrow('Our audience')+'<h2>Who we build for.</h2>',list(d.audiences)),'light-grey'):'')+
    (entries.length?block(sectionTitle('Portfolio','Projects from '+d.short+'.',textLink('All projects','/projects/'))+grid(entries.map(projectCard),2),'dark'):'')+
    callout('Collaboration','Work with '+d.name+'.',company.home.collaboration,partner),{art:d.image});
 })];
}
function catalogue(cat){
 const slug=cat.slug;
 const route=slug==='all'?'/projects/':'/projects/category/'+slug+'/';
 const entries=visibleProjects.filter(p=>slug==='all'||p.filter===slug);
 const filters=`<nav class="filter-bar" aria-label="Filter projects by category">${categories.map(c=>`<a href="${c.slug==='all'?'/projects/':'/projects/category/'+esc(c.slug)+'/'}" ${c.slug===slug?'aria-current="page"':''}>${esc(c.label)}</a>`).join('')}</nav>`;
 return page(route,slug==='all'?'Projects & Products':cat.label+' Projects',slug==='all'?projectPage.intro:cat.label+' projects from Dream2Makers.',pageHero({trail:slug==='all'?[['Projects']]:[['Projects','/projects/'],[cat.label]],kicker:'Projects & products',title:projectPage.heading,body:[projectPage.intro,projectPage.description]})+
 block(filters+`<div class="result-line"><span>${esc(cat.label)}</span><span>${entries.length} ${entries.length===1?'project':'projects'}</span></div>`+(entries.length?grid(entries.map(projectCard),2):'<p>Projects in this category will appear here once approved.</p>')));
}
function projectDetail(p) {
 const d=divisions.find(d=>d.slug===p.division);
 const meta=`<dl class="spec-list">${[['Division',`<a href="/divisions/${d.slug}/">${esc(d.name)}</a>`],['Category',esc(p.category)],['Development status',`<span class="status-inline">${esc(p.status)}</span>`],['Technology & platform',esc(p.platform)]].map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
 const content=pageHero({trail:[['Projects','/projects/'],[p.title]],kicker:d.name+' / '+p.status,title:p.title,body:[p.summary],image:p.image,alt:p.alt,caption:p.imageLabel})+
 block(split(eyebrow('Project overview')+'<h2>Inside the project.</h2>',meta))+
 block(grid([['Inspiration',p.inspiration],['Our approach',p.approach]].map(([t,b])=>`<article class="statement"><h2>${esc(t)}</h2><p>${esc(b)}</p></article>`),2),'dark')+
 block(split(eyebrow('Project scope')+'<h2>Key areas of focus.</h2>',list(p.focus)))+
 block(sectionTitle('Project media','Screenshots & videos.')+gallery(p.media),'light-grey')+
 callout('Collaboration','Discuss this project.',p.title+' is part of '+d.name+'. Get in touch to explore an opportunity to collaborate.',button('Contact Dream2Makers','/contact/?type=partnerships'));
 return page('/projects/'+p.slug+'/',p.title,p.summary,content,{art:p.image});
}
const researchCard=r=>`<a class="research-card" href="/research/${esc(r.slug)}/"><div>${eyebrow(r.type)}<h3>${esc(r.title)}</h3><p>${esc(r.summary)}</p></div><span class="circle-arrow">${icon('diagonal',23)}</span></a>`;
function researchPages(){
 const r=researchPage;
 const overview=page('/research/','Research & Innovation',r.intro[0],pageHero({trail:[['Research']],kicker:'Research & innovation',title:r.heading,body:r.intro,image:'/images/research-workbench.webp',alt:'Editorial illustration of an electronics research workbench'})+
 block(sectionTitle('Research domains','Areas of exploration.')+grid(domains.map(([t,b,ic])=>`<div class="domain"><span>${icon(ic,25)}</span><h3>${esc(t)}</h3><p>${esc(b)}</p></div>`),2))+
 block(split(eyebrow('Innovation process')+`<h2>${esc(r.processHeading)}</h2>`,steps(r.process.map(s=>[s,'']))),'dark')+
 (visibleResearch.length?block(sectionTitle('Research updates','From the lab.')+visibleResearch.map(researchCard).join(''),'light-grey'):'')+
 callout('Research collaboration',r.collaborationHeading,r.collaboration,button('Discuss a Collaboration','/contact/?type=institutions')));
 return [overview,...visibleResearch.map(e=>{
  const project=visibleProjects.find(p=>p.slug===e.project);
  return page('/research/'+e.slug+'/',e.title,e.summary,pageHero({trail:[['Research','/research/'],[e.title]],kicker:e.type,title:e.title,body:[e.summary]})+block(`<div class="article">${e.sections.map(([t,b])=>`<section><h2>${esc(t)}</h2><p>${esc(b)}</p></section>`).join('')}${project?textLink('Explore the '+project.title,'/projects/'+project.slug+'/'):''}</div>`)+callout('Research collaboration',r.collaborationHeading,r.collaboration,button('Contact the Team','/contact/?type=institutions')));
 })];
}
function careersPages(){
 const c=careers;
 const visibleJobs=(data.jobs||[]).filter(j=>j.published);
 const apply=contact.applicationUrl||(contact.emails.careers?'mailto:'+contact.emails.careers+'?subject=Expression%20of%20interest':contact.emails.general?'mailto:'+contact.emails.general+'?subject=Expression%20of%20interest':'/contact/?type=careers#enquiry');
 const jobCard=j=>{
   const meta=[j.department,j.location,j.employmentType].filter(Boolean).map(esc).join(' <i>/</i> ');
   return `<a class="job-card" href="/careers/${esc(j.slug)}/"><div>${meta?`<span class="mini">${meta}</span>`:eyebrow('Open role')}<h3>${esc(j.title)}</h3>${j.summary?`<p>${esc(j.summary)}</p>`:''}${j.salaryPackage?`<p class="job-salary">Package: ${esc(j.salaryPackage)}</p>`:''}</div><span class="circle-arrow">${icon('diagonal',23)}</span></a>`;
 };
 const openings=block(sectionTitle('Open positions',visibleJobs.length?'Current openings.':'Open roles.',visibleJobs.length?`<span class="result-count">${visibleJobs.length} ${visibleJobs.length===1?'role':'roles'}</span>`:'')+(visibleJobs.length?`<div class="job-list">${visibleJobs.map(jobCard).join('')}</div>`:'<p class="section-note">No open positions are listed at the moment. You can still express your interest using the link below.</p>'),'dark');
 const overview=page('/careers/','Careers & Opportunities',c.intro[0],pageHero({trail:[['Careers']],kicker:'Careers / Join us',title:c.heading,body:c.intro,actions:button(visibleJobs.length?'View Open Roles':'Express Your Interest',visibleJobs.length?'#open-positions':apply)})+
  openings.replace('<section class="section dark"','<section class="section dark" id="open-positions"')+
  block(split(eyebrow('Working together')+'<h2>Why Dream2Makers?</h2>',steps(c.reasons.map(s=>[s,'']))))+
  block(sectionTitle('Areas of opportunity','Where you could contribute.')+'<p class="section-note">These are potential recruitment areas. Current vacancies are listed above.</p>'+grid(c.areas.map(([t,rows])=>focusPanel(t,rows))),'light-grey')+
  block(split(eyebrow('Who can join?')+'<h2>People who build.</h2>',paragraphs([c.who])))+
  callout('Join our team',c.ctaHeading,c.cta,button('Express Your Interest',apply)));
 const detailPages=visibleJobs.map(j=>{
   const specs=[
     ['Department',j.department],
     ['Location',j.location],
     ['Employment type',j.employmentType],
     ['Salary package',j.salaryPackage]
   ].filter(([,v])=>v);
   const desc=String(j.description||'').split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean).map(p=>`<p>${esc(p).replaceAll('\n','<br>')}</p>`).join('');
   const specHtml=specs.length?`<dl class="spec-list">${specs.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`:'';
   const formFields=`<div class="fields"><label>Full name<input name="name" autocomplete="name" maxlength="150" required></label><label>Email address<input name="email" autocomplete="email" type="email" maxlength="254" required></label><label>Phone number <small>(optional)</small><input name="phone" autocomplete="tel" maxlength="40"></label><label>Portfolio / Resume URL <small>(optional)</small><input name="portfolioUrl" type="url" placeholder="https://..." maxlength="500"></label><label class="field-wide">Cover note / experience<textarea name="message" maxlength="8000" rows="5" placeholder="Tell us about your background, relevant projects, and why you're interested in this role." required></textarea></label></div>`;
   const applyPanel=`<div class="enquiry-panel" id="apply">${eyebrow('Apply now')}<h2>Apply for ${esc(j.title)}.</h2><p>Submit your details directly to our hiring team.</p><form id="application-form" class="js-only" data-job-slug="${esc(j.slug)}" data-job-title="${esc(j.title)}">${formFields}<button class="btn btn-solid" type="submit">Submit application${icon('arrow',17)}</button><p class="form-status" role="status" aria-live="polite"></p></form><noscript><p>Enable JavaScript to submit your application.</p></noscript></div>`;
   return page('/careers/'+j.slug+'/',j.title,j.summary||j.title+' at Dream2Makers.',pageHero({trail:[['Careers','/careers/'],[j.title]],kicker:[j.department||'Careers',j.employmentType].filter(Boolean).join(' / '),title:j.title,body:j.summary?[j.summary]:[],actions:button('Apply for this role','#apply')})+
     (specHtml?block(split(eyebrow('Role details')+'<h2>Overview.</h2>',specHtml),'paper'):'')+
     block(`<div class="article"><section><h2>Role description</h2>${desc||'<p>Details for this role will be shared during the conversation.</p>'}</section></div>`,'light-grey')+
     block(`<div class="job-apply-wrap">${applyPanel}</div>`,'paper'));
 });
 return [overview,...detailPages];
}
function contactPage(){
 const c=contact;const hasEmail=Object.values(c.emails).some(Boolean);
 const external=Boolean(c.formEndpoint);
 const cats=c.categories.map(([id,title,desc,ic])=>`<a class="enquiry-category" data-type="${esc(id)}" href="?type=${esc(id)}#enquiry">${icon(ic,23)}<div><h3>${esc(title)}</h3><p>${esc(desc)}</p></div>${icon('diagonal',18)}</a>`);
 const fields=`<div class="fields"><label>Your name<input name="name" autocomplete="name" maxlength="150" required></label><label>Email address<input name="email" autocomplete="email" type="email" maxlength="254" required></label><label>Organisation <small>(optional)</small><input name="organisation" autocomplete="organization" maxlength="200"></label><label>Enquiry type<select name="type">${c.categories.map(([id,label])=>`<option value="${esc(id)}">${esc(label)}</option>`).join('')}</select></label><label class="field-wide">Message<textarea name="message" maxlength="10000" rows="5" required></textarea></label></div>`;
 const note=external?'Send your message to the Dream2Makers team.':hasEmail?'Prepare your message and continue in your email app.':'Official contact details are awaiting confirmation. You can save an enquiry draft to your device. Nothing is sent to Dream2Makers.';
 const form=`<div class="enquiry-panel" id="enquiry">${eyebrow('Your enquiry')}<h2>${external?'Send an enquiry.':hasEmail?'Get in touch.':'Prepare an enquiry.'}</h2><p>${note}</p><form id="enquiry-form" class="js-only" data-endpoint="${esc(c.formEndpoint)}" data-emails="${esc(JSON.stringify(c.emails))}">${fields}<button class="btn btn-solid" type="submit">${external?'Send enquiry':hasEmail?'Continue to email':'Download enquiry draft'}${icon('arrow',17)}</button><p class="form-status" role="status" aria-live="polite"></p></form><noscript><p>Enable JavaScript to use the enquiry form.</p></noscript></div>`;
 const details=Object.entries(c.emails).filter(([,v])=>v).map(([k,v])=>`<p>${esc(k[0].toUpperCase()+k.slice(1))} email<br><a href="mailto:${esc(v)}">${esc(v)}</a></p>`).join('');
 return page('/contact/','Contact Dream2Makers',c.intro[0],pageHero({trail:[['Contact']],kicker:'Contact',title:c.heading,body:c.intro})+
 block(`<div class="contact-grid"><div>${eyebrow('Contact categories')}<h2>How can we help?</h2><div class="enquiry-list">${cats.join('')}</div><div class="contact-details"><strong>${esc(company.name)}</strong><p>${esc(company.legalName)}</p>${details}${c.location?`<p>${esc(c.location)}</p>`:''}${Object.entries(c.social).filter(([,u])=>u).map(([t,u])=>`<a class="text-link" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}${icon('diagonal',15)}</a>`).join('')}</div></div>${form}</div>`));
}
function legalPage(privacy){
 const heading=privacy?'Privacy Policy':'Terms of Use';
 const rows=privacy?[
 ['Browsing this website','The corporate pages are static. The site does not use advertising cookies or add third-party analytics. Your browser uses session storage to remember that you have seen the introductory animation.'],
 ['Enquiries',contact.formEndpoint?'When you submit an enquiry, the configured form provider receives the details you enter so the team can respond.':Object.values(contact.emails).some(Boolean)?'Email links open your own email application. Your email provider handles any message you choose to send.':'The enquiry draft is created on your device. The website does not transmit the contents of a downloaded draft.'],
 ['Job applications','When you apply for an open role, your submitted details are stored so the Dream2Makers team can review your application.'],
 ['Hosting','The hosting provider handles network requests needed to serve these pages.'],
 ['Questions','The Contact page lists the communication channels currently available.']
 ]:[
 ['About this website','Dream2Makers Interactive Private Limited presents its divisions, projects and research here for informational purposes.'],
 ['Project information','Development statuses identify the current stage of each listed project. Concept artwork and illustrations are labelled separately from project media. Project descriptions may change as work develops.'],
 ['Creative materials','Contact Dream2Makers to discuss using its project materials, brand identity or creative work.'],
 ['Enquiries','The Contact page provides information about business, institutional, partnership and careers enquiries.']
 ];
 return page(privacy?'/privacy/':'/terms/',heading,heading+' for the Dream2Makers corporate website.',pageHero({trail:[[heading]],kicker:'Website information',title:heading})+block(`<div class="article">${rows.map(([t,b])=>`<section><h2>${esc(t)}</h2><p>${esc(b)}</p></section>`).join('')}${textLink('Contact Dream2Makers','/contact/')}</div>`));
}
function allPages(){
 return [home(),about(),...divisionPages(),...categories.map(catalogue),...visibleProjects.map(projectDetail),...researchPages(),...careersPages(),contactPage(),legalPage(true),legalPage(false)];
}
const notFound=()=>page('/404.html','Page not found','This address is unavailable.',pageHero({trail:[['Page not found']],kicker:'404',title:'Page not found.',body:['This page may have moved or is awaiting publication.'],actions:button('Return Home','/')+button('Explore Our Work','/projects/','outline')}),{noindex:true});

return {allPages,notFound,...ui};
}
