import { useState } from 'react'
import { Building2, Inbox, ClipboardList, ShieldCheck, ArrowUpRight, Clock3, CheckCircle2, TrendingUp, Percent, Timer } from 'lucide-react'
import type { Consultation, Data } from './api'
import { products } from '../consultation/products'
import './insights.css'

const monthFormat = new Intl.DateTimeFormat('sv-SE', { timeZone:'Asia/Jakarta', year:'numeric', month:'2-digit' })
const monthName = new Intl.DateTimeFormat('id-ID', { month:'short', timeZone:'UTC' })
const keyOf = (stamp:string) => monthFormat.format(new Date(stamp.replace(' ','T')+'Z'))

function completedAt(item: Consultation) {
  if (item.status !== 'done' || item.review_flag === 'closed') return ''
  let last = ''
  for (const event of item.history) last = event.status === 'done' ? last || event.at : ''
  return last
}

export function slaState(item: Consultation, nowMs = Date.now()): 'final' | 'overdue_review' | 'stagnant' | 'on_track' {
  if (['done', 'closed'].includes(item.status) || item.review_flag === 'closed') return 'final'
  const parse = (s: string) => Date.parse(s.replace(' ', 'T') + 'Z')
  const created = parse(item.created_at)
  const updated = parse(item.updated_at)
  if (item.status === 'new' && Number.isFinite(created) && nowMs - created > 24 * 3600000) return 'overdue_review'
  if (item.status !== 'new' && Number.isFinite(updated) && nowMs - updated > 72 * 3600000) return 'stagnant'
  return 'on_track'
}

export function metrics(cases: Consultation[]) {
  const first: number[] = [], finish: number[] = []
  let won = 0, lost = 0, pending = 0, withinSla = 0
  const timestamp = (s:string) => Date.parse(s.replace(' ', 'T')+'Z')
  for (const item of cases) {
    if (item.review_flag === 'closed') continue
    const add = (list:number[], stamp?:string) => {
      if (!stamp) return
      const minutes = (timestamp(stamp)-timestamp(item.created_at))/60000
      if (Number.isFinite(minutes) && minutes >= 0) {
        list.push(minutes)
        return minutes
      }
      return undefined
    }
    const firstMin = add(first, item.history.find(h=>h.status !== 'new')?.at)
    if (firstMin !== undefined && firstMin <= 1440) withinSla++
    add(finish, completedAt(item))
    if (!['done','closed'].includes(item.status)) continue
    if (item.outcome === 'won') won++
    else if (item.outcome === 'lost') lost++
    else pending++
  }
  const average = (values:number[]) => values.length ? values.reduce((a,b)=>a+b,0)/values.length : null
  return {won,lost,pending,withinSla,slaRate:first.length ? 100*withinSla/first.length : null,
    conversion:won+lost ? 100*won/(won+lost) : null,
    first:average(first),finish:average(finish),reviewed:first.length,completed:finish.length}
}

