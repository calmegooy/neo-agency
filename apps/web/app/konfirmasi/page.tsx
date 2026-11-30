"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Copy } from "lucide-react";
import { PublicPageShell } from "@/components/PublicPageShell";
import { demoServices, type DemoService } from "@/lib/neo-prototype";
import { getAdminServices, getLastPublicRequest, type PublicRequest } from "@/lib/public-prototype";

export default function ConfirmationPage() {
  const [request, setRequest] = useState<PublicRequest | null | undefined>();
  const [services, setServices] = useState<DemoService[]>(demoServices);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setRequest(getLastPublicRequest());
    setServices(getAdminServices());
  }, []);

  async function copyReference() {
    if (!request) return;
    try {
      await navigator.clipboard.writeText(request.id);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const serviceName = services.find((service) => service.id === request?.serviceId)?.name;

  return (
    <PublicPageShell>
      <div className="neo-result-wrap">
        <div className="neo-result-card">
          <div className="neo-result-icon"><CheckCircle2 size={30} aria-hidden="true" /></div>
          <p className="neo-eyebrow">KONFIRMASI PERMINTAAN</p>
          {request === undefined ? (
            <h1>Menyiapkan konfirmasi…</h1>
          ) : request === null ? (
            <>
              <h1>Belum ada pengajuan aktif.</h1>
              <p>Silakan isi formulir konsultasi untuk mengajukan telaah program dan memperoleh nomor referensi.</p>
              <Link className="neo-primary-button" href="/kontak">Buka formulir <ArrowRight size={18} aria-hidden="true" /></Link>
            </>
          ) : (
            <>
              <h1>Permintaan konsultasi berhasil diajukan.</h1>
              <p>
                Terima kasih telah menghubungi Neo Agency. Permintaan awal organisasi Anda telah tercatat
                dengan nomor referensi di bawah ini. Tim konsultan kami akan meninjau informasi dan
                menghubungi PIC terdaftar dalam 1–2 hari kerja.
              </p>
              <div className="neo-reference-box">
                <span>NOMOR REFERENSI ANDA</span>
                <strong>{request.id}</strong>
                <button type="button" onClick={copyReference} aria-label="Salin nomor referensi"><Copy size={18} /> {copied ? "Tersalin" : "Salin"}</button>
              </div>
              <dl className="neo-result-details">
                <div><dt>Layanan</dt><dd>{serviceName ?? "Konsultasi"}</dd></div>
                <div><dt>Subjek</dt><dd>{request.subject}</dd></div>
                {request.companyName && <div><dt>Perusahaan</dt><dd>{request.companyName}</dd></div>}
                <div><dt>Status awal</dt><dd>Baru</dd></div>
              </dl>
              <div className="neo-result-actions">
                <Link className="neo-primary-button" href="/lacak">Lacak permintaan <ArrowRight size={18} aria-hidden="true" /></Link>
                <Link className="neo-secondary-link" href="/">Kembali ke beranda</Link>
              </div>
            </>
          )}
        </div>
      </div>
    </PublicPageShell>
  );
}
