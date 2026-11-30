"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Clock, LockKeyhole, RefreshCw, ShieldCheck } from "lucide-react";
import { PublicPageShell } from "@/components/PublicPageShell";
import { findOwnPublicRequest, getLastPublicRequest, type PublicRequest } from "@/lib/public-prototype";
import { statusLabels } from "@/lib/neo-prototype";
import "./lacak.css";

type DemoOtp = {
  code: string;
  request: PublicRequest;
  expiresAt: number;
  attempts: number;
};

export default function TrackingPage() {
  const [reference, setReference] = useState("");
  const [email, setEmail] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [otp, setOtp] = useState<DemoOtp | null>(null);
  const [verified, setVerified] = useState<PublicRequest | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const lastRequest = getLastPublicRequest();
    if (lastRequest) {
      setReference(lastRequest.id);
      setEmail(lastRequest.requesterEmail);
    }
  }, []);

  function requestCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setVerified(null);
    setOtp(null);
    setCodeInput("");

    const match = findOwnPublicRequest(reference, email);
    if (!match) {
      setNotice(
        "Data pengajuan tidak ditemukan. Pastikan kombinasi nomor referensi dan alamat email PIC sesuai dengan yang Anda daftarkan."
      );
      return;
    }

    const random = new Uint32Array(1);
    crypto.getRandomValues(random);
    const code = String(random[0] % 1_000_000).padStart(6, "0");
    setOtp({ code, request: match, expiresAt: Date.now() + 10 * 60 * 1000, attempts: 0 });
    setNotice("Kode akses verifikasi berhasil diterbitkan. Masukkan 6 digit kode di bawah ini untuk melihat status.");
  }

  function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!otp || Date.now() > otp.expiresAt) {
      setOtp(null);
      setNotice("Masa berlaku kode akses telah berakhir. Silakan minta kode baru.");
      return;
    }
    if (otp.attempts >= 4 && codeInput !== otp.code) {
      setOtp(null);
      setNotice("Batas percobaan verifikasi telah tercapai. Silakan minta kode baru.");
      return;
    }
    if (codeInput !== otp.code) {
      setOtp({ ...otp, attempts: otp.attempts + 1 });
      setNotice("Kode akses belum sesuai. Periksa kembali enam digit yang tertera.");
      return;
    }
    setVerified(otp.request);
    setOtp(null);
    setNotice("");
  }

  function resetTracking() {
    setVerified(null);
    setOtp(null);
    setCodeInput("");
    setNotice("");
  }

  return (
    <PublicPageShell className="neo-track-shell">
      <div className="track-page">
        {/* 1. Hero Section */}
        <section className="track-page-hero" aria-labelledby="track-hero-title">
          <img
            src="/neo-office-workspace-v2.webp"
            alt="Ruang kerja profesional pemantauan konsultasi"
            width="1600"
            height="900"
          />
          <div className="track-page-hero-content">
            <p className="track-page-label">STATUS KONSULTASI MANDIRI</p>
            <h1 id="track-hero-title">Pantau perkembangan pengajuan konsultasi Anda.</h1>
            <p>
              Masukkan nomor referensi dan alamat email yang Anda daftarkan pada formulir untuk
              melihat tahapan tindak lanjut yang sedang berjalan secara transparan.
            </p>
            <div className="track-page-actions">
              <Link href="/kontak" className="track-page-button track-page-button-light">
                Ajukan permintaan baru <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
              <Link href="/cara-kerja" className="track-page-button track-page-button-ghost">
                Pelajari alur cara kerja <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* 2. Intro Section */}
        <section className="track-page-intro" aria-labelledby="track-intro-title">
          <div>
            <p className="track-page-label">PELACAKAN MANDIRI</p>
            <h2 id="track-intro-title">Memantau perkembangan tanpa harus menunggu.</h2>
          </div>
          <div className="track-page-intro-copy">
            <p>
              Setiap formulir konsultasi yang diajukan ke Neo Agency menerima nomor referensi unik. Nomor ini
              berfungsi sebagai identitas pengajuan agar Anda dapat memeriksa apakah telaah awal telah diterima,
              sedang dikomparasi, atau siap dibahas bersama manajemen.
            </p>
            <p>
              Sistem pelacakan mandiri dirancang untuk menjaga kerahasiaan informasi perusahaan Anda.
              Setiap pembaruan status pengajuan diverifikasi melalui kode akses satu kali (OTP) yang
              mengikat nomor referensi dengan alamat email PIC terdaftar.
            </p>
            <Link href="/faq" className="track-page-text-link">
              Baca pertanyaan umum seputar pelacakan <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* 3. Tracking Main Interactive Grid */}
        <section className="track-interactive-section" aria-labelledby="track-form-title">
          <div className="track-page-section-heading">
            <div>
              <p className="track-page-label">VERIFIKASI DATA</p>
              <h2 id="track-form-title">Pencarian data permintaan.</h2>
            </div>
            <p>
              Pastikan nomor referensi dan email persis sama dengan yang Anda cantumkan pada formulir
              konsultasi.
            </p>
          </div>

          <div className="track-main-grid">
            {/* Left Column: Form */}
            <div className="track-card">
              <div className="track-card-head">
                <span className="track-page-label">LANGKAH 01</span>
                <h3>Temukan permintaan</h3>
              </div>

              <form onSubmit={requestCode}>
                <div className="track-form-field">
                  <label htmlFor="reference">Nomor Referensi</label>
                  <input
                    id="reference"
                    value={reference}
                    onChange={(event) => setReference(event.target.value)}
                    required
                    placeholder="Contoh: NA-20261101-XXXXXXXX"
                    autoComplete="off"
                  />
                </div>

                <div className="track-form-field">
                  <label htmlFor="track-email">Email Pemohon</label>
                  <input
                    id="track-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                  placeholder="pengaju@perusahaan.example"
                    autoComplete="off"
                  />
                </div>

                <button className="track-page-button track-page-button-dark" type="submit">
                  Minta kode akses verifikasi <ArrowRight size={17} aria-hidden="true" />
                </button>
              </form>

              {notice && (
                <div className="track-notice" role="status">
                  <p>{notice}</p>
                </div>
              )}

              {otp && (
                <div className="track-otp-box">
                  <span className="track-page-label">KODE AKSES VERIFIKASI</span>
                  <div className="track-otp-code-display">{otp.code}</div>
                  <small>
                    Kode akses verifikasi aktif (berlaku 10 menit). Masukkan 6 digit kode di atas untuk
                    mengonfirmasi identitas Anda dan membuka riwayat telaah pengajuan.
                  </small>
                  <form onSubmit={verifyCode}>
                    <div className="track-form-field">
                      <label htmlFor="otp-code">Masukkan 6 Digit Kode Akses</label>
                      <input
                        id="otp-code"
                        value={codeInput}
                        onChange={(event) =>
                          setCodeInput(event.target.value.replace(/\D/g, "").slice(0, 6))
                        }
                        inputMode="numeric"
                        pattern="[0-9]{6}"
                        maxLength={6}
                        required
                        placeholder="000000"
                        autoComplete="one-time-code"
                      />
                    </div>
                    <button className="track-page-button track-page-button-dark" type="submit">
                      Verifikasi &amp; Buka Status <LockKeyhole size={17} aria-hidden="true" />
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* Right Column: Status or Security Explainer */}
            <aside className="track-aside">
              {verified ? (
                <div className="track-result-card" aria-live="polite">
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                    <ShieldCheck size={18} color="#1f1f1f" aria-hidden="true" />
                    <span className="track-page-label">HASIL PELACAKAN</span>
                  </div>
                  <h3>Permintaan Terverifikasi</h3>
                  <div className="track-status-pill">{statusLabels[verified.status]}</div>
                  <p className="track-ref-label">Nomor Referensi: {verified.id}</p>

                  <div className="track-sla-badge-box">
                    <div className="track-sla-badge-header">
                      <Clock size={15} aria-hidden="true" />
                      <span>Target Waktu Respons: &lt; 24 Jam Kerja</span>
                    </div>
                    <p>
                      {verified.status === "NEW" &&
                        "Permintaan baru telah tercatat di prototipe dan menunggu peninjauan admin."}
                      {verified.status === "IN_REVIEW" &&
                        "Parameter kebutuhan sedang dalam penelaahan aktif oleh analis untuk menyusun komparasi skema manfaat yang sesuai profil karyawan."}
                      {verified.status === "ASSIGNED" &&
                        "Konsultan berlisensi telah ditugaskan khusus menangani pengajuan ini dan akan segera menghubungi PIC via WhatsApp/Email."}
                      {verified.status === "IN_FOLLOW_UP" &&
                        "Sedang dalam tahap pembahasan intensif dan penyelarasan draf penawaran program bersama perwakilan manajemen perusahaan Anda."}
                      {verified.status === "COMPLETED" &&
                        "Rangkaian telaah konsultasi awal telah selesai difasilitasi. Terima kasih atas kepercayaan organisasi Anda."}
                      {verified.status === "CLOSED" &&
                        "Tiket konsultasi telah diarsipkan. Anda dapat mengajukan permintaan baru sewaktu-waktu jika dibutuhkan."}
                    </p>
                    <small>Layanan operasional konsultasi mitra: Senin – Jumat, 08.30 – 17.00 WIB.</small>
                  </div>

                  <dl className="track-details-list">
                    {verified.companyName && (
                      <div className="track-details-row">
                        <dt>Perusahaan</dt>
                        <dd>{verified.companyName}</dd>
                      </div>
                    )}
                    <div className="track-details-row">
                      <dt>Nama Kontak</dt>
                      <dd>{verified.requesterName}</dd>
                    </div>
                    <div className="track-details-row">
                      <dt>Email</dt>
                      <dd>{verified.requesterEmail}</dd>
                    </div>
                    <div className="track-details-row">
                      <dt>Subjek</dt>
                      <dd>{verified.subject}</dd>
                    </div>
                    <div className="track-details-row">
                      <dt>Tanggal Diajukan</dt>
                      <dd>
                        {new Date(verified.createdAt).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </dd>
                    </div>
                  </dl>

                  <ol className="track-timeline">
                    {verified.statusHistory.map((item, index) => (
                      <li key={item.changedAt + index} className="track-timeline-item">
                        <span className="track-timeline-dot" aria-hidden="true" />
                        <strong>{statusLabels[item.status]}</strong>
                        <span>
                          {new Date(item.changedAt).toLocaleString("id-ID", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </span>
                      </li>
                    ))}
                  </ol>
                  <p className="track-muted-copy">
                    Linimasa mencatat setiap perubahan tahap peninjauan permintaan konsultasi perusahaan Anda
                    sesuai standar alur B2B2E.
                  </p>

                  <button
                    type="button"
                    onClick={resetTracking}
                    className="track-page-text-link"
                    style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}
                  >
                    Periksa pengajuan lain <RefreshCw size={15} aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div className="track-explainer-card">
                  <div className="track-icon-badge">
                    <LockKeyhole size={22} aria-hidden="true" />
                  </div>
                  <h3>Akses Terlindungi &amp; Terenkripsi</h3>
                  <p>
                    Data konsultasi, demografi karyawan, dan proyeksi anggaran perusahaan Anda hanya dapat
                    dibuka oleh PIC terdaftar melalui otorisasi nomor referensi dan verifikasi email yang cocok.
                  </p>
                  <p>
                    Setiap pembaruan dari tim konsultan Neo Agency—mulai dari penerimaan data, komparasi
                    proposal, hingga persiapan bahan pimpinan—akan tercatat secara berurutan pada linimasa.
                  </p>
                  <div className="track-sla-mini-note">
                    <Clock size={14} aria-hidden="true" />
                    <span>Komitmen Respons Konsultan: Maksimal 1 hari kerja (SLA &lt; 24 jam)</span>
                  </div>
                  <Link href="/kontak" className="track-page-text-link">
                    Belum punya referensi? Ajukan konsultasi <ArrowUpRight size={16} aria-hidden="true" />
                  </Link>
                </div>
              )}
            </aside>
          </div>
        </section>

        {/* 4. Bottom CTA Section */}
        <section className="track-page-cta" aria-labelledby="track-cta-title">
          <img src="/neo-office-closing-v2.webp" alt="" loading="lazy" />
          <div className="track-page-cta-content">
            <p className="track-page-label">BUTUH KONSULTASI LANJUTAN?</p>
            <h2 id="track-cta-title">Hubungi tim konsultan kami secara langsung.</h2>
            <p>
              Jika Anda ingin memperbarui data pengajuan atau memiliki pertanyaan mendesak mengenai program
              kesehatan karyawan, tim konsultan kami siap membantu.
            </p>
            <Link href="/kontak" className="track-page-button track-page-button-dark">
              Buka formulir kontak <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </PublicPageShell>
  );
}