export function Performance({cases, period}:{cases:Consultation[];period:string}) {
  const m = metrics(cases)
  const number = (n:number) => n.toLocaleString('id-ID',{maximumFractionDigits:1})
  const durationParts = (n:number|null): [string, string] => {
    if (n === null) return ['—', '']
    if (n < 1) return ['<1', 'menit']
    if (n < 60) return [String(Math.round(n)), 'menit']
    return [number(n/60), 'jam']
  }
  const [firstVal, firstUnit] = durationParts(m.first)
  const [finishVal, finishUnit] = durationParts(m.finish)
  const totalFinal = m.won + m.lost + m.pending
  return <section className="ins-performance">
    <div className="ws-row ins-performance-head">
      <div>
        <h2>Kinerja konsultasi &amp; SLA</h2>
        <small>Ringkasan kecepatan respons dan keputusan bisnis tanpa duplikat tertutup.</small>
      </div>
      <span className="ins-period-pill">Pengajuan {period}</span>
    </div>
    <dl>
      <div>
        <dt><Clock3 size={14} aria-hidden="true"/> Rata-rata tinjauan awal</dt>
        <dd><strong>{firstVal}</strong>{firstUnit && <span>{firstUnit}</span>}</dd>
        <small>{m.reviewed} perubahan pertama dari Baru</small>
      </div>
      <div>
        <dt><ShieldCheck size={14} aria-hidden="true"/> Kepatuhan SLA &lt;24 jam</dt>
        <dd><strong>{m.slaRate === null ? '—' : number(m.slaRate)}</strong>{m.slaRate !== null && <span>%</span>}</dd>
        <small>{m.withinSla} dari {m.reviewed} ditinjau &le;24 jam</small>
      </div>
      <div>
        <dt><Timer size={14} aria-hidden="true"/> Rata-rata penyelesaian</dt>
        <dd><strong>{finishVal}</strong>{finishUnit && <span>{finishUnit}</span>}</dd>
        <small>{m.completed} pengajuan selesai</small>
      </div>
      <div>
        <dt><TrendingUp size={14} aria-hidden="true"/> Hasil bisnis</dt>
        <dd className="ins-outcome-pills">
          <span className="ins-outcome-pill is-won" data-empty={m.won === 0}><b>{m.won}</b><i>WON</i></span>
          <span className="ins-outcome-pill is-lost" data-empty={m.lost === 0}><b>{m.lost}</b><i>LOST</i></span>
        </dd>
        <small>{m.pending} belum diputuskan</small>
      </div>
      <div>
        <dt><Percent size={14} aria-hidden="true"/> Konversi keputusan</dt>
        <dd><strong>{m.conversion === null ? '—' : number(m.conversion)}</strong>{m.conversion !== null && <span>%</span>}</dd>
        <small>WON dari seluruh keputusan</small>
      </div>
    </dl>
    {totalFinal > 0 && <div className="ins-outcome-bar" aria-label="Proporsi keputusan bisnis">
      <div className="ins-outcome-track">
        {m.won > 0 && <span className="is-won" style={{ width: `${(100 * m.won / totalFinal).toFixed(1)}%` }} title={`${m.won} WON`} />}
        {m.lost > 0 && <span className="is-lost" style={{ width: `${(100 * m.lost / totalFinal).toFixed(1)}%` }} title={`${m.lost} LOST`} />}
        {m.pending > 0 && <span className="is-pending" style={{ width: `${(100 * m.pending / totalFinal).toFixed(1)}%` }} title={`${m.pending} Belum diputuskan`} />}
      </div>
      <div className="ins-outcome-legend">
        <span><CheckCircle2 size={12} aria-hidden="true" className="is-won-icon" /> WON ({m.won})</span>
        <span><i className="is-lost" /> LOST ({m.lost})</span>
        <span><i className="is-pending" /> Menunggu keputusan ({m.pending})</span>
      </div>
    </div>}
  </section>
}

export function trend(cases: Consultation[], months:number, now = new Date()) {
  const [year,month] = monthFormat.format(now).split('-').map(Number)
  const rows = Array.from({length:months}, (_,i) => {
    const date = new Date(Date.UTC(year,month-months+i,1))
    return {key:date.toISOString().slice(0,7), label:monthName.format(date),incoming:0,finished:0}
  })
  const byMonth = new Map(rows.map(row=>[row.key,row]))
  for (const item of cases) {
    const start = byMonth.get(keyOf(item.created_at))
    if (start) start.incoming++
    const last = completedAt(item)
    const end = last && byMonth.get(keyOf(last))
    if (end) end.finished++
  }
  return rows
}

/** Build a Fritsch-Carlson monotone cubic Bezier SVG path so curves stay smooth without overshooting zero. */
function monotonePath(points: Array<{ x: number; y: number }>): string {
  const n = points.length
  if (n === 0) return ''
  if (n === 1) return `M${points[0].x.toFixed(2)},${points[0].y.toFixed(2)}`
  const dx: number[] = []
  const slopes: number[] = []
  for (let i = 0; i < n - 1; i++) {
    const h = points[i + 1].x - points[i].x || 1
    dx.push(h)
    slopes.push((points[i + 1].y - points[i].y) / h)
  }
  const tangents = new Array<number>(n).fill(0)
  tangents[0] = slopes[0]
  tangents[n - 1] = slopes[n - 2]
  for (let i = 1; i < n - 1; i++) {
    if (slopes[i - 1] * slopes[i] <= 0) {
      tangents[i] = 0
    } else {
      const w1 = 2 * dx[i] + dx[i - 1]
      const w2 = dx[i] + 2 * dx[i - 1]
      tangents[i] = (w1 + w2) / (w1 / slopes[i - 1] + w2 / slopes[i])
    }
  }
  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(slopes[i]) < 1e-6) {
      tangents[i] = 0
      tangents[i + 1] = 0
    } else {
      const a = tangents[i] / slopes[i]
      const b = tangents[i + 1] / slopes[i]
      const sq = a * a + b * b
      if (sq > 9) {
        const t = 3 / Math.sqrt(sq)
        tangents[i] = t * a * slopes[i]
        tangents[i + 1] = t * b * slopes[i]
      }
    }
  }
  let d = `M${points[0].x.toFixed(2)},${points[0].y.toFixed(2)}`
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3
    const c1x = points[i].x + h
    const c1y = Math.min(96, Math.max(2, points[i].y + tangents[i] * h))
    const c2x = points[i + 1].x - h
    const c2y = Math.min(96, Math.max(2, points[i + 1].y - tangents[i + 1] * h))
    d += ` C${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${points[i + 1].x.toFixed(2)},${points[i + 1].y.toFixed(2)}`
  }
  return d
}

