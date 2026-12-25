import {useMapLibrary} from './mapLibrary'
import {useEffect,useRef,useState,useContext} from 'react'
import {api} from './api'
import {Workspace} from './context'

export default function MapView({city,stops,locations,numberFrom=1,route=false,driving=false,onSelect,selected}){
  const box=useRef(null), mapRef=useRef(null), markers=useRef(new Map()), notify=useRef(onSelect)
  const [offline,setOffline]=useState(false),[large,expand]=useState(false),[preview,result]=useState(null)
  const fitMap=useRef(null)
  const {provider}=useContext(Workspace)
  const [request,ask]=useState(null)
  const manual=!!request&&request.stops===stops&&request.driving===driving
  const current=preview&&preview.stops===stops&&preview.driving===driving&&preview.manual===manual?preview:null
  const road=current?.data
  const canRoute=driving&&provider?.services?.routing?.includes('OSRM')
  const ready=useMapLibrary()
  useEffect(()=>{notify.current=onSelect},[onSelect])
  useEffect(()=>{
    const tracked=markers.current
    if(!ready)return
    const L=ready
    const map=L.map(box.current,{scrollWheelZoom:false})
    mapRef.current=map
    const controller=new AbortController()
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      maxZoom:19, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    }).addTo(map).on('tileerror',()=>setOffline(true)).on('tileload',()=>setOffline(false))
    const items=locations||[city,...stops]
    const coords=items.map((item,i)=>{
      const point=[item.latitude,item.longitude],base=!locations&&!i
      const popup=document.createElement('div')
      popup.textContent=locations?item.name+', '+item.country:base?city.name+(route?' · assumed stay':' · city centre'):(item.day?'Day '+item.day+' · ':'')+item.name+' · '+item.durationMinutes+' min'
      if(locations){
        const link=document.createElement('a')
        link.href='#city/'+item.id
        link.textContent=' Choose destination'
        link.onclick=e=>{if(notify.current){e.preventDefault();notify.current(item.id)}}
        popup.append(link)
      }
      const marker=L.marker(point,{title:item.name,icon:L.divIcon({className:base?'pin base':'pin',
        html:String(base?'◆':locations?i+1:i+numberFrom-1),iconSize:[29,29]})}).bindPopup(popup).addTo(map)
      if(!base&&!locations){
        markers.current.set(item.id,marker)
        marker.on('click',()=>notify.current?.(item.id))
      }
      return point
    })
    function fit(){map.invalidateSize();map.fitBounds(coords,{padding:[32,32],maxZoom:14})}
    fitMap.current=fit
    const observer=new ResizeObserver(()=>fitMap.current?.())
    observer.observe(box.current)
    fit()
    if(route&&stops.length){
      const path=[...coords,coords[0]]
      const estimate=L.polyline(path,{dashArray:'6 6',color:'#00675f'}).addTo(map)
      if((canRoute||manual)&&path.length<=30){
        api('/providers/route','POST',{publicRoute:manual,walking:!driving,points:path.map(([latitude,longitude])=>({latitude,longitude}))},controller.signal)
          .then(response=>{
            const data=response.data?.routes?.[0]
            if(controller.signal.aborted)return
            if(!data){result({stops,driving,manual,failed:true});return}
            const line=L.geoJSON(data.geometry,{style:{color:'#174983'}}).addTo(map)
            estimate.remove()
            fitMap.current=()=>{map.invalidateSize();map.fitBounds(line.getBounds(),{padding:[20,20]})}
            fitMap.current()
            result({data,stops,driving,manual})
          }).catch(()=>{if(!controller.signal.aborted)result({stops,driving,manual,failed:true})})
      }
    }
    return ()=>{controller.abort();observer.disconnect();fitMap.current=null;tracked.clear();map.remove();mapRef.current=null}
  },[city,stops,route,locations,ready,canRoute,numberFrom,manual,driving])
  useEffect(()=>{
    const marker=markers.current.get(selected)
    if(marker){marker.openPopup();mapRef.current.panTo(marker.getLatLng())}
    else mapRef.current?.closePopup()
  },[selected,stops,ready])
  return <figure className={large?'expanded':''} onKeyDown={e=>{if(e.key==='Escape')expand(false)}}>
    {ready&&<button className="chip" onClick={()=>fitMap.current?.()}>Fit map</button>}
    {ready&&!route&&<button className="chip" aria-expanded={large} onClick={()=>expand(!large)}>{large?'Collapse map':'Expand map'}</button>}
    {route&&ready&&provider?.publicRoutes&&!canRoute&&stops.length>0&&stops.length<=28&&!manual&&
      <button className="chip" onClick={()=>ask({stops,driving})}>Load {driving?'driving':'walking'} route · FOSSGIS</button>}
    <div className="map" ref={box} aria-label={locations?'Destination map':'Map of '+city.name}/>
    <figcaption>{ready===null?'Loading map…':!ready||offline?'Map unavailable. Use the list. ':''}
      {(ready===false||offline)&&<button className="link" onClick={()=>{if(!ready)window.location.reload();else mapRef.current?.eachLayer(layer=>layer.redraw?.())}}>Retry map</button>}
      {route&&(canRoute||manual)&&!current&&stops.length>0&&stops.length<=28&&<span role="status">Checking route… </span>}
      {current?.failed&&<span role="status">Route unavailable. </span>}
      {road?(driving?'OSRM driving preview · ':'OSRM walking preview · ')+(road.distance/1000).toFixed(1)+' km · '+Math.ceil(road.duration/60)+' min. Schedule still uses straight-line estimates.':
        route?'◆ Assumed central stay · dashed lines show straight-line estimates':'Choose a marker for details'}
      {route&&provider?.publicRoutes&&!canRoute&&<> · <a href="https://routing.openstreetmap.de/about.html" target="_blank" rel="noreferrer">FOSSGIS · © OpenStreetMap contributors</a> · <a href={'https://www.openstreetmap.org/fixthemap#map=15/'+city.latitude+'/'+city.longitude} target="_blank" rel="noreferrer">Fix the map</a></>}
    </figcaption>
  </figure>
}
