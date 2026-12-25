import guides from '../../tripwise-backend/src/main/resources/price-guides.json' with {type:'json'}
import dormRates from '../../tripwise-backend/src/main/resources/dorm-rates.json' with {type:'json'}
import editorial from './editorial.json' with {type:'json'}

export {editorial}
export const dormRate=city=>dormRates[city.name+', '+city.country]
export const stayGuide=city=>guides.stays[city.name+', '+city.country]
export const roomRate=(city,name,level)=>{
  const guide=stayGuide(city)
  return name==='Hotel'&&level==='Premium'&&guide?.Premium?guide.Premium:guide?.[name]
}
export const routeGuide=(p,city)=>guides.routes[p.departure.split(',')[0].trim().toLowerCase()+'|'+city.name+', '+city.country]
export function guideAmount(item,currency,quotes){
  const factor=code=>quotes?.[code]?.value??rates[code]
  return item.amount*factor(currency)/factor(item.currency)
}
export const modes=['Any','Flight','Train','Car','Bus' ]
export const lodging=['Any','Hotel','Hostel','Apartment','Guesthouse','Resort']
export const styles={
  Any:'Any style',Beach:'Beach holiday',Exotic:'Exotic destination','Tropical islands':'Tropical island',
  'City breaks':'City break',Skiing:'Skiing',Mountain:'Mountain holiday',Adventure:'Adventure',Nature:'Nature',Hiking:'Hiking',
  Culture:'Culture',History:'History',Food:'Food & gastronomy',Nightlife:'Nightlife',Romantic:'Romantic getaway',
  Family:'Family holiday',Budget:'Budget travel',Luxury:'Luxury travel',Wellness:'Wellness',Relaxation:'Relaxation',
  'Road trips':'Road trip',Winter:'Winter holiday'
}
export const interestMap={
  Nature:'NATURE',Museums:'MUSEUM',History:'HISTORY',Architecture:'LANDMARK',Food:'FOOD',Shopping:'SHOPPING',
  Nightlife:'NIGHTLIFE',Beaches:'BEACH',Hiking:'NATURE',Adventure:'SPORT',Photography:'LANDMARK',
  Sports:'SPORT',Wellness:'WELLNESS',Culture:'ART','Local experiences':'FOOD','Family activities':'FAMILY'
}
export const localOptions={styles:Object.keys(styles).filter(s=>s!=='Any'),interests:[...new Set(Object.values(interestMap))]}
export function labelsFor(p){
  const interests=p.interests??[]
  const labels=(p.interestLabels??[]).filter(label=>interests.includes(interestMap[label]||label))
  for(const code of interests)if(!labels.some(label=>(interestMap[label]||label)===code))
    labels.push(Object.keys(interestMap).find(label=>interestMap[label]===code)||code)
  return labels
}
export function withInterests(p,labels){
  return {...p,interestLabels:labels,interests:[...new Set(labels.map(label=>interestMap[label]||label))]}
}
export function payload(p){
  const data={...p,interests:p.interests??[]}
  delete data.interestLabels
  if(data.destinationId!=null&&data.destinationId<=0)throw Error('Reconnect the destination catalogue before saving.')
  return data
}
export function resolveCity(id,cities){
  if(!id)return null
  const local=editorial.find(c=>c.id===id)
  return cities.find(c=>c.id===id||local&&c.name===local.name&&c.country===local.country)
}
export function cleanOptions(data){
  return {
    styles:data?.styles?.length?data.styles:localOptions.styles,
    interests:data?.interests?.length?data.interests:localOptions.interests
  }
}
export function availablePreferences(p,options){
  const labels=labelsFor(p).filter(label=>options.interests.includes(interestMap[label]||label))
  if(!p.interests?.length)return {...p,interests:[],interestLabels:[]}
  return withInterests(p,labels)
}
import {sampleRates as rates,snapshotDate} from './planning.js'
const origins={skopje:[41.998,21.425],london:[51.51,-.13],paris:[48.86,2.35],berlin:[52.52,13.4],madrid:[40.42,-3.7],vienna:[48.21,16.37]}
const round=n=>Math.round(n*100)/100
function distance(p,d){
  const name=p.departure.split(',')[0].trim().toLowerCase()
  const local=editorial.find(c=>c.name.toLowerCase()===name)
  const coords=p.journey?.latitude!=null?[p.journey.latitude,p.journey.longitude]:local?[local.latitude,local.longitude]:origins[name]
  if(!coords)return null
  const [lat,lng]=coords,rad=Math.PI/180
  const h=Math.sin((d.latitude-lat)*rad/2)**2+Math.cos(lat*rad)*Math.cos(d.latitude*rad)*Math.sin((d.longitude-lng)*rad/2)**2
  return 12742*Math.asin(Math.sqrt(Math.min(h,1)))
}

