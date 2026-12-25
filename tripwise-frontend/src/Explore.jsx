import {VisitNote} from './VisitGuide'
import Shortlist from './Shortlist'
import {duration} from './compare'
import {Save} from './Workspace'
import {Workspace} from './context'
import {modes,lodging,labelsFor,interestMap} from './catalog'
import {dateRange,travellers,loadSession,keepSession} from './planning'
import {Icon,LocalNote} from './Visuals'
import JourneyBar from './JourneyBar'
import Comparison from './Comparison'
import Forecast from './Forecast'
import {useState,useContext,useRef,useEffect,useMemo} from 'react'
import {Field,Photo,Progress} from './Controls'
import {filterMatches,money} from './api'
import MapView from './Map'

export function Budget({summary:s,p,showWarning=true,expanded=false,change,busy}) {
  const cash=n=>Number.isFinite(n)?money(n,p.currency):"Unknown"
  const entries=expanded?Object.entries({
    Transport:s.journey.total,Accommodation:s.stay.total,Food:s.costs.Food,
    'Local transport':s.costs['Local travel'],Activities:s.costs.Tickets,
    'Additional expenses':s.costs.Extras,Reserve:s.costs.Reserve
  }):Object.entries(s.costs)
  const over=s.remaining<0
  const percent=n=>n>0&&n<.1?'<0.1%':Number(n.toFixed(1))+'%'
  const usage=s.total*100/p.budget
  return <section className={'panel budget'+(over?' exceeds':'')}>
    <div className="budgetUsage"><b>{cash(s.total)} of {cash(p.budget)}</b>
      <strong>{percent(usage)} used</strong></div>
    <progress value={Math.min(100,usage)} max="100" aria-label="Budget used" aria-valuetext={percent(usage)+' used'}/>
    <p>{cash(Math.abs(s.remaining))} {over?'over budget':'remaining'} · {cash(s.perPerson)} per person for {travellers(p.travellers)}</p>
    {showWarning&&s.warning&&<p className="warn">{s.warning}</p>}
    {[s.journey,s.stay].filter(item=>item.source==='User entered').map(item=><p key={item.name}>{item.name} · your price {cash(item.total)}</p>)}
    <div className="costChart"><h3>Cost breakdown</h3>
    {entries.map(([name,value])=>{
      const share=s.total&&Number.isFinite(value)?100*value/s.total:0
      return <div className="costLine" key={name}>
        <span>{name}</span><div aria-hidden="true"><i style={{width:share+'%'}}/></div>
        <small>{Number.isFinite(value)?percent(share):'—'}</small><b>{cash(value)}</b>
      </div>
    })}</div>
    {p.days>2&&<details><summary>What if I leave a day earlier?</summary>
      <p>One less night and one less day of food and local travel could save about {cash(((s.costs.Food+s.costs['Local travel'])/p.days+(s.stay.source==='User entered'?0:s.stay.total/(p.days-1)))*(1+p.contingency/100))} including reserve. This keeps tickets, transport and any price you entered fixed. Check new dates before booking.</p>
    </details>}
    {change&&<details><summary>Adjust budget, extras and reserve</summary>
      <form key={p.currency} className="fields" onSubmit={e=>{
        e.preventDefault()
        change(Object.fromEntries([...new FormData(e.currentTarget)].map(([key,v])=>[key,Number(v)])))
      }}>
        <label>Total trip budget<input name="budget" required type="number" min=".01" max="1000000000" step=".01" defaultValue={p.budget}/></label>
        <label>Additional expenses<input name="extras" required type="number" min="0" max="1000000" step=".01" defaultValue={p.extras}/></label>
        <label>Reserve %<input name="contingency" required type="number" min="0" max="100" defaultValue={p.contingency}/></label>
        <button disabled={busy}>Update budget</button>
      </form></details>}
    <details><summary>Cost assumptions</summary><p>Estimates exclude unlisted purchases and booking fees. Check final prices with providers.</p><p>{cash(s.daily)} per day on average</p>
    <p>Return fares per group for {travellers(p.travellers)} · {p.days-1} nights · {s.stay.name==='Hostel'?'one hostel bed per traveller':'two people per room, rounded up'}. Extras and reserve are included.</p>
    <small>{s.exchange.source} {s.exchange.date} · 1 EUR = {s.exchange.value} {p.currency}. Food, local travel and tickets scale with group size. Car costs and rooms are shared.</small></details>
  </section>
}

