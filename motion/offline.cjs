const fs=require('node:fs')
const path=require('node:path')
const file=name=>fs.readFileSync(path.join(__dirname,name))
const mark=fs.existsSync(path.join(__dirname,'companies/sap.svg'))
function inlineAsset(name){
 if(!mark&&name==='companies/sap.svg')return ''
 const mime=name.endsWith('woff2')?'font/woff2':name.endsWith('.svg')?'image/svg+xml':name.endsWith('.webp')?'image/webp':'image/png'
 return 'data:'+mime+';base64,'+file(name).toString('base64')
}
const css=(file('motion.css').toString()+'\n'+file('finish.css').toString()).replace(/\.\.\/looks\/fonts\/[\w-]+\.woff2|modules\.png/g,inlineAsset)
const js=file('motion.js').toString().replace(/\.\.\/looks\/assets\/[\w-]+\.png|(?:frames|companies)\/[\w-]+\.(?:svg|webp|png)/g,inlineAsset).replace(/<\/script/gi,'<\\/script')
const notices=['motion.js.LEGAL.txt','../looks/fonts/manrope-LICENSE.txt','../looks/fonts/public-sans-LICENSE.txt'].map(n=>file(n).toString()).join('\n')
const posters=Object.fromEntries(fs.readdirSync(path.join(__dirname,'loops')).filter(n=>n.endsWith('.webp')).map(n=>[n.slice(0,-5),inlineAsset('loops/'+n)]))
const html=file('index.html').toString().replace('brand/favicon.svg',inlineAsset('brand/favicon.svg')).replace(/<link rel="preload"[^>]+>/,'')
 .replace('<link rel="stylesheet" href="glass.css">',()=>'<style>'+file('glass.css')+'</style><script>window.filmStills='+JSON.stringify(posters)+'</script>')
 .replace('<link rel="stylesheet" href="motion.css">',()=>'<style>'+css+'</style>')
 .replace('<link rel="stylesheet" href="finish.css">','')
 .replace('<link rel="stylesheet" href="cinema.css">',()=>'<style>'+file('cinema.css')+'</style>')
 .replace('<script defer src="motion.js"></script>','')
 .replace('<script src="site.js"></script>',()=>'<script id="published">'+file('site.js').toString().trim()+'</script>')
 .replace('</body>',()=>'<script type="text/plain" id="notices">'+notices+'</script><script>'+js+'</script></body>')
fs.writeFileSync(path.join(__dirname,'Alevado.html'),html)
