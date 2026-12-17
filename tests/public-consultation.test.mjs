import test from 'node:test'
import assert from 'node:assert/strict'
import { buildSync } from 'esbuild'
import { createRequire } from 'node:module'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'

function load(entry) {
  const bundle = buildSync({ entryPoints: [`src/consultation/${entry}`], bundle: true, packages: 'external', platform: 'node', format: 'cjs', jsx: 'automatic', loader: { '.css': 'empty' }, write: false, logLevel: 'silent' })
  const mod = { exports: {} }
  new Function('module', 'require', bundle.outputFiles[0].text)(mod, createRequire(import.meta.url))
  return mod.exports
}

function render(page, url) {
  return renderToStaticMarkup(h(MemoryRouter, { initialEntries: [url] }, h(load('Public.tsx')[page])))
}

test('comparison preselects either requested product and cites both RIPLAY documents', () => {
  for (const product of ['pruworks', 'prucorporate']) {
    const html = render('ConsultationPage', `/konsultasi?product=${product}`)
    assert.match(html, new RegExp(`<input(?=[^>]*value="${product}")(?=[^>]*checked)[^>]*>`))
    assert.equal(html.match(/prudential\.co\.id[^" ]+\.pdf/g)?.length, 2)
    assert.match(html, /as-charged/)
    for (const id of ['rawat-inap', 'rawat-jalan', 'gigi', 'persalinan', 'kacamata']) assert.ok(html.includes(`value="${id}"`))
  }
})
test('an unchanged brief retries with one UUID; an edit creates a distinct request', async t => {
  const { createSender } = load('brief.ts')
  const send = createSender()
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, '/api/index.php?action=brief_create')
    assert.equal(init.method, 'POST')
    calls.push(JSON.parse(init.body))
    return Response.json({ ok: false, message: 'Coba lagi' }, { status: 503 })
  })
  const data = { company: 'Uji', name: 'HR', email: 'hr@example.test', product: 'pruworks', benefits: [], consent: true }
  for (const message of ['', '', 'Uji']) await assert.rejects(send({ ...data, message }), /Coba lagi/)
  assert.match(calls[0].key, /^[a-f0-9-]{36}$/)
  assert.deepEqual(calls[0], calls[1])
  assert.notEqual(calls[0].key, calls[2].key)
  assert.deepEqual(calls[0], { ...data, message: '', key: calls[0].key })
})
test('lookup ignores URL secrets, accepts a private code and uses only POST', async t => {
  const html = render('TrackingPage', '/lacak?token=never-import')
  assert.doesNotMatch(html, /never-import/)
  assert.match(html, /type="password"/)
  const { track, formatTime } = load('brief.ts')
  const receipt = { ref: 'HR-01', token: 'test.secret' }
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, '/api/index.php?action=brief_track')
    assert.equal(init.method, 'POST')
    assert.deepEqual(JSON.parse(init.body), receipt)
    return Response.json({ ok: true, ref: receipt.ref, status: 'review', history: [], summary: '' })
  })
  assert.equal((await track(receipt)).status, 'review')
  assert.match(formatTime('2026-01-01 18:00:00'), /2 Jan 2026.*01[.:]00 WIB/)
})
test('wizard starts at product selection with three editable stages and optional readiness prompts', () => {
  const html = render('ConsultationPage', '/konsultasi')
  assert.match(html, /aria-current="step"/)
  assert.match(html, /Kesiapan/)
  assert.match(html, /Lanjut/)
  assert.doesNotMatch(html, /type="email"/)
  const { readiness, adviseScheme, readinessProgress, stageIndex } = load('brief.ts')
  assert.deepEqual(readiness({ size: '', dependents: ' ', timing: '' }, []), ['Manfaat', 'Jumlah karyawan', 'Tanggungan', 'Target mulai'])
  assert.deepEqual(readiness({ size: '12', dependents: 'Tidak', timing: 'Juli' }, ['rawat-inap']), [])
  assert.equal(adviseScheme('pruworks', '3 orang', []).tone, 'minimum')
  assert.equal(adviseScheme('pruworks', '12 karyawan', []).suggestedProduct, 'prucorporate')
  assert.equal(adviseScheme('pruworks', '45 karyawan', ['rawat-inap']).tone, 'fit')
  assert.equal(readinessProgress({ size: '20', dependents: '', timing: 'Juni' }, ['rawat-inap']).score, 75)
  assert.equal(stageIndex('consulting'), 2)
  assert.equal(stageIndex('done'), 4)
})