export function Details({match:m,sights,p,choose,save,edit,adjust,review,stayFirst}) {
  const d=m.destination,s=m.plan.summary,cash=n=>money(n,p.currency)
  const {cities}=useContext(Workspace)
  const [nearby,expand]=useState(false)
  const [tab,set]=useState(review?2:stayFirst?1:0)
  const {busy}=useContext(Workspace)
  async function select(key,value){
    if(await choose(key,value)){set(tab+1);document.getElementById('compare')?.scrollIntoView()}
  }
  return <>
    {m.local&&<LocalNote>Local preview excludes attraction tickets. Connect to generate and save an itinerary.</LocalNote>}
    <div className="split intro">
      <Photo city={d} category={false}/><section><span className="tag">{d.country}</span>
      <h1>{d.name}</h1><p>{d.description}</p><strong>{cash(s.total)} estimated for {travellers(p.travellers)}</strong><p>{d.styles}</p>
      <details><summary>Season & daily estimates</summary><p>Season · {d.season} · {d.region}</p>
      <p>Food {cash(d.food*s.exchange.value)} and transit {cash(d.localCost*s.exchange.value)} per person daily</p></details>
      <div className="actions">{!m.local&&<a className="button" href={'#city/'+d.id+'/plan'}>Generate my trip</a>}
      <button className="link" onClick={adjust}>Adjust preferences</button></div> <Save place={d}/></section>
    </div>
    <div className="comparePage"><JourneyBar p={p} city={d} summary={s} local={m.local}/><div className="compareContent">
    <section id="compare" className="compareSteps">
      {s.warning&&<p className="warn">{s.warning}</p>}
      {['Transport','Accommodation','Budget & itinerary'].map((t,i)=><button className="chip" key={t} aria-pressed={tab===i} onClick={()=>set(i)}>{i+1}. {t}</button>)}
    </section>
    {tab<2?<Comparison key={tab} {...{d,p,s,select}} stay={tab===1}/>:<div className="split">
      <Budget summary={s} p={p}/><aside>
        <h2>{p.departure} → {d.name}</h2>
        <p>{s.journey.name} · {cash(s.journey.total)} return</p><p>{s.stay.name} · {cash(s.stay.total)} for {p.days-1} nights</p>
        {m.local?<p>Reconnect using the button above to include activities and save this trip.</p>:<button disabled={busy} onClick={save}>{edit?'Update and regenerate':'Generate and save trip'} ↗</button>}
        {m.plan.days.map((day,i)=><p key={i}><b>Day {i+1}</b> · {day.activities.map(a=>a.name).join(' → ')||'Free time'}</p>)}
      </aside></div>}
    </div></div>
    <details onToggle={e=>expand(e.currentTarget.open)}><summary>Map, weather & nearby sights</summary>{nearby&&<div className="split"><MapView city={d} stops={sights}/>{!m.local&&<Forecast key={d.id} city={d} date={p.startDate}/>}</div>}
    <h2>Places to explore</h2><div className="grid">{sights.map((a,i)=><article className="panel" key={a.id}>
      <b>{i+1}. {a.name}</b><VisitNote city={d} place={a}/><p>{a.category.toLowerCase()} · {a.durationMinutes} min · {cash(a.price*s.exchange.value)} each</p><Save kind="sights" place={a}/>
    </article>)}</div>
    </details><h2>More in {d.continent}</h2>
    {cities.filter(c=>c.id!==d.id&&c.continent===d.continent).map(c=><a className="chip" key={c.id} href={'#city/'+c.id}>{c.name} ↗</a>)}
    <a className="chip" href="#explore">See all matches</a>
  </>
}

