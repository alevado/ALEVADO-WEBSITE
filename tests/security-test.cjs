// Run against the isolated local demo project only.
const {initializeTestEnvironment,assertSucceeds,assertFails}=require('@firebase/rules-unit-testing')
const {collection,doc,serverTimestamp,getDoc,getDocs,setDoc,deleteDoc,updateDoc}=require('firebase/firestore')
;(async()=>{
const test=await initializeTestEnvironment({projectId:'demo-alevado',firestore:{host:'127.0.0.1',port:8088}})
try{
 const guest=test.unauthenticatedContext().firestore()
 const account=(email,provider='google.com',verified=true)=>test.authenticatedContext('test-'+Math.random(),{email,email_verified:verified,firebase:{sign_in_provider:provider}}).firestore()
 const first=account('admin@example.com'),second=account('second@example.com')
 const id=crypto.randomUUID().replaceAll('-','')
 const lead={kind:'course',name:'QA',phone:'+91 0000000000',email:'qa@example.com',modules:['MM'],consent:true,status:'New',createdAt:serverTimestamp(),background:'Operations',preferredTime:'Evening',format:'Online'}
 const ref=db=>doc(db,'enquiries',id)
 const invalid=data=>assertFails(setDoc(doc(guest,'enquiries',crypto.randomUUID().replaceAll('-','')),{...lead,...data}))
 const item=db=>doc(db,'workspace',id)
 const schedule={title:'Call',day:'2026-12-30',time:'13:00',type:'Schedule',status:'Planned',memo:'',amount:'',revision:1,updatedAt:serverTimestamp()}
 await assertSucceeds(setDoc(ref(guest),lead))
 for(const data of [{consent:false},{modules:['BAD']},{email:'not valid'},{status:'Won'},{notes:'Not allowed'},{createdAt:new Date(0)}])await invalid(data)
 for(const db of [guest,account('outsider@example.com'),account('admin@example.com','password'),account('admin@example.com','google.com',false)]){
  await assertFails(getDoc(item(db)))
  await assertFails(setDoc(item(db),schedule))
  await assertFails(getDoc(ref(db)))
  await assertFails(getDocs(collection(db,'enquiries')))
  await assertFails(getDoc(doc(db,'briefs',id)))
  await assertFails(getDoc(doc(db,'private/editor')))
  await assertFails(updateDoc(ref(db),{name:'edit'}))
  await assertFails(deleteDoc(ref(db)))
  await assertFails(setDoc(doc(db,'site/published'),{json:'{}',version:1}))
 }
 for(const db of [first,second]){
  await assertSucceeds(getDoc(ref(db)))
  await assertSucceeds(getDocs(collection(db,'enquiries')))
  await assertSucceeds(getDoc(doc(db,'private/editor')))
  await assertFails(updateDoc(ref(db),{email:'forged@example.com'}))
 }
 await assertFails(setDoc(item(first),{...schedule,status:'Paid'}))
 await assertSucceeds(setDoc(item(first),schedule))
 await assertSucceeds(getDoc(item(second)))
 await assertFails(updateDoc(item(second),{status:'Done',updatedAt:serverTimestamp()}))
 await assertSucceeds(updateDoc(item(second),{status:'Done',updatedAt:serverTimestamp(),revision:2}))
 await assertFails(updateDoc(ref(first),{status:'Won',notes:'',assignee:'',followUp:'',updatedAt:serverTimestamp(),updatedBy:'admin@example.com'}))
 await assertFails(setDoc(doc(first,'private/editor'),{draft:null,revision:2,unsafe:true}))
 const file=require('firebase/firestore').Bytes.fromUint8Array(new Uint8Array(10))
 await assertFails(setDoc(doc(guest,'briefs',id),{name:'orphan.pdf',file}))
 await assertSucceeds(deleteDoc(item(second)))
 await assertSucceeds(deleteDoc(ref(second)))
 console.log('PASS anonymous create, invalid form rejection, verified Google admins, private attachments, immutable contact data, publishing boundaries, workspace roles and conflicting edits')
}finally{await test.cleanup()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
