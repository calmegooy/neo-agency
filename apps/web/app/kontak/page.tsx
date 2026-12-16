"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { PublicPageShell } from "@/components/PublicPageShell";
import { demoServices, type DemoService } from "@/lib/neo-prototype";
import { getAdminServices } from "@/lib/public-prototype";
import { validateConsultationInput, validateIndonesianPhone } from "@/lib/validation";
import {
  benefitIds, benefitLabels, confirmationUrl, prefill, review, serviceLabel, summary, type Brief,
} from "@/lib/brief";
import "./kontak.css";

const steps = ["Profil organisasi", "Prioritas dan waktu", "Tinjau dan kirim"];
const questions = {
  size: { label: "Perkiraan jumlah karyawan", options: ["1–4", "5–19", "20–49", "50–99", "100–249", "250 atau lebih"] },
  dependents: { label: "Siapa yang akan diikutsertakan?", options: ["Karyawan saja", "Karyawan dan keluarga"] },
  timing: { label: "Kapan program ingin dimulai?", options: ["Dalam 1 bulan", "1–3 bulan lagi", "4–6 bulan lagi", "Lebih dari 6 bulan lagi"] },
};

const defaultPublicServices = demoServices.filter(
  (service) => service.isActive && service.publicationStatus === "PUBLISHED"
);