function Chart({rows}:{rows:ReturnType<typeof trend>}) {
  const [hover, select] = useState<number>()
  const index = hover ?? rows.length - 1
  const current = rows[index]
  const peak = Math.max(1,...rows.flatMap(r=>[r.incoming,r.finished]))
  const ticks = Math.min(peak,4), step = Math.ceil(peak/ticks)
  const x = (i:number) => (i+.5)*100/rows.length
  const y = (value:number) => 96-88*value/(ticks*step)
  const incomingPts = rows.map((r, i) => ({ x: x(i), y: y(r.incoming) }))
  const finishedPts = rows.map((r, i) => ({ x: x(i), y: y(r.finished) }))
  const incomingLine = monotonePath(incomingPts)
  const finishedLine = monotonePath(finishedPts)
  const incomingArea = incomingPts.length ? `${incomingLine} L${incomingPts[incomingPts.length - 1].x.toFixed(2)},96 L${incomingPts[0].x.toFixed(2)},96 Z` : ''
  const finishedArea = finishedPts.length ? `${finishedLine} L${finishedPts[finishedPts.length - 1].x.toFixed(2)},96 L${finishedPts[0].x.toFixed(2)},96 Z` : ''
  if (!rows.some(r=>r.incoming || r.finished)) return <div className="trend-plot trend-empty">
    <Inbox size={26} aria-hidden="true"/><strong>Belum ada pengajuan atau penyelesaian</strong>
    <small>Pilih periode lain atau tunggu pengajuan pertama.</small>
  </div>

  return <div className="trend">
    <div className="trend-key" aria-live="polite">
      <span className="trend-legend-in">Pengajuan masuk <b>{current.incoming}</b></span>
      <span className="trend-legend-out">Tindak lanjut selesai <b>{current.finished}</b></span>
      <strong className="trend-period-chip">Ringkasan · {current.label} {current.key.slice(0,4)}</strong>
    </div>
    <div className="trend-plot" onMouseLeave={()=>select(undefined)}>
      {Array.from({length:ticks+1},(_,i)=><div key={i} className="trend-rule" style={{top:y(i*step)+'%'}}><small>{i*step}</small></div>)}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="consult-fill-out" x2="0" y2="1"><stop stopColor="#168362" stopOpacity=".22"/><stop offset="1" stopColor="#168362" stopOpacity="0"/></linearGradient>
          <linearGradient id="consult-fill-in" x2="0" y2="1"><stop stopColor="#ce6048" stopOpacity=".11"/><stop offset="1" stopColor="#ce6048" stopOpacity="0"/></linearGradient>
        </defs>
        {finishedArea && <path d={finishedArea} fill="url(#consult-fill-out)"/>}
        {incomingArea && <path d={incomingArea} fill="url(#consult-fill-in)"/>}
        {incomingLine && <path d={incomingLine} stroke="#ce6048" strokeWidth="2.4" vectorEffect="non-scaling-stroke" fill="none" strokeLinecap="round" strokeLinejoin="round"/>}
        {finishedLine && <path d={finishedLine} stroke="#168362" strokeDasharray="7 4" strokeWidth="2.4" vectorEffect="non-scaling-stroke" fill="none" strokeLinecap="round" strokeLinejoin="round"/>}
      </svg>
      {rows.map((r,i)=><button key={r.key} type="button" style={{left:x(i)+'%',width:`${100/rows.length}%`}}
        aria-label={`${r.label} ${r.key.slice(0,4)}: ${r.incoming} masuk, ${r.finished} selesai`} aria-pressed={i===index}
        onMouseEnter={()=>select(i)} onFocus={()=>select(i)} onClick={()=>select(i)}>
        <i style={{top:y(r.incoming)+'%'}}/><i style={{top:y(r.finished)+'%'}}/><small>{r.label}</small>
      </button>)}
    </div>
  </div>
}

