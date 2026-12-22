import {test} from 'node:test'
import assert from 'node:assert/strict'
import {airport,directions,searches} from '../src/connections.js'
import {initial} from '../src/api.js'
import {editorial,preview,previews,localOptions,cleanOptions,payload,resolveCity,withInterests} from '../src/catalog.js'
import {createServer} from 'vite'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'

test('local previews stay separate from database records',()=>{
  assert.equal(previews(initial).length,16)
  assert.equal(editorial.flatMap(d=>d.sights).length,80)
  for(const d of editorial){
    assert.throws(()=>payload({...initial,destinationId:d.id}))
    const m=preview(d,initial)
    assert.ok(m.score>=0&&m.score<=100)
    assert.ok(m.local)
    const s=m.plan.summary
    assert.equal(s.total,Number(Object.values(s.costs).reduce((a,b)=>a+b).toFixed(2)))
    assert.equal(resolveCity(d.id,[{...d,id:100}]).id,100)
  }
})
test('empty metadata and interest aliases preserve valid categories',()=>{
  assert.deepEqual(cleanOptions({styles:[],interests:[]}),localOptions)
  const data=payload(withInterests(initial,['Architecture','Photography','Hiking','Food']))
  assert.deepEqual(data.interests,['LANDMARK','NATURE','FOOD'])
  assert.equal(data.interestLabels,undefined)
})
test('selected round trips and stays update the group budget',()=>{
  const d=editorial[0]
  const totals=new Set()
  for(const transport of ['Train','Bus','Car','Flight']){
    const s=preview(d,{...initial,transport,stay:'Hostel'}).plan.summary
    assert.equal(s.journey.name,transport)
    assert.equal(s.stay.name,'Hostel')
    assert.equal(s.stay.total,s.stay.unit*4)
    totals.add(s.total)
  }
  assert.equal(totals.size,4)
})
test('Skopje flexible search preserves group settings and interests through selection',()=>{
  const search=withInterests({...initial,style:'City breaks'},['Food','Nature','Culture'])
  const data=payload(search)
  assert.deepEqual(data.interests,['FOOD','NATURE','ART'])
  assert.deepEqual([data.departure,data.destinationId,data.travellers,data.days,data.budget,data.transport],['Skopje',null,2,5,1500,'Any'])
  const result=previews(search).find(m=>m.destination.name==='Prague')
  const picked=preview(result.destination,{...search,transport:'Flight',stay:'Hotel'}).plan.summary
  assert.equal(picked.journey.name,'Flight')
  assert.equal(picked.stay.name,'Hotel')
  assert.ok(Math.abs(picked.remaining+picked.total-1500)<0.01)
})

test('Skopje and Prague navigation preserves Unicode, reverses correctly and uses fixed hosts',()=>{
  const prague=editorial.find(c=>c.name==='Prague')
  assert.equal(airport('Skopje, North Macedonia'),'SKP')
  assert.equal(airport(prague.name),'PRG')
  const reverse=new URL(searches('Car','Skopje',prague,true)[0][1])
  assert.equal(reverse.origin,'https://www.google.com')
  assert.equal(reverse.searchParams.get('origin'),'Prague, Czechia')
  assert.equal(reverse.searchParams.get('destination'),'Skopje')
  assert.equal(reverse.searchParams.get('travelmode'),'driving')
  const international=new URL(directions('München & Co','Český Krumlov'))
  assert.equal(international.searchParams.get('origin'),'München & Co')
  assert.equal(international.searchParams.get('api'),'1')
  for(const mode of ['Bus','Flight','Train','Stay','Combined']){
    const links=searches(mode,'Skopje',prague)
    assert.ok(links.length)
    assert.ok(links.every(([,url])=>new URL(url).protocol==='https:'))
  }
})

test('React renders public routes, planner steps and local estimates',async()=>{
  const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},oxc:{jsx:{runtime:'automatic'}}})
  try{
    const load=name=>server.ssrLoadModule('/src/'+name)
    const {default:App}=await load('App.jsx')
    for(const [page,label] of Object.entries({home:'Find trips',how:'Make it your adventure',privacy:'session storage',sources:'Data sources',about:'About TripWise','inspiration/beach':'Mediterranean beaches',inspiration:'Explore collection',login:'Welcome back',register:'Create your account',plan:'Where &amp; when'})){
      globalThis.location={hash:'#'+page}
      assert.ok(render(h(App)).includes(label),page)
    }
    const {Workspace}=await load('context.js')
    const {default:JourneyBar}=await load('JourneyBar.jsx')
    const estimate=render(h(JourneyBar,{p:{...initial,transport:'Train',stay:'Hotel'},city:editorial[0]}))
    assert.match(estimate,/excludes tickets/)
    assert.match(estimate,/Train/)
    assert.match(estimate,/Hotel/)
    assert.match(estimate,/left|over budget/)
    for(const partial of [{budget:NaN},{interests:[]},{startDate:''},{days:0},{departure:''}]){
      assert.match(render(h(JourneyBar,{p:{...initial,...partial},city:editorial[0]})),/Complete preferences/)
    }
    const {Form}=await load('Controls.jsx')
    const {default:Explore,Details,Budget}=await load('Explore.jsx')
    const {default:Comparison}=await load('Comparison.jsx')
    const value={preferences:initial,cities:editorial,saved:{cities:[],sights:[]}}
    const display=(component,props)=>render(h(Workspace.Provider,{value},h(component,{p:initial,...props})))
    for(const [i,label] of ['Leaving from','Travellers','Photography','Flight','Explore matches'].entries()){
      assert.ok(display(Form,{startStep:i+1,cities:editorial,categories:localOptions}).includes(label),label)
    }
    const d=editorial[0],match=preview(d,initial),s=match.plan.summary
    assert.match(display(Explore,{matches:previews(initial)}),/Offline estimates/)
    assert.match(display(Details,{match,sights:d.sights}),/Select Train/)
    const hotels=display(Comparison,{d,s,stay:true})
    assert.match(hotels,/Select Hotel/)
    assert.match(hotels,/Booking.com/)
    const transport=display(Comparison,{d,s,stay:false})
    for(const text of ['Open in Google Maps','FlixBus','Deutsche Bahn','Google Flights','Demo fare'])assert.ok(transport.includes(text),text)
    assert.ok(!transport.includes('Verified routing data'))
    const routed={...s,offers:{...s.offers,road:{outboundKm:900,returnKm:910,outboundMinutes:620,returnMinutes:630,fetched:'2026-12-01T00:00:00Z'}}}
    assert.match(display(Comparison,{d,s:routed,stay:false}),/1810.0 km/)
    assert.match(display(Comparison,{d,s:routed,stay:false}),/Verified routing data/)
    assert.match(display(Budget,{summary:s}),/Budget used/)
    const {default:Itinerary}=await load('Itinerary.jsx')
    const trip={id:1,destination:{...d,id:1},preferences:{...initial,days:1},plan:{
      summary:s,dailyCosts:[s.total],days:[{distanceKm:2,minutes:120,travelMinutes:30,tickets:36,
        activities:[{...d.sights[0],id:1,tickets:36,travelMinutes:15}]}]
    }}
    const html=display(Itinerary,{trip})
    for(const label of ['Colosseum','09:15','Replace','Remove','Add activity','Map of Rome','Download calendar'])
      assert.ok(html.includes(label),label)
  }finally{delete globalThis.location;await server.close()}
})
