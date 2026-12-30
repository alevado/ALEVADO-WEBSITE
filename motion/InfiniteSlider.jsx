import React,{useEffect,useRef} from 'react'

// Animate exactly one cycle on the compositor. Run JS only for a resize or hover ramp.
export function InfiniteSlider({children,gap=56,duration=29,durationOnHover=83,direction='horizontal',reverse=false,className=''}) {
 const track=useRef(null)
 useEffect(()=>{
 const wrapper=track.current,row=wrapper.firstElementChild,cycle=row.firstElementChild
 let visible=false,animation,ramp,hover=false
 const sync=()=>{
 if(!animation)return
 if(visible&&!document.hidden&&!document.body.classList.contains('still'))animation.play()
 else animation.pause()
 }
 const resize=()=>{
 const distance=(direction==='horizontal'?cycle.offsetWidth:cycle.offsetHeight)+gap
 const end=(direction==='horizontal'?'translateX':'translateY')+'(-'+distance+'px)'
 const time=animation?.currentTime||0
 animation?.cancel()
 animation=row.animate([{transform:'none'},{transform:end}],{iterations:Infinity,duration:duration*1000,direction:reverse?'reverse':'normal'})
 animation.currentTime=time
 animation.playbackRate=hover?duration/durationOnHover:1
 sync()
 }
 const adjust=slow=>{
 hover=slow
 if(!animation)return
 const start=performance.now(),from=animation.playbackRate,to=slow?duration/durationOnHover:1
 cancelAnimationFrame(ramp)
 function ease(t){
 const k=Math.max(0,Math.min(1,(t-start)/350))
 animation.updatePlaybackRate(from+(to-from)*k*k*(3-2*k))
 if(k<1)ramp=requestAnimationFrame(ease)
 }
 ramp=requestAnimationFrame(ease)
 }
 const enter=()=>adjust(true),leave=()=>adjust(false)
 const area=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()})
 const size=new ResizeObserver(resize)
 const mode=new MutationObserver(sync)
 area.observe(wrapper);size.observe(cycle);mode.observe(document.body,{attributes:true,attributeFilter:['class']})
 wrapper.addEventListener('mouseenter',enter);wrapper.addEventListener('mouseleave',leave)
 document.addEventListener('visibilitychange',sync)
 return ()=>{
 area.disconnect();size.disconnect();mode.disconnect();cancelAnimationFrame(ramp);animation?.cancel()
 wrapper.removeEventListener('mouseenter',enter);wrapper.removeEventListener('mouseleave',leave)
 document.removeEventListener('visibilitychange',sync)
 }
 },[duration,durationOnHover,direction,reverse,gap])
 return <div className={'slider '+className} ref={track} aria-label="Where students have been placed">
 <div className="moving" style={{gap,flexDirection:direction==='horizontal'?'row':'column'}}>
 {[0,1,2].map(i=><div key={i} className="cycle" style={{gap,flexDirection:'inherit'}} aria-hidden={i>0}>{children}</div>)}
 </div>
 </div>
}
const logos=[
 ['Renault Nissan Technology & Business Centre India','companies/rntbci.svg'],
 ['HTC Global Services','companies/htc.png'],
 ['Tata Consultancy Services','companies/tcs.svg'],
 ['Robert Bosch','companies/bosch.webp'],
 ['HP','companies/hp.svg'],
 ['Accenture','companies/accenture.svg'],
 ['Infosys','companies/infosys.svg'],
 ['Deloitte','companies/deloitteDark.svg']
]
export function Employers(){
 const employers=window.alevado.employers||[...logos.map(([name])=>name),'i-NOVATE Group']
 return <InfiniteSlider gap={72} duration={31} durationOnHover={94}>
 {employers.map((name,key)=>{
 const i=logos.findIndex(([title])=>title.toLowerCase()===name.toLowerCase())
 return i<0?<span key={key} className="brand">{name}</span>:<span key={key} className={'brand logo'+i}><img src={logos[i][1]} alt={name} title={name} decoding="async" loading="lazy"/></span>
 })}
 </InfiniteSlider>
}
