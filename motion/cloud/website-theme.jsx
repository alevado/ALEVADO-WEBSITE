import React,{useState} from 'react'
import {Sun,Moon,Check,ArrowUpRight} from 'lucide-react'
import {themes} from '../themes'

export function WebsiteTheme({editor}){
 const [live,setLive]=useState(editor.live)
 const [theme,select]=useState(live.theme)
 const [day,setDay]=useState(live.day)
 const [saving,busy]=useState(false)
 const [status,notify]=useState('')
 const [name,paint,glow,base,mid,paper]=themes[theme]
 const changed=live.theme!==theme||live.day!==day
 const tone=day?paper:base
 const palette={'--paper-tone':tone,'--type-tone':day?'#15202b':'#f1f4f7','--action-tone':paint,'--detail-tone':day?paint:glow,'--mid-tone':day?'#ffffff':mid}
 function choose(next,light){
  notify('')
  select(next)
  setDay(light)
 }
 async function publish(){
  if(!changed||saving)return
  busy(true)
  try{
   await editor.publishTheme(theme,day)
   setLive(editor.live)
   notify('Theme published. Visitors will see the new colours automatically.')
  }catch(e){
   notify(e.code?'Could not publish the theme. Check your connection and try again.':e.message)
  }finally{busy(false)}
 }
 return <section className="site-theme pane">
  <div className="theme-controls">
   <div><h2>Website colours</h2>
    <p className="current-theme">Live now <strong>{themes[live.theme][0]} · {live.day?'Light':'Dark'}</strong></p>
   </div>
   <fieldset disabled={saving}><legend>Colour palette</legend>
    <div className="palette-options">{themes.map(([title,colour,light,background,surface,sheet],i)=>
     <button type="button" key={title} aria-pressed={theme===i} onClick={()=>choose(i,day)}>
      <span className="colour-strip">{[background,surface,colour,light,sheet].map(col=><i key={col} style={{backgroundColor:col}}/>)}</span>
      <span>{title}{theme===i&&<Check aria-hidden="true"/>}</span>
     </button>)}
    </div>
   </fieldset>
   <fieldset disabled={saving}><legend>Display mode</legend>
    <div className="theme-modes">
     <button aria-pressed={!day} onClick={()=>choose(theme,false)}><Moon/>Dark</button>
     <button aria-pressed={day} onClick={()=>choose(theme,true)}><Sun/>Light</button>
    </div>
   </fieldset>
   <div className="theme-publish">
    <button className="dark" disabled={!changed||saving} onClick={publish}>{saving?'Publishing…':'Apply theme'}</button>
    {changed&&<button disabled={saving} onClick={()=>choose(live.theme,live.day)}>Reset</button>}
   </div>
   <p role="status">{status||'Apply theme updates only the public colours. Other draft changes stay private.'}</p>
  </div>
  <div className="theme-sample" style={palette} aria-label="Website colour preview">
   <div className="sample-hero" style={{backgroundImage:'linear-gradient(95deg,'+tone+' 2%,'+tone+'e8 32%,'+tone+'33 100%),url(/loops/'+(live.films?.hero||'hero')+'-0.webp)'}}>
    <div className="sample-nav"><img src={day?'/brand/alevado-black.svg':'/brand/alevado-white.svg'} alt="Alevado"/><span>{live.labels.menuContact}<ArrowUpRight/></span></div>
    <h3>{live.heading.split('|').map((line,i)=><span key={i}>{line.startsWith('SAP ')?<><img alt="SAP" src="/companies/sap.svg"/> {line.slice(4)}</>:line}</span>)}</h3>
    <div className="sample-actions"><span>{live.course}<ArrowUpRight/></span><span>{live.project}<ArrowUpRight/></span></div>
   </div>
   <div className="sample-bottom"><span>{live.labels.explore}</span><div>{live.modules.slice(0,8).map(([code])=><b key={code}>{code}</b>)}</div></div>
   <p>{name} · {day?'Light':'Dark'} preview</p>
  </div>
 </section>
}
