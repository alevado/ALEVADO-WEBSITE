import React,{useState} from 'react'

// Keep controls in stable hit areas. The browser animates artwork on its own layer.
function DockItem({item}){
 const [show,set]=useState(false)
 return <button id={item.id} className={item.className} aria-label={item.label} onClick={item.onClick}
 aria-controls={item.controls} aria-expanded={item.controls?false:undefined}
 onPointerEnter={e=>set(e.pointerType==='mouse')} onPointerLeave={()=>set(false)}
 onFocus={e=>set(e.target.matches(':focus-visible'))} onBlur={()=>set(false)}
 onKeyDown={e=>{if(e.key==='Escape')set(false)}}>
 <span className="magnified">{item.icon}</span>
 {show&&!item.controls&&<span className="hint" role="tooltip">{item.label}</span>}
 </button>
}
export function MagnificationDock({items,enabled=true,children}){
 return <div className={'controls '+(enabled?'spring':'')} role="group" aria-label="Website controls">
 {items.map(item=><DockItem key={item.id} item={item}/>)}
 {children}
 </div>
}
