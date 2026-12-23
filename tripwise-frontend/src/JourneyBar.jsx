import {useState,useEffect} from 'react'
import {money,api} from './api'
import {preview,payload} from './catalog'
import {dateRange,travellers} from './planning'
import {Icon} from './Visuals'

export default function JourneyBar({p,city,summary,local=false}){
  const [quote,update]=useState(null)
  const valid=city&&p.startDate&&p.days>=1&&p.days<=14&&p.travellers>0&&p.budget>0&&p.departure.trim()&&Object.values(p).every(v=>!Number.isNaN(v))
  useEffect(()=>{
    if(!valid||summary||city.id<0)return
    const controller=new AbortController()
    const timer=setTimeout(async()=>{
      try{
        const [result]=await api('/recommendations','POST',payload({...p,destinationId:city.id}),controller.signal)
        if(!controller.signal.aborted)update({p,city,summary:result.plan.summary})
      }catch{if(!controller.signal.aborted)update({p,city,error:true})}
    },450)
    return ()=>{clearTimeout(timer);controller.abort()}
  },[p,summary,city,valid])
  const offline=local||city?.id<0
  const current=quote?.p===p&&quote.city===city?quote:null
  const s=summary||(valid?(offline?preview(city,p).plan.summary:current?.summary):null)
  const cash=n=>money(n,p.currency)

  const label=s?cash(s.total)+' estimated':!city?'Choose a destination for pricing':!valid?'Complete preferences':current?.error?'Estimate unavailable':'Estimating…'
  const [expanded,toggle]=useState(false)
  return <aside className="journeyBar" aria-label="Trip summary">
    <button type="button" className="summaryToggle" aria-expanded={expanded} onClick={()=>toggle(!expanded)}>{city?.name||'Anywhere'} · {label} {expanded?'−':'+'}</button>
    <div className={expanded?'summaryItems shown':'summaryItems'}>
      <div><b><Icon name="pin" size={16}/>{p.departure||'Origin'} → {city?.name||'Anywhere'}</b>
        <small>{dateRange(p)} {p.travellers>0&&' · '+travellers(p.travellers)}</small></div>
      <div><b><Icon name={s?.journey.name||p.transport} size={16}/>{[s?.journey.name||p.transport,s?.stay.name||p.stay].filter(v=>v&&v!=='Any').join(' · ')}</b>
        <small>{p.budget>0?cash(p.budget):''} {p.budget>0&&'total budget'}</small></div>
      <div aria-live="polite"><b>{label}</b><small>{s?(s.remaining<0?cash(-s.remaining)+' over budget':cash(s.remaining)+' left')+(offline?' · excludes tickets':''):'Estimated trip total'}</small></div>
    </div>
  </aside>
}
