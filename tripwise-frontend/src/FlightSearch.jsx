import {useContext,useState} from 'react'
import {Workspace} from './context'
import {airport} from './connections'
import {daysFrom} from './travel'
import {api,money} from './api'

export default function FlightSearch({p,d}){
  const {provider,user}=useContext(Workspace)
  const [from,start]=useState(p.journey?.fromAirport||airport(p.departure))
  const [to,end]=useState(p.journey?.toAirport||airport(d.name))
  const [direct,toggle]=useState(false),[result,show]=useState(null),[busy,wait]=useState(false)
  if(!provider?.duffelTest)return null
  const fares=result?.fares?.filter(f=>!direct||f.legs.every(l=>l.flights.length===1))||[]
  async function search(e){
    e.preventDefault()
    wait(true);show(null)
    try{
      show(await api('/providers/flight-search','POST',{origin:from,destination:to,outbound:p.startDate,
        inbound:daysFrom(p.startDate,p.days-1),adults:p.travellers,
        cabin:({Premium:'premium_economy',Business:'business'})[p.journey?.cabin]||'economy'}))
    }catch{show({message:'Test provider unavailable. Use the external flight search links.'})}
    finally{wait(false)}
  }
  return <details className="flightTest">
    <summary>Duffel · test flight search</summary>
    <p>Example schedules and prices only. Your budget keeps its city estimate. Search sends airport codes, dates, cabin and passenger count to Duffel.</p>
    {!user?<a href="#login">Sign in to search</a>:p.days<2||p.travellers>9?<p>Choose at least two days and up to nine travellers.</p>:
    <form onSubmit={search} className="fields">
      <label>From airport<input value={from} onChange={e=>{start(e.target.value.toUpperCase());show(null)}} disabled={busy} pattern="[A-Z]{3}" maxLength={3} required/></label>
      <label>To airport<input value={to} onChange={e=>{end(e.target.value.toUpperCase());show(null)}} disabled={busy} pattern="[A-Z]{3}" maxLength={3} required/></label>
      <button disabled={busy}>{busy?'Searching…':'Search test flights'}</button>
    </form>}
    {result&&<p role="status">{result.message} {result.fetched&&new Date(result.fetched).toLocaleString()}</p>}
    {!!result?.fares?.length&&<label><input type="checkbox" checked={direct} onChange={e=>toggle(e.target.checked)}/> Nonstop both ways</label>}
    {direct&&!!result?.fares?.length&&!fares.length&&<p>No nonstop test results.</p>}
    {fares.map((fare,i)=><details key={i}>
      <summary>{money(fare.group,fare.currency)} group · {money(fare.group/p.travellers,fare.currency)} each · test only</summary>
      {fare.legs.map((leg,j)=><div key={j}><b>{j?'Return':'Outbound'} · {leg.flights.length-1} transfers · {leg.duration.replace(/^PT/,'').toLowerCase()}</b>
        {leg.flights.map((seg,k)=><p key={k}>{seg.carrier} {seg.number} · {seg.from} {seg.departure.replace('T',' ')} → {seg.to} {seg.arrival.replace('T',' ')}</p>)}
      </div>)}
    </details>)}
  </details>
}
