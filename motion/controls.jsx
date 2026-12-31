import React from 'react'
import {ArrowUp,ArrowUpRight,House,Layers,BriefcaseBusiness,GraduationCap,Users,ChartNoAxesCombined,CircleHelp,Mail,FileText} from 'lucide-react'
import {modules} from './content'
import {MagnificationDock} from './MagnificationDock'
import {themes} from './themes'
const html=document.documentElement
function apply({theme,day}){
 if(!Number.isInteger(theme)||!themes[theme]||typeof day!=='boolean')return
 const [name,paint,glow,base,mid,paper]=themes[theme]
 const mode=day?'light':'dark'
 if(html.dataset.tone===name&&html.dataset.mode===mode)return
 html.dataset.tone=name;html.dataset.mode=mode
 for(const [key,value] of Object.entries({paint,glow,base,mid,paper}))html.style.setProperty('--'+key,value)
 document.querySelector('meta[name="theme-color"]').content=day?paper:base
}
apply(window.alevado)

// Only published settings are public. Draft previews and file copies use their snapshot.
export function watchAppearance(){
 if(location.search==='?preview')return
 if(window.alevadoCloud){window.alevadoCloud.theme=apply;return}
 if(!/^https?:$/.test(location.protocol)||location.pathname.startsWith('/preview/'))return
 let running=false,timer
 async function sync(){
  if(running||document.hidden)return
  running=true
  clearTimeout(timer)
  const controller=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),5000)
  try{
   const response=await fetch('appearance.json',{cache:'no-cache',signal:controller.signal,credentials:'omit',priority:'low'})
   if(response.ok)apply(await response.json())
  }catch{/* Keep the last published appearance while offline. */}
  finally{
   clearTimeout(timeout)
   running=false
   if(!document.hidden)timer=setTimeout(sync,location.hostname==='127.0.0.1'?3000:15000)
  }
 }
 timer=setTimeout(sync,3000)
 document.addEventListener('visibilitychange',sync)
 window.addEventListener('online',sync)
 window.addEventListener('pageshow',e=>{if(e.persisted)sync()})
}

const icons={home:House,modules:Layers,consulting:BriefcaseBusiness,training:GraduationCap,entry:Users,outcomes:ChartNoAxesCombined,questions:CircleHelp,contact:Mail}

function Directory({labels}){
 const site=window.alevado
 const names={home:labels.menuHome,modules:labels.menuModules,consulting:labels.menuConsulting,
  training:labels.menuTraining,entry:labels.entry.replaceAll('|',' '),outcomes:labels.menuOutcomes,
  questions:labels.menuQuestions,contact:labels.menuContact}
 for(const item of site.custom||[])names[item.id]=item.title.replaceAll('|',' ')
 const sections=['home','modules',...site.sections.filter(id=>!site.hidden.includes(id))]
 return <div className="dock-panel" id="dock-panel" role="region" aria-label="Explore Alevado" hidden inert>
  <div className="dock-pane">
   <div className="dock-group">
    <h2>{labels.menuSections}</h2>
    <nav className="dock-sections" aria-label="Website sections">
     {sections.map((id,i)=>{
      const Icon=icons[id]||FileText
      return <a key={id} href={'#'+(id==='modules'?modules[0][0].toLowerCase():id)} data-section={id} style={{'--row':Math.min(i,7)}}>
       <Icon aria-hidden="true"/><span>{names[id]}</span>
      </a>
     })}
    </nav>
   </div>
   <div className="dock-group">
    <h2><img src="companies/sap.svg" width="38" height="19" alt="SAP"/>{labels.menuCourses}</h2>
    <nav className="dock-modules" aria-label="SAP modules">
     {modules.map(([code,name],i)=><a href={'#'+code.toLowerCase()} key={code}
      aria-label={'SAP '+code+' · '+name} data-code={code} style={{'--row':i}}>
      <strong>{code}</strong><span>{name}</span>
     </a>)}
    </nav>
    <p className="module-name" aria-hidden="true"/>
   </div>
  </div>
 </div>
}

