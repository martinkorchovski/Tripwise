export const currencies=['EUR','USD','GBP','MKD','CHF','RSD','TRY','JPY','AUD','CAD']
export const preparations=['Confirm transport','Confirm accommodation','Check travel documents','Review travel insurance','Pack essentials','Plan local travel','Save emergency contacts','Check reservations','Review group budget']

export function daysFrom(date,offset) {
  const d=new Date(date+'T12:00:00Z')
  d.setUTCDate(d.getUTCDate()+offset)
  return d.toISOString().slice(0,10)
}
export function travelWindow(summary,index,count){
  const outbound=summary?.journey?.minutes||0
  const inbound=summary?.journey?.name==='Car'?summary?.offers?.road?.returnMinutes??outbound:outbound
  const arrival=Math.max(0,outbound-index*720)
  const departure=Math.max(0,inbound-(count-1-index)*720)
  return {arrival,departure}
}
export function schedule(day,summary,index=0) {
  const {arrival}=travelWindow(summary,index,index+1)
  let minutes=540+arrival+(arrival>=360?60:0)
  const time=n=>[Math.floor(n/60),n%60].map(v=>String(v).padStart(2,'0')).join(':')
  return day.activities.map(a=>{
    minutes+=a.travelMinutes
    const start=time(minutes)
    minutes+=a.durationMinutes
    return {...a,start,end:time(minutes)}
  })
}
export function calendar(trip,now=new Date()) {
  const escape=s=>s.replaceAll('\\','\\\\').replaceAll(/\r\n|\r|\n/g,'\\n').replaceAll(/[,;]/g,v=>'\\'+v)
  const stamp=now.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//TripWise//Itinerary//EN']
  trip.plan.days.forEach((day,i)=>{
    const date=daysFrom(trip.preferences.startDate,i).replaceAll('-','')+'T'
    for(const a of schedule(day,trip.plan.summary,i)){
      lines.push('BEGIN:VEVENT','UID:trip-'+(trip.id||trip.destination.id+'-'+trip.preferences.startDate)+'-'+a.id+'@tripwise.local','DTSTAMP:'+stamp,
        'DTSTART:'+date+a.start.replace(':','')+'00','DTEND:'+date+a.end.replace(':','')+'00',
        'SUMMARY:'+escape(a.name),'LOCATION:'+escape(a.name+', '+trip.destination.name),
        ...(Number.isFinite(a.latitude)&&Number.isFinite(a.longitude)?['GEO:'+a.latitude+';'+a.longitude]:[]),
        'DESCRIPTION:Estimated local time. Confirm hours before visiting.','END:VEVENT')
    }
  })
  lines.push('END:VCALENDAR')
  const encoder=new TextEncoder()
  return lines.map(line=>{
    let out='',size=0
    for(const char of line){
      const n=encoder.encode(char).length
      if(size+n>75){out+='\r\n ';size=1}
      out+=char;size+=n
    }
    return out
  }).join('\r\n')+'\r\n'
}

export function findTrips(trips,query,filter,today=new Date().toISOString().slice(0,10)){
  return trips.filter(({title,destination:d,preferences:p})=>{
    const past=daysFrom(p.startDate,p.days-1)<today
    return [title,d.name,d.country,p.departure,p.style].join(' ').toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
      &&(filter==='All'||(filter==='Past')===past)
  })
}
export function draftKey(user){return 'tw:plan:'+(user?'member':'guest')}
export function readDraft(user) {
  try{
    const value=JSON.parse(sessionStorage.getItem(draftKey(user)))
    if(value?.p&&value.p.interests==null)value.p.interests=[]
    if(value?.owner===(user?.email??'guest')&&value.p?.departure&&Array.isArray(value.p.interests)) return value
  }catch { /* Storage may be unavailable. */ }
  return null
}
export function storeDraft(user,p,step) {
  try{
    if(!p)sessionStorage.removeItem(draftKey(user))
    else sessionStorage.setItem(draftKey(user),JSON.stringify({p,step,owner:user?.email??'guest'}))
  }catch { /* Private browsing can disable storage. */ }
}
