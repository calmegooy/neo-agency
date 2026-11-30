import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { PublicPageShell } from "@/components/PublicPageShell";
import { benefitTopics } from "@/lib/public-content";
import "../../layanan.css";
import "./manfaat.css";

type PageProps = { params: Promise<{ slug: string }> };

const benefitDetails: Record<string, { intro: string; questions: string[]; preparation: string }> = {
  "rawat-inap": {
    intro: "Rawat inap berkaitan dengan perawatan ketika peserta perlu menjalani perawatan di rumah sakit. Dalam konsultasi, perusahaan dapat membahas kebutuhan karyawan dan ketentuan manfaat yang akan dipertimbangkan.",
    questions: [
      "Bagaimana ketentuan ruang perawatan dan batas manfaat yang berlaku?",
      "Biaya dan tindakan apa saja yang termasuk dalam ketentuan program?",
      "Bagaimana prosedur penggunaan layanan dan informasi apa yang perlu disiapkan peserta?",
    ],
    preparation: "Siapkan perkiraan jumlah peserta serta pertanyaan tentang kebutuhan perawatan dan informasi yang perlu dijelaskan kepada karyawan.",
  },
  "rawat-jalan": {
    intro: "Rawat jalan menjadi topik pembahasan bagi perusahaan yang ingin memahami pilihan manfaat untuk layanan tanpa menginap. Ketersediaan dan rincian manfaat mengikuti program yang dipilih.",
    questions: [
      "Apakah konsultasi dokter, pemeriksaan, dan obat termasuk dalam pilihan manfaat?",
      "Apa batas manfaat dan ketentuan penggunaannya?",
      "Siapa saja peserta atau tanggungan yang dapat memperoleh manfaat ini?",
    ],
    preparation: "Catat kebutuhan layanan yang sering ditanyakan karyawan dan perkiraan kelompok peserta yang ingin dibahas.",
  },
  persalinan: {
    intro: "Manfaat persalinan dapat dibahas sebagai salah satu pilihan sesuai kebutuhan peserta dan program yang tersedia. Perusahaan perlu memahami ketentuan peserta serta cakupan manfaat sebelum menentukan pilihan.",
    questions: [
      "Siapa yang dapat diikutsertakan dalam manfaat persalinan?",
      "Perawatan apa yang termasuk dan bagaimana batas manfaatnya?",
      "Adakah syarat atau masa tunggu yang perlu dipahami peserta?",
    ],
    preparation: "Siapkan gambaran kebutuhan karyawan dan tanggungan serta daftar hal yang ingin dipastikan oleh HR.",
  },
  "perawatan-gigi": {
    intro: "Perawatan gigi dapat menjadi pilihan topik ketika perusahaan membahas manfaat kesehatan karyawan. Jenis perawatan dan ketentuannya perlu diperiksa pada program yang tersedia.",
    questions: [
      "Jenis perawatan gigi apa yang tercakup dalam pilihan program?",
      "Bagaimana batas penggunaan dan ketentuan untuk setiap peserta?",
      "Apakah tanggungan dapat diikutsertakan sesuai pilihan program?",
    ],
    preparation: "Catat jenis perawatan yang ingin ditanyakan dan kelompok peserta yang perlu dipertimbangkan.",
  },
  kacamata: {
    intro: "Manfaat kacamata dapat dibahas untuk memahami pilihan yang tersedia bagi peserta. Cakupan pemeriksaan maupun pembelian mengikuti syarat program yang dipilih.",
    questions: [
      "Apakah pemeriksaan mata dan pembelian kacamata termasuk dalam manfaat?",
      "Bagaimana batas manfaat dan ketentuan penggunaannya?",
      "Siapa yang dapat menggunakan manfaat ini, termasuk apakah tanggungan dapat diikutsertakan?",
    ],
    preparation: "Siapkan pertanyaan tentang kebutuhan karyawan dan informasi yang ingin disampaikan HR kepada peserta.",
  },
};

export function generateStaticParams() {
  return benefitTopics.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const benefit = benefitTopics.find((item) => item.slug === slug);
  return { title: benefit ? benefit.title + " | Neo Agency" : "Manfaat | Neo Agency" };
}

export default async function BenefitPage({ params }: PageProps) {
  const { slug } = await params;
  const benefit = benefitTopics.find((item) => item.slug === slug);
  const detail = benefitDetails[slug];
  if (!benefit || !detail) notFound();

  return (
    <PublicPageShell className="neo-service-shell">
      <div className="benefit-detail">
        <Link href="/layanan#topik-manfaat" className="benefit-detail-back"><ArrowLeft size={17} aria-hidden="true" /> Kembali ke layanan</Link>
        <header className="benefit-detail-heading">
          <div>
            <p className="benefit-detail-label">TOPIK MANFAAT / {benefit.number}</p>
            <h1>{benefit.title}</h1>
          </div>
          <p>{detail.intro}</p>
        </header>

        <figure className="benefit-detail-visual">
          <img src={"/neo-manfaat-" + benefit.slug + ".webp"} alt={"Ilustrasi suasana " + benefit.title.toLowerCase()} width="1400" height="788" />
        </figure>

        <section className="benefit-detail-questions" aria-labelledby="questions-title">
          <div>
            <p className="benefit-detail-label">BAHAN KONSULTASI</p>
            <h2 id="questions-title">Hal yang dapat Anda tanyakan.</h2>
          </div>
          <ol>
            {detail.questions.map((question, index) => (
              <li key={question}><span>{String(index + 1).padStart(2, "0")}</span><p>{question}</p></li>
            ))}
          </ol>
        </section>

        <section className="benefit-detail-preparation" aria-labelledby="preparation-title">
          <p className="benefit-detail-label">UNTUK HR / PIC PERUSAHAAN</p>
          <h2 id="preparation-title">Sebelum memulai pembahasan</h2>
          <p>{detail.preparation}</p>
          <p>Cakupan peserta, manfaat, batas, dan persyaratan mengikuti produk serta ketentuan polis yang berlaku.</p>
          <Link className="benefit-detail-button" href="/kontak">Mulai konsultasi <ArrowUpRight size={17} aria-hidden="true" /></Link>
        </section>

        <nav className="benefit-detail-more" aria-label="Topik manfaat lainnya">
          <h2>Pelajari topik lainnya</h2>
          <div>
            {benefitTopics.filter((item) => item.slug !== slug).map((item) => (
              <Link key={item.slug} href={"/layanan/manfaat/" + item.slug}>{item.title} <ArrowRight size={16} aria-hidden="true" /></Link>
            ))}
          </div>
        </nav>
      </div>
    </PublicPageShell>
  );
}