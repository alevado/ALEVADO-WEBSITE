// Make neutral, fast-start loops. Never write into the source directory.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process')
const cues=require('./cues.json')
const bundled=path.join(__dirname,'../.design-tools/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe')
const binary=process.env.FFMPEG||(fs.existsSync(bundled)?bundled:'ffmpeg')
const run=(...args)=>execFileSync(binary,['-hide_banner','-loglevel','error','-y',...args],{encoding:'utf8'})
const dir=path.join(__dirname,'loops'),originals=path.join(__dirname,'../vids')
fs.mkdirSync(dir,{recursive:true})
// Midtone RGB corrections in code values, rolling off towards black and white.
const tint={
 mm:[-8,-1,19],sd:[-4,0,11],fico:[-6,-2,19],pp:[-5,0,12],
 qm:[-2,0,6],ewm:[-6,-1,15],vms:[-5,-2,15],dbm:[-4,0,12],hero:[0,1,10]
}
for(const [id,c] of Object.entries(cues)){
 if(process.argv.length>2&&!process.argv.slice(2).includes(id))continue
 const src=path.join(originals,fs.readdirSync(originals).find(file=>file.endsWith(c.source+'_1080p.mp4')))
 const dst=path.join(dir,id+'.mp4')
 if(id==='glass'){
  run('-i',src,'-an','-c:v','copy','-movflags','+faststart',dst)
  continue
 }
 const curves=tint[id].map((v,i)=>'rgb'[i]+"='0/0 0.17/"+(.17+v*.40/255).toFixed(3)+" 0.53/"+(.53+v/255).toFixed(3)+" 0.84/"+(.84+v*.68/255).toFixed(3)+" 1/1'").join(':')
 const filter='scale=in_color_matrix=bt601,format=gbrp,curves='+curves+',scale=out_color_matrix=bt709,format=yuv420p'
 run('-i',src,'-vf',filter,'-an','-c:v','libx264','-preset','fast','-threads','4','-crf','16','-g','96','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',dst)
 run('-i',dst,'-vf',"select='"+'eq(n,'+c.shots[0][1]+')'+"'",'-vsync','0','-c:v','libwebp','-quality','92','-compression_level','3','-start_number','0',path.join(dir,id+'-%d.webp'))
 console.log(id,fs.statSync(dst).size)
}
