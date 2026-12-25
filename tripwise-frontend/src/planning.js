import {daysFrom,currencies} from './travel.js'
export function localDate(date=new Date()){
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
}
export function dateRange(p){
  if(!p.startDate||!(p.days>=1&&p.days<=14))return ''
  const format=day=>new Date(day+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
  return format(p.startDate)+(p.days===1?'':' – '+format(daysFrom(p.startDate,p.days-1)))
}
export const travellers=n=>n+' traveller'+(n===1?'':'s')
export function fold(text){
  return text.normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase()
}
const aliases={krakow:'kraków cracow',milan:'milano',venice:'venezia',florence:'firenze',copenhagen:'kobenhavn københavn',rome:'roma',lisbon:'lisboa',prague:'praha',athens:'athina athína', 'new york':'nyc new york city', 'rio de janeiro':'rio',vienna:'wien',sofia:'sofiya'}
export function matchesCity(city,query){
  const q=fold(query),name=fold(city.name)
  return fold(city.name+', '+city.country).includes(q)||fold(aliases[name]||'').startsWith(q)
}
import snapshot from '../../tripwise-backend/src/main/resources/reference-rates.json' with {type:'json'}
export const sampleRates=snapshot.rates
export const snapshotDate=snapshot.date
export function convert(p,currency,rates){
  if(currency===p.currency)return p
  const rate=c=>rates?.[c]?.value??sampleRates[c]
  const ratio=rate(currency)/rate(p.currency)
  const next={...p,currency}
  for(const key of ['budget','fuelPrice','tolls','parking','extras']){
    next[key]=Math.round(p[key]*ratio*100)/100
  }
  if(p.prices){
    next.prices={...p.prices}
    for(const key of ['travelTotal','stayTotal'])if(p.prices[key]!=null)next.prices[key]=Math.round(p.prices[key]*ratio*100)/100
  }
  return next
}
export function validPlan(p){
  return !!p&&typeof p.departure==='string'&&!!p.departure.trim()&&currencies.includes(p.currency)
    &&typeof p.startDate==='string'&&/^\d{4}-\d\d-\d\d$/.test(p.startDate)&&Number.isFinite(Date.parse(p.startDate))
    &&daysFrom(p.startDate,0)===p.startDate
    &&(p.destinationId==null||Number.isSafeInteger(p.destinationId))
    &&p.days>=1&&p.days<=14&&Number.isInteger(p.days)&&p.travellers>=1&&p.travellers<=50&&Number.isInteger(p.travellers)
    &&(!p.prices||['travelTotal','stayTotal'].every(key=>p.prices[key]==null||Number.isFinite(p.prices[key])&&p.prices[key]>=0&&p.prices[key]<=1e9))
    &&Array.isArray(p.interests)&&p.interests.every(i=>typeof i==='string')
    &&(!p.interestLabels||(Array.isArray(p.interestLabels)&&p.interestLabels.every(i=>typeof i==="string")))&&p.budget>0&&p.budget<=1e9
    &&['budget','fuelPrice','extras','consumption','parking','tolls','contingency','roadKm'].every(k=>Number.isFinite(p[k])&&p[k]>=0)
    &&['transport','stay','style','climate','pace'].every(k=>typeof p[k]==='string')
}
export function loadSession(key,fallback){
  try{return JSON.parse(sessionStorage.getItem(key))??fallback}catch{return fallback}
}
export function keepSession(key,data){
  try{if(data==null)sessionStorage.removeItem(key);else sessionStorage.setItem(key,JSON.stringify(data))}catch{/* Private browsing */}
}

export function hasChanges(p,defaults,rates){
  if(p.currency!==defaults.currency)defaults=convert(defaults,p.currency,rates)
  return Object.keys(defaults).some(key=>JSON.stringify(p[key])!==JSON.stringify(defaults[key]))
    ||Boolean(p.journey?.fromAirport||p.journey?.toAirport||p.journey?.latitude!=null||p.journey?.cabin&&p.journey.cabin!=='Economy')
}

export function quoteTotal(amount,basis,p){
  const nights=p.days-1
  const units={total:1,person:p.travellers,night:nights,bed:nights*p.travellers}[basis]
  if(!Number.isSafeInteger(units)||units<1||!Number.isFinite(amount)||amount<0)return null
  const total=Math.round(amount*100)*units/100
  return total<=1e9?total:null
}
