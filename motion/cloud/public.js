import {validPDF} from './pdf'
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
 script.onerror=()=>{
  const notice=document.createElement('main'),retry=document.createElement('a')
  notice.className='load-error'
  notice.setAttribute('role','alert')
  notice.textContent='The page couldn’t load. Check your connection and try again.'
  retry.href='/'
  retry.textContent='Reload Alevado'
  notice.append(retry)
  document.body.replaceChildren(notice)
 }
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
const recent=new Map()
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
 function report(text,state='error'){
  out.dataset.state=state
  out.setAttribute('role',state==='error'?'alert':'status')
  out.textContent=text
  out.scrollIntoView({block:'nearest'})
 }
 if(!navigator.onLine)return report('You’re offline. Reconnect and send again. Your details are still here.')
 if(value('additional_site'))return report('We couldn’t verify this form. Turn off autofill and try again.')
 const digits=data.phone.replace(/\D/g,'')
 if(!/^[+0-9() .-]+$/.test(data.phone)||digits.length<7||digits.length>15)return report('Enter a phone number with 7 to 15 digits, including the country code.')
 if(!/^[a-z\d.!#$%&'*+/=?^_{}|~-]+@[a-z\d.-]+\.[a-z]{2,}$/i.test(data.email)||/^\s*\.|\.\.|\.\@|@[.-]/.test(data.email))return report('Enter a complete email address, such as name@example.com.')
 if(Object.entries(data).some(([key,val])=>key!=='brief'&&val==='')||!data.consent||(!contact&&!data.modules.length))return report('Complete all required fields and confirm that we may contact you.')
 const invalidFile='Choose a valid PDF up to 750 KiB or remove the attachment.'
 if(pdf?.name&&(!/\.pdf$/i.test(pdf.name)||pdf.size>768000))return report(invalidFile)
 form.dataset.sending='true'
 let pending,sent=false
 const controls=Array.from(form.elements).filter(el=>el!==out&&!el.disabled)
 for(const el of controls)el.disabled=true
 report('Sending…','pending')
 try{
  const id=form.dataset.reference||=crypto.randomUUID().replaceAll('-','')
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data.kind+':'+digits))
  const bucket=Array.from(new Uint8Array(hash,0,2),n=>n.toString(16).padStart(2,'0')).join('')
  if(recent.has(bucket))return report('We already received an enquiry of this type. Wait 30 seconds before sending another.')
  const batch=writeBatch(db)
  if(pdf?.name){
   const bytes=new Uint8Array(await pdf.arrayBuffer())
   if(!validPDF(bytes))return report(invalidFile)
   data.brief=(pdf.name.slice(0,-4).replace(/[^a-z0-9 _.-]/gi,'_').slice(0,130).trim()||'brief')+'.pdf'
   batch.set(doc(db,'briefs',id),{name:data.brief,file:Bytes.fromUint8Array(bytes)})
  }
  batch.set(doc(db,'enquiries',id),data)
  batch.set(doc(db,'throttle',bucket),{id,at:serverTimestamp()})
  pending=setTimeout(()=>report('Waiting for confirmation. Keep this window open. Your reference is '+id+'.','pending'),7000)
  await batch.commit()
  sent=true
  recent.set(bucket,true)
  setTimeout(()=>recent.delete(bucket),30000)
  form.replaceChildren(out)
  report('Thank you, '+data.name+'. We received your '+(contact?'message':data.kind+' enquiry')+'. Your reference is '+id+'.','success')
 }catch(e){
  const errors={
   'permission-denied':'We couldn’t verify this submission. Wait 30 seconds, check your details and try again. If the problem continues, contact us directly.',
   'resource-exhausted':'We’ve reached our submission limit. Please contact us directly or try again later.',
   'unavailable':'The service is temporarily unavailable. Check your connection and try again.',
   'unauthenticated':'Verification expired. Reload the page and try again.'
  }
  report(Object.hasOwn(errors,e.code)?errors[e.code]:'We couldn’t confirm delivery. Please try again or contact us directly.')
 }finally{
  clearTimeout(pending)
  if(!sent){
   for(const el of controls)el.disabled=false
   delete form.dataset.sending
  }
 }
}
