import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read = file => readFileSync(file, 'utf8')
test('cpanel uses a private bootstrap and a dedicated public upload folder',()=>{
  assert.match(read('api/index.php'), /NEO_UPLOAD_DIRECTORY/)
  const entry=read('hosting/index.php')
  assert.match(entry,/dirname\(__DIR__, 2\)/)
  assert.match(entry,/neoagency\.skom\.id/)
  assert.match(entry,/503/)
  const rules=read('hosting/.htaccess')
  assert.match(rules,/RewriteRule .*index.html/)
  assert.match(rules,/api/)
  assert.match(rules,/https:\/\/neoagency\.skom\.id/)
})
