import {createPortal} from 'react-dom'
import {TripPreview} from './TripOverview'
import {useContext,useState,useEffect,useMemo,useRef} from 'react'
import {payload,preview} from './catalog'
import {validPlan,localDate,travellers} from './planning'
import {api,money} from './api'
import {Photo} from './Controls'
import {Save} from './Workspace'
import {Workspace} from './context'
import {Icon} from './Visuals'

import {themes,ideasFor} from './inspiration'

// Use the same generated activities and cost model as Explore, regardless of the current city.
function useTripEstimates(cities){
  const {preferences:p,catalog}=useContext(Workspace)
  const [result,setResult]=useState(null)
  const query=validPlan(p)&&p.startDate>=localDate()?JSON.stringify(payload({...p,destinationId:null})):null
  useEffect(()=>{
    if(!query||catalog!=='ready')return
    const controller=new AbortController()
    const timer=setTimeout(async()=>{
      try{
        const matches=await api('/recommendations','POST',JSON.parse(query),controller.signal)
        const totals=new Map(matches.map(m=>[m.destination.id,m.plan.summary.total]))
        if(!controller.signal.aborted)setResult({query,totals,plans:new Map(matches.map(m=>[m.destination.id,m.plan]))})
      }catch(error){
        if(!controller.signal.aborted)setResult({query,offline:error.unavailable})
      }
    },350)
    return ()=>{clearTimeout(timer);controller.abort()}
  },[query,catalog])
  const current=result?.query===query?result:null
  const offline=catalog==='offline'||catalog==='empty'||current?.offline
  const totals=useMemo(()=>{
    if(!query)return new Map()
    if(!offline)return current?.totals??new Map()
    const details=JSON.parse(query)
    return new Map(cities.map(city=>[city.id,preview(city,details).plan.summary.total]))
  },[cities,query,offline,current])
  return {totals,plans:offline?null:current?.plans,offline,loading:query&&!offline&&!current}
}

