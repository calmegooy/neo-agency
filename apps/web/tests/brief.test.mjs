import test from "node:test";
import assert from "node:assert/strict";
import * as brief from "../lib/brief.ts";
import { validateConsultationInput } from "../lib/validation.ts";

test("prefills only recognized services and unique supported benefits", () => {
  assert.deepEqual(brief.prefill("?product=prucorporate&benefits=gigi,unknown,gigi,%20rawat-inap"), {
    serviceId: "SRV-PACKAGE-5", benefits: ["rawat-inap", "gigi"],
  });
  assert.equal(brief.prefill("?product=pruworks").serviceId, "SRV-CUSTOM-20");
  assert.deepEqual(brief.prefill("?product=constructor&benefits=constructor"), { serviceId: "", benefits: [] });
});

const empty = { size: "", benefits: [], dependents: "", timing: "" };
test("readiness counts known topics, never headcount or number of benefits", () => {
  assert.equal(brief.review(empty).missing.length, 4);
  const partial = brief.review({ ...empty, benefits: ["gigi", "persalinan"] });
  assert.deepEqual(partial.missing, ["Jumlah karyawan", "Tanggungan", "Target mulai"]);
  const complete = brief.review({ size: "1–4", benefits: ["gigi"], dependents: "Tidak", timing: "Segera" });
  assert.deepEqual(complete.missing, []);
});

test("a blank or full brief fits the existing message contract without exposing product codes", () => {
  for (const data of [empty, { size: "250 atau lebih", benefits: brief.benefitIds,
    dependents: "Pasangan dan anak", timing: "Lebih dari 6 bulan" }]) {
    const message = brief.summary(data, data === empty ? "" : "x".repeat(1500));
    assert.match(message, data === empty ? /Jumlah karyawan: Belum tahu/ : /Rawat inap, Rawat jalan, Gigi, Persalinan, Kacamata/);
    assert.equal(validateConsultationInput({ serviceId: "SRV-PACKAGE-5", requesterName: "Demo",
      requesterEmail: "demo@example.test", subject: "Konsultasi", consent: true, message }, { requireConsent: true }).valid, true);
  }
});

test("public service names are neutral and confirmation carries only the encoded reference", () => {
  assert.equal(brief.serviceLabel("SRV-PACKAGE-5"), "Paket terstruktur");
  assert.equal(brief.serviceLabel("SRV-CUSTOM-20"), "Program kustom");
  assert.equal(brief.confirmationUrl("ABC&subject=demo"), "/konfirmasi?ref=ABC%26subject%3Ddemo");
});
