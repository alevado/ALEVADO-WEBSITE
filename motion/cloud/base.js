import {initializeApp} from 'firebase/app'
import {getFirestore,connectFirestoreEmulator} from 'firebase/firestore'
export const app=initializeApp(__WEB_CONFIG__)
export const db=getFirestore(app)
if(__EMULATOR__)connectFirestoreEmulator(db,'127.0.0.1',8088)
