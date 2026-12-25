import {daysFrom} from './travel.js'
export const airports={
  Amsterdam:'AMS',Budapest:'BUD',Istanbul:'IST',Porto:'OPO',Milan:'MXP',Venice:'VCE',Florence:'FLR',Dubrovnik:'DBV',Krakow:'KRK',Copenhagen:'CPH',Berlin:'BER',Madrid:'MAD',
  Skopje:'SKP',Prague:'PRG',Rome:'FCO',Barcelona:'BCN',Innsbruck:'INN',Ubud:'DPS',Hurghada:'HRG',
  'New York':'JFK','Rio de Janeiro':'GIG',Sydney:'SYD',Kyoto:'KIX',Lisbon:'LIS','Cape Town':'CPT',
  Nice:'NCE',London:'LHR',Paris:'CDG',Vienna:'VIE',Sofia:'SOF',Athens:'ATH',Tirana:'TIA',Ohrid:'OHD'
}
export function airport(city){
  const name=city.split(',')[0].trim().toLowerCase()
  return Object.entries(airports).find(([k])=>k.toLowerCase()===name)?.[1]||''
}
export function directions(origin,destination,reverse=false,mode='driving'){
  const link=new URL('https://www.google.com/maps/dir/')
  const [from,to]=reverse?[destination,origin]:[origin,destination]
  link.search=new URLSearchParams({api:'1',origin:from,destination:to,travelmode:mode}).toString()
  return link.href
}
// Booking.com search filters are hints. The provider may change or drop them.
const propertyTypes={Hotel:204,Apartment:201,Hostel:203,Guesthouse:208,Resort:226}
const providers={
  Flight:[['Google Flights','https://www.google.com/travel/flights'],['Skyscanner','https://www.skyscanner.com/'],['Wizz Air','https://www.wizzair.com/en-gb']],
  Bus:[['FlixBus','https://www.flixbus.com/'],['Busbud','https://www.busbud.com/']],
  Train:[['Deutsche Bahn','https://int.bahn.de/en'],['Trainline','https://www.thetrainline.com/']],
  Combined:[['Omio','https://www.omio.com/']],
  Stay:[['Booking.com','https://www.booking.com/'],['Expedia','https://www.expedia.com/Hotels']]
}
export function searches(mode,origin,city,reverse=false,p){
  const destination=city.name+', '+city.country
  if(mode==='Car')return [['Open in Google Maps',directions(origin,destination,reverse)]]
  const result=[...(providers[mode]||[])]
  if(['Bus','Train'].includes(mode))result.push(...providers.Combined)
  if(['Train','Combined','Bus'].includes(mode))result.push(['Transit directions',directions(origin,destination,reverse,'transit')])
  if(mode==='Flight'&&p?.startDate&&airport(origin)&&airport(city.name)){
    const [from,to]=reverse?[airport(city.name),airport(origin)]:[airport(origin),airport(city.name)]
    const day=date=>date.slice(2).replaceAll('-','')
    const dates=day(p.startDate)+'/'+day(daysFrom(p.startDate,p.days-1))
    const params=new URLSearchParams({adultsv2:p.travellers,cabinclass:'economy',rtn:'1',currency:p.currency})
    result[1]=['Skyscanner','https://www.skyscanner.com/transport/flights/'+from+'/'+to+'/'+dates+'/?'+params]
  }
  if(mode==='Bus'&&airport(origin)==='SKP')result.push(['Skopje station','https://skopjebus.mk/en/app/lines/'])
  if(mode==='Stay'&&p&&p.days>1){
    const url=new URL('https://www.booking.com/searchresults.html')
    url.search=new URLSearchParams({ss:destination,checkin:p.startDate,checkout:daysFrom(p.startDate,p.days-1),
      group_adults:p.travellers,no_rooms:p.stay==='Hostel'?1:Math.ceil(p.travellers/2),selected_currency:p.currency})
    if(Object.hasOwn(propertyTypes,p.stay))url.searchParams.set('nflt','ht_id='+propertyTypes[p.stay])
    result[0]=['Booking.com',url.href]
    if(p.stay==='Apartment'){
      const airbnb=new URL('https://www.airbnb.com/s/'+[city.name,city.country].map(v=>encodeURIComponent(v.trim().replaceAll(' ','-'))).join('--')+'/homes')
      airbnb.search=new URLSearchParams({checkin:p.startDate,checkout:daysFrom(p.startDate,p.days-1),adults:p.travellers})
      result[1]=['Airbnb',airbnb.href]
    }else if(p.stay==='Hostel')result[1]=['Hostelworld','https://www.hostelworld.com/']
    else if(p.stay==='Guesthouse')result.pop()
  }
  if(mode==='Stay'){
    const url=new URL('https://www.google.com/maps/search/')
    url.search=new URLSearchParams({api:'1',query:'Accommodation in '+destination})
    result.push(['Area map',url.href])
  }
  return result
}

// Mobile Maps supports up to three intermediate stops per link.
export function dayRoutes(stops,driving){
  if(stops.some(a=>!Number.isFinite(a.latitude)||!Number.isFinite(a.longitude)))return []
  const points=stops.map(a=>[a.latitude,a.longitude].join(','))
  const routes=[]
  for(let i=0;i<points.length-1;i+=4){
    const leg=points.slice(i,i+5)
    const url=new URL(directions(leg[0],leg.at(-1),false,driving?'driving':'walking'))
    if(leg.length>2)url.searchParams.set('waypoints',leg.slice(1,-1).join('|'))
    routes.push({first:i+1,last:i+leg.length,href:url.href})
  }
  return routes
}
