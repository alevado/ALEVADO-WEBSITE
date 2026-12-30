const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild')
const root=path.resolve(__dirname,'../..'),out=path.join(root,process.argv.includes('--emulate')?'firebase-emulated':'firebase-generated'),site=path.join(out,'site')
const read=f=>fs.readFileSync(path.join(root,f),'utf8')
const emulator=process.argv.includes('--emulate')
const emails=emulator?['admin@example.com','second@example.com']:JSON.parse(read('admins.local.json'))
if(!Array.isArray(emails)||!emails.length||emails.some(email=>!/^[a-z0-9._+-]+@[a-z0-9.-]+$/.test(email)))throw Error('Invalid admin allowlist')
const config=emulator?{projectId:'demo-alevado',apiKey:'fake-key',appId:'1:111:web:222',authDomain:'demo-alevado.firebaseapp.com'}:{}
if(!emulator){
 const text=read('firebasecred.txt')
 for(const field of ['apiKey','projectId','authDomain','appId','messagingSenderId']){
  const value=text.match(new RegExp(field+'\\s*:\\s*["\\x27]([a-zA-Z0-9._:-]+)["\\x27]'))?.[1]
  if(!value)throw Error('Missing '+field)
  config[field]=value
 }
 if(config.projectId!=='alevado-website'||config.authDomain!=='alevado-website.firebaseapp.com')throw Error('Wrong project')
}
require('../build.cjs')
fs.mkdirSync(site,{recursive:true})
fs.cpSync(path.join(root,'motion/web-loop'),site,{recursive:true})
const write=(name,bytes)=>fs.writeFileSync(path.join(site,name),bytes)
fs.writeFileSync(path.join(out,'firestore.rules'),read('firestore.rules').replace('__ADMIN_EMAILS__',JSON.stringify(emails)))
for(const file of ['office','public']){
 esbuild.buildSync({entryPoints:[path.join(__dirname,file+'.js')],bundle:true,minify:true,legalComments:'linked',outfile:path.join(site,file+'.js'),define:{__WEB_CONFIG__:JSON.stringify(config),__EMULATOR__:JSON.stringify(emulator)}})
}
write('index.html',read('motion/web-loop/index.html').replace('<meta name="robots" content="noindex,nofollow">','').replace('src="motion.js"','src="public.js"').replace('<div id="app"></div>','<div id="app"><div class="boot" aria-label="Loading Alevado"></div></div>'))
write('styles.css',read('motion/web-loop/styles.css')+'\n.boot{height:100svh;background:#14191e}.boot::after{content:"";display:block;height:100%;background:url(/assets/alevado-logo.png) center/55% auto no-repeat;filter:grayscale(1) invert(1)}dialog output{overflow-wrap:anywhere;line-height:1.6}dialog form>p{grid-column:1/-1}dialog form select[multiple]{min-height:11em}')
write('admin.html',read('editor/admin.html').replace('Site editor','Admin').replace('<script defer src="/admin.js">','<meta name="robots" content="noindex,nofollow"><script defer src="/site.js"></script><script defer src="/office.js"></script><script defer src="/admin.js">'))
write('admin.css',read('editor/admin.css').replace('url(/font)','url(/fonts/manrope-latin-wght-normal.woff2)').replace('url(/logo)','url(/assets/alevado-logo.png)')+read('motion/cloud/inbox.css')+read('motion/cloud/studio.css'))
write('lounge.webp',fs.readFileSync(path.join(__dirname,'lounge.webp')))
if(emulator){
 const cfg=JSON.parse(read('firebase.json'))
 cfg.firestore.rules='firebase-emulated/firestore.rules'
 cfg.hosting.public='firebase-emulated/site'
 const csp=cfg.hosting.headers[0].headers.find(x=>x.key==='Content-Security-Policy')
 csp.value=csp.value.replace("connect-src 'self'","connect-src 'self' http://127.0.0.1:8088 http://127.0.0.1:9099 ws://127.0.0.1:8088").replace("frame-src 'self'","frame-src 'self' http://127.0.0.1:9099")
 fs.writeFileSync(path.join(root,'firebase.emulator.json'),JSON.stringify(cfg))
}
write('admin.js',read('editor/admin.js'))
for(const name of ['index.html','admin.html']){
 const html=fs.readFileSync(path.join(site,name),'utf8')
 write(name,html.replace('<head>','<head><link rel="icon" href="/assets/alevado-logo.png">'))
}
for(const name of ['public.js','office.js']){
 const code=fs.readFileSync(path.join(site,name),'utf8')
 if(!code.includes(config.projectId)||emails.some(email=>code.includes(email)))throw Error('Unexpected bundle settings')
}
console.log('Built',config.projectId,'with',emails.length,'private administrators')

