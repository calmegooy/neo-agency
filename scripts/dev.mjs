import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createServer } from 'vite';

const portable = join(process.env.LOCALAPPDATA || '.', 'Programs', 'NeoPHP84', 'php.exe');
const php = process.env.PHP_BIN || (existsSync(portable) ? portable : 'php');
const options = php === portable ? ['-d',`extension_dir=${join(dirname(php),'ext')}`,...['pdo_sqlite','mbstring','curl','openssl','fileinfo','gd'].flatMap(ext=>['-d',`extension=${ext}`])] : [];
const bundle = join(dirname(php), 'ca-bundle.pem');
if (php === portable && existsSync(bundle)) options.push('-d', `curl.cainfo=${bundle}`);
const api = spawn(php, [...options, '-S', '127.0.0.1:8194', 'scripts/router.php'], {
  stdio: 'inherit', env: {...process.env, NEO_AGENCY_TURNSTILE_TEST: '1'},
});
api.on('error', () => { console.error('PHP 8.2+ diperlukan. Atur PHP_BIN ke lokasi PHP.'); process.exit(1); });
api.on('exit', code => process.exit(code ?? 1));
process.on('exit', () => api.kill());
try {
  const web = await createServer();
  await web.listen();
  web.printUrls();
} catch (error) { console.error(error); process.exit(1); }
