// Keep the first painted SVG outside React so the very same element can dock.
const fs=require('node:fs'),path=require('node:path')
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8')
let index=0
const logo=read('brand/alevado.svg')
 .replace('<svg ','<svg class="signature" ')
 .replace(/fill="#[a-f0-9]+"/gi,()=>`fill="currentColor" style="--index:${index++}"`)
if(index!==7)throw Error('Expected one path for each Alevado letter')
module.exports=read('index.html').replace('<!-- Alevado wordmark -->',logo)