function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function ContactPage() {
  const router = useRouter();
  const [publicServices, setPublicServices] = useState<DemoService[]>(defaultPublicServices);
  const [serviceId, setServiceId] = useState(defaultPublicServices[0]?.id ?? "SRV-CUSTOM-20");
  const lastSubmission = useRef<{ body: string; key: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {

    const loaded = getAdminServices().filter(
      (service) => service.isActive && service.publicationStatus === "PUBLISHED"
    );
    const options = loaded.length ? loaded : defaultPublicServices;
    setPublicServices(options);
    const initial = prefill(window.location.search);
    setServiceId(options.find(service => service.id === initial.serviceId)?.id ?? options[0]?.id ?? "");
    setBrief(current => ({ ...current, benefits: initial.benefits }));
  }, []);

  const [brief, setBrief] = useState<Brief>({ size: "", dependents: "", timing: "", benefits: [] });
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const { rows, missing } = review(brief);
  const selectedServiceName = serviceLabel(serviceId, publicServices.find(s => s.id === serviceId)?.name);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [subject, setSubject] = useState("Konsultasi manfaat karyawan");
  const [notes, setNotes] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [phoneError, setPhoneError] = useState("");

  function goTo(next: number) {
    setError("");
    setStep(next);
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "start" });
    });
  }

  function question(key: keyof typeof questions) {
    const { label, options } = questions[key];
    return (
      <div className="contact-form-field full">
        <label htmlFor={key}>{label}</label>
        <select id={key} value={brief[key]} onChange={event => setBrief({ ...brief, [key]: event.target.value })}>
          <option value="">Belum tahu</option>
          {options.map(option => <option key={option}>{option}</option>)}
        </select>
      </div>
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setError("");
    setPhoneError("");

    if (step !== steps.length - 1) return;
    const validation = validateConsultationInput(
      {
        serviceId,
        serviceName: selectedServiceName,
        requesterName: name,
        requesterEmail: email,
        requesterPhone: phone,
        companyName: company,
        subject,
        message: summary(brief, notes),
        consent,
      },
      { requireConsent: true }
    );

    if (!validation.valid) {
      if (validation.fieldErrors.requesterPhone) {
        setPhoneError(validation.fieldErrors.requesterPhone);
        setError("Harap periksa kembali format nomor WhatsApp Anda.");
      } else {
        setError(validation.fieldErrors.consent ? "Centang persetujuan penggunaan data fiktif." : validation.error);
      }
      return;
    }

    const {
      requesterName: cleanName,
      requesterEmail: cleanEmail,
      requesterPhone: cleanPhone,
      companyName: cleanCompany,
      subject: cleanSubject,
      message: cleanMessage,
    } = validation.data;

    setIsSubmitting(true);
    const body = JSON.stringify({
      serviceId, serviceName: selectedServiceName, requesterName: cleanName,
      requesterEmail: cleanEmail, requesterPhone: cleanPhone, companyName: cleanCompany,
      subject: cleanSubject, message: cleanMessage, consent,
    });
    if (lastSubmission.current?.body !== body) {
      lastSubmission.current = { body, key: generateIdempotencyKey() };
    }

    try {
      const response = await fetch("/api/consultations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": lastSubmission.current.key,
        },
        body,
      });

      const payload: {
        success?: boolean;
        error?: string;
        consultation?: { id?: string; serviceName?: string };
      } | null = await response.json().catch(() => null);

      const persistedRef = payload?.consultation?.id;
      if (!response.ok || !payload?.success || !persistedRef) {
        setIsSubmitting(false);
        setError(
          payload?.error ||
            "Pengajuan belum tersimpan di server. Periksa koneksi Anda lalu coba lagi."
        );
        return;
      }

      router.push(confirmationUrl(persistedRef));
    } catch {
      setIsSubmitting(false);
      setError("Koneksi ke server terputus. Isian Anda tetap tersimpan di layar, silakan coba lagi.");
    }
  }

  return (
    <PublicPageShell className="neo-contact-shell">
      <div className="contact-page">
        <header className="brief-intro">
          <p className="contact-page-label">Konsultasi korporat / Demo</p>
          <h1>Susun ringkasan kebutuhan tim Anda.</h1>
          <p>Mulai dari perkiraan. Hal yang belum diketahui bisa dibahas saat konsultasi.</p>
        </header>
        <div id="formulir-konsultasi" className="contact-main-grid">
          <section className="contact-card" aria-labelledby="form-card-title">
            <div className="contact-card-head">
              <p className="contact-page-label">Langkah {step + 1} dari {steps.length}</p>
              <h2 id="form-card-title" tabIndex={-1} ref={heading}>{steps[step]}</h2>
            </div>
            <div className="contact-privacy-note">
              <ShieldCheck size={20} aria-hidden="true" />
              <p><strong>Gunakan data fiktif saja.</strong> Jangan masukkan data pribadi, riwayat medis,
                daftar karyawan, atau informasi perusahaan asli.</p>
            </div>
            <form onSubmit={submit} noValidate autoComplete="off">
              {step === 0 && (
                <div className="contact-form-grid">
                  <div className="contact-form-field full">
                    <label htmlFor="service">
                      Layanan Konsultasi <span aria-hidden="true">*</span>
                    </label>
                    <select
                      id="service"
                      value={serviceId}
                      onChange={(event) => setServiceId(event.target.value)}
                      required
                    >
                      {publicServices.map((service) => (
                        <option key={service.id} value={service.id}>
                          {serviceLabel(service.id, service.name)}
                        </option>
                      ))}
                    </select>
                  </div>

                  {question("size")}
                  {question("dependents")}
                </div>
              )}
              {step === 1 && (
                <div className="contact-form-grid">
                  <fieldset className="brief-benefits">
                    <legend>Manfaat apa yang ingin dibahas?</legend>
                    <p>Pilih satu atau beberapa. Kosongkan jika belum tahu.</p>
                    {benefitIds.map(id => (
                      <label key={id}>
                        <input type="checkbox" value={id} checked={brief.benefits.includes(id)}
                          onChange={event => setBrief({ ...brief, benefits: event.target.checked
                            ? [...brief.benefits, id] : brief.benefits.filter(item => item !== id) })} />
                        {benefitLabels[id]}
                      </label>
                    ))}
                  </fieldset>
                  {question("timing")}
                  <div className="contact-form-field full">
                    <label htmlFor="message">Catatan atau pertanyaan (opsional)</label>
                    <textarea id="message" value={notes} maxLength={1500}
                      onChange={event => setNotes(event.target.value)}
                      placeholder="Misalnya, bagaimana cara menambahkan manfaat gigi?" />
                    <small>{notes.length}/1500 karakter</small>
                  </div>
                </div>
              )}
              {step === 2 && (
                <>
                  <dl className="brief-review">
                    <div><dt>Layanan</dt><dd>{selectedServiceName}</dd></div>
                    {rows.map(([label, value]) => (
                      <div key={label}><dt>{label}</dt><dd>{value || "Belum tahu"}</dd></div>
                    ))}
                    {notes.trim() && <div><dt>Catatan</dt><dd>{notes.trim()}</dd></div>}
                  </dl>
                  <button type="button" className="brief-link" disabled={isSubmitting} onClick={() => goTo(0)}>Ubah profil</button>
                  <button type="button" className="brief-link" disabled={isSubmitting} onClick={() => goTo(1)}>Ubah prioritas</button>
                </>
              )}
              <div className="brief-status" role="status" aria-atomic="true">
                <strong>Kesiapan diskusi · {rows.length - missing.length} dari {rows.length} topik terisi</strong>
                <p>{missing.length ? `Masih bisa dibahas: ${missing.join(", ").toLowerCase()}.` : "Semua topik awal sudah terisi."}</p>
                <p>Ini bukan penilaian kelayakan. Ringkasan yang belum lengkap tetap bisa dikirim.</p>
              </div>
              {step === 2 && (
                <fieldset className="brief-contact" disabled={isSubmitting}>
                  <legend>Kontak fiktif untuk simulasi</legend>
                  <div className="contact-form-grid">
                    <div className="contact-form-field">
                      <label htmlFor="name">
                        Nama PIC / Perwakilan <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id="name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        minLength={2}
                        maxLength={100}
                        required
                        placeholder="Nama lengkap PIC"
                        autoComplete="off"
                      />
                    </div>

                    <div className="contact-form-field">
                      <label htmlFor="email">
                        Email Kantor / Resmi <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        maxLength={150}
                        required
                        placeholder="pengaju@perusahaan.example"
                        autoComplete="off"
                      />
                    </div>

                    <div className="contact-form-field">
                      <label htmlFor="phone">
                        Nomor Telepon / WhatsApp <span className="contact-optional">opsional (format Indonesia)</span>
                      </label>
                      <input
                        id="phone"
                        type="tel"
                        value={phone}
                        onChange={(event) => {
                          setPhone(event.target.value);
                          if (phoneError) setPhoneError("");
                        }}
                        onBlur={() => {
                          if (phone.trim() && !validateIndonesianPhone(phone)) {
                            setPhoneError("Format nomor diawali 08 atau +628 (10-14 digit).");
                          } else {
                            setPhoneError("");
                          }
                        }}
                        maxLength={25}
                        placeholder="Kosongkan bila tidak perlu"
                        aria-invalid={Boolean(phoneError)}
                        aria-describedby={phoneError ? "phone-error" : undefined}
                        autoComplete="off"
                        className={phoneError ? "contact-input-invalid" : ""}
                      />
                      {phoneError && <small id="phone-error" className="contact-field-error-msg">{phoneError}</small>}
                    </div>

                    <div className="contact-form-field">
                      <label htmlFor="company">
                        Nama Perusahaan / Organisasi <span className="contact-optional">opsional</span>
                      </label>
                      <input
                        id="company"
                        value={company}
                        onChange={(event) => setCompany(event.target.value)}
                        maxLength={150}
                        placeholder="PT Nama Perusahaan"
                        autoComplete="off"
                      />
                    </div>

                    <div className="contact-form-field full">
                      <label htmlFor="subject">
                        Subjek Konsultasi <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id="subject"
                        value={subject}
                        onChange={(event) => setSubject(event.target.value)}
                        minLength={5}
                        maxLength={150}
                        required
                        placeholder="Contoh: Konsultasi Skema Rawat Inap & Jalan Karyawan"
                      />
                    </div>

                  </div>
                  <p className="contact-legal-disclaimer">Simulasi ini tidak mencakup penerbitan polis, pembayaran premi, atau persetujuan klaim.</p>
                  <label className="contact-consent-label">
                    <input type="checkbox" checked={consent} required onChange={event => setConsent(event.target.checked)} />
                    <span>Saya hanya menggunakan data fiktif dan menyetujui pemrosesannya sesuai{" "}
                      <a href="/privasi" target="_blank" rel="noopener noreferrer">kebijakan privasi (tab baru)</a>. *</span>
                  </label>
                  {error && <p className="contact-error-msg" role="alert">{error}</p>}
                </fieldset>
              )}
              <div className="brief-actions">
                {step > 0 && <button className="brief-link" type="button" disabled={isSubmitting} onClick={() => goTo(step - 1)}>Kembali</button>}
                {step < 2 ? (
                  <button key="next" className="contact-page-button contact-page-button-dark" type="button" onClick={() => goTo(step + 1)}>
                    {step === 0 ? "Lanjut" : "Tinjau ringkasan"} <ArrowRight size={18} aria-hidden="true" />
                  </button>
                ) : (
                  <button key="send" className="contact-page-button contact-page-button-dark" type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Mengirim…" : "Kirim Permintaan Konsultasi"}
                  </button>
                )}
              </div>
            </form>
          </section>
          <aside className="contact-guidance-card">
            <h3>Setelah pengajuan</h3>
            <ul className="contact-steps-list">
              <li className="contact-step-item"><span>01</span><div>
                <strong>Simpan nomor referensi</strong>
                <p>Nomor ini muncul di halaman konfirmasi setelah pengajuan tersimpan.</p>
              </div></li>
              <li className="contact-step-item"><span>02</span><div>
                <strong>Lacak pengajuan</strong>
                <p>Gunakan nomor referensi dan email fiktif yang sama untuk melihat status.</p>
              </div></li>
            </ul>
            <a href="/layanan" className="contact-page-text-link">Pelajari manfaat <ArrowRight size={15} aria-hidden="true" /></a>
          </aside>
        </div>
      </div>
    </PublicPageShell>
  );
}
