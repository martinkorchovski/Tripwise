import {useSyncExternalStore} from 'react'

const key='tw:theme'
const system=()=>window.matchMedia('(prefers-color-scheme: dark)')
function stored(){
  try{
    const value=localStorage.getItem(key)
    return value==='dark'||value==='light'?value:null
  }catch{return null}
}
let choice=null
const listeners=new Set()
const current=()=>choice??(system().matches?'dark':'light')
function apply(){
  document.documentElement.dataset.theme=current()
  listeners.forEach(notify=>notify())
}

export function initTheme(){
  choice=stored()
  system().addEventListener('change',apply)
  window.addEventListener('storage',e=>{if(e.key===key){choice=stored();apply()}})
  apply()
}
function toggle(){
  choice=current()==='dark'?'light':'dark'
  try{localStorage.setItem(key,choice)}catch{/* Storage blocked: keep the choice for this visit. */}
  apply()
}
function subscribe(notify){
  listeners.add(notify)
  return ()=>listeners.delete(notify)
}
export function useTheme(){
  return [useSyncExternalStore(subscribe,current,()=>'light'),toggle]
}
