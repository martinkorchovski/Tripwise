import {useEffect,useMemo,useRef,useState} from 'react'
import {money} from './api'
import {daysFrom,travelWindow} from './travel'
import {travellers,dateRange} from './planning'
import MapView from './Map'

export function TripOverview({plan,city,p,openDay}){
  const [selected,pick]=useState(null)
  const stops=useMemo(()=>plan.days.flatMap((day,i)=>day.activities.map(a=>({...a,day:i+1}))),[plan])
  const active=stops.find(a=>a.id===selected)
  const [mapped,show]=useState(()=>window.innerWidth>760)
  function locate(id,fromMap=false){
    pick(id)
    if(fromMap)document.getElementById('overview-'+id)?.scrollIntoView({block:'nearest'})
    else{
      show(true)
      if(window.innerWidth<=760)requestAnimationFrame(()=>document.querySelector('.overviewMap')?.scrollIntoView({block:'nearest'}))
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
          {day.activities.map(a=><button type="button" className="overviewStop" key={a.id} id={'overview-'+a.id} aria-pressed={a.id===selected} onClick={()=>locate(a.id)}>
            <span>{stops.findIndex(x=>x.id===a.id)+1}</span>{a.name}<small>{a.durationMinutes} min</small>
          </button>)}
        </div>
      })}
    </section>
    {mapped&&stops.length>0&&<aside className="overviewMap">
      <MapView city={city} stops={stops} selected={selected} onSelect={id=>locate(id,true)}/>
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
    <div className="line"><h2 id="previewTitle">{city.name} · {city.country}</h2><button className="chip" onClick={dismiss}>Close</button></div>
    <p>{dateRange(p)} · {travellers(p.travellers)} · {s.journey.name} from {p.departure}{p.days>1&&' · '+s.stay.name}</p>
    <div className="previewFoot">
      <div><b>{cash(s.total)} estimated total</b>
        <small className={s.remaining<0?'overrun':''}>{cash(Math.abs(s.remaining))} {s.remaining<0?'over budget':'left in budget'} · Check availability</small>
      </div>
      <button onClick={start}>Plan this trip</button>
    </div>
    <TripOverview {...{city,plan,p}}/>
  </dialog>
}
