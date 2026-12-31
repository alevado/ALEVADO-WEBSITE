import {WebsiteTheme} from './website-theme'
import {Letters,blankLetter} from './letters'
import React,{useEffect,useRef,useState,useMemo} from 'react'
import {createRoot} from 'react-dom/client'
import {doc,collection,query,onSnapshot,orderBy,serverTimestamp,runTransaction,limit} from 'firebase/firestore'
import {Palette,House,ChartPie,Columns3,BriefcaseBusiness,GraduationCap,Users,ReceiptText,CalendarDays,MessageCircle,Video,Zap,Settings,Bell,ChevronLeft,ChevronRight,Search,ArrowUpRight,Plus,History,Clock,Check,Download,Menu,X,LogOut,ArrowRight,Pause,Play,Timer,Undo2,CalendarPlus,FileText,ExternalLink,ChevronDown,CheckCheck,BookOpen,CircleDollarSign,Folder,Inbox,SlidersHorizontal,Pencil,Trash2,Ellipsis,UserRound} from 'lucide-react'
import {dayKey,addDays,open,won,course,created,updated,summary,money,stamp,csv} from './metrics'
const areas=[
 ['MAIN',['Dashboard',House],['Analytics',ChartPie],['Projects',Columns3]],
 ['BUSINESS',['Courses',GraduationCap],['Clients',BriefcaseBusiness],['Invoices',ReceiptText],['Letterhead',FileText]],
 ['TEAM',['Team',Users],['Schedule',CalendarDays],['Inbox',MessageCircle]],
 ['WORKSPACE',['Website theme',Palette],['Media',Video],['Activity',Zap],['Settings',Settings]]
]
const names=areas.flatMap(group=>group.slice(1))
const small=['Dashboard','Analytics','Projects','Inbox','Menu']
const descriptors={
 Invoices:['Invoice','Invoice number or client','Due date',['Draft','Sent','Paid','Overdue']],
 Team:['Team member','Name','',['Available','Busy','Away']],
 Schedule:['Event','Event name','Event date',['Planned','Done','Cancelled']]
}
const minus=new Intl.NumberFormat('en-IN')
const pretty=(n)=>minus.format(n)
function Roll({value}){
 const [shown,set]=useState(value),first=useRef(true)
 useEffect(()=>{
  const from=first.current?0:shown
  first.current=false
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||from===value){set(value);return}
  const start=performance.now()
  let raf
  function tick(t){
   const pos=Math.min(1,(t-start)/700)
   set(Math.round(from+(value-from)*(1-(1-pos)**4)))
   if(pos<1)raf=requestAnimationFrame(tick)
  }
  raf=requestAnimationFrame(tick)
  return ()=>cancelAnimationFrame(raf)
 },[value])
 return <span className="rolling-number" aria-label={String(value)}>{[...pretty(shown)].map((n,i)=><span key={i+'-'+n} aria-hidden="true">{n}</span>)}</span>
}
function Spark({values}){
 const max=Math.max(...values,1)
 const pts=values.map((n,i)=>[i*75/(values.length-1),29-25*n/max])
 const line=pts.reduce((s,[x,y],i)=>i?s+' L'+x+' '+y:'M'+x+' '+y,'')
 return <svg className="spark" viewBox="-2 -2 82 37" aria-hidden="true"><path d={line} pathLength="1"/><circle cx="75" cy={pts.at(-1)[1]} r="3"/></svg>
}
function Kpis({data,inspect}){
 return <div className="kpis">{['Enquiries','Courses','Projects','Conversions'].map((name,i)=>{
  const Icon=[Inbox,GraduationCap,BriefcaseBusiness,CheckCheck][i],n=data.current[i],prev=data.previous[i]
  const pct=prev?Math.round((n-prev)*100/prev):0
  return <button key={name} className={'pane kpi '+(i===2?'wine':'')} onClick={()=>inspect(i)}>
   <div><i className="medal"><Icon/></i><small title="Compared with the preceding period">{prev?(pct>=0?'↗ ':'↘ ')+Math.abs(pct)+'%':n?'New':'—'}</small></div>
   <strong><Roll value={n}/></strong>
   <div><span>{name}<small>{data.dates.length} days · {prev} prior</small></span><Spark values={Object.values(data.buckets).map(day=>day[i])}/></div>
  </button>
 })}</div>
}
function Dialog({title,close,children}){
 const ref=useRef()
 useEffect(()=>{const d=ref.current;d.showModal();return ()=>d.close()},[])
 return <dialog ref={ref} className="drawer" aria-label={title} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
 <section><header><h2>{title}</h2><button aria-label="Close" onClick={close}><X/></button></header>{children}</section></dialog>
}
function Calendar({events,date,select,show,create,full=false}){
 const start=addDays(date,-((date.getDay()+6)%7)),key=dayKey(date)
 const items=events.filter(e=>e.day===key).sort((a,b)=>a.time.localeCompare(b.time))
 return <section className="pane calendar">
  <div className="dayline"><b>{date.getDate()}</b><div><strong>{date.toLocaleDateString('en-GB',{weekday:'long'})}</strong><small>{date.toLocaleDateString('en-GB',{month:'long',year:'numeric'})} · {items.length} due</small></div>
  {full?<input aria-label="Choose date" type="date" value={key} onChange={e=>e.target.value&&select(new Date(e.target.value+'T12:00:00'))}/>:<button aria-label="Open schedule" onClick={show}><CalendarDays/></button>}</div>
  {full&&<div className="pager"><button aria-label="Previous week" onClick={()=>select(addDays(date,-7))}><ChevronLeft/></button><button onClick={()=>select(new Date())}>Today</button><button aria-label="Next week" onClick={()=>select(addDays(date,7))}><ChevronRight/></button></div>}
  <div className="week">{Array.from({length:7},(_,i)=>{
   const d=addDays(start,i),k=dayKey(d)
   return <button key={k} aria-label={d.toDateString()} aria-pressed={k===key} className={events.some(e=>e.day===k)?'due':''} onClick={()=>select(d)}><small>{'MTWTFSS'[i]}</small>{d.getDate()}</button>
  })}</div>
  <div className="agenda">{items.length?items.slice(0,full?undefined:3).map(e=><button key={e.id} onClick={e.select}><time>{e.time||'Anytime'}</time><span>{e.title}<small>{e.label}</small></span><ArrowUpRight/></button>):<div className="clear"><CalendarDays/>No follow-ups scheduled<button onClick={create}><Plus/>Add event</button></div>}</div>
  {!full&&items.length>3&&<button onClick={show}>View {items.length-3} more</button>}
 </section>
}
function Trend({data,days,setDays}){
 const count=days===7?7:days===30?6:9
 const size=days/count
 const points=Array.from({length:count},(_,i)=>{
  const values=data.dates.slice(i*size,(i+1)*size)
  const sum=j=>values.reduce((n,k)=>n+data.buckets[k][j],0)
  return {label:new Date(values[0]+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'}),a:sum(1),b:sum(2)}
 })
 const max=Math.max(1,...points.map(p=>p.a+p.b))
 return <section className="pane trend"><header><div><h2>Enquiry volume</h2><p>{size===1?'Daily totals':size+'-day totals'} · Courses and projects</p></div>
 <div className="switch">{[7,30,90].map(n=><button aria-pressed={n===days} key={n} onClick={()=>setDays(n)}>{n} days</button>)}</div></header>
 <div className="legend"><i/>Courses<i/>Projects</div>
 <div className="bars" key={days}>{points.map(p=><div key={p.label} title={p.a+' courses, '+p.b+' projects'}><strong>{p.a+p.b}</strong><b style={{height:p.a*83/max+'%'}}/><b style={{height:p.b*83/max+'%'}}/><small>{p.label}</small></div>)}</div></section>
}
function Editor({editor,tab,setTab,courseView=false}){
 const host=useRef()
 useEffect(()=>{
  if(tab!=='Appearance')editor.select(host.current,tab)
  return ()=>editor.select(null)
 },[tab])
 return <section className="editor"><nav className="editor-tabs">{(courseView?['Modules','Training','Eligibility','Placements','Media']:editor.headings).map(s=><button key={s} aria-pressed={tab===s} onClick={()=>setTab(s)}>{s}</button>)}</nav>{tab==='Appearance'?<WebsiteTheme editor={editor}/>:<div ref={host}/>}</section>
}
function RecordForm({record,submit,remove}){
 const {type}=record,[label,field,day,options]=descriptors[type]
 const [pending,set]=useState(false)
 const act=async fn=>{set(true);try{await fn()}finally{set(false)}}
 return <form className="item-form" onSubmit={e=>{
  e.preventDefault()
  const values=Object.fromEntries(new FormData(e.target))
  if(values.title.trim())act(()=>submit({...record,...values,title:values.title.trim()}))
 }}>
 <label>{field}<input required maxLength={120} name="title" defaultValue={record.title}/></label>
 <label>Status<select name="status" defaultValue={record.status}>{options.map(s=><option key={s}>{s}</option>)}</select></label>
 {day&&<label>{day}<input required type="date" name="day" defaultValue={record.day}/></label>}
 {type==='Schedule'&&<label>Start time<input type="time" name="time" defaultValue={record.time}/></label>}
 {type==='Invoices'&&<label>Amount (INR)<input type="number" required name="amount" min="0" max="999999999" step=".01" defaultValue={record.amount}/></label>}
 <label>{type==='Team'?'Role':'Notes'}<textarea maxLength={1000} name="memo" defaultValue={record.memo}/></label>
 {type==='Team'&&<p>Directory entries never grant administrator access.</p>}
 <div className="actions"><button className="dark" disabled={pending}>Save {label.toLowerCase()}</button>
 {record.id&&<button type="button" disabled={pending} onClick={()=>confirm('Delete this '+label.toLowerCase()+'?')&&act(()=>remove(record))}><Trash2/> Delete</button>}</div></form>
}

function Studio({auth,db,detail,editor,stages}){
 const [rows,setRows]=useState([]),[tasks,setTasks]=useState([]),[capacity,setCapacity]=useState(200)
 const [letter,setLetter]=useState(()=>blankLetter(editor.live))
 const [courseTab,setCourseTab]=useState('Modules')
 const [page,setPage]=useState(location.hash==='#theme'?'Website theme':'Dashboard'),[tab,setTab]=useState('Homepage')
 const [panel,setPanel]=useState(null),[compact,fold]=useState(false),[days,setDays]=useState(30)
 const [moduleCode,pickModule]=useState('')
 const [search,term]=useState(''),[status,filter]=useState(''),[type,narrow]=useState(''),[at,setAt]=useState(0)
 const [live,state]=useState('Connecting'),[ready,connected]=useState(false),[more,canLoad]=useState(false)
 const [saveError,problem]=useState('')
 const [notice,tell]=useState(null),[busy,setBusy]=useState(false),[now,clock]=useState(()=>new Date()),[date,select]=useState(()=>new Date())
 const [timer,setTimer]=useState(0),[clocked,elapsed]=useState(0)
 const admin=useRef(auth.currentUser).current
 const message=(text,undo)=>tell({text,undo})
 const close=()=>{problem('');setPanel(null)}
 const go=(name,options={})=>{
  close();chooseStage('');pickModule(options.code||'');setPage(name);filter(options.status||'');narrow(options.kind||'');term(options.search||'');setAt(0)
  if(name==='Website theme'||location.hash==='#theme')history.replaceState(null,'',location.pathname+location.search+(name==='Website theme'?'#theme':''))
  if(name==='Courses')setCourseTab(options.board?'Enrolments':'Modules')
  if(options.tab)setTab(options.tab)
  window.scrollTo({top:0,behavior:'instant'})
 }
 const alerts=rows.filter(row=>row.status==='New'||(open(row)&&row.followUp&&row.followUp<=dayKey(now)))
 const lookup=()=>setPanel('Search')
 useEffect(()=>{
  const key=e=>{
   if(document.querySelector('dialog[open]'))return
   if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();lookup()}
  }
  const tick=setInterval(()=>clock(new Date()),30000)
  const logOut=()=>{if(document.visibilityState==='visible')clock(new Date())}
  document.addEventListener('keydown',key);document.addEventListener('visibilitychange',logOut)
  return ()=>{clearInterval(tick);document.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',logOut)}
 },[])
 useEffect(()=>{
  const disconnect=()=>state('Offline')
  const reconnect=()=>state('Connecting')
  window.addEventListener('offline',disconnect)
  window.addEventListener('online',reconnect)
  const stop=onSnapshot(query(collection(db,'enquiries'),orderBy('createdAt','desc'),limit(capacity+1)),{includeMetadataChanges:true},s=>{
   state(!navigator.onLine?'Offline':s.metadata.fromCache?'Connecting':'Live')
   if(!s.metadata.fromCache)connected(true)
   canLoad(s.size>capacity)
   setRows(s.docs.slice(0,capacity).map(d=>({...d.data(),id:d.id})))
  },e=>{state('Unavailable');setRows([]);connected(false);if(e.code==='permission-denied')editor.leave()})
  return ()=>{stop();window.removeEventListener('offline',disconnect);window.removeEventListener('online',reconnect)}
 },[capacity])
 useEffect(()=>onSnapshot(collection(db,'workspace'),s=>setTasks(s.docs.map(d=>({...d.data(),id:d.id}))),()=>message('Workspace data is unavailable. Reload to reconnect.')),[])
 useEffect(()=>{if(!notice)return;const t=setTimeout(()=>tell(null),8000);return()=>clearTimeout(t)},[notice])
 useEffect(()=>{
  if(!timer)return
  const t=setInterval(()=>elapsed(Math.floor((Date.now()-timer)/1000)),1000)
  return()=>clearInterval(t)
 },[timer])
 const change=async(row,next)=>{
  if(busy||!next||row.status===next)return
  setBusy(true)
  try{
   const ref=doc(db,'enquiries',row.id)
   await runTransaction(db,async tx=>{
    const current=(await tx.get(ref)).data()
    if(!current||current.status!==row.status)throw Error('conflict')
    tx.update(ref,{status:next,notes:current.notes||'',assignee:current.assignee||'',followUp:current.followUp||'',updatedBy:auth.currentUser.email,updatedAt:serverTimestamp()})
   })
   message('Moved to '+next,()=>change({...row,status:next},row.status))
  }catch{message('Could not move this enquiry. Check the latest stage and retry.')}
  finally{setBusy(false)}
 }
 const save=async(record,remove=false)=>{
  problem('')
  const ref=record.id?doc(db,'workspace',record.id):doc(collection(db,'workspace'))
  try{
   await runTransaction(db,async tx=>{
    const current=(await tx.get(ref)).data()
    if(current?.revision!==record.revision)throw Error('conflict')
    if(remove){tx.delete(ref);return}
    const value={...record,updatedAt:serverTimestamp(),revision:(record.revision||0)+1}
    delete value.id;delete value.updatedBy
    tx.set(ref,value)
   })
   close()
   message(remove?'Record deleted':'Changes saved',remove?()=>save({...record,revision:undefined,id:undefined}):null)
  }catch(e){(panel?problem:message)(e.message==='conflict'?'Another administrator edited this entry. Reopen it to continue.':'Unable to save. Check your connection.')}
 }
 const add=type=>setPanel({type,day:type==='Team'?'':dayKey(date),time:'',memo:'',title:'',status:descriptors[type][3][0],amount:''})
 const openRow=row=>{close();detail(row,item=>{
  if((letter.body||letter.image)&&!confirm('Replace the current letter draft and clear its signature?'))return
  setLetter(blankLetter(editor.live,item));go('Letterhead')
 },editor.live,message)}
 const events=[...rows.filter(r=>r.followUp&&open(r)).map(r=>({id:r.id,day:r.followUp,time:'',title:r.company||r.name,label:(r.subject||r.modules.join(', '))+' · '+r.status,select:()=>openRow(r)})),
 ...tasks.filter(r=>r.day&&['Planned','Sent','Overdue'].includes(r.status)).map(r=>({...r,label:r.type==='Invoices'?'Invoice due':r.memo||'Meeting',select:()=>setPanel(r)}))]
 const metrics=useMemo(()=>summary(rows,days,now),[rows,days,now])
 const period=rows.filter(r=>dayKey(created(r))>=metrics.dates[0])
 const newCount=rows.filter(r=>r.status==='New').length
 const active=rows.filter(open),touched=rows.length-newCount
 const ratio=rows.length?Math.round(100*touched/rows.length):0
 const team=tasks.filter(t=>t.type==='Team')
 const activity=[...rows.map(r=>({id:r.id,label:r.company||r.name,info:r.updatedAt?'Stage · '+r.status:'New '+r.kind+' enquiry',when:updated(r),open:()=>openRow(r)})),...tasks.map(t=>({id:t.id,label:t.title,info:t.type+' · '+t.status,when:updated(t),open:()=>setPanel(t)}))].sort((a,b)=>b.when-a.when)
 const exportReport=()=>csv('alevado-enquiries',[['Date','Enquiries','Courses','Projects','Conversions'],...metrics.dates.map(key=>[key,...metrics.buckets[key]])])
 const inspect=i=>{setPanel({filter:r=>[true,course(r),r.kind==='project',won(r)][i],label:['Enquiries','Courses','Projects','Conversions'][i]+' · '+days+' days'})}
 function flipTimer(){
  if(timer){setTimer(0);setPanel({type:'Schedule',day:dayKey(new Date(timer)),time:new Date(timer).toTimeString().slice(0,5),title:'Work session',status:'Done',memo:'Duration '+duration,amount:''})}
  else{elapsed(0);setTimer(Date.now())}
 }
 const duration=[Math.floor(clocked/3600),Math.floor(clocked/60)%60,clocked%60].map(n=>String(n).padStart(2,'0')).join(':')
 const heading=page==='Dashboard'?'Good '+(now.getHours()<12?'morning':now.getHours()<17?'afternoon':'evening')+', '+(admin.displayName?.split(' ')[0]||'Alevado'):page
 const tools=[
  [BriefcaseBusiness,'Project board','Review implementation requests',()=>go('Projects')],
  [GraduationCap,'Course enquiries','Review training requests',()=>go('Courses',{board:true})],
  [CalendarPlus,'Add event','Set a date and time',()=>add('Schedule')],
  [Clock,timer?'Stop timer':'Start timer',timer?duration:'Track a work session',flipTimer],
  [Pencil,'Edit website','Preview and publish changes',()=>go('Settings',{tab:'Homepage'})],
  [Download,'Download report',days+' days · CSV',exportReport]
 ]
 const paid=tasks.filter(t=>t.type==='Invoices'&&t.status==='Paid').reduce((sum,t)=>sum+Number(t.amount),0)
 const tally=name=>name==='Inbox'?newCount:name==='Invoices'?tasks.filter(t=>t.type===name&&t.status==='Overdue').length:name==='Notifications'?alerts.length:0
 const navButton=([name,Icon])=><button key={name} title={name} aria-label={name} className={'nav-item '+(page===name?'selected':'')} onClick={()=>name==='Menu'?setPanel('Menu'):go(name)}><Icon/><span>{name}</span>{!!tally(name)&&<b>{tally(name)}</b>}</button>
 const identity=<button className="identity" aria-label="Account and sign out" onClick={()=>setPanel('Account')}><i>{(admin.displayName||admin.email).slice(0,1).toUpperCase()}</i><span>{admin.displayName||'Administrator'}<small>{admin.email}</small></span><Ellipsis/></button>
 const navigation=<><div className="branding"><img className="brand-initial" src="/brand/favicon.svg" alt="Alevado"/><span><img src="/brand/alevado-white.svg" width="133" height="19" alt="Alevado"/><small>Admin workspace</small></span></div>
 <button className="ask" aria-label="Search workspace" onClick={lookup}><i/><span>Search workspace</span><kbd>⌘K</kbd></button>
 {areas.map(([title,...links])=><div className="navgroup" key={title}><small>{title}</small>{links.map(navButton)}</div>)}
 <div className="bottom">{navButton(['Notifications',Bell])}{identity}</div></>
 const itemButton=r=><button key={r.id} className="lead" onClick={()=>openRow(r)}><span><strong>{r.company||r.name}</strong><small>{r.company?r.name:r.email}</small></span><span>{r.kind==='contact'?'Message':course(r)?'Course':'Project'}<small>{r.subject||r.modules.join(' · ')}{r.reply?' · '+r.reply.state:''}</small></span><span>{stamp(created(r))}<small>{r.followUp?'Due '+r.followUp:r.assignee||'Unassigned'}</small></span><i className={'badge '+(r.status==='New'?'new':'')}>{r.status}</i></button>
 const empty=text=><div className="empty"><Inbox/>{text}</div>
 const cal=full=><Calendar {...{events,date,select,full}} show={()=>go('Schedule')} create={()=>add('Schedule')}/>
 const kpis=<Kpis data={metrics} inspect={inspect}/>
 const activityList=items=><section className="pane list">{items.length?items.map(r=><button key={r.id} className="log" onClick={r.open}><i className="medal"><Zap/></i><span>{r.label}<small>{r.info}</small></span><small>{stamp(r.when)}</small><ArrowUpRight/></button>):empty('Activity will appear when the first record arrives.')}</section>
 const optionsFilter=Array.from(new Set([...stages.course,...stages.project,...stages.contact]))
 const matches=(r,q=search)=>[r.name,r.phone,r.email,r.company,r.assignee,r.subject,r.description,r.background,r.id,r.status,r.reply?.state,r.modules.join(' ')].join(' ').toLowerCase().includes(q.toLowerCase().trim())
 const result=rows.filter(r=>matches(r)&&(!moduleCode||r.modules.includes(moduleCode))&&(!type||r.kind===type)&&(!status||r.status===status))
 const dataset=tasks.filter(t=>t.type===page).sort((a,b)=>updated(b)-updated(a))
 const start=Math.min(at,Math.floor(Math.max(0,result.length-1)/20)*20)
 const [selectedStage,chooseStage]=useState('')
 const board=(page==='Courses'&&courseTab==='Enrolments')||page==='Projects',kind=page==='Courses'?'course':'project'
 const inBoard=rows.filter(row=>row.kind===kind)
 const dashboard=page==='Dashboard'
 const [q,setQ]=useState('')
 useEffect(()=>{setQ('')},[panel])
 const found=s=>s.toLowerCase().includes(q.trim().toLowerCase())
 const dialogTitle=typeof panel==='string'?panel:panel?.filter?panel.label:panel?(panel.id?'Edit ':'New ')+descriptors[panel.type][0].toLowerCase():''
 const detailRows=panel?.filter?period.filter(panel.filter):[]
 const timeLine=now.toLocaleDateString('en-IN',{weekday:'long',month:'long',day:'numeric'})
 const invoices=()=>csv('alevado-invoices',[['Invoice','INR','Due date','Status'],...dataset.map(t=>[t.title,t.amount,t.day,t.status])])

 return <div className={'studio '+(compact?'compact':'')}>
 <aside className="dock"><button className="fold" aria-label="Collapse or expand navigation" onClick={()=>fold(!compact)}><ChevronLeft/></button><nav>{navigation}</nav></aside>
 <nav className="pocket">{small.map(name=>navButton(names.find(x=>x[0]===name)||[name,Menu]))}</nav>
 <main className="surface">
 <header className="mast"><div><h1>{heading}</h1><p>{timeLine} · <span className={'presence '+(ready&&live==='Live'?'online':'')}>{live}</span>{dashboard?' · '+alerts.length+(alerts.length===1?' needs':' need')+' attention':''}</p></div>
 <div className="actions">
 {dashboard&&<><button onClick={()=>go('Activity')}><History/>Activity log</button><button onClick={()=>go('Website theme')}><Palette/>Website theme</button><button className="dark" onClick={()=>go('Inbox')}><MessageCircle/>Open inbox</button></>}
 {page==='Analytics'&&<button className="dark" onClick={exportReport}><Download/>Download report</button>}
 {page==='Invoices'&&<button onClick={invoices}><Download/>Export CSV</button>}
 {descriptors[page]&&<button className="dark" onClick={()=>add(page)}><Plus/>Add {descriptors[page][0].toLowerCase()}</button>}
 {['Website theme','Settings'].includes(page)&&<a className="pill" href="/" target="_blank" rel="noopener"><ExternalLink/>View website</a>}
 {!dashboard&&<button className="round" aria-label="Search" onClick={lookup}><Search/></button>}
 </div></header>
 {more&&<div className="range-alert">Showing the latest {capacity} enquiries. Totals and search reflect this selection.<button onClick={()=>setCapacity(n=>n+200)}>Load 200 older records</button></div>}
 <div className="room" key={page}>
 {dashboard&&<>
 <div className="overview">
 <section className="pane wine hero"><div className="copy">
 <button className="tag" onClick={()=>go('Notifications')}><i/>{ready?newCount+' new '+(newCount===1?'enquiry':'enquiries'):'Connecting to inbox'}</button>
 <h2>This <em>week</em> at Alevado</h2>
 <p>{active.length?active.length+' open '+(active.length===1?'request':'requests')+' across training and consulting.':'New course and project requests will appear here.'}</p>
 <div className="stats">{[[active.filter(course).length,'Courses'],[active.filter(r=>r.kind==='project').length,'Projects'],[events.filter(e=>e.day===dayKey(now)).length,'Due today']].map(([n,label])=><div key={label}><Roll value={n}/><small>{label}</small></div>)}</div>
 <div className="actions"><button onClick={()=>go('Analytics')}>Analytics <ArrowUpRight/></button><button onClick={()=>add('Schedule')}><Plus/>Add event</button></div></div>
 <button className="progress-ring" aria-label="Reviewed enquiries" onClick={()=>go('Inbox')}><svg viewBox="0 0 130 130"><circle cx="65" cy="65" r="57"/><circle pathLength="100" cx="65" cy="65" r="57" style={{strokeDashoffset:100-ratio}}/></svg><span><strong><Roll value={ratio}/>%</strong><small>reviewed</small></span>
 {['MM','SD','FICO','PP','QM','EWM'].map((code,i)=><i key={i} style={{'--i':i}}>{team[i]?.title.slice(0,2).toUpperCase()||code}</i>)}</button>
 </section>{cal(false)}
 </div>
 {kpis}
 <div className="shortcuts">{tools.map(([Icon,label,hint,action])=><button key={label} className="pane" onClick={action}><i className="medal"><Icon/></i><span>{label}<small>{hint}</small></span></button>)}</div>
 <header className="sub"><h2>Latest enquiries</h2><button onClick={()=>go('Inbox')}>View all <ArrowRight/></button></header>
 <section className="pane list">{rows.length?rows.slice(0,5).map(itemButton):empty('No enquiries yet.')}</section></>}
 {page==='Analytics'&&<>{kpis}<Trend {...{data:metrics,days,setDays}}/><div className="twins">
 <section className="pane rank"><h2>Module demand</h2><p>Selections in the last {days} days</p>{Object.entries(metrics.modules).sort((a,b)=>b[1]-a[1]).map(([code,n])=><button key={code} onClick={()=>setPanel({label:code+' enquiries',filter:r=>r.modules.includes(code)})}><b>{code}</b><meter min="0" max={Math.max(period.length,1)} value={n}/>{n}</button>)}{!period.length&&empty('No module selections in this period.')}</section>
 <section className="pane rank"><h2>Outcomes</h2><p>For enquiries received in this period</p>
 {['Enrolled','Completed','Won','Lost','Closed'].map(s=><button key={s} onClick={()=>setPanel({label:s,filter:r=>r.status===s})}>{s}<b>{period.filter(r=>r.status===s).length}</b></button>)}</section></div></>}
 {page==='Letterhead'&&<Letters site={editor.live} doc={letter} change={setLetter}/>}
 {page==='Courses'&&<>
 <div className="switch"><button aria-pressed={courseTab!=='Enrolments'} onClick={()=>setCourseTab('Modules')}><BookOpen/>Course content</button>
 <button aria-pressed={courseTab==='Enrolments'} onClick={()=>setCourseTab('Enrolments')}><Users/>Enquiries · {inBoard.length}</button></div>
 {courseTab!=='Enrolments'&&<>
 <section className="pane catalogue"><header><h2>Course catalogue</h2><span>{editor.live.modules.length} published</span></header>
 <div>{editor.live.modules.map(([code,name])=>{
 const leads=inBoard.filter(r=>r.modules.includes(code))
 return <div key={code}><button title={'Edit '+name} onClick={()=>{
 setCourseTab('Modules')
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
 const course=Array.from(document.querySelectorAll('.course-edit')).find(el=>el.querySelector('summary').textContent.startsWith(code+' · '))
 if(!course)return message('This module was removed from your draft.')
 course.open=true;course.scrollIntoView({block:'start'});course.querySelector('summary').focus({preventScroll:true})
 }))
 }}><b>{code}</b><span>{name}<small>{leads.filter(won).length} enrolled or completed</small></span><Pencil/></button>
 <button title={'See enquiries for '+name} onClick={()=>go('Inbox',{kind:'course',code})}>{leads.length} {leads.length===1?'enquiry':'enquiries'}<ArrowUpRight/></button></div>
 })}</div></section>
 <Editor editor={editor} tab={courseTab} setTab={setCourseTab} courseView/>
 </>}
 </>}
 {page==='Inbox'&&<>
 <section className="pane incoming"><header><h2>Incoming</h2><span>{newCount} awaiting review</span></header>
 <div>{[['','All'],['New','New'],['Approved','Approved'],['On hold','On hold'],['Closed','Closed']].map(([key,title])=><button key={key} aria-pressed={status===key} onClick={()=>{filter(key);setAt(0)}}>{title} <b>{rows.filter(r=>!key||r.status===key).length}</b></button>)}</div>
 </section>
 {moduleCode&&<div><button onClick={()=>{pickModule('');setAt(0)}}>SAP {moduleCode}<X/></button></div>}
 <div className="filters"><input type="search" placeholder="Search name, company, phone or module" aria-label="Filter enquiries" value={search} onChange={e=>{term(e.target.value);setAt(0)}}/><select aria-label="Enquiry type" value={type} onChange={e=>{narrow(e.target.value);setAt(0)}}><option value="">All enquiries</option><option value="course">Course</option><option value="project">Project</option><option value="contact">Message</option></select><select aria-label="Stage" value={status} onChange={e=>{filter(e.target.value);setAt(0)}}><option value="">All stages</option>{optionsFilter.map(s=><option key={s}>{s}</option>)}</select></div>
 <div className="pane list leads">{result.length?result.slice(start,start+20).map(itemButton):empty(rows.length?'No matching enquiries.':'Waiting for the first enquiry.')}</div>
 <div className="pager"><button disabled={!start} onClick={()=>setAt(start-20)}>Previous</button>{result.length?start+1:0}–{Math.min(result.length,start+20)} of {result.length}<button disabled={start+20>=result.length} onClick={()=>setAt(start+20)}>Next</button></div></>}
 {board&&<><p>Open a request to add notes or set a follow-up. Use its stage menu or drag it to another column.</p>
 <div className="stage-tabs"><button aria-pressed={!selectedStage} onClick={()=>chooseStage('')}>All · {inBoard.length}</button>{stages[kind].map(s=><button key={s} aria-pressed={selectedStage===s} onClick={()=>chooseStage(s)}>{s} · {inBoard.filter(r=>r.status===s).length}</button>)}</div>
 {!inBoard.length&&!selectedStage&&empty('No '+kind+' enquiries yet.')}
 <div className="lane-wrap" key={selectedStage}>{stages[kind].filter(s=>selectedStage?s===selectedStage:inBoard.length>0).map(s=><section key={s} className={"lane pane "+(selectedStage?"solo":inBoard.some(r=>r.status===s)?"filled":"unused")} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const id=e.dataTransfer.getData('text/plain'),row=rows.find(r=>r.id===id&&r.kind===kind);if(row)change(row,s)}}>
 <header><h3>{s}</h3><b>{rows.filter(r=>r.status===s&&r.kind===kind).length}</b></header>
 {selectedStage&&!inBoard.some(r=>r.status===s)&&empty('No requests in this stage.')}
 {inBoard.filter(r=>r.status===s).map(r=><div className="ticket" key={r.id} draggable onDragStart={e=>e.dataTransfer.setData('text/plain',r.id)}>
 <button onClick={()=>openRow(r)}>{r.company||r.name}<small>{r.modules.join(' · ')} · {r.assignee||'Unassigned'}</small></button><select aria-label={'Stage for '+r.name} value={s} disabled={busy} onChange={e=>change(r,e.target.value)}>{stages[kind].map(v=><option key={v}>{v}</option>)}</select></div>)}
 </section>)}</div></>}
 {page==='Clients'&&<section className="pane list">{rows.some(r=>r.kind==='project')?rows.filter(r=>r.kind==='project').map(itemButton):empty('Companies appear here when they send a project enquiry.')}</section>}
 {page==='Notifications'&&<section className="pane list">{alerts.length?alerts.map(itemButton):empty('No new enquiries or outstanding follow-ups.')}</section>}
 {page==='Activity'&&activityList(activity)}
 {page==='Schedule'&&cal(true)}
 {page==='Invoices'&&<section className="pane wine total"><h2>{money(paid)}</h2><p>Invoices marked as paid · All time</p></section>}
 {descriptors[page]&&<section className="pane list">{dataset.length?dataset.map(t=><button className="log" key={t.id} onClick={()=>setPanel(t)}><i className="medal"><FileText/></i><span>{t.title}<small>{[t.day,t.time,t.memo].filter(Boolean).join(' · ')}</small></span>{t.amount!==''&&<strong>{money(t.amount)}</strong>}<i className="badge">{t.status}</i><Pencil/></button>):empty('No '+page.toLowerCase()+' entries yet.')}</section>}
 {page==='Media'&&<><div className="media-wall">{['hero','mm','sd','fico','pp','qm','ewm','vms','dbm'].map(id=><section key={id} className="pane"><video controls playsInline preload="none" poster={'/loops/'+id+'-0.webp'} src={'/loops/'+id+'.mp4'}></video><button onClick={()=>go('Settings',{tab:'Media'})}>{id==='hero'?'Homepage':id.toUpperCase()}<Pencil/></button></section>)}</div></>}
 {page==='Website theme'&&<WebsiteTheme editor={editor}/>}
 {page==='Settings'&&<Editor {...{editor,tab,setTab}}/>}
 </div>
 </main>
 {timer>0&&<button className="timer" onClick={flipTimer}><Pause/>{duration}</button>}
 {notice&&<div role="status" className="toast">{notice.text}{notice.undo&&<button onClick={()=>{tell(null);notice.undo()}}><Undo2/> Undo</button>}</div>}
 {panel&&<Dialog title={dialogTitle} close={close}>
 {panel==='Menu'&&<div className="mobile-nav">{navigation}</div>}
 {panel==='Account'&&<div className="account"><h3>{admin.email}</h3><p>Administrator · Alevado</p><button onClick={editor.leave}><LogOut/>Sign out</button></div>}
 {panel==='Search'&&<div className="palette"><input autoFocus aria-label="Search" placeholder="Search enquiries, workspace and pages" value={q} onChange={e=>setQ(e.target.value)}/>
 {names.filter(([n])=>found(n)).map(([n,I])=><button key={n} onClick={()=>go(n)}><I/>{n}</button>)}
 {editor.headings.filter(found).map(n=><button key={n} onClick={()=>go('Settings',{tab:n})}><Pencil/>{n}</button>)}
 {tasks.filter(t=>found(t.title+' '+t.memo)).map(t=><button key={t.id} onClick={()=>setPanel(t)}>{t.title} · {t.type}</button>)}
 {rows.filter(r=>matches(r,q)).map(itemButton)}</div>}
 {panel.filter&&(detailRows.length?detailRows.map(itemButton):empty('No matching records.'))}
 {saveError&&<p role="alert">{saveError}</p>}
 {panel.type&&<RecordForm record={panel} submit={save} remove={r=>save(r,true)}/>}
 </Dialog>}
 </div>
}
export function mountStudio(root,props){
 const view=createRoot(root)
 view.render(<Studio {...props}/>)
 return ()=>view.unmount()
}
