import {Steps} from './Collections'
export function Information({section,provider}){
  if(section==='how')return <Steps/>
  if(section==='privacy')return <section className="reading"><h1>Privacy information</h1>
    <p>Account details, favourites and saved trips are stored on the application server. Sign-in tokens stay in memory. Draft preferences use this tab’s session storage. Your light or dark theme choice stays in this browser’s local storage. Sign out before leaving a shared device.</p>
    <p>Images and map tiles load from Unsplash and OpenStreetMap. Those services receive your network address. When enabled, worldwide origin suggestions send three or more typed characters to Open-Meteo. Weather and route services use destination coordinates.</p>
    <a href="#sources">Review data sources →</a></section>
  if(section==='sources')return <section className="reading"><h1>Data sources</h1>
    <p>Our curated collection uses sample seasons, ratings and travel costs. Offline previews exclude attraction tickets. Times and transport alternatives are planning estimates. Always verify connections and availability before booking.</p>
    <p>Photography from Unsplash includes <a href="https://unsplash.com/photos/ljhCEaHYWJ8">Lisbon by Aayush Gupta</a>, <a href="https://unsplash.com/photos/bWtN6lHJ5H4">rice terraces near Ubud by Konrad Ziemlewski</a>, <a href="https://unsplash.com/photos/fmdjpdYbXZE">Sinthujan Thangavelu</a>, <a href="https://unsplash.com/photos/THql0b6KGuA">Jean Carlo Emer</a> and <a href="https://unsplash.com/photos/IJG2n_Nb020">Johan Mouchet</a>. Maps use Leaflet and © OpenStreetMap contributors. Dashed routes are straight-line estimates. Optional services include Open-Meteo and GeoNames for weather and places, Frankfurter for currency rates and OSRM for driving previews.</p>
    {provider?<><h2>Connected services</h2>{Object.entries(provider.services).map(([name,value])=><div className="line" key={name}><b>{name}</b>{value}</div>)}
      <h2>Rates per EUR</h2>{Object.entries(provider.rates).map(([code,r])=><p key={code}>{code} · {r.value} · {r.source} {r.date}</p>)}</>:<p>Current service status unavailable.</p>}</section>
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
