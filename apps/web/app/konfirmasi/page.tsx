"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, FileText, Copy } from "lucide-react";
import { PublicPageShell } from "@/components/PublicPageShell";

function ConfirmationFallback() {
  return (
    <div className="neo-result-wrap">
      <div className="neo-result-card">
        <div className="neo-result-icon">
          <FileText size={30} aria-hidden="true" />
        </div>
        <p className="neo-eyebrow">KONFIRMASI PERMINTAAN</p>
        <h1>Menyiapkan konfirmasi…</h1>
      </div>
    </div>
  );
}

function ConfirmationContent() {
  const searchParams = useSearchParams();
  const [copyStatus, setCopyStatus] = useState("");
  const value = searchParams.get("ref")?.trim().toUpperCase() ?? "";
  const ref = /^NA-\d{8}-[A-Z0-9]{4,8}$/.test(value) ? value : "";

  async function copyReference() {
    if (!ref) return;
    try {
      await navigator.clipboard.writeText(ref);
      setCopyStatus("Nomor referensi tersalin.");
    } catch {
      setCopyStatus("Pilih nomor di atas, lalu salin secara manual.");
    }
  }

  return (
    <div className="neo-result-wrap">
      <div className="neo-result-card">
        <div className="neo-result-icon">
          <FileText size={30} aria-hidden="true" />
        </div>
        <p className="neo-eyebrow">KONFIRMASI PERMINTAAN</p>
        {!ref ? (
          <>
            <h1>Nomor referensi tidak tersedia.</h1>
            <p>
              Jika sudah mengirim formulir, buka halaman <Link href="/lacak">Lacak</Link> dan masukkan nomor yang Anda simpan.
            </p>
            <Link className="neo-primary-button" href="/kontak">
              Buka formulir <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </>
        ) : (
          <>
            <h1>Simpan nomor referensi Anda.</h1>
            <p>
              Gunakan nomor ini bersama email yang Anda isi pada formulir untuk memeriksa status di halaman Lacak. Jangan bagikan keduanya.
            </p>
            <div className="neo-reference-box">
              <span>NOMOR REFERENSI ANDA</span>
              <strong>{ref}</strong>
              <button type="button" onClick={copyReference} aria-label="Salin nomor referensi">
                <Copy size={18} aria-hidden="true" /> Salin
              </button>
            </div>
            <p role="status">{copyStatus}</p>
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