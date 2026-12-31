import React from 'react'
import {Package,Truck,ChartNoAxesCombined,Cog,ScanLine,Warehouse,Car,Wrench,Map,Settings2,ClipboardCheck,Rocket,BookOpen,Monitor,MessagesSquare,FolderCheck} from 'lucide-react'
import {createRoot} from 'react-dom/client'
import {cinema,still} from './cinema'
import {Dock,magnetic,navigation,watchAppearance} from './controls'
import {startReveal} from './startup'
import {Employers} from './InfiniteSlider'
import {modules,faq} from './content'
import {ArrowUpRight,ArrowDown,ArrowUp,ArrowRight,ArrowLeft,Phone,Mail,MapPin,Clock,MessageCircle,ExternalLink,X,Play,Pause,Plus} from 'lucide-react'
const site=window.alevado
const labels={...{"consulting":"Implementation|Services","training":"Your Training|Journey","entry":"Who Can Join?","outcomes":"Training Outcomes","questions":"Common|Questions","employers":"Where our students work","trained":"Students trained online and in person","placed":"Students placed","finder":"Find a module","explore":"Explore SAP modules","menuModules":"Modules","menuConsulting":"Consulting","menuTraining":"Training","menuOutcomes":"Placements","menuQuestions":"FAQ","menuContact":"Contact us","menuHome":"Home","writeUs":"Send a message","send":"Send enquiry","finderHint":"Choose the area you work in or want to explore.","syllabus":"Course syllabus","suits":"Who it suits","topics":"Topics and processes","mini":"Sample project","career":"Career paths","support":"Consulting services","requirements":"Prerequisites","duration":"Duration","schedule":"Schedule","fee":"Fee","tour":"Explore SAP","menuSections":"Sections","menuCourses":"Modules","contactMessage":"Message","projectInfo":"Project description","selectCourse":"Select a module","format":"Format","interest":"Modules of interest","courseLabel":"Course"},...site.labels}
const firstCode=modules[0][0].toLowerCase()
const poster=id=>still(site.films?.[id]||id)
const number=value=>value.replace(/[^+0-9]/g,'')
const tel='tel:'+number(site.phone)
const textLink=site.phone?site.phone:site.email
const href=site.phone?tel:'mailto:'+site.email
document.title=site.name+' | '+site.heading.replaceAll('|',' ')
const compact=matchMedia('(max-width:760px)')
const mark=__ALEVADO_MARK__
const splash=document.querySelector('.splash .signature')?.closest('.splash')
if(!splash)document.querySelector('.splash')?.remove()
function Wordmark(){
 return <svg className="wordmark" viewBox={mark.viewBox} fill="currentColor"
  role="img" aria-label={site.name} focusable="false">
  {mark.letters.map((d,i)=><path key={i} d={d}/>)}
 </svg>
}
function Photo({i}){
 return <div className="panorama" aria-hidden="true"><img src={poster(modules[i][0].toLowerCase())} alt=""/><div className="wash"/></div>
}
// A local vector drawing covers the brief interval before either media asset arrives.
function Blueprint({id}){
 const Glyph=symbol(id.toUpperCase())
 return <div className="blueprint">
  <svg className="dial" viewBox="0 0 300 300" fill="none" stroke="currentColor" strokeWidth=".65">
   <circle cx="150" cy="150" r="144" strokeDasharray="1 2.77" strokeWidth="5"/>
   <circle cx="150" cy="150" r="132"/>
   <circle cx="150" cy="150" r="120" strokeDasharray="45 49.25" strokeWidth="2"/>
   <path d="M150 0V62M150 238V300M0 150H62M238 150H300M150 51a99 99 0 1 1-70 29"/>
   <circle cx="150" cy="150" r="83" strokeDasharray="2 3.22"/>
  </svg>
  <Glyph strokeWidth=".85"/>
 </div>
}
function Film({id="hero"}){
 const hero=id==="hero"
 return <div className="panorama cinema" aria-hidden="true">
 <div className="footage"><Blueprint id={id}/><img src={poster(id)} alt="" loading={hero?'eager':'lazy'} fetchPriority={hero?'high':'auto'} decoding="async"/><video muted playsInline loop preload="none" disablePictureInPicture/></div>
 <div className="wash"/></div>
}
function Mark(){
 return <img className="sap" alt="SAP" src="companies/sap.svg"/>
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const state={still:reduced.matches}
const title=t=>t.split('|').map(line=><span key={line} className="line"><span>{line.startsWith("SAP ")?<><Mark/> {line.slice(4)}</>:line}</span></span>)
function Logo({navigation=false}){
 return <a href="#home" className="logo" aria-label={site.name}>{navigation&&splash?null:<Wordmark/>}</a>
}
function Paths({code}){
 return <div className="actions"><button className="filled" onClick={()=>enquire(false,code)}>{site.course} <ArrowUpRight/></button><button onClick={()=>enquire(true,code)}>{site.project} <ArrowUpRight/></button></div>
}
const [q,all]=[s=>document.querySelector(s),s=>Array.from(document.querySelectorAll(s))]
let dialogRoot
function close(){q('dialog').close()}
function modal(title,body){
 const area=q('dialog')
 dialogRoot??=createRoot(q('#sheet'))
 dialogRoot.render(<React.Fragment key={Date.now()}><div className="dialogtop"><strong>{site.name}</strong><button onClick={close} aria-label="Close"><X/></button></div><h2 id="modal-title">{title}</h2>{body}</React.Fragment>)
 if(!area.open)area.showModal()
 area.scrollTop=0
 requestAnimationFrame(()=>area.querySelector('button')?.focus())
}
function detail(i){
 const m=modules[i],info=m[11]||{}
 modal(<><Mark/> {m[0]}</>,<><Photo i={i}/><h3>{m[1]}</h3><p>{m[2]}</p><dl>{[labels.suits,labels.topics,labels.mini,labels.career,labels.support].map((v,j)=><React.Fragment key={v}><dt>{v}</dt><dd>{m[5+j]}</dd></React.Fragment>)}{[[labels.requirements,info.requirements],[labels.duration,info.duration],[labels.schedule,info.schedule],[labels.fee,info.fee]].filter(([,v])=>v).map(([key,v])=><React.Fragment key={key+v}><dt>{key}</dt><dd>{v}</dd></React.Fragment>)}</dl>
 {info.units?.length>0&&<div className="syllabus"><h3>{labels.syllabus}</h3>{info.units.map(([name,work],j)=><details key={j}><summary>{j+1}. {name}</summary><p>{work}</p></details>)}</div>}
 <Paths code={m[0]}/></>)
}
function enquiryForm(business,code){
 const contact=business==='contact'
 const fields=contact?['Name','Email','Phone','Subject']:business?['Company','Contact person','Work email','Phone','Project type','Timeline']:['Name','Phone','Email','Background','Preferred time']
 const live=!!window.alevadoCloud
 return <form onSubmit={e=>{e.preventDefault();if(live)return window.alevadoCloud.submit(e.currentTarget,business);e.currentTarget.querySelector('output').textContent='Your details are complete. Nothing was sent or saved. Contact us at '+textLink+'.'}}>
 {live?<p>We’ll use these details to respond to your enquiry. Contact us at <a href={href}>{textLink}</a> to request a correction or deletion.</p>:<p>This preview checks your details on this device. To send an enquiry, contact {site.name} at <a href={href}>{textLink}</a>.</p>}
 {fields.map(k=><label key={k}>{k}<input required name={k} type={k.toLowerCase().includes('email')?'email':k==='Phone'?'tel':'text'} maxLength={k==='Phone'?28:k==='Background'?400:k.includes('mail')?200:100} minLength={k==='Phone'?7:2}/></label>)}
 {!business&&<label>{labels.format}<select name="format" required defaultValue=""><option value="">Select format</option><option>Online</option><option>In person</option></select></label>}
 {contact?<label className="wide">{labels.contactMessage}<textarea name="description" rows="5" required maxLength={4000}/></label>:<label className="wide">{business?labels.interest:labels.courseLabel}<select name="modules" multiple={business} required defaultValue={business?(code?[code]:[]):code||''}>{!business&&<option value="">{labels.selectCourse}</option>}{modules.map(([id,name])=><option key={id} value={id}>{id} — {name}</option>)}</select></label>}
 {business&&!contact&&<><label className="wide">{labels.projectInfo}<textarea name="description" rows="4" maxLength={4000} required/></label><label className="wide">Project brief (optional PDF, up to 750 KiB)<input name="brief" type="file" accept="application/pdf"/></label></>}
 {live&&<><label className="guard-field" aria-hidden="true">Leave blank<input name="additional_site" tabIndex={-1} autoComplete="off"/></label>
 <small className="wide protection">Google reCAPTCHA checks for spam. Google’s <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a> and <a href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer">Terms of Service</a> apply.</small></>}
 <label className="wide"><input name="consent" type="checkbox" required/> I agree that Alevado may contact me about this enquiry.</label><button type="submit" className="filled wide">{live?labels.send:'Check details'} <ArrowRight/></button><output className="wide" role="status"/></form>
}
function enquire(b,code){modal(b?site.project:site.course,enquiryForm(b,code))}
const nav=[[labels.menuModules,firstCode],[labels.menuConsulting,'consulting'],[labels.menuTraining,'training'],[labels.menuOutcomes,'outcomes'],[labels.menuQuestions,'questions']]
function Links(){return nav.filter(([,id])=>!site.hidden.includes(id)).map(([name,id])=><a key={id} href={'#'+id} data-tour={id===firstCode?'true':undefined}>{id===firstCode?<span>{name}</span>:name}</a>)}
function jump(i,k){
 const section=all('.chapter')[i+1]
 const top=section.offsetTop+q('#factory').offsetTop
 window.scrollTo({top:top+section.processLength*k/3,behavior:state.still?'instant':'smooth'})
}
function Chapter({m,i}){
 const names=m[3].split('|')
 return <section className="chapter" id={m[0].toLowerCase()}><div className="strip"><div className="screen">
 <Film id={m[0].toLowerCase()}/><div className="intro">
 <div className="identity"><Mark/><span className="tag">{m[0]}</span><span className="count">{String(i+1).padStart(2,'0')} / {String(modules.length).padStart(2,'0')}</span></div><h2>{title(m[0]==='FICO'?m[1].replace(' ','|').replace(' and ','|and '):['VMS','DBM','EWM'].includes(m[0])?m[1].split(' ').join('|'):m[1].replace(' ','|'))}</h2>
 <p>{m[2]}</p><div className="process-actions"><button className="textbtn" onClick={()=>detail(i)}>{labels.tour} {m[0]} <ArrowUpRight/></button>
 <button className="film-toggle" data-playing={!state.still}><Play/><Pause/><span>Pause video</span></button></div>
 </div><div className="track" role="group" aria-label={m[0]+' process'}><div className="ticks">{names.map((s,j)=><button key={j} onClick={()=>jump(i,j)} onKeyDown={e=>{const next=({ArrowRight:j+1,ArrowLeft:j-1,End:3,Home:0})[e.key];if(next>=0&&next<4){e.preventDefault();e.currentTarget.parentElement.children[next].focus({preventScroll:true});jump(i,next)}}}>{s}</button>)}</div><div className="rule"><i/></div>
 <div className="caption"><b className="position"><em>01</em> / 04</b><span>{m[4].split('|')[0]}</span><button aria-label="Next process step" onClick={e=>{const k=e.currentTarget.closest(".chapter").phase??0;if(k===3)document.getElementById(modules[i+1]?.[0].toLowerCase()||site.sections.find(id=>!site.hidden.includes(id))).scrollIntoView({behavior:state.still?'instant':'smooth'});else jump(i,k+1)}}><ArrowRight/></button><button className="prior" aria-label="Previous process step" onClick={e=>{const k=e.currentTarget.closest(".chapter").phase??0;if(k)jump(i,k-1);else if(i)jump(i-1,3);else document.getElementById('home').scrollIntoView({behavior:state.still?'instant':'smooth'})}}><ArrowLeft/></button></div>
 </div></div></div></section>
}
const {services,lessons}=site
const symbol=code=>({MM:Package,SD:Truck,FICO:ChartNoAxesCombined,PP:Cog,QM:ScanLine,EWM:Warehouse,VMS:Car,DBM:Wrench})[code]||BookOpen
function Orbit(){
 return <nav className="orbit" aria-label="Explore SAP modules">
  <div className="orb-centre">
   <Wordmark/>
  </div>
  <div className="orb-band">{modules.map(([code,name],i)=>{
   const Icon=symbol(code)
   return <a key={code} href={'#'+code.toLowerCase()} title={name} aria-label={name} style={{'--phase':-i*48/modules.length+'s'}}><span><Icon/>{code}</span></a>
  })}</div>
 </nav>
}
function Journey({business}){
 const steps=business?services:lessons,id=business?'consulting':'training'
 const symbols=business?[Map,Settings2,ClipboardCheck,Rocket]:[BookOpen,Monitor,MessagesSquare,FolderCheck]
 return <section className={'journey feature '+(business?'wine':'light')} id={id}>
 <div className="rail"><div className="side"><h2><Mark/>{title(business?labels.consulting:labels.training)}</h2>
 <button className="textbtn" onClick={()=>enquire(business)}>{business?site.project:site.course}<ArrowUpRight/></button>
 <div className="stages" role="group" aria-label={business?'Implementation steps':'Training steps'}>{steps.map(([label],j)=>{
 const Icon=symbols[j]
 return <button key={j} aria-label={label} title={label} onClick={()=>document.getElementById(id+'-'+j).scrollIntoView({block:'center',behavior:state.still?'instant':'smooth'})}>{Icon?<Icon/>:j+1}</button>
 })}</div>
 <p className="stage-name" aria-hidden="true">{steps[0][0]}</p></div></div>
 <div className="milestones">{steps.map(([s,desc],j)=><article id={id+'-'+j} key={j}><div className="num">{String(j+1).padStart(2,'0')}</div><h3>{s}</h3><p>{desc}</p></article>)}</div>
 </section>
}
function Contact(){
 return <section className="contact feature" id="contact"><Orbit/><h2><Mark/>{title(site.contact)}</h2><Paths/>
 <address>
 <button className="write-us" onClick={()=>modal(labels.writeUs,enquiryForm('contact'))}><MessageCircle/>{labels.writeUs}</button>
 {site.phone&&<a href={tel}><Phone/>{site.phone}</a>}
 {site.email&&<a href={'mailto:'+site.email}><Mail/>{site.email}</a>}
 {site.linkedin&&<a href={site.linkedin} target="_blank" rel="noopener noreferrer"><ExternalLink/>LinkedIn</a>}
 {site.whatsapp&&<a href={'https://wa.me/'+number(site.whatsapp).replace('+','')} target="_blank" rel="noopener noreferrer"><MessageCircle/>WhatsApp</a>}
 {site.hours&&<span><Clock/>{site.hours}</span>}
 {site.address&&(site.map?<a href={site.map} target="_blank" rel="noopener noreferrer"><MapPin/>{site.address}</a>:<span><MapPin/>{site.address}</span>)}
 </address></section>
}
function findModule(){
 const areas={MM:'Procurement',SD:'Sales',FICO:'Finance',PP:'Manufacturing',QM:'Quality control',EWM:'Warehousing',VMS:'Vehicle distribution',DBM:'Dealership services'}
 modal(labels.finder,<><p>{labels.finderHint}</p>
 <div className="finder">{modules.map(([code,name],i)=>{
 const Icon=symbol(code)
 return <button key={code} onClick={()=>detail(i)} title={name}><Icon/>{modules[i][11]?.area||areas[code]||name} <span>{code}</span><ArrowUpRight/></button>
 })}</div></>)
}
function After(){
 const sections={consulting:<Journey business/>,training:<Journey business={false}/>,contact:<Contact/>,
 entry:<section id="entry" className="entry feature"><div className="aside"><h2><Mark/>{title(labels.entry)}</h2>
 <button className="finder-link" onClick={findModule}>{labels.finder} <ArrowUpRight/></button></div>
 <div>{site.audience.map((s,j)=><button key={s} className="audience" onClick={()=>enquire(false)}><span>{s}</span><ArrowUpRight/></button>)}</div>
 </section>,
 outcomes:<section className="results feature" id="outcomes"><h2><Mark/>{title(labels.outcomes)}</h2>
 <div className="numbers"><div><b data-total={site.trained}>{site.trained}</b>{labels.trained}</div><div><b data-total={site.placed}>{site.placed}</b>{labels.placed}</div></div>
 <p>{labels.employers}</p>
 <Employers/>
 </section>,
 questions:<section className="questions feature" id="questions"><h2><Mark/>{title(labels.questions)}</h2>
 <div>{faq.map(([a,b])=><details key={a}><summary>{a}<Plus/></summary><p>{b}</p></details>)}</div>
 </section>
 }
 for(const x of site.custom||[])sections[x.id]=<section className="entry feature" id={x.id}><div className="aside"><h2><Mark/>{title(x.title)}</h2></div><div style={{whiteSpace:'pre-line',overflowWrap:'anywhere'}}><p>{x.body}</p><Paths/></div></section>
 return <>{site.sections.filter(id=>!site.hidden.includes(id)).map(id=><React.Fragment key={id}>{sections[id]}</React.Fragment>)}
 <footer><Logo/><small>{site.footer}</small><button id="motion-toggle" onClick={toggle}>Pause motion</button><a href="#home" aria-label="Back to top"><ArrowUp/></a></footer>
 </>
}
function App(){
 return <>
 <Dock {...{Logo,Links,state,labels}}/>
 <main><div id="factory">
 <section className="chapter opening" id="home"><div className="strip"><div className="screen">
 <Film/>
 <div className="intro"><h1>{title(site.heading)}</h1><p>{site.description}</p><Paths/></div>
 <div className="directory"><a href={'#'+firstCode}>{labels.explore} <ArrowDown/></a><div>{modules.map(m=><a key={m[0]} href={'#'+m[0].toLowerCase()}>{m[0]}</a>)}</div></div>
 </div></div></section>
 {modules.map((m,i)=><Chapter key={m[0]} m={m} i={i}/>)}
 </div><After/></main>
 <dialog aria-labelledby="modal-title" onClick={e=>{if(e.target===e.currentTarget)close()}}><div id="sheet"/></dialog>
 </>
}
function toggle(){
 state.still=!state.still
 syncMode()
}
function syncMode(){
 document.body.classList.toggle('still',state.still)
 q('#motion-toggle').textContent=state.still?'Resume motion':'Pause motion'
 if(state.still){
  q('.splash button')?.click()
  document.getAnimations().filter(a=>a.id==='arrival').forEach(a=>a.cancel())
  all('[data-total]').forEach(el=>el.textContent=el.dataset.total)
 }
}
function entrances(){
 const lift=(el,delay=0,y=14,duration=560)=>el.animate([{translate:'0 '+y+'px',opacity:0},{translate:'0 0',opacity:1}],{duration,delay,fill:'backwards',id:'arrival',easing:'cubic-bezier(.17,.73,.21,1)'})
 startReveal(splash,lift)
 const surfaces=new IntersectionObserver(entries=>{
  for(const entry of entries)entry.target.classList.toggle('in-view',entry.isIntersecting)
 })
 all('.feature').forEach(el=>surfaces.observe(el))
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting)continue
   const el=entry.target
   observer.unobserve(el)
   if(state.still)continue
   if(el.hasAttribute('data-total')){
    const goal=Number(el.dataset.total),start=performance.now()
    let value=0
    const count=now=>{
     const progress=state.still?1:Math.max(0,Math.min(1,(now-start)/850))
     const total=Math.round(goal*(1-(1-progress)**3))
     if(total!==value)el.textContent=String(value=total)
     if(progress<1)requestAnimationFrame(count)
    }
    requestAnimationFrame(count)
   }else lift(el)
  }
 })
 all('.audience, details, .contact .actions, footer, [data-total]').forEach(el=>observer.observe(el))
 const orbit=q('.orbit')
 if(orbit)new IntersectionObserver(([entry])=>orbit.classList.toggle('onstage',entry.isIntersecting)).observe(orbit)
}

