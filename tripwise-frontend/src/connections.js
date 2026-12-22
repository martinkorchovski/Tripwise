export const airports={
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
const providers={
  Flight:[['Google Flights','https://www.google.com/travel/flights'],['Skyscanner','https://www.skyscanner.com/']],
  Bus:[['FlixBus','https://www.flixbus.com/'],['Busbud','https://www.busbud.com/']],
  Train:[['Deutsche Bahn','https://int.bahn.de/en'],['Trainline','https://www.thetrainline.com/']],
  Combined:[['Omio','https://www.omio.com/']],
  Stay:[['Booking.com','https://www.booking.com/'],['Expedia','https://www.expedia.com/']]
}
export function searches(mode,origin,city,reverse=false){
  const destination=city.name+', '+city.country
  if(mode==='Car')return [['Open in Google Maps',directions(origin,destination,reverse)]]
  const result=[...(providers[mode]||[])]
  if(['Train','Combined','Bus'].includes(mode))result.push(['Transit directions',directions(origin,destination,reverse,'transit')])
  if(mode==='Bus'&&airport(origin)==='SKP')result.push(['Skopje station','https://skopjebus.mk/en/app/lines/'])
  if(mode==='Stay'){
    const url=new URL('https://www.google.com/maps/search/')
    url.search=new URLSearchParams({api:'1',query:'Accommodation in '+destination})
    result.push(['Area map',url.href])
  }
  return result
}