export function Dock({Logo,Links,state,labels}){
 return <><header className="site-nav">
 <div className="nav-wide">
  <Logo navigation/>
  <nav aria-label="Main navigation"><Links/></nav>
  <a className="contactlink" href="#contact">{labels.menuContact} <ArrowUpRight/></a>
 </div>
 <MagnificationDock enabled={!state.still} items={[
 {id:'menu',label:'Menu',className:'menu',controls:'dock-panel',icon:<>
   <span className="dock-location" hidden aria-hidden="true"/>
   <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeLinecap="round">
    <path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>
   </svg>
  </>}
 ]}>
  <a className="dock-top" href="#home" aria-label="Back to top">
   <svg className="dock-ring" viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <circle cx="20" cy="20" r="18"/><circle className="dock-progress" pathLength="100" cx="20" cy="20" r="18"/>
   </svg>
   <ArrowUp aria-hidden="true"/>
  </a>
 </MagnificationDock>
 </header><Directory labels={labels}/><div className="progress"/></>
}

// The panel is a disclosure, so the page remains scrollable while it is open.
function directory(header,menu,wide,onClose){
 const panel=document.getElementById('dock-panel')
 const sections=Array.from(panel.querySelectorAll('[data-section]'))
 const shortcuts=Array.from(panel.querySelectorAll('[data-code]'))
 const main=Array.from(wide.querySelectorAll('a'))
 const label=menu.querySelector('.dock-location')
 const caption=panel.querySelector('.module-name')
 const moduleLink=wide.querySelector('[data-tour]')
 const pane=panel.querySelector('.dock-pane')
 let last='',expanded=false
 function setOpen(next,restore=false){
  if(expanded===next)return
  expanded=next
  menu.setAttribute('aria-expanded',String(next))
  if(next&&panel.hidden){
   panel.hidden=false
   // Establish the closed transform before animating the first visible frame.
   panel.getBoundingClientRect()
  }
  panel.inert=!next
  panel.classList.toggle('is-open',next)
  header.classList.toggle('has-panel',next)
  if(next){
   pane.scrollTop=0
   const current=panel.querySelector('.dock-modules [aria-current]')||panel.querySelector('.dock-sections [aria-current]')
   if(current&&current.offsetTop+current.offsetHeight>pane.clientHeight)
    pane.scrollTop=Math.max(0,current.offsetTop-pane.clientHeight/2)
  }else{
   // Do not clip the closing transition or hide a rapidly reopened menu.
   Promise.allSettled(panel.getAnimations().map(a=>a.finished)).then(()=>{
    if(!expanded)panel.hidden=true
   })
   if(restore)menu.focus({preventScroll:true})
   onClose()
  }
 }
 menu.addEventListener('click',()=>setOpen(!expanded))
 menu.addEventListener('keydown',e=>{
  if(e.key==='ArrowDown'||(expanded&&e.key==='Tab'&&!e.shiftKey)){
   e.preventDefault()
   setOpen(true)
   sections[0].focus()
  }
 })
 panel.addEventListener('keydown',e=>{
  if(e.key==='Tab'&&e.shiftKey&&e.target===sections[0]){
   e.preventDefault()
   menu.focus({preventScroll:true})
  }
 })
 panel.addEventListener('click',e=>{
  if(e.target.closest('a'))setOpen(false,e.detail===0)
 })
 const outside=e=>{
  if(expanded&&!panel.contains(e.target)&&!menu.contains(e.target))setOpen(false)
 }
 document.addEventListener('click',outside,true)
 document.addEventListener('focusin',outside)
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&expanded){e.preventDefault();setOpen(false,true)}
 })
 const select=(links,current)=>{
  for(const link of links){
   if(link===current)link.setAttribute('aria-current','location')
   else link.removeAttribute('aria-current')
  }
 }
 function highlight(id){
  if(id===last)return
  last=id
  const active=shortcuts.find(a=>a.hash==='#'+id)
  const key=active?'modules':id
  const section=sections.find(a=>a.dataset.section===key)
  select(sections,section)
  select(shortcuts,active)
  select(main,active?moduleLink:main.find(a=>a.hash==='#'+id))
  const title=active?'SAP '+active.dataset.code:section?.textContent||''
  header.dataset.location=id
  label.textContent=title
  label.title=title
  menu.setAttribute('aria-label',title?'Menu · '+title:'Menu')
  caption.textContent=active?.querySelector('span').textContent||''
  if(moduleLink&&active){
   moduleLink.setAttribute('href',active.hash)
   moduleLink.dataset.current=title
   moduleLink.setAttribute('aria-label',title+' · '+moduleLink.textContent)
  }else if(moduleLink){
   moduleLink.setAttribute('href','#'+modules[0][0].toLowerCase())
   delete moduleLink.dataset.current
   moduleLink.removeAttribute('aria-label')
  }
  if(!document.body.classList.contains('still')){
   for(const el of expanded?[label,caption]:[label]){
    el.getAnimations().filter(a=>a.id==='location').forEach(a=>a.cancel())
    if(el.textContent)el.animate([{opacity:.45,translate:'0 3px'},{opacity:1,translate:'0 0'}],
     {id:'location',duration:200,easing:'ease-out'})
   }
  }
 }
 return {highlight,get open(){return expanded},close:()=>setOpen(false)}
}

