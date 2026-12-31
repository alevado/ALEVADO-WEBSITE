'use strict'
function fail(message,status=400){throw Object.assign(new Error(message),{status})}
const syllabus=require('./syllabus.cjs')
const codes=['MM','SD','FICO','PP','QM','EWM','VMS','DBM']
const sections=['consulting','training','entry','outcomes','questions','contact']
function validate(input){
 const out={}
 const text=(v,n,field,optional=false)=>{
 if(typeof v!=='string'||(!optional&&!v.trim())||v.trim().length>n||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v))fail('Check '+field+' (maximum '+n+' characters).')
 return v.trim()
 }
 for(const [key,n] of Object.entries({name:70,phone:28,email:150,linkedin:280,address:300,map:500,hours:140,whatsapp:28,contact:44,heading:48,description:145,course:17,project:20,footer:400})){
 out[key]=text(input[key],n,key,['phone','email','linkedin','address','map','hours','whatsapp'].includes(key))
 }
 if(!out.email&&!out.phone)fail('Provide a contact email or phone number.')
 for(const key of ['phone','whatsapp'])if(out[key]&&(!/^\+?[\d ()-]+$/.test(out[key])||!/^\d{7,15}$/.test(out[key].replace(/\D/g,''))))fail('Check the '+key+' number.')
 if(out.email&&!/^[^\s@<>?#&]+@[^\s@<>?#&]+\.[^\s@<>?#&]+$/.test(out.email))fail('Check the contact email.')
 for(const key of ['map','linkedin'])if(out[key]){
 let link
 try{link=new URL(out[key])}catch{fail('Enter a complete HTTPS address for '+key+'.')}
 if(link.protocol!=='https:'||link.username||link.password||key==='linkedin'&&!/(^|\.)linkedin\.com$/i.test(link.hostname))fail('Check the '+key+' link. Use HTTPS.')
 out[key]=link.href
 }
 if(out.heading.split('|').length>2)fail('Use up to two heading lines.')
 for(const key of ['theme','placed','trained']){
 if(!Number.isInteger(input[key])||input[key]<0||input[key]>(key==='theme'?3:99999))fail('Check '+key+'.')
 out[key]=input[key]
 }
 out.day=input.day===true
 if(out.placed>out.trained)fail('Placements cannot exceed students trained.')
 function list(key,min,max){
 const rows=input[key]
 if(!Array.isArray(rows)||rows.length<min||rows.length>max)fail('Check '+key+'.')
 return rows
 }
 out.employers=input.employers===undefined?["Renault Nissan Technology & Business Centre India","HTC Global Services","Tata Consultancy Services","Robert Bosch","HP","Accenture","Infosys","Deloitte","i-NOVATE Group"]:list('employers',1,30).map(v=>text(v,90,'employer'))
 out.labels={}
 for(const [key,fallback] of Object.entries({"consulting":"Implementation|Services","training":"Your Training|Journey","entry":"Who Can Join?","outcomes":"Training Outcomes","questions":"Common|Questions","employers":"Where our students work","trained":"Students trained online and in person","placed":"Students placed","finder":"Find a module","explore":"Explore SAP modules","menuModules":"Modules","menuConsulting":"Consulting","menuTraining":"Training","menuOutcomes":"Placements","menuQuestions":"FAQ","menuContact":"Contact us","menuHome":"Home","writeUs":"Send a message","send":"Send enquiry","finderHint":"Choose the area you work in or want to explore.","syllabus":"Course syllabus","suits":"Who it suits","topics":"Topics and processes","mini":"Sample project","career":"Career paths","support":"Consulting services","requirements":"Prerequisites","duration":"Duration","schedule":"Schedule","fee":"Fee","tour":"Explore SAP","menuSections":"Sections","menuCourses":"Modules","contactMessage":"Message","projectInfo":"Project description","selectCourse":"Select a module","format":"Format","interest":"Modules of interest","courseLabel":"Course"}))out.labels[key]=text(input.labels?.[key]??fallback,key.startsWith("menu")?14:60,key)
 const files=['hero',...codes.map(c=>c.toLowerCase())]
 const catalog=list('modules',1,16)
 const ids=catalog.map(row=>row[0])
 const reserved=['HOME','HERO','APP','FACTORY','ENTRY','MENU','NAME','ID','LENGTH','TOP','PARENT','SELF','CLOSE','OPEN','FRAMES','STATUS','ORIGIN']
 if(new Set(ids).size!==ids.length||ids.some(id=>typeof id!=='string'||!/^[A-Z][A-Z0-9]{1,5}$/.test(id)||reserved.includes(id)))
  fail('Use unique SAP codes with 2–6 capital letters or digits, starting with a letter.')
 out.films={}
 for(const slot of ['hero',...ids.map(id=>id.toLowerCase())]){
 const file=input.films?.[slot]??(files.includes(slot)?slot:'hero')
 if(!files.includes(file))fail('Select a video from the media library.')
 out.films[slot]=file
 }
 if(input.custom!=null&&(!Array.isArray(input.custom)||input.custom.length>12))fail('Up to 12 additional sections are supported.')
 out.custom=(input.custom??[]).map(x=>{
 const id=text(x.id,44,'section ID')
 if(!/^extra-[a-z0-9-]+$/.test(id))fail('Invalid section ID.')
 return {id,title:text(x.title,60,'section title'),body:text(x.body,1200,'section text')}
 })
 const all=[...sections,...out.custom.map(x=>x.id)]
 out.sections=list('sections',all.length,all.length);out.hidden=list('hidden',0,all.length-1)
 if(new Set(out.sections).size!==all.length||[...out.sections,...out.hidden].some(s=>!all.includes(s))||out.hidden.includes('contact'))fail('Keep the contact section available and each section listed once.')
 for(const key of ['faq','services','lessons'])out[key]=list(key,1,30).map(row=>[text(row[0],120,key),text(row[1],600,key)])
 out.audience=list('audience',1,20).map(v=>text(v,150,'audience'))
 out.modules=catalog.map(row=>{
 const info={}
 for(const [key,max] of Object.entries({duration:90,fee:90,schedule:150,requirements:400,area:60}))
  info[key]=text(row[11]?.[key]??'',max,key,true)
 const units=row[11]?.units??syllabus[row[0]]??[]
 if(!Array.isArray(units)||units.length>24)fail('Use up to 24 syllabus units per course.')
 info.units=units.map(u=>[text(u[0],100,'unit title'),text(u[1],600,'unit content')])
 const pieces=(j,n)=>{
 const values=text(row[j],450,'process').split('|')
 if(values.length!==4)fail('Each module needs four process steps.')
 return values.map(value=>text(value,n,row[0]+' process')).join('|')
 }
 return [row[0],text(row[1],45,'module title'),text(row[2],145,'module description'),pieces(3,10),pieces(4,76),...[5,6,7,8,9].map(j=>text(row[j],450,row[0])),text(row[10],12,'grade'),info]
 })
 if(JSON.stringify(out).length>=98000)fail('The draft exceeds the website storage limit. Shorten the content before saving.')
 return out
}
module.exports={validate,fail}
