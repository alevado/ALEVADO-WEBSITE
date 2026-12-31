import {initializeApp} from 'firebase/app'
import {getFirestore,connectFirestoreEmulator} from 'firebase/firestore'
import {initializeAppCheck,ReCaptchaEnterpriseProvider} from 'firebase/app-check'
export const app=initializeApp(__WEB_CONFIG__)
if(!__EMULATOR__)initializeAppCheck(app,{
 provider:new ReCaptchaEnterpriseProvider(__PUBLIC_SITE_KEY__),
 isTokenAutoRefreshEnabled:true
})
export const db=getFirestore(app)
if(__EMULATOR__)connectFirestoreEmulator(db,'127.0.0.1',8088)
