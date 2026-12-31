// Explicit public asset list. Credentials and the local editor stay out.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib')
module.exports=function web(esbuild){
 const root=path.join(__dirname,'web-loop')
 const data=name=>fs.readFileSync(path.join(__dirname,name))
 function put(name,bytes){
  const file=path.join(root,name)
  fs.mkdirSync(path.dirname(file),{recursive:true})
  fs.writeFileSync(file,bytes)
 }
 const css=esbuild.transformSync(['motion','finish','cinema','glass'].map(n=>data(n+'.css').toString()).join('\n')
  .replaceAll('../looks/','').replaceAll('@font-face{','@font-face{font-display:swap;'),{loader:'css',minify:true}).code
 const js=data('motion.js').toString().replaceAll('../looks/assets/','assets/')
 const html=data('index.html').toString()
  .replace(/<link rel="stylesheet"[^>]+>\s*/g,'')
  .replace('<script src="site.js"></script>',`<link rel="preload" href="fonts/manrope-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="styles.css">
<script defer src="site.js"></script>`)
 const {theme,day}=JSON.parse(data('site.js').toString().replace(/^window\.alevado=/,''))
 put('appearance.json',JSON.stringify({theme,day}))
 put('index.html',html)
 put('motion.js',js)
 put('styles.css',css)
 for(const name of ['site.js','motion.js.LEGAL.txt'])put(name,data(name))
 const artwork=data('brand/alevado.svg').toString()
 put('brand/favicon.svg',data('brand/favicon.svg'))
 put('brand/alevado.svg',artwork)
 put('brand/alevado-white.svg',artwork.replace(/fill="#[a-f0-9]+"/gi,'fill="#ffffff"'))
 put('brand/alevado-black.svg',artwork.replace(/fill="#[a-f0-9]+"/gi,'fill="#000000"'))
 for(const name of ['fonts/manrope-latin-wght-normal.woff2','fonts/public-sans-latin-wght-normal.woff2','fonts/manrope-LICENSE.txt','fonts/public-sans-LICENSE.txt'])put(name,data('../looks/'+name))
 for(const name of ['sap.svg','rntbci.svg','htc.png','tcs.svg','bosch.webp','hp.svg','accenture.svg','infosys.svg','deloitteDark.svg'])put('companies/'+name,data('companies/'+name))
 for(const [id,c] of Object.entries(require('./cues.json'))){
  for(const name of [id+'.mp4',...(c.shots.length?[id+'-0.webp']:[])]){
   const target=path.join(root,'loops',name)
   fs.mkdirSync(path.dirname(target),{recursive:true})
   fs.copyFileSync(path.join(__dirname,'loops',name),target)
  }
 }
 const bytes=Buffer.byteLength(js),gzip=zlib.gzipSync(js).length
 console.log('Web JS:',bytes,'bytes,',gzip,'bytes with gzip. CSS:',Buffer.byteLength(css),'bytes')
 if(gzip>105000)throw Error('Public script exceeds its 105 kB gzip budget.')
}
