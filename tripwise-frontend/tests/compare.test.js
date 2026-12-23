import test from 'node:test'
import assert from 'node:assert/strict'
import {lowerCosts,orderOptions,roundMinutes,duration} from '../src/compare.js'
import {dayRoutes} from '../src/connections.js'
import {calendar} from '../src/travel.js'

test('price order uses personal quotes, preserves source order and places unknowns last',()=>{
  const offers=[{name:'Flight',total:100,minutes:60},{name:'Bus',total:50,minutes:150},{name:'Train'}]
  const current={name:'Flight',total:30}
  assert.equal(orderOptions(offers,current,'price')[0].name,'Flight')
  assert.equal(orderOptions(offers,{...current,total:160},'price')[0].name,'Bus')
  assert.equal(orderOptions(offers,current,'time')[2].name,'Train')
  assert.equal(offers[0].total,100)
})

test('comparison respects asymmetric routes and missing times',()=>{
  assert.equal(duration(roundMinutes({journey:{name:'Car',minutes:100},offers:{road:{returnMinutes:85}}})),'3h 5m')
  assert.equal(roundMinutes({journey:{}}),null)
})

test('day routes keep every stop in order within the mobile waypoint limit',()=>{
  const stops=Array.from({length:7},(_,i)=>({latitude:i,longitude:2}))
  const routes=dayRoutes(stops,true).map(r=>new URL(r.href).searchParams)
  assert.equal(routes[0].get('waypoints'),'1,2|2,2|3,2')
  assert.equal(routes[0].get('destination'),routes[1].get('origin'))
  assert.equal(routes[1].get('destination'),'6,2')
  assert.equal(routes[1].get('travelmode'),'driving')
  assert.deepEqual(dayRoutes([{},stops[1]],false),[])
})

test('guest calendar includes the actual stop and stable destination and date identity',()=>{
  const a={name:'Museum',latitude:1,longitude:2,id:5,travelMinutes:10,durationMinutes:30}
  const file=calendar({destination:{id:7,name:'City'},preferences:{startDate:'2027-05-04'},plan:{days:[{activities:[a]}]}})
  assert.match(file,/UID:trip-7-2027-05-04-5@/)
  assert.ok(file.includes('GEO:1;2'))
})

test('budget suggestions skip unsupported modes and compare against entered prices',()=>{
  const summary={journey:{name:'Flight',total:110},stay:{name:'Hotel',total:200},
    offers:{journeys:[{name:'Combined',total:5},{name:'Flight',total:10},{name:'Bus',total:90}],
      stays:[{name:'Hostel',total:null},{name:'Apartment',total:120}]}}
  assert.deepEqual(lowerCosts(summary),[
    {section:'Stay',name:'Apartment',difference:80},
    {section:'Transport',name:'Bus',difference:20}
  ])
})
