import cues from './cues.json'

export const still=id=>window.filmStills?.[id+'-0']||'loops/'+id+'-0.webp'
const local=location.protocol==='file:'
const constrained=()=>!local&&(navigator.connection?.saveData||/2g|3g/.test(navigator.connection?.effectiveType))

// Scroll picks the visible section and the text step. Only the native media
// clock controls playback. Nothing in this controller seeks, samples or scrubs.
export function cinema(pages,state,paint){
 let active=-1,stillMode=state.still,preload
 const dialog=document.querySelector('dialog')
 const visible=()=>!document.hidden&&!dialog.open
 const players=pages.map((page,i)=>{
  const {photo,el}=page,slot=i?el.id:'hero',id=window.alevado.films?.[slot]||slot
  const video=photo.querySelector('video'),image=photo.querySelector('img')
  const button=el.querySelector('.film-toggle')
  photo.style.setProperty('--focus',cues[id].focus+'%')
  // Never expose an undecoded or failed poster, even on a deep link.
  function posterReady(){photo.classList.toggle('has-poster',image.naturalWidth>0)}
  image.addEventListener('load',posterReady)
  image.addEventListener('error',posterReady)
  posterReady()
  let manual=null,attempt=0,callback=0,delay,requested=false
  const enabled=()=>manual??!state.still
  const shouldPlay=()=>active===i&&visible()&&enabled()
  function label(){
   if(!button)return
   button.dataset.playing=String(enabled())
   button.querySelector('span').textContent=enabled()?'Pause video':'Play video'
  }
  function reveal(){
   callback=0
   if(active===i&&video.readyState>=2&&!video.error)photo.classList.add('rolling')
  }
  function attach(){
   if(video.hasAttribute('src'))return
   video.preload='auto'
   video.src='loops/'+id+'.mp4'
  }
  function play(){
   if(!shouldPlay()||requested)return
   delete photo.dataset.blocked
   attach()
   requested=true
   const ticket=++attempt
   video.play().catch(()=>{
    if(attempt!==ticket)return
    photo.dataset.blocked='true'
    requested=false
    manual=false
    label()
   })
  }
  function stop(clear=false){
   ++attempt
   requested=false
   clearTimeout(delay)
   if(callback)video.cancelVideoFrameCallback?.(callback)
   callback=0
   if(!video.paused)video.pause()
   if(clear&&video.hasAttribute('src')){
    photo.classList.remove('rolling')
    video.removeAttribute('src')
    video.load()
   }
  }
  function sync(){
   label()
   if(!shouldPlay()){stop();return}
   image.fetchPriority='high'
   if(!image.complete)image.loading='eager'
   // Allow wheel flings to pass through without initiating every media download.
   clearTimeout(delay)
   const wait=constrained()&&!image.complete?380:85
   delay=setTimeout(play,local?0:wait)
  }
  video.onplaying=()=>{
   if(!shouldPlay()){stop();return}
   if(video.requestVideoFrameCallback){
    if(!callback)callback=video.requestVideoFrameCallback(reveal)
   }else requestAnimationFrame(reveal)
  }
  video.onemptied=()=>photo.classList.remove('rolling')
  video.onwaiting=()=>{
   if(video.readyState<2)photo.classList.remove('rolling')
  }
  video.onerror=()=>{
   if(!video.hasAttribute('src'))return
   stop()
   photo.classList.remove('rolling')
   manual=false;label()
  }
  if(button)button.onclick=()=>{
   manual=!enabled()
   if(video.error)stop(true)
   if(shouldPlay())play()
   else stop()
   label()
  }
  function warm(buffered){
   image.loading='eager'
   if((local||buffered)&&enabled()&&visible()&&!constrained())attach()
  }
  function reset(){manual=null;label()}
  function retry(){
   if(!image.naturalWidth)image.src=still(id)
   if(video.error){stop(true);reset()}
   sync()
  }
  function buffered(){
   return requested&&video.readyState===4&&video.buffered.length>0&&video.buffered.end(video.buffered.length-1)>=video.duration-.1
  }
  return {stop,sync,warm,reset,retry,buffered}
 })
 const refresh=()=>players[active]?.sync()
 document.addEventListener('visibilitychange',refresh)
 new MutationObserver(refresh).observe(dialog,{attributes:true,attributeFilter:['open']})
 window.addEventListener('online',()=>players[active]?.retry())
 return i=>{
  if(active!==i||stillMode!==state.still){
   const direction=i>=active?1:-1
   if(stillMode!==state.still)players.forEach(p=>p.reset())
   stillMode=state.still
   clearTimeout(preload)
   active=i
   players.forEach((p,j)=>{
    if(j!==i)p.stop(i<0||Math.abs(i-j)>1||constrained())
   })
   refresh()
   if(i>=0&&!constrained()){
    const neighbour=players[i+direction]
    if(neighbour)preload=setTimeout(()=>{
     neighbour.warm(false)
     // Warm one film ahead only when this clip has finished downloading.
     if(!local)preload=setTimeout(()=>neighbour.warm(players[i].buffered()),2100)
    },400)
   }
  }
  if(i>0){
   const item=pages[i],p=item.progress
   paint(item,i,Math.round(p*3),p)
  }
 }
}
