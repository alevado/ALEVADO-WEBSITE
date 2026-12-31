const path=require('path')
const fs=require('node:fs')
const toolDir=fs.existsSync(path.join(__dirname,'node_modules/esbuild'))?path.join(__dirname,'node_modules'):path.resolve(__dirname,'../.design-tools/node_modules')
const esbuild=require(path.join(toolDir,'esbuild'))
// Compile the master vector once, preserving a separate path for each animated letter.
const artwork=fs.readFileSync(path.join(__dirname,'brand/alevado.svg'),'utf8')
const viewBox=artwork.match(/viewBox="([^"]+)"/)?.[1]
const letters=Array.from(artwork.matchAll(/<path [^>]*\bd="([^"]+)"/g),m=>m[1])
if(!viewBox||letters.length!==7)throw Error('Check the Alevado wordmark paths')
esbuild.buildSync({entryPoints:[path.join(__dirname,'main.jsx')],bundle:true,minify:true,legalComments:'linked',define:{__ALEVADO_MARK__:JSON.stringify({viewBox,letters}),'process.env.NODE_ENV':'"production"'},nodePaths:[toolDir],outfile:path.join(__dirname,'motion.js')})
require('./offline.cjs')
require('./web.cjs')(esbuild)
