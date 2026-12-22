import {useContext,useState} from 'react'
import {Workspace} from './context'
import {Field,Photo} from './Controls'
import {Icon,Filters} from './Visuals'
import {money} from './api'
import {daysFrom} from './travel'
import FlightSearch from './FlightSearch'
import Road from './Road'
import {searches} from './connections'
import MapView from './Map'

export default function Comparison({stay,p,d,s,select}){
  const {busy}=useContext(Workspace)
  const [minimum,floor]=useState('')
  const [types,pick]=useState([]),[max,cap]=useState(''),[hours,limit]=useState('')
  const [reverse,back]=useState(false),[sort,order]=useState('Recommended'),[map,view]=useState(false)
  const road=s.offers.road
  const offers=stay?s.offers.stays:s.offers.journeys.map(o=>o.name==='Car'&&road&&reverse?{...o,minutes:road.returnMinutes}:o)
  const current=stay?s.stay:s.journey
  const cash=n=>money(n,p.currency)
  const rank=o=>{
    if(sort==='Cheapest')return o.total
    if(sort==='Fastest')return o.minutes
    if(sort==='Best value')return o.total/Math.max(1,...offers.map(a=>a.total))+o.minutes/Math.max(1,...offers.map(a=>a.minutes))
    if(sort==='Budget fit'){
      const over=(o.total-current.total)*(1+p.contingency/100)-s.remaining
      return over>0?1e12+over:-over
    }
    return o.name===current.name?-1:o.total
  }
  const results=offers.filter(o=>(!types.length||types.includes(o.name))&&(minimum===''||o.total>=minimum)&&(max===''||o.total<=max)&&(stay||hours===''||o.minutes<=60*hours)).sort((a,b)=>rank(a)-rank(b))
  const dates=[p.startDate,daysFrom(p.startDate,p.days-1)]
  return <>
    <h2>{stay?'Find your stay':'Compare transport'}</h2>
    <p>{d.name} · {dates.join(' – ')} · {p.travellers} travellers · {p.days-1} nights</p>
    <div className="layout">
      <Filters clear={()=>{pick([]);floor('');cap('');limit('')}}>
        <h4>{stay?'Accommodation type':'Travel mode'} · group total</h4>
        {offers.map(o=><label className="line" key={o.name}><input type="checkbox" checked={types.includes(o.name)}
          onChange={e=>pick(e.target.checked?[...types,o.name]:types.filter(v=>v!==o.name))}/><Icon name={stay?'bed':o.name} size={16}/>{o.name}<small>{cash(o.total)}</small></label>)}
        <Field label={'Minimum price · '+p.currency} required={false} type="number" min={0} value={minimum} onChange={v=>floor(Number.isNaN(v)?'':v)}/>
        <Field label={'Maximum price · '+p.currency} required={false} type="number" min={0} value={max} onChange={v=>cap(Number.isNaN(v)?'':v)}/>
        {!stay&&<Field label="Max hours each way" required={false} type="number" min={0} value={hours} onChange={v=>limit(Number.isNaN(v)?'':v)}/>}
        {minimum!==''&&max!==''&&minimum>max&&<p role="alert">Minimum price exceeds maximum.</p>}
        <small>{stay?'No verified ratings, addresses or availability. City centre used for planning.':'Estimates exclude timetables, operators, nearby stations and stop counts. Check connections before booking.'}</small>
      </Filters>
      <section>
        <div className="rail">{(stay?['Recommended','Cheapest','Budget fit']:['Recommended','Cheapest','Fastest','Best value']).map(t=><button key={t} className="chip" aria-pressed={t===sort} onClick={()=>order(t)}>{t}</button>)}</div>
        {sort==='Best value'&&<small>Equal weight for relative duration and group cost.</small>}
        <p>{s.offers.source} · {stay?'Illustrative stays':'Round-trip estimates · sample travel times'} · No bookings</p>
        {stay?<button className="chip" onClick={()=>view(!map)}>{map?'Hide map':'Show centre on map'}</button>:
          ['Outbound','Return'].map((t,i)=><button className="link" key={t} aria-pressed={reverse===!!i} onClick={()=>back(!!i)}>{t} · {dates[i]}</button>)}
        <div className="outlinks"><small>External search · check dates and availability on the provider site</small>
          {stay&&searches('Stay',p.departure,d).map(([name,url])=><a key={name} href={url} target="_blank" rel="noopener noreferrer">{name} ↗</a>)}
        </div>
        {!stay&&(!types.length||types.includes('Flight'))&&<FlightSearch p={p} d={d}/>}
        {map&&<MapView city={d} stops={[]}/>}
        {!results.length&&<p className="warn">No estimates meet these limits. Reset the filters to see all options.</p>}
        {results.map(o=><article key={o.name} className={'offer '+(o.name===current.name?'picked':'')}>
          {stay?<Photo city={d} category={false}/>:<strong><Icon name={o.name} size={26}/> {o.name}</strong>}
          <section><span className="sourceBadge">{stay?'Sample accommodation':o.name==='Car'?road?'Verified routing data · estimated costs':'Driving estimate':'Demo fare · no timetable'}</span>
            {stay?<><h3>{o.accommodation?.property||o.name}</h3><p>{d.name} · {o.name} estimate</p><small>Destination image · {p.days-1} nights</small></>:
            <><b>{Math.floor(o.minutes/60)}h {o.minutes%60}m</b><div className="journey">{reverse?d.name:p.departure}<i/><Icon name="arrow"/>{reverse?p.departure:d.name}</div></>}
            {!stay&&<div className="outlinks">{searches(o.name,p.departure,d,reverse).map(([name,url])=><a key={name} href={url} target="_blank" rel="noopener noreferrer">{name} ↗</a>)}</div>}
            {o.name==='Car'&&<p>{road?(reverse?road.returnKm:road.outboundKm).toFixed(1)+' km by road · OSRM':p.roadKm?p.roadKm+' km entered each way':'Estimated from geographic distance · no verified road route'}</p>}
            <details><summary>Estimate details</summary><small>{o.source} · {o.total===current.total?'Same total as selected':cash(Math.abs(current.total-o.total))+(o.total>current.total?' more':' less')+' before reserve'}</small>
              {o.name==='Car'&&<p>{(o.fuel/p.fuelPrice).toFixed(1)} L return · {p.consumption} L/100 km at {cash(p.fuelPrice)}/L · Fuel {cash(o.fuel)} · Tolls {cash(p.tolls)} · Parking {cash(p.parking)}. Tolls and parking use your assumptions.</p>}
              {o.flight&&<p>{o.flight.carrier} · {o.flight.stops} stops · {o.flight.departure} – {o.flight.arrival}</p>}
            </details>
          </section>
          <div>{o.name===current.name&&<span className="eyebrow">✓ Selected</span>}<strong>{cash(o.total)}</strong><small>{cash(o.unit)} / {stay?'night':'traveller'}</small>
            <button disabled={busy} onClick={()=>select(stay?'stay':'transport',o.name)}>Select {o.name}</button></div>
          {o.name==='Car'&&road&&<div className="drivePreview">
            <b>Round trip · {(road.outboundKm+road.returnKm).toFixed(1)} km</b>
            <p>Outbound {road.outboundMinutes} min · Return {road.returnMinutes} min · Routed {new Date(road.fetched).toLocaleString()}</p>
            <Road road={road} from={p.departure} to={d.name}/>
          </div>}
        </article>)}
      </section>
    </div>
  </>
}
