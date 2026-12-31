'use strict'
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto')
const OTP=require('otpauth'), QR=require('qrcode')
const token=()=>crypto.randomBytes(32).toString('base64url')
const hash=(password,salt)=>crypto.scryptSync(password,salt,64,{N:32768,r:8,p:2,maxmem:67108864})
const {validate,fail}=require('./validate.cjs')
function editor(root=path.resolve(__dirname,'..')){
 const dir=path.join(root,'.alevado-admin'),motion=path.join(root,'motion')
 const secretFile=path.join(dir,'access.json'),draftFile=path.join(dir,'draft.json'),historyFile=path.join(dir,'history.json')
 const contentFile=path.join(motion,'site.js'),page=path.join(motion,'Alevado.html')
 fs.mkdirSync(dir,{recursive:true,mode:0o700})
 const read=p=>fs.readFileSync(p,'utf8')
 const stored=(p,fallback)=>fs.existsSync(p)?JSON.parse(read(p)):fallback
 function atomic(p,data){
 const tmp=p+'.'+token()+'.tmp'
 fs.writeFileSync(tmp,data,{mode:0o600,flag:'wx'})
 fs.renameSync(tmp,p)
 }
 function write(p,data){atomic(p,JSON.stringify(data))}
 const current=()=>JSON.parse(read(contentFile).replace(/^window\.alevado=/,''))
 const serialize=data=>'window.alevado='+JSON.stringify(data,null,2).replace(/</g,'\\u003c')+'\n'
 const attach=data=>{
 const template=read(page),marker=/<script id="published">[\s\S]*?<\/script>/
 if(!marker.test(template))fail('Rebuild the preview before publishing.')
 return template.replace(marker,()=>'<script id="published">'+serialize(data)+'</script>')
 }
 const version=()=>crypto.createHash('sha256').update(read(contentFile)).digest('hex')
 const summary=()=>({live:current(),draft:stored(draftFile,null),history:stored(historyFile,[]),version:version()})
 let user=stored(secretFile,null),pair=user?'':crypto.randomBytes(6).toString('hex'),pending,session='',expires=0,attempts=[],preview
 const otp=secret=>new OTP.TOTP({issuer:'Alevado',label:'Local administrator',period:30,digits:6,secret})
 function sessionStart(){session=token();expires=Date.now()+1800000;attempts=[];return {session}}
 const server=http.createServer(async(req,res)=>{
 const host='127.0.0.1:'+server.address().port
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; frame-src blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"}
 function send(value,status=200,type='application/json'){
 res.writeHead(status,{...headers,'Content-Type':type})
 res.end(type==='application/json'?JSON.stringify(value):value)
 }
 try{
 if(req.headers.host!==host)fail('Local access only.',403)
 const key=req.url
 if(req.method==='GET'&&key==='/appearance.json'){
 const {theme,day}=current()
 return send({theme,day})
 }
 if(key==='/favicon.ico')return send('',204,'text/plain')
 // The standalone file and tokenised preview share only these public media assets.
 const media=key.match(/^\/(?:preview\/)?(media|reel|loops)\/((?:hero|glass|mm|sd|fico|pp|qm|ewm|vms|dbm)(?:\.mp4|-[0-3]\.webp))$/)
 if(media&&['GET','HEAD'].includes(req.method)){
 const file=path.join(motion,media[1],media[2])
 if(!fs.existsSync(file))fail('Not found.',404)
 const {size}=fs.statSync(file)
 let start=0,end=size-1
 const range=req.headers.range
 if(range){
 const match=/^bytes=(\d*)-(\d*)$/.exec(range)
 if(match){
 start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]))
 if(match[1]&&match[2])end=Math.min(end,Number(match[2]))
 }
 if(!match||start>end){headers['Content-Range']='bytes */'+size;return send('',416,'text/plain')}
 headers['Content-Range']='bytes '+start+'-'+end+'/'+size
 }
 res.writeHead(range?206:200,{...headers,'Content-Type':file.endsWith('.mp4')?'video/mp4':'image/webp','Content-Length':end-start+1,'Accept-Ranges':'bytes','Cache-Control':'private, max-age=3600'})
 if(req.method==='HEAD')return res.end()
 fs.createReadStream(file,{start,end}).on('error',()=>res.destroy()).pipe(res)
 return
 }
 if(req.method==='GET'){
 const assets=new Map([['/admin',['admin.html','text/html; charset=utf-8']],['/admin.css',['admin.css','text/css']],['/admin.js',['admin.js','text/javascript']],['/font',['../looks/fonts/manrope-latin-wght-normal.woff2','font/woff2']],['/logo',['../motion/brand/alevado.svg','image/svg+xml']],['/brand/favicon.svg',['../motion/brand/favicon.svg','image/svg+xml']]])
 if(key==='/'||(preview&&key===preview.url&&session&&Date.now()<Math.min(preview.until,expires))){
 const html=key==='/'?read(page):preview.html
 if(key!=='/')preview=null
 headers['Content-Security-Policy']="default-src 'none'; img-src 'self' data:; media-src 'self' blob:; connect-src 'self'; font-src data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'self'; form-action 'none'"
 headers['X-Frame-Options']='SAMEORIGIN'
 return send(html,200,'text/html; charset=utf-8')
 }
 if(key==='/admin')headers['Content-Security-Policy']=headers['Content-Security-Policy'].replace('frame-src blob:',"frame-src 'self'")
 if(!assets.has(key))fail('Not found.',404)
 const [filename,type]=assets.get(key)
 return send(fs.readFileSync(path.join(__dirname,filename)),200,type)
 }
 if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')fail('Local access only.',403)
 let bytes=0,parts=[]
 for await(const chunk of req){bytes+=chunk.length;if(bytes>150000)fail('Request too large.',413);parts.push(chunk)}
 let body
 try{body=JSON.parse(Buffer.concat(parts).toString())}catch{fail('Invalid request.')}
 if(!body||typeof body!=='object')fail('Invalid request.')
 if(key==='/state')return send({setup:!user})
 if(['/pair','/enrol','/login'].includes(key)){
 attempts=attempts.filter(t=>t>Date.now()-60000)
 if(attempts.length>=8)fail('Wait one minute before trying again.',429)
 attempts.push(Date.now())
 if(!user&&key==='/pair'&&body.pair===pair){
 const secret=new OTP.Secret({size:20}),ticket=token()
 pending={ticket,secret:secret.base32,until:Date.now()+300000}
 return send({ticket,qr:await QR.toDataURL(otp(secret).toString(),{margin:2,width:192})})
 }
 if(!user&&key==='/enrol'&&pending&&body.ticket===pending.ticket&&Date.now()<pending.until){
 if(typeof body.password!=='string'||body.password.length<12||body.password.length>200)fail('Use a password of 12 to 200 characters.')
 if(otp(pending.secret).validate({token:String(body.code),window:0})!==0)fail('Check the six-digit code and device time.')
 const salt=token()
 const record={salt,password:hash(body.password,salt).toString('hex'),secret:pending.secret,last:Math.floor(Date.now()/30000)}
 fs.writeFileSync(secretFile,JSON.stringify(record),{mode:0o600,flag:'wx'})
 user=record;pending=null;pair=''
 return send(sessionStart())
 }
 if(user&&key==='/login'&&typeof body.password==='string'&&body.password.length<=200){
 const now=Math.floor(Date.now()/30000)
 if(crypto.timingSafeEqual(hash(body.password,user.salt),Buffer.from(user.password,'hex'))&&otp(user.secret).validate({token:String(body.code),window:0})===0&&now>user.last){
 user.last=now;write(secretFile,user);return send(sessionStart())
 }
 }
 fail('Check your details and use a fresh code.',401)
 }
 if(!session||Date.now()>expires||req.headers.authorization!=='Bearer '+session)fail('Sign in to continue.',401)
 expires=Date.now()+1800000
 if(key==='/logout'){session='';preview=null;return send({})}
 if(key==='/data')return send(summary())
 if(!['/draft','/publish','/preview'].includes(key))fail('Not found.',404)
 if(body.version!==version())fail('Published content changed. Reload before saving.',409)
 const data=validate(body.content)
 if(key==='/preview'){
 preview={url:'/preview/'+token(),html:attach(data),until:Date.now()+30000}
 return send({url:preview.url})
 }
 if(key==='/draft'){write(draftFile,data);return send({ok:true})}
 const old=current(),html=attach(data)
 const snapshots=[{time:new Date().toISOString(),content:old},...stored(historyFile,[])].slice(0,12)
 write(historyFile,snapshots)
 atomic(contentFile,serialize(data))
 const web=path.join(motion,'web-loop')
 const targets=[[contentFile,serialize(data)],[page,html]]
 if(fs.existsSync(path.join(web,'index.html'))){
 targets.push([path.join(web,'site.js'),serialize(data)],[path.join(web,'appearance.json'),JSON.stringify({theme:data.theme,day:data.day})])
 }
 const done=[]
 try{
 for(const [file,value] of targets){
 const previous=fs.existsSync(file)?read(file):null
 atomic(file,value)
 done.push([file,previous])
 }
 }catch(error){
 for(const [file,previous] of done.reverse())if(previous!==null)atomic(file,previous)
 throw error
 }
 write(draftFile,null)
 send(summary())
 }catch(error){send({error:error.status?error.message:'Could not complete the request. Check project files and permissions.'},error.status||500)}
 })
 return {server,pair}
}
module.exports={editor,validate}
if(require.main===module){
 const {server,pair}=editor()
 server.on('error',()=>console.error('Could not open port 48761. Check whether the editor is already running.'))
 server.listen(48761,'127.0.0.1',()=>{
 console.log('Alevado Consulting   /   Local site editor\n\nOpen http://127.0.0.1:48761/admin\n')
 if(pair)console.log('Private first-run setup code   '+pair+'\n')
 console.log('Keep this window open while editing. Press Ctrl+C to stop.')
 })
}
