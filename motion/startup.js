// Gate the reveal on the rendered first frame, a short playable buffer and layout fonts.
// Never hold text hostage to an unsupported codec, disabled autoplay or a bad connection.
export function startReveal(cover,lift){
 if(!cover)return
 const hero=document.querySelector('#home .cinema')
 const media=hero.querySelector('video')
 const bar=cover.querySelector('progress')
 const skip=cover.querySelector('button')
 const intro=cover.querySelector('video')
 const events=new AbortController(),options={signal:events.signal}
 let fonts=false,minimum=false,closed=false
 function leave(immediate=false){
  if(closed)return
  closed=true
  clearTimeout(minTime)
  clearTimeout(maxTime)
  events.abort()
  observer.disconnect()
  if(immediate){cover.remove();return}
  cover.classList.add('leave')
  document.querySelectorAll('header,.opening .line>span,.opening p,.opening .actions,.directory')
   .forEach((el,i)=>lift(el,i*45,i===0?-12:14))
  setTimeout(()=>cover.remove(),610)
 }
 function progress(){
  if(closed)return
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
  if(minimum&&((fonts&&decoded&&ready===1)||media.error||hero.dataset.blocked))leave()
 }
 const observer=new MutationObserver(progress)
 observer.observe(hero,{attributes:true,attributeFilter:['class','data-blocked']})
 const minTime=setTimeout(()=>{minimum=true;progress()},1150)
 const maxTime=setTimeout(()=>leave(),5000)
 for(const name of ['progress','playing','timeupdate','canplaythrough','error'])media.addEventListener(name,progress,options)
 document.fonts.ready.then(()=>{fonts=true;progress()})
 // On a slow link give the main film priority over decorative footage.
 if(intro){
  const play=()=>{
   if(closed)return
   intro.playbackRate=3
   intro.src='loops/glass.mp4'
   intro.play().catch(()=>{})
  }
  if(location.protocol==='file:')play()
  else media.addEventListener('canplay',play,{...options,once:true})
 }
 const dismiss=()=>leave(true)
 skip.addEventListener('click',dismiss,options)
 for(const ev of ['wheel','touchstart','pointerdown','keydown','scroll'])window.addEventListener(ev,dismiss,{...options,passive:true})
 progress()
}
