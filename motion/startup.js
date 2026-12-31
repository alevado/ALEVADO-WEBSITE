// Hold the full wordmark until the hero has a frame and a short playable buffer.
// The same seven paths move into the real link, including on skip and slow loads.
export function startReveal(cover,lift){
 if(!cover)return
 const flight=cover.querySelector('.flight')
 const logo=flight.querySelector('svg')
 const target=document.querySelector('header .logo')
 const header=target.closest('header')
 const dockWatch=new MutationObserver(()=>{
  if(header.classList.contains('docked'))retire()
 })
 const hero=document.querySelector('#home .cinema')
 const media=hero.querySelector('video')
 const bar=cover.querySelector('progress')
 const events=new AbortController(),options={signal:events.signal}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let fonts=false,formed=false,landing=false,done=false,watch,deadline,animation
 let accelerated=false,retiring=false
 const arrivals=[]
 const observer=new MutationObserver(progress)
 function finish(){
  if(done)return
  done=true
  clearTimeout(deadline)
  events.abort()
  dockWatch.disconnect()
  observer.disconnect()
  watch?.disconnect()
  animation?.cancel()
  for(const a of arrivals)a.cancel()
  logo.setAttribute('class','wordmark')
  logo.setAttribute('aria-hidden','true')
  target.append(logo)
  cover.remove()
 }
 if(location.hash||scrollY>0||reduced.matches||!flight.animate)return finish()
 cover.classList.add('ready')
 dockWatch.observe(header,{attributes:true,attributeFilter:['class']})
 // If a fast scroll has collapsed the dock, its logo is no longer a visible
 // destination. Dissolve the remaining overlay without moving the page.
 function retire(){
  if(retiring||done)return
  retiring=true
  clearTimeout(deadline)
  deadline=setTimeout(finish,420)
  watch?.disconnect()
  animation?.pause()
  cover.style.pointerEvents='none'
  const fade=cover.animate([{opacity:1},{opacity:0}],{duration:160,fill:'forwards'})
  fade.onfinish=finish
 }
 function land(){
  if(done||landing||retiring)return
  landing=true
  observer.disconnect()
  clearTimeout(deadline)
  const origin=flight.getBoundingClientRect()
  if(!origin.width||!target.offsetWidth||header.classList.contains('docked'))return retire()
  // Pin the starting box. Re-measure the actual link if the viewport changes.
  Object.assign(flight.style,{position:'absolute',left:origin.left+'px',top:origin.top+'px',width:origin.width+'px'})
  bar.value=3
  cover.classList.add('landing')
  const duration=940
  const end=performance.now()+duration
  const destination=()=>target.getBoundingClientRect()
  const transform=r=>'translate3d('+(r.left-origin.left)+'px,'+(r.top-origin.top)+'px,0) scale('+(r.width/origin.width)+')'
  const differs=(a,b)=>Math.max(Math.abs(a.left-b.left),Math.abs(a.top-b.top),Math.abs(a.width-b.width))>.15
  let goal
  function move(){
   if(done||retiring)return
   const next=destination()
   if(!next.width||header.classList.contains('docked'))return retire()
   if(goal&&!differs(next,goal))return
   const first=!goal
   goal=next
   const from=first?origin:flight.getBoundingClientRect()
   animation?.cancel()
   animation=flight.animate([{transform:transform(from)},{transform:transform(goal)}],{
    duration:first?duration:Math.max(160,end-performance.now()),
    easing:first?'cubic-bezier(.62,.02,.18,1)':'cubic-bezier(.2,.65,.25,1)',
    fill:'forwards',id:'logo-flight'
   })
   if(accelerated)animation.playbackRate=3
   animation.onfinish=e=>{
    if(done||retiring||e.target!==animation)return
    if(differs(destination(),goal))move()
    else finish()
   }
  }
  move()
  if(done||retiring)return
  watch=new ResizeObserver(move)
  for(const el of [cover,target,target.parentElement])watch.observe(el)
  window.addEventListener('resize',move,options)
  // Resolve the active theme on the arriving SVG, including CSS color-mix values.
  flight.animate([{color:getComputedStyle(logo).color},{color:'var(--fg)'}],
    {duration:340,delay:420,fill:'forwards',easing:'ease-in-out'})
  document.querySelectorAll('.opening .line>span,.opening p,.opening .actions,.directory')
   .forEach((el,i)=>arrivals.push(lift(el,395+i*32,12,410)))
  deadline=setTimeout(finish,2000)
 }
 function progress(){
  if(done||landing)return
  const decoded=hero.classList.contains('rolling')
  const ranges=media.buffered
  let ready=0
  for(let i=0;i<ranges.length;i++){
   if(ranges.start(i)<=media.currentTime+.08&&ranges.end(i)>=media.currentTime){
    const end=ranges.end(i)
    ready=end>=media.duration-.1?1:Math.min(1,(end-media.currentTime)/2.5)
    break
   }
  }
  if(media.readyState===4&&decoded)ready=1
  bar.value=Math.max(bar.value,(fonts?1:0)+(decoded?1:0)+ready)
  if(formed&&((fonts&&decoded&&ready===1)||media.error||hero.dataset.blocked))land()
 }
 // Loading can finish before, during or after the per-letter CSS animations.
 const letters=Array.from(logo.querySelectorAll('path')).flatMap(p=>p.getAnimations())
 Promise.allSettled(letters.map(a=>a.finished)).then(()=>{
  if(done||landing)return
  formed=true
  progress()
 })
 observer.observe(hero,{attributes:true,attributeFilter:['class','data-blocked']})
 deadline=setTimeout(land,4500)
 for(const name of ['progress','playing','timeupdate','canplaythrough','error'])media.addEventListener(name,progress,options)
 document.fonts.ready.then(()=>{fonts=true;progress()})
 cover.querySelector('button').addEventListener('click',finish,options)
 // Never capture or delay scrolling. A single speed change preserves the
 // current position, even when a trackpad sends many events per gesture.
 function hurry(){
  if(done||retiring||accelerated)return
  if(!landing)land()
  if(done||retiring)return
  accelerated=true
  cover.style.pointerEvents='none'
  for(const a of [...cover.getAnimations({subtree:true}),...arrivals]){
   if(a.playState==='running')a.updatePlaybackRate(3)
  }
 }
 for(const ev of ['wheel','scroll','touchmove'])window.addEventListener(ev,hurry,{...options,passive:true})
 window.addEventListener('keydown',event=>{
  if(['Escape','Tab'].includes(event.key))finish()
  else if(['ArrowDown','ArrowUp','PageDown','PageUp',' ','End','Home'].includes(event.key))hurry()
 },options)
 reduced.addEventListener('change',finish,options)
 progress()
}
