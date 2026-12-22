import {useEffect,useState} from 'react'
import {api} from './api'
import {Field} from './Controls'

export default function Admin({cities,categories,reload,run}) {
  const [stats,setStats]=useState(null), [sights,setSights]=useState([])
  const [query,search]=useState(''),[pages,paginate]=useState({}),[category,filter]=useState('All')
  const [form,setForm]=useState(null), [style,setStyle]=useState('')
  const load=async()=>{setStats(await api('/admin'));setSights(await api('/attractions'))}
  useEffect(()=>{run(load)},[run])
  const city={name:'',country:'',continent:'',region:'',styles:'',climate:'',season:'',description:'',image:'',
    latitude:0,longitude:0,nightly:0,food:0,localCost:0}
  const sight={name:'',destinationId:cities[0]?.id,category:categories.interests[0],latitude:0,longitude:0,durationMinutes:60,price:0,rating:4}
  function change(url,method,body){
    if(method==='DELETE'&&!confirm('Delete this record permanently?'))return
    run(async()=>{await api(url,method,body);setForm(null);setStyle('');await reload();await load()})
  }
  const path=form?.category?'/attractions':'/destinations'
  function list(items,url){
    const filtered=items.filter(i=>(!i.category||category==='All'||category===i.category)&&
      [i.name,i.country,i.region,i.category].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
    const last=Math.max(0,Math.ceil(filtered.length/8)-1),page=Math.min(last,pages[url]||0)
    const go=n=>paginate({...pages,[url]:n})
    return <><div className="line"><button className="chip" disabled={!page} onClick={()=>go(page-1)}>Previous</button>
      {page+1} / {last+1}<button className="chip" disabled={page===last} onClick={()=>go(page+1)}>Next</button></div>
      <div className="scroll">{!filtered.length&&<p>No results.</p>}{filtered.slice(page*8,page*8+8).map(item=><div className="line" key={item.id}>
    {item.name}<span><button className="chip" onClick={()=>{setForm(item);window.scrollTo(0,0)}}>Edit</button>
    <button className="chip" onClick={()=>change(url+'/'+item.id,'DELETE')}>Delete</button></span></div>)}</div></>
  }
  return <>
    <h1>Collection manager</h1>
    <p>{cities.length} cities · {sights.length} attractions · {stats?.users.length} users · {stats?.trips} saved trips</p>
    {form&&<form className="panel" onSubmit={e=>{e.preventDefault();change(path+(form.id?'/'+form.id:''),form.id?'PUT':'POST',form)}}>
      <h3>{form.id?'Edit':'New'} {form.category?'attraction':'destination'}</h3>
      <p>Use EUR, comma-separated styles and month numbers. Image must be an HTTPS URL.</p>
      <div className="fields">{Object.entries(form).filter(([k])=>k!=='id').map(([k,v])=>
        <Field key={k} label={k} value={v} type={typeof v==='number'?'number':'text'} step="any" required={k!=='image'}
          options={k==='category'?[...new Set([...categories.interests,v])]:k==='destinationId'?cities.map(d=>({value:d.id,label:d.name})):undefined}
          disabled={k==='destinationId'&&!!form.id} onChange={value=>setForm({...form,[k]:value})}/>)}</div>
      <button>Save</button> <button className="chip" type="button" onClick={()=>setForm(null)}>Cancel</button>
    </form>}
    <div className="fields"><Field label="Search cities and attractions" value={query} onChange={v=>{search(v);paginate({})}}/>
      <Field label="Attraction category" value={category} onChange={v=>{filter(v);paginate({})}} options={['All',...categories.interests,...(categories.hidden||[])]}/></div>
    <div className="split"><div><button onClick={()=>setForm(city)}>+ Destination</button>{list(cities,'/destinations')}</div>
    <div><button disabled={!cities.length} onClick={()=>setForm(sight)}>+ Attraction</button>{list(sights,'/attractions')}</div></div>
    <h2>Attraction categories</h2><p>Choose which interests appear for new plans. Existing assignments are retained.</p>
    {[...categories.interests,...(categories.hidden||[])].map(c=><button className="chip" key={c}
      aria-pressed={categories.interests.includes(c)} onClick={()=>change('/categories/'+c+'?visible='+!categories.interests.includes(c),'PUT')}>{c.toLowerCase()}</button>)}
    <h2>Travel styles</h2>{categories.styles.map(name=><button className="chip" key={name} onClick={()=>change('/categories?name='+encodeURIComponent(name),'DELETE')}>{name} ×</button>)}
    <form className="actions" onSubmit={e=>{e.preventDefault();change('/categories','POST',{name:style})}}>
      <Field label="New style" value={style} onChange={setStyle}/><button>Add</button></form>
    <h2>Members</h2>{stats?.users.filter(u=>(u.email+" "+u.name).toLowerCase().includes(query.toLowerCase())).map(u=><p key={u.email}>{u.name} · {u.email} · {u.role}</p>)}
  </>
}
