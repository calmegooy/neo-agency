"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  HelpCircle,
  Inbox,
  Layers,
  Lock,
  LogOut,
  Menu,
  Plus,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  accountStatusLabels,
  demoConsultations,
  demoOrganizations,
  demoPrograms,
  demoUserAccounts,
  orgVerificationLabels,
  statusLabels,
  type DemoConsultation,
  type DemoOrganization,
  type DemoProgramInfo,
  type PortalUserAccount,
} from "@/lib/neo-prototype";
import {
  getAdminAccounts,
  getAdminConsultations,
  getAdminOrganizations,
  getAdminPrograms,
  saveAdminConsultations,
} from "@/lib/public-prototype";
import "../portal-dashboard.css";

const EMP_SESSION_KEY = "neo-agency-emp-session-v6";
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 2 * 60 * 1000;

type EmployeeSidebarSection = "PROGRAMS" | "MY_QUESTIONS";

function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function EmployeePortalPage() {
  // Authentication / Login session state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState<number | null>(null);

  // Synced Data States
  const [accounts, setAccounts] = useState<PortalUserAccount[]>(demoUserAccounts);
  const [organizations, setOrganizations] = useState<DemoOrganization[]>(demoOrganizations);
  const [programs, setPrograms] = useState<DemoProgramInfo[]>(demoPrograms);
  const [consultations, setConsultations] = useState<DemoConsultation[]>(demoConsultations);

  const [activeEmployee, setActiveEmployee] = useState<PortalUserAccount | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<EmployeeSidebarSection>("PROGRAMS");
  const [searchQuery, setSearchQuery] = useState("");
  const [pageBanner, setPageBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Form State: Pertanyaan Informasi Program
  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [qTopic, setQTopic] = useState("Prosedur Berobat Cashless & RS Rekanan");
  const [qSubject, setQSubject] = useState("");
  const [qMessage, setQMessage] = useState("");

  useEffect(() => {
    const loadedAccounts = getAdminAccounts();
    const loadedOrgs = getAdminOrganizations();
    const loadedPrograms = getAdminPrograms();
    const loadedConsultations = getAdminConsultations();

    setAccounts(loadedAccounts);
    setOrganizations(loadedOrgs);
    setPrograms(loadedPrograms);
    setConsultations(loadedConsultations);

    try {
      const savedEmail = window.sessionStorage.getItem(EMP_SESSION_KEY);
      if (savedEmail) {
        const matched = loadedAccounts.find(
          (a) =>
            a.role === "EMPLOYEE" &&
            a.accountStatus === "ACTIVE" &&
            a.email.toLowerCase() === savedEmail.toLowerCase(),
        );
        if (matched && matched.organizationId) {
          const org = loadedOrgs.find((o) => o.id === matched.organizationId);
          if (org && org.verificationStatus === "VERIFIED") {
            setActiveEmployee(matched);
            setIsAuthenticated(true);
          }
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const isLockedOut = Boolean(lockoutUntil && Date.now() < lockoutUntil);

  function handleLoginSubmit(event: FormEvent) {
    event.preventDefault();
    setLoginError("");

    if (lockoutUntil && Date.now() < lockoutUntil) {
      const remainingSec = Math.ceil((lockoutUntil - Date.now()) / 1000);
      setLoginError(
        `Akses masuk dikunci sementara karena terlalu banyak percobaan gagal. Silakan coba lagi dalam ${remainingSec} detik.`,
      );
      return;
    }

    const cleanEmail = loginEmail.trim().toLowerCase();
    const matchedAcc = accounts.find(
      (a) => a.role === "EMPLOYEE" && a.email.toLowerCase() === cleanEmail,
    );

    if (!matchedAcc || matchedAcc.password !== loginPassword) {
      const nextAttempts = failedAttempts + 1;
      setFailedAttempts(nextAttempts);

      if (nextAttempts >= MAX_LOGIN_ATTEMPTS) {
        setLockoutUntil(Date.now() + LOCKOUT_DURATION_MS);
        setLoginError(
          "Batas 5 kali percobaan gagal telah tercapai. Akses dikunci sementara selama 2 menit demi keamanan.",
        );
      } else {
        setLoginError(
          `Kombinasi email dan kata sandi peserta tidak sesuai. Sisa percobaan: ${
            MAX_LOGIN_ATTEMPTS - nextAttempts
          } kali.`,
        );
      }
      return;
    }

    if (matchedAcc.accountStatus !== "ACTIVE") {
      setLoginError(
        `Akun peserta "${matchedAcc.name}" saat ini berstatus "${
          accountStatusLabels[matchedAcc.accountStatus]
        }". Silakan hubungi HR perusahaan Anda untuk aktivasi.`,
      );
      return;
    }

    const org = organizations.find((o) => o.id === matchedAcc.organizationId);
    if (!org || org.verificationStatus !== "VERIFIED") {
      setLoginError(
        `Profil organisasi "${
          org?.name ?? matchedAcc.organizationName ?? "Perusahaan Anda"
        }" belum berstatus Terverifikasi. Ruang Peserta hanya aktif bagi perusahaan terverifikasi.`,
      );
      return;
    }

    setFailedAttempts(0);
    setLockoutUntil(null);
    setActiveEmployee(matchedAcc);
    setIsAuthenticated(true);
    setLoginPassword("");
    setShowPassword(false);
    try {
      window.sessionStorage.setItem(EMP_SESSION_KEY, matchedAcc.email);
    } catch {
      // ignore
    }
  }

  function handleLogout() {
    setIsAuthenticated(false);
    setActiveEmployee(null);
    setLoginPassword("");
    setShowPassword(false);
    try {
      window.sessionStorage.removeItem(EMP_SESSION_KEY);
    } catch {
      // ignore
    }
  }

  const activeOrganization = useMemo(() => {
    if (!activeEmployee?.organizationId) return null;
    return organizations.find((o) => o.id === activeEmployee.organizationId) ?? null;
  }, [organizations, activeEmployee]);

  // Strict Visibility Filter: ONLY Published programs for this organization with HR_AND_EMPLOYEE audience!
  const participantPrograms = useMemo(() => {
    if (!activeEmployee?.organizationId) return [];
    return programs
      .filter(
        (prg) =>
          prg.publicationStatus === "PUBLISHED" &&
          prg.audienceScope === "HR_AND_EMPLOYEE" &&
          prg.organizationIds.includes(activeEmployee.organizationId!),
      )
      .filter((prg) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.trim().toLowerCase();
        return [prg.title, prg.category, prg.summary, ...(prg.highlights ?? [])]
          .join(" ")
          .toLowerCase()
          .includes(q);
      });
  }, [programs, activeEmployee, searchQuery]);

  // Only this employee's own submitted questions
  const myQuestions = useMemo(() => {
    if (!activeEmployee) return [];
    return consultations
      .filter(
        (item) => item.requesterEmail.toLowerCase() === activeEmployee.email.toLowerCase(),
      )
      .filter((item) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.trim().toLowerCase();
        return [item.id, item.subject, item.message, item.sharedSummary ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(q);
      });
  }, [consultations, activeEmployee, searchQuery]);

  function handleSubmitQuestion(event: FormEvent) {
    event.preventDefault();
    setPageBanner(null);

    if (!activeEmployee || !activeOrganization) return;

    const cleanSubject = qSubject.trim();
    const cleanMessage = qMessage.trim();

    if (cleanSubject.length < 5 || cleanMessage.length < 10) {
      setPageBanner({
        type: "error",
        text: "Mohon tuliskan subjek pertanyaan (minimal 5 karakter) dan rincian pertanyaan (minimal 10 karakter).",
      });
      return;
    }

    const now = new Date().toISOString();
    const datePart = now.slice(0, 10).replace(/-/g, "");
    const randCode = Math.floor(1000 + Math.random() * 9000);
    const newId = `NA-${datePart}-${randCode}`;

    const newQuestion: DemoConsultation = {
      id: newId,
      organizationId: activeOrganization.id,
      serviceId: "SRV-PROGRAM-QNA",
      serviceName: `Pertanyaan Peserta — ${qTopic}`,
      requesterName: activeEmployee.name,
      requesterEmail: activeEmployee.email,
      requesterPhone: null,
      companyName: activeOrganization.name,
      subject: cleanSubject,
      message: cleanMessage,
      sourceChannel: "EMPLOYEE_PORTAL",
      createdAt: now,
      updatedAt: now,
      status: "NEW",
      reviewFlag: "NONE",
      duplicateOfRequestId: null,
      assignedTo: null,
      sharedSummary:
        "Pertanyaan informasi program Anda telah diterima dan sedang ditinjau oleh konsultan pendamping untuk penjelasan lebih lanjut.",
      internalNote: `Pertanyaan informasi program dari peserta karyawan ${activeEmployee.name} (${activeOrganization.name}) melalui Ruang Peserta.`,
      assignments: [],
      followUps: [],
      statusHistory: [
        {
          id: `STH-${randCode}-1`,
          requestId: newId,
          oldStatus: null,
          newStatus: "NEW",
          changedByName: `${activeEmployee.name} (Peserta)`,
          changedAt: now,
          reason: "Pertanyaan informasi program dikirim melalui Ruang Peserta.",
        },
      ],
      orgAccess: {
        id: `OAC-${randCode}`,
        requestId: newId,
        organizationId: activeOrganization.id,
        organizationName: activeOrganization.name,
        accessStatus: "ACTIVE",
        verificationNote: "Terkait dengan peserta aktif dari organisasi terverifikasi.",
        approvedByName: "Sistem Portal Peserta",
        approvedAt: now,
      },
    };

    const updatedAll = [newQuestion, ...consultations];
    setConsultations(updatedAll);
    saveAdminConsultations(updatedAll);

    setQSubject("");
    setQMessage("");
    setShowQuestionForm(false);
    setPageBanner({
      type: "success",
      text: `Pertanyaan informasi #${newId} berhasil dikirim. Anda dapat memantau jawaban konsultan pada tabel di bawah ini.`,
    });
  }

  // ==========================================
  // RENDER 1: EMPLOYEE LOGIN GATE
  // ==========================================
  if (!isAuthenticated || !activeEmployee) {
    return (
      <div className="salleist-login-page">
        <header className="salleist-login-topbar">
          <Link href="/portal" className="salleist-login-back">
            <ArrowLeft size={16} /> Kembali ke Ruang Portal
          </Link>
          <Link href="/" className="salleist-login-back">
            Situs Publik Neo Agency
          </Link>
        </header>

        <main className="salleist-login-center">
          <div className="salleist-login-card">
            <div className="salleist-login-logo-wrap">
              <img
                src="/neo-logo-black.png"
                alt="Neo Agency"
                className="salleist-login-logo"
                width={180}
                height={52}
              />
            </div>

            <div className="salleist-login-head">
              <span className="salleist-login-badge">Peserta Korporat</span>
              <h1>Ruang Karyawan Peserta</h1>
              <p>
                Masuk menggunakan akun karyawan perusahaan Anda untuk membaca panduan manfaat kesehatan dan
                mengajukan pertanyaan informasi program.
              </p>
            </div>

            <form className="salleist-login-form" onSubmit={handleLoginSubmit}>
              <div className="salleist-login-field">
                <label htmlFor="emp-email">Email Karyawan Peserta</label>
                <input
                  id="emp-email"
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="nama.karyawan@perusahaan.example"
                  required
                  disabled={isLockedOut}
                  autoComplete="email"
                />
              </div>

              <div className="salleist-login-field">
                <label htmlFor="emp-password">Kata Sandi</label>
                <div className="salleist-password-wrap">
                  <input
                    id="emp-password"
                    type={showPassword ? "text" : "password"}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Masukkan kata sandi peserta"
                    required
                    disabled={isLockedOut}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="salleist-spy-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                    title={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              {loginError && (
                <div className="salleist-login-error" role="alert">
                  {loginError}
                </div>
              )}

              <button type="submit" className="salleist-login-submit" disabled={isLockedOut}>
                <Lock size={15} /> Masuk ke Ruang Peserta <ArrowRight size={16} />
              </button>
            </form>

            <div className="salleist-login-security-note">
              Ruang Peserta hanya menampilkan panduan manfaat yang telah diterbitkan untuk perusahaan Anda dan
              menjaga privasi pertanyaan masing-masing karyawan.
            </div>
          </div>
        </main>

        <footer className="salleist-login-footer">
          © {new Date().getFullYear()} Neo Agency — Pusat Literasi &amp; Panduan Manfaat Kesehatan Peserta
        </footer>
      </div>
    );
  }

  // ==========================================
  // RENDER 2: EMPLOYEE PORTAL DASHBOARD
  // ==========================================
  return (
    <div className="salleist-shell">
      {/* Left Sidebar */}
      <aside className={`salleist-sidebar ${sidebarOpen ? "is-open" : ""}`} aria-label="Navigasi Ruang Peserta">
        <div className="salleist-sidebar-head">
          <Link href="/portal/peserta" className="salleist-brand">
            <img
              src="/neo-logo-black.png"
              alt="Neo Agency"
              className="salleist-brand-img"
              width={150}
              height={38}
            />
          </Link>
          <button
            type="button"
            className="salleist-mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Tutup menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="salleist-nav-group" aria-label="Menu Ruang Peserta">
          <button
            type="button"
            className={`salleist-nav-item ${activeNav === "PROGRAMS" ? "is-active" : ""}`}
            onClick={() => {
              setActiveNav("PROGRAMS");
              setPageBanner(null);
              setSidebarOpen(false);
            }}
          >
            <span className="salleist-nav-item-left">
              <BookOpen size={18} />
              <span>Panduan Program</span>
            </span>
            <span className="salleist-nav-badge">{participantPrograms.length}</span>
          </button>

          <button
            type="button"
            className={`salleist-nav-item ${activeNav === "MY_QUESTIONS" ? "is-active" : ""}`}
            onClick={() => {
              setActiveNav("MY_QUESTIONS");
              setPageBanner(null);
              setSidebarOpen(false);
            }}
          >
            <span className="salleist-nav-item-left">
              <Inbox size={18} />
              <span>Pertanyaan Saya</span>
            </span>
            <span className="salleist-nav-badge">{myQuestions.length}</span>
          </button>

          <span className="salleist-nav-section-label">Pintasan Portal</span>

          <Link href="/portal" className="salleist-nav-item">
            <span className="salleist-nav-item-left">
              <Layers size={18} />
              <span>Beranda Akses Portal</span>
            </span>
          </Link>

          <Link href="/faq" className="salleist-nav-item">
            <span className="salleist-nav-item-left">
              <HelpCircle size={18} />
              <span>Pertanyaan Umum (FAQ)</span>
            </span>
          </Link>
        </nav>

        <div className="salleist-sidebar-card">
          <div className="salleist-dark-promo">
            <div className="salleist-dark-promo-icon" aria-hidden="true">
              <HelpCircle size={17} />
            </div>
            <h3>Butuh Penjelasan Manfaat?</h3>
            <p>
              Tanyakan prosedur layanan berobat cashless atau ketentuan pendaftaran anggota keluarga kepada
              konsultan kami.
            </p>
            <button
              type="button"
              className="salleist-dark-promo-btn"
              onClick={() => {
                setActiveNav("MY_QUESTIONS");
                setShowQuestionForm(true);
              }}
            >
              Tulis Pertanyaan Program
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="salleist-main">
        {/* Topbar Header */}
        <header className="salleist-topbar">
          <div className="salleist-topbar-left">
            <button
              type="button"
              className="salleist-mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka navigasi"
            >
              <Menu size={19} />
            </button>
            <div className="salleist-search-box">
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  activeNav === "PROGRAMS"
                    ? "Cari panduan berobat cashless, manfaat keluarga, atau reimbursement..."
                    : "Cari subjek pertanyaan informasi yang pernah Anda ajukan..."
                }
                aria-label="Pencarian panduan peserta"
              />
            </div>
          </div>

          <div className="salleist-topbar-right">
            <div className="salleist-profile-pill">
              <div className="salleist-avatar" aria-hidden="true">
                {activeEmployee.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)}
              </div>
              <div className="salleist-profile-meta">
                <strong>{activeEmployee.name}</strong>
                <small>
                  {activeEmployee.title} • {activeOrganization?.code ?? "Peserta"}
                </small>
              </div>
            </div>

            <button
              type="button"
              className="salleist-logout-btn"
              onClick={handleLogout}
              title="Keluar dari sesi Peserta"
            >
              <LogOut size={14} /> Keluar
            </button>
          </div>
        </header>

        {pageBanner && (
          <div
            className={`salleist-feedback-banner ${pageBanner.type === "error" ? "is-error" : ""}`}
            style={{ marginBottom: "20px" }}
            role="status"
          >
            <span>{pageBanner.text}</span>
            <button
              type="button"
              onClick={() => setPageBanner(null)}
              style={{ background: "none", border: 0, cursor: "pointer", color: "inherit" }}
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* =========================================================
            VIEW 1: PANDUAN PROGRAM KESEHATAN PESERTA
           ========================================================= */}
        {activeNav === "PROGRAMS" && (
          <>
            <section className="salleist-greeting-row" aria-label="Header Ruang Peserta">
              <div className="salleist-greeting">
                <h1>Halo, {activeEmployee.name.split(" ")[0]}!</h1>
                <p>
                  Panduan resmi pemanfaatan program kesehatan karyawan untuk{" "}
                  <strong>{activeOrganization?.name}</strong>
                </p>
              </div>
              <button
                type="button"
                className="salleist-btn is-primary"
                onClick={() => {
                  setActiveNav("MY_QUESTIONS");
                  setShowQuestionForm(true);
                }}
              >
                <Plus size={15} /> Ajukan Pertanyaan Informasi
              </button>
            </section>

            {/* 3 KPI Cards */}
            <section className="salleist-kpi-grid" aria-label="Ringkasan Peserta">
              <article className="salleist-kpi-card is-dark">
                <div className="salleist-kpi-top">
                  <span className="salleist-kpi-label">Organisasi Naungan Peserta</span>
                  <div className="salleist-kpi-icon" aria-hidden="true">
                    <Building2 size={18} />
                  </div>
                </div>
                <div className="salleist-kpi-value">{activeOrganization?.code ?? "AKTIF"}</div>
                <div className="salleist-kpi-foot">
                  <span className="salleist-trend-pos">Terverifikasi</span>
                  <span>• {activeOrganization?.name}</span>
                </div>
              </article>

              <article className="salleist-kpi-card">
                <div className="salleist-kpi-top">
                  <span className="salleist-kpi-label">Panduan Manfaat Tersedia</span>
                  <div className="salleist-kpi-icon" aria-hidden="true">
                    <BookOpen size={18} />
                  </div>
                </div>
                <div className="salleist-kpi-value">{participantPrograms.length} Modul</div>
                <div className="salleist-kpi-foot">
                  <span className="salleist-trend-pos">Terbit Aktif</span>
                  <span>dapat diakses seluruh karyawan peserta</span>
                </div>
              </article>

              <article className="salleist-kpi-card">
                <div className="salleist-kpi-top">
                  <span className="salleist-kpi-label">Pertanyaan Informasi Saya</span>
                  <div className="salleist-kpi-icon" aria-hidden="true">
                    <FileText size={18} />
                  </div>
                </div>
                <div className="salleist-kpi-value">{myQuestions.length} Pertanyaan</div>
                <div className="salleist-kpi-foot">
                  <span className="salleist-trend-pos">Privasi Terjaga</span>
                  <span>hanya terlihat oleh Anda &amp; konsultan</span>
                </div>
              </article>
            </section>

            <section className="salleist-card" aria-labelledby="emp-prog-heading">
              <div className="salleist-card-header">
                <div>
                  <h2 id="emp-prog-heading" className="salleist-card-title">
                    Daftar Panduan Manfaat Kesehatan Karyawan
                  </h2>
                  <p className="salleist-card-subtitle">
                    Informasi ini merupakan panduan literasi manfaat bagi peserta dan bukan dokumen polis
                    atau surat jaminan klaim medis
                  </p>
                </div>
              </div>

              <div className="salleist-table-wrap">
                <table className="salleist-table salleist-table-top-align">
                  <thead>
                    <tr>
                      <th>Judul &amp; Ringkasan Panduan Peserta</th>
                      <th>Kategori Literasi</th>
                      <th>Status &amp; Pembaruan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {participantPrograms.length === 0 ? (
                      <tr>
                        <td colSpan={3} style={{ textAlign: "center", padding: "32px", color: "#6b7280" }}>
                          Belum ada materi panduan peserta yang diterbitkan untuk organisasi Anda.
                        </td>
                      </tr>
                    ) : (
                      participantPrograms.map((prg) => (
                        <tr key={prg.id} style={{ cursor: "default" }}>
                          <td className="salleist-content-cell" style={{ maxWidth: "600px" }}>
                            <strong className="salleist-content-title">{prg.title}</strong>
                            <p className="salleist-content-summary">{prg.summary}</p>
                            {prg.highlights && prg.highlights.length > 0 && (
                              <div className="salleist-highlights-box">
                                <span className="salleist-highlights-label">
                                  Langkah &amp; Ketentuan Penting ({prg.highlights.length})
                                </span>
                                {prg.highlights.map((pt, idx) => (
                                  <div key={idx} className="salleist-highlight-item">
                                    <CheckCircle2 size={13} aria-hidden="true" />
                                    <span>{pt}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                          <td style={{ whiteSpace: "nowrap" }}>
                            <span className="salleist-category-badge">
                              <BookOpen size={11} />
                              {prg.category}
                            </span>
                          </td>
                          <td style={{ whiteSpace: "nowrap" }}>
                            <span className="salleist-status-pill salleist-status-pill-PUBLISHED">
                              <span className="salleist-status-dot" aria-hidden="true" />
                              Panduan Aktif
                            </span>
                            <span className="salleist-cell-secondary" style={{ marginTop: "5px" }}>
                              Diperbarui {formatShortDate(prg.updatedAt)}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {/* =========================================================
            VIEW 2: PERTANYAAN INFORMASI SAYA
           ========================================================= */}
        {activeNav === "MY_QUESTIONS" && (
          <>
            <section className="salleist-greeting-row" aria-label="Header Pertanyaan Peserta">
              <div className="salleist-greeting">
                <h1>Pertanyaan Informasi Program Saya</h1>
                <p>
                  Kirimkan pertanyaan seputar alur layanan rumah sakit rekanan, cakupan manfaat, atau
                  kelengkapan dokumen administrasi
                </p>
              </div>
              <button
                type="button"
                className="salleist-btn is-primary"
                onClick={() => setShowQuestionForm((prev) => !prev)}
              >
                <Plus size={15} />{" "}
                {showQuestionForm ? "Tutup Formulir" : "Tulis Pertanyaan Baru"}
              </button>
            </section>

            {showQuestionForm && (
              <section
                className="salleist-card"
                style={{ marginBottom: "20px" }}
                aria-labelledby="emp-q-form-title"
              >
                <div className="salleist-card-header">
                  <div>
                    <h2 id="emp-q-form-title" className="salleist-card-title">
                      Formulir Pertanyaan Informasi Program
                    </h2>
                    <p className="salleist-card-subtitle">
                      Pertanyaan Anda akan diterima oleh tim konsultan Neo Agency untuk diberikan penjelasan
                      panduan yang sesuai
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSubmitQuestion}>
                  <div className="salleist-form-row">
                    <div className="salleist-field">
                      <label htmlFor="emp-q-topic">Topik Pertanyaan *</label>
                      <select
                        id="emp-q-topic"
                        value={qTopic}
                        onChange={(e) => setQTopic(e.target.value)}
                      >
                        <option value="Prosedur Berobat Cashless & RS Rekanan">
                          Prosedur Berobat Cashless &amp; RS Rekanan
                        </option>
                        <option value="Pendaftaran Anggota Keluarga (Pasangan/Anak)">
                          Pendaftaran Anggota Keluarga (Pasangan/Anak)
                        </option>
                        <option value="Kelengkapan Dokumen Penggantian Biaya (Reimbursement)">
                          Kelengkapan Dokumen Penggantian Biaya (Reimbursement)
                        </option>
                        <option value="Penjelasan Cakupan Manfaat Rawat Jalan & Gigi">
                          Penjelasan Cakupan Manfaat Rawat Jalan &amp; Gigi
                        </option>
                      </select>
                    </div>
                    <div className="salleist-field">
                      <label htmlFor="emp-q-org">Perusahaan Naungan</label>
                      <input
                        id="emp-q-org"
                        value={activeOrganization?.name ?? ""}
                        disabled
                      />
                    </div>
                  </div>

                  <div className="salleist-field">
                    <label htmlFor="emp-q-subject">Subjek Pertanyaan *</label>
                    <input
                      id="emp-q-subject"
                      value={qSubject}
                      onChange={(e) => setQSubject(e.target.value)}
                      placeholder="Contoh: Dokumen apa saja yang diperlukan untuk pendaftaran anak baru lahir?"
                      required
                    />
                  </div>

                  <div className="salleist-field">
                    <label htmlFor="emp-q-msg">Rincian Pertanyaan *</label>
                    <textarea
                      id="emp-q-msg"
                      value={qMessage}
                      onChange={(e) => setQMessage(e.target.value)}
                      placeholder="Ceritakan pertanyaan informasi manfaat yang ingin Anda ketahui..."
                      required
                    />
                  </div>

                  <div className="salleist-btn-group">
                    <button type="submit" className="salleist-btn is-primary">
                      Kirim Pertanyaan
                    </button>
                    <button
                      type="button"
                      className="salleist-btn"
                      onClick={() => setShowQuestionForm(false)}
                    >
                      Batal
                    </button>
                  </div>
                </form>
              </section>
            )}

            <section className="salleist-card" aria-labelledby="emp-q-table-heading">
              <div className="salleist-card-header">
                <div>
                  <h2 id="emp-q-table-heading" className="salleist-card-title">
                    Riwayat Pertanyaan &amp; Penjelasan Konsultan
                  </h2>
                  <p className="salleist-card-subtitle">
                    Daftar pertanyaan informasi yang pernah Anda kirimkan beserta tanggapan dari konsultan
                  </p>
                </div>
              </div>

              <div className="salleist-table-wrap">
                <table className="salleist-table salleist-table-top-align">
                  <thead>
                    <tr>
                      <th>No. Referensi</th>
                      <th>Topik &amp; Pertanyaan Anda</th>
                      <th>Penjelasan / Tindak Lanjut Konsultan</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myQuestions.length === 0 ? (
                      <tr>
                        <td colSpan={4} style={{ textAlign: "center", padding: "32px", color: "#6b7280" }}>
                          Anda belum memiliki riwayat pertanyaan informasi program. Klik &ldquo;Tulis
                          Pertanyaan Baru&rdquo; di atas untuk bertanya kepada konsultan.
                        </td>
                      </tr>
                    ) : (
                      myQuestions.map((q) => (
                        <tr key={q.id} style={{ cursor: "default" }}>
                          <td style={{ whiteSpace: "nowrap" }}>
                            <span className="salleist-ref-id">#{q.id}</span>
                            <span className="salleist-cell-secondary">
                              {formatShortDate(q.createdAt)}
                            </span>
                          </td>
                          <td className="salleist-content-cell">
                            <div className="salleist-content-meta-row">
                              <span className="salleist-category-badge">{q.serviceName}</span>
                            </div>
                            <strong className="salleist-content-title">{q.subject}</strong>
                            <p className="salleist-content-summary">{q.message}</p>
                          </td>
                          <td style={{ maxWidth: "360px" }}>
                            <p className="salleist-content-summary">
                              {q.sharedSummary ??
                                "Pertanyaan Anda sedang dalam antrean peninjauan konsultan."}
                            </p>
                          </td>
                          <td style={{ whiteSpace: "nowrap" }}>
                            <span className={`salleist-status-pill salleist-status-pill-${q.status}`}>
                              <span className="salleist-status-dot" aria-hidden="true" />
                              {statusLabels[q.status]}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
