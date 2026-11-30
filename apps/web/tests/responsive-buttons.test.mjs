import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const appRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const globalCss = readFileSync(join(appRoot, "app/globals.css"), "utf8");
const portalCss = readFileSync(join(appRoot, "app/portal/portal-dashboard.css"), "utf8");
const foundationCss = readFileSync(join(appRoot, "app/foundation.css"), "utf8");
const trackCss = readFileSync(join(appRoot, "app/lacak/lacak.css"), "utf8");
const stackedActionPages = ["faq", "cara-kerja", "profil", "lacak", "layanan", "kontak"];

function findBlock(source, start) {
  const open = source.indexOf("{", start);
  if (open < 0) return "";

  let depth = 1;
  for (let cursor = open + 1; cursor < source.length; cursor += 1) {
    if (source[cursor] === "{") depth += 1;
    if (source[cursor] === "}" && --depth === 0) return source.slice(open + 1, cursor);
  }
  return "";
}

function rule(source, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(`(?:^|})\\s*${escaped}\\s*\\{`, "m").exec(source);
  return match ? findBlock(source, match.index + match[0].lastIndexOf(selector)) : "";
}

function media(source, query) {
  const index = source.indexOf(query);
  return index < 0 ? "" : findBlock(source, index);
}

function cssColor(block, property) {
  return new RegExp(`${property}:\\s*(#[0-9a-fA-F]{6})`).exec(block)?.[1] ?? "";
}

