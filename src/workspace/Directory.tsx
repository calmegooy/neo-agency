import { Layers, Users, ShieldCheck } from 'lucide-react'
import './directory.css'

export function Metrics({cards}:{cards:[string,number,string,string?][]}) {
  return <div className="ins-cards directory-metrics">{cards.map(([label,count,detail,unit],i)=>{
    const Icon = [Layers,Users,ShieldCheck][i]
    return <article key={label}><div>{label}<span className="ins-icon"><Icon size={17}/></span></div><strong>{count}{unit ? <> <span>{unit}</span></> : null}</strong><small>{detail}</small></article>
  })}</div>
}

export function Filters({label,values,current,choose}:{label:string;values:[string,string,number][];current:string;choose:(value:string)=>void}) {
  return <div className="queue-tabs" role="group" aria-label={label}>{values.map(([id,text,count])=>
    <button key={id} type="button" aria-pressed={current===id} onClick={()=>choose(id)}>{text} ({count})</button>)}</div>
}

export function matches(term:string,...fields:(string|null|undefined)[]) {
  return fields.join(' ').toLocaleLowerCase('id').includes(term.trim().toLocaleLowerCase('id'))
}
