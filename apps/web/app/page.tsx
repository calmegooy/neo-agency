import Link from "next/link";
import { ArrowRight, ArrowUpRight, ClipboardList, Hash, UsersRound } from "lucide-react";
import { HeroScroll } from "@/components/HeroScroll";
import { ScrollShowcase } from "@/components/ScrollShowcase";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

const reasons = [
  {
    icon: ClipboardList,
    title: "Dimulai dari kebutuhan riil",
    body: "Pembahasan berangkat dari profil demografi karyawan, riwayat manfaat sebelumnya, serta target anggaran organisasi.",
  },
  {
    icon: Hash,
    title: "Rekomendasi berimbang tanpa bias",
    body: "Memberikan telaah objektif antara efisiensi biaya korporasi dan fleksibilitas plafon perlindungan yang memadai bagi karyawan.",
  },
  {
    icon: UsersRound,
    title: "Pendampingan operasional menyeluruh",
    body: "Mendampingi manajemen dari komparasi proposal, penyiapan berkas kepesertaan, hingga materi sosialisasi manfaat ke karyawan.",
  },
] as const;

const homeServiceHighlights = [
  {
    number: "01",
    title: "Skema Program Korporat",
    summary:
      "Pilihan antara Sistem Paket Korporat yang efisien dengan proses GIO sederhana atau Sistem Kustom Terintegrasi dengan penjenjangan kelas jabatan.",
  },
  {
    number: "02",
    title: "Modul Manfaat Medis Lengkap",
    summary:
      "Rawat inap dan pembedahan sebagai proteksi inti, dilengkapi opsi modul rawat jalan, persalinan, gigi, kacamata, serta asuransi jiwa dan kecelakaan.",
  },
  {
    number: "03",
    title: "Kemudahan Operasional & TPA Cashless",
    summary:
      "Akses berobat tanpa uang muka di ribuan rumah sakit rekanan, opsi perluasan keluarga (1+3), dan asistensi administrasi mutasi bagi tim HR.",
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
              <span>KONSULTASI KESEHATAN KARYAWAN (B2B2E)</span>
            </div>
            <div className="home-value-heading">
              <h2 id="home-value-title">Satu kemitraan terpadu untuk merancang perlindungan kesehatan tim.</h2>
              <p>
                Dari pemetaan profil risiko hingga sosialisasi manfaat, kami mendampingi perusahaan di setiap
                fase strategis.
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
            <span>01 / PROFIL PERUSAHAAN</span>
            <span>MITRA STRATEGIS MANAJEMEN &amp; HR</span>
          </div>
          <div className="intro-grid">
            <h2>Konsultasi independen untuk pimpinan dan HR perusahaan.</h2>
            <div className="intro-copy">
              <p>
                Memilih program asuransi kesehatan kumpulan bukan sekadar memilih brosur paket, melainkan
                merancang instrumen kepedulian jangka panjang bagi produktivitas tim. Kami mendampingi
                pimpinan dan HR memetakan kebutuhan perlindungan dari komposisi peserta, struktur kelas
                manfaat, hingga anggaran yang rasional.
              </p>
              <p>
                Dengan telaah awal yang tertata, manajemen dapat mengambil keputusan strategis secara terukur
                tanpa terbebani kerumitan klausul teknis polis.
              </p>
              <Link href="/profil" className="intro-link">
                Pelajari profil &amp; nilai kami <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="editorial-media" aria-hidden="true">
            <img
              src="/neo-office-meeting-v2.webp"
              alt="Tim konsultan Neo Agency berdiskusi di ruang rapat"
              loading="lazy"
            />
          </div>
        </section>

        {/* 02 / Layanan */}
        <section id="layanan" className="neo-service-section" aria-labelledby="neo-service-title">
          <div className="page-width">
            <div className="section-topline">
              <span>02 / KATALOG LAYANAN</span>
              <span>SOLUSI KORPORAT &amp; MODUL MANFAAT</span>
            </div>
            <div className="service-heading">
              <h2 id="neo-service-title">Katalog solusi yang fleksibel dan modular.</h2>
              <p>
                Pilihan skema mulai dari Sistem Paket Korporat (5+ peserta) hingga Sistem Kustom Terintegrasi
                (20+ peserta), didukung modul rawat inap, rawat jalan, gigi, persalinan, dan kacamata.
              </p>
            </div>
            <div className="service-editorial-grid">
              <div className="service-editorial-image" aria-hidden="true">
                <img
                  src="/neo-consultation-nook-v1.webp"
                  alt="Ruang konsultasi solusi korporat Neo Agency"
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
                    Lihat rincian katalog layanan <ArrowUpRight size={18} aria-hidden="true" />
                  </Link>
                  <Link href="/kontak" className="service-secondary-link">
                    Konsultasikan kebutuhan tim <ArrowUpRight size={18} aria-hidden="true" />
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
              <span>03 / DUKUNGAN B2B2E</span>
              <span>KEMITRAAN DUA ARAH</span>
            </div>
            <div className="home-access-heading">
              <h2 id="home-access-title">Perlindungan tepat untuk setiap pemangku kepentingan.</h2>
              <p>
                Menghubungkan kepastian pengendalian anggaran bagi manajemen dan ketenangan akses medis
                berkualitas bagi seluruh karyawan.
              </p>
            </div>
            <div className="home-access-grid">
              <article>
                <span>UNTUK MANAJEMEN &amp; HR</span>
                <h3>Kemudahan administrasi dan evaluasi biaya.</h3>
                <p>
                  Mempermudah peninjauan rasio klaim berkala, penyesuaian kelas manfaat sesuai jenjang
                  jabatan, serta efisiensi proses pendaftaran karyawan baru.
                </p>
              </article>
              <article>
                <span>UNTUK KARYAWAN &amp; KELUARGA</span>
                <h3>Kenyamanan fasilitas dan kemudahan klaim.</h3>
                <p>
                  Memberikan pemahaman jelas mengenai batasan pertanggungan, jaringan rumah sakit rekanan
                  cashless, dan prosedur klaim yang tidak berbelit.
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
            <p className="eyebrow">HUBUNGI KAMI</p>
            <div className="closing-grid">
              <h2 id="closing-title">Mulai dari kebutuhan nyata organisasi Anda.</h2>
              <div>
                <p>
                  Ceritakan gambaran perusahaan, estimasi peserta, dan pertanyaan utama yang ingin dibahas
                  bersama tim konsultan kami.
                </p>
                <Link href="/kontak" className="button button-light">
                  Buka formulir konsultasi <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter backToTopHref="#top" />
    </>
  );
}