// Ignore small reversals from trackpad inertia and rubber-band scrolling.
// Use the same handoff point as the chapter controller, even after rotation.
export function navigation(header){
 const wide=header.querySelector('.nav-wide')
 const menu=header.querySelector('.menu')
 const top=header.querySelector('.dock-top')
 const ring=top.querySelector('circle:last-child')
 let overHero=false
 const panel=directory(header,menu,wide,()=>{
  if(compact&&overHero){
   compact=false
   extreme=scrollY
   header.classList.remove('docked')
   activate()
  }
 })
 const narrow=matchMedia('(max-width:990px)')
 let compact=null,extreme=0,viewport=innerWidth,reflow=0
 // Rotation can re-anchor the document by thousands of pixels. Ignore that
 // layout correction when interpreting the direction of the next gesture.
 function resized(){
  if(viewport===innerWidth)return
  viewport=innerWidth
  cancelAnimationFrame(reflow)
  reflow=requestAnimationFrame(()=>{
   reflow=requestAnimationFrame(()=>{reflow=0})
  })
 }
 window.addEventListener('resize',resized)
 function activate(){
  const focused=document.activeElement
  const needsMenu=compact&&wide.contains(focused)
  const needsHome=!compact&&(focused===top||(!narrow.matches&&focused===menu))
  wide.inert=compact
  top.inert=!compact
  menu.inert=!compact&&!narrow.matches
  if(needsMenu)menu.focus({preventScroll:true})
  if(needsHome)wide.querySelector('.logo').focus({preventScroll:true})
 }
 narrow.addEventListener('change',()=>{panel.close();activate()})
 return (y,boundary,progress,reset,id)=>{
  overHero=y<=boundary-16
  panel.highlight(id)
  const initial=compact===null
  let next=compact
  if(initial||reset||reflow){
   next=y>=boundary
   extreme=y
  }else if(panel.open&&compact&&(!narrow.matches||y>=boundary)){
   extreme=y
  }else if(compact){
   extreme=Math.max(extreme,y)
   if(y<=boundary-16||extreme-y>=56)next=false
  }else{
   extreme=Math.min(extreme,y)
   if(y>=boundary&&y-extreme>=40)next=true
  }
  if(panel.open&&compact&&!narrow.matches)next=true
  if(next!==compact){
   compact=next
   extreme=y
   header.classList.toggle('docked',compact)
   activate()
   if(initial)requestAnimationFrame(()=>header.classList.add('nav-ready'))
  }
  if(compact)ring.style.strokeDashoffset=String(100-100*progress)
 }
}

export function magnetic(header,state){
 const items=Array.from(header.querySelectorAll('.nav-wide a'))
 let busy=false,point=null
 function move(){
 busy=false
 const boxes=items.map(item=>item.getBoundingClientRect())
 items.forEach((item,i)=>{
 const b=boxes[i],dx=point?point.clientX-b.x-b.width/2:0,dy=point?point.clientY-b.y-b.height/2:0
 const weight=point&&!state.still&&!header.classList.contains('docked')?Math.max(0,1-Math.hypot(dx,dy)/78):0
 item.style.translate=(dx*weight*.2)+'px '+(dy*weight*.25)+'px'
 item.style.scale=1+.07*weight
 })
 }
 function request(e){
 point=e
 if(!busy){busy=true;requestAnimationFrame(move)}
 }
 header.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')request(e)})
 header.addEventListener('pointerleave',()=>request(null))
}
