import {validPDF} from './pdf'
import {correspondence} from './mail'
import {mountStudio} from './studio.jsx'
import {app,db} from './base'
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged,browserSessionPersistence,setPersistence,connectAuthEmulator} from 'firebase/auth'
import {doc,getDocFromServer,serverTimestamp,runTransaction} from 'firebase/firestore'
import {validate} from '../../editor/validate.cjs'
const auth=getAuth(app)
if(__EMULATOR__)connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true})
const published=doc(db,'site/published'),privateSite=doc(db,'private/editor')
const root=document.querySelector('#app'),sheet=document.querySelector('dialog'),panel=sheet.firstElementChild
let detach=()=>{},message=''
function el(tag,text='',cls=''){
 const node=document.createElement(tag)
 node.className=cls;node.textContent=text;return node
}
function btn(label,fn,cls=''){
 const b=el('button',label,cls);b.type='button';b.onclick=fn;return b
}
function login(){
 detach();detach=()=>{}
 sheet.close();panel.replaceChildren();document.body.classList.remove('studio-active')
 sessionStorage.removeItem('site-preview')
 const wrap=el('div','','auth'),box=el('div'),card=el('section','','sheet signin')
 const info=el('p',message||'Use your authorised Google account to open the private workspace.')
 info.setAttribute('role','status')
 const enter=btn('Continue with Google',async()=>{
  if(!navigator.onLine){info.textContent='You’re offline. Reconnect before signing in.';return}
  enter.disabled=true
  info.textContent='Waiting for Google sign-in…'
  try{
   const provider=new GoogleAuthProvider()
   provider.setCustomParameters({prompt:'select_account'})
   await signInWithPopup(auth,provider)
  }catch(e){
   const errors={
    'auth/popup-closed-by-user':'Sign-in cancelled. You can try again.',
    'auth/popup-blocked':'Allow pop-ups for this site and try again.',
    'auth/too-many-requests':'Too many attempts. Wait a few minutes before trying again.',
    'auth/network-request-failed':'Connection lost. Reconnect and try again.'
   }
   info.textContent=errors[e.code]||'Google sign-in is unavailable. Please try again later.'
  }
  finally{enter.disabled=false}
 },'primary')
 card.append(el('small','ALEVADO   /   WORKSPACE'),el('h2','Administrator sign-in'),info,enter)
 box.append(el('div','','logo'),card);wrap.append(box);root.replaceChildren(wrap)
}
async function start(ready){
 await setPersistence(auth,browserSessionPersistence)
 onAuthStateChanged(auth,async user=>{
  if(!user){login();return}
  try{
   await getDocFromServer(privateSite)
   if(auth.currentUser?.uid!==user.uid)return
   message=''
   await ready()
  }catch(e){
   message=e.code==='permission-denied'?'Administrator access couldn’t be verified. Refresh this page and sign in with an authorised Google account.':'Unable to connect. Check your network and try again.'
   await signOut(auth)
  }
 })
}
function unpack(publicSnap,privateSnap){
 const {version=0,json}=publicSnap.data()||{}
 const state=privateSnap.data()||{}
 return {live:validate(json?JSON.parse(json):window.alevado),version,revision:state.revision||0,draft:state.draft?validate(JSON.parse(state.draft)):null,history:JSON.parse(state.history||'[]')}
}
async function api(action,body){
 if(action==='logout'){message='';return signOut(auth)}
 if(action==='data')return unpack(...await Promise.all([getDocFromServer(published),getDocFromServer(privateSite)]))
 const onlyTheme=action==='theme'
 const content=onlyTheme?null:validate(body.content),json=JSON.stringify(content)
 if(action==='preview'){
  sessionStorage.setItem('site-preview',json)
  return {url:'/?preview'}
 }
 if(!['draft','publish','theme'].includes(action))throw Error('Unsupported action.')
 return runTransaction(db,async tx=>{
  const state=unpack(await tx.get(published),await tx.get(privateSite))
  if(state.version!==body.version)throw Error('The website has changed. Reload before publishing.')
  if(state.revision!==(body.revision||0))throw Error('Another administrator saved changes. Reload before editing.')
  const revision=state.revision+1
  if(action==='draft'){tx.set(privateSite,{draft:json,revision},{merge:true});return {revision}}
  const history=[{time:new Date().toISOString(),content:state.live},...state.history].slice(0,8)
  while(new Blob([JSON.stringify(history)]).size>700000)history.pop()
  // An appearance change must never publish other pending edits or clear a saved draft.
  const recolour=site=>validate({...site,theme:body.theme,day:body.day})
  const live=onlyTheme?recolour(state.live):content
  const draft=onlyTheme&&state.draft?recolour(state.draft):null
  tx.set(privateSite,{history:JSON.stringify(history),draft:draft?JSON.stringify(draft):null,revision})
  tx.set(published,{json:JSON.stringify(live),codes:live.modules.map(m=>m[0]),version:state.version+1})
  return {live,revision,version:state.version+1,draft,history}
 })
}
const stages={contact:['New','Approved','Contacted','On hold','Closed'],course:['New','Approved','Contacted','Counselling','Enrolled','Completed','On hold','Closed'],project:['New','Approved','Contacted','Discovery','Proposal','Won','Lost','On hold','Closed']}
const date=t=>t?.toDate().toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})||'Pending'
function options(values){
 const sel=el('select')
 for(const value of values)sel.add(new Option(value,value))
 return sel
}
function detail(item,write,site,message){
 const {id,kind}=item
 const ref=doc(db,'enquiries',id),brief=doc(db,'briefs',id)
 const head=el('div','','row')
 head.append(el('strong',kind==='contact'?'Incoming message':kind==='project'?'Project enquiry':'Course enquiry'),btn('Close',()=>sheet.close()))
 const dl=el('dl'),notify=el('p','','feedback')
 notify.setAttribute('role','alert')
 const field=(title,value)=>{
  if(value==null||value==='')return
  dl.append(el('dt',title),el('dd',value))
 }
 field('Reference',id);field('Received',date(item.createdAt))
 field('Company',item.company);field('Contact',item.name);field('Email',item.email);field('Phone',item.phone)
 field('Subject',item.subject);field('Modules',item.modules.join(', '));field('Format',item.format);field('Background',item.background);field('Preferred time',item.preferredTime)
 field('Project type',item.projectType);field('Timeline',item.timeline);field('Description',item.description);field('Consent',item.consent?'Contact permitted':'No')
 if(item.updatedBy)field('Last updated',item.updatedBy+' · '+date(item.updatedAt))
 sheet.className='record'
 panel.replaceChildren(head,el('h2',item.company||item.name),dl)
 if(item.brief)panel.append(btn('Download '+item.brief,async()=>{
  try{
   const file=(await getDocFromServer(brief)).data().file.toUint8Array()
   if(!validPDF(file))throw Error()
   const a=el('a');a.href=URL.createObjectURL(new Blob([file],{type:'application/octet-stream'}))
   a.download='Brief-'+id+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  }catch{notify.textContent='The attachment is unavailable or invalid.'}
 }))
 const controls=el('div','','fields')
 function edit(label,input,value,max){
  const l=el('label',label)
  l.append(input);input.value=value||''
  if(max)input.maxLength=max
  if(input.tagName==='TEXTAREA')l.className='wide'
  controls.append(l);return input
 }
 const status=edit('Stage',options(stages[kind]),item.status)
 const follow=edit('Next follow-up',el('input'),item.followUp);follow.type='date'
 const owner=edit('Assigned to',el('input'),item.assignee,120)
 const notes=edit('Private notes',el('textarea'),item.notes,5000)
 const save=btn('Save changes',async()=>{
  save.disabled=true
  try{
   await runTransaction(db,async tx=>{
    const current=(await tx.get(ref)).data()
    if(!current||current.updatedAt?.toMillis()!==item.updatedAt?.toMillis())throw Error('conflict')
    tx.update(ref,{status:status.value,notes:notes.value,followUp:follow.value,assignee:owner.value,updatedBy:auth.currentUser.email,updatedAt:serverTimestamp()})
   })
   sheet.close();message('Enquiry changes saved.')
  }catch(e){notify.textContent=e.message==='conflict'?'This record changed. Reopen it before saving.':'Unable to save. Check the connection and try again.'}
  finally{save.disabled=false}
 },'primary')
 const remove=btn('Delete enquiry',async()=>{
  if(!confirm('Permanently delete this enquiry and its attachment?'))return
  try{await runTransaction(db,async tx=>{
    const current=(await tx.get(ref)).data()
    if(!current||current.updatedAt?.toMillis()!==item.updatedAt?.toMillis())throw Error('changed')
    tx.delete(ref);if(current.brief)tx.delete(brief)
   });sheet.close();message('Enquiry deleted.')}
  catch(e){notify.textContent=e.message==='changed'?'This record changed. Reopen it before deleting.':'Could not delete the enquiry. Check your connection and try again.'}
 },'remove')
 const actions=el('div','','row');actions.append(save,remove)
 const letter=btn('Create letter',()=>{sheet.close();write(item)})
 actions.insertBefore(letter,remove)
 panel.append(controls,notify,actions)
 const fields=()=>({status:status.value,notes:notes.value,assignee:owner.value,followUp:follow.value})
 panel.append(correspondence({db,auth,item,ref,fields,site,sheet,message}))
 sheet.showModal();sheet.scrollTop=0
}

function mount(editor){
 if(!auth.currentUser)return
 document.body.classList.add('studio-active')
 detach=mountStudio(root,{auth,db,detail,editor,stages})
}
window.alevadoOffice={api,mount,login,start,target:null}
