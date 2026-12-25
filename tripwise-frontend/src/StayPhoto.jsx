import {useState,useEffect,useRef} from 'react'
import stayPhotos from './stayPhotos.json'
import cityViews from './stayViews.json'

const illustrations={
  Hotel:[164595,'Private bedroom','Breakfast · Lift · Reception hours'],
  Apartment:[1571460,'Living space','Kitchen · Laundry · Cleaning fees'],
  Hostel:[5137980,'Shared dorm','Lockers · Linen · Shared bathroom'],
  Guesthouse:[106399,'Residential setting','Private bathroom · Check-in times'],
  Resort:[261102,'Pool area','Pool access · Meal plan · Transfers']
}
function exampleFor(city,type){
  const [id,subject]=illustrations[type]
  return stayPhotos[city.name]?.[type]??{
    file:'stays/'+id+'.jpg',subject,source:'https://www.pexels.com/photo/'+id+'/'
  }
}
function Credit({photo}){
  return <>
    <a href={photo.source} target="_blank" rel="noreferrer">{photo.author||(photo.source.includes('pexels.com')?'Pexels':'Unsplash')} ↗</a>
    {photo.license&&<> · <a href={photo.link} target="_blank" rel="noreferrer">{photo.license}</a></>}
  </>
}
function StayGallery({city,initial,close,rooms}){
  const ref=useRef(null)
  const types=Object.keys(illustrations)
  const views=cityViews[city.name]||[]
  const count=types.length+views.length
  const [index,show]=useState(initial==='view'?types.length:types.indexOf(initial))
  const type=types[index]
  const view=views[index-types.length]
  const photo=view?{...view,file:'stays/views/'+view.src+'.jpg',subject:city.name+', '+city.country}:exampleFor(city,type)
  useEffect(()=>{
    const dialog=ref.current
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  const move=step=>show(i=>(i+step+count)%count)
  return <dialog ref={ref} className="stayGallery" aria-label="Compare accommodation examples" onCancel={close}
    onKeyDown={e=>{if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1)}}>
    <div className="line"><b>Stays in {city.name}</b><button className="chip" onClick={close}>Close</button></div>
    <img src={'/'+photo.file} alt={photo.subject}/>
    <section aria-live="polite">
      <h3>{type||city.name+' views'}{photo.place?' · '+photo.place:''}</h3>
      {view?<p>Destination photograph. Views from individual rooms vary.</p>:
        <p>{rooms[type]} Check with the property · {illustrations[type][2]}.</p>}
      <small>{!view&&(photo.place?'Example only. No availability confirmed. ':'Style example. Location may differ. ')}<Credit photo={photo}/></small>
    </section>
    <div className="line"><button className="chip" onClick={()=>move(-1)}>Previous</button>
      {index+1} / {count}<button className="chip" onClick={()=>move(1)}>Next photo</button></div>
  </dialog>
}
export default function StayPhoto({type,city,rooms}){
  const [gallery,open]=useState(null)
  if(!illustrations[type])return null
  const photo=exampleFor(city,type)
  return <>
    {gallery&&<StayGallery city={city} initial={gallery} rooms={rooms} close={()=>open(null)}/>}
    <figure className="roomPhoto">
      <button aria-haspopup="dialog" aria-label={'See '+type+' example and compare room types'} onClick={()=>open(type)}>
        <img src={'/'+photo.file} alt={photo.subject} loading="lazy" decoding="async"/>
      </button>
      <figcaption>Example only · <Credit photo={photo}/></figcaption>
    </figure>
    <div className="line stayCaption">
      <small>{photo.place||'Style example'}</small>
      {cityViews[city.name]?.length>0&&<button className="link" aria-haspopup="dialog" onClick={()=>open('view')}>See {city.name} views →</button>}
    </div>
    <small>Check with the property · {illustrations[type][2]}</small>
  </>
}
