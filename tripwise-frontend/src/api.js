let token = ''
export function session(value) { token = value }
export async function api(path, method = 'GET', body, signal) {
  const owner=token
  let res
  try {
    res = await fetch('/api' + path, {
      method, headers: {
        ...(token && { Authorization: 'Bearer ' + token }),
        ...(body && { 'Content-Type': 'application/json' })
      }, body: body && JSON.stringify(body), signal: signal?AbortSignal.any([signal,AbortSignal.timeout(20000)]):AbortSignal.timeout(20000)
    })
  } catch (e) { if(signal?.aborted)throw e; throw Object.assign(Error('Connection failed. Start the backend on port 8080 and retry.'),{unavailable:true}) }
  const data = await res.json().catch(() => null)
  if(owner!==token&&owner) throw Error('Session changed. Please reopen the page.')
  if (!res.ok) {
    if (res.status === 401 && token) window.dispatchEvent(new Event('expired'))
    const details = Object.entries(data?.details || {}).map(([field, issue]) => field + ' ' + issue)
    throw Object.assign(Error([data?.message || (res.status >= 500 ? 'Service unavailable. Check the backend on port 8080.' : 'Request failed'), ...details].join(' · ')),{unavailable:res.status>=500})
  }
  return data
}
export const initial = {
  departure:'Skopje',destinationId:null,startDate:new Date(Date.now()+86400000*30).toISOString().slice(0,10),
  days:5,travellers:2,budget:1500,currency:'EUR',style:'Any',interests:['HISTORY','NATURE'],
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
    [d.name,d.country,d.continent,d.region,d.styles,d.climate,d.season].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  ).sort((a,b)=>sort==='Name'?a.destination.name.localeCompare(b.destination.name):key(a)-key(b))
}
