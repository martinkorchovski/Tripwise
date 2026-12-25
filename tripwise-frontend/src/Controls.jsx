import {useContext,useEffect,useState} from 'react'
import {Workspace} from './context'

import {Icon} from './Visuals'
import {airports} from './connections'
import Places from './Places'
import {hasChanges,localDate,dateRange,validPlan} from './planning'
import {initial} from './api'
import {styles,interestMap,withInterests,labelsFor,modes,lodging,resolveCity} from './catalog'
import {storeDraft,daysFrom} from './travel'

export function Field({label,value,onChange,options,type='text',icon,...attrs}){
  const change=e=>onChange(type==='number'?e.target.valueAsNumber:e.target.value)
  return <label>{icon&&<Icon name={icon} size={16}/>}{label}
    {options?<select value={value} onChange={change} {...attrs}>{options.map(o=><option key={o.value??o} value={o.value??o}>{o.label??o}</option>)}</select>:
      <input required type={type} value={Number.isNaN(value)?'':value??''} onChange={change} {...attrs}/>}</label>
}
const imagery={Innsbruck:'1762440118272-538c4288368b',Hurghada:'1744381581543-d3f9d8ffbdd3',Nice:'1791608288928-fe38282e88df'}
const captions={Lisbon:'Yellow tram in a historic Lisbon street',Ubud:'Rice terraces near Ubud, Bali',Innsbruck:'Colourful riverside houses below the Alps in Innsbruck',Hurghada:'Sun umbrellas on the beach in Hurghada',Nice:'Promenade des Anglais and the coastline of Nice'}
export function Photo({city,category=true,hero=false}){
  const image=city.image?.startsWith('https://')?city.image:imagery[city.name]?'https://images.unsplash.com/photo-'+imagery[city.name]+'?auto=format&fit=crop&w=1100&q=80':null
  return <div className="photo">{image&&<img key={image} src={image} alt={captions[city.name]||[city.name,city.country].filter(Boolean).join(', ')}
    srcSet={image.startsWith('https://images.unsplash.com/')&&image.includes('w=1100')?[400,760,1100].map(w=>image.replace('w=1100','w='+w)+' '+w+'w').join(', '):undefined}
    sizes={hero?'(max-width:1100px) 94vw, 1000px':'(max-width:640px) 93vw, (max-width:1024px) 48vw, 38vw'} loading={hero?'eager':'lazy'} decoding="async" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true;e.currentTarget.parentElement.setAttribute("aria-label",city.name+" · illustration")}}/>}
    {category&&<span>{city.continent}</span>}</div>
}
const steps=['Trip details','Choose destination','Your trip']
export function Progress({step,back}){
  const links=['#home','#plan','#explore/plan']
  return <div className="progressNav"><a href={back||links[step-1]}>Back</a>
    <ol className="steps">{steps.map((name,i)=>{
      const done=i+1<step
      const label=<><b>{done?<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8l4 4 8-8" fill="none" stroke="currentColor" strokeWidth="2"/></svg>:i+1}</b>{name}</>
      return <li key={name} aria-current={step===i+1?'step':undefined} className={done?'done':''}>
        {done?<a href={links[i+1]}>{label}</a>:label}</li>
    })}</ol></div>
}
function Picker({label,value,children}){
  return <details className="picker" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false}}
    onKeyDown={e=>{if(e.key==='Escape'){e.currentTarget.open=false;e.currentTarget.firstChild.focus()}}}>
    <summary><Icon size={16} name={label==="Travellers"?"people":"calendar"}/>{label}<span>{value}</span></summary>
    <div className="panel">{children}<button type="button" className="chip" onClick={e=>{const el=e.currentTarget.closest('details');el.open=false;el.firstChild.focus()}}>Done</button></div>
  </details>
}
export function Form({p,set,cities,categories,submit,quick=false,edit=false}){
  const {user,provider,busy}=useContext(Workspace)
  const [original]=useState(p)
  const city=resolveCity(p.destinationId,cities)
  const [error,fail]=useState('')
  const [end,changeEnd]=useState(()=>p.startDate&&p.days>0?daysFrom(p.startDate,p.days-1):'')
  const selected=labelsFor(p)
  const validDates=p.startDate>=localDate()&&end&&p.days>0&&p.days<=14
  useEffect(()=>{
    const changed=hasChanges(p,initial,provider?.rates)
    if(!edit&&validDates&&validPlan(p)){
      if(changed&&(!quick||original!==p))storeDraft(user,p,1)
      else if(!changed&&original!==p)storeDraft(user,null)
    }
  },[p,edit,user,validDates,quick,original,provider?.rates])
  function next(e){
    e.preventDefault()
    if(busy)return
    if(!validDates){fail('Choose a return date on or after departure, within 14 days including both dates.');return}
    if(!p.departure.trim()){fail('Enter your departure city.');return}
    if(!validPlan(p)){fail('Check your budget and traveller count.');return}
    submit()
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
  function revealInvalid(event){
    for(let el=event.target.parentElement;el;el=el.parentElement){
      if(el.tagName==='DETAILS')el.open=true
    }
  }
  const range=<><Field icon="calendar" label="Departure" type="date" value={p.startDate} min={localDate()} max="2100-12-31"
          onChange={v=>dates(v,v?daysFrom(v,validDates?p.days-1:4):'')}/>
        <Field icon="calendar" label="Return" type="date" min={p.startDate||localDate()} max={p.startDate?daysFrom(p.startDate,13):undefined}
          value={end} onChange={v=>dates(p.startDate,v)}/></>
  const counter=<div className="counter">
    <button type="button" aria-label="One fewer traveller" disabled={!(p.travellers>1)} onClick={()=>set({...p,travellers:p.travellers-1})}>−</button>
    {num('travellers','Travellers',50,1,1)}
    <button type="button" aria-label="One more traveller" disabled={p.travellers>=50} onClick={()=>set({...p,travellers:Math.max(1,(p.travellers||0)+1)})}>+</button>
  </div>
  const budget=num('budget','Total trip budget · '+p.currency,1e9,.01,.01,'wallet')
  return <form onInvalid={revealInvalid} className={quick?'quick':'panel wizard'} onSubmit={next} onChange={()=>fail('')}>
    <div className="fields tripInputs">
      <Places {...{p,set,cities}}/>
      {quick?<><Picker label="Travel dates" value={dateRange(p).replace(/ (\d{4}) – (.*) \1$/, ' – $2 $1')||'Choose dates'}>{range}</Picker>
        <Picker label="Travellers" value={p.travellers+' guest'+(p.travellers===1?'':'s')}>{counter}</Picker>
        {budget}<button className="primary" disabled={busy}>{city?'Generate trip':'Find my trip'}</button></>:range}
    </div>
    {!validDates&&<small role="alert">Choose 1–14 days starting today or later.</small>}
    {!quick&&<div className="fields groupCosts">{counter}{budget}
        {choice('transport','Transport',modes,'Train')}{choice('stay','Accommodation',lodging,'bed')}</div>}
    {(!(p.budget>0)||p.budget>1e9)&&<small role="alert">Enter a positive budget up to 1,000,000,000.</small>}
    {p.currency!=='EUR'&&<small>{provider?.rates?.[p.currency]?.source||'Frankfurter snapshot'} · Converted from EUR. <a href="#sources">View rates</a></small>}
    {!quick&&<>
      <details className="advanced"><summary>Advanced preferences</summary>
      <div className="fields">
        {choice('style','Travel style',styleKeys.map(v=>({label:styles[v]||v,value:v})))}
        {choice('pace','Daily pace',['Relaxed','Balanced','Intensive'])}
        {choice('stayLevel','Stay price range',['Budget','Standard','Premium'])}
        {choice('climate','Climate',['Any','Cool','Mild','Warm','Tropical'])}

        <Field label="Local travel" value={String(p.driving)} onChange={v=>set({...p,driving:v==='true'})}
          options={[{value:'false',label:'Walking'},{value:'true',label:'Driving'}]}/>
        {num('contingency','Reserve %',100,0,1)}{num('extras','Extras · '+p.currency)}
      </div>
      <h3>Interests (optional)</h3>
      {Object.entries(interestMap).filter(([label,code])=>categories.interests.includes(code)&&
          Object.keys(interestMap).find(key=>interestMap[key]===code)===label).map(([label,code])=>{
        const on=p.interests.includes(code)
        return <button key={code} type="button" className="chip" aria-pressed={on}
          onClick={()=>set(withInterests(p,on?selected.filter(i=>interestMap[i]!==code):[...selected,label]))}>{label}</button>
      })}
      {p.transport==='Flight'&&<div className="fields">{journey('fromAirport','From airport · IATA')}{journey('toAirport','To airport · IATA')}{journey('cabin','Cabin',['Economy','Premium','Business'])}</div>}
      <datalist id="airports">{Object.entries(airports).map(([name,code])=><option key={code} value={code}>{name}</option>)}</datalist>
      {p.transport==='Car'&&<details><summary>Driving costs · {p.currency}</summary><div className="fields">{num('roadKm','One-way km (0 = estimate)',50000)}
        {num('consumption','L / 100 km',100,.01)}{num('fuelPrice','Price / L',10000,.01)}{num('tolls','All tolls')}{num('parking','Parking')}</div></details>}
      </details>
    </>}
    {error&&<p className="warn" role="alert">{error}</p>}
    {!quick&&<div className="actions">
      <button disabled={busy}>Continue <Icon name="arrow"/></button></div>}
  </form>
}
