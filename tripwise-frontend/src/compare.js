export function priceOf(option,current){
  return option.name===current.name?current.total:option.total
}

export function orderOptions(options,current,by){
  const value=o=>by==='time'?o.minutes:priceOf(o,current)
  const rank=o=>Number.isFinite(value(o))?value(o):Infinity
  return by==='default'?options:[...options].sort((a,b)=>rank(a)-rank(b))
}

export function roundMinutes(s){
  const out=s.journey.minutes
  const back=s.journey.name==='Car'?s.offers?.road?.returnMinutes??out:out
  return Number.isFinite(out)&&Number.isFinite(back)?out+back:null
}

export function duration(m){
  if(!Number.isFinite(m))return 'Time unknown'
  return [m>=60?Math.floor(m/60)+'h':'',m%60||!m?m%60+'m':''].filter(Boolean).join(' ')
}

export function lowerCosts(summary){
  const suggestions=[]
  for(const [section,current,offers] of [
    ['Transport',summary.journey,summary.offers.journeys],
    ['Stay',summary.stay,summary.offers.stays]
  ]){
    const alternatives=offers.filter(o=>o.name!=='Combined'&&o.name!==current.name&&
      Number.isFinite(o.total)&&o.total>=0&&o.total<current.total)
    const best=orderOptions(alternatives,current,'price')[0]
    if(best)suggestions.push({section,name:best.name,difference:current.total-best.total})
  }
  return suggestions.sort((a,b)=>b.difference-a.difference)
}