export default function Explore({matches,p,open,intent}) {
  const {discover}=useContext(Workspace)
  const [draft,change]=useState(p)
  const local=matches.some(m=>m.local)
  const drawer=useRef(null)
  // A fresh catalogue link gets a fresh history entry. Back restores that entry's filters.
  const all=intent==='all'
  const [stored]=useState(()=>all?(history.state?.catalogue??{}):loadSession('tw:explore',{}))
  const [q,query]=useState(typeof stored.q==='string'?stored.q:'')
  const [sort,order]=useState(stored.sort||'Recommended'),[within,limit]=useState(!!stored.within)
  const [compare,pick]=useState(Array.isArray(stored.compare)?stored.compare.filter(id=>matches.some(m=>m.destination.id===id)):[])
  const [only,show]=useState(stored.only&&compare.length>=2)
  const [filters,set]=useState(()=>Object.fromEntries(Object.entries(stored.filters||{}).filter(([k,v])=>
    ['continent','country','climate','styles','interest'].includes(k)&&typeof v==='string')))
  const [map,view]=useState(!!stored.map),[count,more]=useState(Number(stored.count)||6)
  useEffect(()=>{
    const restore=loadSession('tw:back',null)
    if(restore?.page===location.hash&&(!all||history.state?.catalogue))window.scrollTo(0,restore.y)
    keepSession('tw:back',null)
    const page=location.hash
    const track=()=>{if(location.hash===page)keepSession('tw:position',{page,y:window.scrollY})}
    window.addEventListener('scroll',track,{passive:true})
    return ()=>window.removeEventListener('scroll',track)
  },[all])
  useEffect(()=>{
    const filtersState={q,sort,within,compare,only,filters,map,count}
    if(!all)keepSession('tw:explore',filtersState)
    else if(location.hash==='#explore/all')history.replaceState({...history.state,catalogue:filtersState},'')
  },[all,q,sort,within,compare,only,filters,map,count])
  function reset(){
    set({});query('');order('Recommended');limit(false);change(p);show(false);pick([]);more(6)
  }
  const select=(k,label,values)=><Field key={k} label={label} value={filters[k]||'All'} options={['All',...new Set(values.filter(Boolean))]} onChange={v=>{set({...filters,[k]:v});more(6)}}/>
  const options=['continent','country','climate','styles']
  const activities=m=>m.local?m.destination.sights||[]:m.plan.days.flatMap(day=>day.activities)
  function matchReason(match){
    const categories=new Set(activities(match).map(a=>a.category))
    const interests=labelsFor(p).filter(label=>categories.has(interestMap[label]||label))
    return interests.length?'Explore '+interests.slice(0,2).join(' and ').toLowerCase()+' in '+match.destination.name:match.destination.description?.split('. ')[0]||match.destination.styles
  }
  const results=useMemo(()=>only?matches.filter(m=>compare.includes(m.destination.id)):
    filterMatches(matches,q,sort,within).filter(m=>Object.entries(filters).every(([k,v])=>{
      if(v==='All')return true
      if(k==='interest')return activities(m).some(a=>a.category===v)
      return m.destination[k]?.split(/, */).includes(v)
    })),[only,matches,compare,q,sort,within,filters])
  const locations=useMemo(()=>results.map(m=>m.destination),[results])
  const cash=n=>money(n,p.currency)
  return <>
    {intent==='plan'&&<Progress step={2}/>}
    <h1>{intent==='plan'?'Choose a destination':intent==='stays'?'Choose a destination to compare stays':intent==='transport'?'Choose a destination to compare transport':'Explore destinations'}</h1>
    {local&&<LocalNote>Offline estimates exclude tickets. Reconnect for personalised daily plans.</LocalNote>}
    <div className="searchSummary">{p.departure} · {dateRange(p)} · {travellers(p.travellers)} · {cash(p.budget)} <a href="#plan">Edit search</a>
      {p.destinationId&&<button className="link" onClick={()=>discover({...p,destinationId:null})}>All destinations</button>}</div>
    {p.currency!=='EUR'&&matches[0]&&<small>Exchange rate · {matches[0].plan.summary.exchange.source} {matches[0].plan.summary.exchange.date}</small>}
    {matches.some(m=>/unknown origin/i.test(m.plan.summary.offers.source))&&<p className="warn">Unknown origin. Travel costs assume 1,800 km each way. Select a recognised departure city to refine them.</p>}
    <div className="fields toolbar">
      <Field required={false} type="search" label="Search destinations" placeholder="City, region, style or climate" value={q} onChange={v=>{query(v);more(6);show(false)}}/>
      <button className="chip" onClick={()=>drawer.current.showModal()}><Icon name="filters"/> Filters</button>
      <Field label="Sort by" value={sort} options={['Recommended',{value:"Match",label:"Best match"},{value:"Cost",label:"Lowest total"},{value:"Journey",label:"Shortest journey"},"Name"]} onChange={order}/>
      <label><input type="checkbox" checked={within} onChange={e=>limit(e.target.checked)}/> Within budget</label>
      <button className="chip" aria-pressed={map} onClick={()=>view(!map)}><Icon name="map"/>{map?'Hide map':'Map'}</button>
      {compare.length>0&&<button disabled={!only&&compare.length<2} onClick={()=>show(!only)}>{only?'All results':'Compare ('+compare.length+')'}</button>}
    </div>
    <dialog className="filterDialog" ref={drawer} aria-label="Destination filters">
      <div className="line"><h2>Filters</h2><button className="chip" aria-label="Close filters" onClick={()=>drawer.current.close()}><Icon name="close"/></button></div>
      <div className="filterGrid">
      {options.map(k=>select(k,k==='styles'?'Travel style':k,matches.flatMap(m=>m.destination[k]?.split(/, */)||[])))}
      {select('interest','Interests',matches.flatMap(m=>activities(m).map(a=>a.category)))}
      </div>
      <form onSubmit={e=>{
        e.preventDefault()
        drawer.current.close()
        if(['budget','days','transport','stay'].some(k=>draft[k]!==p[k]))discover(draft)
      }}>
        <h3>Trip estimates</h3><div className="filterGrid">
        <Field label="Duration in days" type="number" min={1} max={14} value={draft.days} onChange={days=>change({...draft,days})}/>
        <Field label={'Budget · '+p.currency} type="number" min={.01} max={1e9} step=".01" value={draft.budget} onChange={budget=>change({...draft,budget})}/>
        {['transport','stay'].map(k=><Field key={k} label={k==='stay'?'Accommodation':'Transportation'} options={k==='stay'?lodging:modes} value={draft[k]} onChange={v=>change({...draft,[k]:v})}/>)}
        </div><div className="line"><button type="button" className="link" onClick={reset}>Reset filters</button><button>Show results</button></div>
      </form>
    </dialog>
    <section>
      {Object.entries(filters).filter(([,v])=>v!=='All').map(([k,v])=><button className="chip" key={k} onClick={()=>set({...filters,[k]:'All'})}>{String(v)} <Icon name="close" size={15}/></button>)}
      {(q||within||Object.values(filters).some(v=>v!=='All'))&&<button className="link" onClick={reset}>Reset filters</button>}
      <div className="line"><b aria-live="polite">{results.length} {results.length===1?'destination':'destinations'}</b><small>Prices are estimates. Check availability with providers.</small></div>
    {map&&results.length>0&&<MapView locations={locations} onSelect={open}/>}
    {matches.length>0&&matches.every(m=>m.plan.summary.remaining<0)&&<p className="warn">All estimates exceed your budget. Try fewer days, a hostel or another departure.</p>}
    {!results.length&&<p>No matches. <button className="link" onClick={reset}>Clear filters</button> or <a href="#plan">adjust your preferences</a>.</p>}
    {only&&<Shortlist {...{results,cash,open,intent}}/>}
    <div className="resultsGrid">{results.slice(0,only||all?results.length:count).map(match=>{
      const {destination:d,plan}=match
      const s=plan.summary,selected=compare.includes(d.id)
      return <article className="destination" key={d.id}>
        <a href={'#city/'+d.id+(intent==='stays'?'/stays':'')}><Photo city={d} category={false}/></a>
        <Save place={d}/><section>
        <h2>{d.name} <small>{d.country}</small></h2>
        <p className="matchReason">{matchReason(match)}</p>
        <small>{s.journey.name}{s.journey.minutes>0?' · ~'+duration(s.journey.minutes)+' outbound':''}{p.days>1&&' · '+s.stay.name}</small>
        <strong>{cash(s.total)} estimated for {travellers(p.travellers)}</strong>
        <span className={s.remaining<0?'overrun':'eyebrow'}>{cash(Math.abs(s.remaining))} {s.remaining<0?'over budget':'left in budget'}</span>
        <div className="actions"><button onClick={()=>open(d.id)}>{intent==='stays'?'Compare stays':intent==='transport'?'Compare transport':'Choose destination'}</button>
        <button className="link" aria-pressed={selected} onClick={()=>{pick(selected?compare.filter(i=>i!==d.id):[...compare,d.id]);if(selected)show(false)}}>{selected?'Selected':'Compare'}</button></div>
      </section></article>
    })}</div>
    {!only&&!all&&count<results.length&&<button onClick={()=>more(count+6)}>Show more destinations ({results.length-count} left)</button>}</section>
  </>
}
