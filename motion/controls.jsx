import React from 'react'
import {ArrowUp,ArrowUpRight,Menu} from 'lucide-react'
import {modules} from './content'
import {MagnificationDock} from './MagnificationDock'
const themes=[
 ['Azure','#006abd','#64c1ff','#131518','#29323a','#f0f1f2'],
 ['Viridian','#006e60','#77dfcb','#111918','#203933','#ebf1ee'],
 ['Graphite','#435161','#d4e8f5','#141517','#35383c','#f1f2f3'],
 ['Slate','#3b5576','#bbd4eb','#181a1e','#363940','#e9ebef']
]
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

export function Dock({Logo,Links,modal,close,state,labels}){
 function menu(){
 modal('Explore Alevado',<><nav className="mobile"><a href="#home" onClick={close}>{labels.menuHome}</a><Links/><a href="#contact" onClick={close}>{labels.menuContact} <ArrowUpRight/></a></nav>
 <nav className="quick" aria-label="Jump to a module">{modules.map(([code,name])=><a key={code} title={name} href={'#'+code.toLowerCase()} onClick={close}>{code}</a>)}</nav></>)
 }
 return <><header className="site-nav">
 <div className="nav-wide">
  <Logo navigation/>
  <nav aria-label="Main navigation"><Links/></nav>
  <a className="contactlink" href="#contact">{labels.menuContact} <ArrowUpRight/></a>
 </div>
 <MagnificationDock enabled={!state.still} items={[
 {id:'menu',label:'Menu',onClick:menu,className:'menu',dialog:true,icon:<Menu/>}
 ]}>
  <a className="dock-top" href="#home" aria-label="Back to top">
   <svg className="dock-ring" viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <circle cx="20" cy="20" r="18"/><circle className="dock-progress" pathLength="100" cx="20" cy="20" r="18"/>
   </svg>
   <ArrowUp aria-hidden="true"/>
  </a>
 </MagnificationDock>
 </header><div className="progress"/></>
}

// Ignore small reversals from trackpad inertia and rubber-band scrolling.
// Use the same handoff point as the chapter controller, even after rotation.
export function navigation(header){
 const wide=header.querySelector('.nav-wide')
 const menu=header.querySelector('.menu')
 const top=header.querySelector('.dock-top')
 const ring=top.querySelector('circle:last-child')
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
 narrow.addEventListener('change',activate)
 return (y,boundary,progress,reset)=>{
  const initial=compact===null
  let next=compact
  if(initial||reset||reflow){
   next=y>=boundary
   extreme=y
  }else if(compact){
   extreme=Math.max(extreme,y)
   if(y<=boundary-16||extreme-y>=56)next=false
  }else{
   extreme=Math.min(extreme,y)
   if(y>=boundary&&y-extreme>=40)next=true
  }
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
