import {useEffect,useRef,useState} from 'react'

export default function Road({road,from,to}){
  const box=useRef(null),fit=useRef(null)
  const [ready,load]=useState(Boolean(globalThis.window?.L)),[large,expand]=useState(false)
  useEffect(()=>{
    const check=()=>load(Boolean(window.L))
    window.addEventListener('load',check)
    if(!ready&&window.L)queueMicrotask(check)
    return ()=>window.removeEventListener('load',check)
  },[ready])
  useEffect(()=>{
    if(!ready)return
    const L=window.L
    const map=L.map(box.current,{scrollWheelZoom:false})
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      attribution:'&copy; OpenStreetMap contributors',maxZoom:19
    }).addTo(map)
    const line=L.geoJSON(road.geometry,{style:{color:'#006b67',weight:4}}).addTo(map)
    const points=road.geometry.coordinates
    const start=points[0]
    const finish=road.destination
    for(const [label,position] of [[from,[start[1],start[0]]],[to,[finish.latitude,finish.longitude]]]){
      const popup=document.createElement('b')
      popup.textContent=label
      L.marker(position,{icon:L.divIcon({className:'pin',html:label===from?'A':'B',iconSize:[29,29]})}).addTo(map).bindPopup(popup)
    }
    const reset=()=>{map.invalidateSize();map.fitBounds(line.getBounds(),{padding:[20,20]})}
    fit.current=reset
    const observer=new ResizeObserver(reset)
    observer.observe(box.current)
    reset()
    return ()=>{observer.disconnect();map.remove();fit.current=null}
  },[road,ready,from,to])
  if(!ready)return <p>Map library unavailable. See distances above or open Google Maps.</p>
  return <figure className={large?'expanded':''} onKeyDown={e=>{if(e.key==='Escape')expand(false)}}>
    <button className="chip" onClick={()=>fit.current?.()}>Fit route</button>
    <button className="chip" aria-expanded={large} onClick={()=>expand(!large)}>{large?'Collapse map':'Expand map'}</button>
    <div className="map" ref={box} aria-label={'Round trip from '+from+' to '+to}/>
    <figcaption>OSRM road network · return included · traffic and tolls unverified</figcaption>
  </figure>
}
