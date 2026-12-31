import {GoogleAuthProvider,reauthenticateWithPopup} from 'firebase/auth'
import {runTransaction,serverTimestamp} from 'firebase/firestore'

const encode=value=>btoa(Array.from(new TextEncoder().encode(value),b=>String.fromCharCode(b)).join(''))
const safeAddress=s=>/^[a-z\d.!#$%&'*+/=?^_{}|~-]+@[a-z\d.-]+\.[a-z]{2,}$/i.test(s)
function mime(from,to,subject,body){
 if(!safeAddress(from)||!safeAddress(to))throw Error('address')
 const words=[]
 let word=''
 for(const ch of subject){
  if(encode(word+ch).length>56){words.push(word);word=''}
  word+=ch
 }
 words.push(word)
 const header=words.map(s=>'=?UTF-8?B?'+encode(s)+'?=').join('\r\n ')
 const message=['From: '+from,'To: '+to,'Subject: '+header,'MIME-Version: 1.0',
  'Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',
  encode(body.replace(/\r?\n/g,'\r\n')).match(/.{1,76}/g).join('\r\n')].join('\r\n')
 return encode(message).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}

function template(item,site){
 const courses=item.modules.map(code=>'SAP '+code).join(', ')
 let subject='Your message to '+site.name
 let text='Thank you for getting in touch. We have reviewed your message. Our team will follow up with you about your request.'
 if(item.kind==='course'){
  subject=courses+' training enquiry approved'
  text='Your training enquiry for '+courses+' has been approved. We will contact you to discuss the '+item.format.toLowerCase()+' sessions, available dates and enrolment steps.'
 }else if(item.kind==='project'){
  subject='Next steps for your SAP project'
  text='Thank you for sharing your project requirements. We would like to arrange a discovery call to discuss '+courses+' with your team. Please reply with two suitable times and your time zone.'
 }
 return {subject,body:'Dear '+item.name+',\n\n'+text+'\n\nReference '+item.id+'\n\nKind regards,\n'+[site.name,site.email,site.phone].filter(Boolean).join('\n')}
}

async function sendPermission(user){
 if(__EMULATOR__)return 'emulator'
 const provider=new GoogleAuthProvider()
 provider.addScope('https://www.googleapis.com/auth/gmail.send')
 provider.setCustomParameters({login_hint:user.email})
 const result=await reauthenticateWithPopup(user,provider)
 const token=GoogleAuthProvider.credentialFromResult(result)?.accessToken
 if(!token||result.user.uid!==user.uid)throw Error('permission')
 return token
}

async function rejection(response){
 const error=(await response.json().catch(()=>null))?.error
 const reasons=[...(error?.details||[]),...(error?.errors||[])].map(r=>r.reason)
 if(reasons.some(r=>['SERVICE_DISABLED','accessNotConfigured'].includes(r)))return 'The Gmail API is disabled for Alevado. Ask the project owner to enable it in Google Cloud.'
 if(response.status===429||reasons.some(r=>['rateLimitExceeded','userRateLimitExceeded','dailyLimitExceeded'].includes(r)))return 'Google’s sending limit was reached. Wait before trying again.'
 if(response.status===401||reasons.includes('ACCESS_TOKEN_SCOPE_INSUFFICIENT')||reasons.includes('insufficientPermissions'))return 'Sign in again and allow Gmail to send email on your behalf.'
 if(response.status===403)return 'Google denied permission to send email. Check the Gmail API and account permissions.'
 return 'Google declined this email. Check the recipient address and message.'
}

export function correspondence({db,auth,item,ref,fields,site,sheet,message}){
 const user=auth.currentUser,box=document.createElement('section')
 box.className='correspondence'
 const add=(tag,text='',parent=box)=>{
  const el=document.createElement(tag);el.textContent=text;parent.append(el);return el
 }
 const saved=item.reply
 add('h3',saved?'Approval email · '+saved.state:'Review and reply')
 add('p','From '+user.email+'  →  '+item.email)
 if(saved?.messageId)add('p','Gmail message ID · '+saved.messageId)
 if(saved)add('p',saved.sender+' · '+(saved.at?.toDate()?.toLocaleString()||'Pending'))
 if(!item.consent||!safeAddress(item.email)){add('p','Check the contact address and consent before replying.');return box}
 const draft=saved||template(item,site)
 const subject=add('input','',add('label','Subject'))
 subject.maxLength=160;subject.value=draft.subject
 const body=add('textarea','',add('label','Message'))
 body.rows=8;body.maxLength=6000;body.value=draft.body
 if(saved?.state.startsWith('Sent')){
  subject.readOnly=body.readOnly=true
  add('p','Approval reply recorded. Duplicate sending is disabled.')
  return box
 }
 const note=add('p');note.setAttribute('role','status')
 const waiting=['Sending','Unconfirmed'].includes(saved?.state)
 if(waiting)note.textContent='Delivery is uncertain. Check the original sender’s Sent folder before retrying.'
 else note.textContent='Approval applies to the enquiry. Review the text before sending from your Google account.'
 const actions=add('div');actions.className='mail-actions'
 const run=async mode=>{
  const letter={subject:subject.value.trim(),body:body.value.trim()}
  if(!letter.subject||!letter.body){note.textContent='Enter a subject and message.';return}
  if(waiting&&Date.now()-saved.at.toMillis()<120000){note.textContent='A send may still be in progress. Reopen this enquiry after two minutes.';return}
  if(mode==='draft'){
   if(waiting&&!confirm('Check the sender’s Sent folder first. Are you sure this reply was not sent?'))return
   const url='mailto:'+encodeURIComponent(item.email)+'?subject='+encodeURIComponent(letter.subject)+'&body='+encodeURIComponent(letter.body)
   location.href=url
   note.textContent='After sending in your email app, use “Record manual send” to update the inbox.'
   return
  }
  const manual=mode==='manual',approve=mode==='approve'
  if(!approve&&!confirm(manual?'Confirm you already sent this email to '+item.email+'?':(waiting?'Confirm that no message was sent previously. ':'')+'Approve and email '+item.email+' from '+user.email+'?'))return
  const values=fields()
  if(['New','On hold'].includes(values.status))values.status='Approved'
  const attempt=crypto.randomUUID()
  const update=async(state,messageId='',finish=false)=>runTransaction(db,async tx=>{
   const latest=(await tx.get(ref)).data()
   if(!latest||latest.email!==item.email||latest.consent!==true||auth.currentUser?.uid!==user.uid)throw Error('conflict')
   if(finish){
    if(latest.reply?.attempt!==attempt||latest.reply.state!=='Sending')throw Error('conflict')
   }else if(latest.updatedAt?.toMillis()!==item.updatedAt?.toMillis()||latest.reply?.state.startsWith('Sent'))throw Error('conflict')
   const next={...(finish?{}:values),updatedAt:serverTimestamp(),updatedBy:user.email}
   if(state)next.reply={...letter,sender:user.email,state,attempt,messageId,at:serverTimestamp()}
   tx.update(ref,next)
  })
  const locks=Array.from(sheet.querySelectorAll('button,input,select,textarea')).filter(b=>!b.disabled)
  locks.forEach(b=>b.disabled=true)
  let pending=false,accepted=false,declined=false
  try{
   if(approve||manual){await update(manual?'Sent manually':'');sheet.close();message(manual?'Reply marked as sent manually.':'Enquiry approved. No email was sent.');return}
   note.textContent='Waiting for Google permission…'
   const raw=mime(user.email,item.email,letter.subject,letter.body)
   const token=await sendPermission(user)
   if(!sheet.open||!box.isConnected)return
   await update('Sending')
   pending=true
   note.textContent='Sending approval…'
   const response=await fetch(__EMULATOR__?'/mock-gmail':'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',{
    method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify({raw}),signal:AbortSignal.timeout(30000),redirect:'error'
   })
   if(response.status>=400&&response.status<500&&response.status!==408){
    await update('Failed','',true)
    declined=true
    note.textContent='Approved, but no email was sent. '+await rejection(response)+' Reopen the enquiry to retry.'
    return
   }
   const id=(await response.json()).id
   if(!response.ok||typeof id!=='string'||!id.trim())throw Error('uncertain')
   accepted=true
   await update('Sent',id,true)
   note.textContent='Approved and sent to '+item.email+'.'
  }catch(e){
   if(pending){
    if(!accepted)await update('Unconfirmed','',true).catch(()=>{})
    note.textContent=accepted?'Google accepted the email. Check Sent before updating this record.':'Could not confirm delivery. Check Sent before retrying.'
   }else{
    const errors={
     'auth/popup-blocked':'Allow pop-ups for this site to authorise Gmail.',
     'auth/popup-closed-by-user':'The Google permission window was closed.',
     'auth/user-mismatch':'Choose the same Google account you used for Alevado.',
     'auth/network-request-failed':'Check your connection and try again.',
     'permission-denied':'Reload the inbox and verify your administrator access.'
    }
    note.textContent='Nothing sent. '+(e.message==='conflict'?'The enquiry changed. Reopen it to review the latest reply.':errors[e.code]||'Check Google permission and your connection, or use your email app.')
   }
  }finally{
   locks.forEach(b=>b.disabled=false)
   if(pending&&sheet.open&&box.isConnected){
    actions.replaceChildren()
    sheet.querySelectorAll('button:not(:first-child),.primary,.remove,input,textarea,select').forEach(b=>b.disabled=true)
    if(declined){
     const compose=add('button','Open email app',actions)
     compose.onclick=()=>run('draft')
    }
    const done=add('button','Done',actions);done.onclick=()=>sheet.close()
   }
  }
 }
 for(const [key,label] of [['send','Approve and send'],['approve','Approve only'],['draft','Open email app'],['manual','Record manual send']]){
  const b=add('button',label,actions)
  if(key==='send')b.className='primary'
  b.onclick=()=>run(key)
 }
 return box
}
