"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ArrowLeft, Home, LayoutDashboard, Menu, X } from "lucide-react";
import type { PortalRole } from "@/lib/neo-prototype";

const roleMeta: Record<PortalRole, { label: string; subtitle: string; modules: string[] }> = {
  ADMIN: {
    label: "Admin Neo Agency",
    subtitle: "Pengelolaan layanan konsultasi",
    modules: ["Permintaan", "Konten & layanan", "Organisasi & akun", "Informasi program", "Log audit"],
  },
  HR_PIC: {
    label: "HR / PIC Perusahaan",
    subtitle: "Ruang kerja organisasi",
    modules: ["Kebutuhan organisasi", "Tindak lanjut bersama", "Informasi program"],
  },
  EMPLOYEE: {
    label: "Karyawan",
    subtitle: "Informasi program organisasi",
    modules: ["Program saya", "Pertanyaan program"],
  },
};

export function PortalShell({
  role,
  title,
  description,
  children,
}: {
  role: PortalRole;
  title: string;
  description: string;
  children: ReactNode;
}) {
  const [navigationOpen, setNavigationOpen] = useState(false);
  const meta = roleMeta[role];

  return (
    <div className="neo-app">
      <a className="neo-skip-link" href="#neo-main">Lewati navigasi</a>
      {navigationOpen && (
        <button
          className="neo-nav-backdrop"
          type="button"
          aria-label="Tutup navigasi"
          onClick={() => setNavigationOpen(false)}
        />
      )}
      <aside className={"neo-sidebar" + (navigationOpen ? " is-open" : "")} aria-label="Navigasi portal">
        <div className="neo-sidebar-top">
          <Link className="neo-brand" href="/" onClick={() => setNavigationOpen(false)}>
            <span className="neo-brand-mark" aria-hidden="true">N</span>
            <span><strong>Neo Agency</strong><small>Ruang konsultasi</small></span>
          </Link>
          <button className="neo-sidebar-close" type="button" aria-label="Tutup navigasi" onClick={() => setNavigationOpen(false)}>
            <X size={20} />
          </button>
        </div>
        <div className="neo-role-card">
          <span>AREA PROTOTIPE</span>
          <strong>{meta.label}</strong>
          <small>{meta.subtitle}</small>
        </div>
        <nav className="neo-primary-nav" aria-label="Navigasi utama portal">
          <Link className="is-current" aria-current="page" href={role === "ADMIN" ? "/portal/admin" : role === "HR_PIC" ? "/portal/hr" : "/portal/peserta"} onClick={() => setNavigationOpen(false)}>
            <LayoutDashboard size={18} aria-hidden="true" /> Ringkasan
          </Link>
          <Link href="/portal" onClick={() => setNavigationOpen(false)}>
            <ArrowLeft size={18} aria-hidden="true" /> Pilih peran
          </Link>
          <Link href="/" onClick={() => setNavigationOpen(false)}>
            <Home size={18} aria-hidden="true" /> Situs publik
          </Link>
        </nav>
        <div className="neo-module-list">
          <span>MODUL DALAM RANCANGAN</span>
          {meta.modules.map((module) => <p key={module}>{module}</p>)}
        </div>
        <p className="neo-sidebar-foot">Data simulasi akademik. Akses peran dan organisasi belum diverifikasi oleh server.</p>
      </aside>

      <div className="neo-app-main">
        <header className="neo-app-topbar">
          <button className="neo-menu-button" type="button" aria-label="Buka navigasi" aria-expanded={navigationOpen} onClick={() => setNavigationOpen(true)}>
            <Menu size={21} />
          </button>
          <span>NEO AGENCY / {meta.label.toUpperCase()}</span>
          <Link href="/portal">Ganti peran <span aria-hidden="true">↗</span></Link>
        </header>
        <main id="neo-main" className="neo-app-content">
          <div className="neo-page-heading">
            <div>
              <p className="neo-eyebrow">PROTOTIPE LAYANAN KONSULTASI</p>
              <h1>{title}</h1>
              <p>{description}</p>
            </div>
            <span className="neo-prototype-tag">Simulasi frontend</span>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
