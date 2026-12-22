import {useContext,useEffect,useState} from 'react'
import {Workspace} from './context'
import JourneyBar from './JourneyBar'
import {Icon} from './Visuals'
import {airports} from './connections'
import {api} from './api'
import {styles,interestMap,withInterests,labelsFor,editorial,modes,lodging,resolveCity} from './catalog'
import {currencies,storeDraft,daysFrom} from './travel'

export function Field({label,value,onChange,options,type='text',icon,...attrs}){
  const change=e=>onChange(type==='number'?e.target.valueAsNumber:e.target.value)
  return <label>{icon&&<Icon name={icon} size={16}/>}{label}
    {options?<select value={value} onChange={change} {...attrs}>{options.map(o=><option key={o.value??o} value={o.value??o}>{o.label??o}</option>)}</select>:
      <input required type={type} value={Number.isNaN(value)?'':value??''} onChange={change} {...attrs}/>}</label>
}
const imagery={Innsbruck:'1762440118272-538c4288368b',Hurghada:'1744381581543-d3f9d8ffbdd3',Nice:'1791608288928-fe38282e88df'}
const captions={Innsbruck:'Colourful riverside houses below the Alps in Innsbruck',Hurghada:'Sun umbrellas on the beach in Hurghada',Nice:'Promenade des Anglais and the coastline of Nice'}
export function Photo({city,category=true}){
  const image=city.image?.startsWith('https://')?city.image:imagery[city.name]?'https://images.unsplash.com/photo-'+imagery[city.name]+'?auto=format&fit=crop&w=1100&q=80':null
  return <div className="photo">{image&&<img key={image} src={image} alt={!city.image&&captions[city.name]||[city.name,city.country].filter(Boolean).join(', ')}
    srcSet={image.startsWith('https://images.unsplash.com/')&&image.includes('w=1100')?[400,760,1100].map(w=>image.replace('w=1100','w='+w)+' '+w+'w').join(', '):undefined}
    sizes="(max-width:640px) 93vw, (max-width:1024px) 48vw, 38vw" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true;e.currentTarget.parentElement.setAttribute("aria-label",city.name+" · illustration")}}/>}
    {category&&<span>{city.continent}</span>}</div>
}
function Places({p,set,cities}){
  const {provider}=useContext(Workspace)
  const [places,show]=useState([]),[note,message]=useState('')
  const selected=resolveCity(p.destinationId,cities)
  const [text,type]=useState(null)
  const title=c=>c.name+', '+c.country
  function origin(name,point){
    set({...p,departure:name,journey:{...p.journey,latitude:point?.latitude??null,longitude:point?.longitude??null}})
    show([]);message('')
  }
  function destination(e){
    const v=e.target.value
    const found=cities.find(c=>[c.name,title(c)].some(n=>n.toLowerCase()===v.trim().toLowerCase()))
    const any=!v.trim()||['anywhere','anywhere — surprise me'].includes(v.trim().toLowerCase())
    e.target.setCustomValidity(found||any?'':'Choose a destination from the list, or clear for Anywhere.')
    type(v)
    set({...p,destinationId:found?.id??null})
  }
  async function lookup(){
    message('Searching…')
    try{
      const values=await api('/providers/places?q='+encodeURIComponent(p.departure))
      show(values);message(values.length?'Choose an origin · Open-Meteo / GeoNames':'No results. You can still use a typed city.')
    }catch{message('Worldwide search unavailable. Enter the city manually.')}
  }
  return <>
    <div className="origin">
      <Field icon="plane" label="Leaving from" value={p.departure} onChange={v=>origin(v,cities.find(c=>c.name.toLowerCase()===v.trim().toLowerCase()))}
        list="origins" maxLength={80} pattern=".*\S.*" autoComplete="off"/>
      <datalist id="origins">{[...new Set(['Skopje','London','Paris','Madrid','Berlin','Vienna',...cities.map(d=>d.name)])].map(n=><option key={n} value={n}/>)}</datalist>
      {provider?.services?.geography?.includes('enabled')&&<button className="link" type="button" disabled={p.departure.length<3} onClick={lookup}>Search worldwide</button>}
      {note&&<small role="status">{note}</small>}
      {places.map(place=><button key={place.latitude+':'+place.longitude} className="option" type="button" onClick={()=>origin(title(place),place)}>{title(place)}</button>)}
    </div>
    <div><label><Icon name="pin" size={16}/>Destination<input type="search" list="destinations" placeholder="Anywhere · surprise me"
      value={text??(selected?title(selected):'')} onChange={destination} autoComplete="off" onFocus={e=>e.target.select()}/></label>
    <datalist id="destinations"><option value="Anywhere"/>{cities.map(c=><option key={c.id} value={title(c)}/>)}</datalist></div>
  </>
}
const styleCity={Beach:'Nice',Exotic:'Hurghada','Tropical islands':'Ubud','City breaks':'Prague',Skiing:'Innsbruck',Mountain:'Innsbruck',Adventure:'Cape Town',Nature:'Ubud',Hiking:'Cape Town',Culture:'Kyoto',History:'Rome',Food:'Lisbon',Nightlife:'New York',Romantic:'Prague',Family:'Sydney',Budget:'Lisbon',Luxury:'Nice',Wellness:'Ubud',Relaxation:'Hurghada','Road trips':'Sydney',Winter:'Innsbruck'}
function Choices({values,selected,choose,photos=false,icons=false}){
  return <div className={'choices '+(photos?'styles':'')}>{values.map(value=>{
    const image=photos&&editorial.find(c=>c.name===styleCity[value])
    return <button key={value} type="button" aria-label={photos?styles[value]||value:undefined} aria-pressed={selected===value} onClick={()=>choose(value)}>
      {image?<Photo city={image} category={false}/>:<Icon name={icons?value:photos?'Any':'bed'}/>}
      {photos?styles[value]||value:value==='Any'?'Any option':value}
    </button>
  })}</div>
}
const steps=['Where & when','Travellers & budget','Style & interests','Transport & stay','Review']
export function Form({p,set,cities,categories,submit,quick=false,edit=false,startStep=1}){
  const [step,move]=useState(quick?1:Math.min(5,Math.max(1,startStep||1)))
  const {user}=useContext(Workspace)
  const [error,fail]=useState('')
  const [end,changeEnd]=useState(()=>daysFrom(p.startDate||new Date().toISOString().slice(0,10),Math.max(0,(p.days||1)-1)))
  const selected=labelsFor(p)
  const validDates=p.startDate&&end&&p.days>0&&p.days<=14
  useEffect(()=>{
    if(!quick&&!edit&&validDates&&p.departure.trim()&&p.budget>0&&p.travellers>0&&Object.values(p).every(v=>!Number.isNaN(v)))
      storeDraft(user,p,step)
  },[p,step,quick,edit,user,validDates])
  function next(e){
    e.preventDefault()
    if(!validDates){fail('Choose a return date on or after departure, within 14 days including both dates.');move(1);return}
    if(!p.interests.length&&(quick||step===3||step===5)){
      fail(quick?'Open Advanced planner to choose at least one interest.':'Choose at least one interest to continue.')
      if(!quick)move(3)
      return
    }
    if(quick||step===5){
      if(!p.departure.trim()){fail('Enter your departure city.');move(1);return}
      if(!(p.budget>0&&p.travellers>=1)){fail('Enter a group budget and traveller count.');if(!quick)move(2);return}
      submit();return
    }
    fail('');move(step+1);window.scrollTo(0,0)
  }
  function dates(start,finish){
    const days=start&&finish?Math.round((Date.parse(finish)-Date.parse(start))/86400000)+1:0
    changeEnd(finish);set({...p,startDate:start,days})
  }
  const field=(key,label,attrs={})=><Field label={label} value={p[key]} onChange={v=>set({...p,[key]:v})} {...attrs}/>
  const num=(key,label,max=1000000,min=0,step='any',icon)=>field(key,label,{min,max,step,type:'number',icon})
  const choice=(key,label,options,icon)=>field(key,label,{options,icon})
  const journey=(key,label,options)=><Field label={label} value={p.journey?.[key]??(options?'Economy':'')} options={options}
    onChange={v=>set({...p,journey:{...p.journey,[key]:options?v:v.toUpperCase()}})} list={options?undefined:'airports'} required={false} maxLength={3} pattern="[A-Z]{3}"/>
  const styleKeys=['Any',...categories.styles.filter(s=>s!=='Any')]
  return <>{!quick&&<JourneyBar p={p} city={resolveCity(p.destinationId,cities)}/>}<form className={quick?'quick':'panel wizard'} onSubmit={next} onChange={()=>fail('')}>
    {!quick&&<><ol className="steps">{steps.map((name,i)=><li key={name} aria-current={step===i+1?'step':undefined} className={step>i+1?'done':''}>
      <b>{i+1}</b>{name}</li>)}</ol><h2>{steps[step-1]}</h2></>}
    <div key={step} className="fields">
      {step===1&&<><Places {...{p,set,cities}}/>
        <Field icon="calendar" label="Departure" type="date" value={p.startDate} min="1900-01-01" max="2100-12-31"
          onChange={v=>dates(v,v?daysFrom(v,validDates?p.days-1:4):'')}/>
        <Field icon="calendar" label="Return" type="date" min={p.startDate} max={p.startDate?daysFrom(p.startDate,13):undefined}
          value={end} onChange={v=>dates(p.startDate,v)}/></>}
      {(quick||step===2)&&<>{num('travellers','Travellers',50,1,1,'people')}{num('budget','Total budget · '+p.currency,1e9,.01,.01,'wallet')}
        {!quick&&<>{choice('currency','Currency',currencies)}{num('contingency','Reserve %',100,0,1)}{num('extras','Extras')}</>}</>}
      {quick&&<>{choice('style','Travel style',styleKeys.map(v=>({label:styles[v]||v,value:v})),'sun')}{choice('transport','Transport',modes,'Train')}
        <button className="primary"><Icon name="search"/> Find trips</button></>}
    </div>
    {step===1&&!quick&&<p>{validDates?p.days+' days · '+(p.days-1)+' nights':'Trips must last 1–14 days.'} Leave the destination empty for Anywhere.</p>}
    {step===2&&<p>Enter costs for the whole group in {p.currency}. Review amounts if you change currency.</p>}
    {step===3&&<>
      <p>Choose a main travel style and as many interests as you like.</p>
      <Choices photos values={styleKeys} selected={p.style} choose={style=>set({...p,style})}/>
      <h3>Interests · {selected.length} selected</h3>
      {Object.entries(interestMap).filter(([,code])=>categories.interests.includes(code)).map(([label,code])=>{
        const on=selected.includes(label)
        return <button type="button" key={label} className="chip" title={'Scores as '+code.toLowerCase()} aria-pressed={on}
          onClick={()=>set(withInterests(p,on?selected.filter(i=>i!==label):[...selected,label]))}>{label}</button>
      })}
      <p><small>Scored categories · {p.interests.join(', ')||'Choose one or more interests.'}</small></p>
      <div className="fields">{choice('climate','Climate',['Any','Cool','Mild','Warm','Tropical'])}
        {choice('pace','Daily pace',['Relaxed','Balanced','Intensive'])}
        <Field label="Local travel" value={String(p.driving)} onChange={v=>set({...p,driving:v==='true'})}
          options={[{value:'false',label:'Walking'},{value:'true',label:'Driving'}]}/></div>
      <small>Relaxed allows four hours, balanced six and intensive eight, including local travel.</small>
    </>}
    {step===4&&<>
      <h3>Getting there</h3><Choices icons values={modes} selected={p.transport} choose={transport=>set({...p,transport})}/>
      <div className="fields">{journey('fromAirport','From airport · IATA')}{journey('toAirport','To airport · IATA')}{journey('cabin','Cabin',['Economy','Premium','Business'])}</div>
      <datalist id="airports">{Object.entries(airports).map(([name,code])=><option key={code} value={code}>{name}</option>)}</datalist>
      <small>Optional airports for flight search. Sample fares use city distance and cabin.</small>
      <details open={p.transport==='Car'}><summary>Car assumptions · {p.currency}</summary><div className="fields">{num('roadKm','One-way km (0 = estimate)',50000)}
        {num('consumption','L / 100 km',100,.01)}{num('fuelPrice','Price / L',10000,.01)}{num('tolls','All tolls')}{num('parking','Parking')}</div></details>
      <h3>Accommodation</h3><Choices values={lodging} selected={p.stay} choose={stay=>set({...p,stay})}/>
    </>}
    {step===5&&<div className="review">
      <h3>{p.departure} → {resolveCity(p.destinationId,cities)?.name||'Anywhere'}</h3>
      <p>{p.startDate} – {end} · {p.days} days · {p.travellers} travellers</p>
      <p>{p.budget} {p.currency} total · {p.contingency}% reserve · {p.transport} transport · {p.stay} stay</p>
      <p>{styles[p.style]||p.style} · {p.pace} days · {selected.join(', ')}</p></div>}
    {error&&<p className="warn" role="alert">{error}</p>}
    {!quick&&<div className="actions">{step>1&&<button className="chip" type="button" onClick={()=>{fail('');move(step-1)}}>← Back</button>}
      <button>{step===5?'Explore matches':'Continue'} <Icon name="arrow"/></button></div>}
  </form></>
}
