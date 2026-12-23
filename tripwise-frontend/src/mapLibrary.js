import {useEffect,useState} from 'react'

// Keep Leaflet off the initial route. Dynamic imports share the browser module cache.
export function useMapLibrary(){
  const [library,loaded]=useState(null)
  useEffect(()=>{
    let active=true
    Promise.all([import('leaflet'),import('leaflet/dist/leaflet.css')])
      .then(([module])=>{if(active)loaded(module.default||module)})
      .catch(()=>{if(active)loaded(false)})
    return ()=>{active=false}
  },[])
  return library
}
