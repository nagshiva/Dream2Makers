'use strict';
const $=s=>document.querySelector(s);
const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;};
function button(label,fn,cls='secondary'){const b=node('button',cls,label);b.type='button';b.addEventListener('click',()=>Promise.resolve().then(fn).catch(e=>notify(e.message,true)));return b;}
const main=$('#main'),dialog=$('#dialog'),dialogBody=$('#dialog-content');
let state,revision,dirty=false,saving=false,selection=null,current='overview',viewEpoch=0,timer,authToken='',authMode=false;
const titles={overview:'Overview',pages:'Pages & blocks',projects:'Projects',divisions:'Divisions',researchEntries:'Research articles',jobs:'Jobs',applicants:'Applicants',enquiries:'Enquiries',media:'Media library',brand:'Brand & intro',navigation:'Navigation & footer',contact:'Contact channels',content:'Website copy',categories:'Project categories'};
const symbols={overview:'▦',pages:'▤',projects:'▧',divisions:'◇',researchEntries:'≡',jobs:'◆',applicants:'◎',enquiries:'◈',media:'▨',brand:'◐',navigation:'⇄',contact:'✉',content:'¶',categories:'≣'};
const names={slug:'URL slug',href:'Destination',alt:'Image description',src:'Media file',cta:'Button text',kicker:'Section label',intro:'Introduction',introVideo:'Intro video',introEnabled:'Play the intro',heroImage:'Homepage artwork',heroMobile:'Mobile homepage artwork',short:'Short name',filter:'Catalogue filter',summary:'Summary',featured:'Feature on homepage',published:'Publish on website',imageLabel:'Artwork caption',publicOrigin:'Public domain',previewOrigin:'Preview origin',formEndpoint:'Form service URL',applicationUrl:'Careers application URL',section:'Section',favicon:'Browser icon',salaryPackage:'Salary package',employmentType:'Employment type',department:'Department / Division',location:'Location',description:'Description'};
const human=k=>names[k]||String(k).replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^[a-z]/,c=>c.toUpperCase());
const mediaKeys=new Set(['src','image','heroImage','heroMobile','introVideo','favicon','logo','poster']);
const icons=['headset','game','flask','layers','code','book','people','briefcase','mail','arrow'];
const blockTypes={text:'Text',image:'Image',video:'Video',gallery:'Gallery',cta:'Call to action'};
const mediaItem=()=>({type:'image',src:'',alt:'',caption:''});
const blockItem=type=>({id:'custom-'+crypto.randomUUID(),type,title:'New '+blockTypes[type].toLowerCase()+' block',eyebrow:'',body:'',theme:'paper',media:['image','gallery','video'].includes(type)?[{...mediaItem(),type:type==='video'?'video':'image'}]:[],links:type==='cta'?[{label:'Learn more',href:'/about/'}]:[]});
const factories={
 projects:()=>({slug:'',title:'New project',division:state.data.divisions[0]?.slug||'',filter:state.data.categories.find(c=>c.slug!=='all')?.slug||'',category:'Project',status:'Concept',published:false,featured:false,summary:'',image:state.settings.heroImage,alt:'',imageLabel:'',inspiration:'',approach:'',focus:[],platform:'',media:[]}),
 divisions:()=>({slug:'',name:'New division',short:'New division',discipline:'',icon:'layers',image:state.settings.heroImage,alt:'',tagline:'New division',summary:'',intro:[],focus:[],audiences:[],cta:'Explore projects',href:'/projects/'}),
 researchEntries:()=>({slug:'',title:'New article',type:'Research',published:false,summary:'',sections:[['Introduction','']],project:''}),
 jobs:()=>({slug:'',title:'New role',department:state.data.divisions[0]?.name||'Dream2Makers',location:'Hyderabad / Hybrid',employmentType:'Full-time',salaryPackage:'',published:false,summary:'',description:''}),
 categories:()=>({slug:'',label:'New category'})
};
const labels={projects:'project',divisions:'division',researchEntries:'article',jobs:'job',categories:'category'};
const routeRoots={projects:'/projects/',divisions:'/divisions/',researchEntries:'/research/',jobs:'/careers/',categories:'/projects/category/'};
function entryPath(group,slug){
 return group==='categories'&&slug==='all'?'/projects/':routeRoots[group]+slug+'/';
}
function renameEntry(group,item,next){
 const old=item.slug;
 if(old===next)return;
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(next)||state.data[group].some(row=>row!==item&&row.slug===next))throw Error('Choose a unique URL slug using lowercase letters, numbers and hyphens.');
 const from=entryPath(group,old),to=entryPath(group,next);
 const updateLink=url=>typeof url==='string'&&(url===from||url.startsWith(from+'?')||url.startsWith(from+'#'))?to+url.slice(from.length):url;
 if(group==='divisions')for(const p of state.data.projects){if(p.division===old)p.division=next;}
 if(group==='categories')for(const p of state.data.projects){if(p.filter===old)p.filter=next;}
 if(group==='projects')for(const a of state.data.researchEntries){if(a.project===old)a.project=next;}
 if(state.pages[from]){state.pages[to]=state.pages[from];delete state.pages[from];}
 for(const link of state.data.navigation)link[1]=updateLink(link[1]);
 for(const d of state.data.divisions)d.href=updateLink(d.href);
 function updateFields(edits){
  for(const [key,value] of Object.entries(edits)){
   const [kind,source,n]=JSON.parse(key);
   if(kind!=='link')continue;
   const renamedKey=JSON.stringify([kind,updateLink(source),n]);
   if(key!==renamedKey)delete edits[key];
   edits[renamedKey]=updateLink(value);
  }
 }
 for(const overrides of Object.values(state.global))updateFields(overrides);
 for(const page of Object.values(state.pages)){
  for(const overrides of Object.values(page.edits||{}))updateFields(overrides);
  for(const block of page.blocks||[])for(const link of block.links||[])link.href=updateLink(link.href);
 }
 item.slug=next;
}
const copyGroups={company:'Company, homepage & About',divisionPage:'Division overview',projectPage:'Project catalogue',researchPage:'Research & innovation',domains:'Research domains',careers:'Careers',contact:'Contact page & channels'};
function notify(text,error=false){const el=$('#notice');el.textContent=text;el.className=error?'error':'';el.hidden=false;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,error?10000:4300);}
function mark(){dirty=true;updateStatus();}
function updateStatus(){ $('#status').textContent=saving?'Applying…':dirty?'Unsaved changes':'Up to date';$('#save').disabled=!dirty||saving;$('#preview').disabled=!state||saving;}
function authHeaders(extra={}){const h={...extra};if(authToken)h.Authorization='Bearer '+authToken;return h;}
async function api(action,payload){
 const headers=authHeaders(payload===undefined?{}:{'Content-Type':'application/json','X-D2M-Editor':'1'});
 const opt=payload===undefined?{headers}:{method:'POST',headers,body:JSON.stringify(payload)};
 const res=await fetch('/admin/api/'+action,opt);
 if(res.status===401&&authMode){authToken='';showAuthScreen(false);throw Error('Please sign in again.');}
 let v;try{v=await res.json();}catch{throw Error('The owner session is unavailable. Reopen the editor.');}
 if(!res.ok)throw Error(v.error||'Could not complete the request.');
 return v;
}
function popup(title,body,wide=false){dialogBody.replaceChildren(node('h2','',title),body);dialog.classList.toggle('wide',wide);if(!dialog.open)dialog.showModal();}
$('.dismiss').onclick=()=>dialog.close();
function confirmAction(message,act){const body=node('div');body.append(node('p','muted',message));const tools=node('div','tools');tools.style.marginTop='18px';tools.append(button('Cancel',()=>dialog.close()),button('Remove',()=>{dialog.close();act();},'delete'));body.append(tools);popup('Remove this item?',body);}
function go(tab,id=null){selection=id;const hash='#'+tab+(id===null?'':'/'+encodeURIComponent(String(id)));if(location.hash===hash)draw();else location.hash=hash;}
function heading(title,description,action){const box=node('div','heading'),left=node('div');left.append(node('h1','',title));if(description)left.append(node('p','',description));box.append(left);if(action)box.append(action);main.append(box);}
function panel(title){const box=node('section','panel');if(title)box.append(node('h2','',title));return box;}
function entry(title,sub,fn,img){const b=button('',fn,'entry');if(img){const im=node('img','thumb');im.src=img;im.alt='';b.append(im);}const t=node('span');t.append(node('strong','',title||'Untitled'),node('small','',sub||''));b.append(t,node('span','end','↗'));return b;}
function sectionTitle(name){const row=node('div','section-title');row.append(node('h2','',name));return row;}
function setupNav(){
 const nav=$('#navigation');nav.replaceChildren();
 for(const [group,items] of [['',['overview']],['Content',['pages','projects','divisions','categories','researchEntries','jobs','applicants','enquiries','media']],['Website',['brand','navigation','content','contact']]]){
  if(group)nav.append(node('span','nav-group',group));
  for(const k of items){const a=node('a','nav-item');a.href='#'+k;a.dataset.tab=k;const icon=node('span','',symbols[k]);icon.setAttribute('aria-hidden','true');a.append(icon,document.createTextNode(titles[k]));nav.append(a);}
 }
 if(authMode&&authToken){
  const existing=$('#signout-btn');if(existing)existing.remove();
  const out=button('Sign out',async()=>{try{await api('auth/logout',{});}catch{}authToken='';showAuthScreen(false);},'soft');
  out.id='signout-btn';out.style.marginTop='12px';
  $('#sidebar').append(out);
 }
}
function swap(arr,i,j){if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]];mark();draw();}
function controls(arr,i,remove){const bar=node('div','arr-tools');const up=button('↑',()=>swap(arr,i,i-1)),down=button('↓',()=>swap(arr,i,i+1));up.setAttribute('aria-label','Move up');down.setAttribute('aria-label','Move down');up.disabled=i===0;down.disabled=i===arr.length-1;bar.append(up,down,button('Remove',remove,'delete'));return bar;}
async function upload(file){if(!file)return;if(file.size>32*1024*1024)throw Error('Choose a file under 32 MiB.');const r=await fetch('/admin/api/upload?name='+encodeURIComponent(file.name),{method:'POST',headers:authHeaders({'X-D2M-Editor':'1','Content-Type':'application/octet-stream'}),body:file});const result=await r.json();if(!r.ok)throw Error(result.error||'Upload failed.');state.media.push(result);mark();return result;}
function fileButton(done,kind='any'){const btn=button('Upload file',()=>picker.click(),'soft'),picker=node('input');picker.type='file';picker.hidden=true;picker.accept=kind==='video'?'.mp4,.webm':kind==='image'?'.jpg,.jpeg,.png,.webp,.gif,.avif':'.jpg,.jpeg,.png,.webp,.gif,.avif,.mp4,.webm';picker.onchange=async()=>{if(!picker.files[0])return;btn.disabled=true;btn.textContent='Uploading…';try{const item=await upload(picker.files[0]);await done(item);notify('File uploaded. Apply changes to keep it in the library.');}catch(e){notify(e.message,true);}finally{btn.textContent='Upload file';btn.disabled=false;picker.value='';}};const wrap=node('span');wrap.append(btn,picker);return wrap;}
function mediaTile(m,fn){const b=button('',fn,'media-card'),el=node(m.type==='video'?'video':'img');el.src=m.src;if(m.type==='video'){el.muted=true;el.preload='metadata';}else{el.loading='lazy';el.alt='';}b.append(el,node('strong','',m.name||m.src.split('/').pop()),node('small','',m.type==='video'?'Video':'Image'));return b;}
function chooseMedia(kind,cb){const body=node('div'),list=node('div','media-grid');const use=m=>{cb(m.src);dialog.close();};body.append(fileButton(use,kind),list);for(const m of state.media.filter(m=>kind==='any'||m.type===kind))list.append(mediaTile(m,()=>use(m)));popup('Choose media',body);}
function basic(key,value,change,options={}){
 const wrap=node('div','field'),id='f-'+crypto.randomUUID(),label=node('label','',options.label||human(key));label.htmlFor=id;wrap.append(label);
 let input;const choices=options.choices;
 if(choices){input=node('select');for(const [v,t] of choices){const opt=node('option','',t);opt.value=v;input.append(opt);}input.value=value??'';}
 else if(typeof value==='boolean'){input=node('input');input.type='checkbox';input.checked=value;}
 else if(['accent','background','dark','bodyColour'].includes(key)){input=node('input');input.type='color';input.value=value;}
 else if(options.long||(typeof value==='string'&&(value.length>100||value.includes('\n')))){input=node('textarea');input.value=value;}
 else{input=node('input');input.type='text';input.value=value??'';}
 input.id=id;input.readOnly=Boolean(options.readOnly);
 const commit=()=>{try{change(input.type==='checkbox'?input.checked:input.value);mark();}catch(e){if(options.restore)input.value=options.restore();notify(e.message,true);}};
 input.addEventListener(choices||input.type==='checkbox'||options.onBlur?'change':'input',commit);
 if(options.media||mediaKeys.has(key)){
   const row=node('div','input-row');row.append(input,button('Choose',()=>chooseMedia((typeof options.media==='function'?options.media():options.media)||(key==='introVideo'?'video':'image'),v=>{input.value=v;commit();}),'small'));wrap.append(row);
 }else wrap.append(input);return wrap;
}
const tupleNames={navigation:['Label','Destination'],stages:['Stage','Description'],principles:['Principle','Description'],areas:['Area','Roles'],domains:['Domain','Description','Icon'],sections:['Heading','Body'],contactCategories:['ID','Title','Description','Icon']};
function formObject(obj,rootKey=''){
 const box=node('div');
 const keys=Object.keys(obj);
 if(rootKey==='media'&&!keys.includes('type'))keys.unshift('type');
 for(const key of keys){
   if(key==='id'&&rootKey==='block')continue;
   if(key==='type'&&rootKey==='block')continue;
   const v=key==='type'&&rootKey==='media'?(obj.type||'image'):obj[key];
   if(Array.isArray(v)){box.append(arrayEditor(v,key,rootKey));continue;}
   if(v&&typeof v==='object'){const d=node('details'),inside=node('div','inside');d.append(node('summary','',human(key)),inside);inside.append(formObject(v,key));box.append(d);continue;}
   const opt={};
   if(key==='font')opt.choices=['Arial','Inter','Segoe UI','Verdana','Georgia'].map(x=>[x,x]);
   if(key==='division')opt.choices=state.data.divisions.map(d=>[d.slug,d.name]);
   if(key==='filter')opt.choices=state.data.categories.filter(c=>c.slug!=='all').map(c=>[c.slug,c.label]);
   if(key==='project')opt.choices=[['','None'],...state.data.projects.map(p=>[p.slug,p.title])];
   if(key==='employmentType')opt.choices=['Full-time','Part-time','Internship','Contract','Freelance'].map(x=>[x,x]);
   if(key==='icon')opt.choices=icons.map(k=>[k,k]);
   if(key==='theme')opt.choices=[['paper','Soft black'],['light-grey','Charcoal'],['dark','Deep black']];
   if(key==='type'&&rootKey==='media')opt.choices=[['image','Image'],['video','Video']];
   if(key==='src')opt.media=()=>obj.type==='video'?'video':'image';
   if(key==='slug'&&routeRoots[rootKey]){
    opt.readOnly=rootKey==='categories'&&v==='all';
    opt.onBlur=true;opt.restore=()=>obj.slug;
    box.append(basic(key,v,value=>renameEntry(rootKey,obj,value),opt));continue;
   }
   if(['summary','description','body','inspiration','approach','collaboration','mission','vision'].includes(key))opt.long=true;
   box.append(basic(key,v,value=>{obj[key]=value;},opt));
 }return box;
}
function arrayEditor(arr,key,parent){
 const d=node('details'),inside=node('div','inside');d.append(node('summary','',human(key)+' ('+arr.length+')'),inside);
 function refresh(){
  d.firstChild.textContent=human(key)+' ('+arr.length+')';inside.replaceChildren();
  const tuple=key==='categories'&&parent==='contact'?tupleNames.contactCategories:tupleNames[key];
  arr.forEach((item,i)=>{
    const row=node('div','item');const actions=node('div','arr-tools');
    const move=j=>{[arr[i],arr[j]]=[arr[j],arr[i]];mark();refresh();};
    const up=button('↑',()=>move(i-1),'small'),dn=button('↓',()=>move(i+1),'small');up.disabled=!i;dn.disabled=i===arr.length-1;up.setAttribute('aria-label','Move item up');dn.setAttribute('aria-label','Move item down');
    actions.append(up,dn,button('Remove',()=>confirmAction('Remove this item from the draft?',()=>{arr.splice(i,1);mark();refresh();}),'delete small'));row.append(actions);
    if(Array.isArray(item))item.forEach((part,j)=>{if(Array.isArray(part))row.append(arrayEditor(part,tuple?.[j]||'Items',key));else row.append(basic('value',part,v=>item[j]=v,{label:tuple?.[j]||'Value '+(j+1)}));});
    else if(item&&typeof item==='object')row.append(formObject(item,key));
    else row.append(basic('value',item,v=>arr[i]=v,{label:human(key)+' '+(i+1)}));inside.append(row);
  });
  inside.append(button('+ Add item',()=>{arr.push(key==='media'?mediaItem():key==='links'?{label:'Learn more',href:'/'}:tuple?tuple.map((v,i)=>key==='areas'&&i===1?[]:''):'');mark();refresh();}));
 }refresh();return d;
}
function overview(){
 heading('Site overview','Manage the Dream2Makers website.');
 const hero=node('section','overview-hero'),txt=node('div'),im=node('img');im.src=state.settings.heroImage;im.alt='';txt.append(node('h2','',state.data.company.name),node('p','',state.data.company.tagline),button('Edit homepage',()=>go('pages','/')));hero.append(txt,im);main.append(hero);
 const metrics=node('div','metrics');for(const [k,v] of [['projects',state.data.projects.length],['divisions',state.data.divisions.length],['jobs',(state.data.jobs||[]).length],['researchEntries',state.data.researchEntries.length],['media',state.media.length]]){const b=button('',()=>go(k),'metric');b.append(node('strong','',String(v)),node('span','',titles[k]));metrics.append(b);}main.append(metrics,sectionTitle('Projects'));
 const list=node('div','list');state.data.projects.forEach((p,i)=>list.append(entry(p.title,p.status,()=>go('projects',i),p.image)));main.append(list);
}
function uniqueSlug(base,rows){let candidate=base,idx=1;while(rows.some(r=>r.slug===candidate))candidate=base+'-'+(++idx);return candidate;}
function collection(){
 const rows=state.data[current]??=[],label=labels[current];const i=Number(selection),item=selection!==null?rows[i]:null;
 if(item){
   main.append(button('← '+titles[current],()=>go(current),'back'));heading(item.title||item.name||item.label,'Edit '+label,current==='jobs'?button('View applicants',()=>go('applicants',item.slug),'soft'):null);
   const p=panel();p.append(formObject(item,current));
   const remove=()=>{if(current==='divisions'&&state.data.projects.some(p=>p.division===item.slug))throw Error('Assign its projects to another division before removing this division.');if(current==='categories'&&(item.slug==='all'||state.data.projects.some(p=>p.filter===item.slug)))throw Error('This category is required or still used by projects.');confirmAction('Remove this '+label+' from the draft?',()=>{rows.splice(i,1);mark();go(current);});};
   const cmd=node('div','tools');const move=shift=>{[rows[i],rows[i+shift]]=[rows[i+shift],rows[i]];mark();go(current,i+shift);};const up=button('Move earlier',()=>move(-1)),down=button('Move later',()=>move(1));up.disabled=i===0;down.disabled=i===rows.length-1;
   cmd.append(up,down,button('Remove '+label,remove,'delete'));p.append(cmd);main.append(p);return;
 }
 const add=()=>{const row=factories[current]();row.slug=uniqueSlug('new-'+label,rows);rows.push(row);mark();go(current,rows.length-1);};
 heading(titles[current],current==='jobs'?'Create, edit, publish, and remove open roles with salary packages.':null,button('+ Add '+label,add,'primary'));const search=node('input','search');search.placeholder='Search '+titles[current].toLowerCase();search.setAttribute('aria-label',search.placeholder);const list=node('div','list');
 function filter(){list.replaceChildren();rows.forEach((r,i)=>{const title=r.title||r.name||r.label;const sub=(r.published===false?'Draft · ':'')+(r.salaryPackage?r.salaryPackage+' · ':'')+(r.status||r.discipline||r.type||r.employmentType||r.slug);if((title+' '+r.slug).toLowerCase().includes(search.value.toLowerCase()))list.append(entry(title,sub,()=>go(current,i),r.image));});if(!list.children.length)list.append(node('p','empty','No matching entries.'));}search.oninput=filter;filter();main.append(search,list);
}
async function downloadApplicantsCsv(jobSlug){
 const q=jobSlug&&jobSlug!=='all'?'?job='+encodeURIComponent(jobSlug):'';
 const res=await fetch('/admin/api/applicants.csv'+q,{headers:authHeaders()});
 if(res.status===401&&authMode){authToken='';showAuthScreen(false);throw Error('Please sign in again.');}
 if(!res.ok){let msg='Could not export CSV.';try{const j=await res.json();if(j.error)msg=j.error;}catch{}throw Error(msg);}
 const blob=await res.blob();
 const url=URL.createObjectURL(blob);
 const a=document.createElement('a');
 a.href=url;
 a.download='dream2makers-applicants-'+(jobSlug&&jobSlug!=='all'?jobSlug:'all-jobs')+'.csv';
 document.body.append(a);
 a.click();
 a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),2000);
 notify('CSV downloaded.');
}
function showApplicantModal(app,refresh){
 const body=node('div');
 const meta=node('div','panel');
 const addRow=(label,value,isLink=false)=>{
   const p=node('p');p.style.marginBottom='10px';
   p.append(node('strong','',label+': '));
   if(isLink&&value&&/^https?:\/\//i.test(value)){const a=node('a','',value);a.href=value;a.target='_blank';a.rel='noopener noreferrer';a.style.color='var(--accent)';p.append(a);}
   else if(label==='Email'&&value){const a=node('a','',value);a.href='mailto:'+value;a.style.color='var(--accent)';p.append(a);}
   else p.append(document.createTextNode(value||'—'));
   meta.append(p);
 };
 addRow('Job role',app.jobTitle+' ('+app.jobSlug+')');
 addRow('Email',app.email);
 addRow('Phone',app.phone);
 addRow('Portfolio / Resume URL',app.portfolioUrl,true);
 addRow('Submitted',app.submittedAt?new Date(app.submittedAt).toLocaleString():'—');
 const note=node('div','panel');
 note.append(node('h3','','Cover note / experience'));
 const msg=node('p','muted',app.message||'');
 msg.style.whiteSpace='pre-wrap';
 note.append(msg);
 const tools=node('div','tools');
 tools.append(button('Remove applicant',()=>confirmAction('Permanently remove this application record?',async()=>{await api('applicants/delete',{id:app.id});notify('Applicant removed.');await refresh();}),'delete'));
 body.append(meta,note,tools);
 popup(app.name||'Applicant',body);
}
async function applicantsView(epoch){
 const selectedJob=selection||'all';
 const {applicants}=await api('applicants');
 if(epoch!==viewEpoch)return;
 const jobsBySlug=new Map((state.data.jobs||[]).map(j=>[j.slug,j.title]));
 const counts=new Map();
 for(const a of applicants)counts.set(a.jobSlug,(counts.get(a.jobSlug)||0)+1);
 const knownSlugs=new Set([...jobsBySlug.keys(),...counts.keys()]);
 const filtered=selectedJob==='all'?applicants:applicants.filter(a=>a.jobSlug===selectedJob);
 const actions=node('div','tools');
 actions.append(button('Refresh',()=>draw(),'secondary'),button('Download CSV',()=>downloadApplicantsCsv(selectedJob),'primary'));
 heading('Applicants','View candidates by job posting and export lists as CSV.',actions);
 const bar=node('div','panel'),row=node('div','field'),lbl=node('label','','Filter by job');
 const sel=node('select');
 const allOpt=node('option','','All jobs ('+applicants.length+')');allOpt.value='all';sel.append(allOpt);
 for(const slug of knownSlugs){
   const title=jobsBySlug.get(slug)||applicants.find(a=>a.jobSlug===slug)?.jobTitle||slug;
   const opt=node('option','',title+' ('+(counts.get(slug)||0)+')');
   opt.value=slug;sel.append(opt);
 }
 sel.value=knownSlugs.has(selectedJob)?selectedJob:'all';
 sel.onchange=()=>go('applicants',sel.value==='all'?null:sel.value);
 row.append(lbl,sel);bar.append(row);main.append(bar);
 const list=node('div','list');
 if(!filtered.length){
   list.append(node('p','empty',selectedJob==='all'?'No job applications received yet.':'No applications for this job yet.'));
 }else{
   for(const a of filtered){
     const when=a.submittedAt?new Date(a.submittedAt).toLocaleString():'';
     const sub=[a.jobTitle||a.jobSlug,a.email,when].filter(Boolean).join(' · ');
     list.append(entry(a.name,sub,()=>showApplicantModal(a,()=>draw())));
   }
 }
 main.append(list);
}
async function downloadEnquiriesCsv(type){
 const q=type&&type!=='all'?'?type='+encodeURIComponent(type):'';
 const res=await fetch('/admin/api/enquiries.csv'+q,{headers:authHeaders()});
 if(res.status===401&&authMode){authToken='';showAuthScreen(false);throw Error('Please sign in again.');}
 if(!res.ok){let msg='Could not export CSV.';try{const j=await res.json();if(j.error)msg=j.error;}catch{}throw Error(msg);}
 const blob=await res.blob();
 const url=URL.createObjectURL(blob);
 const a=document.createElement('a');
 a.href=url;
 a.download='dream2makers-enquiries-'+(type&&type!=='all'?type:'all')+'.csv';
 document.body.append(a);
 a.click();
 a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),2000);
 notify('CSV downloaded.');
}
function showEnquiryModal(item,refresh){
 const body=node('div');
 const meta=node('div','panel');
 const addRow=(label,value)=>{
   const p=node('p');p.style.marginBottom='10px';
   p.append(node('strong','',label+': '));
   if(label==='Email'&&value){const a=node('a','',value);a.href='mailto:'+value;a.style.color='var(--accent)';p.append(a);}
   else p.append(document.createTextNode(value||'—'));
   meta.append(p);
 };
 addRow('Enquiry type',item.typeLabel||item.type);
 addRow('Email',item.email);
 addRow('Organisation',item.organisation);
 addRow('Submitted',item.submittedAt?new Date(item.submittedAt).toLocaleString():'—');
 const note=node('div','panel');
 note.append(node('h3','','Message'));
 const msg=node('p','muted',item.message||'');
 msg.style.whiteSpace='pre-wrap';
 note.append(msg);
 const tools=node('div','tools');
 tools.append(button('Remove enquiry',()=>confirmAction('Permanently remove this enquiry record?',async()=>{await api('enquiries/delete',{id:item.id});notify('Enquiry removed.');await refresh();}),'delete'));
 body.append(meta,note,tools);
 popup(item.name||'Enquiry',body);
}
async function enquiriesView(epoch){
 const selectedType=selection||'all';
 const {enquiries}=await api('enquiries');
 if(epoch!==viewEpoch)return;
 const catLabels=new Map((state.data.contact?.categories||[]).map(c=>[c[0],c[1]]));
 const counts=new Map();
 for(const e of enquiries)counts.set(e.type,(counts.get(e.type)||0)+1);
 const knownTypes=new Set([...catLabels.keys(),...counts.keys()]);
 const filtered=selectedType==='all'?enquiries:enquiries.filter(e=>e.type===selectedType);
 const actions=node('div','tools');
 actions.append(button('Refresh',()=>draw(),'secondary'),button('Download CSV',()=>downloadEnquiriesCsv(selectedType),'primary'));
 heading('Enquiries','Messages submitted through the Contact page.',actions);
 const bar=node('div','panel'),row=node('div','field'),lbl=node('label','','Filter by category');
 const sel=node('select');
 const allOpt=node('option','','All enquiries ('+enquiries.length+')');allOpt.value='all';sel.append(allOpt);
 for(const key of knownTypes){
   const label=catLabels.get(key)||enquiries.find(e=>e.type===key)?.typeLabel||key;
   const opt=node('option','',label+' ('+(counts.get(key)||0)+')');
   opt.value=key;sel.append(opt);
 }
 sel.value=knownTypes.has(selectedType)?selectedType:'all';
 sel.onchange=()=>go('enquiries',sel.value==='all'?null:sel.value);
 row.append(lbl,sel);bar.append(row);main.append(bar);
 const list=node('div','list');
 if(!filtered.length){
   list.append(node('p','empty',selectedType==='all'?'No contact enquiries received yet.':'No enquiries in this category yet.'));
 }else{
   for(const e of filtered){
     const when=e.submittedAt?new Date(e.submittedAt).toLocaleString():'';
     const sub=[e.typeLabel||e.type,e.email,when].filter(Boolean).join(' · ');
     list.append(entry(e.name,sub,()=>showEnquiryModal(e,()=>draw())));
   }
 }
 main.append(list);
}
function mediaView(){heading('Media library','Upload pictures and videos, then choose them in any media field.',fileButton(()=>draw()));const grid=node('div','media-grid');for(const m of state.media)grid.append(mediaTile(m,()=>{const box=panel();const el=node(m.type==='video'?'video':'img');el.src=m.src;el.style.cssText='max-width:100%;max-height:38vh;display:block;margin:0 auto 15px';el.alt=m.name;if(m.type==='video')el.controls=true;box.append(el,basic('name',m.name,v=>m.name=v,{label:'Library name'}),node('p','muted',m.src));popup('Media details',box);}));main.append(grid);}
function globalFields(fields,edits){const container=node('div');for(const f of fields){container.append(basic('value',f.value,v=>edits[f.key]=v,{label:f.label,media:f.kind==='media'?'any':undefined,long:f.value.length>90}));}return container;}
function defaultConfig(path){return state.pages[path]??={order:[],hidden:[],blocks:[],edits:{}};}
async function pagesView(epoch){
 if(selection===null){
   const add=()=>{const body=panel(),p={title:'',path:'',kicker:'',description:''};body.append(formObject(p),button('Create page',()=>{if(!p.title.trim()||!/^\/(?:[a-z0-9-]+\/)+$/.test(p.path))throw Error('Enter a title and a page path such as /education/.');if(index.some(x=>x.path===p.path))throw Error('That page already exists.');state.newPages.push(p);mark();dialog.close();go('pages',p.path);},'primary'));popup('Create a page',body);};
   const index=await api('inspect',{state});if(epoch!==viewEpoch)return;heading('Pages & blocks','Choose a page to edit its sections, links, artwork and search metadata.',button('+ Add page',add,'primary'));const list=node('div','list');for(const p of index)list.append(entry(p.title,p.path,()=>go('pages',p.path)));main.append(list);return;
 }
 const path=selection,view=await api('inspect',{state,path});if(epoch!==viewEpoch)return;const cfg=defaultConfig(path);
 main.append(button('← All pages',()=>go('pages'),'back'));heading(view.title,path,button('+ Add block',()=>{const box=panel();const select=node('select');for(const [v,t] of Object.entries(blockTypes)){const o=node('option','',t);o.value=v;select.append(o);}box.append(select,button('Add block',()=>{const block=blockItem(select.value);cfg.blocks.push(block);cfg.order=[...view.blocks.map(b=>b.id),block.id];mark();dialog.close();draw();},'primary'));popup('Add a content block',box);},'primary'));
 const meta=panel('Search & sharing');meta.append(basic('title',view.title,v=>cfg.title=v,{label:'Page title'}),basic('description',view.description,v=>cfg.description=v,{label:'Meta description',long:true}));main.append(meta);
 const sec=panel('Page sections');for(const [i,b] of view.blocks.entries()){const row=node('div','block-row'+(b.hidden?' is-hidden':'')),details=node('details'),inside=node('div','inside');details.append(node('summary','',(i+1)+'. '+b.label+(b.hidden?' (hidden)':'')),inside);
   const custom=cfg.blocks.find(x=>x.id===b.id);details.ontoggle=()=>{if(details.open&&!inside.childElementCount){if(custom)inside.append(formObject(custom,'block'));else inside.append(globalFields(b.fields,cfg.edits[b.id]??={}));}};
   const bar=node('div','block-controls');const move=j=>{const ids=view.blocks.map(x=>x.id);[ids[i],ids[j]]=[ids[j],ids[i]];cfg.order=ids;mark();draw();};const up=button('↑',()=>move(i-1),'small'),dn=button('↓',()=>move(i+1),'small');up.disabled=i===0;dn.disabled=i===view.blocks.length-1;up.setAttribute('aria-label','Move section up');dn.setAttribute('aria-label','Move section down');bar.append(up,dn,button(b.hidden?'Show':'Hide',()=>{cfg.hidden=b.hidden?cfg.hidden.filter(x=>x!==b.id):[...cfg.hidden,b.id];mark();draw();},'small'));
   if(custom)bar.append(button('Remove',()=>confirmAction('Remove this block?',()=>{cfg.blocks=cfg.blocks.filter(x=>x.id!==b.id);cfg.order=cfg.order.filter(x=>x!==b.id);mark();draw();}),'delete small'));row.append(details,bar);sec.append(row);
 }main.append(sec);
 const own=state.newPages.find(p=>p.path===path);if(own)main.append(button('Remove page',()=>confirmAction('Remove this page? Also update any navigation links pointing to it.',()=>{state.newPages=state.newPages.filter(p=>p!==own);delete state.pages[path];mark();go('pages');}),'delete'));
}
async function settings(epoch){
 heading(titles[current]);
 if(current==='brand'){
  const p=panel('Brand identity');for(const k of ['name','legalName','qualifier','tagline','logo','description'])p.append(basic(k,state.data.company[k],v=>state.data.company[k]=v));main.append(p);
  const look=panel('Appearance & opening sequence');look.append(formObject(state.settings));main.append(look);return;
 }
 if(current==='contact'){const box=panel('Contact information and enquiry settings');box.append(formObject(state.data.contact,'contact'));main.append(box);return;}
 if(current==='navigation'){
  const p=panel('Main navigation');const links=arrayEditor(state.data.navigation,'navigation','');links.open=true;p.append(links);main.append(p);
  const fields=await api('inspect',{state,path:'@global'});if(epoch!==viewEpoch)return;
  for(const key of ['header','footer']){const d=node('details'),inside=node('div','inside');d.append(node('summary','',human(key)+' text and links'),inside);d.ontoggle=()=>{if(d.open&&!inside.childElementCount)inside.append(globalFields(fields[key],state.global[key]));};main.append(d);}return;
 }
 for(const [key,label] of Object.entries(copyGroups)){const d=node('details'),inside=node('div','inside');d.append(node('summary','',label),inside);d.ontoggle=()=>{if(d.open&&!inside.childElementCount)inside.append(Array.isArray(state.data[key])?arrayEditor(state.data[key],key,''):formObject(state.data[key],key));};main.append(d);}
}
async function draw(){
 const epoch=++viewEpoch;const hash=location.hash.slice(1),at=hash.indexOf('/');current=(at<0?hash:hash.slice(0,at))||'overview';if(!titles[current])current='overview';selection=at<0?null:decodeURIComponent(hash.slice(at+1));
 document.body.classList.remove('menu-open');$('#menu').setAttribute('aria-expanded','false');$('#crumb').textContent='Site editor / '+titles[current];document.querySelectorAll('.nav-item').forEach(a=>a.classList.toggle('active',a.dataset.tab===current));main.replaceChildren();window.scrollTo(0,0);
 try{if(current==='overview')overview();else if(factories[current])collection();else if(current==='applicants')await applicantsView(epoch);else if(current==='enquiries')await enquiriesView(epoch);else if(current==='pages')await pagesView(epoch);else if(current==='media')mediaView();else await settings(epoch);}catch(e){if(epoch===viewEpoch)main.append(node('p','panel',e.message));}
 updateStatus();
}
function showAuthScreen(needsSetup){
 state=null;dirty=false;
 $('#status').textContent=needsSetup?'Setup required':'Sign in';
 $('#save').disabled=true;$('#preview').disabled=true;
 const existing=$('#signout-btn');if(existing)existing.remove();
 const card=panel(needsSetup?'Set up owner access':'Owner sign in');
 card.style.maxWidth='460px';
 card.append(node('p','muted',needsSetup?'Create an admin password (at least 8 characters) to lock this site editor.':'Enter your admin password to manage website content, jobs, and applicants.'));
 const form=node('form');form.style.marginTop='18px';
 const pwWrap=node('div','field'),pwLabel=node('label','',needsSetup?'New admin password':'Admin password'),pw=node('input');
 pw.type='password';pw.required=true;pw.minLength=needsSetup?8:1;pw.autocomplete=needsSetup?'new-password':'current-password';
 pwWrap.append(pwLabel,pw);form.append(pwWrap);
 let confirmInput=null;
 if(needsSetup){
   const cWrap=node('div','field'),cLabel=node('label','','Confirm password');
   confirmInput=node('input');confirmInput.type='password';confirmInput.required=true;confirmInput.minLength=8;confirmInput.autocomplete='new-password';
   cWrap.append(cLabel,confirmInput);form.append(cWrap);
 }
 const submit=node('button','primary',needsSetup?'Create admin password':'Sign in');submit.type='submit';
 const err=node('p','muted','');err.style.color='var(--accent)';err.style.marginTop='10px';
 form.append(submit,err);
 form.onsubmit=async e=>{
   e.preventDefault();err.textContent='';
   if(needsSetup&&pw.value!==confirmInput.value){err.textContent='Passwords do not match.';return;}
   submit.disabled=true;
   try{
     const res=await fetch('/admin/api/auth/'+(needsSetup?'setup':'login'),{method:'POST',headers:{'Content-Type':'application/json','X-D2M-Editor':'1'},body:JSON.stringify({password:pw.value})});
     const data=await res.json().catch(()=>({}));
     if(!res.ok)throw Error(data.error||'Sign-in failed.');
     authToken=data.token||'';
     await bootEditor();
   }catch(error){err.textContent=error.message||'Could not sign in.';}finally{submit.disabled=false;}
 };
 card.append(form);
 main.replaceChildren(card);
}
async function bootEditor(){
 const record=await api('state');
 state=record.state;
 if(!Array.isArray(state.data.jobs))state.data.jobs=[];
 revision=record.revision;
 setupNav();
 await draw();
}
$('#save').onclick=async()=>{if(saving||!dirty)return;saving=true;updateStatus();document.body.inert=true;try{const r=await api('save',{state,revision});revision=r.revision;dirty=false;notify('Changes applied to the website.');}catch(e){notify(e.message,true);}finally{document.body.inert=false;saving=false;updateStatus();}};
$('#preview').onclick=async()=>{
 try{
  let path=current==='pages'&&selection?selection:'/';
  let draft=state;
  if(factories[current]&&selection!==null){
   const item=state.data[current][Number(selection)];
   if(item){
    path=entryPath(current,item.slug);
    if(item.published===false){
     draft=structuredClone(state);
     draft.data[current][Number(selection)].published=true;
    }
   }
  }
  const {html}=await api('preview',{state:draft,path});
  const frame=node('iframe');frame.title='Website preview';frame.setAttribute('sandbox','');
  frame.srcdoc=html.replace('<head>','<head><base href="'+location.origin+'/">');
  popup('Page preview',frame,true);
 }catch(e){notify(e.message,true);}
};
$('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',String(document.body.classList.toggle('menu-open')));
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
window.addEventListener('hashchange',()=>{if(state)draw();});
(async()=>{
 try{
  const authRes=await fetch('/admin/api/auth/status');
  if(authRes.ok){
    authMode=true;
    const info=await authRes.json();
    if(!info.authenticated){showAuthScreen(Boolean(info.needsSetup));return;}
  }
  await bootEditor();
 }catch(e){main.replaceChildren(node('h1','','Editor unavailable'),node('p','muted',e.message));}
})();
