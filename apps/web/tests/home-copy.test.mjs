import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function copy(route) {
  return readFileSync(new URL(`../app/${route}page.tsx`, import.meta.url), "utf8").replace(/\s+/g, " ");
}

test("Home distinguishes basic and optional benefits without promising eligibility", () => {
  const home = copy("");
  assert.match(home, /rawat inap.{0,45}manfaat dasar/i);
  assert.match(home, /rawat jalan.{0,45}opsional/i);
  assert.match(home, /PRUCorporate Medical/);
  assert.match(home, /href="\/lacak"/);
});

test("Profile limits the consultant role and excludes personal records", () => {
  const profile = copy("profil/");
  assert.match(profile, /tidak menerbitkan polis/i);
  assert.match(profile, /jumlah karyawan/i);
  assert.match(profile, /jangan.{0,60}riwayat kesehatan/i);
});

test("Cara kerja explains editing, submission and status lookup", () => {
  const guide = copy("cara-kerja/");
  assert.match(guide, /ubah ringkasan.{0,50}sebelum/i);
  assert.match(guide, /server.{0,55}nomor referensi/i);
  assert.match(guide, /nomor referensi dan email yang sama/i);
  assert.match(guide, /href="\/lacak"/);
  assert.match(guide, /PRUWorks Medical/);
});

for (const route of ["", "profil/", "cara-kerja/"]) {
  test(`/${route} avoids unsupported product and service claims`, () => {
    assert.doesNotMatch(copy(route), /\b(?:GIO|OTP|SLA|demo|fiktif|akademik)\b|\d+\+? (?:karyawan|peserta)|1\+3|ribuan (?:RS|rumah sakit)|tanpa bias|mitra resmi/i);
  });
}

test('footer presents the project owner’s email and telephone links', () => {
  const footer = readFileSync(new URL('../components/SiteFooter.tsx', import.meta.url), 'utf8');
  assert.match(footer, /mailto:\$\{email\}/);
  assert.match(footer, /tel:\$\{phone\}/);
  assert.doesNotMatch(footer, /@gmail\.com|08\d{8,}/);
  assert.doesNotMatch(footer, /demo akademik|data fiktif/i);
});