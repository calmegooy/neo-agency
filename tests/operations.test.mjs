import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { build } from 'esbuild'
import { createRequire } from 'node:module'

async function load(file) {
  const result = await build({ entryPoints: [`src/workspace/${file}`], bundle: true, write: false,
    jsx: 'automatic', platform: 'node', packages: 'external', loader: { '.css': 'empty' }, logLevel: 'silent' })
  const mod = { exports: {} }
  new Function('module', 'require', result.outputFiles[0].text)(mod, createRequire(import.meta.url))
  return mod.exports
}

const record = {id:1,ref:'NA-1',created_at:'2026-01-31 17:00:00',updated_at:'2026-02-01 01:00:00',status:'new',benefits:[],history:[],name:'Internal name',phone:'0812-3456-7890',email:'personal@example.test',company:'Test',assigned_to:null}
const data = {cases:[record],users:[],organizations:[],reports:{total:1,open:1,done:0}}
test('admin can identify unassigned work and contact a valid Indonesian number', async()=>{
  const {Dashboard}=await load('Dashboard.tsx')
  const html=renderToStaticMarkup(createElement(Dashboard,{user:{role:'admin'},data}))
  assert.ok(html.includes('Belum ditugaskan'))
  assert.ok(html.includes('https://wa.me/6281234567890'))
  assert.ok(!html.includes('ws-entry'))
})
test('report filters by WIB submission date and exports only aggregate status counts', async()=>{
  const {reportRows,reportCsv}=await load('Dashboard.tsx')
  assert.equal(typeof reportRows,'function')
  const rows=reportRows([record,{...record,status:'done',created_at:'2026-01-31 16:59:59'}],'2026-02-01','2026-02-01')
  assert.equal(rows.find(r=>r.label==='Baru').count,1)
  assert.equal(rows.find(r=>r.label==='Selesai').count,0)
  assert.match(reportCsv(rows),/Baru,1/)
  assert.doesNotMatch(reportCsv(rows),/personal|Internal|NA-1|0812/)
})
test('admin starts in integrated service queue and employee can ask a private question',async()=>{
  const {Dashboard}=await load('Dashboard.tsx')
  const employee=renderToStaticMarkup(createElement(Dashboard,{user:{role:'employee'},data}))
  assert.ok(employee.includes('Tanya tentang manfaat'))
  const admin=renderToStaticMarkup(createElement(Dashboard,{user:{role:'admin'},data,section:'Ringkasan layanan'}))
  assert.ok(admin.includes('Perlu tindak lanjut'))
  assert.ok(!admin.includes('Menu portal'))
})
test('overview highlights duplicates and does not offer status changes on closed duplicates',async()=>{
  const {Dashboard}=await load('Dashboard.tsx')
  const html=renderToStaticMarkup(createElement(Dashboard,{user:{role:'admin'},section:'Ringkasan layanan',data:{...data,cases:[{...record,status:'done',review_flag:'closed'}]}}))
  assert.ok(html.includes('Ditutup sebagai duplikat'))
  assert.ok(!html.includes('name="note"'))
})
test('WIB trend counts each case once, ignores duplicate closure and reopened cases',async()=>{
 const {trend}=await load('Dashboard.tsx')
 assert.equal(typeof trend,'function')
 const done={...record,status:'done',history:[{status:'done',at:'2026-02-28 17:00:00'},{status:'done',at:'2026-03-31 17:00:00'}]}
 const rows=trend([done,{...done,status:'review'},{...done,review_flag:'closed'}],3,new Date('2026-04-01T01:00Z'))
 assert.deepEqual(rows.map(r=>[r.key,r.incoming,r.finished]),[['2026-02',3,0],['2026-03',0,1],['2026-04',0,0]])
})
test('only admin overview shows trends and product demand, even without records',async()=>{
 const {Dashboard}=await load('Dashboard.tsx')
 const view=(role,section)=>renderToStaticMarkup(createElement(Dashboard,{user:{role},section,data:{...data,cases:[]}}))
 const html=view('admin','Ringkasan layanan')
 for(const text of ['trend-plot','Tren permintaan','Layanan diminati','Menunggu tinjauan','Organisasi terverifikasi','Belum ada pengajuan']) assert.ok(html.includes(text),text)
 assert.ok(!view('hr','').includes('Tren permintaan'))
 assert.ok(!view('admin','Permintaan konsultasi').includes('Tren permintaan'))
})
test('admin queue shows status counts, service filters, PIC and aggregate export',async()=>{
 const {Dashboard}=await load('Dashboard.tsx')
 const html=renderToStaticMarkup(createElement(Dashboard,{user:{role:'admin'},section:'Permintaan konsultasi',data}))
 for(const text of ['Semua layanan','Ekspor CSV','Baru (1)','Konsultan PIC','Tanggal masuk','Semua (1)']) assert.ok(html.includes(text),text)
})
test('directory separates staff and client counts, including disabled users, without listing admins',async()=>{
 const {Accounts,Organizations}=await load('Management.tsx')
 const users=['consultant','hr','employee','admin'].map((role,id)=>({role,id,name:'User'+id,position:'Koordinator',active:id!==1?1:0,email:id+'@example.test',organization_id:id?5:null}))
 const props={data:{...data,users,organizations:[{id:5,name:'Koperasi',verification:'verified'}]}}
 const html=renderToStaticMarkup(createElement(Accounts,props))
 for(const text of ['Semua peran (3)','Konsultan (1)','Koordinator','HR (1)','Karyawan (1)','Koperasi','Tambah akun','Nonaktif','Cari akun']) assert.ok(html.includes(text),text)
 assert.ok(!html.includes('User3'))
 const org=renderToStaticMarkup(createElement(Organizations,props))
 for(const text of ['Semua organisasi (1)','Terverifikasi (1)','Cari organisasi','Koperasi']) assert.ok(org.includes(text),text)
})
test('program library counts exclude FAQ; organization and audience filters never include FAQ',async()=>{
 const {resourceView}=await load('Resources.tsx')
 assert.equal(typeof resourceView,'function')
 const a={id:1,kind:'program',audience:'both',title:'Rawat jalan',status:'published',organization_ids:[5]}
 const items=[a,{...a,id:2,status:'draft',audience:'hr',organization_ids:[6]},{...a,id:3,kind:'faq',organization_ids:[]}]
 const view=resourceView(items,'','5','both','')
 assert.deepEqual(view.list,[a]);assert.equal(view.programs.length,2)
 assert.equal(resourceView(items,'','','','faq').list.length,1)
})
test('smooth chart renders monotone bezier paths without NaN with inline summary', async()=>{
 const {Dashboard}=await load('Dashboard.tsx')
 const html=renderToStaticMarkup(createElement(Dashboard,{user:{role:'admin'},section:'Ringkasan layanan',data:{...data,cases:[{...record,created_at:new Date().toISOString().slice(0,19),review_flag:'possible'}]}}))
 assert.match(html,/<path d="M[0-9.]+,[0-9.]+ C[0-9.]+,[0-9.]+/)
 assert.ok(!html.includes('NaN'))
 assert.ok(!html.includes('trend-tip'))
 assert.ok(html.includes('Ringkasan · '))
 assert.ok(html.includes('Filter serupa (1)'))
})
test('accounts include password toggle and high-contrast activate action', async()=>{
 const {Accounts}=await load('Management.tsx')
 const html=renderToStaticMarkup(createElement(Accounts,{data:{...data,users:[{id:2,name:'Dewi',email:'dewi@example.test',role:'hr',organization_id:1,active:0}]}}))
 assert.ok(html.includes('Tampilkan kata sandi'))
 assert.ok(html.includes('dir-btn-activate'))
 assert.ok(html.includes('Aktifkan'))
})
test('3-course alignment: closed final lock, share audit card, structured question form and role cards', async()=>{
 const {Dashboard}=await load('Dashboard.tsx')
 const {CaseReview}=await load('Review.tsx')
 const {Login}=await load('Workspace.tsx')
 const closedHtml=renderToStaticMarkup(createElement(Dashboard,{user:{role:'admin'},section:'Permintaan konsultasi',data:{...data,cases:[{...record,status:'closed',version:2}]}}))
 assert.ok(closedHtml.includes('Ditutup'))
 assert.ok(closedHtml.includes('ditutup secara final'))
 const reviewHtml=renderToStaticMarkup(createElement(CaseReview,{data:{...data,organizations:[{id:5,name:'PT Klien',verification:'verified'}]},item:{...record,origin:'public',organization_id:5,shared:1,share_approved_by:'admin',share_approved_at:'2026-04-01 03:00:00',share_note:'Email HR terkonfirmasi'}}))
 assert.ok(reviewHtml.includes('Status Akses Saat Ini'))
 assert.ok(reviewHtml.includes('Email HR terkonfirmasi'))
 const empHtml=renderToStaticMarkup(createElement(Dashboard,{user:{id:9,role:'employee',organization_id:5},data:{...data,organizations:[{id:5,name:'PT Klien',verification:'verified',benefits:'RI',guide:'Panduan'}]}}))
 assert.ok(empHtml.includes('Topik pertanyaan'))
 assert.ok(empHtml.includes('Subjek singkat'))
 assert.ok(empHtml.includes('PT Klien'))
 const loginHtml=renderToStaticMarkup(createElement(Login,{}))
 assert.ok(loginHtml.includes('Panduan peran portal'))
 assert.doesNotMatch(loginHtml,/admin|\bcms\b/i)
})
test('empty chart and decision-based conversion exclude duplicates and unfinished cases',async()=>{
 const {Insights,metrics}=await load('Insights.tsx')
 const html=renderToStaticMarkup(createElement(Insights,{overview:true,data:{...data,cases:[]}}))
 assert.match(html,/trend-empty/);assert.doesNotMatch(html,/trend-tip|trend-rule/)
 const done={...record,status:'done',history:[{status:'review',at:'2026-01-31 18:00:00'},{status:'done',at:'2026-01-31 19:00:00'}]}
 assert.equal(metrics([done]).conversion,null)
 const m=metrics([done,{...done,outcome:'won'},{...done,outcome:'lost'},{...done,review_flag:'closed',outcome:'won'},{...record,outcome:'won'}])
 assert.equal(m.conversion,50);assert.equal(m.first,60);assert.equal(m.finish,120);assert.equal(m.pending,1);assert.equal(m.slaRate,100)
})
test('corporate efficiency: SLA radar, workload recommendation, HR progress bar, templates and demo seed card',async()=>{
 const {slaState}=await load('Insights.tsx')
 const now=Date.parse('2026-02-05T00:00:00Z')
 assert.equal(slaState({...record,status:'new',created_at:'2026-02-03 00:00:00'},now),'overdue_review')
 assert.equal(slaState({...record,status:'consulting',created_at:'2026-02-01 00:00:00',updated_at:'2026-02-01 12:00:00'},now),'stagnant')
 assert.equal(slaState({...record,status:'done'},now),'final')
 const {Dashboard}=await load('Dashboard.tsx')
 const {Assignment}=await load('Management.tsx')
 const assignHtml=renderToStaticMarkup(createElement(Assignment,{item:{...record,assigned_to:null},data:{...data,users:[{id:3,name:'Raka',email:'r@example.test',role:'consultant',active:1,organization_id:null}]}}))
 assert.ok(assignHtml.includes('Rekomendasi beban terendah: Raka (0 aktif)'))
 const hrHtml=renderToStaticMarkup(createElement(Dashboard,{user:{id:4,role:'hr',organization_id:5},data:{...data,organizations:[{id:5,name:'PT HR',verification:'verified'}],cases:[{...record,organization_id:5,status:'consulting'}]}}))
 assert.ok(hrHtml.includes('Tahapan progres konsultasi'))
 assert.ok(hrHtml.includes('Salin ringkasan manajemen'))
 const emptyAdminHtml=renderToStaticMarkup(createElement(Dashboard,{user:{id:1,role:'admin'},section:'Ringkasan layanan',data:{cases:[],users:[],organizations:[],reports:{total:0,open:0,done:0}}}))
 assert.ok(emptyAdminHtml.includes('Muat data simulasi'))
 const adminQueueHtml=renderToStaticMarkup(createElement(Dashboard,{user:{id:1,role:'admin'},section:'Permintaan konsultasi',data}))
 assert.ok(adminQueueHtml.includes('Jadwalkan discovery call'))
 assert.ok(adminQueueHtml.includes('Semua panel'))
 const catalogHtml=renderToStaticMarkup(createElement(Dashboard,{user:{id:1,role:'admin'},section:'Katalog layanan',data}))
 assert.ok(catalogHtml.includes('PRUCorporate Medical') && catalogHtml.includes('PRUWorks Medical'))
 const auditSectionHtml=renderToStaticMarkup(createElement(Dashboard,{user:{id:1,role:'admin'},section:'Log audit',data}))
 assert.ok(auditSectionHtml.includes('Log audit aktivitas sistem'))
 const hrDirHtml=renderToStaticMarkup(createElement(Dashboard,{user:{id:4,role:'hr',organization_id:5},data:{...data,organizations:[{id:5,name:'PT HR',org_code:'PTH',verification:'verified'}],org_members:[{id:4,name:'Nadia',email:'hr@hr.test',role:'hr',active:1,position:'HR Manager'}],cases:[]}}))
 assert.ok(hrDirHtml.includes('Ajukan langsung di portal'))
})
