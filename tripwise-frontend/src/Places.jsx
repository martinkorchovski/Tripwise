import {useContext,useEffect,useId,useRef,useState} from 'react'
import {Workspace} from './context'
import {api} from './api'
import {resolveCity} from './catalog'
import {fold,matchesCity} from './planning'
import {airport} from './connections'
import {Icon} from './Visuals'

const hubs=[
  ['Skopje','North Macedonia',41.998,21.425],['London','United Kingdom',51.51,-.13],
  ['Paris','France',48.86,2.35],['Madrid','Spain',40.42,-3.7],
  ['Berlin','Germany',52.52,13.4],['Vienna','Austria',48.21,16.37]
].map(([name,country,latitude,longitude])=>({name,country,latitude,longitude}))
const title=c=>[c.name,c.country].filter(Boolean).join(', ')
function CityInput({cities,origin=false,p,set}){
  const {provider}=useContext(Workspace)
  const id=useId(),input=useRef(null)
  const [open,show]=useState(false),[index,highlight]=useState(-1)
  const [typed,type]=useState(null),[remote,receive]=useState(null)
  const chosen=resolveCity(p.destinationId,cities)
  const value=origin?p.departure:chosen&&!open?title(chosen):typed??(chosen?title(chosen):'')
  const query=origin?value.trim():''
  const worldwide=origin&&provider?.services?.geography?.includes('enabled')
  const lookup=worldwide&&open&&typed!==null&&query.length>=3
  useEffect(()=>{
    if(!lookup)return
    const controller=new AbortController()
    const timer=setTimeout(async()=>{
      try{
        const list=await api('/providers/places?q='+encodeURIComponent(query),'GET',null,controller.signal)
        if(!controller.signal.aborted)receive({query,list})
      }catch{if(!controller.signal.aborted)receive({query,list:[],error:true})}
    },400)
    return ()=>{clearTimeout(timer);controller.abort()}
  },[lookup,query])
  const local=origin?[...cities,...hubs.filter(h=>!cities.some(c=>title(c)===title(h)))]:cities
  const extra=lookup&&remote?.query===query?remote.list:[]
  const options=[...local.filter(c=>matchesCity(c,typed||'')),...extra]
    .filter((c,i,a)=>a.findIndex(o=>fold(title(c))===fold(title(o)))===i).slice(0,10)
  function update(text,city){
    if(origin)set({...p,departure:text,journey:{...p.journey,fromAirport:'',latitude:city?.latitude??null,longitude:city?.longitude??null}})
    else set({...p,destinationId:city?.id??null,journey:{...p.journey,toAirport:''}})
  }
  function select(city){
    input.current.setCustomValidity('')
    type(null);show(false);highlight(-1)
    update(city?title(city):'',city)
  }
  function change(e){
    const v=e.target.value
    const exact=local.filter(c=>[c.name,title(c)].some(n=>fold(n)===fold(v)))
    const found=exact.length===1?exact[0]:null
    input.current.setCustomValidity(!origin&&v.trim()&&!found&&fold(v)!=='anywhere'?'Choose a supported city or clear the field for Anywhere.':'')
    type(v);show(true);highlight(-1);update(v,found)
  }
  function keydown(e){
    if(e.key==='Escape'){show(false);highlight(-1)}
    if(['ArrowDown','ArrowUp'].includes(e.key)&&options.length){
      e.preventDefault();show(true)
      const next=e.key==='ArrowDown'?(index+1)%options.length:index<=0?options.length-1:index-1
      highlight(next)
      document.getElementById(id+next)?.scrollIntoView({block:'nearest'})
    }
    if(e.key==='Enter'&&open&&(options[index]||typed&&options.length===1)){
      e.preventDefault();select(options[index]||options[0])
    }
  }
  useEffect(()=>{
    if(!origin&&chosen)input.current?.setCustomValidity('')
  },[origin,chosen])
  const invalid=!origin&&typed?.trim()&&!chosen&&fold(typed)!=='anywhere'
  return <div className="cityInput">
    <label htmlFor={id}><Icon size={16} name={origin?'plane':'pin'}/>{origin?'From':'Destination'}</label>
    <div className="searchBox">
      <input id={id} ref={input} role="combobox" aria-autocomplete="list" aria-expanded={open}
        aria-controls={id+'list'} aria-activedescendant={open&&options[index]?id+index:undefined}
        aria-invalid={!!invalid} value={value} placeholder={origin?'City':'Anywhere'} required={origin} maxLength={80}
        autoComplete="off" onChange={change} onKeyDown={keydown}
        onClick={()=>show(true)} onFocus={e=>{if(chosen&&!origin)type(null);show(true);e.target.select()}} onBlur={()=>{show(false);highlight(-1)}}/>
      {value&&<button type="button" className="link" aria-label={origin?'Clear origin':'Clear destination'} onClick={()=>{select(null);input.current.focus();show(false)}}><Icon name="close" size={16}/></button>}
    </div>
    {invalid&&!open&&<small role="alert">Choose a supported city or leave blank.</small>}
    {open&&<div className="suggestBox">
      <small>{origin?worldwide?'City search · Open-Meteo / GeoNames':'Departure cities':'Supported destinations'}</small>
      <div id={id+'list'} role="listbox" aria-label={origin?'Origins':'Destinations'}>
        {options.map((c,i)=><div id={id+i} key={title(c)} role="option" aria-selected={index===i}
          onMouseDown={e=>e.preventDefault()} onClick={()=>select(c)}>
          <b>{c.name}</b> · {c.country} {local.includes(c)&&airport(c.name)&&<small>({airport(c.name)} area)</small>}
        </div>)}
      </div>
      <small role="status">{lookup&&remote?.query===query&&remote.error?'Worldwide search unavailable. Showing local cities.':lookup&&remote?.query!==query?'Searching…':!options.length?origin?'Unknown city. Travel will use a sample distance.':'No supported city found. Clear for Anywhere.':''}</small>
    </div>}
  </div>
}
export default function Places(props){
  return <><CityInput origin {...props}/><CityInput {...props}/></>
}
