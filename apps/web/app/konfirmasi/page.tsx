"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, Copy } from "lucide-react";
import { PublicPageShell } from "@/components/PublicPageShell";

function ConfirmationFallback() {
  return (
    <div className="neo-result-wrap">
      <div className="neo-result-card">
        <div className="neo-result-icon">
          <CheckCircle2 size={30} aria-hidden="true" />
        </div>
        <p className="neo-eyebrow">KONFIRMASI PERMINTAAN</p>
        <h1>Menyiapkan konfirmasi…</h1>
      </div>
    </div>
  );
}

function ConfirmationContent() {
  const searchParams = useSearchParams();
  const [copied, setCopied] = useState(false);

  const ref = searchParams.get("ref")?.trim() ?? "";
  const serviceName = searchParams.get("service")?.trim() ?? "Konsultasi";
  const subject = searchParams.get("subject")?.trim() ?? "";
  const companyName = searchParams.get("company")?.trim() ?? "";

  async function copyReference() {
    if (!ref) return;
    try {
      await navigator.clipboard.writeText(ref);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="neo-result-wrap">
      <div className="neo-result-card">
        <div className="neo-result-icon">
          <CheckCircle2 size={30} aria-hidden="true" />
        </div>
        <p className="neo-eyebrow">KONFIRMASI PERMINTAAN</p>
        {!ref ? (
          <>
            <h1>Belum ada pengajuan aktif.</h1>
            <p>
              Silakan isi formulir konsultasi untuk mengajukan telaah program dan memperoleh nomor referensi resmi dari server.
            </p>
            <Link className="neo-primary-button" href="/kontak">
              Buka formulir <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </>
        ) : (
          <>
            <h1>Permintaan konsultasi berhasil disimpan.</h1>
            <p>
              Terima kasih telah menghubungi Neo Agency. Permintaan awal organisasi Anda telah tercatat di server dengan nomor referensi di bawah ini. Simpan nomor referensi ini untuk memantau perkembangan telaah melalui halaman Lacak.
            </p>
            <div className="neo-reference-box">
              <span>NOMOR REFERENSI ANDA</span>
              <strong>{ref}</strong>
              <button type="button" onClick={copyReference} aria-label="Salin nomor referensi">
                <Copy size={18} aria-hidden="true" /> {copied ? "Tersalin" : "Salin"}
              </button>
            </div>
            <dl className="neo-result-details">
              <div>
                <dt>Layanan</dt>
                <dd>{serviceName}</dd>
              </div>
              {subject && (
                <div>
                  <dt>Subjek</dt>
                  <dd>{subject}</dd>
                </div>
              )}
              {companyName && (
                <div>
                  <dt>Perusahaan</dt>
                  <dd>{companyName}</dd>
                </div>
              )}
              <div>
                <dt>Status awal</dt>
                <dd>Baru</dd>
              </div>
            </dl>
            <div className="neo-result-actions">
              <Link className="neo-primary-button" href={`/lacak?ref=${encodeURIComponent(ref)}`}>
                Lacak permintaan <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link className="neo-secondary-link" href="/">
                Kembali ke beranda
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function ConfirmationPage() {
  return (
    <PublicPageShell>
      <Suspense fallback={<ConfirmationFallback />}>
        <ConfirmationContent />
      </Suspense>
    </PublicPageShell>
  );
}
