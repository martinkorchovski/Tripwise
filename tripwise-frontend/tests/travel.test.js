import {test} from 'node:test'
import assert from 'node:assert/strict'
import {calendar,currencies,daysFrom,findTrips,readDraft,schedule,storeDraft} from '../src/travel.js'
import {filterMatches,money,api,session} from '../src/api.js'

const trip={id:4,destination:{name:'Tokyo, Japan'},preferences:{startDate:'2028-02-28',days:2,style:'Food',departure:'Zürich'},
  plan:{days:[{activities:[{id:2,name:'Tea; tour, café\n'+('東京'.repeat(25)),travelMinutes:15,durationMinutes:60},
    {id:3,name:'Gallery',travelMinutes:12,durationMinutes:30}]},{activities:[]}]}}
test('day arithmetic preserves leap days and year transitions',()=>{
  assert.equal(daysFrom('2028-02-28',1),'2028-02-29')
  assert.equal(daysFrom('2026-12-31',1),'2027-01-01')
})
test('planning times account for travel in the saved order',()=>{
  assert.deepEqual(schedule(trip.plan.days[0]).map(a=>[a.start,a.end]),[['09:15','10:15'],['10:27','10:57']])
})
test('calendar uses local destination times, escaped values and folded UTF-8 lines',()=>{
  const file=calendar(trip,new Date('2026-01-01T00:00:00Z'))
  assert.ok(file.includes('DTSTART:20280228T091500\r\n'))
  assert.ok(file.includes('SUMMARY:Tea\\; tour\\, café\\n'))
  assert.equal(file.match(/BEGIN:VEVENT/g).length,2)
  assert.ok(file.split('\r\n').every(line=>Buffer.byteLength(line)<=75))
})
test('dashboard matches international search and trip end date',()=>{
  assert.equal(findTrips([trip],'ZÜRICH','Upcoming or active','2028-02-29').length,1)
  assert.equal(findTrips([trip],'','Past','2028-03-01').length,1)
  assert.deepEqual(findTrips([trip],'Rome','All'),[])
})
test('drafts resume on their original step and are scoped to the member',()=>{
  const values=new Map()
  globalThis.sessionStorage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}
  const user={email:'first@example.org'}
  storeDraft(user,{departure:'Lisbon',interests:['ART']},7)
  assert.equal(readDraft(user).step,7)
  assert.equal(readDraft({email:'second@example.org'}),null)
  storeDraft(user,{departure:'Lisbon'},1)
  assert.deepEqual(readDraft(user).p.interests,[])
  storeDraft(user,null)
  assert.equal(readDraft(user),null)
  delete globalThis.sessionStorage
})
test('name sorting and supported currencies',()=>{
  const cities=['Tokyo','Lisbon'].map(name=>({destination:{name},plan:{summary:{}}}))
  assert.equal(filterMatches(cities,'','Name',false)[0].destination.name,'Lisbon')
  assert.equal(currencies.length,10)
  currencies.forEach(code=>assert.ok(money(42,code).includes('42')))
})
test('private response arriving after logout is discarded',async t=>{
  session('mock')
  t.mock.method(globalThis,'fetch',async()=>{session('');return Response.json({cities:[]})})
  await assert.rejects(api('/saved'),/Session changed/)
})
test('unreachable server reports recovery instructions',async t=>{
  t.mock.method(globalThis,'fetch',async()=>{throw Error('offline')})
  await assert.rejects(api('/trips'),/port 8080/)
})
