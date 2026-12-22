import {useContext,useState} from 'react'
import {money} from './api'
import {Photo} from './Controls'
import {Save} from './Workspace'
import {Workspace} from './context'
import {Icon} from './Visuals'

const collections=[
 ['Popular escapes','Postcard cities and coastal classics',['Barcelona','Kyoto','Rome','Sydney']],
 ['Affordable getaways','Start with rooms below €80 a night in our sample collection',['Hurghada','Prague','Ubud','Lisbon']],
 ['Tropical escapes','Forest trails, warm seas and island mornings',['Ubud','Rio de Janeiro','Hurghada']],
 ['Mediterranean beaches','A morning market and an afternoon by the water',['Nice','Barcelona']],
 ['European city breaks','A long weekend of squares, cafés and museums',['Prague','Rome','Lisbon','Barcelona']],
 ['Hidden gems','Slow down in gardens and old town lanes',['Innsbruck','Kyoto','Nice']],
 ['Ski & mountains','From snowy Tyrol to the foot of Table Mountain',['Innsbruck','Cape Town']],
 ['Food & gastronomy','Follow markets from Lisbon to Kyoto',['Lisbon','Kyoto','Nice','Rome']],
 ['Romantic getaways','Sunset walks and historic streets',['Prague','Rome','Nice','Kyoto']],
 ['Family holidays','Parks, waterfronts and time at the beach',['Sydney','Barcelona','Hurghada']],
 ['Nature & hiking','Find a trail beyond the city streets',['Cape Town','Ubud','Innsbruck']],
 ['Weekend adventures','Two nights, short walks and a change of scene',['Lisbon','Prague','Barcelona','Rome']],
 ['Balkan escapes','From lakeside churches to Athenian markets',['Ohrid','Sofia','Athens']],
 ['Adventure holidays','Ridge walks, mountain paths and open water',['Cape Town','Rio de Janeiro','Innsbruck','Ubud']]
]
function Card({city,feature=false}){
  const {planHere}=useContext(Workspace)
  return <article className={'editorCard '+(feature?'feature':'')}>
    <a className="imageLink" href={'#city/'+city.id}><Photo city={city}/></a>
    <Save place={city}/>
    <section><span className="eyebrow">{city.country} · {city.styles?.split(",")[0]}</span>
      <h3><a href={'#city/'+city.id}>{city.name} ↗</a></h3>
      <p>{city.description}</p>
      <div className="line"><span><b>{money(city.nightly)}</b> <small>/ night*</small></span><button className="link" onClick={()=>planHere(city)}>Plan trip →</button></div>
    </section>
  </article>
}
export default function Collections({cities,full=false,topic}){
  const {preferences}=useContext(Workspace)
  const [active,pick]=useState(({beach:3,city:4,mountain:6})[topic]||0)
  function select(names){
    const matches=names.map(n=>cities.find(c=>c.name===n)).filter(Boolean)
    return matches.length?matches:cities.slice(0,4)
  }
  const [title,description,names]=collections[active]
  const recommended=cities.filter(c=>c.styles?.includes(preferences.style)&&preferences.style!=='Any')
  return <section className="collection">
    <div className="line"><div><span className="tag">The TripWise edit</span>
      {full?<h1>Travel inspiration</h1>:<h2>Where to next?</h2>}</div><a href="#explore">Explore all destinations ↗</a></div>
    <div className="rail">{collections.map(([name],i)=><button className="chip" key={name} aria-pressed={active===i} onClick={()=>pick(i)}>{name}</button>)}</div>
    <div className="collectionTitle"><h3>{title}</h3><span>{description}</span></div>
    <div className={full?'magazine':'grid'}>{select(names).map((c,i)=><Card key={c.id} city={c} feature={full&&i===0}/>)}</div>
    <small>* Editorial suggestions · sample room prices in EUR, without availability checks.</small>
    {full?<><h2>More ways to explore</h2>
      <div className="inspireGrid">{collections.map(([name,story,keys],i)=>{
        const d=select(keys)[0]
        return d&&<article className="story" key={name}><Photo city={d} category={false}/>
          <section><span>{d.name} · {d.country}</span><h3>{name}</h3><p>{story}</p>
            <button onClick={()=>{pick(i);window.scrollTo({top:0,behavior:'instant'})}}>Explore collection <Icon name="arrow"/></button> <a href={'#city/'+d.id}>Explore {d.name} ↗</a></section>
        </article>
      })}</div></>:<>
      <div className="line"><h2>Recommended for your next trip</h2><a href="#inspiration">All collections ↗</a></div>
      <div className="grid">{(recommended.length?recommended:select(['Lisbon','Ubud','Innsbruck','Cape Town'])).slice(0,4).map(c=><Card key={c.id} city={c}/>)}</div>
    </>}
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
    <div className="line"><h2>How TripWise works</h2><a href="#plan" className="button">Plan my trip <Icon name="arrow"/></a></div>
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
