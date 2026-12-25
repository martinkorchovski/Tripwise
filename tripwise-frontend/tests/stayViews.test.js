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

test('destination gallery supports at least three credited images per city',()=>{
  const photos=JSON.parse(readFileSync(new URL('../src/landmarks.json',import.meta.url)))
  for(const city of destinations){
    assert.ok(views[city.name].length+photos[city.name].length>=3,city.name)
    for(const photo of photos[city.name]){
      assert.ok(photo.author&&photo.file&&photo.license)
      assert.ok(['thumb.wikimedia.org','upload.wikimedia.org'].includes(new URL(photo.src).hostname))
      if(photo.stop)assert.ok(city.sights.some(a=>a.name===photo.stop))
    }
  }
})

test('stay cards use different credited photographs for every destination and category',()=>{
  const catalog=JSON.parse(readFileSync(new URL('../src/stayPhotos.json',import.meta.url)))
  const files=new Set(),sources=new Set(),bytes=new Set()
  for(const {name} of destinations){
    for(const type of ['Hotel','Apartment','Guesthouse','Hostel','Resort']){
      const photo=catalog[name][type]
      assert.ok(photo.subject)
      assert.ok(['unsplash.com','commons.wikimedia.org'].includes(new URL(photo.source).hostname))
      if(photo.source.includes('wikimedia.org'))assert.ok(photo.author&&photo.license&&photo.link)
      const data=readFileSync(new URL('../public/'+photo.file,import.meta.url))
      assert.equal(data.readUInt16BE(0),0xffd8)
      files.add(photo.file)
      sources.add(photo.source)
      bytes.add(data.toString('base64'))
    }
  }
  for(const set of [files,sources,bytes])assert.equal(set.size,5*destinations.length)
})
