export const dayKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
export const addDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12)
export const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(n)
export const course=r=>r.kind==='course'
export const won=r=>['Won','Enrolled','Completed'].includes(r.status)
export const open=r=>!won(r)&&!['Closed','Lost'].includes(r.status)
export const created=r=>r.createdAt?.toDate?.()||new Date()
export const updated=r=>r.updatedAt?.toDate?.()||created(r)
export const stamp=d=>d.toLocaleString('en-IN',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'})
export function summary(rows,days,now){
 const dates=Array.from({length:days},(_,i)=>dayKey(addDays(now,1-days+i)))
 const buckets=Object.fromEntries(dates.map(k=>[k,[0,0,0,0]]))
 const before=dayKey(addDays(now,1-2*days))
 const current=[0,0,0,0],previous=[0,0,0,0],modules={}
 for(const row of rows){
  const key=dayKey(created(row))
  if(key<before||key>dates.at(-1))continue
  const bin=buckets[key],totals=bin?current:previous
  const index=row.kind==='contact'?[0]:[0,course(row)?1:2]
  if(won(row))index.push(3)
  for(const i of index){totals[i]++;if(bin)bin[i]++}
  if(bin)for(const code of row.modules)modules[code]=(modules[code]||0)+1
 }
 return {current,previous,dates,buckets,modules}
}
export function csv(name,rows){
 const content=rows.map(row=>row.map(value=>{
  const s=String(value??'')
  return '"'+(/^\s*[+=@-]/.test(s)?"'":"")+s.replaceAll('"','""')+'"'
 }).join(',')).join('\r\n')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff',content],{type:'text/csv;charset=utf-8'}))
 a.download=name+'-'+dayKey()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6000)
}