function luminance(hex) {
  const channels = hex.slice(1).match(/.{2}/g).map((channel) => parseInt(channel, 16) / 255);
  const linear = channels.map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(foreground, background) {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

test("shared CTA buttons keep long labels inside their available width", () => {
  const button = rule(globalCss, ".button");
  assert.match(button, /max-width:\s*100%/);
  assert.match(button, /white-space:\s*normal/);
  assert.match(button, /overflow-wrap:\s*anywhere/);
  assert.match(button, /min-height:\s*52px/);
});

test("page-specific CTA variants also wrap long or unbreakable labels", () => {
  const variants = [
    ".button",
    ".contact-page-button",
    ".faq-page-button",
    ".how-page-button",
    ".profile-page-button",
    ".track-page-button",
    ".service-page-button",
    ".benefit-detail-button",
  ];
  const selector = variants.join(", ");
  const wrapping = rule(globalCss, selector);

  for (const variant of variants) assert.ok(wrapping && globalCss.includes(variant), `${variant} must receive shared wrapping rules`);
  assert.match(wrapping, /max-width:\s*100%/);
  assert.match(wrapping, /white-space:\s*normal/);
  assert.match(wrapping, /overflow-wrap:\s*anywhere/);
});

test("narrow home hero CTAs stack without becoming full-width bars", () => {
  const mobile = media(globalCss, "@media(max-width:420px)");
  const group = rule(mobile, ".hero-actions");
  const button = rule(mobile, ".hero-actions .button");
  assert.match(group, /flex-direction:\s*column/);
  assert.match(group, /align-items:\s*flex-start/);
  assert.doesNotMatch(button, /(?:^|\n)\s*width:\s*100%;/);
});

test("portal table actions can wrap at the mobile layout breakpoint", () => {
  const mobile = media(portalCss, "@media (max-width: 820px)");
  const actions = rule(mobile, ".salleist-row-actions");
  assert.match(actions, /flex-wrap:\s*wrap/);
  assert.doesNotMatch(actions, /white-space:\s*nowrap/);
});

test("admin, HR, and participant portal topbars can wrap on narrow screens", () => {
  const mobile = media(portalCss, "@media (max-width: 820px)");
  assert.match(rule(mobile, ".salleist-topbar"), /flex-wrap:\s*wrap/);
  assert.match(rule(mobile, ".salleist-topbar-left"), /max-width:\s*none/);
});

test("portal action buttons meet 44px touch height on coarse pointers", () => {
  const touch = media(portalCss, "@media (pointer: coarse)");
  assert.match(touch, /\.salleist-btn[\s\S]*?\.salleist-status-select-sm[\s\S]*?min-height:\s*44px/);
  assert.match(touch, /\.salleist-dots-btn[\s\S]*?width:\s*44px[\s\S]*?height:\s*44px/);
});

test("WhatsApp quick action has readable contrast and a useful hit target", () => {
  const button = rule(portalCss, ".salleist-whatsapp-btn");
  const label = rule(portalCss, ".salleist-whatsapp-btn span");
  const foreground = cssColor(button, "color");
  const background = cssColor(button, "background");

  assert.ok(foreground && background, "WhatsApp button must define explicit foreground and background colors");
  assert.ok(contrastRatio(foreground, background) >= 4.5, "small WhatsApp button text must meet WCAG AA contrast");
  assert.equal(cssColor(label, "color"), "#ffffff", "the nested label must stay white over the metadata span rule");
  assert.match(button, /min-height:\s*44px/);
  assert.match(button, /font-size:\s*12(?:\.5)?px/);
});

test("small SLA status text keeps sufficient contrast on its tinted surface", () => {
  const box = rule(trackCss, ".track-sla-badge-box");
  const small = rule(trackCss, ".track-sla-badge-box small");
  const foreground = cssColor(small, "color");
  const background = cssColor(box, "background");

  assert.ok(foreground && background, "SLA note needs explicit readable text and surface colors");
  assert.ok(contrastRatio(foreground, background) >= 4.5, "small SLA text must meet WCAG AA contrast");
});

test("small positive status labels meet contrast on light and dark KPI cards", () => {
  const trend = rule(portalCss, ".salleist-trend-pos");
  const darkTrend = rule(portalCss, ".salleist-kpi-card.is-dark .salleist-trend-pos");
  const availability = rule(portalCss, ".salleist-avail-tag");

  assert.ok(contrastRatio(cssColor(trend, "color"), "#ffffff") >= 4.5);
  assert.ok(contrastRatio(cssColor(darkTrend, "color"), "#141416") >= 4.5);
  assert.ok(contrastRatio(cssColor(availability, "color"), "#ffffff") >= 4.5);
});

test("drawer metadata labels remain readable on white surfaces", () => {
  const metadata = rule(portalCss, ".salleist-meta-item span");
  assert.ok(contrastRatio(cssColor(metadata, "color"), "#ffffff") >= 4.5);
});

test("portal gateway header keeps its navigation in a compact mobile layout", () => {
  const mobile = media(portalCss, "@media (max-width: 600px)");
  const header = rule(mobile, ".salleist-gateway-header-inner");
  const nav = rule(mobile, ".salleist-gateway-nav");
  const button = rule(mobile, ".salleist-gateway-nav .salleist-btn");
  const main = rule(mobile, ".salleist-gateway-main");

  assert.match(header, /height:\s*auto/);
  assert.match(header, /align-items:\s*flex-start/);
  assert.match(nav, /justify-content:\s*flex-start/);
  assert.match(button, /width:\s*fit-content/);
  assert.match(button, /min-height:\s*44px/);
  assert.doesNotMatch(button, /(?:^|\n)\s*width:\s*100%;/);
  assert.match(main, /min-width:\s*0/);
});

test("portal role cards use two columns on tablet and one on phone", () => {
  const tablet = media(portalCss, "@media (max-width: 980px)");
  const phone = media(portalCss, "@media (max-width: 600px)");
  assert.match(rule(tablet, ".salleist-gateway-grid"), /grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
  assert.match(rule(phone, ".salleist-gateway-grid"), /grid-template-columns:\s*minmax\(0,\s*1fr\)/);
});

test("confirmation and tracking result actions stay readable on narrow screens", () => {
  const mobile = media(foundationCss, "@media (max-width: 620px)");
  const actions = rule(mobile, ".neo-result-actions");
  const primary = rule(foundationCss, ".neo-primary-button");

  assert.match(actions, /align-items:\s*flex-start/);
  assert.match(actions, /flex-direction:\s*column/);
  assert.match(primary, /max-width:\s*100%/);
  assert.match(primary, /overflow-wrap:\s*anywhere/);
});

test("stacked public-page actions keep their content width and align to the copy", () => {
  const expectedSelectors = [
    ".faq-page-actions",
    ".how-page-actions",
    ".profile-page-actions",
    ".track-page-actions",
    ".service-page-actions",
    ".contact-page-actions",
  ];

  for (const [index, page] of stackedActionPages.entries()) {
    const css = readFileSync(join(appRoot, `app/${page}/${page}.css`), "utf8");
    const mobile = media(css, "@media (max-width: 600px)");
    const actions = rule(mobile, expectedSelectors[index]);
    assert.match(actions, /flex-direction:\s*column/);
    assert.match(actions, /align-items:\s*flex-start/);
  }
});
