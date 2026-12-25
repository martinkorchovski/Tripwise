import {hasChanges,convert,dateRange,keepSession,loadSession,localDate,travellers,validPlan} from './planning'
import {useEffect,useEffectEvent,useCallback,useState,useRef} from 'react'
import {api,initial,session,money} from './api'
import {Form,Photo,Progress} from './Controls'
import Footer,{Information} from './Footer'
import Explore,{Details} from './Explore'
import Itinerary from './Itinerary'
import {lazy,Suspense} from 'react'
import {Password,Save} from './Workspace'
import {currencies,readDraft,storeDraft,findTrips} from './travel'
import {Workspace} from './context'
import {LocalNote,Skeletons} from './Visuals'
import {editorial,localOptions,cleanOptions,availablePreferences,resolveCity,preview,previews,payload,scheduleRequest} from './catalog'
import Collections,{Steps} from './Collections'
import ThemeToggle from './ThemeToggle'
const Admin=lazy(()=>import('./Admin'))

const route=()=>location.hash.slice(1)||'home'
const go=page=>{location.hash=page}

function currentDraft(user){
  const draft=readDraft(user)
  if(!validPlan(draft?.p)||!Number.isInteger(draft.step))return null
  const p=draft.p
  if(['Budget','Luxury'].includes(p.stay)){p.stayLevel=p.stay==='Budget'?'Budget':'Premium';p.stay='Hotel'}
  p.stayLevel??='Standard'
  return draft
}
export default function App() {
  const [page,navigate]=useState(route),[user,login]=useState(null),[pending,resume]=useState('')
  const [p,set]=useState(()=>currentDraft(null)?.p||initial),[editId,editing]=useState(null)
  const [cities,setCities]=useState(editorial),[categories,setCategories]=useState(localOptions)
  const [catalog,state]=useState('loading'),[revision,refresh]=useState(0)
  const [matches,results]=useState([]),[detail,display]=useState(null),[sights,points]=useState([])
  const [failure,reportFailure]=useState(null)
  const [search,remember]=useState(initial)
  const [trips,list]=useState([]),[trip,setTrip]=useState(null)
  const [waiting,count]=useState(0),[error,fail]=useState('')
  const current=useRef(0),pendingSave=useRef(null),member=useRef(null)
  const deferred=useRef(null)
  const busy=waiting>0
  const [saved,library]=useState({cities:[],sights:[]})
  const [provider,status]=useState(null),[menu,expand]=useState(false)
  const [query,filter]=useState(''),[period,choosePeriod]=useState('All')
  const [review,returnToReview]=useState(null)
  const [wizardKey,restart]=useState(0)
  const draft=currentDraft(user)
  const today=localDate()
  const [savingPlace,markPlace]=useState(false)
  const [tab,chooseTab]=useState('Trips')
  const visible=findTrips(trips,query,period)
  function toggle(kind,key,add){
    if(!user){pendingSave.current={kind,key};markPlace(true);resume(page);go('login');return}
    run(async()=>library(await api('/saved/'+kind+'/'+key+'?add='+add,'PUT')))
  }
  function restore(){
    set({...draft.p,destinationId:resolveCity(draft.p.destinationId,cities)?.id??draft.p.destinationId});editing(null);restart(k=>k+1);go('plan')
  }
  const [section,id]=page.split('/')
  const planning=section==='plan'||page==='explore/plan'||section==='city'&&page.endsWith('/plan')
  const run=useCallback(async (fn,onFailure)=>{
    count(n=>n+1);fail('')
    try {return await fn()} catch(e){if(e.name!=='AbortError'){if(onFailure)onFailure(e);else fail(e.message)}} finally{count(n=>n-1)}
  },[])
  const reload=useCallback(async signal=>{
    api('/providers','GET',null,signal).then(value=>{if(!signal?.aborted)status(value)}).catch(()=>{if(!signal?.aborted)status(null)})
    const [c,k]=await Promise.allSettled(['/destinations','/categories'].map(path=>api(path,'GET',null,signal)))
    if(signal?.aborted)return
    const options=cleanOptions(k.value||localOptions)
    const online=Array.isArray(c.value)&&c.value.length
    const places=online?c.value:editorial
    setCities(places);setCategories(options)
    state(online?'ready':c.value?'empty':'offline')
    set(old=>({...availablePreferences(old,options),destinationId:resolveCity(old.destinationId,places)?.id??old.destinationId}))
    refresh(i=>i+1)
  },[])
  function clear(){
    deferred.current=null;keepSession('tw:schedule',null)
    storeDraft(member.current,null);member.current=null;pendingSave.current=null;markPlace(false);library({cities:[],sights:[]});set(initial)
    keepSession('tw:explore',null);keepSession('tw:back',null);chooseTab('Trips');filter('');choosePeriod('All')
    session('');login(null);list([]);setTrip(null);editing(null);resume('')
  }
  useEffect(()=>{
    let routeBefore=route()
    const update=()=>{
      const next=route()
      if(!['login','register'].includes(next)&&!next.startsWith('city/'))returnToReview(null)
      if(!['login','register'].includes(next)){deferred.current=null;pendingSave.current=null;markPlace(false);resume('')}
      if(next.startsWith('explore'))keepSession('tw:back',loadSession('tw:position',null))
      if(['home','trips','inspiration'].includes(next.split('/')[0]))editing(null)
      if(next==='home'&&routeBefore.startsWith('trip/'))set(old=>currentDraft(member.current)?.p||convert(initial,old.currency))
      routeBefore=next
      if(next==='trips')chooseTab('Trips')
      if(['login','register'].includes(next))expand(false)
      navigate(next);window.scrollTo(0,0)
    }
    const expired=event=>{
      const owner=member.current
      if(!owner)return
      deferred.current={...event.detail,owner:owner.email}
      session('');member.current=null;login(null);library({cities:[],sights:[]});list([]);setTrip(null)
      resume(route());go('login')
    }
    window.addEventListener('hashchange',update)
    window.addEventListener('expired',expired)
    const controller=new AbortController()
    queueMicrotask(()=>{if(!controller.signal.aborted)reload(controller.signal)})
    return ()=>{controller.abort();window.removeEventListener('hashchange',update);window.removeEventListener('expired',expired)}
  },[reload])
  async function showCity(data,cityId,signal){
    const request=++current.current
    if(cityId<0){
      const local=resolveCity(cityId,cities)
      if(!local&&editorial.some(c=>c.id===cityId)){const d=resolveCity(cityId,editorial);display(preview(d,data));points(d.sights);return true}
      if(!local)throw Error('Choose a destination from Explore.')
      if(local.id>0&&catalog==='ready'&&!matches.some(m=>m.local)){go('city/'+local.id+(page.endsWith('/stays')?'/stays':page.endsWith('/plan')?'/plan':''));return false}
      if(local.id>0){const d=resolveCity(cityId,editorial);display(preview(d,data));points(d.sights);return true}
      display(preview(local,data));points(local.sights);return true
    }
    const [recommendations,attractions]=await Promise.all([
      api('/recommendations','POST',payload({...data,destinationId:cityId}),signal),api('/attractions?destinationId='+cityId,'GET',null,signal)])
    if(request!==current.current||signal?.aborted)return false
    if(!recommendations?.length)throw Error("No plan returned for this destination. Adjust your preferences.")
    const match=recommendations[0]
    const savedPlan=loadSession('tw:schedule',null)
    if(page.endsWith('/plan')&&savedPlan&&JSON.stringify(savedPlan.preferences)===JSON.stringify(payload({...data,destinationId:cityId}))){
      try{match.plan=await api('/trips/preview','POST',savedPlan,signal)}
      catch{if(signal?.aborted)return;fail('Your last changes could not be restored. Showing a new itinerary.')}
    }
    if(signal?.aborted)return
    const earlier=search&&matches.find(m=>m.destination.id===cityId)?.plan.summary
    if(earlier&&JSON.stringify({...search,destinationId:cityId})===JSON.stringify(data)&&earlier.total!==match.plan.summary.total){
      match.previousTotal=earlier.total
    }
    display(match);points(attractions)
    return true
  }
  const visit=useEffectEvent(()=>{
    fail('');reportFailure(null);expand(false)
    const controller=new AbortController()
    const signal=controller.signal
    if(!['home','plan','explore','city','login','register','trips','trip','admin','inspiration','how','about','sources','privacy'].includes(section)
       ||(['trip','city'].includes(section)&&! /^-?\d+$/.test(id||''))){go('home');return}
    if(['trips','trip','admin'].includes(section)&&!user){resume(page);go('login');return}
    if(catalog==='loading'&&['city','explore'].includes(section))return
    if(['explore','city'].includes(section)&&(p.startDate<today||!p.startDate||!p.departure.trim()||!(p.days>=1&&p.days<=14)||!(p.travellers>=1)||!(p.budget>0))){
      go('plan');return
    }
    if(section==='explore'&&search===p&&matches.length&&!search.destinationId)return
    if(section==='explore') run(async()=>{
      results([])
      const query=p.destinationId!=null?{...p,destinationId:null}:p
      let data
      if(catalog!=='ready'){
        const selected=resolveCity(query.destinationId,cities)
        if(query.destinationId&&!selected)throw Error('Reconnect to find your saved destination or choose Anywhere.')
        data=previews(query,selected)
      }
      else try{data=await api('/recommendations','POST',payload(query),signal)}
      catch(e){
        if(!e.unavailable)throw e
        data=previews(query,resolveCity(query.destinationId,cities))
        if(!data.length)throw e
      }
      if(signal.aborted)return
      if(!data.length)throw Error('No destinations available. Try another destination or reconnect.')
      remember(query)
      results(data)
    },e=>{if(!signal.aborted)reportFailure(e)})
    if(section==='city') {
      display(null);points([])
      const data={...p,destinationId:Number(id)}
      if(planning){set(data);if(!editId)storeDraft(user,data,2)}
      run(()=>showCity(data,Number(id),signal),e=>{if(!signal.aborted)reportFailure(e)})
    }
    if(section==='trips')run(async()=>{
      const loaded=await api('/trips','GET',null,signal)
      if(!signal.aborted)list(loaded)
    })
    if(section==='trip')run(async()=>{
      const loaded=await api('/trips/'+Number(id),'GET',null,signal)
      if(!signal.aborted)setTrip(loaded)
    })
    return ()=>{current.current++;controller.abort()}
  })
  useEffect(()=>{
    let disposed=false,cleanup
    queueMicrotask(()=>{if(!disposed)cleanup=visit()})
    return ()=>{disposed=true;cleanup?.()}
  },[page,revision])
  function edit(t){
    editing(t.id);set(t.preferences);go('plan')
  }
  function auth(e){
    e.preventDefault()
    if(busy)return
    const {firstName,lastName,email,password,confirmation}=Object.fromEntries(new FormData(e.currentTarget))
    run(async()=>{
      if(section==='register'){
        if(password!==confirmation)throw Error('Passwords must match')
        await api('/auth/register','POST',{firstName,lastName,email,password})
      }
      const data=await api('/auth/login','POST',{email,password})
      session(data.token);login(data.user);member.current=data.user
      markPlace(false)
      const favorite=pendingSave.current
      pendingSave.current=null
      const guest=currentDraft(null)
      if(guest)storeDraft(data.user,guest.p,guest.step)
      else if(currentDraft(data.user)&&!pending)set(currentDraft(data.user).p)
      storeDraft(null,null)
      const retry=deferred.current
      deferred.current=null
      if(retry&&retry.owner===data.user.email&&pending&&retry.method!=='GET'&&/^\/(trips|saved)(?:\/|$)/.test(retry.path)){
        const updated=await api(retry.path,retry.method,retry.body)
        if(updated?.plan){setTrip(updated);editing(null);go('trip/'+updated.id)}
        else go(pending)
      }else if(review&&pending?.startsWith('city/')){
        let t
        try{t=await api('/trips/schedule','POST',scheduleRequest({...p,destinationId:Number(review)},detail.plan))}
        catch{go(pending);returnToReview(null);library(await api('/saved'));return}
        storeDraft(data.user,null);returnToReview(null);openSaved(t)
      }else go(pending||'trips')
      resume('')
      if(favorite)library(await api('/saved/'+favorite.kind+'/'+favorite.key+'?add=true','PUT'))
      else library(await api('/saved'))
    })
  }
  function save(){
    if(detail?.local||Number(id)<=0)return
    if(busy)return
    if(editId&&!confirm('Replace your saved itinerary with the new plan?'))return
    if(detail.plan.summary.remaining<0&&!confirm('This estimate exceeds your budget. Save anyway?'))return
    if(!user){if(planning)keepSession('tw:schedule',scheduleRequest(p,detail.plan));returnToReview(id);resume(page);go('login');return}
    run(async()=>{
      const data={...p,destinationId:Number(id)}
      const url=editId?'/trips/'+editId:'/trips'
      const t=await api(planning?url+'/schedule':url,editId?'PUT':'POST',planning?scheduleRequest(data,detail.plan):payload(data))
      storeDraft(user,null);storeDraft(null,null);editing(null);returnToReview(null);openSaved(t)
    })
  }
  function openSaved(t){
    const tab=loadSession('tw:dashboard:'+t.destination.id+':preview','Transport')
    keepSession('tw:dashboard:'+t.destination.id+':'+t.id,tab)
    keepSession('tw:schedule',null)
    setTrip(t);go('trip/'+t.id)
  }
  function startCity(key,from){
    keepSession('tw:dashboard:'+key+':preview','Transport')
    keepSession('tw:return:'+key,from)
    go('city/'+key+'/plan')
  }
  function generate(){
    keepSession('tw:explore',null);keepSession('tw:position',null)
    if(p.destinationId)startCity(p.destinationId,home?'home':'plan')
    else go('explore/plan')
  }
  const form={p,set,cities,categories,submit:generate}
  function currency(code){
    const next=convert(p,code,provider?.rates)
    if(validPlan(next)&&!editId&&hasChanges(next,initial,provider?.rates))storeDraft(user,next,1)
    if(planning&&section==='city'&&detail&&!detail.local){
      run(async()=>{
        const request=scheduleRequest(next,detail.plan)
        const plan=await api('/trips/preview','POST',request)
        set(next);display({...detail,previousTotal:null,plan});keepSession('tw:schedule',request)
      })
      return
    }
    if(['explore','city'].includes(section)){
      if(!validPlan(next))return fail('Converted amount exceeds the supported range.')
      discover(next)
    }else set(next)
  }
  function rename(t){
    const title=prompt('Trip name (up to 80 characters)',t.title||t.destination.name)?.trim()
    if(!title)return
    if(title.length>80)return fail('Use up to 80 characters for the trip name.')
    run(async()=>{
      const updated=await api('/trips/'+t.id+'/title','PUT',{title})
      list(old=>old.map(item=>item.id===t.id?updated:item))
    })
  }
  const register=section==='register'
  const home=section==='home'
  const newPlan=()=>{keepSession('tw:schedule',null);restart(k=>k+1);editing(null);set(convert(initial,p.currency,provider?.rates))}
  function leaveEditor(){
    editing(null)
    expand(false)
  }
  const planHere=(city,direct=false)=>{
    editing(null);set({...p,destinationId:city.id})
    if(direct)startCity(city.id,page||'home')
    else go('plan')
  }
  const retry=()=>{results([]);run(reload)}
  function discover(data){
    results([]);set(data);refresh(i=>i+1)
    if(validPlan(data)&&!editId&&hasChanges(data,initial,provider?.rates))storeDraft(user,data,2)
  }
  return <Workspace.Provider value={{saved,toggle,user,provider,cities,preferences:p,planHere,retry,discover,busy,catalog}}>
    <a className="skip" href="#content" onClick={e=>{e.preventDefault();document.getElementById('content').focus()}}>Skip to content</a>
    <header><nav aria-label="Main navigation" onKeyDown={e=>{
      if(menu&&e.key==='Escape'){expand(false);e.currentTarget.querySelector('.mobile').focus()}
    }}>
      <a className="logo" href="#home" onClick={leaveEditor}><img src="/compass.svg" width="36" alt=""/>TripWise</a>
      <ThemeToggle className="themeMobile"/>
      <button className="chip mobile" aria-controls="navigation" aria-expanded={menu} onClick={()=>expand(!menu)}>{menu?'Close':'Menu'}</button>
      <div id="navigation" className={'navlinks '+(menu?'open':'')}>
        <a aria-current={!planning&&['city','explore'].includes(section)?'page':undefined} href="#explore" onClick={leaveEditor}>Explore</a>
        <a aria-current={planning?'page':undefined} href="#plan" onClick={()=>{expand(false)}}>Plan a trip</a>
        <a aria-current={section==='inspiration'?'page':undefined} href="#inspiration">Inspiration</a>
        <a aria-current={['trip','trips'].includes(section)?'page':undefined} href="#trips">My trips</a>
        {user?.role==='ADMIN'&&<a href="#admin">Admin</a>}
        <select aria-label="Planning currency" title="Planning amounts convert using published or dated offline rates. Saved trips keep their currency." value={section==='trip'&&trip?trip.preferences.currency:p.currency}
          disabled={busy||section==='trip'} onChange={e=>currency(e.target.value)}>{currencies.map(c=><option key={c}>{c}</option>)}</select>
        {user?<details className="profile"><summary>{user.name}</summary><section className="panel">
          {user.email}<a aria-current={section==='trips'?'page':undefined} href="#trips">Saved places</a>
          <button onClick={()=>run(async()=>{try{await api('/auth/logout','POST')}finally{clear();go('home')}})}>Log out</button></section></details>:
          <><a href="#login" onClick={()=>{if(!['register','login'].includes(section))resume(planning||section==='city'?page:'')}}>Sign in</a><a className="button" href="#register" onClick={()=>{if(!['register','login'].includes(section))resume(planning||section==='city'?page:'')}}>Register</a></>}
      </div>
      <ThemeToggle className="themeDesktop"/>
    </nav></header>
    {busy&&<div className="loading" role="status">{section==='city'||section==='explore'?'Building your trip…':section==='login'||register?'Signing in…':'Loading…'}</div>}
    {error&&!register&&section!=='login'&&<div role="alert" className="warn notice">{error} <button className="chip" onClick={()=>fail('')}>Dismiss</button></div>}
    <main id="content" tabIndex={-1} aria-busy={busy} key={section==='inspiration'?section:page}>
    {['how','about','sources','privacy'].includes(section)&&<Information section={section} provider={provider} user={user} deleted={()=>{clear();go('home')}} onStatus={status}/>}
    {(busy||catalog==='loading')&&section==='city'&&!detail&&<Skeletons count={2}/>}
    {busy&&['trip','trips'].includes(section)&&!trip&&<div className="skeleton" aria-hidden="true"/>}
    {section==='inspiration'&&<>{catalog!=='ready'&&catalog!=='loading'&&<LocalNote/>}<Collections cities={cities} topic={id} full/></>}
    {home&&<>
      <div className="hero">
        <h1>Where will you <br/><em>go next?</em></h1>
        <p>Discover destinations, plan your itinerary and travel within your budget.</p>
      </div>
      <Form {...form} quick/>
      <div className="actions">{draft&&hasChanges(draft.p,initial,provider?.rates)&&hasChanges(p,initial,provider?.rates)&&<button className="chip" onClick={restore}>Continue draft</button>}</div>
      {catalog==='offline'&&<LocalNote/>}
      {catalog==='empty'&&<LocalNote>The database is empty. Showing the editorial collection.</LocalNote>}
      <Collections cities={cities}/><Steps/>
    </>}
    {section==='plan'&&<><Progress step={1}/><h1>{editId?'Revise your trip':'Trip details'}</h1><Form key={wizardKey} {...form} edit={editId}/></>}
    {failure&&['explore','city'].includes(section)&&(failure.unavailable?<LocalNote>{failure.message}</LocalNote>:
      <section className="panel" role="alert">
        <h2>{failure.validation?'Check your trip details':'We couldn’t load this trip'}</h2>
        <p>{failure.message}</p>
        <div className="actions"><a className="button" href="#plan">Edit trip details</a>
          {!failure.validation&&<button className="chip" onClick={()=>refresh(i=>i+1)}>Try again</button>}</div>
      </section>)}
    {section==='explore'&&!failure&&(!matches.length||catalog==='loading'?<Skeletons/>:<Explore intent={id} key={page+revision} matches={matches} p={search} open={key=>id==='stays'||id==='transport'?go('city/'+key+(id==='stays'?'/stays':'')):startCity(key,page)}/>)}
    {section==='city'&&detail?.destination.id===Number(id)&&(page.endsWith('/plan')&&!detail.local?
      <Itinerary key={page} previousTotal={detail.previousTotal} back={'#'+loadSession('tw:return:'+id,'plan')} run={run} setTrip={next=>{
        set(next.preferences);display({...detail,previousTotal:null,plan:next.plan})
        storeDraft(user,next.preferences,2)
        keepSession('tw:schedule',scheduleRequest(next.preferences,next.plan))
      }} trip={{destination:detail.destination,preferences:p,plan:detail.plan}} save={save} updating={editId} busy={busy}
        edit={()=>{set({...p,destinationId:Number(id)});go('plan')}}/>:
      <Details p={p} match={detail} sights={sights} save={save} edit={editId}
      stayFirst={page.endsWith('/stays')} review={review===id} adjust={()=>{set({...p,destinationId:Number(id)});go('plan')}}
      choose={(key,value)=>run(async()=>{const data={...p,[key]:value};if(await showCity(data,Number(id))){set(data);return true}})}/>)}

    {(register||section==='login')&&<div className="authScene"><aside><h2>Your trips, all in one place.</h2></aside><form key={page} className="panel auth" onSubmit={auth}>
      <h2>{register?'Create your account':'Welcome back'}</h2>
      {(savingPlace||review)&&<p>Sign in to continue. Your selections are ready.</p>}
      {register&&<><label>First name<input name="firstName" autoComplete="given-name" required maxLength="60"/></label><label>Last name<input name="lastName" autoComplete="family-name" required maxLength="60"/></label></>}
      <label>Email<input name="email" required type="email" maxLength={200} autoComplete={register?'email':'username'}/></label>
      <Password register={register}/>
      {error&&<p className="warn" role="alert">{error}</p>}
      <button disabled={busy}>{busy?'Please wait…':register?'Create account':'Sign in'}</button>
      <a href={register?'#login':'#register'}>{register?'Already registered? Sign in':'Create an account'}</a>
    </form></div>}
    {section==='trips'&&user&&<>
      <div className="line tripsTitle"><h1>My trips</h1>
      <a aria-current={section==='plan'?'page':undefined} href="#plan" className="button" onClick={newPlan}>+ Plan a trip</a></div>
      <div className="tripTabs">{['Trips','Drafts','Saved places'].map(name=><button className="chip" key={name} aria-pressed={tab===name} onClick={()=>chooseTab(name)}>{name}</button>)}</div>
      {tab==='Drafts'&&(draft?<button onClick={restore}>Continue draft from {draft.p.departure} · {dateRange(draft.p)}</button>:<p>No unfinished trip in this tab. <a href="#plan">Start planning</a></p>)}
      {tab==='Trips'&&<>
      {trips.length>0&&<div className="fields"><label>Search my trips<input value={query} onChange={e=>filter(e.target.value)} placeholder="City, country or style"/></label>
        <label>Travel dates<select value={period} onChange={e=>choosePeriod(e.target.value)}><option>All</option><option>Upcoming or active</option><option>Past</option></select></label></div>}
      {!!trips.length&&!visible.length&&<p>No saved trips match these filters.</p>}
      {!trips.length&&!busy&&<div className="emptyTrips"><h2>Where to first?</h2><p>Your saved itineraries will appear here.</p><a href="#inspiration">Browse ideas →</a></div>}
      <div className="grid savedGrid">{visible.map(t=><article key={t.id}><Photo city={t.destination}/><section>
        <small>{findTrips([t],'','Past',today).length>0?'Previous':'Upcoming or active'} · {dateRange(t.preferences)}</small>
        <h2><a href={'#trip/'+t.id}>{t.title||t.destination.name} ↗</a></h2>
        <p>{t.title&&t.destination.name+' · '}{travellers(t.preferences.travellers)} · {t.preferences.style!=='Any'&&t.preferences.style+' · '}Est. {money(t.plan.summary.total,t.preferences.currency)}</p>
        <button className="chip" onClick={()=>edit(t)}>Edit</button>
        <button className="chip" disabled={busy} onClick={()=>rename(t)}>Rename</button>
        <button className="chip" disabled={busy} onClick={()=>run(async()=>{const copy=await api('/trips/'+t.id+'/duplicate','POST');list([...trips,copy])})}>Duplicate</button>
        <button className="chip" disabled={busy} onClick={()=>confirm('Delete this trip?')&&run(async()=>{await api('/trips/'+t.id,'DELETE');list(trips.filter(v=>v.id!==t.id))})}>Delete</button>
      </section></article>)}</div>
      </>}
      {tab==='Saved places'&&<>
      {!saved.cities.length&&!saved.sights.length&&<p>Use the heart on any destination or attraction to keep it here.</p>}
      <div className="grid">{saved.cities.map(d=><article key={d.id}><Photo city={d}/><section><h3><a href={'#city/'+d.id}>{d.name} ↗</a></h3>
        <Save place={d}/><button onClick={()=>{editing(null);set({...p,destinationId:d.id});go('plan')}}>Plan here</button></section></article>)}</div>
      {saved.sights.map(a=><div className="line" key={a.id}><a href={'#city/'+a.destinationId}>{a.name}</a><Save place={a} kind="sights"/></div>)}
      </>}
    </>}
    {section==='trip'&&user&&trip?.id===Number(id)&&<Itinerary key={id} {...{trip,run,setTrip,edit,busy}}/>}
    {section==='admin'&&user&&(user.role==='ADMIN'?<Suspense fallback={<p>Loading admin…</p>}><Admin {...{cities,categories,reload,run}}/></Suspense>:<p>Administrator access required.</p>)}
    </main>
    <Footer currency={p.currency}/>
  </Workspace.Provider>
}
