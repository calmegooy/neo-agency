import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {frequentlyAskedQuestions as faq} from '../lib/public-content.ts';
const source = path => readFileSync(new URL('../'+path, import.meta.url),'utf8');

test('catalogue, demo services and FAQs do not promise eligibility or simulated OTP', () => {
  for (const path of ['lib/public-content.ts','lib/neo-prototype.ts','lib/public-prototype.ts','components/ScrollShowcase.tsx','app/faq/page.tsx']) {
    const stale=source(path).match(/(?:minimal|mulai) (?:5|20) (?:calon )?(?:karyawan|peserta)|\bGIO\b|\bOTP\b/i);
    assert.equal(stale?.[0],undefined,path);
  }
  assert.ok(faq.some(x=>x.answer.includes('nomor referensi') && x.answer.includes('email')));
  assert.ok(faq.some(x=>/dasar/i.test(x.answer) && /pilihan/i.test(x.answer)));
});
test('data use is explained before submission, without exposing partner photos', () => {
  assert.match(source('components/SiteFooter.tsx'), /href="\/privasi"/);
  const notice=source('app/privasi/page.tsx');
  for(const fact of [/fiktif/i,/hapus/i,/server/i,/pengelola/i,/nomor referensi/i]) assert.match(notice,fact);
  for(const asset of ['prucorporate.jpg','pruworks-custom.jpg']) assert.equal(existsSync(new URL('../public/'+asset,import.meta.url)),false);
});
test('confirmation never renders company or subject from a URL or asserts a made-up status', () => {
  const page=source('app/konfirmasi/page.tsx');
  assert.doesNotMatch(page,/get\("(subject|company|service)"\)|<dd>Baru|berhasil disimpan/);
  assert.match(page,/lacak\?ref=/);
});
test('hero helps HR compare benefits without implying guaranteed cashless coverage',()=>{
  const hero=source('components/HeroScroll.tsx');
  assert.ok(hero.includes('Bandingkan manfaat'));
  assert.ok(!hero.includes('cashless bagi seluruh'));
});