function Card({city,idea,excursion,total,loading,plan}){
  const {planHere,preferences:p}=useContext(Workspace)
  const trigger=useRef(null)
  const [previewing,show]=useState(false)
  return <article className="editorCard">
    <a className="imageLink" href={'#city/'+city.id}><Photo city={city} category={false}/></a>
    <Save place={city}/>
    <section><span className="eyebrow">{city.country}{!idea&&' · '+city.styles?.split(",")[0]}</span>
      <h3><a href={'#city/'+city.id}>{city.name} ↗</a></h3>
      {idea&&(excursion?<p><a href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(idea+', '+city.country)} target="_blank" rel="noreferrer">{idea} ↗</a></p>:<p>{idea}</p>)}
      <div className="line tripPrice">
        <span>{Number.isFinite(total)?<>
          <b>{money(total,p.currency)}</b> est. total
          <small>≈ {money(total/p.days/p.travellers,p.currency)} per person/day</small>
        </>:<small>{loading?'Calculating trip…':'Check trip details'}</small>}</span>
        {plan?.days?.length?<button ref={trigger} className="chip previewLink" aria-label={'Preview '+city.name} aria-haspopup="dialog" onClick={()=>show(true)}>Preview</button>:<button className="link" onClick={()=>planHere(city)}>Plan trip →</button>}</div>
    </section>
    {previewing&&plan&&createPortal(<TripPreview {...{city,plan,p}} close={()=>{show(false);trigger.current?.focus({preventScroll:true})}} start={()=>{show(false);planHere(city,true)}}/>,document.body)}
  </article>
}
export default function Collections({cities,full=false,topic}){
  const [expanded,show]=useState(false)
  const active=themes.find(t=>t[0]===topic)||themes[0]
  const [key,title,description]=active
  const excursion=key==='mountain'||key==='beach'
  const {preferences:p}=useContext(Workspace)
  const {totals,plans,offline,loading}=useTripEstimates(cities)
  const ideas=ideasFor(active,cities,totals)
  const start=themes.indexOf(active)+1
  const more=themes.slice(start).concat(themes.slice(0,start-1)).slice(0,3)
  function pick(theme){
    location.hash='inspiration/'+theme
  }
  return <section className="collection">
    <div className="line"><div>
      {full?<h1>Travel inspiration</h1>:<h2>Popular destinations</h2>}</div><a href="#explore/all">Explore all destinations ↗</a></div>
    {full&&<div className="rail">{themes.map(([slug,name],i)=>(expanded||i<5||slug===key)&&<button className="chip" key={slug} aria-pressed={key===slug} onClick={()=>pick(slug)}>{name}</button>)}<button className="link" aria-expanded={expanded} onClick={()=>show(!expanded)}>{expanded?'Fewer themes':'More themes'}</button></div>}
    {full&&<><div className="collectionTitle"><h2>{title}</h2><span>{ideas.length>0&&ideas.length+' destinations · '}{description}</span></div>
      {excursion&&<p>Photos and prices show your base city. Open a {key==='mountain'?'mountain':'beach'} on the map to plan the outing separately.</p>}</>}
    {totals.size>0?<div className="priceContext">
      <b>{p.days} {p.days===1?'day':'days'} from {p.departure} · {travellers(p.travellers)}</b>
      <span>Return travel, {p.days>1?'stay, ':''}food, local travel{offline?' · Offline estimate excludes activities':' and planned activities'}.</span>
      <a href="#plan">Edit trip details</a>
    </div>:!loading&&<p><a href="#plan">Check your trip details</a> to see estimates.</p>}
    {loading&&!ideas.length&&<p role="status">Comparing trip costs…</p>}
    <div className={full?'ideaCards':'grid'}>{ideas.slice(0,full?10:4).map(({city,idea})=><Card key={city.id} city={city} plan={plans?.get(city.id)} total={totals.get(city.id)} loading={loading} idea={full&&idea} excursion={excursion}/>)}</div>
    <small>Daily averages include return travel. Confirm final prices with providers.</small>
    {full?<><h2>More ways to explore</h2>
      <div className="inspireGrid">{more.map(theme=>{
        const [slug,name,story]=theme
        const d=ideasFor(theme,cities,totals)[0]?.city
        return d&&<article className="story" key={slug}><Photo city={d} category={false}/>
          <section><span>{d.name} · {d.country}</span><h3>{name}</h3><p>{story}</p>
            <button onClick={()=>pick(slug)}>Explore collection <Icon name="arrow"/></button> <a href={'#city/'+d.id}>Explore {d.name} ↗</a></section>
        </article>
      })}</div></>:<div className="ideas"><b>Travel ideas</b><a href="#inspiration/beach">Beach holidays</a><a href="#inspiration/city">City breaks</a><a href="#inspiration/mountain">Mountain escapes</a><a href="#inspiration">All collections</a></div>}
  </section>
}
export function Steps(){
  const {cities}=useContext(Workspace)
  const scenes=[
    ['Barcelona','pin','Find your perfect destination','Discover places that match your interests, dates and budget.','#explore/all','Explore destinations'],
    ['Prague','Train','Compare your travel options','Compare flights, trains, buses, driving and places to stay.','#explore/transport','Compare journeys'],
    ['Rome','calendar','Make it your adventure','Build your daily itinerary and keep every expense in view.','#plan','Build an itinerary']
  ]
  return <section className="how">
    <div className="line"><h2>How planning works</h2><a href="#plan" className="button">Plan my trip <Icon name="arrow"/></a></div>
    <div className="scenes">{scenes.map(([name,icon,title,copy,href,action],i)=>{
      const city=cities.find(c=>c.name===name)||cities[i%cities.length]
      return <a key={name} href={href} className="scene">
        <div className="postcard">{city&&<Photo city={city} category={false}/>}
          <span className="stamp">0{i+1}</span>
          {i===0?<span className="ticket"><Icon name={icon}/>{city?.name} · {city?.country}</span>:
           i===1?<span className="ticket"><Icon name="Flight"/> <Icon name="Train"/> <Icon name="Car"/> <Icon name="bed"/></span>:
           <span className="ticket"><Icon name={icon}/>Day 1 · {city?.name}</span>}
        </div>
        <h3>{title}</h3><p>{copy}</p><span>{action} →</span>
      </a>
    })}</div>
  </section>
}
