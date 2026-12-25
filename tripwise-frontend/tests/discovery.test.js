import {ideasFor,themes} from '../src/inspiration.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {airport,directions,searches} from '../src/connections.js'
import {initial} from '../src/api.js'
import {availablePreferences,labelsFor,editorial,preview,previews,localOptions,cleanOptions,payload,resolveCity,withInterests} from '../src/catalog.js'
import {createServer} from 'vite'
import {createElement as h} from 'react'
import {renderToStaticMarkup as render} from 'react-dom/server'

test('local previews stay separate from database records',()=>{
  assert.equal(previews(initial).length,31)
  assert.equal(editorial.flatMap(d=>d.sights).length,155)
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
    for(const [page,label] of Object.entries({home:'Find my trip',how:'Make it your adventure',privacy:'session storage',sources:'Sources &amp; estimates',about:'About TripWise','inspiration/beach':'Beach holidays',inspiration:'Explore collection',login:'Welcome back',register:'Create your account',plan:'Trip details'})){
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
    for(const partial of [{budget:NaN},{startDate:''},{days:0},{departure:''}]){
      assert.match(render(h(JourneyBar,{p:{...initial,...partial},city:editorial[0]})),/Complete preferences/)
    }
    const {Form,Progress}=await load('Controls.jsx')
    const {default:Explore,Details,Budget}=await load('Explore.jsx')
    const {default:Comparison}=await load('Comparison.jsx')
    const value={preferences:initial,cities:editorial,saved:{cities:[],sights:[]}}
    const display=(component,props)=>render(h(Workspace.Provider,{value},h(component,{p:initial,...props})))
    for(const [i,labels] of [['From','Return'],['Travellers','Total trip budget','Architecture','Flight','Reserve %','Continue']].entries()){
      const html=display(Form,{startStep:i+1,cities:editorial,categories:localOptions})
      const steps=display(Progress,{step:i+1})
      assert.equal(steps.match(/<li /g)?.length,3)
      assert.equal(steps.match(/class="done"/g)?.length||0,i)
      assert.match(steps,/Back/)
      for(const label of labels)assert.ok(html.includes(label),label)
    }
    const d=editorial[0],match=preview(d,initial),s=match.plan.summary
    const results=display(Explore,{matches:previews(initial)})
    assert.match(results,/Offline estimates/)
    assert.match(results,/estimated for/)
    assert.doesNotMatch(results,/% match/)
    const review=display(Form,{startStep:2,p:{...initial,destinationId:d.id},cities:editorial,categories:localOptions})
    assert.match(review,/Rome, Italy/)
    assert.match(review,/Advanced preferences/)
    assert.doesNotMatch(review,/Any stay/)
    assert.match(display(Details,{match,sights:d.sights}),/Choose train/)
    const hotels=display(Comparison,{d,s,stay:true})
    assert.match(hotels,/Choose hotel/)
    assert.match(hotels,/Booking.com/)
    const transport=display(Comparison,{d,s,stay:false})
    for(const text of ['Open driving route in Google Maps','FlixBus','Deutsche Bahn','Google Flights','Estimated fare'])assert.ok(transport.includes(text),text)
    assert.ok(!transport.includes('Verified routing data'))
    const routed={...s,offers:{...s.offers,road:{outboundKm:900,returnKm:910,outboundMinutes:620,returnMinutes:630,fetched:'2026-12-01T00:00:00Z'}}}
    assert.match(display(Comparison,{d,s:routed,stay:false}),/1810.0 km/)
    assert.match(display(Comparison,{d,s:routed,stay:false}),/Verified routing data/)
    assert.match(display(Budget,{summary:s}),/Budget used/)
    const {default:Itinerary}=await load('Itinerary.jsx')
    const trip={id:1,destination:{...d,id:1},preferences:{...initial,days:1},plan:{
      summary:{...s,journey:{...s.journey,minutes:180}},dailyCosts:[s.total],days:[{distanceKm:2,minutes:120,travelMinutes:30,tickets:36,
        activities:[{...d.sights[0],id:1,tickets:36,travelMinutes:15}]}]
    }}
    const previewHtml=display(Itinerary,{trip,save:()=>{}})
    assert.match(previewHtml,/Save trip/)
    assert.match(previewHtml,/aria-current="step"[^>]*><b>3/)
    assert.doesNotMatch(previewHtml,/Replace/)
    assert.match(previewHtml,/Search flights on Skyscanner/)
    assert.match(previewHtml,/Check Wizz Air/)
    globalThis.sessionStorage={getItem:()=>JSON.stringify('Itinerary')}
    assert.match(display(Itinerary,{trip,save:()=>{}}),/Replace/)
    const html=display(Itinerary,{trip})
    delete globalThis.sessionStorage
    for(const label of ['Colosseum','12:15','Replace','Remove','Add activity','Map of Rome','Download calendar'])
      assert.ok(html.includes(label),label)
  }finally{delete globalThis.location;await server.close()}
})

test('Anywhere accepts absent and empty interests without inventing preferences',()=>{
  for(const interests of [undefined,[]]){
    const plan={...initial,interests,interestLabels:['History']}
    assert.deepEqual(payload(plan).interests,[])
    assert.deepEqual(labelsFor(plan),[])
    assert.deepEqual(availablePreferences(plan,localOptions).interests,[])
    for(const result of previews(plan)){
      assert.ok(Number.isFinite(result.score)&&result.score<=100)
      assert.ok(!result.reasons.some(r=>r.includes('interest')))
    }
  }
  assert.deepEqual(availablePreferences({...initial,interests:['HISTORY'],interestLabels:[]},localOptions).interests,['HISTORY'])
})

test('each theme has ten distinct supported bases and a stable URL',()=>{
  assert.equal(new Set(themes.map(t=>t[0])).size,14)
  for(const theme of themes){
    const ideas=ideasFor(theme,editorial,new Map(previews(initial).map(m=>[m.destination.id,m.plan.summary.total])))
    assert.equal(new Set(ideas.map(i=>i.city.id)).size,10,theme[1])
    assert.ok(ideas.every(i=>i.idea))
  }
})

test('affordable ideas rank whole trips and omit unavailable prices',()=>{
  const theme=themes.find(t=>t[0]==='affordable')
  const totals=new Map([[editorial[0].id,740],[editorial[1].id,425]])
  assert.deepEqual(ideasFor(theme,editorial,totals).map(i=>i.city.id),[editorial[1].id,editorial[0].id])
})