export function Insights({data,overview,onOpenCatalog}:{data:Data;overview:boolean;onOpenCatalog?:()=>void}) {
  const [months,setMonths] = useState(6)
  const cases = data.cases
  const rows = trend(cases,months)
  const current = rows[months-1], prev = rows[months-2]
  const diff = current.incoming-prev.incoming
  const verified = data.organizations.filter(o=>o.verification==='verified').length
  const pendingOrgs = data.organizations.filter(o=>(o.verification || 'unverified')==='unverified').length
  const queue = cases.filter(c=>c.status==='new').length
  const unassigned = cases.filter(c=>!c.assigned_to && !['done','closed'].includes(c.status)).length
  const flagged = cases.filter(c=>c.review_flag==='possible').length
  const demand = new Map<string,{total:number;active:number}>()
  const period = cases.filter(c=>keyOf(c.created_at)>=rows[0].key && keyOf(c.created_at)<=current.key)
  for(const item of period) {
    if(item.review_flag==='closed') continue
    const name = products.find(p=>p.id===item.product)?.name || item.product || 'Lainnya'
    const entry = demand.get(name) || { total: 0, active: 0 }
    entry.total++
    if (!['done','closed'].includes(item.status)) entry.active++
    demand.set(name, entry)
  }
  const total = [...demand.values()].reduce((a,b)=>a+b.total,0)
  const cards = [
    {label:'Total permintaan konsultasi',value:cases.length,unit:'pengajuan',icon:ClipboardList,detail:`${current.incoming} bulan ini · ${diff>0?'+':''}${diff} dibanding ${prev.label}`},
    {label:'Menunggu tinjauan awal',value:queue,unit:'antrean',icon:Inbox,detail:`${unassigned} aktif tanpa konsultan${flagged ? ` · ${flagged} serupa` : ''}`},
    {label:'Organisasi terverifikasi',value:verified,unit:'organisasi',icon:Building2,detail:`Dari ${data.organizations.length} terdaftar${pendingOrgs ? ` · ${pendingOrgs} menunggu` : ''}`},
  ]
  return <>
    <div className="ins-cards">{cards.map(({label,value,unit,icon:Icon,detail})=><article key={label}><div>{label}<span className="ins-icon"><Icon size={17}/></span></div><strong>{value} <span>{unit}</span></strong><small>{detail}</small></article>)}</div>
    {overview && <div className="ins-charts">
      <article><div className="ws-row"><div><h2>Tren permintaan &amp; penyelesaian</h2><small>Bulanan · WIB · Duplikat tidak dihitung sebagai selesai.</small></div>
        <select aria-label="Periode grafik dan layanan" value={months} onChange={e=>setMonths(Number(e.target.value))}>{[3,6,12].map(n=><option key={n} value={n}>{n} bulan</option>)}</select></div>
        <Chart key={months} rows={rows}/>

      </article>
      <article>
        <div className="ws-row"><div><h2>Layanan diminati</h2><small>{months} bulan terakhir · Tanpa duplikat tertutup</small></div>
          {onOpenCatalog && <button type="button" className="ins-link" onClick={onOpenCatalog}>Lihat semua <ArrowUpRight size={14}/></button>}
        </div>
        {!total && <div className="trend-empty"><ShieldCheck size={26}/><strong>Belum ada layanan yang diajukan.</strong><small>Urutan layanan mengikuti jumlah permintaan.</small></div>}
        <div className="ins-product-list">
          {[...demand].sort((a,b)=>b[1].total-a[1].total).map(([name,stat])=><div className="ins-product" key={name}>
            <div className="ins-product-head">
              <span className="ins-product-icon"><ShieldCheck size={16}/></span>
              <div><strong>{name}</strong><small>{stat.total} permintaan · {stat.active} dalam proses</small></div>
              <div className="ins-product-meta"><b>{Math.round(100*stat.total/total)}%</b></div>
            </div>
            <progress max={total} value={stat.total} aria-label={name}/>
          </div>)}
        </div>
      </article>
    </div>}
    {overview && <Performance cases={period} period={`${months} bulan terakhir`}/>}
  </>
}