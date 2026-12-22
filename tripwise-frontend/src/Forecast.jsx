import {useState,useEffect,useContext} from 'react'
import {Workspace} from './context'
import {api} from './api'

function condition(code) {
  if(code===0)return '☀ Clear'
  if(code<=3)return '☁ Clouds'
  if(code<=48)return 'Fog'
  if(code<=67)return '☂ Rain or drizzle'
  if(code<=77)return '❄ Snow'
  if(code<=82)return '☂ Showers'
  if(code<=86)return '❄ Snow showers'
  return 'Thunderstorms'
}
export default function Forecast({city,date}){
  const [result,display]=useState(null)
  const {provider}=useContext(Workspace)
  useEffect(()=>{
    const controller=new AbortController()
    api('/providers/weather/'+city.id,'GET',null,controller.signal)
      .then(v=>{if(!controller.signal.aborted)display(v)})
      .catch(()=>{if(!controller.signal.aborted)display({unavailable:true})})
    return ()=>controller.abort()
  },[city.id])
  if(!result)return <p role="status">Checking weather…</p>
  const report=result.data
  const dates=report?.daily?.time
  const complete=Array.isArray(dates)&&dates.length>0&&dates.every(day=>typeof day==='string')
    &&['weather_code','temperature_2m_min','temperature_2m_max','precipitation_sum'].every(field=>{
      const series=report.daily[field]
      return Array.isArray(series)&&series.length===dates.length&&series.every(Number.isFinite)
    })&&['temperature_2m','precipitation','weather_code'].every(key=>Number.isFinite(report.current?.[key]))
  if(!complete)return <p>Weather {provider?.services.weather==='Disabled'?'disabled':'unavailable'} · {city.climate} climate (sample)</p>
  const {current,daily}=result.data
  return <section className="panel">
    <b>{condition(current.weather_code)} · {current.temperature_2m} °C · {current.precipitation} mm</b>
    <p>Current model at {current.time} local time</p>
    {!daily.time.includes(date)&&<small>The selected start date is outside this forecast.</small>}
    <details><summary>Seven-day outlook</summary>
      {daily.time.map((day,i)=><div className="line" key={day}><b>{day}</b>
        <span>{condition(daily.weather_code[i])} · {daily.temperature_2m_min[i]}–{daily.temperature_2m_max[i]} °C · {daily.precipitation_sum[i]} mm</span></div>)}
    </details><small>Weather by <a href="https://open-meteo.com/">Open-Meteo</a> · retrieved {new Date(result.fetched).toLocaleString()}</small>
  </section>
}
