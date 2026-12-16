import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { PublicPageShell } from "@/components/PublicPageShell";
import "./profil.css";

export const metadata: Metadata = {
  title: "Profil dan peran konsultan | Neo Agency",
  description:
    "Kenali cara Neo Agency membantu HR menyusun kebutuhan asuransi kesehatan karyawan dan batas peran konsultan.",
};

const missions = [
  {
    number: "01",
    title: "Mendengar dulu",
    text: "Kami mulai dari pertanyaan HR, termasuk hal yang belum bisa dijawab saat mengisi formulir.",
  },
  {
    number: "02",
    title: "Menjelaskan pilihan",
    text: "Kami membedakan manfaat dasar dari pilihan tambahan dan menunjukkan syarat yang perlu diperiksa.",
  },
  {
    number: "03",
    title: "Membatasi informasi yang diminta",
    text: "Cukup gunakan perkiraan jumlah peserta. Jangan sertakan daftar nama atau riwayat kesehatan karyawan.",
  },
] as const;

const foundations = [
  {
    number: "01",
    title: "Tentukan tujuan",
    summary:
      "Apakah perusahaan baru menyiapkan program atau ingin meninjau manfaat yang sudah ada?",
  },
  {
    number: "02",
    title: "Perkirakan jumlah peserta",
    summary:
      "Hitung karyawan secara keseluruhan. Bila keluarga juga dipertimbangkan, pisahkan perkiraan jumlah tanggungan.",
  },
  {
    number: "03",
    title: "Urutkan kebutuhan",
    summary:
      "Catat manfaat yang perlu dipertahankan dan yang bisa ditinjau kembali jika anggaran terbatas.",
  },
  {
    number: "04",
    title: "Catat pertanyaan yang tersisa",
    summary:
      "Misalnya, jika karyawan bekerja di beberapa kota, bagaimana cara memeriksa fasilitas kesehatan di tiap lokasi?",
  },
] as const;

const principles = [
  {
    number: "01",
    title: "Integritas",
    text: "Kami membedakan contoh perhitungan dari penawaran resmi perusahaan asuransi.",
  },
  {
    number: "02",
    title: "Keterbukaan",
    text: "Bila syarat suatu manfaat belum jelas, kami menandainya sebagai pertanyaan untuk perusahaan asuransi.",
  },
  {
    number: "03",
    title: "Pelayanan",
    text: "Pertanyaan sehari-hari seperti biaya obat sepulang dari rumah sakit juga layak dibahas.",
  },
  {
    number: "04",
    title: "Kerja sama",
    text: "HR dapat membawa pertanyaan karyawan ke pembahasan anggaran bersama manajemen.",
  },
  {
    number: "05",
    title: "Kejelasan",
    text: "Kami menjelaskan istilah seperti plafon dengan contoh batas biaya yang bisa ditanggung.",
  },
] as const;

const audiences = [
  {
    number: "01",
    badge: "Anggaran",
    title: "Pimpinan perusahaan",
    text: "Jika anggaran tetap, manfaat mana yang perlu dipertahankan untuk semua karyawan?",
  },
  {
    number: "02",
    badge: "Persiapan konsultasi",
    title: "Tim HR",
    text: "Apa saja yang perlu dibandingkan agar dua pilihan program bisa dinilai dengan dasar yang sama?",
  },
  {
    number: "03",
    badge: "Penggunaan manfaat",
    title: "Karyawan dan keluarga",
    text: "Apakah keluarga bisa ikut? Jika bisa, apakah batas biaya berlaku per orang atau untuk seluruh keluarga?",
  },
] as const;

