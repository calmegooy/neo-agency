import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const read = name => readFileSync(name,'utf8');
test('each insurance product and category has its own catalog image', () => {
  const data = JSON.parse(read('src/data/catalog.json'));
  const categories = data.page_sections.filter(s => s.section_key.startsWith('individual_category_'));
  for (const rows of [categories, data.products]) {
    assert.equal(new Set(rows.map(row => row.image_url)).size, rows.length);
    for (const row of rows) assert.match(row.image_url, /^\/assets\/products\//);
  }
  assert.match(data.products.find(p => p.slug === 'pruwell-medical').image_url, /asuransi-well-medical.webp$/);
  assert.match(data.products.find(p => p.slug === 'prusehat').image_url, /asuransi-sehat.webp$/);
});
test('catalogue, sections and stories have local images and independent contacts',()=>{
  assert.ok(existsSync('src/data/catalog.json'));
  const text=read('src/data/catalog.json');
  assert.doesNotMatch(text,/trueagency\.id|7643.?1728|\/api\/uploads|true-agency/i);
  const data=JSON.parse(text);
  assert.ok(data.products.some(p=>p.audience==='individual'));
  assert.ok(data.products.some(p=>p.audience==='group'));
  for(const [,path] of text.matchAll(/"(\/assets\/[^"?]+)"/g)) assert.ok(existsSync('public'+path),path);
});
test('the API and client use separate Neo configuration from the original site',()=>{
  assert.ok(existsSync('api/index.php'));
  assert.match(read('api/index.php'),/NEO_AGENCY_DB_DSN/);
  assert.doesNotMatch(read('src/lib/cms.ts'),/VITE_STATIC_DEMO/);
});

test('only personal contact links appear in the catalog, menu, footer and contact page', async () => {
  const source = read('src/data/siteContent.ts');
  assert.ok(!source.includes('VITE_CONTACT_'), 'environment must not override the personal contact');
  const pages = ['src/components/Layout.tsx', 'src/pages/ContactPage.tsx'];
  const copy = [...pages, 'src/data/catalog.json', 'src/pages/HomePage.tsx'].map(read).join('\n');
  assert.ok(!/instagram|@true|graha padma|maps\.app|contact_(?:phone|email|address|office)|di Semarang/i.test(source + copy));
  const { publicCopy } = await import('../src/lib/publicCopy.ts');
  assert.equal(publicCopy('Prudential Office, Agency Graha Padma'), 'Kantor mitra');
  const { contact } = await import('../src/data/siteContent.ts');
  assert.deepEqual(contact, {
    phoneDisplay: '0882008630821', phoneHref: 'tel:+62882008630821',
    whatsappHref: 'https://wa.me/62882008630821', email: 'neoagency.co.id@gmail.com',
  });
  for (const page of pages) {
    for (const key of Object.keys(contact)) assert.ok(read(page).includes(`contact.${key}`), `${page}: ${key}`);
  }
});
