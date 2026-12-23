import {Icon} from './Visuals'
import {dateRange,travellers} from './planning'
import {money} from './api'
import {searches} from './connections'

import FlightSearch from './FlightSearch'
import Road from './Road'

const rooms={
  Hotel:[164595,'A private room with hotel services.'],
  Apartment:[1571460,'Space to spread out and dine in.'],
  Hostel:[5137980,'Shared rooms and a social atmosphere.'],
  Guesthouse:[106399,'A smaller stay with a personal touch.'],
  Resort:[261102,'On-site leisure facilities and space to unwind.']
}
const preferred={Flight:'Skyscanner',Car:'Open in Google Maps',Train:'Trainline',Bus:'FlixBus',Apartment:'Airbnb',Hostel:'Hostelworld'}
function Links({mode,p,d,type,reverse=false}){
  const labels={'Skyscanner':'Search flights on Skyscanner','Wizz Air':'Check Wizz Air','Open in Google Maps':'Open driving route in Google Maps','Booking.com':'Find stays on Booking.com'}
  const primary=preferred[type||mode]||'Booking.com'
  const links=searches(mode,p.departure,d,reverse,type?{...p,stay:type}:p)
    .filter(([name])=>name!=='Area map'&&name!=='Skopje station')
    .sort(([a],[b])=>Number(b===primary)-Number(a===primary))
  if(!links.length)return null
  return <div className="providerActions">{links.map(([name,url],i)=>
    <a key={name} className={i===0?'providerMain':''} href={url} target="_blank" rel="noopener noreferrer">
      {type?i?name:'Find '+type.toLowerCase()+'s on '+name:labels[name]||name} <span aria-hidden="true">↗</span></a>)}</div>
}
const duration=m=>Number.isFinite(m)?Math.floor(m/60)+'h '+m%60+'m':'Time unknown'
function Drive({p,d,o,road,change,busy,cash}){
  const km=road?road.outboundKm+road.returnKm:p.roadKm?2*p.roadKm:100*o.fuel/(p.consumption*p.fuelPrice)
  return <>
    <p>{!road&&!p.roadKm&&"Approx. "}{road?km.toFixed(1):Math.round(km)} km return · {duration(road?.outboundMinutes??o.minutes)} out / {duration(road?.returnMinutes??o.minutes)} back</p>
    <details><summary>Driving cost details</summary>
      <p>{road?"OSRM road route":p.roadKm?"Your distance":"Approximation from geographic distance"} · Estimated fuel {cash(o.fuel)} · Tolls {cash(p.tolls)} · Parking {cash(p.parking)}</p>
      {change&&<form onSubmit={e=>{
        e.preventDefault()
        const data=Object.fromEntries([...new FormData(e.currentTarget)].map(([k,v])=>[k,Number(v)]))
        change({...data,transport:'Car'})
      }}>
        {Object.entries({roadKm:'One-way km (0 for automatic)',consumption:'L / 100 km',fuelPrice:'Price per litre',tolls:'Total tolls',parking:'Total parking'}).map(([key,label])=>
          <label key={key}>{label}<input name={key} type="number" required min={['fuelPrice','consumption'].includes(key)?.01:0} max={({roadKm:50000,consumption:100,fuelPrice:10000})[key]||1000000} step=".01" defaultValue={p[key]}/></label>)}
        <button disabled={busy}>Apply driving costs</button>
      </form>}
      {road&&<Road road={road} from={p.departure} to={d.name}/>}
    </details>
  </>
}
function Price({p,d,stay,current,change,busy,cash,estimate}){
  const key=stay?'stay':'transport',amount=stay?'stayTotal':'travelTotal'
  const custom=current.source==='User entered'
  const label=stay?'Accommodation':'Transport'
  function apply(value){
    const prices=p.prices?.destinationId===d.id?{...p.prices}:{destinationId:d.id}
    prices[key]=current.name
    prices[amount]=value
    change({prices,...(current.name==='Local'?{}:{[key]:current.name})})
  }
  return <details className="priceEntry">
    <summary>{custom?'Your price · '+cash(current.total):'Update with actual price'}</summary>
    <form onSubmit={e=>{e.preventDefault();apply(e.currentTarget.elements.price.valueAsNumber)}}>
      <label>{label} total · {p.currency}
        <input required type="number" name="price" min="0" max="1000000000" step=".01" defaultValue={custom?current.total:''}/>
      </label>
      <button disabled={busy}>Apply price</button>
      {custom&&<button type="button" className="chip" disabled={busy} onClick={()=>apply(null)}>Restore original estimate</button>}
    </form>
    <small>Enter the full {stay?'stay':'round trip'} for everyone, including fees. TripWise estimate {cash(estimate)}. Your price is unverified.</small>
  </details>
}
export default function TripOptions({p,d,s,stay,busy,change,results,select,reverse}){
  const cash=n=>Number.isFinite(n)?money(n,p.currency):'Unknown'
  const current=stay?s.stay:s.journey
  const all=results??(stay?s.offers.stays:[...s.offers.journeys].sort((a,b)=>Number(b.name==='Flight')-Number(a.name==='Flight')))
  const choices=all.filter(o=>o.name!=='Combined'||o.name===current.name)
  const nights=p.days-1
  if(stay&&!nights)return <p>No overnight stay needed for a day trip.</p>
  return <section className={stay?"tripOptions stays":"tripOptions transport"}>
    {!results&&<><div className="optionsIntro"><h2>{stay?'Stay in '+d.name:p.departure+' to '+d.name}</h2>
      <Price key={current.name+current.source+current.total} {...{p,d,stay,current,change,busy,cash}} estimate={choices.find(o=>o.name===current.name)?.total}/>
    </div>
    <p className="tripContext">{dateRange(p)} · {travellers(p.travellers)} · {stay?'Illustrative photos. Confirm dates, guests and availability on provider sites.':'Estimated return fares. Check connections, ferries and dates on provider sites.'}</p></>}
    {results&&!stay&&<small>Routes, times and fares are unconfirmed. Complete your search on the provider’s site.</small>}
    {!stay&&choices.some(o=>o.name==='Flight')&&<FlightSearch p={p} d={d}/>}
    <div className="optionGrid">{choices.map(o=>{
      const selected=current.name===o.name
      const entered=selected&&current.source==='User entered'
      const automatic=(stay?p.stay:p.transport)==='Any'
      return <article className={'panel optionCard'+(selected?' chosen':'')} key={o.name}>
        {stay&&rooms[o.name]&&<img className="roomPhoto" src={'/stays/'+rooms[o.name][0]+'.jpg'} alt={o.name+' category example'} loading="lazy"/>}
        <div className="line"><h3><Icon name={stay?'bed':o.name}/> {o.name==='Flight'?'Flights':o.name==='Combined'?'Legacy estimate':o.name}</h3>
          <button className="chip" aria-pressed={selected} disabled={busy||selected&&!results} onClick={()=>results?select(stay?"stay":"transport",o.name==="Local"?"Any":o.name):change({[stay?'stay':'transport']:o.name==='Local'?'Any':o.name})}>
            {selected&&!select?<><Icon size={16} name="check"/>{automatic?'Auto-selected':'Selected'}</>:'Choose '+o.name.toLowerCase()}</button></div>
        <strong>{cash(entered?current.total:o.total)} <small>{entered?'Your price':'est.'} {stay?'· '+nights+(nights===1?' night':' nights'):'return'}</small></strong>
        <div className="optionFacts">
        {stay&&<p>{rooms[o.name]?.[1]}</p>}
        {stay?<p>{cash(entered?current.unit:o.unit)} per night · {o.name==='Hostel'?'One bed each':Math.ceil(p.travellers/2)+(p.travellers<=2?' room':' rooms')+', up to two per room'}</p>:
          o.name==='Local'?<p>Local transport is budgeted separately.</p>:o.name==='Car'?
          <Drive {...{p,d,o,busy,cash,change}} road={s.offers.road}/>:<p>About {duration(o.minutes)} each way · {cash(entered?current.unit:o.unit)} per person</p>}
        {results&&<details><summary>{selected?'Selected · ':''}Estimate details</summary>
          <small>{o.name==='Car'&&s.offers.road?'Verified routing data · OSRM':stay?'Estimated stay':o.name==='Car'?'Approximate drive':'Demo fare · no timetable'} · {o.total===current.total?'Same total as selected':cash(Math.abs(current.total-o.total))+(o.total>current.total?' more':' less')+' before reserve'}</small>
          {o.flight&&<p>{o.flight.carrier} · {o.flight.stops} stops · {o.flight.departure} – {o.flight.arrival}</p>}
        </details>}
        </div>
        <Links reverse={reverse} mode={stay?'Stay':o.name} type={stay?o.name:null} p={p} d={d}/>
      </article>
    })}</div>

  </section>
}
