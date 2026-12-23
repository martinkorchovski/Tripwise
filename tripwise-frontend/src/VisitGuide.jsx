import {useState} from 'react'
import {visitIdea,placeSearch,rankIdeas} from './guide'

export function VisitNote({city,place}){
  return <div className="visitNote">
    <p>{visitIdea(city,place)}</p>
    <div><a href={placeSearch(city,place)} target="_blank" rel="noreferrer">Check hours & access ↗</a>
      <a href={placeSearch(city,place,true)} target="_blank" rel="noreferrer">Food nearby ↗</a></div>
  </div>
}

export function VisitGuide({choices,plan,index,p,d,cash,busy,choose,swap,close}){
  const [sort,order]=useState('Suggested')
  const {list,activity}=choices
  const current=plan.days[index].activities.find(a=>a.id===activity)
  const others=plan.days.flatMap((day,i)=>i===index?[]:day.activities.map(a=>({...a,day:i+1})))
  return <section id="alternatives" tabIndex={-1} className="panel visitGuide">
    <div className="line"><h3>{current?'Replace '+current.name:'Things to do in '+d.name}</h3>
      <button className="chip" onClick={close}>Cancel</button></div>
    {list.length>0?<><div className="line"><small>Day {index+1} · Fits your time and budget</small>
      {list.length>1&&<label>Sort by <select value={sort} onChange={e=>order(e.target.value)}>
        {['Suggested','Shortest visit','Lowest cost'].map(v=><option key={v}>{v}</option>)}
      </select></label>}</div>
      {rankIdeas(list,p.interests,sort).map(a=>{
        const group=Number.isFinite(a.price)?a.price*plan.summary.exchange.value*p.travellers:null
        return <article key={a.id}>
          <small>{p.interests?.includes(a.category)?'Matches your interests · ':''}{a.category.toLowerCase()} · {a.durationMinutes} min</small>
          <h4>{a.name}</h4>
          <VisitNote city={d} place={a}/>
          <div className="line"><span>{group==null?'Check entry price':group===0?'No entry cost planned':cash(group)+' estimated for the group'}</span>
            <button className="option" disabled={busy} aria-label={(current?'Replace with ':'Add ')+a.name} onClick={()=>choose(a.id)}>{current?'Choose instead':'Add to day '+(index+1)}</button></div>
        </article>
      })}
    </>:<p>No unused stops fit this day. {others.length?'Try a different day or move an existing stop.':'Check your pace and budget, or leave time for a walk.'}</p>}
    {current&&others.length>0&&<details open={!list.length}>
      <summary>Swap with another day</summary>
      <p>Keep both stops. TripWise checks both days before applying the swap.</p>
      {others.map(a=><article key={a.id}><small>Day {a.day} · {a.durationMinutes} min</small>
        <h4>{a.name}</h4><p>{visitIdea(d,a)}</p>
        <button className="chip" disabled={busy} onClick={()=>swap(current.id,a.id)}>Swap with {a.name}</button>
      </article>)}
    </details>}
  </section>
}
