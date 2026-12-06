"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, ShieldCheck, Paperclip, FileText, X, AlertCircle } from "lucide-react";
import { PublicPageShell } from "@/components/PublicPageShell";
import { demoServices, type DemoService } from "@/lib/neo-prototype";
import { getAdminServices, submitPublicRequest } from "@/lib/public-prototype";
import "./kontak.css";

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
  const [idempotencyKey, setIdempotencyKey] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setIdempotencyKey(generateIdempotencyKey());
    const loaded = getAdminServices().filter(
      (service) => service.isActive && service.publicationStatus === "PUBLISHED"
    );
    if (loaded.length > 0) {
      setPublicServices(loaded);
      setServiceId((prev) => (loaded.some((s) => s.id === prev) ? prev : loaded[0].id));
    }
  }, []);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");

  function validateIndonesianPhone(val: string): boolean {
    if (!val.trim()) return true;
    const clean = val.trim();
    const digits = clean.replace(/\D/g, "");
    if (clean.startsWith("+62")) {
      return digits.startsWith("628") && digits.length >= 11 && digits.length <= 15;
    }
    if (digits.startsWith("628")) {
      return digits.length >= 11 && digits.length <= 15;
    }
    if (digits.startsWith("08")) {
      return digits.length >= 10 && digits.length <= 14;
    }
    return false;
  }

  function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    setFileError("");
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedExtensions = [".pdf", ".xlsx", ".xls", ".docx", ".doc", ".zip"];
    const ext = "." + file.name.split(".").pop()?.toLowerCase();
    if (!allowedExtensions.includes(ext)) {
      setFileError("Format file tidak didukung. Harap unggah dokumen berekstensi .pdf, .xlsx, .docx, atau .zip.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFileError("Ukuran file melebihi batas maksimal 5 MB.");
      event.target.value = "";
      return;
    }
    setAttachedFile(file);
  }

  function removeAttachedFile() {
    setAttachedFile(null);
    setFileError("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setError("");

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();
    const cleanCompany = company.trim();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    setPhoneError("");
    if (cleanPhone && !validateIndonesianPhone(cleanPhone)) {
      setPhoneError("Format nomor WhatsApp tidak valid. Gunakan format Indonesia diawali 08 atau +628 (10-14 digit).");
      setError("Harap periksa kembali format nomor WhatsApp Anda.");
      return;
    }

    if (
      !serviceId ||
      cleanName.length < 2 ||
      cleanName.length > 100 ||
      cleanSubject.length < 5 ||
      cleanSubject.length > 150 ||
      cleanMessage.length < 20 ||
      cleanMessage.length > 2000 ||
      cleanEmail.length > 150 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ||
      cleanCompany.length > 150 ||
      !consent
    ) {
      setError("Periksa kembali isian formulir dan persetujuan privasi sebelum mengirim.");
      return;
    }

    setIsSubmitting(true);
    const activeKey = idempotencyKey || generateIdempotencyKey();
    if (!idempotencyKey) setIdempotencyKey(activeKey);

    const result = submitPublicRequest({
      serviceId,
      requesterName: cleanName,
      requesterEmail: cleanEmail,
      requesterPhone: cleanPhone || null,
      companyName: cleanCompany || null,
      subject: cleanSubject,
      message: cleanMessage,
    });

    // Backend API persistence sync
    try {
      fetch("/api/consultations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": activeKey,
        },
        body: JSON.stringify({
          serviceId,
          serviceName: publicServices.find((s) => s.id === serviceId)?.name,
          requesterName: cleanName,
          requesterEmail: cleanEmail,
          requesterPhone: cleanPhone || null,
          companyName: cleanCompany || null,
          subject: cleanSubject,
          message: cleanMessage,
          fileName: attachedFile ? attachedFile.name : null,
          fileSize: attachedFile ? attachedFile.size : null,
        }),
      })
        .catch((err) => console.warn("Backend sync notice:", err))
        .finally(() => setIsSubmitting(false));
    } catch {
      setIsSubmitting(false);
    }

    if (result.kind === "accepted") {
      router.push("/konfirmasi");
      return;
    }

    setIsSubmitting(false);
    setError(
      result.kind === "duplicate"
        ? "Permintaan serupa baru saja dikirimkan. Silakan periksa kotak masuk email atau pantau status di halaman Lacak Permintaan."
        : "Sistem tidak dapat memproses penyimpanan permintaan saat ini. Silakan coba beberapa saat lagi."
    );
  }

  return (
    <PublicPageShell className="neo-contact-shell">
      <div className="contact-page">
        {/* Hero Section */}
        <section className="contact-page-hero" aria-labelledby="contact-hero-title">
          <img
            src="/neo-profile-consultation-v1.webp"
            alt="Konsultasi Program Kesehatan Korporat Neo Agency"
          />
          <div className="contact-page-hero-content">
            <p className="contact-page-label">HUBUNGI KAMI / KONSULTASI KORPORAT</p>
            <h1 id="contact-hero-title">Bicarakan kebutuhan perlindungan tim Anda.</h1>
            <p>
              Diskusikan rancangan skema manfaat karyawan, estimasi kepesertaan, serta integrasi
              administrasi klaim bersama tim konsultan berlisensi Neo Agency.
            </p>
            <div className="contact-page-actions">
              <a
                href="#formulir-konsultasi"
                className="contact-page-button contact-page-button-light"
              >
                Isi Formulir Konsultasi <ArrowRight size={16} aria-hidden="true" />
              </a>
              <a href="/layanan" className="contact-page-button contact-page-button-ghost">
                Pelajari Skema Layanan
              </a>
            </div>
          </div>
        </section>

        {/* Intro Section */}
        <section className="contact-page-intro" aria-labelledby="contact-intro-title">
          <div>
            <p className="contact-page-label">RUANG KONSULTASI AWAL</p>
            <h2 id="contact-intro-title">Pendampingan objektif untuk manajemen dan HR.</h2>
          </div>
          <div className="contact-page-intro-copy">
            <p>
              Neo Agency membantu perusahaan menyusun skema asuransi kesehatan kumpulan yang efisien,
              transparan, dan terukur. Kami memfasilitasi komparasi produk, penyesuaian limit manfaat
              (inpatient, outpatient, maternity, dental, optical), hingga kesiapan cashless TPA.
            </p>
            <p>
              Sampaikan parameter awal organisasi Anda melalui formulir di bawah ini. Anda tidak perlu
              langsung menentukan produk; pertanyaan awal atau draf kebutuhan sudah cukup bagi kami
              untuk menyiapkan telaah awal yang relevan.
            </p>
          </div>
        </section>

        {/* Interactive Form & Guidance Section */}
        <section
          id="formulir-konsultasi"
          className="contact-interactive-section"
          aria-labelledby="contact-form-heading"
        >
          <div className="contact-page-section-heading">
            <div>
              <p className="contact-page-label">FORMULIR KONSULTASI</p>
              <h2 id="contact-form-heading">Ceritakan profil dan kebutuhan tim Anda.</h2>
            </div>
            <p>
              Formulir ini ditujukan bagi perwakilan resmi perusahaan (HR, Finance, atau Manajemen).
              Permintaan yang masuk akan ditelaah oleh konsultan resmi kami untuk penjadwalan sesi
              diskusi terarah.
            </p>
          </div>

          <div className="contact-main-grid">
            <section className="contact-card" aria-labelledby="form-card-title">
              <div className="contact-card-head">
                <p className="contact-page-label">DATA KEBUTUHAN</p>
                <h3 id="form-card-title">Formulir Pengajuan Diskusi Program</h3>
              </div>
              <form onSubmit={submit} noValidate>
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
                          {service.name}
                        </option>
                      ))}
                    </select>
                  </div>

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
                      autoComplete="name"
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
                      autoComplete="email"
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
                      placeholder="Contoh: 0812-3456-7890 atau +628123456789"
                      autoComplete="tel"
                      className={phoneError ? "contact-input-invalid" : ""}
                    />
                    {phoneError && <small className="contact-field-error-msg">{phoneError}</small>}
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
                      autoComplete="organization"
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

                  <div className="contact-form-field full">
                    <label htmlFor="message">
                      Uraian Kebutuhan atau Pertanyaan <span aria-hidden="true">*</span>
                    </label>
                    <textarea
                      id="message"
                      value={message}
                      onChange={(event) => setMessage(event.target.value)}
                      minLength={20}
                      maxLength={2000}
                      required
                      placeholder="Jelaskan gambaran umum organisasi, estimasi jumlah karyawan dan tanggungan yang diikutsertakan, serta modul perlindungan yang menjadi prioritas (tanpa mencantumkan data medis pribadi individu)."
                    />
                    <small>{message.length}/2000 karakter</small>
                  </div>

                  <div className="contact-form-field full">
                    <label htmlFor="attachment">
                      Lampiran Dokumen Pendukung <span className="contact-optional">opsional (Maks. 5 MB)</span>
                    </label>
                    <p className="contact-field-hint">
                      Unggah profil perusahaan, rincian susunan peserta, atau draf kebutuhan (PDF, Excel, Word, atau ZIP).
                    </p>

                    {!attachedFile ? (
                      <div className="contact-file-upload-box">
                        <input
                          id="attachment"
                          type="file"
                          accept=".pdf,.xlsx,.xls,.docx,.doc,.zip"
                          onChange={handleFileSelect}
                          className="contact-file-input"
                        />
                        <label htmlFor="attachment" className="contact-file-dropzone">
                          <Paperclip size={20} className="contact-upload-icon" aria-hidden="true" />
                          <div className="contact-upload-text">
                            <strong>Pilih atau seret dokumen ke sini</strong>
                            <small>Maksimal 5 MB (.pdf, .xlsx, .docx, .zip)</small>
                          </div>
                        </label>
                      </div>
                    ) : (
                      <div className="contact-file-selected-card">
                        <div className="contact-file-info">
                          <FileText size={24} className="contact-file-icon" aria-hidden="true" />
                          <div>
                            <strong>{attachedFile.name}</strong>
                            <small>{(attachedFile.size / 1024 / 1024).toFixed(2)} MB • Dokumen siap ditinjau</small>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={removeAttachedFile}
                          className="contact-file-remove-btn"
                          aria-label="Hapus file lampiran"
                        >
                          <X size={16} aria-hidden="true" /> Hapus
                        </button>
                      </div>
                    )}

                    {fileError && (
                      <div className="contact-field-error-box">
                        <AlertCircle size={15} aria-hidden="true" />
                        <span>{fileError}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="contact-privacy-note">
                  <ShieldCheck size={20} aria-hidden="true" />
                  <p>
                    <strong>Formulir demo.</strong> Gunakan nama, alamat email, dan kebutuhan perusahaan
                    fiktif. Jangan masukkan data pribadi, medis, atau dokumen perusahaan asli.
                  </p>
                </div>

                <div className="contact-legal-disclaimer">
                  <p>
                    <strong>Batas layanan:</strong> Neo Agency mendemonstrasikan proses konsultasi awal.
                    Penerbitan polis, penagihan premi, dan persetujuan klaim berada di luar lingkup aplikasi.
                  </p>
                </div>

                <label className="contact-consent-label">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(event) => setConsent(event.target.checked)}
                    required
                  />
                  <span>
                    Saya menggunakan data fiktif untuk pengujian formulir ini.{" "}
                    <span aria-hidden="true">*</span>
                  </span>
                </label>

                {error && (
                  <p className="contact-error-msg" role="alert">
                    {error}
                  </p>
                )}

                <button
                  className="contact-page-button contact-page-button-dark"
                  type="submit"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Mengirim..." : "Kirim Permintaan Konsultasi"}{" "}
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </form>
            </section>

            <aside className="contact-aside">
              <div className="contact-guidance-card">
                <h3>Alur Tindak Lanjut</h3>
                <ul className="contact-steps-list">
                  <li className="contact-step-item">
                    <span>01</span>
                    <div>
                      <strong>Kirim Pengajuan Awal</strong>
                      <p>Pilih layanan dan sampaikan profil serta target perlindungan yang dibutuhkan organisasi Anda.</p>
                    </div>
                  </li>
                  <li className="contact-step-item">
                    <span>02</span>
                    <div>
                      <strong>Peroleh Nomor Referensi</strong>
                      <p>Sistem menerbitkan nomor referensi unik resmi untuk mencatat dan mengarsipkan status pengajuan Anda.</p>
                    </div>
                  </li>
                  <li className="contact-step-item">
                    <span>03</span>
                    <div>
                      <strong>Pantau di Portal Lacak</strong>
                      <p>Gunakan nomor referensi dan alamat email PIC untuk memeriksa perkembangan telaah dan verifikasi dokumen.</p>
                    </div>
                  </li>
                </ul>

                <div className="contact-questions-box">
                  <h4>Belum yakin poin yang perlu ditulis?</h4>
                  <ul>
                    <li>Perkiraan jumlah karyawan aktif dan apakah tanggungan (keluarga) diikutsertakan.</li>
                    <li>Modul manfaat yang dicari: rawat inap saja, atau ditambah rawat jalan dan melahirkan.</li>
                    <li>Riwayat asuransi sebelumnya atau batas plafon anggaran premi yang dialokasikan.</li>
                  </ul>
                </div>

                <a href="/layanan" className="contact-page-text-link">
                  Pelajari rincian 5 modul manfaat <ArrowRight size={15} aria-hidden="true" />
                </a>
              </div>
            </aside>
          </div>
        </section>

        {/* Closing CTA Section */}
        <section className="contact-page-cta" aria-labelledby="contact-cta-title">
          <img src="/neo-office-closing-v2.webp" alt="Konsultan Neo Agency" />
          <div className="contact-page-cta-content">
            <p className="contact-page-label">MULAI DISKUSI PROGRAM</p>
            <h2 id="contact-cta-title">Lindungi aset terpenting perusahaan Anda hari ini.</h2>
            <p>
              Konsultasikan kebutuhan asuransi kumpulan tim Anda bersama konsultan resmi Neo Agency
              untuk solusi perlindungan yang optimal dan terpercaya.
            </p>
            <div className="contact-page-actions">
              <a
                href="#formulir-konsultasi"
                className="contact-page-button contact-page-button-dark"
              >
                Ajukan Konsultasi <ArrowRight size={16} aria-hidden="true" />
              </a>
              <a href="/cara-kerja" className="contact-page-button contact-page-button-ghost">
                Lihat Alur Kerja
              </a>
            </div>
          </div>
        </section>
      </div>
    </PublicPageShell>
  );
}
