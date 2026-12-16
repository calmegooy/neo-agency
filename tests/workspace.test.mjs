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

test('credentials stay in body; mutations carry session CSRF; API errors surface', async t => {
  const { request } = await load('api.ts')
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push([url, options])
    return Response.json(calls.length === 4 ? { ok:false, message:'Ditolak' } : { ok:true })
  })
  await request('session')
  await request('login', { password:'sensitive' })
  await request('logout', {}, 'csrf-token')
  assert.deepEqual(calls.map(([url]) => url), ['session','login','logout'].map(a => '/api/index.php?action=workspace_'+a))
  assert.equal(calls[0][1].method,'GET')
  assert.equal(calls[1][1].body, JSON.stringify({password:'sensitive'}))
  assert.equal(calls[2][1].headers['X-CSRF-Token'], 'csrf-token')
  await assert.rejects(request('data'), /Ditolak/)
})
const render = (component, props) => renderToStaticMarkup(createElement(component, props))
const org = { id: 4, name: 'Organisasi A', benefits: 'Manfaat A', guide: 'Panduan A' }
const data = { organizations: [org, { ...org, id: 5, name: 'Organisasi B' }], users: [], cases: [], reports: {total:0, open:0, done:0} }
const user = { id: 3, name:'Pengguna', role:'employee', organization_id:4 }

test('employee sees only own benefits and guide, no management or reporting', async () => {
  const { Dashboard } = await load('Dashboard.tsx')
  const html = render(Dashboard, {user, data})
  for (const text of [org.name, org.benefits, org.guide]) assert.ok(html.includes(text))
  assert.doesNotMatch(html, /Organisasi B|Laporan|Konsultasi|CMS|Kelola akun/)
})
const item = {id:7, ref:'REF-1', company:'Perusahaan', name:'Pemohon', status:'review', benefits:[], assigned_to:3, organization_id:4,
  created_at:'2026-01-01 17:00:00', updated_at:'2026-01-01 17:00:00', summary:'Dibagikan', history:[{status:'new', at:'2026-01-01 17:00:00', note:'Rahasia'}]}

test('HR sees linked cases and shared summaries, never private notes', async () => {
  const { Dashboard } = await load('Dashboard.tsx')
  const html = render(Dashboard, {user:{...user,role:'hr'}, data:{...data,cases:[item,{...item,id:8,ref:'OTHER',organization_id:null}]}})
  assert.match(html, /REF-1/)
  assert.match(html, /Dibagikan/)
  assert.match(html, /href="\/konsultasi"/)
  assert.doesNotMatch(html, /OTHER|Rahasia|Penugasan|name="note"/)
})
test('only assigned consultant can edit and completion requires summary', async () => {
  const { Dashboard, filterCases } = await load('Dashboard.tsx')
  assert.deepEqual(filterCases([item], ' pERus ', 'review'), [item])
  assert.deepEqual(filterCases([item], 'ref', 'done'), [])
  const view = id => render(Dashboard, { user:{...user,role:'consultant',id}, data:{...data,cases:[{...item,status:'done'}]} })
  assert.ok(view(3).includes('name="note"'))
  assert.match(view(3), /<textarea[^>]*name="summary"[^>]*required/)
  assert.doesNotMatch(view(3), /Penugasan|CMS/)
  assert.doesNotMatch(view(9), /name="note"|Rahasia/)
})
test('admin has CMS, both assignment controls, and access management', async () => {
  const { Dashboard } = await load('Dashboard.tsx')
  const admin = {...user,role:'admin'}
  const html = render(Dashboard, { user:admin, data:{...data,cases:[item]} })
  for (const text of ['href="/admin"','name="assigned_to"','name="organization_id"','Organisasi','Kelola akun']) assert.ok(html.includes(text), text)
  const { Accounts, Organizations } = await load('Management.tsx')
  const accounts = render(Accounts, {data:{...data,users:[{...user,active:1},admin]}})
  assert.match(accounts, /minLength="12"/i)
  assert.match(accounts, /Nonaktifkan/)
  assert.doesNotMatch(accounts, /value="admin"/)
  assert.match(render(Organizations, {data}), /name="guide"/)
})
test('standalone portal checks session and hides CMS access from visitors', async () => {
  const { Workspace, Login } = await load('Workspace.tsx')
  assert.match(render(Workspace), /Memeriksa sesi/)
  const html = render(Login)
  assert.ok(html.includes('Neo Agency'))
  assert.match(html, /aria-label="Akses tanpa akun"/)
  assert.doesNotMatch(html, /admin|\bcms\b/i)
  assert.match(html, /aria-label="Tampilkan kata sandi"/)
  for (const text of ['/lacak','/konsultasi','type="password"','type="email"','method="post"']) assert.ok(html.includes(text), text)
})
test('case uses public product and benefit labels instead of IDs', async () => {
  const { Dashboard } = await load('Dashboard.tsx')
  const html = render(Dashboard, {user:{...user,role:'hr'},data:{...data,cases:[{...item,product:'prucorporate',benefits:['gigi']}]}})
  assert.ok(html.includes('PRUCorporate Medical') && html.includes('Perawatan gigi'))
})
test('new account form cannot fall back to sending credentials via GET', async () => {
  const { Accounts } = await load('Management.tsx')
  assert.ok(render(Accounts,{data}).includes('method="post"'))
})
