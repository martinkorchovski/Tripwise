import {useState} from 'react'
import {api,money} from './api'
import {Budget} from './Explore'
import MapView from './Map'
import {Checklist,Export} from './Workspace'
import {directions} from './connections'
import {schedule} from './travel'
import {Field} from './Controls'

export default function Itinerary({trip,run,setTrip,edit}) {
  const [index,select]=useState(0), [choices,setChoices]=useState(null)
  const [selected,highlight]=useState(null)
  const {id,destination:d,preferences:p,plan}=trip
  const day=plan.days[index], s=plan.summary, path='/trips/'+id
  const cash=n=>money(n,p.currency)
  const date=new Date(p.startDate)
  date.setUTCDate(date.getUTCDate()+index)
  function update(url,body,method='POST') {
    run(async()=>{
      setTrip(await api(path+url,method,body))
      setChoices(null)
    })
  }
  function options(activity) {
    run(async()=>setChoices({activity,list:await api(path+'/alternatives?day='+(index+1)+(activity?'&activity='+activity:''))}))
  }
  return <>
    <span className="tag">Saved · changes save automatically</span>
    <h1>{d.name} in {p.days} days</h1>
    <p>{p.startDate} · {p.travellers} travellers · {s.journey.name} from {p.departure} · {s.stay.name} · {p.pace}</p>
    <div className="actions"><button onClick={()=>edit(trip)}>Edit preferences</button>
    <button className="chip" onClick={()=>confirm('Regenerate all days?')&&update('/generate')}>Regenerate trip</button>
    <a href="#trips">My trips</a></div>
    {s.journey.name==='Car'&&<div className="outlinks">
      <b>{s.offers.road?'OSRM · '+(s.offers.road.outboundKm+s.offers.road.returnKm).toFixed(1)+' km return':'Estimated drive · no verified road route'}</b>
      <a href={directions(p.departure,d.name+', '+d.country)} target="_blank" rel="noopener noreferrer">Open in Google Maps ↗</a>
    </div>}
    <Export trip={trip}/>
    <div className="split timeline"><section>
    {plan.days.map((_,i)=><button className="chip" key={i} aria-pressed={i===index} onClick={()=>{highlight(null);select(i);setChoices(null)}}>Day {i+1}</button>)}
    <h2>{date.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'})}</h2>
    <b>{cash(plan.dailyCosts[index])} group cost today</b>
    <p>{day.minutes} min total · {day.distanceKm} km straight line · {day.travelMinutes} min estimated {p.driving?'driving':'walking'} including return · {cash(day.tickets)} tickets</p>
    {day.activities.length===0&&<p>Free day. Try adding a nearby activity or increasing your daily pace.</p>}
    {schedule(day).map((a,i)=>{
      const url='/activities/'+a.id
      return <article id={'stop-'+a.id} className={'panel '+(selected===a.id?'picked':'')} key={a.id}>
        <button className="chip" aria-pressed={selected===a.id} onClick={()=>highlight(a.id)}>{a.start}–{a.end} · locate</button>
        <small>+ {a.travelMinutes} min travel</small>
        <h3>{i+1}. {a.name}</h3>
        <p>{a.category} · {a.durationMinutes} min · {cash(a.tickets)} group</p>
        <div className="actions"><button className="chip" onClick={()=>options(a.id)}>Replace</button>
        <button className="chip" onClick={()=>update(url,null,'DELETE')}>Remove</button>
        {i>0&&<button className="chip" onClick={()=>update(url+'/move',{day:index+1,position:i-1})}>↑ Earlier</button>}
        <Field label="Move to" value={index+1} options={plan.days.map((_,j)=>({label:'Day '+(j+1),value:j+1}))}
          onChange={v=>update(url+'/move',{day:Number(v),position:0})}/></div>
      </article>
    })}
    <div className="actions"><button onClick={()=>options(null)}>+ Add activity</button>
      <button className="chip" onClick={()=>update('/regenerate',{day:index+1})}>Regenerate day</button></div>
    {choices&&<section className="panel"><h3>{choices.activity?'Choose a replacement':'Add a stop'}</h3>
      {!choices.list.length&&<p>No unused activities fit the time and budget.</p>}
      {choices.list.map(a=><button className="option" key={a.id}
        onClick={()=>update(choices.activity?'/activities/'+choices.activity+'/replace':'/add',{day:index+1,attractionId:a.id})}>
        {a.name} · {a.durationMinutes} min · {money(a.price)} each</button>)}
      <button className="chip" onClick={()=>setChoices(null)}>Cancel</button></section>}
    </section><aside><MapView key={index} city={d} stops={day.activities} route driving={p.driving} selected={selected} onSelect={key=>{highlight(key);document.getElementById('stop-'+key)?.scrollIntoView({block:'nearest'})}}/><Budget summary={s} p={p}/></aside></div>
    <Checklist id={id} run={run}/>
  </>
}
