// Run after motion/cloud/build.cjs. A cached page must not mix the new dock
// with an earlier release of its CSS, including when it starts from a deep link.
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {createHash}=require('node:crypto')
const {join}=require('node:path')
const site=join(__dirname,'..',process.argv.includes('--emulate')?'firebase-emulated':'firebase-generated','site')
const read=name=>readFileSync(join(site,name))
for(const [page,names] of Object.entries({
 'index.html':['styles.css','motion.js','site.js','public.js'],
 'admin.html':['admin.css','site.js','office.js','admin.js']
})){
 const html=read(page).toString()
 for(const name of names){
  const hash=createHash('sha256').update(read(name)).digest('hex').slice(0,16)
  const url='/'+name+'?v='+hash
  assert.ok(html.includes('"'+url+'"'),page+' must reference the current '+name)
  if(name==='styles.css'||name==='motion.js')
   assert.ok(read('public.js').includes(url),'The bootstrap and HTML must agree on '+name)
 }
}
const headers=require('../firebase.json').hosting.headers
for(const path of ['/','/styles.css']){
 const rule=headers.find(r=>r.source===path)
 assert.match(rule?.headers.find(h=>h.key==='Cache-Control')?.value||'',/no-cache|no-store/)
}
console.log('PASS versioned CSS and scripts, matching public bootstrap and mandatory revalidation')
const missing=read('404.html').toString()
assert.match(missing,/Page not found/)
assert.match(missing,/href="\/"/)
for(const [,asset] of missing.matchAll(/(?:src="|url\()\/([a-zA-Z0-9._/-]+)/g))assert.ok(read(asset).length)
const policy=headers.find(r=>r.source==='**').headers.find(h=>h.key==='Content-Security-Policy').value
const connect=policy.split(';').find(d=>d.trim().startsWith('connect-src ')).split(/\s+/)
for(const bundle of ['public.js','office.js']){
 const source=read(bundle).toString()
 if(process.argv.includes('--emulate')){
  assert.ok(!source.includes('exchangeRecaptchaEnterpriseToken'))
  continue
 }
 assert.ok(source.includes('exchangeRecaptchaEnterpriseToken'))
 const hosts=source.match(/(?:[a-z-]+)?firebaseappcheck\.googleapis\.com/g)
 assert.ok(hosts?.length)
 for(const host of hosts)assert.ok(connect.includes('https://'+host),'CSP must allow the App Check SDK endpoint')
}
console.log('PASS recovery assets and Firebase App Check policy')
