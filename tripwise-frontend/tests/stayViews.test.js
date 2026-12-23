import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import destinations from '../src/editorial.json' with {type:'json'}
import views from '../src/stayViews.json' with {type:'json'}

test('all cities have distinct local stay photos with a source link',()=>{
  const seen=new Set()
  for(const {name} of destinations){
    assert.ok(views[name]?.length,name)
    for(const {src,source} of views[name]){
      assert.match(source,/^https:\/\/unsplash\.com\/photos\//)
      assert.ok(!seen.has(src),src)
      seen.add(src)
      const image=readFileSync(new URL('../public/stays/views/'+src+'.jpg',import.meta.url))
      assert.equal(image.readUInt16BE(0),0xffd8)
    }
  }
})
