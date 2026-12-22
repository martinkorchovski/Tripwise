import {Steps} from './Collections'
export function Information({section,provider}){
  if(section==='how')return <Steps/>
  if(section==='privacy')return <section className="reading"><h1>Privacy information</h1>
    <p>Account details, favourites and saved trips are stored on the application server. Sign-in tokens stay in memory. Draft preferences use this tab’s session storage. Sign out before leaving a shared device.</p>
    <p>Images, map tiles and map software load from Unsplash, OpenStreetMap and unpkg. Those services receive your network address. Optional location search sends the city you enter. Weather and route services use destination coordinates.</p>
    <a href="#sources">Review data sources →</a></section>
  if(section==='sources')return <section className="reading"><h1>Data sources</h1>
    <p>Our curated collection uses sample seasons, ratings and travel costs. Offline previews exclude attraction tickets. Times and transport alternatives are planning estimates. Always verify connections and availability before booking.</p>
    <p>Photography from Unsplash includes work by <a href="https://unsplash.com/photos/fmdjpdYbXZE">Sinthujan Thangavelu</a>, <a href="https://unsplash.com/photos/THql0b6KGuA">Jean Carlo Emer</a> and <a href="https://unsplash.com/photos/IJG2n_Nb020">Johan Mouchet</a>. Maps use Leaflet and © OpenStreetMap contributors. Dashed routes are straight-line estimates. Optional services include Open-Meteo and GeoNames for weather and places, Frankfurter for currency rates and OSRM for driving previews.</p>
    {provider?<><h2>Connected services</h2>{Object.entries(provider.services).map(([name,value])=><div className="line" key={name}><b>{name}</b>{value}</div>)}
      <h2>Rates per EUR</h2>{Object.entries(provider.rates).map(([code,r])=><p key={code}>{code} · {r.value} · {r.source} {r.date}</p>)}</>:<p>Current service status unavailable.</p>}</section>
  return <section className="reading"><h1>About TripWise</h1><p>TripWise is a travel planning project for people who want to decide where to go and how to spend their time and money. Explore a small international collection, compare group costs and save an itinerary you can change day by day.</p><a href="#how">How it works →</a></section>
}
const year=new Date().getFullYear()
export default function Footer({currency}){
  return <footer className="siteFoot">
    <div className="footColumns">
      <div><a className="logo" href="#home"><img src="/compass.svg" alt="" width="30"/>TripWise</a><p>Discover more. Travel smarter.<br/>Make every journey yours.</p></div>
      <div><b>Discover</b><a href="#explore">Explore destinations</a><a href="#inspiration/beach">Beach holidays</a><a href="#inspiration/city">City breaks</a><a href="#inspiration/mountain">Mountain adventures</a><a href="#inspiration">Travel inspiration</a></div>
      <div><b>Plan</b><a href="#plan">Plan a trip</a><a href="#explore/transport">Compare transportation</a><a href="#explore/stays">Find accommodation</a><a href="#trips">My trips</a></div>
      <div><b>Information</b><a href="#about">About TripWise</a><a href="#how">How it works</a><a href="#sources">Data sources</a><a href="#privacy">Privacy information</a></div>
    </div>
    <div className="footBase"><span>© {year} TripWise</span><span>Prices are estimates · Maps © OpenStreetMap contributors</span><span>English · {currency}</span></div>
  </footer>
}
