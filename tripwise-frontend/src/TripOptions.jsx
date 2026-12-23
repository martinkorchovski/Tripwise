import stayViews from './stayViews.json'
import {duration,orderOptions} from './compare'
import {dormRate,stayGuide,roomRate,routeGuide,guideAmount} from './catalog'
import {Workspace} from './context'
import {useState,useContext} from 'react'
import {Icon} from './Visuals'
import {dateRange,travellers,quoteTotal} from './planning'
import {money} from './api'
import {searches} from './connections'

import FlightSearch from './FlightSearch'
import Road from './Road'

const rooms={
  Hotel:'A private room with hotel services.',
  Apartment:'Space to spread out and dine in.',
  Hostel:'Shared rooms and a social atmosphere.',
  Guesthouse:'A smaller stay with a personal touch.',
  Resort:'On-site leisure facilities and space to unwind.'
}
function StayViews({city}){
  const photos=stayViews[city.name]
  const [index,select]=useState(0)
  const [expanded,toggle]=useState(false)
  if(!photos?.length)return null
  const current=photos[index]
  return <figure className={'stayView'+(expanded?' showFull':'')}>
    <button type="button" className="viewFrame" aria-expanded={expanded}
      aria-label={(expanded?'Reduce':'Enlarge')+' photo of '+city.name} onClick={()=>toggle(!expanded)}>
      <img src={'/stays/views/'+current.src+'.jpg'} alt={city.name+', '+city.country} decoding="async"/>
      <span>{city.name} · {city.country}</span>
    </button>
    <figcaption>
      <span>Destination photo · Room views vary by property. <a href={current.source} target="_blank" rel="noreferrer">Unsplash ↗</a></span>
      {photos.length>1&&<div className="viewControls">
        <button className="chip" onClick={()=>select((index+photos.length-1)%photos.length)}>Previous</button>
        <span aria-live="polite">{index+1} / {photos.length}</span>
        <button className="chip" onClick={()=>select((index+1)%photos.length)}>Next photo</button>
      </div>}
    </figcaption>
  </figure>
}
const preferred={Flight:'Skyscanner',Car:'Open in Google Maps',Train:'Trainline',Bus:'FlixBus',Apartment:'Airbnb',Hostel:'Booking.com'}
function Links({mode,p,d,type,onSearch,reverse=false}){
  const labels={'Skyscanner':'Search flights on Skyscanner','Wizz Air':'Check Wizz Air','Open in Google Maps':'Open driving route in Google Maps','Booking.com':'Find stays on Booking.com'}
  const primary=preferred[type||mode]||'Booking.com'
  const links=searches(mode,p.departure,d,reverse,type?{...p,stay:type}:p)
    .filter(([name])=>name!=='Area map'&&name!=='Skopje station')
    .sort(([a],[b])=>Number(b===primary)-Number(a===primary))
  if(!links.length)return null
  return <div className="providerActions">{links.map(([name,url],i)=>
    <a key={name} onClick={()=>onSearch?.(name)} className={i===0?'providerMain':''} href={url} target="_blank" rel="noopener noreferrer">
      {type?i?name:'Find '+type.toLowerCase()+'s on '+name:labels[name]||name} <span aria-hidden="true">↗</span></a>)}</div>
}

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
function Price({p,d,stay,current,change,busy,cash,estimate,provider,cancel}){
  const [basis,setBasis]=useState('total')
  const [amount,setAmount]=useState(current.source==='User entered'?current.total:'')
  const total=quoteTotal(amount,basis,p)
  const key=stay?'stay':'transport',amountKey=stay?'stayTotal':'travelTotal'
  const custom=current.source==='User entered'
  const label=stay?'Accommodation':'Transport'
  function apply(value){
    const prices=p.prices?.destinationId===d.id?{...p.prices}:{destinationId:d.id}
    prices[key]=current.name
    prices[amountKey]=value
    change({prices,...(current.name==='Local'?{}:{[key]:current.name})})
  }
  const fields=<>
    {provider&&<strong>{current.name} · {provider}</strong>}
    <form onSubmit={e=>{e.preventDefault();if(total!=null)apply(total)}}>
      <label>Price for
        <select value={basis} onChange={e=>{setBasis(e.target.value);setAmount('')}}>
          <option value="total">{stay?'Entire stay':'Round trip'} · everyone</option>
          {stay&&<option value="night">One night · everyone</option>}
          {stay&&current.name==='Hostel'&&<option value="bed">One bed · one night</option>}
          <option value="person">{stay?'Entire stay':'Round trip'} · one person</option>
        </select>
      </label>
      <label>{label} price · {p.currency}
        <input required type="number" name="price" min="0" max="1000000000" step=".01" value={amount}
          onChange={e=>setAmount(e.target.value===''?'':e.target.valueAsNumber)}/>
      </label>
      <button disabled={busy||total==null}>{provider?'Use '+current.name.toLowerCase()+' price':'Apply price'}</button>
      {custom&&<button type="button" className="chip" disabled={busy} onClick={()=>apply(null)}>Restore original estimate</button>}
      {provider&&<button type="button" className="link" onClick={cancel}>Cancel</button>}
    </form>
    <output aria-live="polite">{total!=null?'Group total: '+cash(total):amount!==''?'Check the price and total.':'Enter the price including taxes and fees.'}</output>
    <small>{travellers(p.travellers)}{stay?' · '+(p.days-1)+(p.days===2?' night':' nights'):''} · TripWise estimate {cash(estimate)}. Prices you enter do not sync automatically.</small>
  </>
  if(provider)return <div className="priceEntry providerQuote">{fields}</div>
  return <details className="priceEntry">
    <summary>{custom?'Your price · '+cash(current.total):'Update with actual price'}</summary>
    {fields}
  </details>
}
export default function TripOptions({p,d,s,stay,busy,change,results,select,reverse}){
  const {provider}=useContext(Workspace)
  const guide=stayGuide(d)
  const low=guide?.low
  const [search,setSearch]=useState(null)
  const cash=n=>Number.isFinite(n)?money(n,p.currency):'Unknown'
  const current=stay?s.stay:s.journey
  const all=results??(stay?s.offers.stays:[...s.offers.journeys].sort((a,b)=>Number(b.name==='Flight')-Number(a.name==='Flight')))
  const [sort,order]=useState("default")
  const choices=orderOptions(all.filter(o=>o.name!=='Combined'||o.name===current.name),current,sort)
  const nights=p.days-1
  if(stay&&!nights)return <p>No overnight stay needed for a day trip.</p>
  return <section className={stay?"tripOptions stays":"tripOptions transport"}>
    {!results&&<><div className="optionsIntro"><h2>{stay?'Stay in '+d.name:p.departure+' to '+d.name}</h2>
      <Price key={current.name+current.source+current.total} {...{p,d,stay,current,change,busy,cash}} estimate={choices.find(o=>o.name===current.name)?.total}/>
    </div>
    <p className="tripContext">{dateRange(p)} · {travellers(p.travellers)} · {stay?'Check dates, guests and availability with the provider.':'Estimated return fares. Check connections, ferries and dates on provider sites.'}</p></>}
    {results&&!stay&&<small>Routes, times and fares are unconfirmed. Complete your search on the provider’s site.</small>}
    {!stay&&choices.some(o=>o.name==='Flight')&&<FlightSearch p={p} d={d}/>}
    {stay&&<StayViews city={d} key={d.id}/>}
    {stay&&<small>Published prices are snapshots, not offers for your dates. Check availability and fees before using a starting rate.</small>}
    {!results&&choices.length>1&&<div className="optionSort">
      <span>Compared with {current.name.toLowerCase()} · before reserve</span>
      <label>Sort by <select value={sort} onChange={e=>order(e.target.value)}>
        <option value="default">Default order</option><option value="price">Lowest price</option>
        {!stay&&<option value="time">Shortest outbound</option>}
      </select></label>
    </div>}
    <div className="optionGrid">{choices.map(o=>{
      const selected=current.name===o.name
      const floor=o.source==='Hostelz starting rate'
      const reference=stay?roomRate(d,o.name,p.stayLevel):o.source?.startsWith('Published')&&routeGuide(p,d)?.[o.name]
      const entered=selected&&current.source==='User entered'
      const automatic=(stay?p.stay:p.transport)==='Any'
      return <article className={'panel optionCard'+(selected?' chosen':'')} key={o.name}>
        <div className="line"><h3><Icon name={stay?'bed':o.name}/> {o.name==='Flight'?'Flights':o.name==='Combined'?'Legacy estimate':o.name}</h3>
          <button className="chip" aria-pressed={selected} disabled={busy||selected&&!results} onClick={()=>results?select(stay?"stay":"transport",o.name==="Local"?"Any":o.name):change({[stay?'stay':'transport']:o.name==='Local'?'Any':o.name})}>
            {selected&&!select?<><Icon size={16} name="check"/>{automatic?'Auto-selected':'Selected'}</>:'Choose '+o.name.toLowerCase()}</button></div>
        <strong>{cash(entered?current.total:o.total)} <small>{entered?'Your price':'est.'} {stay?'· '+nights+(nights===1?' night':' nights'):'return'}</small></strong>
        <div className="optionFacts">
        {!results&&!selected&&Number.isFinite(o.total)&&Number.isFinite(current.total)&&<b className="tradeoff">
          {o.total===current.total?'Same price':cash(Math.abs(o.total-current.total))+(o.total<current.total?' less':' more')}
          {!stay&&Number.isFinite(o.minutes)&&Number.isFinite(current.minutes)&&o.minutes!==current.minutes&&
            ' · '+duration(Math.abs(o.minutes-current.minutes))+(o.minutes<current.minutes?' faster outbound':' longer outbound')}
        </b>}
        {stay&&o.name!=='Hostel'&&<p>{rooms[o.name]}</p>}
        {stay&&o.name==='Hostel'?<>
          <p>{entered?'Average ':''}{cash((entered?current.total:o.total)/nights/p.travellers)} per bed per night × {p.travellers} {p.travellers===1?'bed':'beds'} × {nights} {nights===1?'night':'nights'}</p>
          {!entered&&low&&<>
            <small><a href={floor?dormRate(d).url:low.url} target="_blank" rel="noreferrer">Hostelz price guide ↗</a> · {floor?'Typical bed':'Advertised from'} {cash(guideAmount(floor?dormRate(d):low,p.currency,provider?.rates))} per bed per night</small>
            {change&&<button className="link" disabled={busy} onClick={()=>change({stay:'Hostel',prices:{
              ...(p.prices?.destinationId===d.id?p.prices:{}),destinationId:d.id,lowDorm:!floor
            }})}>{floor?'Use typical rate':'Use starting rate'}</button>}
            {floor&&<small>Starting rate applied. Your dates or group may cost more.</small>}
          </>}
        </>:stay?<p>{cash(entered?current.unit:o.unit)} per night · {Math.ceil(p.travellers/2)+(p.travellers<=2?' room':' rooms')+', up to two per room'}</p>:
          o.name==='Local'?<p>Local transport is budgeted separately.</p>:o.name==='Car'?
          <Drive {...{p,d,o,busy,cash,change}} road={s.offers.road}/>:<p>About {duration(o.minutes)} each way · {cash(entered?current.unit:o.unit)} per person</p>}
        {!entered&&reference&&<small><a href={reference.url} target="_blank" rel="noreferrer">{stay?'Booking.com guide':({Bus:'FlixBus',Train:'Trainline',Flight:'Skyscanner'})[o.name]} ↗</a> · {stay?(reference.serviced?'Serviced apartment':o.name==='Hotel'?(reference===guide?.Premium?'4-star hotel':'3-star hotel'):o.name)+(reference.weekend?' weekend sample':' average')+(o.source==='Adjusted reference'?' adjusted for price range':''):o.source}</small>}
        {!entered&&!reference&&!['Car','Hostel','Local'].includes(o.name)&&<small>Model estimate · no matching quote</small>}
        {results&&<details><summary>{selected?'Selected · ':''}Estimate details</summary>
          <small>{o.name==='Car'&&s.offers.road?'Verified routing data · OSRM':stay?'Estimated stay':o.name==='Car'?'Approximate drive':reference?'Sample fare · check dates':'Demo fare · no timetable'} · {o.total===current.total?'Same total as selected':cash(Math.abs(current.total-o.total))+(o.total>current.total?' more':' less')+' before reserve'}</small>
          {o.flight&&<p>{o.flight.carrier} · {o.flight.stops} stops · {o.flight.departure} – {o.flight.arrival}</p>}
        </details>}
        </div>
        <Links onSearch={change&&o.name!=='Local'?provider=>setSearch({name:o.name,provider}):null} reverse={reverse} mode={stay?'Stay':o.name} type={stay?o.name:null} p={p} d={d}/>
        {search?.name===o.name&&<Price key={o.name+search.provider} {...{p,d,stay,busy,cash}} current={entered?current:o} estimate={o.total}
          provider={search.provider} cancel={()=>setSearch(null)} change={patch=>{change(patch,()=>setSearch(null))}}/>}
      </article>
    })}</div>

  </section>
}
