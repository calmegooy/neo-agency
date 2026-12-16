import Link from "next/link";
import { ArrowRight, ArrowUpRight, ClipboardList, Hash, UsersRound } from "lucide-react";
import { HeroScroll } from "@/components/HeroScroll";
import { ScrollShowcase } from "@/components/ScrollShowcase";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

const reasons = [
  {
    icon: ClipboardList,
    title: "Siapa yang akan ikut?",
    body: "Perkirakan jumlah karyawan dan tentukan apakah keluarga juga perlu dipertimbangkan. Tidak perlu daftar nama.",
  },
  {
    icon: Hash,
    title: "Berapa anggarannya?",
    body: "Jika anggaran belum pasti, catat dulu manfaat yang ingin dipertahankan saat membandingkan biaya.",
  },
  {
    icon: UsersRound,
    title: "Apa yang ditanyakan karyawan?",
    body: "Rangkum pertanyaan yang sering muncul, misalnya apakah biaya konsultasi dokter termasuk dalam rawat jalan.",
  },
] as const;

const homeServiceHighlights = [
  {
    number: "01",
    title: "Rawat inap",
    summary:
      "Dalam contoh program di katalog, rawat inap merupakan manfaat dasar. Periksa batas biaya kamar dan tindakan yang ditanggung.",
  },
  {
    number: "02",
    title: "Rawat jalan dan manfaat tambahan",
    summary:
      "Rawat jalan bisa menjadi manfaat opsional. Tanyakan syarat untuk menambahkan perawatan gigi, persalinan, atau kacamata.",
  },
  {
    number: "03",
    title: "Cara berobat",
    summary:
      "Di mana karyawan bisa berobat? Tanyakan cara memeriksa daftar fasilitas kesehatan dan kapan peserta perlu membayar lebih dulu.",
  },
] as const;

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main id="top">
        <HeroScroll />

        {/* Value Section */}
        <section className="home-value-section" aria-labelledby="home-value-title">
          <div className="page-width">
            <div className="section-topline">
              <span>NEO AGENCY</span>
              <span>ASURANSI KESEHATAN KARYAWAN</span>
            </div>
            <div className="home-value-heading">
              <h2 id="home-value-title">Apa yang perlu HR siapkan sebelum konsultasi?</h2>
              <p>
                Mulai dengan tiga pertanyaan ini. Selama layanan masih dalam pengembangan, gunakan data fiktif saja.
              </p>
            </div>
            <div className="home-value-grid">
              {reasons.map((reason, index) => {
                const Icon = reason.icon;
                return (
                  <article className="home-value-card" key={reason.title}>
                    <div className="home-value-card-top">
                      <span>0{index + 1} / 03</span>
                      <Icon size={22} strokeWidth={1.6} aria-hidden="true" />
                    </div>
                    <div>
                      <h3>{reason.title}</h3>
                      <p>{reason.body}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 01 / Profil */}
        <section id="profil" className="section section-intro page-width">
          <div className="section-topline">
            <span>01 / PROFIL</span>
            <span>PERAN KONSULTAN</span>
          </div>
          <div className="intro-grid">
            <h2>Kami mendengarkan kebutuhan HR sebelum membahas pilihan.</h2>
            <div className="intro-copy">
              <p>
                Misalnya, perusahaan ingin menambah manfaat rawat jalan tanpa mengurangi anggaran rawat inap.
                Konsultan Neo Agency membantu HR merumuskan hal yang perlu dibandingkan, seperti batas biaya
                per kunjungan dan biaya yang masih harus dibayar karyawan.
              </p>
              <p>
                Konsultasi ini tidak mendaftarkan peserta. Perusahaan asuransi yang menerbitkan polis dan
                memutuskan klaim.
              </p>
              <Link href="/profil" className="intro-link">
                Kenali peran Neo Agency <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="editorial-media" aria-hidden="true">
            <img
              src="/neo-office-meeting-v2.webp"
              alt=""
              loading="lazy"
            />
          </div>
        </section>

        {/* 02 / Layanan */}
        <section id="layanan" className="neo-service-section" aria-labelledby="neo-service-title">
          <div className="page-width">
            <div className="section-topline">
              <span>02 / KATALOG LAYANAN</span>
              <span>TOPIK KONSULTASI</span>
            </div>
            <div className="service-heading">
              <h2 id="neo-service-title">Manfaat apa saja yang perlu dibandingkan?</h2>
              <p>
                Gunakan contoh ini untuk menyusun pertanyaan. Manfaat yang berlaku mengikuti ketentuan polis.
              </p>
            </div>
            <div className="service-editorial-grid">
              <div className="service-editorial-image" aria-hidden="true">
                <img
                  src="/neo-consultation-nook-v1.webp"
                  alt=""
                  loading="lazy"
                />
              </div>
              <div className="service-editorial-content">
                <ol className="service-topic-list">
                  {homeServiceHighlights.map((topic) => (
                    <li className="service-topic" key={topic.number}>
                      <span className="service-topic-number">{topic.number} / 03</span>
                      <div>
                        <h3>{topic.title}</h3>
                        <p>{topic.summary}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <div className="service-foot">
                  <Link href="/layanan" className="neo-service-cta">
                    Lihat katalog layanan <ArrowUpRight size={18} aria-hidden="true" />
                  </Link>
                  <Link href="/cara-kerja" className="service-secondary-link">
                    Pelajari cara kerja <ArrowUpRight size={18} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 03 / Dukungan B2B2E */}
        <section className="home-access-section" aria-labelledby="home-access-title">
          <div className="page-width">
            <div className="section-topline">
              <span>03 / CONTOH DISKUSI</span>
              <span>RAWAT JALAN</span>
            </div>
            <div className="home-access-heading">
              <h2 id="home-access-title">Satu manfaat, dua pertanyaan berbeda.</h2>
              <p>
                Saat membahas rawat jalan, HR perlu melihat biaya bagi perusahaan sekaligus pengeluaran karyawan saat berobat.
              </p>
            </div>
            <div className="home-access-grid">
              <article>
                <span>UNTUK MANAJEMEN &amp; HR</span>
                <h3>Berapa tambahan biaya bagi perusahaan?</h3>
                <p>
                  Bandingkan biaya dengan dan tanpa rawat jalan untuk jumlah peserta yang sama. Periksa apakah obat dan pemeriksaan laboratorium termasuk.
                </p>
              </article>
              <article>
                <span>UNTUK KARYAWAN &amp; KELUARGA</span>
                <h3>Berapa yang harus dibayar saat berobat?</h3>
                <p>
                  Tanyakan siapa yang membayar selisih jika biaya kunjungan melebihi batas manfaat dan bagaimana cara mengajukan penggantian biaya.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* 04 / Alur Konsultasi (ScrollShowcase) */}
        <ScrollShowcase />

        {/* Closing Section */}
        <section className="closing-section" aria-labelledby="closing-title">
          <div className="page-width closing-card">
            <p className="eyebrow">FORMULIR KONSULTASI</p>
            <div className="closing-grid">
              <h2 id="closing-title">Siapkan ringkasan untuk konsultan.</h2>
              <div>
                <p>
                  Gunakan data fiktif. Anda bisa mengubah ringkasan sebelum mengirimnya. Jangan sertakan
                  nama atau riwayat kesehatan karyawan.
                </p>
                <Link href="/kontak#formulir-konsultasi" className="button button-light">
                  Buka formulir konsultasi <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <p>
                  Sudah mengirim? <Link href="/lacak">Cek status</Link> dengan nomor referensi dan email yang sama.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter backToTopHref="#top" />
    </>
  );
}
