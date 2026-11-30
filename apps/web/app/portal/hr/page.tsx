"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardList,
  Eye,
  EyeOff,
  FileText,
  HelpCircle,
  Inbox,
  Layers,
  LayoutGrid,
  Lock,
  LogOut,
  Menu,
  MoreHorizontal,
  Plus,
  Search,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import {
  accountStatusLabels,
  demoConsultations,
  demoOrganizations,
  demoPrograms,
  demoServices,
  demoUserAccounts,
  orgVerificationLabels,
  programAudienceLabels,
  roleDisplayLabels,
  statusLabels,
  type DemoConsultation,
  type DemoOrganization,
  type DemoProgramInfo,
  type DemoService,
  type PortalUserAccount,
} from "@/lib/neo-prototype";
import {
  getAdminAccounts,
  getAdminConsultations,
  getAdminOrganizations,
  getAdminPrograms,
  getAdminServices,
  saveAdminConsultations,
} from "@/lib/public-prototype";
import "../portal-dashboard.css";

const HR_SESSION_KEY = "neo-agency-hr-session-v6";
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 2 * 60 * 1000;

type HrSidebarSection = "OVERVIEW" | "PROGRAMS" | "MEMBERS";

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

function formatFullDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function HrPortalPage() {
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
  const [consultations, setConsultations] = useState<DemoConsultation[]>(demoConsultations);
  const [programs, setPrograms] = useState<DemoProgramInfo[]>(demoPrograms);
  const [services, setServices] = useState<DemoService[]>(demoServices);

  const [activeHrUser, setActiveHrUser] = useState<PortalUserAccount | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<HrSidebarSection>("OVERVIEW");
  const [searchQuery, setSearchQuery] = useState("");
  const [pageBanner, setPageBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // New Consultation Request Form State (HR Portal)
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [reqServiceId, setReqServiceId] = useState("SRV-CUSTOM-20");
  const [reqPhone, setReqPhone] = useState("");
  const [reqSubject, setReqSubject] = useState("");
  const [reqMessage, setReqMessage] = useState("");

  // Selected Consultation Drawer (Read-Only Progress & Shared Follow-Up for HR)
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);

  useEffect(() => {
    const loadedAccounts = getAdminAccounts();
    const loadedOrgs = getAdminOrganizations();
    const loadedConsultations = getAdminConsultations();
    const loadedPrograms = getAdminPrograms();
    const loadedServices = getAdminServices().filter(
      (s) => s.isActive && s.publicationStatus === "PUBLISHED",
    );

    setAccounts(loadedAccounts);
    setOrganizations(loadedOrgs);
    setConsultations(loadedConsultations);
    setPrograms(loadedPrograms);
    if (loadedServices.length > 0) {
      setServices(loadedServices);
      setReqServiceId(loadedServices[0].id);
    }

    try {
      const savedEmail = window.sessionStorage.getItem(HR_SESSION_KEY);
      if (savedEmail) {
        const matched = loadedAccounts.find(
          (a) =>
            a.role === "HR_PIC" &&
            a.accountStatus === "ACTIVE" &&
            a.email.toLowerCase() === savedEmail.toLowerCase(),
        );
        if (matched && matched.organizationId) {
          const org = loadedOrgs.find((o) => o.id === matched.organizationId);
          if (org && org.verificationStatus === "VERIFIED") {
            setActiveHrUser(matched);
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
      (a) => a.role === "HR_PIC" && a.email.toLowerCase() === cleanEmail,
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
          `Kombinasi email dan kata sandi HR tidak sesuai. Sisa percobaan: ${
            MAX_LOGIN_ATTEMPTS - nextAttempts
          } kali.`,
        );
      }
      return;
    }

    if (matchedAcc.accountStatus !== "ACTIVE") {
      setLoginError(
        `Akun HR "${matchedAcc.name}" saat ini berstatus "${
          accountStatusLabels[matchedAcc.accountStatus]
        }". Silakan hubungi konsultan Neo Agency untuk aktivasi.`,
      );
      return;
    }

    const org = organizations.find((o) => o.id === matchedAcc.organizationId);
    if (!org || org.verificationStatus !== "VERIFIED") {
      setLoginError(
        `Profil organisasi "${
          org?.name ?? matchedAcc.organizationName ?? "Perusahaan Anda"
        }" saat ini berstatus "${
          org ? orgVerificationLabels[org.verificationStatus] : "Belum Terverifikasi"
        }". Ruang HR hanya dapat diakses oleh organisasi yang telah terverifikasi.`,
      );
      return;
    }

    setFailedAttempts(0);
    setLockoutUntil(null);
    setActiveHrUser(matchedAcc);
    setIsAuthenticated(true);
    setLoginPassword("");
    setShowPassword(false);
    try {
      window.sessionStorage.setItem(HR_SESSION_KEY, matchedAcc.email);
    } catch {
      // ignore
    }
  }

  function handleLogout() {
    setIsAuthenticated(false);
    setActiveHrUser(null);
    setSelectedRequestId(null);
    setLoginPassword("");
    setShowPassword(false);
    try {
      window.sessionStorage.removeItem(HR_SESSION_KEY);
    } catch {
      // ignore
    }
  }

  const activeOrganization = useMemo(() => {
    if (!activeHrUser?.organizationId) return null;
    return organizations.find((o) => o.id === activeHrUser.organizationId) ?? null;
  }, [organizations, activeHrUser]);

  // Consultations belonging to this HR's organization
  const orgConsultations = useMemo(() => {
    if (!activeHrUser) return [];
    const orgId = activeHrUser.organizationId;
    const orgName = (activeOrganization?.name ?? activeHrUser.organizationName ?? "").toLowerCase();

    return consultations
      .filter((item) => {
        const matchesOrgId =
          Boolean(orgId) &&
          (item.organizationId === orgId || item.orgAccess?.organizationId === orgId);
        const matchesCompany = Boolean(orgName) && item.companyName.toLowerCase() === orgName;
        const matchesEmail = item.requesterEmail.toLowerCase() === activeHrUser.email.toLowerCase();
        return matchesOrgId || matchesCompany || matchesEmail;
      })
      .filter((item) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.trim().toLowerCase();
        return [item.id, item.subject, item.serviceName, item.assignedTo ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(q);
      });
  }, [consultations, activeHrUser, activeOrganization, searchQuery]);

  // Published Programs granted to this HR's organization (both HR_AND_EMPLOYEE and HR_ONLY)
  const orgPrograms = useMemo(() => {
    if (!activeHrUser?.organizationId) return [];
    return programs
      .filter(
        (prg) =>
          prg.publicationStatus === "PUBLISHED" &&
          prg.organizationIds.includes(activeHrUser.organizationId!),
      )
      .filter((prg) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.trim().toLowerCase();
        return [prg.title, prg.category, prg.summary, ...(prg.highlights ?? [])]
          .join(" ")
          .toLowerCase()
          .includes(q);
      });
  }, [programs, activeHrUser, searchQuery]);

  // Accounts registered under this HR's organization
  const orgMembers = useMemo(() => {
    if (!activeHrUser?.organizationId) return [];
    return accounts
      .filter((acc) => acc.organizationId === activeHrUser.organizationId)
      .filter((acc) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.trim().toLowerCase();
        return [acc.name, acc.email, acc.title].join(" ").toLowerCase().includes(q);
      });
  }, [accounts, activeHrUser, searchQuery]);

  const selectedRequest = useMemo(
    () => orgConsultations.find((item) => item.id === selectedRequestId) ?? null,
    [orgConsultations, selectedRequestId],
  );

  function handleCreateHrConsultation(event: FormEvent) {
    event.preventDefault();
    setPageBanner(null);

    if (!activeHrUser || !activeOrganization) return;

    const cleanSubject = reqSubject.trim();
    const cleanMessage = reqMessage.trim();
    const cleanPhone = reqPhone.trim();

    if (cleanSubject.length < 5 || cleanMessage.length < 15) {
      setPageBanner({
        type: "error",
        text: "Mohon isi subjek konsultasi (minimal 5 karakter) dan rincian kebutuhan organisasi (minimal 15 karakter).",
      });
      return;
    }

    const selectedService =
      services.find((s) => s.id === reqServiceId) ?? demoServices[0];
    const now = new Date().toISOString();
    const datePart = now.slice(0, 10).replace(/-/g, "");
    const randCode = Math.floor(1000 + Math.random() * 9000);
    const newId = `NA-${datePart}-${randCode}`;

    const newRequest: DemoConsultation = {
      id: newId,
      organizationId: activeOrganization.id,
      serviceId: selectedService.id,
      serviceName: selectedService.name,
      requesterName: activeHrUser.name,
      requesterEmail: activeHrUser.email,
      requesterPhone: cleanPhone || null,
      companyName: activeOrganization.name,
      subject: cleanSubject,
      message: cleanMessage,
      sourceChannel: "HR_PORTAL",
      createdAt: now,
      updatedAt: now,
      status: "NEW",
      reviewFlag: "NONE",
      duplicateOfRequestId: null,
      assignedTo: null,
      sharedSummary:
        "Permintaan konsultasi organisasi telah diterima melalui Ruang HR dan sedang dijadwalkan untuk penugasan konsultan pendamping.",
      internalNote: `Diajukan langsung melalui Ruang HR oleh ${activeHrUser.name} (${activeHrUser.title}).`,
      assignments: [],
      followUps: [],
      statusHistory: [
        {
          id: `STH-${randCode}-1`,
          requestId: newId,
          oldStatus: null,
          newStatus: "NEW",
          changedByName: `${activeHrUser.name} (Ruang HR)`,
          changedAt: now,
          reason: "Pengajuan konsultasi baru dikirim melalui Ruang HR Perusahaan.",
        },
      ],
      orgAccess: {
        id: `OAC-${randCode}`,
        requestId: newId,
        organizationId: activeOrganization.id,
        organizationName: activeOrganization.name,
        accessStatus: "ACTIVE",
        verificationNote: "Otomatis terhubung dengan organisasi terverifikasi melalui Ruang HR.",
        approvedByName: "Sistem Portal Klien",
        approvedAt: now,
      },
    };

    const updatedAll = [newRequest, ...consultations];
    setConsultations(updatedAll);
    saveAdminConsultations(updatedAll);

    setReqSubject("");
    setReqMessage("");
    setReqPhone("");
    setShowRequestForm(false);
    setPageBanner({
      type: "success",
      text: `Permintaan konsultasi #${newId} berhasil diajukan dan telah diteruskan ke antrean Konsultan Neo Agency.`,
    });
  }

  // ==========================================
  // RENDER 1: HR LOGIN GATE
  // ==========================================
  if (!isAuthenticated || !activeHrUser) {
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
              <span className="salleist-login-badge">Perwakilan Organisasi</span>
              <h1>Ruang HR Perusahaan</h1>
              <p>
                Masuk menggunakan akun perwakilan HR/PIC dari organisasi klien yang telah terverifikasi
                untuk mengelola konsultasi dan memantau program kesehatan.
              </p>
            </div>

            <form className="salleist-login-form" onSubmit={handleLoginSubmit}>
              <div className="salleist-login-field">
                <label htmlFor="hr-email">Email Korporat HR / PIC</label>
                <input
                  id="hr-email"
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="nama.hr@perusahaan.example"
                  required
                  disabled={isLockedOut}
                  autoComplete="email"
                />
              </div>

              <div className="salleist-login-field">
                <label htmlFor="hr-password">Kata Sandi</label>
                <div className="salleist-password-wrap">
                  <input
                    id="hr-password"
                    type={showPassword ? "text" : "password"}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Masukkan kata sandi akun HR"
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
                <Lock size={15} /> Masuk ke Ruang HR <ArrowRight size={16} />
              </button>
            </form>

            <div className="salleist-login-security-note">
              Hanya akun HR/PIC dengan status <strong>Aktif</strong> pada perusahaan berstatus{" "}
              <strong>Terverifikasi</strong> yang diizinkan mengakses ruang kerja ini.
            </div>
          </div>
        </main>

        <footer className="salleist-login-footer">
          © {new Date().getFullYear()} Neo Agency — Ruang Kolaborasi HR &amp; Konsultasi Kesehatan Korporat
        </footer>
      </div>
    );
  }

  // ==========================================
  // RENDER 2: HR PORTAL DASHBOARD
  // ==========================================
  return (
    <div className="salleist-shell">
      {/* Left Sidebar */}
      <aside className={`salleist-sidebar ${sidebarOpen ? "is-open" : ""}`} aria-label="Navigasi Ruang HR">
        <div className="salleist-sidebar-head">
          <Link href="/portal/hr" className="salleist-brand">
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

        <nav className="salleist-nav-group" aria-label="Menu Ruang HR">
          <button
            type="button"
            className={`salleist-nav-item ${activeNav === "OVERVIEW" ? "is-active" : ""}`}
            onClick={() => {
              setActiveNav("OVERVIEW");
              setPageBanner(null);
              setSidebarOpen(false);
            }}
          >
            <span className="salleist-nav-item-left">
              <LayoutGrid size={18} />
              <span>Ringkasan &amp; Konsultasi</span>
            </span>
            <span className="salleist-nav-badge">{orgConsultations.length}</span>
          </button>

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
              <span>Program Kesehatan</span>
            </span>
            <span className="salleist-nav-badge">{orgPrograms.length}</span>
          </button>

          <button
            type="button"
            className={`salleist-nav-item ${activeNav === "MEMBERS" ? "is-active" : ""}`}
            onClick={() => {
              setActiveNav("MEMBERS");
              setPageBanner(null);
              setSidebarOpen(false);
            }}
          >
            <span className="salleist-nav-item-left">
              <Users size={18} />
              <span>Akun Perusahaan</span>
            </span>
            <span className="salleist-nav-badge">{orgMembers.length}</span>
          </button>

          <span className="salleist-nav-section-label">Pintasan Portal</span>

          <Link href="/portal" className="salleist-nav-item">
            <span className="salleist-nav-item-left">
              <Layers size={18} />
              <span>Beranda Akses Portal</span>
            </span>
          </Link>

          <Link href="/layanan" className="salleist-nav-item">
            <span className="salleist-nav-item-left">
              <FileText size={18} />
              <span>Skema Layanan Publik</span>
            </span>
          </Link>

          <Link href="/faq" className="salleist-nav-item">
            <span className="salleist-nav-item-left">
              <HelpCircle size={18} />
              <span>FAQ Konsultasi</span>
            </span>
          </Link>
        </nav>

        <div className="salleist-sidebar-card">
          <div className="salleist-dark-promo">
            <div className="salleist-dark-promo-icon" aria-hidden="true">
              <Building2 size={17} />
            </div>
            <h3>{activeOrganization?.name ?? activeHrUser.organizationName}</h3>
            <p>
              Organisasi Klien Terverifikasi ({activeOrganization?.code ?? "CORP"}) • Estimasi{" "}
              {activeOrganization?.employeeEstimate ?? "Peserta Aktif"}.
            </p>
            <button
              type="button"
              className="salleist-dark-promo-btn"
              onClick={() => {
                setActiveNav("OVERVIEW");
                setShowRequestForm(true);
              }}
            >
              Ajukan Konsultasi Baru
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
                    ? "Cari judul panduan program kesehatan perusahaan..."
                    : activeNav === "MEMBERS"
                      ? "Cari nama atau email akun perusahaan..."
                      : "Cari nomor referensi atau subjek konsultasi perusahaan..."
                }
                aria-label="Pencarian data HR"
              />
            </div>
          </div>

          <div className="salleist-topbar-right">
            <div className="salleist-profile-pill">
              <div className="salleist-avatar" aria-hidden="true">
                {activeHrUser.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)}
              </div>
              <div className="salleist-profile-meta">
                <strong>{activeHrUser.name}</strong>
                <small>
                  {activeHrUser.title} • {activeOrganization?.code ?? "HR"}
                </small>
              </div>
            </div>

            <button
              type="button"
              className="salleist-logout-btn"
              onClick={handleLogout}
              title="Keluar dari sesi HR"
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
            VIEW 1: RINGKASAN & KONSULTASI ORGANISASI
           ========================================================= */}
        {activeNav === "OVERVIEW" && (
          <>
            <section className="salleist-greeting-row" aria-label="Header Ruang HR">
              <div className="salleist-greeting">
                <h1>Ruang HR — {activeOrganization?.name}</h1>
                <p>
                  Pantau progres telaah konsultasi manfaat kesehatan perusahaan Anda dan ajukan diskusi baru
                  bersama tim konsultan Neo Agency
                </p>
              </div>
              <button
                type="button"
                className="salleist-btn is-primary"
                onClick={() => setShowRequestForm((prev) => !prev)}
              >
                <Plus size={15} />{" "}
                {showRequestForm ? "Tutup Formulir" : "Ajukan Konsultasi Perusahaan"}
              </button>
            </section>

            {/* 3 KPI Cards */}
            <section className="salleist-kpi-grid" aria-label="Metrik Organisasi">
              <article className="salleist-kpi-card is-dark">
                <div className="salleist-kpi-top">
                  <span className="salleist-kpi-label">Status Kemitraan Organisasi</span>
                  <div className="salleist-kpi-icon" aria-hidden="true">
                    <ShieldCheck size={18} />
                  </div>
                </div>
                <div className="salleist-kpi-value">Terverifikasi</div>
                <div className="salleist-kpi-foot">
                  <span className="salleist-trend-pos">{activeOrganization?.code}</span>
                  <span>• {activeOrganization?.employeeEstimate ?? "Peserta Korporat"}</span>
                </div>
              </article>

              <article className="salleist-kpi-card">
                <div className="salleist-kpi-top">
                  <span className="salleist-kpi-label">Permintaan Konsultasi Organisasi</span>
                  <div className="salleist-kpi-icon" aria-hidden="true">
                    <Inbox size={18} />
                  </div>
                </div>
                <div className="salleist-kpi-value">{orgConsultations.length} Pengajuan</div>
                <div className="salleist-kpi-foot">
                  <span className="salleist-trend-pos">
                    {
                      orgConsultations.filter(
                        (c) => c.status === "IN_FOLLOW_UP" || c.status === "ASSIGNED",
                      ).length
                    }{" "}
                    Aktif
                  </span>
                  <span>dalam pendampingan konsultan</span>
                </div>
              </article>

              <article className="salleist-kpi-card">
                <div className="salleist-kpi-top">
                  <span className="salleist-kpi-label">Modul Program Kesehatan Tersedia</span>
                  <div className="salleist-kpi-icon" aria-hidden="true">
                    <BookOpen size={18} />
                  </div>
                </div>
                <div className="salleist-kpi-value">{orgPrograms.length} Panduan</div>
                <div className="salleist-kpi-foot">
                  <span className="salleist-trend-pos">
                    {orgPrograms.filter((p) => p.audienceScope === "HR_AND_EMPLOYEE").length} Terbuka Peserta
                  </span>
                  <span>
                    &amp; {orgPrograms.filter((p) => p.audienceScope === "HR_ONLY").length} Khusus HR
                  </span>
                </div>
              </article>
            </section>

            {/* Form: Ajukan Konsultasi Perusahaan Baru */}
            {showRequestForm && (
              <section
                className="salleist-card"
                style={{ marginBottom: "20px" }}
                aria-labelledby="hr-req-form-title"
              >
                <div className="salleist-card-header">
                  <div>
                    <h2 id="hr-req-form-title" className="salleist-card-title">
                      Pengajuan Konsultasi Manfaat Korporat Baru
                    </h2>
                    <p className="salleist-card-subtitle">
                      Pengajuan ini otomatis dikaitkan dengan profil resmi{" "}
                      <strong>{activeOrganization?.name}</strong> dan diteruskan ke antrean konsultan
                    </p>
                  </div>
                </div>

                <form onSubmit={handleCreateHrConsultation}>
                  <div className="salleist-form-row">
                    <div className="salleist-field">
                      <label htmlFor="hr-req-service">Skema Layanan Konsultasi *</label>
                      <select
                        id="hr-req-service"
                        value={reqServiceId}
                        onChange={(e) => setReqServiceId(e.target.value)}
                      >
                        {services.map((srv) => (
                          <option key={srv.id} value={srv.id}>
                            {srv.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="salleist-field">
                      <label htmlFor="hr-req-phone">Nomor Telepon / WhatsApp Koordinasi</label>
                      <input
                        id="hr-req-phone"
                        value={reqPhone}
                        onChange={(e) => setReqPhone(e.target.value)}
                        placeholder="Contoh: 0812-8840-1120"
                      />
                    </div>
                  </div>

                  <div className="salleist-field">
                    <label htmlFor="hr-req-subject">Subjek Kebutuhan Konsultasi *</label>
                    <input
                      id="hr-req-subject"
                      value={reqSubject}
                      onChange={(e) => setReqSubject(e.target.value)}
                      placeholder="Contoh: Penyesuaian manfaat rawat jalan & gigi untuk 35 karyawan divisi baru"
                      required
                    />
                  </div>

                  <div className="salleist-field">
                    <label htmlFor="hr-req-msg">Rincian Parameter &amp; Kebutuhan Perusahaan *</label>
                    <textarea
                      id="hr-req-msg"
                      value={reqMessage}
                      onChange={(e) => setReqMessage(e.target.value)}
                      placeholder="Tuliskan jumlah calon peserta, gambaran kelas manfaat yang diharapkan, atau agenda diskusi yang ingin dijadwalkan bersama konsultan..."
                      required
                    />
                  </div>

                  <div className="salleist-btn-group">
                    <button type="submit" className="salleist-btn is-primary">
                      Kirim Pengajuan Konsultasi
                    </button>
                    <button
                      type="button"
                      className="salleist-btn"
                      onClick={() => setShowRequestForm(false)}
                    >
                      Batal
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* Table: Daftar Permintaan Konsultasi Organisasi */}
            <section className="salleist-card" aria-labelledby="hr-table-heading">
              <div className="salleist-card-header">
                <div>
                  <h2 id="hr-table-heading" className="salleist-card-title">
                    Daftar Permintaan Konsultasi {activeOrganization?.name}
                  </h2>
                  <p className="salleist-card-subtitle">
                    Klik pada baris permintaan untuk melihat progres tahapan dan ringkasan tindak lanjut resmi
                    dari konsultan pendamping
                  </p>
                </div>
              </div>

              <div className="salleist-table-wrap">
                <table className="salleist-table salleist-table-top-align">
                  <thead>
                    <tr>
                      <th>No. Referensi</th>
                      <th>Skema Layanan &amp; Subjek Kebutuhan</th>
                      <th>Ringkasan Tindak Lanjut Konsultan</th>
                      <th>Konsultan Pendamping</th>
                      <th>Status</th>
                      <th>Rincian</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orgConsultations.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: "center", padding: "32px", color: "#6b7280" }}>
                          Belum ada permintaan konsultasi yang tercatat untuk organisasi ini.
                        </td>
                      </tr>
                    ) : (
                      orgConsultations.map((req) => (
                        <tr key={req.id} onClick={() => setSelectedRequestId(req.id)}>
                          <td style={{ whiteSpace: "nowrap" }}>
                            <span className="salleist-ref-id">#{req.id}</span>
                            <span className="salleist-cell-secondary">
                              {formatShortDate(req.createdAt)}
                            </span>
                          </td>
                          <td className="salleist-content-cell">
                            <div className="salleist-content-meta-row">
                              <span className="salleist-category-badge">{req.serviceName}</span>
                            </div>
                            <strong className="salleist-content-title">{req.subject}</strong>
                            <p className="salleist-content-summary">{req.message}</p>
                          </td>
                          <td style={{ maxWidth: "320px" }}>
                            <span className="salleist-content-summary">
                              {req.sharedSummary ??
                                "Tim konsultan Neo Agency sedang meninjau parameter awal pengajuan Anda."}
                            </span>
                          </td>
                          <td style={{ whiteSpace: "nowrap" }}>
                            <span className="salleist-cell-primary">
                              {req.assignedTo ?? "Menunggu Penugasan"}
                            </span>
                            <span className="salleist-cell-secondary">Konsultan Korporat</span>
                          </td>
                          <td style={{ whiteSpace: "nowrap" }}>
                            <span className={`salleist-status-pill salleist-status-pill-${req.status}`}>
                              <span className="salleist-status-dot" aria-hidden="true" />
                              {statusLabels[req.status]}
                            </span>
                          </td>
                          <td className="salleist-action-cell">
                            <button
                              type="button"
                              className="salleist-btn-sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedRequestId(req.id);
                              }}
                            >
                              Lihat Progres
                            </button>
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
            VIEW 2: PROGRAM KESEHATAN PERUSAHAAN
           ========================================================= */}
        {activeNav === "PROGRAMS" && (
          <>
            <section className="salleist-greeting-row" aria-label="Header Program Kesehatan HR">
              <div className="salleist-greeting">
                <h1>Informasi &amp; Panduan Program Kesehatan</h1>
                <p>
                  Daftar modul literasi manfaat dan pedoman tata kelola yang diterbitkan untuk{" "}
                  <strong>{activeOrganization?.name}</strong>
                </p>
              </div>
            </section>

            <section className="salleist-card" aria-labelledby="hr-prog-heading">
              <div className="salleist-card-header">
                <div>
                  <h2 id="hr-prog-heading" className="salleist-card-title">
                    Modul Panduan Aktif ({orgPrograms.length})
                  </h2>
                  <p className="salleist-card-subtitle">
                    Materi berlabel &ldquo;HR &amp; Karyawan Peserta&rdquo; juga dapat diakses langsung oleh
                    karyawan perusahaan Anda pada Ruang Peserta
                  </p>
                </div>
              </div>

              <div className="salleist-table-wrap">
                <table className="salleist-table salleist-table-top-align">
                  <thead>
                    <tr>
                      <th>Judul &amp; Ringkasan Panduan</th>
                      <th>Cakupan Akses di Perusahaan</th>
                      <th>Pembaruan Terakhir</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orgPrograms.length === 0 ? (
                      <tr>
                        <td colSpan={3} style={{ textAlign: "center", padding: "32px", color: "#6b7280" }}>
                          Belum ada materi program kesehatan yang diterbitkan untuk organisasi Anda.
                        </td>
                      </tr>
                    ) : (
                      orgPrograms.map((prg) => (
                        <tr key={prg.id} style={{ cursor: "default" }}>
                          <td className="salleist-content-cell" style={{ maxWidth: "560px" }}>
                            <div className="salleist-content-meta-row">
                              <span className="salleist-category-badge">
                                <BookOpen size={11} />
                                {prg.category}
                              </span>
                              <span className="salleist-code-tag">#{prg.id}</span>
                            </div>
                            <strong className="salleist-content-title">{prg.title}</strong>
                            <p className="salleist-content-summary">{prg.summary}</p>
                            {prg.highlights && prg.highlights.length > 0 && (
                              <div className="salleist-highlights-box">
                                <span className="salleist-highlights-label">
                                  Poin Utama Panduan ({prg.highlights.length})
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
                            <span
                              className={`salleist-audience-pill salleist-audience-pill-${prg.audienceScope}`}
                            >
                              {programAudienceLabels[prg.audienceScope]}
                            </span>
                            <span className="salleist-cell-secondary" style={{ marginTop: "5px" }}>
                              {prg.audienceScope === "HR_AND_EMPLOYEE"
                                ? "Tampil di Portal HR & Portal Peserta"
                                : "Eksklusif untuk Manajemen HR"}
                            </span>
                          </td>
                          <td style={{ whiteSpace: "nowrap" }}>
                            <span className="salleist-status-pill salleist-status-pill-PUBLISHED">
                              <span className="salleist-status-dot" aria-hidden="true" />
                              Terbit Aktif
                            </span>
                            <span className="salleist-cell-secondary" style={{ marginTop: "5px" }}>
                              {formatShortDate(prg.updatedAt)}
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
            VIEW 3: DAFTAR AKUN PERUSAHAAN
           ========================================================= */}
        {activeNav === "MEMBERS" && (
          <>
            <section className="salleist-greeting-row" aria-label="Header Akun Perusahaan">
              <div className="salleist-greeting">
                <h1>Daftar Perwakilan HR &amp; Karyawan Peserta</h1>
                <p>
                  Akun pengguna yang terdaftar di bawah naungan{" "}
                  <strong>{activeOrganization?.name}</strong>
                </p>
              </div>
            </section>

            <section className="salleist-card" aria-labelledby="hr-members-heading">
              <div className="salleist-card-header">
                <div>
                  <h2 id="hr-members-heading" className="salleist-card-title">
                    Direktori Akses Portal Perusahaan ({orgMembers.length} Akun)
                  </h2>
                  <p className="salleist-card-subtitle">
                    Penambahan atau penonaktifan akses akun dikoordinasikan bersama Lead Consultant Neo Agency
                  </p>
                </div>
              </div>

              <div className="salleist-table-wrap">
                <table className="salleist-table">
                  <thead>
                    <tr>
                      <th>Nama &amp; Jabatan</th>
                      <th>Email Korporat</th>
                      <th>Peran Akses</th>
                      <th>Status Akun</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orgMembers.map((acc) => (
                      <tr key={acc.id} style={{ cursor: "default" }}>
                        <td>
                          <span className="salleist-cell-primary">{acc.name}</span>
                          <span className="salleist-cell-secondary">{acc.title}</span>
                        </td>
                        <td>
                          <span className="salleist-cell-primary">{acc.email}</span>
                        </td>
                        <td>
                          <span className={`salleist-role-pill salleist-role-pill-${acc.role}`}>
                            {roleDisplayLabels[acc.role]}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`salleist-status-pill salleist-status-pill-${acc.accountStatus}`}
                          >
                            <span className="salleist-status-dot" aria-hidden="true" />
                            {accountStatusLabels[acc.accountStatus]}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Slide-Over Drawer for HR Request Progress (Read-Only, Shared Notes Only) */}
      {selectedRequest && (
        <div
          className="salleist-drawer-backdrop"
          onClick={() => setSelectedRequestId(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="hr-drawer-title"
        >
          <div className="salleist-drawer" onClick={(e) => e.stopPropagation()}>
            <header className="salleist-drawer-header">
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                  <span className="salleist-ref-id">#{selectedRequest.id}</span>
                  <span className={`salleist-status-pill salleist-status-pill-${selectedRequest.status}`}>
                    <span className="salleist-status-dot" aria-hidden="true" />
                    {statusLabels[selectedRequest.status]}
                  </span>
                </div>
                <h2 id="hr-drawer-title">{selectedRequest.subject}</h2>
                <p>
                  {selectedRequest.companyName} • Diajukan oleh {selectedRequest.requesterName}
                </p>
              </div>
              <button
                type="button"
                className="salleist-drawer-close"
                onClick={() => setSelectedRequestId(null)}
                aria-label="Tutup panel"
              >
                <X size={18} />
              </button>
            </header>

            <div className="salleist-drawer-body">
              <div className="salleist-section-box">
                <h3>Ringkasan Tindak Lanjut Konsultan</h3>
                <p>Perkembangan terbaru yang dibagikan oleh tim konsultan Neo Agency untuk HR perusahaan.</p>
                <div className="salleist-message-box">
                  {selectedRequest.sharedSummary ??
                    "Pengajuan Anda sedang dalam peninjauan konsultan. Ringkasan perkembangan akan diperbarui pada bagian ini."}
                </div>

                <div className="salleist-meta-grid" style={{ marginTop: "14px" }}>
                  <div className="salleist-meta-item">
                    <span>Skema Layanan</span>
                    <strong>{selectedRequest.serviceName}</strong>
                  </div>
                  <div className="salleist-meta-item">
                    <span>Konsultan Pendamping (PIC)</span>
                    <strong>{selectedRequest.assignedTo ?? "Menunggu Penugasan"}</strong>
                  </div>
                </div>
              </div>

              <div className="salleist-section-box">
                <h3>Catatan Perkembangan Bersama</h3>
                <p>Riwayat komunikasi dan tindak lanjut yang dibagikan kepada perwakilan HR perusahaan.</p>
                <ul className="salleist-timeline-list">
                  {selectedRequest.followUps.filter((f) => f.visibility === "SHARED").length === 0 ? (
                    <li className="salleist-timeline-item" style={{ color: "#6b7280" }}>
                      Belum ada catatan tindak lanjut tambahan yang dibagikan.
                    </li>
                  ) : (
                    selectedRequest.followUps
                      .filter((f) => f.visibility === "SHARED")
                      .map((fup) => (
                        <li key={fup.id} className="salleist-timeline-item">
                          <div className="salleist-timeline-top">
                            <strong>
                              {fup.actorName} <small>({fup.actorRole})</small>
                            </strong>
                            <span className="salleist-visibility-tag salleist-visibility-SHARED">
                              Resmi Konsultan
                            </span>
                          </div>
                          <div style={{ color: "#1f2937", lineHeight: 1.55, marginTop: "4px" }}>
                            {fup.note}
                          </div>
                          <div style={{ color: "#6b7280", fontSize: "11px", marginTop: "5px" }}>
                            {formatFullDate(fup.createdAt)}
                          </div>
                        </li>
                      ))
                  )}
                </ul>
              </div>

              <div className="salleist-section-box">
                <h3>Riwayat Tahapan Status</h3>
                <p>Jejak waktu pembaruan status penanganan pengajuan konsultasi organisasi.</p>
                <ul className="salleist-timeline-list">
                  {selectedRequest.statusHistory
                    .slice()
                    .reverse()
                    .map((sh) => (
                      <li key={sh.id} className="salleist-timeline-item">
                        <div className="salleist-timeline-top">
                          <strong>
                            {sh.oldStatus ? `${statusLabels[sh.oldStatus]} → ` : ""}
                            {statusLabels[sh.newStatus]}
                          </strong>
                          <span style={{ fontSize: "11px", color: "#6b7280" }}>
                            {formatFullDate(sh.changedAt)}
                          </span>
                        </div>
                        <div style={{ color: "#374151", marginTop: "3px" }}>{sh.reason}</div>
                      </li>
                    ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
