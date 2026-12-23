import {duration,roundMinutes} from './compare'

export default function Shortlist({results,cash,open,intent}){
  const available=results.map(m=>m.plan.summary.total).filter(Number.isFinite)
  const minimum=Math.min(...available)
  const price=n=>Number.isFinite(n)?cash(n):'Unknown'
  const rows=[
    ['Trip total',s=>price(s.total)],
    ['Per person',s=>price(s.perPerson)],
    ['Budget',s=>Number.isFinite(s.remaining)?<span className={s.remaining<0?'overrun':''}>{cash(Math.abs(s.remaining))} {s.remaining<0?'over':'left'}</span>:'Unknown'],
    ['Return travel',s=>s.journey.name+' · '+price(s.journey.total)],
    ['Time both ways',s=>duration(roundMinutes(s))],
    ['Stay',s=>s.stay.name+' · '+price(s.stay.total)],
    ['Food',s=>price(s.costs.Food)],
    ['Local travel',s=>price(s.costs['Local travel'])],
    ['Tickets',(s,m)=>m.local?'Excluded':price(s.costs.Tickets)],
    ['Extras',s=>price(s.costs.Extras)],
    ['Reserve',s=>price(s.costs.Reserve)]
  ]
  return <div className="compareTable" tabIndex={0} role="region" aria-label="Compare shortlisted destinations">
    <table><caption>Estimated group costs and travel time</caption>
      <thead><tr><th scope="col">Your shortlist</th>{results.map(({destination:d,plan:{summary:s}})=>
        <th key={d.id} scope="col">{d.name}
          {available.length>1&&Number.isFinite(s.total)&&<small>{s.total===minimum?'Lowest total':cash(s.total-minimum)+' more'}</small>}
        </th>)}</tr></thead>
      <tbody>{rows.map(([label,render])=><tr key={label}><th scope="row">{label}</th>
        {results.map(m=><td key={m.destination.id}>{render(m.plan.summary,m)}</td>)}</tr>)}
        <tr><th scope="row">Next step</th>{results.map(({destination:d})=><td key={d.id}>
          <button className="chip" onClick={()=>open(d.id)}>{intent==='transport'||intent==='stays'?'Explore ':'Choose '}{d.name}</button>
        </td>)}</tr>
      </tbody>
    </table>
  </div>
}
