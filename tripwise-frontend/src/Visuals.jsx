import {useContext,useRef,useSyncExternalStore} from 'react'
import {Workspace} from './context'
const paths={
  plane:'M2 14 22 3l-5 19-5-8-10 0Zm10 0L22 3',
  Flight:'M21 3c-1-1-3 0-4 1l-5 5L3 7 1 9l8 4-4 5-3-1-1 1 4 2 2 3 1-1-1-3 5-4 4 8 2-2-2-9 5-5c1-1 1-3 0-4Z',
  Train:'M6 18h12a2 2 0 0 0 2-2V6q0-4-8-4T4 6v10q0 2 2 2Zm-2-7h16M5 22l4-4m10 4-4-4M8 15h1m6 0h1M12 3v8',
  Bus:'M5 19h14q2 0 2-2V6q0-4-9-4T3 6v11q0 2 2 2ZM3 12h18M3 6h18M6 16h1m10 0h1M6 20v2m12-2v2',
  Car:'M2 17v-4l3-3 2-6h10l2 6 3 3v4H2Zm3-7h14M5 18v2m14-2v2M6 14h2m8 0h2',
  Any:'M12 2a10 10 0 1 0 .01 0ZM2 12h20M12 2c-7 6-7 14 0 20 7-6 7-14 0-20Z',
  Combined:'M3 7h18l-4-4m4 14H3l4 4',
  map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3V5Zm7-3v17m6 3V5',
  pin:'M12 22S4 14 4 10a8 8 0 1 1 16 0c0 4-8 12-8 12Zm0-15a3 3 0 1 0 .1 0Z',
  bed:'M2 4v16m20 0v-7q0-3-3-3h-7v6M2 16h20M7 9a2 2 0 1 0 .1 0Z',
  search:'M10 3a7 7 0 1 0 .1 0Zm5 12 6 6',
  calendar:'M3 5h18v16H3zM7 2v6m10-6v6M3 11h18M7 15h2m4 0h3',
  people:'M9 3a4 4 0 1 0 .1 0ZM2 21v-2a7 5 0 0 1 14 0v2M16 4q6 3 0 7m2 4q4 1 4 6',
  wallet:'M20 8V4L5 5Q2 5 2 8v10q0 2 3 2h16V8H2m19 5h-5v3h5',
  eye:'M2 12Q12-4 22 12Q12 28 2 12ZM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  close:'M6 6l12 12M6 18 18 6',
  heart:'M12 21 3 12C-3 4 7 0 12 7c5-7 15-3 9 5Z',
  filters:'M3 6h6m4 0h8M3 18h10m4 0h4M9 3v6m6 6v6',
  sun:'M12 7a5 5 0 1 0 .1 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  moon:'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z',
  check:'m4 12 5 5L20 6',
  list:'M9 5h12M9 12h12M9 19h12M3 5h1m-1 7h1m-1 7h1',
  arrow:'M3 12h18m-7-7 7 7-7 7'
}
export function Icon({name,size=20}){
  return <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} stroke="currentColor" fill="none" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]||paths.pin}/></svg>
}
export function Skeletons({count=4}){
  return <div role="status" className="resultsGrid" aria-label="Loading trip estimates">{Array.from({length:count},(_,i)=><div className="shimmer" key={i}/>)}</div>
}
export function LocalNote({children}){
  const {retry}=useContext(Workspace)
  return <div className="localnote" role="status"><div><strong>Local travel collection</strong><br/>{children||'Browse sample places and estimates while the planner is offline.'}</div><button className="chip" onClick={retry}>Retry connection</button></div>
}
const mobile=()=>window.matchMedia('(max-width:900px)')
function subscribe(notify){
  const media=mobile()
  media.addEventListener('change',notify)
  return ()=>media.removeEventListener('change',notify)
}
export function Filters({children,clear}){
  const ref=useRef(null)
  const drawer=useSyncExternalStore(subscribe,()=>mobile().matches,()=>false)
  const Container=drawer?"dialog":"aside"
  function open(){
    const el=ref.current
    if(el.open)el.close()
    else el.showModal()
  }
  return <div className="filterSlot"><button className="drawerTrigger" onClick={open}><Icon name="filters"/> Filters</button>
    <Container ref={ref} className="filters" aria-label="Filters">
      <div className="line"><h3><Icon name="filters"/> Filters</h3><button className="link" onClick={clear}>Reset</button></div>
      {children}<button className="drawerTrigger" onClick={open}>Show results</button>
    </Container></div>
}
