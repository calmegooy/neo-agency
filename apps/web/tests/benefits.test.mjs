import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import * as catalog from "../lib/benefits.ts";

test("filter distinguishes basic from optional benefits without changing detail slugs", () => {
  assert.deepEqual(catalog.filterBenefits("Dasar").map(b => b.id), ["rawat-inap"]);
  assert.deepEqual(catalog.filterBenefits("Pilihan").map(b => b.id), ["rawat-jalan", "gigi", "persalinan", "kacamata"]);
  const all = catalog.filterBenefits("Semua");
  assert.equal(all.length, 5);
  assert.equal(all.find(b => b.id === "gigi").slug, "perawatan-gigi");
});

test("consultation links carry only unique priorities, including those hidden by filters", () => {
  for (const product of ["prucorporate", "pruworks"]) {
    const base = `/kontak?product=${product}`;
    assert.equal(catalog.consultationLink(product, []), base);
    assert.equal(catalog.consultationLink(product, ["gigi", "other", "rawat-inap", "gigi"]), `${base}&benefits=rawat-inap,gigi`);
    assert.equal(catalog.consultationLink(product, catalog.benefits.map(b => b.id)),
      `${base}&benefits=rawat-inap,rawat-jalan,gigi,persalinan,kacamata`);
  }
});

test("each product links to its own corporate RIPLAY and explains benefit conditions", () => {
  const [corporate, works] = catalog.products;
  assert.deepEqual(catalog.products.map(p => p.name), ["PRUCorporate Medical", "PRUWorks Medical"]);
  for (const p of catalog.products) {
    const source = new URL(p.riplay);
    assert.equal(source.origin, "https://www.prudential.co.id");
    assert.ok(source.pathname.endsWith(`-${p.id}-medical-non-uob-batch-4-261106.pdf`));
    for (const benefit of catalog.benefits) assert.ok(p.notes[benefit.id]);
  }
  for (const id of ["gigi", "kacamata"]) {
    assert.match(corporate.notes[id], /as-charged.*rawat inap dan rawat jalan/);
    assert.doesNotMatch(works.notes[id], /as-charged/);
  }
});

test("catalog and detail pages use the same comparison and no partner photography", () => {
  const source = file => readFileSync(new URL(`../app/layanan/${file}`, import.meta.url), "utf8");
  const comparison = source("InteractiveServiceCatalog.tsx");
  const detail = source("manfaat/[slug]/page.tsx");
  for (const page of [source("page.tsx"), detail]) assert.match(page, /<InteractiveServiceCatalog/);
  assert.doesNotMatch(comparison + detail, /prucorporate\.jpg|pruworks-custom\.jpg|\bGIO\b/i);
  assert.match(comparison, /type="checkbox"/);
  assert.match(comparison, /href=\{product.riplay\}/);
  assert.match(comparison, /consultationLink\(product.id, selected\)/);
});
