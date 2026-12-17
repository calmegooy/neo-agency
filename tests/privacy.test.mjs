import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const local = join(process.env.LOCALAPPDATA || '.', 'Programs', 'NeoPHP84', 'php.exe');
const php = process.env.PHP_BIN || (existsSync(local) ? local : 'php');

test('public and CMS resource responses exclude legacy channels without touching stored data', t => {
  // Exercise the real serializer with in-memory rows, not the database bootstrap.
  const source = readFileSync('api/index.php', 'utf8');
  const functions = source.match(/^function (?:rows|contact_safe_\w+)\([^]*?^}/gm);
  const result = spawnSync(php, [], { encoding: 'utf8', input: `<?php
${functions.join('\n')}
class FixtureRows extends PDOStatement {
    public function __construct(public array $items) {}
    public function fetchAll(int $mode = PDO::FETCH_DEFAULT, mixed ...$args): array { return $this->items; }
}
class FixtureSource extends PDO {
    public function __construct(public array $items) {}
    public function query(string $query, ?int $fetchMode = null, mixed ...$args): PDOStatement|false {
        return new FixtureRows($this->items);
    }
}
$items = [];
foreach (['intro','form','phone','email','instagram','office','address'] as $key) {
    $items[] = ['section_key'=>'contact_'.$key, 'page_key'=>'contact', 'status'=>'published', 'eyebrow'=>'Informasi kantor'];
}
foreach ([true, false] as $public) {
    $result[] = rows(new FixtureSource($items), 'page_sections', $public);
    $result[] = rows(new FixtureSource([['name'=>'Agent', 'contact'=>'private']]), 'agents', $public);
}
$result[] = rows(new FixtureSource([['title'=>'Award', 'caption'=>'Team @oldpartner', 'direct_url'=>'https://www.instagram.com/oldpartner/']]), 'recognition', true);
$result[] = rows(new FixtureSource([['section_key'=>'global_footer','page_key'=>'global','title'=>'Talk','button_url'=>'https://wa.me/6200000000','status'=>'published']]), 'page_sections');
echo json_encode($result);` });
  if (result.error?.code === 'ENOENT') return t.skip('PHP CLI not installed');
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const output = JSON.parse(result.stdout);
  assert.deepEqual(output[4], [{title:'Award', caption:'Team', direct_url:''}]);
  assert.equal(output[5][0].button_url, '/kontak');
  for (const offset of [0, 2]) {
    assert.deepEqual(output[offset].map(row => row.section_key), ['contact_intro', 'contact_form']);
    assert.equal(output[offset][0].eyebrow, 'Hubungi kami');
    assert.deepEqual(output[offset + 1], [{name:'Agent'}]);
  }
});
