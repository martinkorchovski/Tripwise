import {localDate,fold} from './planning.js'
import {daysFrom} from './travel.js'
let token = ''
export function session(value) { token = value }
export async function api(path, method = 'GET', body, signal) {
  // Public quotes must still work when an account token has expired.
  const publicRequest=['/trips/preview','/recommendations','/auth/login','/auth/register','/providers/route'].includes(path)
    ||method==='GET'&&/^\/(categories|destinations|attractions|providers)(?:[/?]|$)/.test(path)
  const owner=publicRequest?'':token
  let res
  try {
    res = await fetch('/api' + path, {
      method, headers: {
        ...(owner && { Authorization: 'Bearer ' + owner }),
        ...(body && { 'Content-Type': 'application/json' })
      }, body: body && JSON.stringify(body), signal: signal?AbortSignal.any([signal,AbortSignal.timeout(20000)]):AbortSignal.timeout(20000)
    })
  } catch (e) { if(signal?.aborted)throw e; throw Object.assign(Error('Connection lost. Check your network or local server on port 8080 and retry.'),{unavailable:true}) }
  const data = await res.json().catch(() => null)
  if(owner!==token&&owner) throw Error('Session changed. Please reopen the page.')
  if (!res.ok) {
    if(res.status===401&&owner){
      window.dispatchEvent(new CustomEvent('expired',{detail:path.startsWith('/auth/')?{}:{path,method,body}}))
      throw new DOMException('Session expired','AbortError')
    }
    if(res.status===401&&publicRequest&&!path.startsWith('/auth/'))
      throw Error('The planning service is out of date. Restart the TripWise server to continue.')
    const validation=res.status===400||res.status===422
    if(validation&&data?.details?.interests&&body?.interests?.length===0&&/must not be empty/i.test(data.details.interests))
      throw Object.assign(Error('This server still requires interests. Restart the updated TripWise backend and try again.'),{status:res.status})
    const details = Object.entries(data?.details || {}).map(([field, issue]) => field + ' ' + issue)
    throw Object.assign(Error([validation&&details.length?'Review your trip details':data?.message || (res.status >= 500 ? 'Trip service unavailable. Please retry.' : 'Request failed'), ...details].join(' · ')),{status:res.status,validation,unavailable:res.status>=500})
  }
  return data
}
export const initial = {
  departure:'Skopje',destinationId:null,startDate:daysFrom(localDate(),30),
  days:5,travellers:2,budget:1500,currency:'EUR',style:'Any',interests:[],stayLevel:'Standard',
  climate:'Any',pace:'Balanced',transport:'Any',stay:'Any',driving:false,roadKm:0,
  consumption:7,fuelPrice:1.7,tolls:0,parking:0,extras:0,contingency:5
}
export const money = (value,currency='EUR') => new Intl.NumberFormat('en-IE',{style:'currency',currency}).format(value)
export function filterMatches(list,query,sort,within) {
  const key = m => {
    const s = m.plan.summary
    if(sort==='Recommended')return (s.remaining<0?101:0)-m.score
    return ({Cost:s.total,Journey:s.journey.minutes,Rating:-m.rating,Budget:-s.remaining,Match:-m.score})[sort]
  }
  return list.filter(({destination:d,plan}) =>
    (!within || plan.summary.remaining>=0) &&
    fold([d.name,d.country,d.continent,d.region,d.styles,d.climate,d.season].join(' ')).includes(fold(query))
  ).sort((a,b)=>sort==='Name'?a.destination.name.localeCompare(b.destination.name):key(a)-key(b))
}
