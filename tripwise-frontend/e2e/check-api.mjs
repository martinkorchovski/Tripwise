// Uses the same-origin Vite proxy. No credentials or response bodies are logged.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {initial} from '../src/api.js'

async function request(path,{token,body,method=body?'POST':'GET',expected}={}){
  const response=await fetch('http://localhost:'+Number(process.env.TW_WEB_PORT||5173)+'/api'+path,{
    method,redirect:'error',signal:AbortSignal.timeout(25000),
    headers:{...(token&&{Authorization:'Bearer '+token}),...(body&&{'Content-Type':'application/json'})},
    body:body&&JSON.stringify(body)
  })
  assert.ok(expected?response.status===expected:response.ok,method+' '+path+' returned '+response.status)
  console.log(method,path,response.status)
  if(expected>=400)return
  const text=await response.text()
  if(text.length){
    assert.ok(response.headers.get('content-type')?.includes('json'),'Expected a JSON response')
    return JSON.parse(text)
  }
}
async function account(){
  const email=randomUUID()+'@example.org',password=randomUUID()
  const user=await request('/auth/register',{body:{firstName:'Travel',lastName:'Test',email,password}})
  assert.equal(user.role,'USER')
  const {token}=await request('/auth/login',{body:{email,password}})
  assert.ok(token)
  const me=await request('/auth/me',{token})
  assert.ok(me.email===email&&me.role==='USER')
  return token
}
async function verify(){
  const cities=await request('/destinations')
  const options=await request('/categories')
  assert.ok(cities.length>=13&&options.styles.includes('City breaks'))
  const body={...initial,departure:'Skopje',destinationId:null,days:5,travellers:2,budget:1500,currency:'EUR',style:'City breaks',interests:['FOOD','NATURE','ART'],transport:'Any'}
  assert.ok(body.interests.every(i=>options.interests.includes(i)))
  const matches=await request('/recommendations',{body})
  const city=matches.find(m=>m.plan.summary.remaining>=0&&m.plan.summary.offers.journeys.length>1&&m.plan.days.some(day=>day.activities.length))
  assert.ok(city,'No affordable destination with activities and multiple travel options')
  const {journeys,stays}=city.plan.summary.offers
  assert.ok(stays.length>1)
  console.log('Destinations',cities.length,'matches',matches.length,'modes',journeys.length,'stays',stays.length)
  const chosen={...body,destinationId:city.destination.id,transport:journeys[0].name,stay:stays[0].name}
  const [match]=await request('/recommendations',{body:chosen})
  assert.equal(match.plan.summary.journey.name,chosen.transport)
  assert.equal(match.plan.summary.stay.name,chosen.stay)
  const activities=plan=>plan.days.flatMap(day=>day.activities)
  if(process.env.TRIPWISE_TEST_DISPOSABLE!=='yes'){
    console.log('Public checks only. Account checks require disposable browser profile.')
    return
  }
  const token=await account(),other=await account()
  const trip=await request('/trips',{token,body:chosen})
  assert.ok(Number.isSafeInteger(trip.id))
  const path='/trips/'+trip.id
  assert.equal(trip.plan.days.length,5)
  assert.equal(trip.plan.summary.total,match.plan.summary.total)
  await request(path,{token:other,expected:404})
  const activity=activities(trip.plan)[0]
  assert.ok(activity&&Number.isFinite(activity.latitude)&&Number.isFinite(activity.longitude))
  const edited=await request(path+'/activities/'+activity.id,{token,method:'DELETE'})
  assert.equal(activities(edited.plan).length,activities(trip.plan).length-1)
  assert.ok(edited.plan.summary.total<=trip.plan.summary.total)
  const saved=await request(path,{token})
  assert.ok(!activities(saved.plan).some(a=>a.id===activity.id))
  assert.ok(Math.abs(saved.plan.summary.total+saved.plan.summary.remaining-chosen.budget)<.011)
  for(const auth of [token,other]){
    await request('/auth/logout',{token:auth,method:'POST'})
    await request('/auth/me',{token:auth,expected:401})
  }
}
verify().catch(error=>{
  console.error('Check failed.',error.message,error.cause?.code||'')
  process.exitCode=1
})
