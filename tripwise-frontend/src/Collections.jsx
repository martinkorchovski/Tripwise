import {useContext,useState} from 'react'
import {money} from './api'
import {Photo} from './Controls'
import {Save} from './Workspace'
import {Workspace} from './context'
import {Icon} from './Visuals'

import {themes,ideasFor} from './inspiration'

function Card({city,idea,excursion}){
  const {planHere,preferences,provider}=useContext(Workspace)
  const rate=provider?.rates?.[preferences.currency]?.value
  return <article className="editorCard">
    <a className="imageLink" href={'#city/'+city.id}><Photo city={city} category={!idea}/></a>
    <Save place={city}/>
    <section><span className="eyebrow">{city.country}{!idea&&' · '+city.styles?.split(",")[0]}</span>
      <h3><a href={'#city/'+city.id}>{city.name} ↗</a></h3>
      {idea&&(excursion?<p><a href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(idea+', '+city.country)} target="_blank" rel="noreferrer">{idea} ↗</a></p>:<p>{idea}</p>)}
      <div className="line"><span><b>{money(city.nightly*(rate||1),rate?preferences.currency:'EUR')}</b> <small>/ night est.</small></span><button className="link" onClick={()=>planHere(city)}>Plan trip →</button></div>
    </section>
  </article>
}
export default function Collections({cities,full=false,topic}){
  const [expanded,show]=useState(false)
  const active=themes.find(t=>t[0]===topic)||themes[0]
  const [key,title,description]=active
  const excursion=key==='mountain'||key==='beach'
  const ideas=ideasFor(active,cities)
  const start=themes.indexOf(active)+1
  const more=themes.slice(start).concat(themes.slice(0,start-1)).slice(0,3)
  function pick(theme){
    location.hash='inspiration/'+theme
  }
  return <section className="collection">
    <div className="line"><div>
      {full?<h1>Travel inspiration</h1>:<h2>Popular destinations</h2>}</div><a href="#explore">Explore all destinations ↗</a></div>
    {full&&<div className="rail">{themes.map(([slug,name],i)=>(expanded||i<5||slug===key)&&<button className="chip" key={slug} aria-pressed={key===slug} onClick={()=>pick(slug)}>{name}</button>)}<button className="link" aria-expanded={expanded} onClick={()=>show(!expanded)}>{expanded?'Fewer themes':'More themes'}</button></div>}
    {full&&<><div className="collectionTitle"><h2>{title}</h2><span>{ideas.length} destinations · {description}</span></div>
      {excursion&&<p>Photos and prices show your base city. Open a {key==='mountain'?'mountain':'beach'} on the map to plan the outing separately.</p>}</>}
    <div className={full?'ideaCards':'grid'}>{ideas.slice(0,full?10:4).map(({city,idea})=><Card key={city.id} city={city} idea={full&&idea} excursion={excursion}/>)}</div>
    <small>Estimated room rates · availability unverified.</small>
    {full?<><h2>More ways to explore</h2>
      <div className="inspireGrid">{more.map(theme=>{
        const [slug,name,story]=theme
        const d=ideasFor(theme,cities)[0]?.city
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
    ['Barcelona','pin','Find your perfect destination','Discover places that match your interests, dates and budget.','#explore','Explore destinations'],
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
