import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const steps = [
  {
    number: "01",
    title: "Kenali solusi & modul layanan",
    body: "Pelajari pilihan skema paket korporat maupun kustom serta modul manfaat medis yang sesuai dengan kebutuhan tim Anda.",
    image: "/neo-office-corridor-v2.webp",
    href: "/layanan",
    action: "Lihat katalog layanan",
  },
  {
    number: "02",
    title: "Sampaikan kebutuhan organisasi",
    body: "Isi formulir dengan gambaran perusahaan, estimasi peserta, dan prioritas proteksi tanpa memerlukan data medis individu.",
    image: "/neo-office-workspace-v2.webp",
    href: "/kontak",
    action: "Buka formulir konsultasi",
  },
  {
    number: "03",
    title: "Pantau status & tindak lanjut",
    body: "Gunakan nomor referensi unik dan verifikasi kode akses (OTP) untuk memantau tahapan telaah konsultan secara aman dan transparan.",
    image: "/neo-office-lounge-v2.webp",
    href: "/lacak",
    action: "Lacak status pengajuan",
  },
] as const;

export function ScrollShowcase() {
  return (
    <section id="alur" className="experience-story" aria-labelledby="experience-title">
      <div className="page-width">
        <div className="section-topline">
          <span>04 / ALUR KONSULTASI</span>
          <span>DARI PENELAAHAN HINGGA IMPLEMENTASI</span>
        </div>
        <div className="experience-intro">
          <h2 id="experience-title">Alur pengajuan yang terstruktur.</h2>
          <p>
            Kenali solusi program, diskusikan kebutuhan perusahaan, dan pantau perkembangan telaah secara
            mandiri dan transparan.
          </p>
        </div>
        <div className="story-card-grid">
          {steps.map((step) => (
            <article className="story-card" key={step.number}>
              <div className="story-card-image">
                <img src={step.image} alt="" loading="lazy" />
              </div>
              <div className="story-card-content">
                <span>{step.number} / 03</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
                <Link href={step.href}>
                  {step.action} <ArrowUpRight size={17} aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