// A browsing-only estimate. No activities are scheduled or written to an account here.
export function preview(destination,p){
  const n=p.travellers,rate=rates[p.currency],direct=distance(p,destination),km=direct??1800
  const road=p.roadKm||1.3*km
  function fare(name,price,time){
    const guide=routeGuide(p,destination)?.[name]
    if(guide&&(name!=='Flight'||(!p.journey?.fromAirport&&!p.journey?.toAirport&&(!p.journey?.cabin||p.journey.cabin==='Economy')))){
      const flight=name==='Flight'
      const unit=round(guideAmount(guide,p.currency)*(flight?1:2))
      return {name,unit,total:round(unit*n),minutes:guide.minutes??Math.ceil(time),source:flight?'Published return example':'Published one-way example × 2',fuel:0}
    }
    const unit=round(price*2*rate)
    return {name,unit,total:round(unit*n),minutes:Math.ceil(time),source:'Local model',fuel:0}
  }
  const journeys=[fare('Flight',(45+km*.052)*({Business:2.5,Premium:1.45}[p.journey?.cabin]||1),120+km/12)]
  if(km*1.3<=2800){
    journeys.push(fare('Train',18+km*1.3*.065,30+km*1.3*.65),fare('Bus',12+km*1.3*.038,25+km*1.3*.95))
  }
  if(road<=2800||p.roadKm){
    const fuel=round(2*road*p.consumption*p.fuelPrice/100),total=round(fuel+p.tolls+p.parking)
    if(n<=5)journeys.push({name:'Car',total,unit:round(total/n),fuel,minutes:Math.ceil(road*.8),source:'Local model'})
  }
  if(km<5&&!p.roadKm)journeys.splice(0,journeys.length,{name:'Local',total:0,unit:0,minutes:0,fuel:0,source:'Local travel only'})
  journeys.sort((a,b)=>a.total-b.total)
  const stays=Object.entries({Hotel:1,Apartment:.85,Resort:1.6,Guesthouse:.67}).map(([name,factor])=>{
    const guide=roomRate(destination,name,p.stayLevel)
    const band=guide&&guide===stayGuide(destination).Premium?1:{Budget:.55,Premium:2.4}[p.stayLevel]||1
    const base=guide?guideAmount(guide,p.currency):rate*destination.nightly*factor
    const unit=round(round(base*band)*Math.ceil(n/2))
    return {name,unit,total:round(unit*(p.days-1)),source:guide?(band===1?'Booking.com reference':'Adjusted reference'):'Model estimate'}
  })
  const low=p.prices?.destinationId===destination.id&&p.prices.lowDorm
  const bed=low?stayGuide(destination)?.low:dormRate(destination)
  if(bed){
    const unit=round(round(bed.amount*rate/rates[bed.currency])*n)
    stays.push({name:'Hostel',unit,total:round(unit*(p.days-1)),source:low?'Hostelz starting rate':'Hostelz dorm benchmark'})
  }
  stays.sort((a,b)=>a.unit-b.unit)
  const flexible=journeys.find(o=>o.minutes<=Math.min(720,240*p.days))||journeys.reduce((a,b)=>a.minutes<=b.minutes?a:b)
  let journey=p.transport==='Any'?flexible:journeys.find(o=>o.name===p.transport)||journeys[0], stay=stays.find(o=>o.name===p.stay)||stays[0]
  if(p.prices?.destinationId===destination.id){
    const {transport,travelTotal,stay:type,stayTotal}=p.prices
    if(transport===journey.name&&travelTotal!=null)journey={...journey,total:travelTotal,unit:round(travelTotal/n),fuel:0,source:'User entered'}
    if(type===stay.name&&stayTotal!=null&&p.days>1)stay={...stay,total:stayTotal,unit:round(stayTotal/(p.days-1)),source:'User entered'}
  }
  const costs={'Return travel excluding fuel':round(journey.total-journey.fuel),Fuel:journey.fuel,Accommodation:stay.total,
    Food:round(destination.food*rate*n*p.days),'Local travel':round(destination.localCost*rate*n*p.days),Extras:p.extras}
  const subtotal=Object.values(costs).reduce((a,b)=>a+b,0)
  costs.Reserve=round(subtotal*p.contingency/100)
  const total=round(subtotal+costs.Reserve),remaining=round(p.budget-total)
  const reasons=[remaining>=0?'Within budget before tickets':'Over budget']
  const style=destination.styles.split(', ').includes(p.style)
  if(style)reasons.push(styles[p.style]||p.style)
  const interests=p.interests??[]
  const matches=interests.filter(code=>destination.sights.some(a=>a.category===code)).length
  if(matches)reasons.push(matches+' interest matches')
  if(destination.season.split(',').includes(String(Number(p.startDate.slice(5,7)))))reasons.push('Suggested month')
  if(p.climate===destination.climate)reasons.push(p.climate+' climate')
  const warning=[p.transport!=='Any'&&p.transport!==journey.name?'Preferred mode unavailable. Showing '+journey.name+'.':'',
    remaining<0?'Over budget. Compare the cost breakdown before choosing.':''].filter(Boolean).join(' ')
  const summary={costs,total,remaining,daily:round(total/p.days),perPerson:round(total/n),percent:round(total*100/p.budget),exchange:{source:'Frankfurter snapshot',date:snapshotDate,value:rate},
    warning,journey,stay,offers:{journeys,stays,source:'Local estimates · '+(direct==null?'Unknown origin, assuming 1,800 km':Math.round(km)+' km straight line')}}
  const rank=(remaining>=0?35:0)+(style?25:0)+(interests.length?15*matches/interests.length:0)+(reasons.includes('Suggested month')?10:0)+(p.climate===destination.climate?10:0)+(journey.minutes<360?5:0)
  return {destination,local:true,score:Math.round(100*rank/(50+(interests.length?15:0)+(p.style==='Any'?0:25)+(p.climate==='Any'?0:10))),reasons,plan:{summary,days:[]}}
}
export function previews(p,city){
  const list=city?editorial.filter(c=>c.name===city.name&&c.country===city.country):editorial
  return list.map(d=>preview(d,p)).sort((a,b)=>b.score-a.score)
}

export function scheduleRequest(p,plan){
  return {preferences:payload(p),days:plan.days.map(day=>day.activities.map(a=>a.id))}
}
