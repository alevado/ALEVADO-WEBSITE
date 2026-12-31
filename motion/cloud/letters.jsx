import React,{useState,useRef} from 'react'
import {Download,FilePlus2,Signature} from 'lucide-react'
import {dayKey} from './metrics'

const templates=['General letter','Course completion','Enrolment confirmation','Project proposal','Service agreement','Experience letter']
function wording(type,name,project){
 const person=name||'[full name]',course=project||'[course name]'
 switch(type){
  case 'Course completion':return ['Certificate of course completion','To whom it may concern,','This is to confirm that **'+person+'** successfully completed **'+course+'** from [start date] to [end date].\n\nThe programme covered [topics and practical work]. The participant completed [project or assessment].\n\nPlease contact us if you need to verify this letter.']
  case 'Enrolment confirmation':return ['Confirmation of enrolment', 'Dear '+person+',','We are pleased to confirm your place on **'+course+'**. Your first session is on [date and time].\n\n**Joining instructions**\n[Venue or access details]\n\nPlease reply if you have any questions before the first session.']
  case 'Project proposal':return ['Proposal for '+(project||'[project]'),'Dear '+person+',','Thank you for discussing your requirements with us. We propose the following scope of work.\n\n**Objectives and scope**\n[Business need and agreed scope]\n\n**Deliverables and milestones**\n- [Deliverable and target date]\n- [Acceptance criteria]\n\n**Commercial terms**\n[Fees, taxes and payment milestones]\n\n**Next steps**\n[Decision and proposed start date]']
  case 'Service agreement':return ['Service agreement for '+(project||'[project]'),'','**Parties and effective date**\n[Legal names, addresses and effective date]\n\n**Scope and responsibilities**\n[Deliverables, acceptance process and responsibilities]\n\n**Fees and payment**\n[Amounts, currency, taxes and due dates]\n\n**Terms**\n[Agreed terms for confidentiality, data handling, ownership, liability, duration, termination and dispute resolution]\n\n**Acceptance**\n[Authorised representatives of both parties, signatures and dates]']
  case 'Experience letter':return ['Confirmation of experience','To whom it may concern,','This letter confirms that **'+person+'** worked as [role] from [start date] to [end date].\n\n**Responsibilities**\n- [Responsibility]\n- [Contribution]\n\nThis letter has been issued at the request of the individual named above.']
  default:return ['','Dear '+person+',','']
 }
}
export function blankLetter(site,item){
 const day=dayKey(new Date()),name=item?.name||'',project=item?.modules.map(c=>'SAP '+c).join(', ')||''
 const type=item?.kind==='project'?templates[3]:item?.status==='Completed'?templates[1]:item?.status==='Enrolled'?templates[2]:templates[0]
 const [subject,greeting,body]=wording(type,name,project)
 return {company:site.name,office:[site.address,site.email,site.phone].filter(Boolean).join('\n'),
  footer:[site.email,site.phone,location.hostname==='127.0.0.1'?'alevado-website.web.app':location.hostname].filter(Boolean).join('   ·   '),
  reference:'ALV-'+day.replaceAll('-','')+'-'+crypto.randomUUID().slice(0,8).toUpperCase(),
  day,name,recipient:item?.company||'',project,subject:subject||item?.subject||'',greeting,body,type,
  closing:'Yours sincerely,',signer:'',role:'Authorised Signatory',image:'',width:98,
  align:'left',subjectAlign:'left',size:11,margin:54,logo:true,number:true}
}
const date=d=>d?new Date(d+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}):''
const parts=s=>s.split(/(\*\*[^*]+\*\*)/g).map(t=>t.startsWith('**')&&t.endsWith('**')?{text:t.slice(2,-2),bold:true}:{text:t})
const blocks=s=>s.split('\n').map(line=>({bullet:line.startsWith('- '),text:parts(line.replace(/^- /,''))}))
let loading
function loadEngine(){
 if(!loading)loading=(async()=>{
  for(const url of ['/pdfmake.min.js','/vfs_fonts.js'])await new Promise((resolve,reject)=>{
   const s=document.createElement('script')
   s.onload=resolve;s.onerror=reject;s.src=url;document.head.append(s)
  })
  const logo=await fetch('/brand/alevado.svg')
  if(!logo.ok)throw Error()
  return logo.text()
 })().catch(err=>{loading=null;throw err})
 return loading
}
async function pdf(d){
 const svg=await loadEngine()
 const ink='#162438',muted='#465367',accent='#156ba1',m=+d.margin,w=595.28-2*m
 const rule=(length,color)=>({canvas:[{type:'line',x1:0,y1:0,x2:length,y2:0,lineColor:color,lineWidth:0.75}]})
 const line=(text,style={})=>text?{text,...style}:null
 const sign=[line(d.closing),d.image?{image:d.image,fit:[+d.width,60],margin:[0,6,0,2]}:null,
  line(d.signer,{bold:true,margin:[0,d.image?3:16,0,0]}),line(d.role,{color:muted,fontSize:10})].filter(Boolean)
 const paragraphs=blocks(d.body.trimEnd())
 const last=paragraphs.at(-1)
 // Keep a short final paragraph and the signature on the same page.
 const keep=sign.length&&!last.bullet&&last.text.reduce((n,p)=>n+p.text.length,0)<480
 if(keep)paragraphs.pop()
 const content=[
  {columns:[d.logo?{svg,width:154,margin:[0,3,0,0]}:{text:'',width:0},
   {width:'*',alignment:'right',stack:[line(d.company,{fontSize:11,bold:true}),line(d.office,{fontSize:9,color:muted})].filter(Boolean)}],columnGap:28},
  {...rule(w,'#acb9c8'),margin:[0,17,0,12]},
  {columns:[{text:d.reference,fontSize:9,bold:true,color:accent,width:'*'},{text:date(d.day),alignment:'right',fontSize:10,width:'auto'}],columnGap:12,margin:[0,0,0,22]},
  line(d.name,{bold:true}),line(d.recipient,{color:muted}),
  line(d.subject,{fontSize:15,bold:true,alignment:d.subjectAlign,margin:[0,17,0,14]}),
  line(d.greeting,{margin:[0,0,0,10]}),
  ...paragraphs.map(({text,bullet})=>bullet?{ul:[{text}],margin:[8,1,0,2]}:text[0].text===''&&text.length===1?{text:' ',fontSize:7}:{text,alignment:d.align}),
  ...(sign.length?[{unbreakable:true,stack:[keep?{text:last.text,alignment:d.align,margin:[0,0,0,20]}:null,...sign].filter(Boolean),margin:[0,keep?0:20,0,0]}]:[])
 ].filter(Boolean)
 const definition={pageSize:'A4',pageMargins:[m,50,m,82],info:{title:d.subject||d.type,author:d.company},
  defaultStyle:{font:'Roboto',fontSize:+d.size,lineHeight:1.24,color:ink},content,
  header:n=>n===1?{text:''}:{margin:[m,19,m,0],text:d.company+'     '+d.reference,color:muted,fontSize:8},
  footer:(n,total)=>({margin:[m,10,m,0],stack:[rule(w,'#acb9c8'),{columns:[
   {text:d.footer,width:'*',fontSize:8.4,color:muted},{text:d.number?n+' / '+total:'',width:'auto',color:accent,fontSize:8.4}],columnGap:14,margin:[0,10,0,0]}]})}
 return window.pdfMake.createPdf(definition).getBlob()
}
function Proof({d}){
 return <div className="proof-wrap"><section className="proof" style={{paddingInline:d.margin/5.9528+'%',fontSize:d.size/5.9528+'cqw'}}>
 <div className="letter-head">{d.logo&&<img src="/brand/alevado.svg" alt="Alevado"/>}<div><b>{d.company}</b>{d.office}</div></div>
 <div className="letter-ref"><b>{d.reference}</b><span>{date(d.day)}</span></div>
 <div><b>{d.name}</b>{d.recipient}</div>
 <strong style={{textAlign:d.subjectAlign}}>{d.subject}</strong>
 {d.greeting&&<div style={{marginBottom:'1em'}}>{d.greeting}</div>}
 <div style={{textAlign:d.align}}>{blocks(d.body).map(({text,bullet},i)=><div className={bullet?'bullet':''} key={i}>{text.map((part,k)=>part.bold?<b key={k}>{part.text}</b>:part.text)}</div>)}</div>
 <div className="sign-block">{d.closing}{d.image&&<img src={d.image} style={{maxWidth:d.width/5.9528+'cqw'}} alt="Signature"/>}<b>{d.signer}</b>{d.role}</div>
 <div className="letter-footer">{d.footer}{d.number&&<span>1</span>}</div>
 </section></div>
}
export function Letters({site,doc:d,change}){
 const [error,warn]=useState(''),[busy,setBusy]=useState(false),file=useRef()
 const patch=values=>{warn('');change(old=>({...old,...values}))}
 const value=k=>({value:d[k],onChange:e=>patch({[k]:e.target.value})})
 const input=(k,title,n=120,rows=0)=> <label>{title}{rows?<textarea aria-label={title} rows={rows} maxLength={n} {...value(k)}/>:<input aria-label={title} maxLength={n} {...value(k)}/>}</label>
 const pick=(k,label,options)=><label>{label}<select {...value(k)}>{options.map(t=><option key={t}>{t}</option>)}</select></label>
 const template=type=>{
  if((d.body||d.subject)&&!confirm('Replace the subject, greeting and body with the selected template?'))return
  const [subject,greeting,body]=wording(type,d.name,d.project)
  patch({type,subject,greeting,body})
 }
 async function upload(e){
  const image=e.target.files?.[0]
  if(!image)return
  e.target.value=''
  try{
   if(!['image/png','image/jpeg','image/webp'].includes(image.type)||image.size>3000000)throw Error()
   const bmp=await createImageBitmap(image)
   if(bmp.width*bmp.height>16000000)throw Error()
   const scale=Math.min(1,1300/bmp.width,700/bmp.height)
   const c=document.createElement('canvas');c.width=Math.max(1,bmp.width*scale);c.height=Math.max(1,bmp.height*scale)
   c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);bmp.close()
   patch({image:c.toDataURL('image/png')})
  }catch{warn('Choose a PNG, WebP or JPEG up to 3 MB and 16 megapixels.')}
 }
 async function generate(){
  if(!d.body.trim())return warn('Enter the letter content first.')
  if(/\[[^\]]+\]/.test([d.subject,d.greeting,d.body].join('\n'))&&!confirm('There are still bracketed placeholders. Download this draft anyway?'))return
  setBusy(true);warn('')
  try{
   const blob=await pdf(d),url=URL.createObjectURL(blob),link=document.createElement('a')
   link.href=url;link.download=(d.reference||d.type).replace(/[^\w.-]/g,'_')+'.pdf'
   link.click();warn('PDF ready. Check your downloads.');setTimeout(()=>URL.revokeObjectURL(url),60000)
  }catch{warn('PDF generation failed. Check the connection and signature, then try again.')}
  finally{setBusy(false)}
 }
 return <div className="letter-work">
 <section className="pane letter-tools">
 <div className="actions"><button className="dark" disabled={busy} onClick={generate}><Download/>{busy?'Preparing…':'Download A4 PDF'}</button>
 <button onClick={()=>{if(confirm('Clear this letter and signature?')){warn('');change(blankLetter(site))}}}><FilePlus2/>New</button></div>
 {error&&<p role={error.startsWith('PDF ready')?'status':'alert'}>{error}</p>}
 <p>Private draft for this tab. Download before refreshing or signing out.</p>
 <label>Template<select aria-label="Template" value={d.type} onChange={e=>template(e.target.value)}>{templates.map(t=><option key={t}>{t}</option>)}</select></label>
 <div className="letter-pair issue"><label>Issue date<input type="date" {...value('day')}/></label>{input('reference','Reference',60)}</div>
 {input('name','Recipient name')}{input('recipient','Organisation and address',450,2)}
 {input('project','Course or project for template')}
 <button onClick={()=>template(d.type)}>Fill template with these details</button>
 {input('subject','Subject',300,2)}{input('greeting','Salutation',160)}
 {input('body','Content',50000,12)}
 <p>Use **bold** for emphasis and start a line with - for a bullet. Long letters flow onto new A4 pages.</p>
 <details open><summary><Signature/>Signature and closing</summary>
 {input('closing','Closing')}{input('signer','Signatory name')}{input('role','Designation')}
 <label>Signature image · transparent PNG preferred<input type="file" ref={file} accept="image/png,image/webp,image/jpeg" onChange={upload}/></label>
 {d.image&&<><label>Signature size<input type="range" min="45" max="190" {...value('width')}/></label><button onClick={()=>patch({image:''})}>Remove signature</button></>}
 </details>
 <details><summary>Letterhead and layout</summary>
 {input('company','Company name',120)}{input('office','Office address and contacts',500,5)}{input('footer','Footer',170,2)}
 {pick('subjectAlign','Subject alignment',['left','center','right'])}{pick('align','Paragraph alignment',['left','justify','center','right'])}
 <div className="letter-pair">{pick('size','Body size (pt)',[10,11,12,13])}{pick('margin','Margins (pt)',[44,54,64,72])}</div>
 {['logo','number'].map((k,i)=><label className="check" key={k}><input type="checkbox" checked={d[k]} onChange={e=>patch({[k]:e.target.checked})}/>{i?'Page numbers':'Alevado logo'}</label>)}
 </details>
 </section>
 <aside className="paper-desk"><Proof d={d}/><p>Continuous preview · A4 210 × 297 mm · Page breaks appear in the PDF</p></aside>
 </div>
}
