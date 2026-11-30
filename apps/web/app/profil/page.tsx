import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { PublicPageShell } from "@/components/PublicPageShell";
import "./profil.css";

export const metadata: Metadata = {
  title: "Profil & Nilai Konsultasi | Neo Agency",
  description:
    "Kenali pendekatan Neo Agency dalam mendampingi pimpinan perusahaan dan HR merancang program asuransi kesehatan karyawan secara terukur, objektif, dan transparan.",
};

const missions = [
  {
    number: "01",
    title: "Pendampingan Strategis Manajemen & HR",
    text: "Membantu merumuskan kebijakan benefit karyawan yang rasional, efisien, dan kompetitif melalui analisis rasio klaim serta simulasi anggaran tahunan.",
  },
  {
    number: "02",
    title: "Transparansi & Kemudahan bagi Karyawan",
    text: "Menyajikan ringkasan manfaat resmi dalam format yang ringkas dan mudah dipahami, didukung kemudahan berobat dengan fasilitas cashless di rumah sakit rekanan.",
  },
  {
    number: "03",
    title: "Integritas Konsultasi & Kepatuhan Privasi",
    text: "Memberikan telaah perbandingan opsi program secara objektif tanpa bias produk, serta menjaga kerahasiaan data internal perusahaan sesuai UU PDP.",
  },
] as const;

const foundations = [
  {
    number: "01",
    title: "Analisis berbasis data riil",
    summary:
      "Setiap rekomendasi bertumpu pada komposisi demografi karyawan, profil risiko pekerjaan, dan target efisiensi anggaran korporasi.",
  },
  {
    number: "02",
    title: "Kejelasan informasi bebas jargon",
    summary:
      "Menyederhanakan klausul teknis polis menjadi panduan praktis yang mudah dicerna oleh manajemen maupun seluruh tim kerja.",
  },
  {
    number: "03",
    title: "Efisiensi beban operasional HR",
    summary:
      "Meringankan tugas tim HR mulai dari penyiapan data awal, komparasi proposal, hingga pendampingan mutasi kepesertaan berkala.",
  },
  {
    number: "04",
    title: "Keberlanjutan biaya jangka panjang",
    summary:
      "Menjaga keseimbangan antara kelayakan plafon perlindungan tim dan stabilitas rasio klaim tahunan (claims loss ratio).",
  },
] as const;

const principles = [
  {
    number: "01",
    title: "Integritas (Integrity)",
    text: "Bekerja dengan jujur, objektif dalam komparasi opsi, dan teguh menjaga kerahasiaan data organisasi serta informasi medis karyawan.",
  },
  {
    number: "02",
    title: "Keahlian (Expertise)",
    text: "Memahami secara mendalam dinamika asuransi kesehatan kumpulan (Sistem Paket maupun Kustom) serta regulasi ketenagakerjaan.",
  },
  {
    number: "03",
    title: "Pelayanan (Service)",
    text: "Responsif dalam mendampingi kendala kepesertaan yang dihadapi tim HR dan memberikan panduan saat terjadi kebutuhan klaim darurat.",
  },
  {
    number: "04",
    title: "Kolaborasi (Collaboration)",
    text: "Menjadi jembatan aktif yang menyelaraskan arahan pimpinan perusahaan, beban kerja HR, dan ketenangan proteksi seluruh tim.",
  },
  {
    number: "05",
    title: "Kejelasan (Clarity)",
    text: "Menghadirkan alur konsultasi yang tertib, penyajian data yang transparan, dan pelacakan mandiri yang akuntabel.",
  },
] as const;

