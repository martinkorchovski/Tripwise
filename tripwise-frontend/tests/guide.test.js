import test from 'node:test'
import assert from 'node:assert/strict'
import cities from '../src/editorial.json' with {type:'json'}
import {rankIdeas,visitIdea,placeSearch,swapDays} from '../src/guide.js'

test('every catalogue stop has an individual visit idea and city-specific map query',()=>{
  const tips=new Set()
  for(const city of cities)for(const stop of city.sights){
    const tip=visitIdea(city,stop)
    assert.ok(tip.length>30,stop.name)
    assert.ok(!tips.has(tip),tip)
    tips.add(tip)
    assert.equal(new URL(placeSearch(city,stop)).searchParams.get('query'),[stop.name,city.name,city.country].join(', '))
  }
})
test('suggestions preserve planner order without interests and support explicit priorities',()=>{
  const a={price:10,durationMinutes:20,category:'ART'}, b={price:0,durationMinutes:45,category:'NATURE'}
  const list=[a,b]
  assert.deepEqual(rankIdeas(list,[]),[a,b])
  assert.deepEqual(rankIdeas(list,['NATURE']),[b,a])
  assert.deepEqual(rankIdeas(list,[],'Lowest cost'),[b,a])
  assert.deepEqual(rankIdeas(list,['NATURE'],'Shortest visit'),[a,b])
  assert.deepEqual(list,[a,b])
})
test('swapping two stops leaves unrelated days and original schedule intact',()=>{
  const original=[[1,2],[],[3,4]]
  assert.deepEqual(swapDays(original,2,3),[[1,3],[],[2,4]])
  assert.deepEqual(original,[[1,2],[],[3,4]])
})
