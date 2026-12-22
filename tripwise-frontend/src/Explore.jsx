import {Save} from './Workspace'
import {Workspace} from './context'
import {modes,lodging} from './catalog'
import {Filters,LocalNote} from './Visuals'
import JourneyBar from './JourneyBar'
import Comparison from './Comparison'
import Forecast from './Forecast'
import {useState,useContext} from 'react'
import {Field,Photo} from './Controls'
import {filterMatches,money} from './api'
import MapView from './Map'

export function Budget({summary:s,p}) {
  const cash=n=>money(n,p.currency)
  const [index,choose]=useState(0)
  const entries=Object.entries(s.costs)
  return <section className="panel budget">
    <span className="tag">Group estimate · {p.currency}</span>
    <div className="line"><h2>{cash(s.total)}</h2><b className="ring" style={{'--used':Math.min(s.percent,100)+'%'}}>{Math.round(s.percent)}%</b></div>
    <progress value={Math.min(100,s.percent)} max="100" aria-label="Budget used"/>
    <p>{s.percent}% of {cash(p.budget)} · {cash(s.remaining)} left</p>
    {s.warning&&<p className="warn">{s.warning}</p>}
    {entries.map(([name,value],i)=><button className="bar" key={name} aria-pressed={i===index} onClick={()=>choose(i)}>
      <span>{name}</span><b>{cash(value)}</b><i style={{width:(s.total?100*value/s.total:0)+'%'}}/></button>)}
    <p aria-live="polite">{entries[index][0]} · {s.total?(entries[index][1]*100/s.total).toFixed(1):0}% of total</p>
    <p>{cash(s.daily)} / day · {cash(s.perPerson)} / person for the trip</p>
    <small>{s.exchange.source} {s.exchange.date} · 1 EUR = {s.exchange.value} {p.currency}. Food, local travel and tickets scale with group size. Car costs and rooms are shared.</small>
  </section>
}

export function Details({match:m,sights,p,choose,save,edit,adjust,review,stayFirst}) {
  const d=m.destination,s=m.plan.summary,cash=n=>money(n,p.currency)
  const {cities}=useContext(Workspace)
  const [tab,set]=useState(review?2:stayFirst?1:0)
  const {busy}=useContext(Workspace)
  async function select(key,value){
    if(await choose(key,value)){set(tab+1);document.getElementById('compare')?.scrollIntoView()}
  }
  return <>
    {m.local&&<LocalNote>Local preview excludes attraction tickets. Connect to generate and save an itinerary.</LocalNote>}
    <div className="split intro">
      <Photo city={d}/><section><span className="tag">{m.score}% fit · {d.country}</span>
      <h1>{d.name}</h1><p>{d.description}</p><p>{d.styles}</p>
      <p>Suggested months (demo) · {d.season} · {d.region}</p>
      <p>Food {money(d.food)} and transit {money(d.localCost)} per person daily</p>
      <button onClick={adjust}>Adjust preferences</button> <Save place={d}/></section>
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
    <div className="split"><MapView city={d} stops={sights}/>{!m.local&&<Forecast key={d.id} city={d} date={p.startDate}/>}</div>
    <h2>Places to explore</h2><div className="grid">{sights.map((a,i)=><article className="panel" key={a.id}>
      <b>{i+1}. {a.name}</b><p>{a.category} · {a.durationMinutes} min · {money(a.price)} each</p><Save kind="sights" place={a}/>
    </article>)}</div>
    <h2>More in {d.continent}</h2>
    {cities.filter(c=>c.id!==d.id&&c.continent===d.continent).map(c=><a className="chip" key={c.id} href={'#city/'+c.id}>{c.name} ↗</a>)}
    <a className="chip" href="#explore">See all matches</a>
  </>
}