const audiences = [
  {
    number: "01",
    badge: "Pengambil keputusan",
    title: "Pimpinan & Manajemen",
    text: "Membutuhkan proyeksi anggaran yang akurat, perbandingan opsi yang tidak bias, dan kepastian efisiensi investasi atas kesejahteraan tim.",
  },
  {
    number: "02",
    badge: "Pintu masuk utama",
    title: "HR Manager & PIC",
    text: "Menerima mandat mengelola program kesehatan dan sering menghadapi pertanyaan berulang. Kami mendampingi dari pemetaan data awal hingga materi sosialisasi.",
  },
  {
    number: "03",
    badge: "Penerima manfaat",
    title: "Karyawan & Anggota Keluarga",
    text: "Berhak memahami hak perlindungan medis, batasan pertanggungan, dan prosedur berobat cashless tanpa harus membaca ratusan halaman dokumen polis yang rumit.",
  },
] as const;

const roles = [
  {
    name: "Perusahaan & Manajemen",
    responsibility: "Menetapkan kebijakan kompensasi kesejahteraan dan mengesahkan alokasi anggaran premi resmi.",
    agency: "Menyiapkan matriks komparasi objektif, simulasi biaya, dan rekomendasi program untuk pertimbangan pimpinan.",
  },
  {
    name: "HR / PIC Perusahaan",
    responsibility: "Mengelola administrasi pendaftaran kepesertaan dan menjembatani komunikasi ke seluruh anggota tim.",
    agency: "Mendampingi perumusan kebutuhan awal, koordinasi mutasi berkala, dan penyusunan buku panduan manfaat ringkas.",
  },
  {
    name: "Karyawan & Peserta",
    responsibility: "Memahami dan memanfaatkan hak perlindungan kesehatan sesuai ketentuan organisasinya.",
    agency: "Menyajikan ringkasan manfaat program yang disetujui dalam format yang transparan, jelas, dan mudah diakses.",
  },
  {
    name: "Penyedia Asuransi (Insurer)",
    responsibility: "Menerbitkan polis resmi, mengelola dana premi, dan memproses persetujuan penjaminan klaim medis.",
    agency: "Bertindak sebagai konsultan pendamping independen; penerbitan polis resmi dan keputusan klaim tetap berada pada penyedia asuransi berwenang.",
  },
] as const;

