import {Steps} from './Collections'
import {useEffect,useState} from 'react'
import {api} from './api'

function Privacy({user,deleted}){
  const [pending,wait]=useState(false),[error,fail]=useState('')
  async function remove(event){
    event.preventDefault()
    const form=event.currentTarget
    const password=new FormData(form).get('password')
    form.reset()
    wait(true)
    fail('')
    try{
      await api('/auth/me','DELETE',{password})
      deleted()
    }catch(e){if(e.name!=='AbortError')fail(e.message)}
    finally{wait(false)}
  }
  return <section className="reading trust">
    <small>YOUR ACCOUNT</small><h1>Privacy information</h1>
    <p>You can plan as a guest. Sign in to keep trips, checklists and favourites between visits.</p>
    <article><h2>On this device</h2>
      <p>Your theme stays in browser storage. Drafts, recent searches and itinerary changes use this tab’s session storage. Sign-in tokens stay in memory for up to one hour. Signing out invalidates sessions across devices when the server receives your request.</p>
      <p>On shared devices, sign out and clear site data when finished. Other tabs can keep their own drafts.</p></article>
    <article><h2>On the server</h2>
      <p>We store your name, email, password hash, role and session version for sign-in and access control. The database holds saved plans, including dates, departure, group size, budgets and preferences. Local development uses an H2 file. Hosted installations can use PostgreSQL.</p>
      <p>Administrators can see account names, emails and roles. The server counts requests by network address in memory to limit abuse. Public planning requests also send your trip details to the server.</p></article>
    <article><h2>When you explore</h2>
      <p>Unsplash, Wikimedia and OpenStreetMap can receive your IP address and the images or map areas you view. When connected, the server sends destination coordinates to Open-Meteo for weather, worldwide place searches to its geocoder and route coordinates to the configured OSRM service. The FOSSGIS route button sends your stops to routing.openstreetmap.de, which logs requests. Frankfurter receives currency codes.</p>
      <p>Optional timetable searches send cities and dates to transport.opendata.ch. Duffel test searches send airport codes, dates and passenger counts. Provider results and queries may be cached in server memory. External booking and directions links can include your route, dates, currency and party size. The provider’s privacy policy applies when you follow a link.</p>
      <a href="#sources">Review data sources →</a></article>
    <article><h2>Manage your data</h2>
      <p>Remove individual trips and favourites in <a href="#trips">My trips</a>. Account deletion permanently removes your profile, saved trips, checklists and favourites from the active database. It cannot remove separate backups, browser data on other devices or records held by external sites.</p>
      {!user?<a href="#login">Sign in to manage your account</a>:user.role==='USER'?
        <details><summary>Delete account and personal data</summary>
          <form onSubmit={remove}>
            <label>Current password<input type="password" name="password" autoComplete="current-password" required maxLength={72}/></label>
            <label><input type="checkbox" required/> Permanently delete {user.email} and all saved plans</label>
            {error&&<p role="alert">{error}</p>}
            <button className="erase" disabled={pending}>{pending?'Deleting…':'Permanently delete my account'}</button>
          </form>
        </details>:<p>Administrator accounts are managed by the server operator.</p>}
    </article>
  </section>
}
const services=[
  ['currency','Frankfurter','Reference rates per euro'],
  ['weather','Open-Meteo','Current conditions and seven-day forecast'],
  ['geography','GeoNames via Open-Meteo','Worldwide departure search'],
  ['routing','OSRM','Walking and driving routes'],
  ['flights','Skyscanner & Duffel','External flights and optional test searches'],
  ['accommodation','Booking.com & Airbnb','Check rooms for your dates'],
  ['ground','FlixBus & Trainline','Compare fares on provider sites'],
  ['timetable','transport.opendata.ch','Swiss timetable and cross-border connections']
]
function Sources({provider,onStatus}){
  const [loading,set]=useState(true),[attempt,retry]=useState(0)
  useEffect(()=>{
    const controller=new AbortController()
    api('/providers','GET',null,controller.signal).then(data=>{if(!controller.signal.aborted)onStatus(data)})
      .catch(()=>{if(!controller.signal.aborted)onStatus(null)})
      .finally(()=>{if(!controller.signal.aborted)set(false)})
    return ()=>controller.abort()
  },[attempt,onStatus])
  return <>
    <div className="line"><h2>Service status</h2><button className="chip" disabled={loading} onClick={()=>{set(true);retry(attempt+1)}}>{loading?'Checking…':'Refresh status'}</button></div>
    {!provider&&!loading&&<p role="status">Service status unavailable. Check your connection and retry.</p>}
    {provider&&<><div className="serviceGrid">{services.map(([key,name,use])=>{
      const check=provider.checks?.[key]
      const mode=key==='currency'?(provider.ratesEnabled?'Hourly refresh':'Offline snapshot'):provider.services[key]
      return <article key={key}>
        <small>{key.toUpperCase()}</small><h3>{name}</h3><p>{use}</p>
        <b>{check?(check.available?'Last request succeeded':'Last request failed'):mode||'On request'}</b>
        {check?.fetched&&<small>Last response · {new Date(check.fetched).toLocaleString()}</small>}
        {check&&!check.available&&<small>Checked · {new Date(check.checked).toLocaleString()}</small>}
      </article>
    })}</div>
    <h2>Rates per EUR</h2>{Object.entries(provider.rates).map(([code,r])=><div className="line" key={code}><b>{code} · {r.value}</b><small>{r.source} {r.date}</small></div>)}</>}
  </>
}
export function Information({section,provider,user,deleted,onStatus}){
  if(section==='how')return <Steps/>
  if(section==='privacy')return <Privacy {...{user,deleted}}/>
  if(section==='sources')return <section className="reading trust"><small>PLANNING GUIDE</small><h1>Sources &amp; estimates</h1>
    <p>Prices are group estimates or amounts you enter. Published samples may cover different dates. No live room availability or ticket prices are confirmed here. Check the provider before you book.</p>
    <Sources {...{provider,onStatus}}/>
    <h2>How to read a plan</h2>
    <p>Our curated collection uses sample seasons, ratings and travel costs. Offline previews exclude attraction tickets. Times and transport alternatives are planning estimates. Always verify connections and availability before booking.</p>
    <p>Photography from Unsplash includes <a href="https://unsplash.com/photos/ljhCEaHYWJ8">Lisbon by Aayush Gupta</a>, <a href="https://unsplash.com/photos/bWtN6lHJ5H4">rice terraces near Ubud by Konrad Ziemlewski</a>, <a href="https://unsplash.com/photos/fmdjpdYbXZE">Sinthujan Thangavelu</a>, <a href="https://unsplash.com/photos/THql0b6KGuA">Jean Carlo Emer</a> and <a href="https://unsplash.com/photos/IJG2n_Nb020">Johan Mouchet</a>. Maps use Leaflet and © OpenStreetMap contributors. Dashed routes are straight-line estimates. Optional services include Open-Meteo and GeoNames for weather and places, Frankfurter for currency rates and OSRM for driving previews.</p>
    <p>Stay examples from Unsplash and Wikimedia Commons include individual credits. Additional examples from <a href="https://www.pexels.com/license/">Pexels</a>. Landmark photographs link to the creator and licence on Wikimedia Commons.</p></section>
  return <section className="reading"><h1>About TripWise</h1><p>TripWise is a travel planning project for people who want to decide where to go and how to spend their time and money. Explore a small international collection, compare group costs and save an itinerary you can change day by day.</p><a href="#how">How it works →</a></section>
}
const year=new Date().getFullYear()
export default function Footer({currency}){
  return <footer className="siteFoot">
    <div className="footColumns">
      <div><b>Discover</b><a href="#explore">Destinations</a><a href="#inspiration">Travel ideas</a></div>
      <div><b>Plan</b><a href="#plan">Plan a trip</a><a href="#trips">My trips</a><a href="#how">How it works</a></div>
      <div><a href="#about"><b>About TripWise</b></a><a href="#sources">Sources & estimates</a><a href="#privacy">Privacy</a></div>
    </div>
    <div className="footBase"><span>© {year} TripWise</span><span>Prices are estimates · Maps © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a></span><span>Planning currency · {currency}</span></div>
  </footer>
}
