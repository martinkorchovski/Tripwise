import ideas from './visitIdeas.json' with {type:'json'}

export function visitIdea(city,place){
  return ideas[city.name]?.[place.name]||place.description||''
}

export function placeSearch(city,place,food=false){
  const query=[(food?'Restaurants near ':'')+place.name,city.name,city.country].join(', ')
  return 'https://www.google.com/maps/search/?'+new URLSearchParams({api:'1',query})
}

export function rankIdeas(list,interests=[],sort='Suggested'){
  const match=a=>Number(interests?.includes(a.category))
  return [...list].sort((a,b)=>{
    if(sort==='Shortest visit')return a.durationMinutes-b.durationMinutes
    if(sort==='Lowest cost')return (a.price??Infinity)-(b.price??Infinity)
    return match(b)-match(a)
  })
}

export function swapDays(days,first,second){
  return days.map(ids=>ids.map(id=>id===first?second:id===second?first:id))
}
