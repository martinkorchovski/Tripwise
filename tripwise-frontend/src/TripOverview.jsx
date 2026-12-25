import {useEffect,useMemo,useRef,useState} from 'react'
import {money} from './api'
import {daysFrom,travelWindow} from './travel'
import {travellers,dateRange} from './planning'
import {visitIdea} from './guide'
import {Photo} from './Controls'
import Forecast from './Forecast'
import views from './stayViews.json'
import landmarks from './landmarks.json'
import {dayRoutes} from './connections'
import MapView from './Map'

function Credit({photo}){
  return <small className="photoCredit" title={photo.title}>
    <a target="_blank" rel="noreferrer" href={photo.source||'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(photo.file)}>{photo.author||'Unsplash'} ↗</a>
    {photo.license&&<> · {photo.url?<a target="_blank" rel="noreferrer" href={photo.url}>{photo.license}</a>:photo.license}</>}
  </small>
}
function Gallery({city}){
  const [index,pick]=useState(null)
  const local=(views[city.name]||[]).map(v=>({...v,src:'/stays/views/'+v.src+'.jpg',title:city.name}))
  const photos=[...local.slice(0,1),...(landmarks[city.name]||[]),...local.slice(1)].slice(0,5)
  const active=photos[index]
  return <>
    <div className="previewHero">
      {active?<img src={active.src} alt={active.title} onError={()=>pick(null)}/>:<Photo hero city={city} category={false}/>}
      <div><small>{city.country}</small><h2 id="previewTitle">{city.name}</h2>
        {active&&<button className="link" onClick={()=>pick(null)}>Back to cover</button>}</div>
    </div>
    <div className="previewGallery">{photos.map((photo,i)=><figure key={photo.src}>
      <button aria-pressed={index===i} onClick={()=>pick(i)} aria-label={'View '+photo.title+' photo '+(i+1)}>
        <img src={photo.src} alt={photo.title} decoding="async" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.closest('figure').hidden=true}}/>
      </button><Credit photo={photo}/>
    </figure>)}</div>
  </>
}
export function TripOverview({plan,city,p,openDay,preview=false}){
  const [selected,pick]=useState(null)
  const stops=useMemo(()=>plan.days.flatMap((day,i)=>day.activities.map(a=>({...a,day:i+1}))),[plan])
  const active=stops.find(a=>a.id===selected)
  const [mapped,show]=useState(()=>preview||window.innerWidth>760)
  const [dayIndex,setDay]=useState(-1)
  const visible=useMemo(()=>dayIndex<0?stops:stops.filter(a=>a.day===dayIndex+1),[stops,dayIndex])
  function locate(id,fromMap=false){
    if(!fromMap&&dayIndex>=0)setDay(stops.find(a=>a.id===id).day-1)
    pick(id)
    if(fromMap)document.getElementById('overview-'+id)?.scrollIntoView({block:'nearest'})
    else{
      show(true)
      if(preview||window.innerWidth<=760)requestAnimationFrame(()=>(document.querySelector('dialog[open] .overviewMap')||document.querySelector('.overviewMap'))?.scrollIntoView({block:'nearest'}))
    }
  }
  return <div className={'tripOverview'+(mapped&&stops.length?' mapped':'')}>
    <section>
      <div className="line"><strong>{stops.length} {stops.length===1?'stop':'stops'} in {city.name}</strong>
        {!!stops.length&&<button className="chip" aria-expanded={mapped} onClick={()=>show(!mapped)}>{mapped?'Hide map':'Show map'}</button>}
      </div>
      {plan.days.map((day,i)=>{
        const {arrival,departure}=travelWindow(plan.summary,i,plan.days.length)
        const date=new Date(daysFrom(p.startDate,i)).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'})
        return <div className="overviewDay" key={i}>
          <div className="line">
            <b>Day {i+1} · {date}</b>
            {openDay&&<button className="link" onClick={()=>openDay(i)}>Open day</button>}
          </div>
          {!day.activities.length&&<small>{arrival&&departure?'Travel day':arrival?'Arrival & check-in':departure?'Return journey':'Open day'}</small>}
          {preview&&dayRoutes(day.activities,p.driving).map(leg=><a key={leg.first} href={leg.href} target="_blank" rel="noreferrer">Open {p.driving?'driving':'walking'} directions · stops {stops.findIndex(a=>a.id===day.activities[0].id)+leg.first}–{stops.findIndex(a=>a.id===day.activities[0].id)+leg.last} ↗ </a>)}
          {day.activities.map(a=>{
            const photo=preview&&landmarks[city.name]?.find(photo=>photo.stop===a.name)
            return <div key={a.id} className="stopRow">
            {photo&&<figure><img loading="lazy" src={photo.src} alt={photo.title} referrerPolicy="no-referrer" onError={e=>{e.currentTarget.parentElement.hidden=true}}/><Credit photo={photo}/></figure>}
            <button type="button" className="overviewStop" key={a.id} id={'overview-'+a.id} aria-pressed={a.id===selected} onClick={()=>locate(a.id)}>
            <span>{stops.findIndex(x=>x.id===a.id)+1}</span><b>{a.name}</b><small>{a.durationMinutes} min</small>
            {preview&&<em>{visitIdea(city,a)}<small>{a.tickets>0?money(a.tickets,p.currency)+' estimated group entry':'No admission cost budgeted'}</small></em>}
          </button></div>})}
        </div>
      })}
    </section>
    {mapped&&stops.length>0&&<aside className="overviewMap">
      {preview&&<label>Map view <select value={dayIndex} onChange={e=>{setDay(Number(e.target.value));pick(null)}}>
        <option value={-1}>All stops</option>
        {plan.days.map((day,i)=>day.activities.length>0&&<option value={i} key={i}>Day {i+1} route</option>)}
      </select></label>}
      <MapView city={city} stops={visible} numberFrom={dayIndex<0?1:stops.indexOf(visible[0])+1} route={preview&&dayIndex>=0} driving={p.driving} selected={selected} onSelect={id=>locate(id,true)}/>
      {active&&openDay&&<button className="chip" onClick={()=>openDay(active.day-1,active.id)}>Day {active.day} · Open {active.name}</button>}
    </aside>}
  </div>
}

export function TripPreview({city,plan,p,close,start}){
  const ref=useRef(null)
  useEffect(()=>{
    const dialog=ref.current
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  function dismiss(){
    ref.current.close()
    close()
  }
  const s=plan.summary,cash=n=>money(n,p.currency)
  return <dialog className="tripPreview" ref={ref} aria-labelledby="previewTitle" onCancel={e=>{e.preventDefault();dismiss()}}>
    <div className="previewTop"><b>TripWise · {city.country}</b><button className="chip" onClick={dismiss}>Close</button></div>
    <Gallery city={city}/>
    <p>{city.description}</p>
    <div className="previewFacts">
      {[dateRange(p),travellers(p.travellers),s.journey.name+' from '+p.departure,p.days>1?s.stay.name+' · '+(p.days-1)+(p.days===2?' night':' nights'):'Day trip'].map(fact=><b key={fact}>{fact}</b>)}
    </div>
    <div className="previewFoot">
      <div><b>{cash(s.total)} estimated total</b><small>{cash(s.perPerson)} per person</small>
        <small className={s.remaining<0?'overrun':''}>{cash(Math.abs(s.remaining))} {s.remaining<0?'over budget':'left in budget'} · Check availability</small>
      </div>
      <button onClick={start}>Plan this trip</button>
    </div>
    <TripOverview preview {...{city,plan,p}}/>
    <Forecast city={city} date={p.startDate}/>
  </dialog>
}