export default function Explore({matches,p,open,intent}) {
  const {discover,planHere}=useContext(Workspace)
  const [draft,change]=useState(p)
  const local=matches.some(m=>m.local)
  const [q,query]=useState(''), [sort,order]=useState('Recommended'), [within,limit]=useState(false)
  const [compare,pick]=useState([]), [only,show]=useState(false)
  const [filters,set]=useState({}),[map,view]=useState(false),[count,more]=useState(6)
  const select=(k,label,values)=><Field key={k} label={label} value={filters[k]||'All'} options={['All',...new Set(values.filter(Boolean))]} onChange={v=>{set({...filters,[k]:v});more(6)}}/>
  const options=['continent','country','climate','styles']
  const activities=m=>m.local?m.destination.sights:m.plan.days.flatMap(day=>day.activities)
  const results=only?matches.filter(m=>compare.includes(m.destination.id)):
    filterMatches(matches,q,sort,within).filter(m=>Object.entries(filters).every(([k,v])=>{
      if(v==='All')return true
      if(k==='interest')return activities(m).some(a=>a.category===v)
      return m.destination[k]?.split(/, */).includes(v)
    }))
  const cash=n=>money(n,p.currency)
  return <>
    <span className="tag">Local collection · sample prices and ratings</span>
    <h1>{intent==='stays'?'Choose a destination to compare stays':intent==='transport'?'Choose a destination to compare transport':'Explore destinations'}</h1>
    {local&&<LocalNote>Offline estimates exclude tickets. Reconnect for personalised daily plans.</LocalNote>}
    <p>From {p.departure} · {p.days} days · {p.travellers} travellers · {cash(p.budget)} &nbsp; <a href="#plan">Edit search</a></p>
    <div className="fields">
      <Field label="Search destinations" placeholder="City, region, style or climate" value={q} onChange={query}/>
      <Field label="Sort by" value={sort} options={['Recommended',{value:"Match",label:"Best match"},{value:"Cost",label:"Cheapest"},{value:"Journey",label:"Shortest journey"},"Budget","Name"]} onChange={order}/>
      <label><input type="checkbox" checked={within} onChange={e=>limit(e.target.checked)}/> Within budget</label>
      <button disabled={!only&&compare.length<2} onClick={()=>show(!only)}>{only?'All results':'Compare ('+compare.length+')'}</button>
    </div>
    <div className="layout">
    <Filters clear={()=>{set({});query('');limit(false);change(p);show(false)}}>
      {options.map(k=>select(k,k==='styles'?'Travel style':k,matches.flatMap(m=>m.destination[k]?.split(/, */)||[])))}
      {select('interest','Interests',matches.flatMap(m=>activities(m).map(a=>a.category)))}
      <form onSubmit={e=>{e.preventDefault();discover(draft)}}>
        <Field label="Duration in days" type="number" min={1} max={14} value={draft.days} onChange={days=>change({...draft,days})}/>
        <Field label={'Budget · '+p.currency} type="number" min={.01} max={1e9} step=".01" value={draft.budget} onChange={budget=>change({...draft,budget})}/>
        {['transport','stay'].map(k=><Field key={k} label={k==='stay'?'Accommodation':'Transportation'} options={k==='stay'?lodging:modes} value={draft[k]} onChange={v=>change({...draft,[k]:v})}/>)}
        <button>Update estimates</button>
      </form>
    </Filters>
    <section><div className="line"><b aria-live="polite">{results.length} destinations</b><button className="chip" aria-pressed={map} onClick={()=>view(!map)}>{map?'Grid only':'Show map'}</button></div>
    {map&&results.length>0&&<MapView locations={results.map(m=>m.destination)} onSelect={open}/>}
    {matches.length>0&&matches.every(m=>m.plan.summary.remaining<0)&&<p className="warn">All estimates exceed your budget. Try fewer days, a hostel or another departure.</p>}
    {!results.length&&<p>No matches. Clear filters or <a href="#plan">adjust your preferences</a>.</p>}
    {only&&<div className="compareTable"><table><thead><tr><th>Group estimate</th>{results.map(m=><th key={m.destination.id}>{m.destination.name}</th>)}</tr></thead>
      <tbody>{['Match','Journey','Stay','Food','Tickets','Total','Remaining'].map(k=><tr key={k}><th>{k}</th>{results.map(m=>{
        const s=m.plan.summary
        return <td key={m.destination.id}>{{Match:m.score+'%',Journey:cash(s.journey.total),Stay:cash(s.stay.total),Food:cash(s.costs.Food),Tickets:m.local?'Excluded':cash(s.costs.Tickets),Total:cash(s.total),Remaining:cash(s.remaining)}[k]}</td>
      })}</tr>)}</tbody></table></div>}
    <div className="resultsGrid">{results.slice(0,only?results.length:count).map(({destination:d,score,plan,reasons})=>{
      const s=plan.summary,selected=compare.includes(d.id)
      return <article key={d.id}><Photo city={d}/><section>
        <div className="line"><b className="tag">{score}% match</b><Save place={d}/></div>
        <h2>{d.name}</h2><small>{d.country} · {d.styles}</small>
        <p>{d.description}</p><p>{reasons.join(' · ')}</p>
        <div className="line"><span>{s.journey.name} · {s.journey.minutes} min</span>{cash(s.journey.total)}</div>
        <div className="line"><span>{s.stay.name}</span>{cash(s.stay.total)}</div>
        <div className="line"><span>Food</span>{cash(s.costs.Food)}</div>
        {!local&&<div className="line"><span>Tickets</span>{cash(s.costs.Tickets)}</div>}
        <div className="costLabel"><strong>{cash(s.total)} total</strong><small>{cash(s.daily)} / day</small></div>
        <b className={s.remaining<0?'overrun':'eyebrow'}>{cash(Math.abs(s.remaining))} {s.remaining<0?'over budget':'left in budget'}</b>
        {s.warning&&<p className="warn">{s.warning}</p>}
        <div className="actions"><button onClick={()=>open(d.id)}>{intent==='stays'?'Compare stays':intent==='transport'?'Compare transport':'Explore'} ↗</button><button className="link" onClick={()=>planHere(d)}>Plan trip</button>
        <button className="chip" aria-pressed={selected} onClick={()=>{pick(selected?compare.filter(i=>i!==d.id):[...compare,d.id]);if(selected)show(false)}}>{selected?'Selected':'Compare'}</button></div>
      </section></article>
    })}</div>
    {!only&&count<results.length&&<button onClick={()=>more(count+6)}>Show more destinations</button>}</section></div>
  </>
}
