import test from 'node:test'
import assert from 'node:assert/strict'
import {api,session,filterMatches,money} from '../src/api.js'

const sample=[
  {destination:{name:'Rome',region:'Lazio'},plan:{summary:{total:600,remaining:-100,journey:{minutes:100}}},score:55},
  {destination:{name:'Prague',styles:'Culture'},plan:{summary:{total:400,remaining:100,journey:{minutes:300}}},score:90}
]
test('city, region and style search',()=>{
  for(const q of [' rome ','LAZIO'])assert.equal(filterMatches(sample,q,'Cost',false)[0].destination.name,'Rome')
  assert.equal(filterMatches(sample,'culture','Match',false).length,1)
})
test('comparison can prioritize cost, match or travel time',()=>{
  for(const sort of ['Cost','Match','Budget'])assert.equal(filterMatches(sample,'',sort,false)[0].destination.name,'Prague')
  assert.equal(filterMatches(sample,'','Journey',false)[0].destination.name,'Rome')
  assert.equal(filterMatches(sample,'','Cost',true).length,1)
})
test('currency formatting',()=>assert.match(money(-1234.5,'EUR'),/1,234.50/))
test('registration, login, saved trip, activity removal and logout use the API contract',async t=>{
  const fn=t.mock.method(globalThis,'fetch',async()=>Response.json({id:7}))
  await api('/auth/register','POST',{email:'test@example.org'})
  await api('/auth/login','POST',{})
  session('test-only')
  await api('/trips','POST',{days:2})
  await api('/trips/7/activities/2','DELETE')
  await api('/auth/logout','POST')
  session('')
  await api('/destinations')
  const requests=fn.mock.calls.map(c=>c.arguments)
  assert.equal(requests[2][1].headers.Authorization,'Bearer test-only')
  assert.equal(requests[3][1].method,'DELETE')
  assert.equal(requests[3][0],'/api/trips/7/activities/2')
  assert.equal(requests[5][1].headers.Authorization,undefined)
})
test('validation errors include details',async t=>{
  t.mock.method(globalThis,'fetch',async()=>Response.json({message:'Invalid',details:{days:'out of range'}},{status:400}))
  await assert.rejects(api('/trips'),/days out of range/)
})
