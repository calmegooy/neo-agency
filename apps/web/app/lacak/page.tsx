"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Clock, LockKeyhole, RefreshCw, ShieldCheck } from "lucide-react";
import { PublicPageShell } from "@/components/PublicPageShell";
import { statusLabels, type ConsultationStatus } from "@/lib/neo-prototype";
import "./lacak.css";

type TrackingResult = {
  id: string;
  status: ConsultationStatus;
  createdAt: string;
  updatedAt: string;
  statusHistory: { newStatus: ConsultationStatus; changedAt: string }[];
};

export default function TrackingPage() {
  const [reference, setReference] = useState("");
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [verified, setVerified] = useState<TrackingResult | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setReference(new URLSearchParams(window.location.search).get("ref")?.trim() ?? "");
  }, []);

  function resetTracking() {
    setVerified(null);
    setNotice("");
    setEmail("");
    setReference("");
    window.history.replaceState(null, "", "/lacak");
  }

  async function checkStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setVerified(null);
    setNotice("");
    try {
      const response = await fetch("/api/consultations/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ref: reference, email }),
      });
      if (response.status === 404 || response.status === 400) {
        setNotice("Permintaan tidak ditemukan. Periksa nomor referensi dan email Anda.");
        return;
      }
      if (!response.ok) throw new Error();
      const result = await response.json();
      setVerified(result.consultation);
    } catch {
      setNotice("Status belum dapat dimuat. Silakan coba lagi.");
    } finally {
      setPending(false);
    }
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
              Gunakan email yang Anda cantumkan saat mengajukan konsultasi. Simpan nomor referensi Anda dengan aman.</p>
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
                <span className="track-page-label">DATA PENGAJUAN</span>
                <h3>Temukan permintaan</h3>
              </div>

              <form onSubmit={checkStatus} onChange={() => { setVerified(null); setNotice(""); }}>
                <div className="track-form-field">
                  <label htmlFor="reference">Nomor Referensi</label>
                  <input
                    id="reference"
                    value={reference}
                    onChange={(event) => setReference(event.target.value)}
                    disabled={pending}
                    required
                    placeholder="Contoh: NA-20261101-XXXXXX"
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
                    disabled={pending}
                    required
                    placeholder="hrd@example.invalid"
                    autoComplete="off"
                  />
                </div>

                <button className="track-page-button track-page-button-dark" type="submit" disabled={pending}>
                  {pending ? "Memeriksa…" : "Lacak permintaan"} <ArrowRight size={17} aria-hidden="true" />
                </button>
              </form>

              {notice && (
                <div className="track-notice" role="status">
                  <p>{notice}</p>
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
                  <h3>Permintaan ditemukan</h3>
                  <div className="track-status-pill">{statusLabels[verified.status]}</div>
                  <p className="track-ref-label">Nomor Referensi: {verified.id}</p>

                  <div className="track-sla-badge-box">
                    <div className="track-sla-badge-header">
                      <Clock size={15} aria-hidden="true" />
                      <span>Perkembangan terakhir</span>
                    </div>
                    <p>{new Date(verified.updatedAt).toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" })}</p>
                    <small>Periksa kembali untuk melihat pembaruan dari tim konsultasi.</small>
                  </div>

                  <dl className="track-details-list">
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
                        <strong>{statusLabels[item.newStatus]}</strong>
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
                    Waktu ditampilkan sesuai zona waktu perangkat Anda.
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
                  <h3>Status dan riwayat pengajuan</h3>
                  <p>Hasil pelacakan hanya menampilkan nomor referensi, status, dan waktu pembaruan. Isi konsultasi dan catatan internal tidak ditampilkan.</p>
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