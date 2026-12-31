'use strict'
const app=document.querySelector('#app'),modal=document.querySelector('dialog'),panel=document.querySelector('#dialogBody')
let session='',store,draft,page='Contact details',dirty=false,timer,lock=false,revision=0
const names={consulting:'Consulting',training:'Training',entry:'Who can join',outcomes:'Training outcomes',questions:'Common questions',contact:'Contact details'}
const office=window.alevadoOffice
const headings=['Contact details','Homepage','Labels','Media','Modules','Consulting','Training','Eligibility','Placements','FAQs','Appearance','Sections','History']
function node(tag,props={},...kids){
 const el=Object.assign(document.createElement(tag),props)
 for(const child of kids)if(child!=null)el.append(child)
 return el
}
const div=(cls,...kids)=>node('div',{className:cls},...kids)
const button=(text,click,cls='')=>node('button',{textContent:text,type:'button',onclick:click,className:cls})
function toast(text){const bar=document.querySelector('#notice');bar.textContent=text;clearTimeout(timer);timer=setTimeout(()=>bar.textContent='',6500)}
async function api(path,data={}){
 if(office)return office.api(path,data)
 const res=await fetch('/'+path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session},body:JSON.stringify(data)})
 const body=await res.json()
 if(!res.ok){
 if(res.status===401&&session){session='';modal.close();auth(false)}
 throw Error(body.error)
 }
 return body
}
const logo=()=>div('logo')
function auth(setup,qr){
 if(office)return office.login()
 const form=node('form',{className:'sheet'})
 const field=(text,key,type='text',auto='off')=>{
 const input=node('input',{type,required:true,name:key,autocomplete:auto})
 form.append(node('label',{},text,input))
 return input
 }
 form.append(node('h2',{},setup?'Set up administrator':'Administrator sign in'))
 if(setup&&!qr){
 form.append(node('p',{},'Enter the private setup code from the local editor window.'))
 field('Setup code','pair','password')
 }else{
 if(qr)form.append(node('p',{},'Scan this QR code with your authenticator app. Choose a password of at least 12 characters.'),node('img',{src:qr.qr,alt:'Authenticator enrollment QR code'}))
 const pass=field('Password','password','password',qr?'new-password':'current-password')
 pass.minLength=12;pass.maxLength=200
 const code=field('Authenticator code','code','text','one-time-code')
 code.pattern='[0-9]{6}';code.inputMode='numeric'
 }
 const go=node('button',{type:'submit',className:'primary'},setup?qr?'Activate account':'Continue':'Sign in')
 form.append(go)
 if(qr)form.append(button('Start again',()=>auth(true)))
 form.onsubmit=async e=>{
 e.preventDefault();go.disabled=true
 try{
 const data=Object.fromEntries(new FormData(form))
 if(setup&&!qr)return auth(true,await api('pair',data))
 const result=await api(qr?'enrol':'login',{...data,ticket:qr?.ticket})
 session=result.session
 const latest=await api('data')
 if(!dirty||!draft||store?.version!==latest.version)draft=structuredClone(latest.draft||latest.live)
 store=latest;render()
 }catch(err){toast(err.message)}finally{go.disabled=false}
 }
 app.replaceChildren(div('auth',div('',logo(),form)))
}
function update(){
 dirty=true;revision++
 const status=document.querySelector('#status');if(status)status.textContent='Unsaved changes'
}
function field(label,target,key,limit,kind='text',wide=false){
 const input=node(kind==='area'?'textarea':'input')
 if(kind!=='area')input.type=kind
 if(kind==='checkbox')input.checked=target[key]
 else input.value=target[key]
 if(limit)input.maxLength=limit
 input.oninput=()=>{target[key]=kind==='checkbox'?input.checked:kind==='number'?Number(input.value):input.value;update()}
 return node('label',{className:kind==='checkbox'?'check':wide?'wide':''},label,input)
}
function ask(title,text,go,label){
 modal.className=''
 panel.replaceChildren(node('h2',{},title),node('p',{},text),div('tools',button('Cancel',()=>modal.close()),button(label,()=>{modal.close();go()},'primary')))
 modal.showModal()
}
async function submit(action){
 if(lock)return
 lock=true
 const rev=revision
 try{
 const result=await api(action,{content:draft,version:store.version,revision:store.revision})
 if(action==='preview'){
 modal.className='preview'
 panel.replaceChildren(div('row',node('strong',{},'Draft preview'),button('Close',()=>modal.close())),node('iframe',{title:'Site preview',src:result.url}))
 modal.showModal()
 }else{
 if(action==='publish')store=result
 else {store.draft=structuredClone(draft);if(result.revision)store.revision=result.revision}
 if(rev===revision){
 dirty=false
 if(action==='publish')draft=structuredClone(store.live)
 render()
 }
 toast(action==='publish'?'Published. Colours update automatically. Reload to see text changes.':'Draft saved.')
 }
 }catch(err){toast(err.message)}finally{lock=false}
}
function list(container,key,labels,limits){
 const rows=draft[key]
 rows.forEach((row,i)=>{
 const block=node('article',{className:'fields'})
 block.append(div('row',node('strong',{},'Item '+(i+1)),...moves(rows,i),rows.length>1?button('Remove',()=>{rows.splice(i,1);update();render()}):null))
 if(key==='audience'||key==='employers')block.append(field(labels[0],rows,i,limits[0],'text',true))
 else labels.forEach((label,j)=>block.append(field(label,row,j,limits[j],j?'area':'text',true)))
 container.append(block)
 })
 if(rows.length<(key==='audience'?20:30))container.append(div('row',button('Add item',()=>{rows.push(['audience','employers'].includes(key)?'':['','']);update();render();document.querySelector('.fields article:last-of-type input').focus()})))
}
function moves(rows,i){
 return [-1,1].map(d=>{
 const b=button(d<0?'Move up':'Move down',()=>{rows.splice(i+d,0,rows.splice(i,1)[0]);update();render()})
 b.disabled=i+d<0||i+d>=rows.length;return b
 })
}
function render(){
 if(office&&!office.target)return
 const nav=node('nav')
 headings.forEach(label=>nav.append(button(label,()=>{page=label;render();scrollTo(0,0)},label===page?'active':'')))
 const rail=div('rail',logo(),nav,node('footer',{},node('a',{href:'/',target:'_blank',rel:'noopener'},'Open website ↗'),button('Sign out',()=>{
 async function leave(){try{await api('logout')}catch{}session='';dirty=false;store=null;draft=null;auth(false)}
 if(dirty)ask('Sign out?','Unsaved changes will be lost.',leave,'Sign out');else leave()
 })))
 const tools=div('tools',button('Preview',()=>submit('preview')),button('Save draft',()=>submit('draft')),button('Publish',()=>ask(office?'Publish to the website?':'Publish locally?',office?'This updates the live site and keeps a copy in History.':'This updates the website files on this computer and keeps a copy of the previous version in History.',()=>submit('publish'),'Publish now'),'primary'))
 const fields=div('sheet fields'),desc=node('p')
 const work=div('work',div('bar',node('small',{id:'status'},dirty?'Unsaved changes':store.draft?'Draft saved':office?'Published':'Published locally'),tools),node('h1',{},page),desc,fields)
 if(office)office.target.replaceChildren(work)
 else app.replaceChildren(div('layout',rail,work))
 const add=(...defs)=>defs.forEach(([label,key,n,type,wide])=>fields.append(field(label,draft,key,n,type,wide)))
 desc.textContent='Preview changes, then publish when ready.'
 switch(page){
 case 'Contact details':
 desc.textContent='Only completed fields appear on the website. Keep at least one phone number or email address.'
 add(['Phone including country code','phone',28,'tel'],['Contact email','email',150,'email'],['LinkedIn page','linkedin',280,'url'],['WhatsApp with country code','whatsapp',28,'tel'],['Address','address',300,'area',true],['Map link','map',500,'url',true],['Office hours','hours',140],['Contact heading','contact',44]);break
 case 'Homepage':
 add(['Company name','name',70],['Headline · use | for a line break','heading',48],['Introduction','description',145,'area',true],['Course button','course',17],['Project button','project',20],['Footer','footer',400,'area',true]);break
 case 'Labels':{
 const base={"consulting":"Implementation|Services","training":"Your Training|Journey","entry":"Who Can Join?","outcomes":"Training Outcomes","questions":"Common|Questions","employers":"Where our students work","trained":"Students trained online and in person","placed":"Students placed","finder":"Find a module","explore":"Explore SAP modules","menuModules":"Modules","menuConsulting":"Consulting","menuTraining":"Training","menuOutcomes":"Placements","menuQuestions":"FAQ","menuContact":"Contact us","menuHome":"Home","writeUs":"Send a message","send":"Send enquiry","finderHint":"Choose the area you work in or want to explore.","syllabus":"Course syllabus","suits":"Who it suits","topics":"Topics and processes","mini":"Sample project","career":"Career paths","support":"Consulting services","requirements":"Prerequisites","duration":"Duration","schedule":"Schedule","fee":"Fee","tour":"Explore SAP","menuSections":"Sections","menuCourses":"Modules","contactMessage":"Message","projectInfo":"Project description","selectCourse":"Select a module","format":"Format","interest":"Modules of interest","courseLabel":"Course"}
 draft.labels={...base,...draft.labels}
 desc.textContent='Update section headings and captions. Use | to split a heading across lines.'
 for(const [key,value] of Object.entries(base))fields.append(field((key.startsWith('menu')?'Navigation · ':'')+value.replace('|',' '),draft.labels,key,key.startsWith('menu')?14:60))
 break}
 case 'Media':{
 const slots=['hero',...draft.modules.map(row=>row[0].toLowerCase())]
 draft.films??={}
 desc.textContent='Choose the video for each section. The matching cover image will appear while the film loads.'
 for(const slot of slots){
 const select=node('select'),image=node('img',{alt:''})
 image.style.cssText='width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:14px'
 for(const id of ['hero','mm','sd','fico','pp','qm','ewm','vms','dbm'])select.append(node('option',{value:id},id==='hero'?'Homepage':'SAP '+id.toUpperCase()))
 select.value=draft.films[slot]||(['hero','mm','sd','fico','pp','qm','ewm','vms','dbm'].includes(slot)?slot:'hero')
 const cover=()=>{image.src='/loops/'+select.value+'-0.webp'}
 cover();select.onchange=()=>{draft.films[slot]=select.value;cover();update()}
 fields.append(node('label',{},slot==='hero'?'Homepage':'SAP '+slot.toUpperCase(),image,select))
 }
 break}
 case 'Modules':
 desc.textContent='Edit the course page, process walkthrough and syllabus. Save a draft or preview it before publishing.'
 if(draft.modules.length<16)fields.append(div('row',button('Add course',()=>{
 const code=prompt('Enter a unique SAP module code, such as PM or ABAP.')?.trim().toUpperCase()
 if(!code)return
 if(!/^[A-Z][A-Z0-9]{1,5}$/.test(code)||draft.modules.some(m=>m[0]===code))return toast('Use a unique code of 2–6 letters or digits.')
 draft.modules.push([code,'New course','','Plan|Prepare|Run|Review','|||','','','','','','slate',{units:[]}])
 draft.films??={};draft.films[code.toLowerCase()]='hero'
 update();render()
 const item=Array.from(document.querySelectorAll('.work details')).at(-1)
 item.open=true;item.querySelector('input').focus()
 },'primary')))
 draft.modules.forEach((row,index)=>{
 const block=div('fields'),info=row[11]??={units:[]}
 const redraw=()=>{update();render();const d=document.querySelectorAll('.work details')[draft.modules.indexOf(row)];if(d)d.open=true}
 block.append(div('row',node('strong',{},'SAP '+row[0]),...moves(draft.modules,index),draft.modules.length>1?button('Remove course',()=>ask('Remove SAP '+row[0]+'?', 'This removes it from the draft, including the module tour and enquiry options. Existing enquiries will remain.',()=>{
 draft.modules.splice(index,1);update();render()
 },'Remove'),'remove'):null))
 ;['','Module name','Overview','Step names','Step captions','Audience','Topics and processes','Mini-project','Career paths','Consulting services'].forEach((label,j)=>{
 if(!j)return
 if(j===3||j===4){
 const entries=row[j].split('|')
 entries.forEach((value,k)=>{
 const f=field((j===3?'Label ':'Caption ')+(k+1),entries,k,j===3?10:76,j===3?'text':'area')
 f.lastChild.addEventListener('input',()=>row[j]=entries.join('|'));block.append(f)
 })
 }else block.append(field(label,row,j,j===1?45:j===2?145:450,j===1?'text':'area',true))
 })
 for(const [key,label,n] of [['area','Module finder label',60],['duration','Duration',90],['schedule','Schedule and format',150],['fee','Fee and currency',90],['requirements','Prerequisites',400]]){
 info[key]??=''
 block.append(field(label+' (optional)',info,key,n,n>150?'area':'text',n>150))
 }
 block.append(div('row',node('strong',{},'Detailed syllabus'),info.units.length<24?button('Add unit',()=>{
 info.units.push(['','']);redraw()
 const inputs=document.querySelectorAll('.work details[open] input')
 inputs[inputs.length-1]?.focus()
 }):null))
 info.units.forEach((unit,n)=>{
 const move=d=>{info.units.splice(n+d,0,info.units.splice(n,1)[0]);redraw()}
 block.append(div('row',node('strong',{},'Unit '+(n+1)),n?button('Earlier',()=>move(-1)):null,n<info.units.length-1?button('Later',()=>move(1)):null,button('Remove unit',()=>{info.units.splice(n,1);redraw()})),
 field('Unit title',unit,0,100,'text',true),field('Learning objectives and practical work',unit,1,600,'area',true))
 })
 fields.append(node('details',{className:'course-edit'},node('summary',{},row[0]+' · '+row[1]),block))
 });break
 case 'Consulting':case 'Training':case 'FAQs':case 'Eligibility':
 list(fields,({Consulting:'services',Training:'lessons',FAQs:'faq',Eligibility:'audience'})[page],page==='FAQs'?['Question','Answer']:['Title','Description'],[120,600]);break
 case 'Placements':add(['Students trained','trained',0,'number'],['Students placed','placed',0,'number'])
 draft.employers??=["Renault Nissan Technology & Business Centre India","HTC Global Services","Tata Consultancy Services","Robert Bosch","HP","Accenture","Infosys","Deloitte","i-NOVATE Group"]
 desc.textContent='Reorder or add employers. Recognised company names display their logo. Other names appear as text.'
 list(fields,'employers',['Employer'],[90]);break
 case 'Appearance':{
 const select=node('select')
 ;['Azure','Viridian','Graphite','Slate'].forEach(name=>select.append(node('option',{},name)))
 select.selectedIndex=draft.theme;select.onchange=()=>{draft.theme=select.selectedIndex;update()}
 fields.append(node('label',{},'Website colour palette',select));add(['Use light mode','day',0,'checkbox'])
 desc.textContent='Publish to apply this palette and mode to all visitors. Open pages on this server update automatically.';break}
 case 'Sections':
 desc.textContent='Arrange the sections after the module tour. Hidden sections stay available to edit.'
 draft.custom??=[]
 if(draft.custom.length<12)fields.append(div('row',button('Add section',()=>{
 const id='extra-'+crypto.randomUUID()
 draft.custom.push({id,title:'New section',body:''})
 draft.sections.splice(Math.max(0,draft.sections.indexOf('contact')),0,id)
 update();render();Array.from(document.querySelectorAll('.work textarea')).at(-1)?.scrollIntoView({block:'center'})
 })))
 draft.sections.forEach((id,i)=>{
 const extra=draft.custom.find(x=>x.id===id)
 const check=node('input',{type:'checkbox',checked:!draft.hidden.includes(id),disabled:id==='contact'})
 check.onchange=()=>{draft.hidden=check.checked?draft.hidden.filter(x=>x!==id):[...draft.hidden,id];update()}
 fields.append(div('row',node('strong',{},names[id]||extra?.title),node('label',{className:'check'},'Visible',check),...moves(draft.sections,i)))
 if(extra)fields.append(field('Section title',extra,'title',60,'text',true),field('Section text',extra,'body',1200,'area',true),div('row',button('Remove section',()=>ask('Remove section?',extra.title,()=>{
 draft.custom=draft.custom.filter(x=>x.id!==id)
 draft.sections.splice(i,1);draft.hidden=draft.hidden.filter(x=>x!==id)
 update();render()
 },'Remove'))))
 });break
 case 'History':
 desc.textContent='Restore an earlier version into the editor. Publish to make it the current version.'
 ;[{content:store.live},...store.history].forEach(({time,content})=>fields.append(div('row',node('strong',{},time?new Date(time).toLocaleString():'Current website'),button('Restore',()=>ask('Restore this version?','This replaces changes in the editor only.',()=>{draft=structuredClone(content);update();if(!office)page=headings[0];render();toast('Restored to the draft. Preview or publish to apply.')},'Restore')))))
 }
}
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=true}}
document.addEventListener('keydown',e=>{if(session&&(!office||office.target)&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();submit('draft')}})
if(office)office.start(async()=>{
 session='authenticated';dirty=false
 store=await api('data')
 draft=structuredClone(store.draft||store.live)
 office.mount({headings,async publishTheme(theme,day){
  if(lock)throw Error('Wait until saving finishes.')
  lock=true
  try{
   const result=await api('theme',{theme,day,version:store.version,revision:store.revision})
   store=result
   draft.theme=theme;draft.day=day
  }finally{lock=false}
 },get draft(){return draft},get live(){return store.live},select(target,name){
  office.target=target
  page=name
  if(target)render()
 },leave(){if(!dirty||confirm('Discard unsaved changes and sign out?')){dirty=false;session='';draft=null;store=null;office.target=null;api('logout')}},pending:()=>dirty})
})
else api('state').then(data=>auth(data.setup)).catch(err=>toast(err.message))
