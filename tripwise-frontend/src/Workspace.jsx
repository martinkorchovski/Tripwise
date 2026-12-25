import {visitIdea} from './guide'
import {Icon} from './Visuals'
import {useContext,useEffect,useState,Component} from 'react'
import {api,money} from './api'
import {calendar,daysFrom,preparations,schedule} from './travel'

import {Workspace} from './context'
export class Boundary extends Component {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){
    return this.state.failed?<main><h2>We couldn’t display this view.</h2>
      <button onClick={()=>{location.hash='home';location.reload()}}>Return home</button></main>:this.props.children
  }
}
export function Save({place,kind='cities'}) {
  const {saved,toggle,busy}=useContext(Workspace)
  if(place.id<0)return null
  const active=saved[kind].some(d=>d.id===place.id)
  return <button className="save" disabled={busy} aria-pressed={active} aria-label={(active?'Unsave ':'Save ')+place.name}
    onClick={()=>toggle(kind,place.id,!active)}><Icon name="heart"/></button>
}
export function Checklist({id,run}){
  const [tasks,update]=useState([]),[item,write]=useState('')
  const url='/trips/'+id+'/tasks'
  useEffect(()=>{run(async()=>update(await api(url)))},[url,run])
  const change=(path,method,body)=>run(async()=>{
    update(await api(url+path,method,body))
    if(body)write('')
  })
  return <section className="panel checklist">
    <div className="line"><h2>Before you leave</h2><b>{tasks.filter(t=>t.done).length} / {tasks.length}</b></div>
    <button className="chip" onClick={()=>change('','POST',{labels:preparations})}>+ Add travel essentials</button>
    {tasks.map(t=><div key={t.id} className="line"><label><input type="checkbox" checked={t.done}
      onChange={()=>change('/'+t.id+'?done='+!t.done,'PUT')}/> {t.label}</label>
      <button className="chip" aria-label={'Delete '+t.label} onClick={()=>change('/'+t.id,'DELETE')}>×</button></div>)}
    <form className="fields" onSubmit={e=>{e.preventDefault();change('','POST',{labels:[item.trim()]})}}>
      <label>Add a reminder<input required maxLength={120} value={item} onChange={e=>write(e.target.value)}/></label>
      <button disabled={!item.trim()}>Add</button></form>
  </section>
}
export function Export({trip,children}){
  const {plan,preferences:p,destination:d}=trip
  const s=plan.summary
  function download(){
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([calendar(trip)],{type:'text/calendar;charset=utf-8'}))
    a.download='TripWise-'+(trip.id||d.id+'-'+p.startDate)+'.ics'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  return <>
    <div className="actions"><button className="chip" onClick={()=>window.print()}>Print / save PDF</button>
    <button disabled={!plan.days.some(d=>d.activities.length)} className="chip" onClick={download}>Download calendar</button>{children}</div>
    <section className="paper">
      <h1>TripWise · {d.name}</h1>
      <p>{p.startDate} – {daysFrom(p.startDate,p.days-1)} · {p.travellers} travellers · {p.departure} by {s.journey.name} · {s.stay.name}</p>
      <p>All prices, times and straight-line distances are estimates. Nothing has been booked. Confirm hours before visiting.</p>
      {plan.days.map((day,i)=><section key={i}><h3>{daysFrom(p.startDate,i)} · {money(plan.dailyCosts[i],p.currency)}</h3>
        <p>{day.distanceKm} km · {day.travelMinutes} min travel including return</p>
        {schedule(day,s,i).map(a=><div key={a.id}>{a.start}–{a.end} · {a.name} · {money(a.tickets,p.currency)}<p>{visitIdea(d,a)}</p></div>)}
        {!day.activities.length&&'Free time'}</section>)}
      <h2>Budget</h2>{Object.entries(s.costs).map(([k,v])=><div key={k}>{k} · {money(v,p.currency)}</div>)}
      <b>{money(s.total,p.currency)} of {money(p.budget,p.currency)} · {money(Math.abs(s.remaining),p.currency)} {s.remaining<0?'over budget':'remaining'}</b>
    </section>
  </>
}
function Secret({confirm,register}){
  const [show,reveal]=useState(false)
  const name=confirm?'confirmation':'password'
  function validate(e){
    const input=e.currentTarget
    const password=input.form.elements.password.value
    input.setCustomValidity(new TextEncoder().encode(input.value).length>72?'Use at most 72 UTF-8 bytes.':'')
    if(register)input.form.elements.confirmation.setCustomValidity(input.form.elements.confirmation.value!==password?'Passwords must match.':'')
  }
  return <div><label htmlFor={name}>{confirm?'Confirm password':'Password'}</label>
    <div className="secret"><input id={name} type={show?'text':'password'} name={name} required minLength={register?15:8} maxLength={72}
      onChange={validate} autoComplete={register?'new-password':'current-password'}/>
      <button type="button" className="link" aria-label={(show?'Hide ':'Show ')+(confirm?'confirmation':'password')} aria-pressed={show} onClick={()=>reveal(!show)}><Icon name="eye"/></button>
    </div></div>
}
export function Password({register}){
  return <><Secret register={register}/>{register&&<><small>Use 15 or more characters, up to 72 UTF-8 bytes.</small><Secret confirm register/></>}</>
}
