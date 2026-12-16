export const benefits = [
  { id: "rawat-inap", slug: "rawat-inap", title: "Rawat inap", kind: "Dasar" },
  { id: "rawat-jalan", slug: "rawat-jalan", title: "Rawat jalan", kind: "Pilihan" },
  { id: "gigi", slug: "perawatan-gigi", title: "Perawatan gigi", kind: "Pilihan" },
  { id: "persalinan", slug: "persalinan", title: "Persalinan", kind: "Pilihan" },
  { id: "kacamata", slug: "kacamata", title: "Kacamata", kind: "Pilihan" },
] as const;

export type Benefit = (typeof benefits)[number];
export type BenefitFilter = "Semua" | Benefit["kind"];

export function filterBenefits(filter: BenefitFilter) {
  return benefits.filter(benefit => filter === "Semua" || benefit.kind === filter);
}

export type ProductId = "prucorporate" | "pruworks";

export function consultationLink(product: ProductId, selected: readonly Benefit["id"][]) {
  const ids = benefits.filter(b => selected.includes(b.id)).map(b => b.id);
  return `/kontak?product=${product}` + (ids.length ? `&benefits=${ids.join(",")}` : "");
}

// RIPLAY Umum, korporasi non-UOB, batch 4 (261106), Fitur Utama,
// Manfaat Pertanggungan, hal. 1. Diperiksa 16 Desember 2026.
const corporateDependency = "Hanya untuk skema as-charged dengan rawat inap dan rawat jalan.";

export const products = [
  {
    id: "prucorporate",
    name: "PRUCorporate Medical",
    riplay: "https://www.prudential.co.id/content/dam/prudential-aem-lbu/plai/pdf/ps-riplay-umum-padk37-prucorporate-medical-non-uob-batch-4-261106.pdf",
    notes: {
      "rawat-inap": "Periksa batas biaya per tindakan atau skema sesuai tagihan (as-charged).",
      "rawat-jalan": "Diperlukan jika perusahaan ingin menambahkan perawatan gigi atau kacamata.",
      gigi: corporateDependency,
      persalinan: "Tanyakan batas biaya persalinan pada paket yang dipilih.",
      kacamata: corporateDependency,
    },
  },
  {
    id: "pruworks",
    name: "PRUWorks Medical",
    riplay: "https://www.prudential.co.id/content/dam/prudential-aem-lbu/plai/pdf/ps-riplay-umum-padk37-pruworks-medical-non-uob-batch-4-261106.pdf",
    notes: {
      "rawat-inap": "Periksa kelas kamar dan batas biaya perawatan dalam polis.",
      "rawat-jalan": "Tanyakan ketentuan kunjungan dokter dan obat resep.",
      gigi: "Periksa jenis tindakan gigi yang ditanggung dan batas biayanya.",
      persalinan: "Tanyakan siapa yang dapat ikut dan apakah ada masa tunggu.",
      kacamata: "Periksa batas penggantian lensa dan bingkai serta frekuensinya.",
    },
  },
] as const satisfies readonly {
  id: ProductId;
  name: string;
  riplay: string;
  notes: Record<Benefit["id"], string>;
}[];
