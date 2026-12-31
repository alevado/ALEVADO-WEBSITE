import {validate} from '../../editor/validate.cjs'
import {db} from './base'
import {doc,writeBatch,Bytes,serverTimestamp,onSnapshot} from 'firebase/firestore'
// An older HTML page may still reference the previous unversioned stylesheet.
// Keep it in place until the matching replacement has actually loaded.
const assets=__ASSETS__
function matchStyles(){
 const current=document.querySelector('link[rel="stylesheet"]')
 if(current?.href===new URL(assets.css,location.href).href&&current.sheet)return
 return new Promise(resolve=>{
  const link=document.createElement('link')
  link.rel='stylesheet'
  link.onload=()=>{current?.remove();resolve()}
  link.onerror=()=>{link.remove();resolve()}
  link.href=assets.css
  document.head.append(link)
 })
}
const stylesReady=matchStyles()
const live={submit}
const draft=location.search==='?preview'&&parent!==window
let started=false
async function start(site){
 if(started)return
 started=true
 window.alevado=validate(site||window.alevado)
 if(!draft)window.alevadoCloud=live
 const script=document.createElement('script')
 await stylesReady
 script.src=assets.motion
 document.head.append(script)
}
if(draft)start(JSON.parse(sessionStorage.getItem('site-preview')||'null'))
else{
 setTimeout(()=>start(),1800)
 onSnapshot(doc(db,'site/published'),snap=>{
  let site=window.alevado
  try{if(snap.exists())site=validate(JSON.parse(snap.data().json))}catch{return start()}
  if(!started)start(site)
  else{Object.assign(window.alevado,{theme:site.theme,day:site.day});live.theme?.(site)}
 },()=>start())
}
async function submit(form,project){
 if(form.dataset.sending)return
 const contact=project==='contact'
 if(contact)project=false
 const fields=new FormData(form),value=k=>String(fields.get(k)||'').trim()
 const out=form.querySelector('output')
 const data={kind:contact?'contact':project?'project':'course',status:'New',createdAt:serverTimestamp(),
  name:value(project?'Contact person':'Name'),email:value(project?'Work email':'Email'),
  phone:value('Phone'),modules:fields.getAll('modules'),consent:fields.has('consent')}
 const pdf=fields.get('brief')
 if(contact)Object.assign(data,{subject:value('Subject'),description:value('description')})
 else if(project)Object.assign(data,{company:value('Company'),projectType:value('Project type'),timeline:value('Timeline'),description:value('description'),brief:''})
 else Object.assign(data,{background:value('Background'),preferredTime:value('Preferred time'),format:value('format')})
 function report(s){out.textContent=s;out.scrollIntoView({block:'nearest'})}
 if(!navigator.onLine)return report('You are offline. Reconnect before sending.')
 if(!/^[+0-9() .-]+$/.test(data.phone)||data.phone.replace(/\D/g,'').length<7)return report('Enter a valid phone number, including your country code.')
 if(!/^[a-z\d.!#$%&'*+/=?^_`{|}~-]+@[a-z\d.-]+\.[a-z]{2,}$/i.test(data.email))return report('Enter a complete email address.')
 if(Object.entries(data).some(([key,val])=>key!=='brief'&&val===''))return report('Complete all required fields.')
 if(pdf?.name&&(!/\.pdf$/i.test(pdf.name)||pdf.size>768000||pdf.size<5||await pdf.slice(0,5).text()!=='%PDF-'))return report('Choose a PDF up to 750 KiB or remove the attachment.')
 if(form.dataset.sending)return
 form.dataset.sending='true'
 const id=form.dataset.reference||=crypto.randomUUID().replaceAll('-','')
 const pending=setTimeout(()=>report('Waiting for confirmation. Keep this window open. Your reference is '+id+'.'),7000)
 for(const el of form.elements)if(el!==out)el.disabled=true
 report('Sending your enquiry…')
 try{
  const batch=writeBatch(db)
  if(pdf?.name){
   data.brief=pdf.name.slice(0,-4).replace(/[^a-z0-9 _.-]/gi,'_').slice(0,130)+'.pdf'
   batch.set(doc(db,'briefs',id),{name:data.brief,file:Bytes.fromUint8Array(new Uint8Array(await pdf.arrayBuffer()))})
  }
  batch.set(doc(db,'enquiries',id),data)
  await batch.commit()
  form.replaceChildren(out)
  report('Thank you, '+data.name+'. We received your '+data.kind+' enquiry. Your reference is '+id+'.')
 }catch{
  for(const el of form.elements)el.disabled=false
  delete form.dataset.sending
  report('We couldn’t confirm your enquiry. Please try again or contact us directly.')
 }finally{clearTimeout(pending)}
}
