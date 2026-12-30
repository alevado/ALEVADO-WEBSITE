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
 await assertSucceeds(setDoc(ref(guest),lead))
 for(const data of [{consent:false},{modules:['BAD']},{email:'not valid'},{status:'Won'},{notes:'Not allowed'},{createdAt:new Date(0)}])await invalid(data)
 for(const db of [guest,account('outsider@example.com'),account('admin@example.com','password'),account('admin@example.com','google.com',false)]){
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
 await assertSucceeds(deleteDoc(ref(second)))
 console.log('PASS anonymous create, invalid form rejection, verified Google admins, private attachments, immutable contact data, publishing boundaries')
}finally{await test.cleanup()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
