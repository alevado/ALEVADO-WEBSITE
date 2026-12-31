const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild')
const root=path.resolve(__dirname,'../..'),out=path.join(root,process.argv.includes('--emulate')?'firebase-emulated':'firebase-generated'),site=path.join(out,'site')
const read=f=>fs.readFileSync(path.join(root,f),'utf8')
const emulator=process.argv.includes('--emulate')
const emails=emulator?['admin@example.com','second@example.com']:JSON.parse(read('admins.local.json'))
if(!Array.isArray(emails)||!emails.length||emails.some(email=>!/^[a-z0-9._+-]+@[a-z0-9.-]+$/.test(email)))throw Error('Invalid admin allowlist')
// Domain-restricted public browser identifier. No server credentials enter the bundle.
const siteKey=emulator?'':read('motion/cloud/recaptcha-site-key.txt').trim()
if(!emulator&&!/^[\w-]{30,100}$/.test(siteKey))throw Error('Invalid App Check site key')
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
// The HTML, preload and bootstrap must request the exact same release of each file.
const versioned=name=>{
 const hash=require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(site,name))).digest('hex').slice(0,16)
 return '/'+name+'?v='+hash
}
const css=read('motion/web-loop/styles.css')+'\ndialog output{overflow-wrap:anywhere;line-height:1.6}dialog form>p{grid-column:1/-1}dialog form select[multiple]{min-height:11em}'
write('styles.css',css)
const assets={css:versioned('styles.css'),motion:versioned('motion.js')}
fs.writeFileSync(path.join(out,'firestore.rules'),read('firestore.rules').replace('__ADMIN_EMAILS__',JSON.stringify(emails)))
for(const file of ['office','public']){
 esbuild.buildSync({entryPoints:[path.join(__dirname,file+'.js')],bundle:true,minify:true,legalComments:'linked',outfile:path.join(site,file+'.js'),define:{__PUBLIC_SITE_KEY__:JSON.stringify(siteKey),__WEB_CONFIG__:JSON.stringify(config),__EMULATOR__:JSON.stringify(emulator),__ASSETS__:JSON.stringify(assets)}})
}
write('index.html',read('motion/web-loop/index.html').replace('<meta name="robots" content="noindex,nofollow">','').replace('<head>','<head><link rel="preload" href="/motion.js" as="script">').replace('<body>', '<body><noscript><p style="position:fixed;inset:0;z-index:2147483647;margin:0;padding:15vh 8%;background:#10171e;color:white">Enable JavaScript and reload this page to open Alevado.</p></noscript>').replace('src="motion.js"','src="public.js"'))

write('admin.html',read('editor/admin.html').replace('Site editor','Admin').replace('<script defer src="/admin.js">','<meta name="robots" content="noindex,nofollow"><script defer src="/site.js"></script><script defer src="/office.js"></script><script defer src="/admin.js">'))
write('admin.css',read('editor/admin.css').replace('url(/font)','url(/fonts/manrope-latin-wght-normal.woff2)').replaceAll('url(/logo)','url(/brand/alevado.svg)')+read('motion/cloud/inbox.css')+read('motion/cloud/studio.css')+read('motion/cloud/correspondence.css')+read('motion/cloud/theme.css'))
for(const file of ['pdfmake.min.js','vfs_fonts.js'])write(file,fs.readFileSync(path.join(root,'motion/node_modules/pdfmake/build',file)))
write('404.html',read('motion/cloud/404.html'))
write('lounge.webp',fs.readFileSync(path.join(__dirname,'lounge.webp')))
if(emulator){
 const cfg=JSON.parse(read('firebase.json'))
 cfg.firestore.rules='firebase-emulated/firestore.rules'
 cfg.hosting.public='firebase-emulated/site'
 const csp=cfg.hosting.headers[0].headers.find(x=>x.key==='Content-Security-Policy')
 csp.value=csp.value.replace("; upgrade-insecure-requests","").replace("connect-src 'self'","connect-src 'self' http://127.0.0.1:8088 http://127.0.0.1:9099 ws://127.0.0.1:8088").replace("frame-src 'self'","frame-src 'self' http://127.0.0.1:9099")
 fs.writeFileSync(path.join(root,'firebase.emulator.json'),JSON.stringify(cfg))
}
write('admin.js',read('editor/admin.js'))
for(const page of ['index.html','admin.html']){
 const source=fs.readFileSync(path.join(site,page),'utf8')
 write(page,source.replace(/(src|href)="\/?((?:styles|admin)\.css|(?:public|office|admin|site|motion)\.js)"/g,
  (_,attr,name)=>attr+'="'+versioned(name)+'"'))
}
for(const name of ['public.js','office.js']){
 const code=fs.readFileSync(path.join(site,name),'utf8')
 if(!code.includes(config.projectId)||emails.some(email=>code.includes(email)))throw Error('Unexpected bundle settings')
}
console.log('Built',config.projectId,'with',emails.length,'private administrators')

