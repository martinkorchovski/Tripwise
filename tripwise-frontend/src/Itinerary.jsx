import {TripOverview} from './TripOverview'
import {VisitGuide,VisitNote} from './VisitGuide'
import {swapDays} from './guide'
import {lowerCosts} from './compare'
import {useState,useEffect} from 'react'
import {api,money} from './api'
import {Budget} from './Explore'
import MapView from './Map'
import {Checklist,Export,Save} from './Workspace'
import {scheduleRequest} from './catalog'
import TripOptions from './TripOptions'
import {Icon} from './Visuals'
import {keepSession,loadSession} from './planning'
import {directions,dayRoutes} from './connections'
import {schedule,travelWindow,daysFrom} from './travel'
import {dateRange,travellers} from './planning'
import {Field,Photo,Progress} from './Controls'
import ConfirmDialog from './DeleteConfirmDialog'

const tabs=['Transport','Stay','Itinerary','Budget']
const period=time=>time<'12:00'?'Morning':time<'17:00'?'Afternoon':'Evening'
export default function Itinerary({trip,run,setTrip,edit,save,busy,updating,back,previousTotal}) {
  const [index,select]=useState(()=>typeof history!=='undefined'&&trip.plan.days[history.state?.tripDay]?history.state.tripDay:0), [choices,setChoices]=useState(null)
  const [selected,highlight]=useState(null)
  const [removing,askRemove]=useState(null)
  const {id,destination:d,preferences:p,plan}=trip
  const tabKey='tw:dashboard:'+d.id+':'+(id||'preview')
  const [tab,switchTo]=useState(()=>tabs.includes(loadSession(tabKey))?loadSession(tabKey):tabs[0])
  const [overview,showOverview]=useState(false)
  const [mapOpen,showMap]=useState(()=>typeof window==='undefined'||window.innerWidth>760)
  const position=tabs.indexOf(tab)
  useEffect(()=>{
    const hash=location.hash
    const restore=()=>{
      const name=history.state?.tripSection
      if(location.hash===hash&&tabs.includes(name)){
        switchTo(name);keepSession(tabKey,name)
        select(history.state.tripDay??0);highlight(null);setChoices(null);askRemove(null)
      }
    }
    history.replaceState({...history.state,tripSection:tab},'')
    window.addEventListener('popstate',restore)
    return ()=>window.removeEventListener('popstate',restore)
  },[tabKey,tab])
  function navigate(name){
    if(name!==tab)history.pushState({...history.state,tripSection:name},'')
    switchTo(name);keepSession(tabKey,name)
    document.querySelector('.tripDock').scrollIntoView({block:'start',behavior:'instant'})
  }
  function change(changes,onSuccess){
    if(busy)return
    run(async()=>{
      const preferences={...p,...changes,destinationId:d.id}
      const request=scheduleRequest(preferences,plan)
      let revised=plan
      if(save||changes.transport){
        revised=await api('/trips/preview','POST',{...request,action:'reprice'})
        const removed=plan.days.flatMap((day,i)=>day.activities.slice(revised.days[i].activities.length).map(a=>'Day '+(i+1)+' · '+a.name))
        if(removed.length&&!confirm('Allow more travel time by removing these stops?\n'+removed.join('\n')))return
      }
      if(save)setTrip({...trip,preferences,plan:revised})
      else setTrip(await api(path+'/schedule','PUT',scheduleRequest(preferences,revised)))
      onSuccess?.()
      highlight(null);setChoices(null)
    })
  }
  const day=plan.days[index]||plan.days[0], s=plan.summary, path='/trips/'+id
  const cash=n=>money(n,p.currency)
  const {arrival,departure}=travelWindow(s,index,p.days)
  const savings=tab==='Budget'&&s.remaining<0?lowerCosts(s):[]
  const stops=schedule(day,s,index)
  const date=new Date(p.startDate)
  date.setUTCDate(date.getUTCDate()+index)
  function update(url,body,method='POST') {
    if(busy)return
    run(async()=>{
      if(save){
        const [, ,key,action]=url.split('/')
        const request={...scheduleRequest(p,plan),activity:Number(key)||null,action:method==='DELETE'?'remove':action||url.slice(1),edit:body}
        setTrip({...trip,plan:await api('/trips/preview','POST',request)})
      }else setTrip(await api(path+url,method,body))
      if(body?.attractionId)viewDay(index,body.attractionId)
      else {highlight(null);setChoices(null)}
      if(method==='DELETE')requestAnimationFrame(()=>document.getElementById('dayHeading')?.focus({preventScroll:true}))
    })
  }
  useEffect(()=>{
    if(choices)document.getElementById('alternatives')?.focus()
  },[choices])
  function viewDay(i,stop=null){
    history.replaceState({...history.state,tripDay:i},'')
    showOverview(false);select(i);highlight(stop);setChoices(null)
    if(stop!=null)requestAnimationFrame(()=>{
      const node=document.getElementById('stop-'+stop)
      node?.focus({preventScroll:true})
      node?.scrollIntoView({block:'center'})
    })
  }
  function swap(first,second){
    if(busy)return
    run(async()=>{
      const request=scheduleRequest({...p,destinationId:d.id},plan)
      request.days=swapDays(request.days,first,second)
      if(save)setTrip({...trip,plan:await api('/trips/preview','POST',request)})
      else setTrip(await api(path+'/schedule','PUT',request))
      viewDay(index,second)
    })
  }
  function options(activity) {
    run(async()=>setChoices({activity,list:save?await api('/trips/preview','POST',{...scheduleRequest(p,plan),action:'alternatives',activity,edit:{day:index+1}}):await api(path+'/alternatives?day='+(index+1)+(activity?'&activity='+activity:''))}))
  }
  return <>
    {save?<Progress step={3} back={back}/>:<a href="#trips">Back to My trips</a>}
    <div className="tripHero">
      <Photo city={d} category={false}/>
      <div><small>{d.country}</small><h1>{trip.title||d.name}</h1>
        <p>{trip.title&&d.name+' · '}{dateRange(p)} · {p.days} {p.days===1?'day':'days'} · {p.days-1} {p.days===2?'night':'nights'} · {travellers(p.travellers)}</p>
        <small>{s.journey.name} from {p.departure}{p.days>1&&' · '+s.stay.name}</small>
      </div>
      <div className="actions">
        {save?<><Save place={d}/><button disabled={busy} onClick={save}>{updating?'Update trip':'Save trip'}</button></>:<small>Saved · changes save automatically</small>}
        <button className="chip" onClick={()=>edit(trip)}>Edit trip</button>
      </div>
    </div>
    <div className="tripDock"><div className="tripTotals" aria-live="polite">
      <div>Estimated trip total<strong>{cash(s.total)}</strong></div>
      {tab==='Budget'?<div>Total budget<strong>{cash(p.budget)}</strong></div>:<div>Est. per person<strong>{cash(s.perPerson)}</strong></div>}
      <div className={s.remaining<0?'overrun':''}>{s.remaining<0?'Over budget':'Remaining budget'}<strong>{cash(Math.abs(s.remaining))}</strong></div>
    </div>
    <div className="dashboardNav" role="group" aria-label="Trip sections">{tabs.map((name,i)=>
      <button key={name} aria-pressed={tab===name} onClick={()=>navigate(name)}>
        <Icon name={['Flight','bed','list','wallet'][i]}/>{name}</button>)}</div></div>
    {previousTotal!=null&&<p>Updated from {cash(previousTotal)} after checking the selected route and daily activities. See Budget for the breakdown.</p>}
    {s.warning&&<p className="warn">{s.warning}</p>}
    {(tab==='Transport'||tab==='Stay')&&<TripOptions key={tab+p.currency} {...{p,d,s,busy,change}} stay={tab==='Stay'}/>}
    {savings.length>0&&<aside className="costIdeas">
      <b>Ways to bring the cost down</b>
      <small>Estimated differences before reserve. Changing transport may also affect your activities.</small>
      <div className="actions">{savings.map(({section,name,difference})=>
        <button key={section} className="chip" onClick={()=>navigate(section)}>Compare {name.toLowerCase()} · {cash(difference)} less</button>)}</div>
    </aside>}
    {tab==='Budget'&&<Budget summary={s} p={p} showWarning={false} expanded {...{change,busy}}/>}
    {tab==='Itinerary'&&<>

    <div className="guideTools">
    <div className="guideView" role="group" aria-label="Itinerary view">
      <button aria-pressed={!overview} onClick={()=>showOverview(false)}>Day plan</button>
      <button aria-pressed={overview} onClick={()=>showOverview(true)}>Whole trip</button>
    </div>
    {plan.days.some(day=>day.activities.length>0)&&<select aria-label="Find a stop" disabled={busy} value="" onChange={e=>{
      const [i,stop]=e.target.value.split('/').map(Number)
      viewDay(i,stop)
    }}>
      <option disabled value="">Find a stop in {d.name}</option>
      {plan.days.flatMap((day,i)=>day.activities.map(a=>
        <option key={a.id} value={i+'/'+a.id}>{a.name} · Day {i+1}</option>))}
    </select>}
    {!overview&&<button className="chip mapSwitch" aria-expanded={mapOpen} onClick={()=>showMap(!mapOpen)}>{mapOpen?'Hide map':'Show day map'}</button>}</div>
    {overview?<TripOverview city={d} plan={plan} p={p} openDay={viewDay}/>:<>
    <div className={mapOpen?'split timeline':'timeline'}><section>
    <div className="dayRail">{plan.days.map((entry,i)=><button className="chip" disabled={busy} key={i} aria-pressed={i===index} onClick={()=>viewDay(i)}>Day {i+1}<small>{new Date(daysFrom(p.startDate,i)).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'})} · {entry.activities.length===1?'1 stop':entry.activities.length?entry.activities.length+' stops':travelWindow(s,i,p.days).arrival?'Arrival':travelWindow(s,i,p.days).departure?'Return':'Open day'}</small></button>)}</div>
    <h2 id="dayHeading" tabIndex={-1}>{date.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'})}</h2>
    {!!stops.length&&<p>Suggested local times · confirm hours and ticket prices</p>}<b>{cash(plan.dailyCosts[index])} estimated for the group today</b>
    <div className="dayRoutes">{dayRoutes(stops,p.driving).map(route=>
      <a key={route.first} href={route.href} target="_blank" rel="noreferrer">Google Maps · stops {route.first}–{route.last} ↗</a>)}</div>
    <details><summary>Travel details</summary><p>{day.minutes} min total · {day.distanceKm} km straight line · {day.travelMinutes} min estimated {p.driving?'driving':'walking'} including return · {cash(day.tickets)} tickets</p></details>
    {day.activities.length===0&&<div className="panel"><h3>{arrival&&departure?'Travel day':arrival?'Arrival & check-in':departure?'Return journey':'Time to explore'}</h3><p>{arrival||departure?'Allow time for travel, transfers and '+(departure?'checking out.':'settling in.'):'No stops planned. Explore at your own pace or check for activities within your budget.'}</p></div>}
    <div className="stops">{stops.map((a,i)=>{
      const from=stops[i-1]||d
      const url='/activities/'+a.id
      return <article tabIndex={-1} id={'stop-'+a.id} className={'panel '+(selected===a.id?'picked':'')} key={a.id}>
        {(!i||period(a.start)!==period(stops[i-1].start))&&<small className="period">{period(a.start)}</small>}
        <button className="chip" aria-pressed={selected===a.id} onClick={()=>{
          highlight(a.id);showMap(true)
          if(window.innerWidth<=760)requestAnimationFrame(()=>document.querySelector('.timeline aside')?.scrollIntoView({block:'nearest'}))
        }}>{a.start}–{a.end} · Show on map</button>
        <small>About {a.travelMinutes} min from {i?from.name:"the city centre"}</small>
        <h3><span className="stopNumber">{i+1}</span> {a.name}</h3>
        <small>{a.category.toLowerCase()} · {a.durationMinutes} min · {a.tickets===0?'No entry cost planned':Number.isFinite(a.tickets)?cash(a.tickets)+' for the group':'Check entry price'}</small>
        <VisitNote city={d} place={a}/>
        <fieldset disabled={busy} className="actions">
        <a href={directions([from.latitude,from.longitude].join(','),[a.latitude,a.longitude].join(','),false,p.driving?'driving':'walking')} target="_blank" rel="noreferrer">Directions</a>
        <button className="chip" onClick={()=>options(a.id)}>Replace</button>
        <button className="chip" onClick={()=>askRemove(a)}>Remove</button>
        {plan.days.length>1||day.activities.length>1?<details><summary>Move</summary>{i>0&&<button className="chip" onClick={()=>update(url+'/move',{day:index+1,position:i-1})}>Earlier</button>}
        {i<day.activities.length-1&&<button className="chip" onClick={()=>update(url+'/move',{day:index+1,position:i+1})}>Later</button>}
        {plan.days.length>1&&<Field label="Move to" value={index+1} options={plan.days.map((_,j)=>({label:'Day '+(j+1),value:j+1}))}
          onChange={v=>update(url+'/move',{day:Number(v),position:0})}/> }</details>:null}</fieldset>
      </article>
    })}
    </div><fieldset disabled={busy} className="actions"><button onClick={()=>options(null)}>+ Add activity</button>
      <button className="chip" onClick={()=>update('/regenerate',{day:index+1})}>Regenerate day</button></fieldset>
    {choices&&<VisitGuide key={choices.activity??'add'} {...{choices,plan,index,p,d,cash,busy,swap}}
      close={()=>setChoices(null)}
      choose={attractionId=>update(choices.activity?'/activities/'+choices.activity+'/replace':'/add',{day:index+1,attractionId})}/>}
    {removing&&<ConfirmDialog title="Remove activity?" confirmLabel="Remove" onCancel={()=>askRemove(null)}
      onConfirm={()=>{askRemove(null);update('/activities/'+removing.id,null,'DELETE')}}>
      <b>{removing.name}</b> will be removed from day {index+1} of your itinerary.
    </ConfirmDialog>}
    </section>{mapOpen&&<aside><MapView key={index} city={d} stops={day.activities} route driving={p.driving} selected={selected} onSelect={key=>{highlight(key);document.getElementById('stop-'+key)?.scrollIntoView({block:'nearest'})}}/></aside>}</div>
    </>}
    <Export trip={trip}>{!save&&<button className="chip" disabled={busy} onClick={()=>confirm('Regenerate all days?')&&update('/generate')}>Regenerate trip</button>}</Export>
    {!save&&<Checklist id={id} run={run}/>}</>}
    <div className="actions sectionLinks">
      {position>0?<button className="chip" onClick={()=>navigate(tabs[position-1])}>Back to {['','transport','accommodation','itinerary'][position]}</button>:<a href={save?back:'#trips'}>Back</a>}
      {position<3?<button onClick={()=>navigate(tabs[position+1])}>{['Continue to accommodation','Continue to itinerary','Review budget'][position]} <Icon name="arrow"/></button>:save?<button disabled={busy} onClick={save} aria-label="Save changes from budget">{updating?'Update trip':'Save trip'}</button>:<a href="#trips">My trips</a>}
    </div>
  </>
}
