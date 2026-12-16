export const benefitLabels = {
  "rawat-inap": "Rawat inap",
  "rawat-jalan": "Rawat jalan",
  gigi: "Gigi",
  persalinan: "Persalinan",
  kacamata: "Kacamata",
};
export type Benefit = keyof typeof benefitLabels;
export const benefitIds = Object.keys(benefitLabels) as Benefit[];

export function prefill(search: string) {
  const params = new URLSearchParams(search);
  const product = params.get("product");
  const requested = new Set(params.get("benefits")?.split(",").map(id => id.trim()));
  return {
    serviceId: product === "prucorporate" ? "SRV-PACKAGE-5"
      : product === "pruworks" ? "SRV-CUSTOM-20" : "",
    benefits: benefitIds.filter(id => requested.has(id)),
  };
}

export type Brief = { size: string; benefits: Benefit[]; dependents: string; timing: string };

export function review(brief: Brief) {
  const rows = [
    ["Jumlah karyawan", brief.size],
    ["Prioritas manfaat", brief.benefits.map(id => benefitLabels[id]).join(", ")],
    ["Tanggungan", brief.dependents],
    ["Target mulai", brief.timing],
  ];
  const missing = rows.filter(([, value]) => !value).map(([label]) => label);
  return { rows, missing };
}

export function summary(brief: Brief, notes: string) {
  const lines = review(brief).rows.map(([label, value]) => `${label}: ${value || "Belum tahu"}`);
  if (notes.trim()) lines.push(`Catatan: ${notes.trim()}`);
  return lines.join("\n");
}

export function serviceLabel(id: string, fallback = "Konsultasi awal") {
  if (id === "SRV-PACKAGE-5") return "Paket terstruktur";
  if (id === "SRV-CUSTOM-20") return "Program kustom";
  return fallback;
}

export function confirmationUrl(ref: string) {
  return `/konfirmasi?${new URLSearchParams({ ref })}`;
}