const roles = [
  {
    name: "Manajemen",
    responsibility: "Menentukan anggaran dan memilih program perusahaan.",
    agency: "Membantu menyusun pertanyaan untuk membandingkan biaya dan manfaat.",
  },
  {
    name: "Tim HR",
    responsibility: "Merangkum kebutuhan perusahaan dan mengajukan konsultasi.",
    agency: "Membantu memperjelas prioritas dan hal yang masih perlu dikonfirmasi.",
  },
  {
    name: "Karyawan",
    responsibility: "Menyampaikan pertanyaan tentang manfaat melalui HR.",
    agency: "Membahas pertanyaan umum bersama HR tanpa menilai kasus medis perorangan.",
  },
  {
    name: "Perusahaan asuransi",
    responsibility: "Menilai pengajuan, menerbitkan polis, dan memutuskan klaim.",
    agency: "Menjelaskan informasi awal. Konsultan tidak berwenang menyetujui pengajuan atau klaim.",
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
            alt="Diskusi di ruang rapat"
            width="1600"
            height="900"
          />
          <div className="profile-page-hero-content">
            <p className="profile-page-label">TENTANG NEO AGENCY</p>
            <h1 id="profile-hero-title">Konsultasi asuransi kesehatan karyawan untuk HR.</h1>
            <p>
              Neo Agency membantu tim HR merangkum kebutuhan perusahaan dan menyiapkan pertanyaan
              sebelum membandingkan program asuransi kesehatan.
            </p>
            <div className="profile-page-actions">
              <Link href="/cara-kerja" className="profile-page-button profile-page-button-light">
                Lihat cara kerja <ArrowUpRight size={17} aria-hidden="true" />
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
              Kami mulai dari pertanyaan karyawan.
            </h2>
          </div>
          <div className="profile-page-intro-copy">
            <p>
              “Kalau anak saya berobat, apakah biayanya juga ditanggung?” Untuk menjawabnya, HR perlu
              memeriksa siapa yang bisa ikut dalam program dan manfaat apa yang berlaku bagi keluarga.
            </p>
            <p>
              Konsultan membantu memecah pertanyaan itu menjadi hal yang bisa diperiksa di dokumen produk.
              Misalnya, apakah rawat jalan perlu ditambahkan secara terpisah?
            </p>
            <p>
              Neo Agency tidak menerbitkan polis atau memutuskan klaim. Ketentuan dalam polis menentukan
              biaya yang ditanggung perusahaan asuransi.
            </p>
            <Link href="/layanan" className="profile-page-text-link">
              Jelajahi topik konsultasi <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* 3. Visi & Misi Section */}
        <section className="profile-page-vision" aria-labelledby="profile-vision-title">
          <div className="profile-page-section-heading">
            <div>
              <p className="profile-page-label">TUJUAN KAMI</p>
              <h2 id="profile-vision-title">Agar HR bisa menjelaskan pilihan kepada tim.</h2>
            </div>
            <p>
              Karyawan perlu tahu kapan manfaat bisa digunakan dan biaya apa yang mungkin masih perlu mereka bayar.
            </p>
          </div>
          <div className="profile-page-vision-grid">
            <div className="profile-page-vision-card">
              <div>
                <p className="profile-page-label">CONTOH PERTANYAAN HR</p>
                <blockquote className="profile-page-vision-quote">
                  &ldquo;Jika biaya kamar melebihi batas harian, apakah karyawan hanya membayar selisihnya?&rdquo;
                </blockquote>
              </div>
              <p className="profile-page-vision-sub">
                Jawabannya bisa berbeda antarprogram. Periksa juga apakah pilihan kamar memengaruhi penggantian biaya lain.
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
              alt="Diskusi tentang kebutuhan karyawan"
              width="1600"
              height="800"
              loading="lazy"
            />
          </div>
          <div className="profile-page-foundations-copy">
            <p className="profile-page-label">PERSIAPAN HR</p>
            <h2 id="profile-foundations-title">Apa yang perlu dibawa ke ruang diskusi?</h2>
            <p className="profile-page-foundations-lead">
              Untuk mencoba layanan yang masih dalam pengembangan ini, gunakan data fiktif saja.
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
              <h2 id="profile-principles-title">Cara kami membahas manfaat.</h2>
            </div>
            <p>
              Dalam konsultasi, HR perlu tahu mana yang sudah tercantum dalam dokumen dan mana yang masih perlu ditanyakan.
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
              <p className="profile-page-label">SUDUT PANDANG</p>
              <h2 id="profile-audiences-title">Pertanyaan dari tiap pihak.</h2>
            </div>
            <p>
              Tim HR dapat merangkum pertanyaan dari pimpinan dan karyawan dalam satu permintaan konsultasi.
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
              <p className="profile-page-label">PEMBAGIAN PERAN</p>
              <h2 id="profile-roles-title">Siapa yang mengambil keputusan?</h2>
            </div>
            <p>
              Neo Agency membantu menyiapkan bahan diskusi. Keputusan memilih program tetap di tangan perusahaan.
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
            Nomor referensi hanya digunakan untuk melacak permintaan konsultasi. Nomor ini bukan bukti kepesertaan.
          </p>
        </section>

        {/* 8. Bottom CTA */}
        <section className="profile-page-cta" aria-labelledby="profile-cta-title">
          <img src="/neo-office-closing-v2.webp" alt="" loading="lazy" />
          <div className="profile-page-cta-content">
            <p className="profile-page-label">MULAI KONSULTASI</p>
            <h2 id="profile-cta-title">Apa yang ingin Anda tanyakan?</h2>
            <p>
              Tulis pertanyaan dalam ringkasan yang bisa Anda ubah sebelum dikirim. Gunakan data fiktif, termasuk untuk kontak HR.
            </p>
            <Link href="/kontak#formulir-konsultasi" className="profile-page-button profile-page-button-dark">
              Buka formulir konsultasi <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </PublicPageShell>
  );
}
