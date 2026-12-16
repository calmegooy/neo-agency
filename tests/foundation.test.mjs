import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const read = name => readFileSync(name,'utf8');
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
  assert.match(read('src/data/siteContent.ts'),/VITE_CONTACT_EMAIL/);
  assert.doesNotMatch(read('src/lib/cms.ts'),/VITE_STATIC_DEMO/);
});