function start(){
 const pages=all('.chapter'),bar=q('.progress'),header=q('header')
 const snapshot=pages.map(el=>({el,screen:el.querySelector('.screen'),photo:el.querySelector('.panorama'),intro:el.querySelector('.intro'),track:el.querySelector('.track,.directory'),ticks:Array.from(el.querySelectorAll('.ticks button')),caption:el.querySelector('.caption span'),rule:el.querySelector('.rule i'),phase:-1}))
 let max=0
 function paint(item,i,k,p){
 const {el,ticks,caption,rule}=item
 if(item.phase!==k){
  ticks.forEach((b,j)=>b.setAttribute('aria-pressed',j===k))
  el.querySelector('.position em').textContent='0'+(k+1)
  caption.textContent=modules[i-1][4].split('|')[k]
  caption.nextElementSibling.setAttribute('aria-label',k<3?'Next process step':i<modules.length?'Next module':'Next section')
  caption.getAnimations().forEach(a=>a.cancel())
  if(!state.still)caption.animate([{transform:'translateY(4px)',opacity:.75},{transform:'none',opacity:1}],{duration:175})
  item.phase=el.phase=k
 }
 rule.style.transform='scaleX('+(p>.999?1:p)+')'
 }
 const renderFilm=cinema(snapshot,state,paint)
 const clamp=n=>Math.max(0,Math.min(n,1))
 const ease=n=>{n=clamp(n);return n*n*(3-2*n)}
 const updateNavigation=navigation(header)
 magnetic(header,state)
 const journeys=all('.journey').map(section=>({
  section,steps:Array.from(section.querySelectorAll('.milestones article')),
  buttons:Array.from(section.querySelectorAll('.stages button')),index:-1
 }))
 // Light follows the pointer on the visible surface only.
 let pointerFrame,point
 window.addEventListener('pointermove',e=>{
  if(state.still||e.pointerType!=='mouse')return
  point=e
  if(pointerFrame)return
  pointerFrame=requestAnimationFrame(()=>{
   pointerFrame=null
   const area=point.target.closest?.('.feature,header')
   if(area){
    const box=area.getBoundingClientRect()
    if(area===header)area.style.setProperty('--shine',((point.clientX-box.left)*100/box.width).toFixed(1)+'%')
    else{
     area.style.setProperty('--light-x',Math.round(point.clientX-box.left-box.width*.38)+'px')
     area.style.setProperty('--light-y',Math.round(point.clientY-box.top-Math.min(box.height,innerHeight*.95)/2)+'px')
    }
   }
   const target=point.target.closest?.('button,a')
   if(!target)return
   const r=target.getBoundingClientRect()
   const dx=(point.clientX-r.left)/r.width,dy=(point.clientY-r.top)/r.height
   target.style.setProperty('--mx',(dx*100).toFixed(1)+'%')
   target.style.setProperty('--my',(dy*100).toFixed(1)+'%')
  })
 },{passive:true})
 const features=all('main > .feature')
 let positions=[]
 let resetNav=false
 function measure(){
 positions=features.map(el=>({id:el.id,top:el.getBoundingClientRect().top+scrollY}))
 journeys.forEach(j=>{
  j.middle=j.steps.map(el=>el.getBoundingClientRect().top+scrollY+el.offsetHeight/2)
 })
 max=Math.max(1,document.documentElement.scrollHeight-innerHeight)
 const h=snapshot[0].screen.offsetHeight,lead=-pages[1].querySelector('.strip').offsetTop
 snapshot.forEach((item,i)=>{
 const {el}=item
 item.start=el.offsetTop
 item.end=pages[i+1]?pages[i+1].offsetTop:el.offsetTop+el.offsetHeight-h
 item.lead=i?lead:0
 item.len=el.processLength=Math.max(1,item.end-item.start-(pages[i+1]?lead:0))
 const top=item.intro.offsetTop+item.intro.offsetHeight
 item.photo.style.setProperty('--film-top',top+'px')
 item.photo.style.setProperty('--film-room',Math.max(90,item.track.offsetTop-top)+'px')
 item.last=null
 })
 update()
 }
 function update(){
 const y=Math.max(0,scrollY)
 for(const journey of journeys){
  const {middle,steps,buttons}=journey
  const centre=y+innerHeight*(compact.matches ? .65 : .48)
  const k=middle.reduce((best,m,i)=>Math.abs(m-centre)<Math.abs(middle[best]-centre)?i:best,0)
  if(journey.index===k)continue
  journey.index=k
  journey.section.querySelector('.stage-name').textContent=String(k+1).padStart(2,'0')+'   /   '+steps[k].querySelector('h3').textContent
  steps.forEach((item,j)=>{
   item.classList.toggle('focus',k===j)
   buttons[j].setAttribute('aria-current',j===k?'step':'false')
  })
 }
 let active=-1
 const progress=clamp(y/max)
 bar.style.transform='scaleX('+progress+')'
 const home=snapshot[0]
 const boundary=(home.start+home.len+home.end)/2
 for(let i=0;i<snapshot.length;i++){
 const it=snapshot[i],{el,screen,photo,intro,track,start,len,end,lead}=it
 const entry=i?ease((y-start+lead)/Math.max(1,lead)):1
 const exit=i===snapshot.length-1?0:ease((y-start-len)/Math.max(1,end-start-len))
 const p=clamp((y-start)/len)
 const selected=entry>=.5&&exit<.5
 if(selected){active=i;it.progress=p}
 if(it.last===p+entry+exit&&it.paused===state.still)continue
 it.last=p+entry+exit;it.paused=state.still
 // Crossing a boundary starts a finite reveal. A resting finger cannot leave two headings blended.
 const visible=entry>0&&exit<1
 if(el.inert===selected){
 el.inert=!selected
 if(selected&&!state.still&&it.seen){
 const play=(node,frames,ms,delay=0)=>{
 node.getAnimations().filter(a=>a.id==='arrival').forEach(a=>a.cancel())
 node.animate(frames,{duration:ms,id:'arrival',delay,fill:'backwards',easing:'cubic-bezier(.18,.7,.24,1)'})
 }
 play(photo,[{opacity:.52},{opacity:1}],310)
 play(intro,[{opacity:.38},{opacity:1}],240)
 play(track,[{opacity:.52},{opacity:1}],220)
 }
 }
 it.seen=true
 screen.style.visibility=visible?'visible':'hidden'
 if(!visible)continue
 const appear=Number(selected)
 intro.style.opacity=track.style.opacity=appear
 el.style.zIndex=selected?'2':'1'
 }
 // The film controller owns the chapter crossover. Below it, use the
 // visible, published section order and cached positions, including custom sections.
 let locationId=snapshot[Math.max(0,active)].el.id
 const marker=y+innerHeight*.38
 for(const item of positions){
  if(item.top>marker&&y<max-1)break
  locationId=item.id
 }
 updateNavigation(Math.min(max,y),boundary,progress,resetNav,locationId)
 resetNav=false
 renderFilm(y<snapshot.at(-1).end+innerHeight?active:-1)
 }
 syncMode();entrances();watchAppearance()
 // Respect deep links before starting any video requests.
 if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'})
 reduced.onchange=e=>{state.still=e.matches;syncMode();update()}
 window.addEventListener('scroll',update,{passive:true})
 window.addEventListener('resize',measure)
 window.addEventListener('pageshow',e=>{if(e.persisted){resetNav=true;measure()}})
 new ResizeObserver(measure).observe(q('main'))
 q('#motion-toggle').addEventListener('click',()=>requestAnimationFrame(update))
 all('details').forEach(el=>el.addEventListener('toggle',()=>{measure()}))
 // Font reflow must never reset an in-progress scroll to the URL fragment.
 document.fonts.ready.then(measure)
 measure()
}
createRoot(q('#app')).render(<App/>)
function ready(){if(!q('.chapter'))requestAnimationFrame(ready);else start()}
requestAnimationFrame(ready)
