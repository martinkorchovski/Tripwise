import {test} from 'node:test'
import assert from 'node:assert/strict'
import {initial,filterMatches} from '../src/api.js'
import {convert,hasChanges,localDate,matchesCity,validPlan,dateRange} from '../src/planning.js'
import {preview,editorial} from '../src/catalog.js'
import {searches} from '../src/connections.js'

test('new drafts require meaningful changes and valid fields',()=>{
  assert.ok(validPlan(initial))
  assert.equal(hasChanges({...initial,interests:[...initial.interests]},initial),false)
  assert.ok(hasChanges({...initial,travellers:3},initial))
  assert.equal(hasChanges(convert(initial,'USD'),initial),false)
  for(const patch of [{days:15},{budget:-1},{startDate:'2029-02-29'},{travellers:0},{currency:'XYZ'},{interests:'invalid'},{destinationId:'bad'}])
    assert.equal(validPlan({...initial,...patch}),false)
})
test('city search ignores case, accents and known aliases',()=>{
  for(const [text,name] of [['LISBOA','Lisbon'],['Praha','Prague'],['roma','Rome'],['sao','São Paulo']])
    assert.ok(matchesCity({name,country:''},text))
  assert.ok(!matchesCity(editorial[0],'unsupported'))
})
test('currency converts monetary inputs using rates relative to EUR',()=>{
  const p={...initial,fuelPrice:2,extras:40,parking:5,tolls:12}
  const next=convert(p,'MKD')
  for(const k of ['budget','fuelPrice','extras','parking','tolls'])assert.equal(next[k],p[k]*61.5)
  for(const k of ['roadKm','days','consumption','contingency'])assert.equal(next[k],p[k])
  assert.deepEqual(convert(next,'EUR'),p)
  assert.equal(convert(p,'USD',{USD:{value:1.2}}).budget,1800)
})
test('estimated budget boundary uses the displayed group total including reserve',()=>{
  const m=preview(editorial[0],initial)
  const result=budget=>filterMatches([preview(editorial[0],{...initial,budget})],'','Cost',true)
  assert.equal(result(m.plan.summary.total).length,1)
  assert.equal(result(m.plan.summary.total-.01).length,0)
})
test('calendar and stay search preserve date range and room count',()=>{
  assert.equal(localDate(new Date(2028,1,29,23,45)),'2028-02-29')
  const p={...initial,startDate:'2028-02-28',days:3,travellers:3}
  assert.equal(dateRange(p),'28 Feb 2028 – 1 Mar 2028')
  const url=new URL(searches('Stay',p.departure,editorial[0],false,p)[0][1])
  assert.equal(url.hostname,'www.booking.com')
  assert.equal(url.searchParams.get('checkout'),'2028-03-01')
  assert.equal(url.searchParams.get('no_rooms'),'2')
  assert.equal(url.searchParams.get('group_adults'),'3')
})
test('offline catalogue has unique destinations, usable coordinates and distinct sights',()=>{
  assert.equal(new Set(editorial.map(c=>c.name+c.country)).size,editorial.length)
  for(const city of editorial){
    assert.ok(city.sights.length>0)
    assert.equal(new Set(city.sights.map(a=>a.name)).size,city.sights.length)
    assert.ok(city.season.split(',').every(m=>+m>=1&&+m<=12))
    for(const point of [city,...city.sights])assert.ok(Math.abs(point.latitude)<=90&&Math.abs(point.longitude)<=180)
  }
})
test('manual totals follow currency and stay bound to their destination and type',()=>{
  const city=editorial[0]
  const p={...initial,stay:'Apartment',transport:'Car',prices:{destinationId:city.id,stay:'Apartment',stayTotal:160,transport:'Car',travelTotal:100}}
  const summary=preview(city,p).plan.summary
  assert.equal(summary.stay.total,160)
  assert.equal(summary.costs.Fuel,0)
  assert.equal(summary.journey.total,100)
  assert.notEqual(preview(city,{...p,stay:'Hotel'}).plan.summary.stay.source,'User entered')
  assert.notEqual(preview(editorial[1],p).plan.summary.stay.source,'User entered')
  assert.equal(convert(p,'MKD').prices.stayTotal,9840)
  assert.equal(convert(p,'MKD').prices.travelTotal,6150)
})
test('accommodation searches match the chosen property type and dates',()=>{
  const providers={Hotel:['Expedia'],Guesthouse:[],Hostel:['Hostelworld'],Apartment:['Airbnb'],Resort:['Expedia']}
  for(const [stay,names] of Object.entries(providers)){
    const links=searches('Stay','Skopje',{name:'Rome',country:'Italy'},false,{...initial,stay,startDate:'2027-04-07'})
    assert.deepEqual(links.map(([name])=>name),['Booking.com',...names,'Area map'])
    for(const [,url] of links)assert.equal(new URL(url).protocol,'https:')
    if(stay==='Apartment'){
      const air=new URL(links[1][1])
      assert.equal(air.pathname,'/s/Rome--Italy/homes')
      assert.deepEqual(Object.fromEntries(air.searchParams),{checkin:'2027-04-07',checkout:'2027-04-11',adults:'2'})
    }
  }
})