export default function ProfilePage() {
  return (
    <PublicPageShell className="neo-profile-shell">
      <div className="profile-page">
        {/* 1. Hero Section */}
        <section className="profile-page-hero" aria-labelledby="profile-hero-title">
          <img
            src="/neo-profile-consultation-v1.webp"
            alt="Konsultasi program kesehatan karyawan di ruang rapat Neo Agency"
            width="1600"
            height="900"
          />
          <div className="profile-page-hero-content">
            <p className="profile-page-label">TENTANG NEO AGENCY</p>
            <h1 id="profile-hero-title">Mendampingi perusahaan mengelola perlindungan kesehatan tim.</h1>
            <p>
              Kami hadir membantu HR, pimpinan, dan manajemen perusahaan memetakan kebutuhan proteksi,
              menimbang opsi program kesehatan kumpulan, dan menyajikan informasi yang transparan bagi
              seluruh karyawan.
            </p>
            <div className="profile-page-actions">
              <Link href="/kontak" className="profile-page-button profile-page-button-light">
                Mulai konsultasi <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
              <Link href="/layanan" className="profile-page-button profile-page-button-ghost">
                Lihat katalog layanan <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* 2. Intro Section */}
        <section className="profile-page-intro" aria-labelledby="profile-intro-title">
          <div>
            <p className="profile-page-label">PENDEKATAN KAMI</p>
            <h2 id="profile-intro-title">
              Di antara kebutuhan strategis perusahaan dan ketenangan perlindungan tim.
            </h2>
          </div>
          <div className="profile-page-intro-copy">
            <p>
              Memilih program perlindungan kesehatan untuk puluhan atau ratusan karyawan bukan sekadar
              memilih brosur paket asuransi. Ada pertimbangan rasional mengenai anggaran tahunan, profil
              risiko kerja industri, komposisi tanggungan keluarga, serta bagaimana ketentuan manfaat tersebut
              dapat dijelaskan secara transparan kepada setiap anggota tim.
            </p>
            <p>
              Neo Agency mendampingi HR dan PIC perusahaan dari langkah pemetaan awal, membandingkan opsi
              Sistem Paket Korporat maupun Sistem Kustom Terintegrasi, hingga menyiapkan materi sosialisasi
              dalam bahasa yang lugas.
            </p>
            <p>
              Sebagai mitra konsultasi independen, kami memegang batas peran yang jelas: penerbitan polis,
              pengelolaan premi resmi, dan keputusan klaim medis tetap menjadi kewenangan penyedia asuransi
              yang disetujui perusahaan.
            </p>
            <Link href="/layanan" className="profile-page-text-link">
              Pelajari solusi program di Layanan <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* 3. Visi & Misi Section */}
        <section className="profile-page-vision" aria-labelledby="profile-vision-title">
          <div className="profile-page-section-heading">
            <div>
              <p className="profile-page-label">VISI &amp; MISI</p>
              <h2 id="profile-vision-title">Komitmen pelayanan dan arah pendampingan.</h2>
            </div>
            <p>
              Menjadikan program perlindungan kesehatan bukan beban administratif yang membingungkan,
              melainkan instrumen kepedulian yang nyata bagi produktivitas tim dan stabilitas perusahaan.
            </p>
          </div>
          <div className="profile-page-vision-grid">
            <div className="profile-page-vision-card">
              <div>
                <p className="profile-page-label">VISI UTAMA</p>
                <blockquote className="profile-page-vision-quote">
                  &ldquo;Menjadi mitra konsultasi terpercaya dalam menjembatani kebutuhan efisiensi anggaran
                  korporasi dan ketenangan perlindungan kesehatan komprehensif bagi tenaga kerja di Indonesia,
                  dilandasi integritas, objektivitas, dan tanggung jawab.&rdquo;
                </blockquote>
              </div>
              <p className="profile-page-vision-sub">
                Fokus kami adalah memastikan setiap pemangku kepentingan memahami manfaat yang dipilih,
                dari meja pimpinan hingga ke setiap karyawan.
              </p>
            </div>
            <ol className="profile-page-mission-list">
              {missions.map((mission) => (
                <li key={mission.number} className="profile-page-mission-item">
                  <span className="profile-page-mission-number">{mission.number}</span>
                  <div>
                    <h3>{mission.title}</h3>
                    <p>{mission.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 4. Landasan Kerja (Philosophy) */}
        <section className="profile-page-foundations" aria-labelledby="profile-foundations-title">
          <div className="profile-page-foundations-image">
            <img
              src="/neo-profile-client-v1.webp"
              alt="Perwakilan perusahaan mendiskusikan kebutuhan karyawan bersama konsultan Neo Agency"
              width="1600"
              height="800"
              loading="lazy"
            />
          </div>
          <div className="profile-page-foundations-copy">
            <p className="profile-page-label">LANDASAN KERJA</p>
            <h2 id="profile-foundations-title">Empat prinsip utama dalam mendampingi klien.</h2>
            <p className="profile-page-foundations-lead">
              Prinsip terarah yang menjadi pegangan kami dalam membantu HR dan pimpinan perusahaan:
            </p>
            <ol className="profile-page-foundations-list">
              {foundations.map((item) => (
                <li key={item.number}>
                  <span>{item.number}</span>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.summary}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 5. Nilai & Prinsip Kerja */}
        <section className="profile-page-principles" aria-labelledby="profile-principles-title">
          <div className="profile-page-section-heading">
            <div>
              <p className="profile-page-label">NILAI INTI</p>
              <h2 id="profile-principles-title">Lima prinsip dalam setiap proses.</h2>
            </div>
            <p>
              Standar integritas dan komitmen layanan yang kami jaga dalam setiap interaksi bersama
              organisasi mitra.
            </p>
          </div>
          <div className="profile-page-principles-list">
            {principles.map((principle) => (
              <div key={principle.number} className="profile-page-principle-row">
                <span className="profile-page-principle-number">{principle.number}</span>
                <h3>{principle.title}</h3>
                <p>{principle.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Siapa yang Kami Dampingi */}
        <section className="profile-page-audiences" aria-labelledby="profile-audiences-title">
          <div className="profile-page-section-heading">
            <div>
              <p className="profile-page-label">SIAPA YANG KAMI LAYANI</p>
              <h2 id="profile-audiences-title">Dukungan tepat untuk setiap pihak di ekosistem perusahaan.</h2>
            </div>
            <p>
              Program kesehatan melibatkan pengambil keputusan, pengelola teknis, dan penerima manfaat.
              Kami menyusun materi agar setiap pihak memperoleh informasi yang relevan dengan tugasnya.
            </p>
          </div>
          <div className="profile-page-audiences-grid">
            {audiences.map((audience) => (
              <article key={audience.number} className="profile-page-audience-card">
                <span className="profile-page-audience-number">{audience.number} / 03</span>
                <h3>{audience.title}</h3>
                <strong className="profile-page-audience-label">{audience.badge}</strong>
                <p>{audience.text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* 7. Batas Kewenangan & Pembagian Peran */}
        <section className="profile-page-roles" aria-labelledby="profile-roles-title">
          <div className="profile-page-section-heading">
            <div>
              <p className="profile-page-label">BATAS KEWENANGAN &amp; PERAN</p>
              <h2 id="profile-roles-title">Jembatan yang menjaga batas tanggung jawab.</h2>
            </div>
            <p>
              Neo Agency bekerja secara fokus di ruang pendampingan dan konsultasi. Kami menegaskan pembagian
              peran setiap pihak demi transparansi dan akuntabilitas tata kelola.
            </p>
          </div>

          <div className="profile-roles-table-wrap">
            <table className="profile-roles-table">
              <thead>
                <tr>
                  <th scope="col" style={{ width: "26%" }}>Pihak</th>
                  <th scope="col" style={{ width: "37%" }}>Tugas &amp; Tanggung Jawab</th>
                  <th scope="col" style={{ width: "37%" }}>Peran Konsultan Neo Agency</th>
                </tr>
              </thead>
              <tbody>
                {roles.map((role) => (
                  <tr key={role.name}>
                    <td className="profile-role-cell-party">
                      <strong>{role.name}</strong>
                    </td>
                    <td className="profile-role-cell-resp">
                      <span className="profile-mobile-tag" aria-hidden="true">Tugas &amp; Tanggung Jawab</span>
                      <p>{role.responsibility}</p>
                    </td>
                    <td className="profile-role-cell-agency">
                      <span className="profile-mobile-tag" aria-hidden="true">Peran Neo Agency</span>
                      <p>{role.agency}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="profile-page-roles-note">
            Rangkuman program yang dapat diakses oleh tim HR dan karyawan bersumber langsung dari ketentuan
            resmi yang telah disepakati dan disahkan bersama pimpinan perusahaan.
          </p>
        </section>

        {/* 8. Bottom CTA */}
        <section className="profile-page-cta" aria-labelledby="profile-cta-title">
          <img src="/neo-office-closing-v2.webp" alt="" loading="lazy" />
          <div className="profile-page-cta-content">
            <p className="profile-page-label">MULAI KONSULTASI</p>
            <h2 id="profile-cta-title">Mari diskusikan kebutuhan perusahaan Anda.</h2>
            <p>
              Sampaikan gambaran awal organisasi dan tantangan yang ingin Anda pecahkan bersama konsultan kami.
            </p>
            <Link href="/kontak" className="profile-page-button profile-page-button-dark">
              Buka formulir konsultasi <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </PublicPageShell>
  );
}
