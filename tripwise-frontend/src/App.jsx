import {useEffect,useEffectEvent,useCallback,useState,useRef} from 'react'
import {api,initial,session,money} from './api'
import {Form,Photo} from './Controls'
import Footer,{Information} from './Footer'
import Explore,{Details} from './Explore'
import Itinerary from './Itinerary'
import {lazy,Suspense} from 'react'
import {Password,Save} from './Workspace'
import {currencies,readDraft,storeDraft,findTrips} from './travel'
import {Workspace} from './context'
import {LocalNote,Skeletons} from './Visuals'
import {editorial,localOptions,cleanOptions,availablePreferences,resolveCity,preview,previews,payload} from './catalog'
import Collections,{Steps} from './Collections'
const Admin=lazy(()=>import('./Admin'))

const route=()=>location.hash.slice(1)||'home'
const go=page=>{location.hash=page}
function defaults(categories) {
  const interests=initial.interests.filter(i=>categories.interests.includes(i))
  return {...initial,interests:interests.length?interests:categories.interests.slice(0,1)}
}
export default function App() {
  const [page,navigate]=useState(route),[user,login]=useState(null),[pending,resume]=useState('')
  const [p,set]=useState(initial),[editId,editing]=useState(null)
  const [cities,setCities]=useState(editorial),[categories,setCategories]=useState(localOptions)
  const [catalog,state]=useState('loading'),[revision,refresh]=useState(0)
  const [matches,results]=useState([]),[detail,display]=useState(null),[sights,points]=useState([])
  const [search,remember]=useState(initial)
  const [trips,list]=useState([]),[trip,setTrip]=useState(null)
  const [waiting,count]=useState(0),[error,fail]=useState('')
  const current=useRef(0),pendingSave=useRef(null),member=useRef(null)
  const busy=waiting>0
  const [saved,library]=useState({cities:[],sights:[]})
  const [provider,status]=useState(null),[menu,expand]=useState(false)
  const [query,filter]=useState(''),[period,choosePeriod]=useState('All')
  const [startStep,begin]=useState(1)
  const [review,returnToReview]=useState(null)
  const [wizardKey,restart]=useState(0)
  const draft=readDraft(user)
  const [today]=useState(()=>new Date().toISOString().slice(0,10))
  const visible=findTrips(trips,query,period)
  function toggle(kind,key,add){
    if(!user){pendingSave.current={kind,key};resume(page);go('login');return}
    run(async()=>library(await api('/saved/'+kind+'/'+key+'?add='+add,'PUT')))
  }
  function restore(){
    set({...draft.p,destinationId:resolveCity(draft.p.destinationId,cities)?.id??draft.p.destinationId});begin(draft.p.interests.length?Math.min(draft.step,5):3);editing(null);restart(k=>k+1);go('plan')
  }
  const [section,id]=page.split('/')
  const run=useCallback(async fn=>{
    count(n=>n+1);fail('')
    try {return await fn()} catch(e){if(e.name!=='AbortError')fail(e.message)} finally{count(n=>n-1)}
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
    storeDraft(member.current,null);member.current=null;pendingSave.current=null;library({cities:[],sights:[]});set(initial);begin(1)
    session('');login(null);list([]);setTrip(null);editing(null);resume('')
  }
  useEffect(()=>{
    const update=()=>{
      const next=route()
      if(!['login','register'].includes(next)&&!next.startsWith('city/'))returnToReview(null)
      if(!['login','register'].includes(next)){pendingSave.current=null;resume('')}
      navigate(next);window.scrollTo(0,0)
    }
    const expired=()=>{clear();go('login')}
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
      if(local.id>0&&catalog==='ready'&&!matches.some(m=>m.local)){go('city/'+local.id+(page.endsWith('/stays')?'/stays':''));return false}
      if(local.id>0){const d=resolveCity(cityId,editorial);display(preview(d,data));points(d.sights);return true}
      display(preview(local,data));points(local.sights);return true
    }
    const [recommendations,attractions]=await Promise.all([
      api('/recommendations','POST',payload({...data,destinationId:cityId}),signal),api('/attractions?destinationId='+cityId,'GET',null,signal)])
    if(request!==current.current||signal?.aborted)return false
    if(!recommendations?.length)throw Error("No plan returned for this destination. Adjust your preferences.")
    display(recommendations[0]);points(attractions)
    return true
  }
  const visit=useEffectEvent(()=>{
    fail('');expand(false)
    const controller=new AbortController()
    const signal=controller.signal
    if(!['home','plan','explore','city','login','register','trips','trip','admin','inspiration','how','about','sources','privacy'].includes(section)
       ||(['trip','city'].includes(section)&&! /^-?\d+$/.test(id||''))){go('home');return}
    if(['trips','trip','admin'].includes(section)&&!user){resume(page);go('login');return}
    if(catalog==='loading'&&['city','explore'].includes(section))return
    if(['explore','city'].includes(section)&&(!p.startDate||!p.departure.trim()||!p.interests.length||!(p.days>=1&&p.days<=14)||!(p.travellers>=1)||!(p.budget>0))){
      begin(!p.interests.length?3:1);go('plan');return
    }
    if(section==='explore') run(async()=>{
      results([])
      let data
      if(catalog!=='ready'){
        const selected=resolveCity(p.destinationId,cities)
        if(p.destinationId&&!selected)throw Error('Reconnect to find your saved destination or choose Anywhere.')
        data=previews(p,selected)
      }
      else try{data=await api('/recommendations','POST',payload(p),signal)}
      catch(e){
        if(!e.unavailable)throw e
        data=previews(p,resolveCity(p.destinationId,cities))
        if(!data.length)throw e
      }
      if(signal.aborted)return
      remember(p)
      results(data)
    })
    if(section==='city') {
      display(null);points([])
      run(()=>showCity(p,Number(id),signal))
    }
    if(section==='trips') run(async()=>list(await api('/trips','GET',null,signal)))
    if(section==='trip') run(async()=>setTrip(await api('/trips/'+Number(id),'GET',null,signal)))
    return ()=>{current.current++;controller.abort()}
  })
  useEffect(()=>{
    let disposed=false,cleanup
    queueMicrotask(()=>{if(!disposed)cleanup=visit()})
    return ()=>{disposed=true;cleanup?.()}
  },[page,revision])
  function edit(t){
    begin(1);editing(t.id);set(t.preferences);go('plan')
  }
  function auth(e){
    e.preventDefault()
    const {firstName,lastName,email,password,confirmation}=Object.fromEntries(new FormData(e.currentTarget))
    run(async()=>{
      if(section==='register'){
        if(password!==confirmation)throw Error('Passwords must match')
        await api('/auth/register','POST',{firstName,lastName,email,password})
      }
      const data=await api('/auth/login','POST',{email,password})
      session(data.token);login(data.user);member.current=data.user
      const favorite=pendingSave.current
      pendingSave.current=null
      go(pending||'trips');resume('')
      if(favorite)library(await api('/saved/'+favorite.kind+'/'+favorite.key+'?add=true','PUT'))
      else library(await api('/saved'))
    })
  }
  function save(){
    if(detail?.local||Number(id)<=0)return
    if(!user){returnToReview(id);resume(page);go('login');return}
    if(editId&&!confirm('Replace your saved itinerary with the new plan?'))return
    if(detail.plan.summary.remaining<0&&!confirm('This estimate exceeds your budget. Save anyway?'))return
    run(async()=>{
      const t=await api(editId?'/trips/'+editId:'/trips',editId?'PUT':'POST',payload({...p,destinationId:Number(id)}))
      storeDraft(user,null);storeDraft(null,null);begin(1);editing(null);returnToReview(null);setTrip(t);go('trip/'+t.id)
    })
  }
  const form={p,set,cities,categories,startStep,submit:()=>go('explore')}
  const register=section==='register'
  const home=section==='home'
  const newPlan=()=>{restart(k=>k+1);begin(1);editing(null);set({...defaults(categories),currency:p.currency})}
  const planHere=city=>{editing(null);begin(1);set({...p,destinationId:city.id});go('plan')}
  const retry=()=>{results([]);run(reload)}
  const discover=data=>{results([]);set(data);refresh(i=>i+1)}
  return <Workspace.Provider value={{saved,toggle,user,provider,cities,preferences:p,planHere,retry,discover,busy,catalog}}>
    <header><nav aria-label="Main navigation">
      <a className="logo" href="#home" onClick={newPlan}><img src="/compass.svg" width="36" alt=""/>TripWise</a>
      <button className="chip mobile" aria-expanded={menu} onClick={()=>expand(!menu)}>Menu</button>
      <div className={'navlinks '+(menu?'open':'')}>
        <a aria-current={section==='explore'?'page':undefined} href="#explore" onClick={()=>{if(section!=='explore')newPlan()}}>Explore</a>
        <a aria-current={section==='plan'?'page':undefined} href="#plan" onClick={()=>{if(section!=='plan')newPlan();expand(false)}}>Plan a trip</a>
        <a aria-current={section==='inspiration'?'page':undefined} href="#inspiration">Inspiration</a>
        <a aria-current={section==='trips'?'page':undefined} href="#trips">My trips</a>
        {user?.role==='ADMIN'&&<a href="#admin">Admin</a>}
        {['home','plan'].includes(section)&&<select aria-label="Budget currency" title="Changes units. Review entered amounts." value={p.currency}
          onChange={e=>set({...p,currency:e.target.value})}>{currencies.map(c=><option key={c}>{c}</option>)}</select>}
        {user?<details className="profile"><summary>{user.name}</summary><section className="panel">
          {user.email}<a aria-current={section==='trips'?'page':undefined} href="#trips">Saved places</a>
          <button onClick={()=>run(async()=>{try{await api('/auth/logout','POST')}finally{clear();go('home')}})}>Log out</button></section></details>:
          <><a href="#login" onClick={()=>resume(section==='city'?page:'')}>Sign in</a><a className="button" href="#register" onClick={()=>resume(section==='city'?page:'')}>Register</a></>}
      </div>
    </nav></header>
    {busy&&<div className="loading" role="status">Loading…</div>}
    {error&&<div role="alert" className="warn notice">{error} <button className="chip" onClick={()=>fail('')}>Dismiss</button></div>}
    <main aria-busy={busy} key={page}>
    {['how','about','sources','privacy'].includes(section)&&<Information section={section} provider={provider}/>}
    {(busy||catalog==='loading')&&section==='city'&&!detail&&<Skeletons count={2}/>}
    {busy&&['trip','trips'].includes(section)&&!trip&&<div className="skeleton" aria-hidden="true"/>}
    {section==='inspiration'&&<>{catalog!=='ready'&&catalog!=='loading'&&<LocalNote/>}<Collections cities={cities} topic={id} full/></>}
    {home&&<>
      <div className="hero"><span className="tag">Plan your next escape</span>
        <h1>Your next adventure<br/><em>starts here.</em></h1>
        <p>Discover where to go, compare how to get there and plan every detail within your budget.</p>
      </div>
      <Form {...form} quick/>
      <div className="actions"><a aria-current={section==='plan'?'page':undefined} href="#plan">Advanced planner →</a>{draft&&<button className="chip" onClick={restore}>Continue draft</button>}</div>
      {catalog==='offline'&&<LocalNote/>}
      {catalog==='empty'&&<LocalNote>The database is empty. Showing the editorial collection.</LocalNote>}
      <Collections cities={cities}/><Steps/>
    </>}
    {section==='plan'&&<><h1>{editId?'Revise your trip':'Your next trip'}</h1><Form key={wizardKey} {...form} edit={editId}/></>}
    {section==='explore'&&((busy&&!matches.length)||catalog==='loading'?<Skeletons/>:error?<LocalNote>{error}</LocalNote>:<Explore intent={id} key={revision} matches={matches} p={search} open={key=>go('city/'+key+(id==='stays'?'/stays':''))}/>)}
    {section==='city'&&detail?.destination.id===Number(id)&&<Details p={p} match={detail} sights={sights} save={save} edit={editId}
      stayFirst={page.endsWith('/stays')} review={review===id} adjust={()=>{begin(1);set({...p,destinationId:Number(id)});go('plan')}}
      choose={(key,value)=>run(async()=>{const data={...p,[key]:value};if(await showCity(data,Number(id))){set(data);return true}})}/>}
    {section==='city'&&error&&!detail&&<LocalNote>Destination unavailable</LocalNote>}
    {(register||section==='login')&&<div className="authScene"><aside><h2>Keep your next adventure close.</h2></aside><form key={page} className="panel auth" onSubmit={auth}>
      <span className="tag">TripWise account</span><h2>{register?'Create your account':'Welcome back'}</h2>
      {pending&&<p>Sign in to continue. Your selections are ready.</p>}
      {register&&<><label>First name<input name="firstName" required maxLength="60"/></label><label>Last name<input name="lastName" required maxLength="60"/></label></>}
      <label>Email<input name="email" required type="email" autoComplete="email"/></label>
      <Password register={register}/>
      <button disabled={busy}>{register?'Create account':'Sign in'}</button>
      <a href={register?'#login':'#register'}>{register?'Already registered? Sign in':'Create an account'}</a>
    </form></div>}
    {section==='trips'&&user&&<>
      <span className="tag">{user.name} · {user.email}</span><h1>My trips</h1>
      <a aria-current={section==='plan'?'page':undefined} href="#plan" className="button" onClick={newPlan}>+ Plan a trip</a>
      {draft&&<button className="chip" onClick={restore}>Continue draft from {draft.p.departure}</button>}
      <div className="fields"><label>Search my trips<input value={query} onChange={e=>filter(e.target.value)} placeholder="City, country or style"/></label>
        <label>Travel dates<select value={period} onChange={e=>choosePeriod(e.target.value)}><option>All</option><option>Upcoming or active</option><option>Past</option></select></label></div>
      {!!trips.length&&!visible.length&&<p>No saved trips match these filters.</p>}
      {!trips.length&&!busy&&<p>Save a destination to see your first itinerary here.</p>}
      <div className="grid">{visible.map(t=><article key={t.id}><Photo city={t.destination}/><section>
        <small>{findTrips([t],'','Past',today).length>0?'Previous':'Upcoming or active'} · {t.preferences.startDate}</small>
        <h2><a href={'#trip/'+t.id}>{t.destination.name} ↗</a></h2>
        <p>{t.preferences.days} days · {t.preferences.style} · {money(t.plan.summary.total,t.preferences.currency)}</p>
        <button className="chip" onClick={()=>edit(t)}>Edit</button>
        <button className="chip" onClick={()=>run(async()=>{const copy=await api('/trips/'+t.id+'/duplicate','POST');list([...trips,copy])})}>Duplicate</button>
        <button className="chip" onClick={()=>confirm('Delete this trip?')&&run(async()=>{await api('/trips/'+t.id,'DELETE');list(trips.filter(v=>v.id!==t.id))})}>Delete</button>
      </section></article>)}</div>
      <h2>Saved places</h2>
      {!saved.cities.length&&!saved.sights.length&&<p>Use the heart on any destination or attraction to keep it here.</p>}
      <div className="grid">{saved.cities.map(d=><article key={d.id}><Photo city={d}/><section><h3><a href={'#city/'+d.id}>{d.name} ↗</a></h3>
        <Save place={d}/><button onClick={()=>{begin(1);editing(null);set({...defaults(categories),destinationId:d.id});go('plan')}}>Plan here</button></section></article>)}</div>
      {saved.sights.map(a=><div className="line" key={a.id}><a href={'#city/'+a.destinationId}>{a.name}</a><Save place={a} kind="sights"/></div>)}
    </>}
    {section==='trip'&&user&&trip?.id===Number(id)&&<Itinerary key={id} {...{trip,run,setTrip,edit}}/>}
    {section==='admin'&&user&&(user.role==='ADMIN'?<Suspense fallback={<p>Loading admin…</p>}><Admin {...{cities,categories,reload,run}}/></Suspense>:<p>Administrator access required.</p>)}
    </main>
    <Footer currency={p.currency}/>
  </Workspace.Provider>
}
