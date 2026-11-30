"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardList,
  Database,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Filter,
  HelpCircle,
  Inbox,
  Layers,
  LayoutGrid,
  Lock,
  LogOut,
  Menu,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Search,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  accountStatusLabels,
  adminConsultants,
  demoConsultations,
  demoFaqs,
  demoOrganizations,
  demoPrograms,
  demoServices,
  demoUserAccounts,
  orgVerificationLabels,
  programAudienceLabels,
  publicationStatusLabels,
  reviewFlagLabels,
  roleDisplayLabels,
  statusLabels,
  type AccountStatus,
  type AdminConsultant,
  type ConsultationStatus,
  type DemoConsultation,
  type DemoFaqItem,
  type DemoOrganization,
  type DemoProgramInfo,
  type DemoService,
  type FollowUpRecord,
  type OrganizationVerificationStatus,
  type PortalRole,
  type PortalUserAccount,
  type ProgramAudienceScope,
  type PublicationStatus,
  type RequestAssignmentRecord,
  type StatusHistoryRecord,
  type VisibilityScope,
} from "@/lib/neo-prototype";
import {
  getAdminAccounts,
  getAdminConsultations,
  getAdminFaqs,
  getAdminOrganizations,
  getAdminPrograms,
  getAdminServices,
  saveAdminAccounts,
  saveAdminConsultations,
  saveAdminFaqs,
  saveAdminOrganizations,
  saveAdminPrograms,
  saveAdminServices,
} from "@/lib/public-prototype";
import "../portal-dashboard.css";

const ADMIN_SESSION_KEY = "neo-agency-admin-session-v6";
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 2 * 60 * 1000;

type SidebarSection =
  | "OVERVIEW"
  | "QUEUE"
  | "DUPLICATES"
  | "ORGANIZATIONS"
  | "ACCOUNTS"
  | "PROGRAMS"
  | "SERVICES";
type DrawerTab = "DETAIL" | "ASSIGN_STATUS" | "FOLLOW_UP" | "ORG_ACCESS";

const CHART_MONTHS = [
  { month: "Jun", label: "Juni 2026", incoming: 10, completed: 8 },
  { month: "Jul", label: "Juli 2026", incoming: 16, completed: 12 },
  { month: "Agu", label: "Agustus 2026", incoming: 12, completed: 14 },
  { month: "Sep", label: "September 2026", incoming: 15, completed: 16 },
  { month: "Okt", label: "Oktober 2026", incoming: 18, completed: 15 },
  { month: "Nov", label: "November 2026", incoming: 14, completed: 18 },
  { month: "Des", label: "Desember 2026", incoming: 17, completed: 22 },
];

const Y_AXIS_TICKS = [25, 20, 15, 10, 5, 0];

function valueToY(val: number): number {
  return 180 - (val / 25) * 150;
}

function buildCatmullRomPath(points: { x: number; y: number }[]): {
  linePath: string;
  areaPath: string;
} {
  if (points.length === 0) return { linePath: "", areaPath: "" };
  if (points.length === 1) {
    const p = points[0];
    return { linePath: `M ${p.x} ${p.y}`, areaPath: `M ${p.x} ${p.y} L ${p.x} 180 Z` };
  }

  const tension = 0.18;
  let d = `M ${points[0].x} ${points[0].y}`;

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? 0 : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];

    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = p1.y + (p2.y - p0.y) * tension;
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = p2.y - (p3.y - p1.y) * tension;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  const first = points[0];
  const last = points[points.length - 1];
  const areaPath = `${d} L ${last.x.toFixed(1)} 180 L ${first.x.toFixed(1)} 180 Z`;

  return { linePath: d, areaPath };
}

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

export default function AdminPortalPage() {
  // Authentication / Login session state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState<number | null>(null);

  // Core data states (Persisted in sessionStorage)
  const [consultations, setConsultations] = useState<DemoConsultation[]>(demoConsultations);
  const [organizations, setOrganizations] = useState<DemoOrganization[]>(demoOrganizations);
  const [accounts, setAccounts] = useState<PortalUserAccount[]>(demoUserAccounts);
  const [programs, setPrograms] = useState<DemoProgramInfo[]>(demoPrograms);
  const [services, setServices] = useState<DemoService[]>(demoServices);
  const [faqs, setFaqs] = useState<DemoFaqItem[]>(demoFaqs);

  const [activeAdmin, setActiveAdmin] = useState<AdminConsultant>(adminConsultants[0]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<SidebarSection>("OVERVIEW");
  const [pageBanner, setPageBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Search & Filter states (Queue)
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ConsultationStatus | "ALL">("ALL");
  const [duplicateOnly, setDuplicateOnly] = useState(false);
  const [assigneeFilter, setAssigneeFilter] = useState<string>("ALL");

  // Tahap 2A: Organization Management states
  const [orgFilter, setOrgFilter] = useState<OrganizationVerificationStatus | "ALL">("ALL");
  const [showAddOrgForm, setShowAddOrgForm] = useState(false);
  const [newOrgName, setNewOrgName] = useState("");
  const [newOrgCode, setNewOrgCode] = useState("");
  const [newOrgDomain, setNewOrgDomain] = useState("");
  const [newOrgContactName, setNewOrgContactName] = useState("");
  const [newOrgContactEmail, setNewOrgContactEmail] = useState("");
  const [newOrgEmployeeEst, setNewOrgEmployeeEst] = useState("");
  const [newOrgStatus, setNewOrgStatus] = useState<OrganizationVerificationStatus>("UNVERIFIED");

  // Tahap 2B: Account & Role Management states
  const [roleFilter, setRoleFilter] = useState<PortalRole | "ALL">("ALL");
  const [showAddAccountForm, setShowAddAccountForm] = useState(false);
  const [newAccName, setNewAccName] = useState("");
  const [newAccEmail, setNewAccEmail] = useState("");
  const [newAccPassword, setNewAccPassword] = useState("");
  const [showNewAccPassword, setShowNewAccPassword] = useState(false);
  const [newAccRole, setNewAccRole] = useState<PortalRole>("HR_PIC");
  const [newAccTitle, setNewAccTitle] = useState("");
  const [newAccOrgId, setNewAccOrgId] = useState("ORG-DEMO-A");

  // Tahap 3: Program Kesehatan Management states
  const [progStatusFilter, setProgStatusFilter] = useState<PublicationStatus | "ALL">("ALL");
  const [progAudienceFilter, setProgAudienceFilter] = useState<ProgramAudienceScope | "ALL">("ALL");
  const [showProgramForm, setShowProgramForm] = useState(false);
  const [editingProgramId, setEditingProgramId] = useState<string | null>(null);
  const [progTitle, setProgTitle] = useState("");
  const [progCategory, setProgCategory] = useState("Panduan Kepesertaan & Cashless");
  const [progAudience, setProgAudience] = useState<ProgramAudienceScope>("HR_AND_EMPLOYEE");
  const [progSummary, setProgSummary] = useState("");
  const [progHighlightsText, setProgHighlightsText] = useState("");
  const [progOrgIds, setProgOrgIds] = useState<string[]>(["ORG-DEMO-A", "ORG-DEMO-C"]);
  const [progPubStatus, setProgPubStatus] = useState<PublicationStatus>("PUBLISHED");

  // Tahap 4: Katalog Layanan & FAQ Management states
  const [catalogTab, setCatalogTab] = useState<"SERVICES" | "FAQS">("SERVICES");
  const [srvStatusFilter, setSrvStatusFilter] = useState<PublicationStatus | "ALL">("ALL");
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [srvName, setSrvName] = useState("");
  const [srvCategory, setSrvCategory] = useState("Skema Kustom Korporat");
  const [srvTargetSegment, setSrvTargetSegment] = useState("");
  const [srvSummary, setSrvSummary] = useState("");
  const [srvPubStatus, setSrvPubStatus] = useState<PublicationStatus>("PUBLISHED");

  const [showFaqForm, setShowFaqForm] = useState(false);
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [faqCategory, setFaqCategory] = useState("Skema Program");
  const [faqQuestion, setFaqQuestion] = useState("");
  const [faqAnswer, setFaqAnswer] = useState("");
  const [faqPubStatus, setFaqPubStatus] = useState<PublicationStatus>("PUBLISHED");

  // Chart interactive state
  const [selectedMonthIdx, setSelectedMonthIdx] = useState(2);

  // Drawer / Detail Workspace state
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>("DETAIL");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Form states inside Drawer
  const [selectedConsultantId, setSelectedConsultantId] = useState<string>(adminConsultants[0].id);
  const [autoSetAssignedStatus, setAutoSetAssignedStatus] = useState<boolean>(true);
  const [nextStatus, setNextStatus] = useState<ConsultationStatus>("IN_REVIEW");
  const [statusReason, setStatusReason] = useState<string>("");
  const [followUpNote, setFollowUpNote] = useState<string>("");
  const [followUpVisibility, setFollowUpVisibility] = useState<VisibilityScope>("INTERNAL");
  const [selectedOrgId, setSelectedOrgId] = useState<string>("");
  const [orgVerificationNote, setOrgVerificationNote] = useState<string>("");

  // Active internal consultants list (combines default & newly added ADMIN accounts)
  const availableConsultants = useMemo<AdminConsultant[]>(() => {
    const adminAccs = accounts.filter((a) => a.role === "ADMIN" && a.accountStatus === "ACTIVE");
    if (adminAccs.length === 0) return adminConsultants;
    return adminAccs.map((a) => ({
      id: a.id,
      name: a.name,
      email: a.email,
      password: a.password,
      isLead: Boolean(a.isLead),
      title: a.title,
      specialty: "Konsultan Korporat Neo Agency",
    }));
  }, [accounts]);

  // Load persisted data and check active login session on mount
  useEffect(() => {
    const loadedConsultations = getAdminConsultations();
    const loadedOrgs = getAdminOrganizations();
    const loadedAccounts = getAdminAccounts();
    const loadedPrograms = getAdminPrograms();
    const loadedServices = getAdminServices();
    const loadedFaqs = getAdminFaqs();

    setConsultations(loadedConsultations);
    setOrganizations(loadedOrgs);
    setAccounts(loadedAccounts);
    setPrograms(loadedPrograms);
    setServices(loadedServices);
    setFaqs(loadedFaqs);

    try {
      const savedEmail = window.sessionStorage.getItem(ADMIN_SESSION_KEY);
      if (savedEmail) {
        const matchedAcc = loadedAccounts.find(
          (a) =>
            a.role === "ADMIN" &&
            a.accountStatus === "ACTIVE" &&
            a.email.toLowerCase() === savedEmail.toLowerCase(),
        );
        if (matchedAcc) {
          setActiveAdmin({
            id: matchedAcc.id,
            name: matchedAcc.name,
            email: matchedAcc.email,
            password: matchedAcc.password,
            isLead: Boolean(matchedAcc.isLead),
            title: matchedAcc.title,
            specialty: "Konsultan Korporat Neo Agency",
          });
          setIsAuthenticated(true);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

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
      (a) => a.role === "ADMIN" && a.email.toLowerCase() === cleanEmail,
    );

    if (matchedAcc && matchedAcc.accountStatus !== "ACTIVE") {
      setLoginError(
        `Akun konsultan ${matchedAcc.name} saat ini berstatus "${
          accountStatusLabels[matchedAcc.accountStatus]
        }" dan tidak dapat digunakan masuk.`,
      );
      return;
    }

    if (!matchedAcc || matchedAcc.password !== loginPassword) {
      const nextAttempts = failedAttempts + 1;
      setFailedAttempts(nextAttempts);

      if (nextAttempts >= MAX_LOGIN_ATTEMPTS) {
        const until = Date.now() + LOCKOUT_DURATION_MS;
        setLockoutUntil(until);
        setLoginError(
          "Batas 5 kali percobaan gagal telah tercapai. Akun dikunci sementara selama 2 menit demi keamanan.",
        );
      } else {
        setLoginError(
          `Kombinasi email dan kata sandi tidak sesuai. Sisa percobaan: ${
            MAX_LOGIN_ATTEMPTS - nextAttempts
          } kali.`,
        );
      }
      return;
    }

    setFailedAttempts(0);
    setLockoutUntil(null);
    setActiveAdmin({
      id: matchedAcc.id,
      name: matchedAcc.name,
      email: matchedAcc.email,
      password: matchedAcc.password,
      isLead: Boolean(matchedAcc.isLead),
      title: matchedAcc.title,
      specialty: "Konsultan Korporat Neo Agency",
    });
    setIsAuthenticated(true);
    setLoginPassword("");
    setShowPassword(false);
    try {
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, matchedAcc.email);
    } catch {
      // ignore
    }
  }

  function handleLogout() {
    setIsAuthenticated(false);
    setSelectedRequestId(null);
    setLoginPassword("");
    setShowPassword(false);
    try {
      window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // ignore
    }
  }

  const selectedRequest = useMemo(
    () => consultations.find((item) => item.id === selectedRequestId) ?? null,
    [consultations, selectedRequestId],
  );

  const canModifySelectedRequest = useMemo(() => {
    if (!selectedRequest) return false;
    if (activeAdmin.isLead) return true;
    return selectedRequest.assignedTo === activeAdmin.name;
  }, [selectedRequest, activeAdmin]);

  const duplicateReferenceRequest = useMemo(() => {
    if (!selectedRequest?.duplicateOfRequestId) return null;
    return (
      consultations.find(
        (item) => item.id.toUpperCase() === selectedRequest.duplicateOfRequestId?.toUpperCase(),
      ) ?? null
    );
  }, [consultations, selectedRequest]);

  function openRequestDrawer(req: DemoConsultation, initialTab: DrawerTab = "DETAIL") {
    setSelectedRequestId(req.id);
    setDrawerTab(initialTab);
    setFeedback(null);

    const activeAssignment = req.assignments.find((a) => a.assignmentStatus === "ACTIVE");
    const matchedConsultant = availableConsultants.find(
      (c) => c.id === activeAssignment?.assignedToId || c.name === req.assignedTo,
    );
    setSelectedConsultantId(matchedConsultant?.id ?? availableConsultants[0]?.id ?? "");
    setNextStatus(req.status);
    setStatusReason("");
    setFollowUpNote("");
    setFollowUpVisibility("INTERNAL");
    setSelectedOrgId(req.organizationId ?? req.orgAccess?.organizationId ?? organizations[0]?.id ?? "");
    setOrgVerificationNote(
      req.orgAccess?.verificationNote ??
        `Domain email ${req.requesterEmail.split("@")[1] || "perusahaan"} telah diperiksa dan sesuai dengan identitas PIC organisasi terverifikasi.`,
    );
  }

  function updateConsultationList(updated: DemoConsultation[]) {
    setConsultations(updated);
    saveAdminConsultations(updated);
  }

  function updateOrganizationList(updated: DemoOrganization[]) {
    setOrganizations(updated);
    saveAdminOrganizations(updated);
  }

  function updateAccountList(updated: PortalUserAccount[]) {
    setAccounts(updated);
    saveAdminAccounts(updated);
  }

  function updateProgramList(updated: DemoProgramInfo[]) {
    setPrograms(updated);
    saveAdminPrograms(updated);
  }

  function updateServiceList(updated: DemoService[]) {
    setServices(updated);
    saveAdminServices(updated);
  }

  function updateFaqList(updated: DemoFaqItem[]) {
    setFaqs(updated);
    saveAdminFaqs(updated);
  }

  const filteredConsultations = useMemo(() => {
    return consultations.filter((item) => {
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (duplicateOnly && item.reviewFlag !== "POSSIBLE_DUPLICATE") return false;
      if (assigneeFilter !== "ALL") {
        if (assigneeFilter === "UNASSIGNED" && item.assignedTo !== null) return false;
        if (assigneeFilter !== "UNASSIGNED" && item.assignedTo !== assigneeFilter) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = [
          item.id,
          item.requesterName,
          item.requesterEmail,
          item.companyName,
          item.subject,
          item.serviceName,
          item.assignedTo ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [consultations, statusFilter, duplicateOnly, assigneeFilter, searchQuery]);

  const filteredOrganizations = useMemo(() => {
    return organizations.filter((org) => {
      if (orgFilter !== "ALL" && org.verificationStatus !== orgFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = [org.name, org.code, org.domain ?? "", org.contactName, org.contactEmail ?? ""]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [organizations, orgFilter, searchQuery]);

  const filteredAccounts = useMemo(() => {
    return accounts.filter((acc) => {
      if (roleFilter !== "ALL" && acc.role !== roleFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = [acc.name, acc.email, acc.title, acc.organizationName ?? ""]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [accounts, roleFilter, searchQuery]);

  const filteredPrograms = useMemo(() => {
    return programs.filter((prg) => {
      if (progStatusFilter !== "ALL" && prg.publicationStatus !== progStatusFilter) return false;
      if (progAudienceFilter !== "ALL" && prg.audienceScope !== progAudienceFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const orgNames = prg.organizationIds
          .map((oid) => organizations.find((o) => o.id === oid)?.name ?? oid)
          .join(" ");
        const hay = [prg.title, prg.category, prg.summary, orgNames, ...(prg.highlights ?? [])]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [programs, progStatusFilter, progAudienceFilter, organizations, searchQuery]);

  const filteredServices = useMemo(() => {
    return services.filter((srv) => {
      if (srvStatusFilter !== "ALL" && srv.publicationStatus !== srvStatusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = [srv.name, srv.category ?? "", srv.summary, srv.targetSegment]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [services, srvStatusFilter, searchQuery]);

  const filteredFaqs = useMemo(() => {
    return faqs.filter((item) => {
      if (srvStatusFilter !== "ALL" && item.publicationStatus !== srvStatusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = [item.category, item.question, item.answer].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [faqs, srvStatusFilter, searchQuery]);

  // KPI metrics
  const totalRequestsCount = consultations.length;
  const needsAttentionCount = consultations.filter(
    (c) => c.status === "NEW" || c.status === "IN_REVIEW" || c.reviewFlag === "POSSIBLE_DUPLICATE",
  ).length;
  const duplicateCount = consultations.filter((c) => c.reviewFlag === "POSSIBLE_DUPLICATE").length;
  const activeOrgAccessCount = consultations.filter((c) => c.orgAccess?.accessStatus === "ACTIVE").length;

  const verifiedOrgsCount = organizations.filter((o) => o.verificationStatus === "VERIFIED").length;
  const unverifiedOrgsCount = organizations.filter((o) => o.verificationStatus === "UNVERIFIED").length;

  const publishedProgramsCount = programs.filter((p) => p.publicationStatus === "PUBLISHED").length;
  const participantProgramsCount = programs.filter(
    (p) => p.publicationStatus === "PUBLISHED" && p.audienceScope === "HR_AND_EMPLOYEE",
  ).length;
  const publishedServicesCount = services.filter((s) => s.publicationStatus === "PUBLISHED").length;
  const publishedFaqsCount = faqs.filter((f) => f.publicationStatus === "PUBLISHED").length;

  const serviceMetrics = useMemo(() => {
    return services.map((srv) => {
      const count = consultations.filter((c) => c.serviceId === srv.id || c.serviceName === srv.name).length;
      const activeCount = consultations.filter(
        (c) =>
          (c.serviceId === srv.id || c.serviceName === srv.name) &&
          c.status !== "CLOSED" &&
          c.status !== "COMPLETED",
      ).length;
      return {
        ...srv,
        count,
        activeCount,
      };
    });
  }, [consultations, services]);

  // ==========================================
  // TAHAP 2A HANDLERS: ORGANISASI KLIEN
  // ==========================================
  function handleCreateOrganization(event: FormEvent) {
    event.preventDefault();
    setPageBanner(null);

    if (!activeAdmin.isLead) {
      setPageBanner({
        type: "error",
        text: "Hanya Lead Corporate Consultant yang memiliki wewenang mendaftarkan organisasi klien baru.",
      });
      return;
    }

    const cleanName = newOrgName.trim();
    const cleanCode = newOrgCode.trim().toUpperCase();
    const cleanDomain = newOrgDomain.trim().toLowerCase().replace(/^@/, "");
    const cleanContact = newOrgContactName.trim();
    const cleanEmail = newOrgContactEmail.trim().toLowerCase();

    if (!cleanName || !cleanCode || !cleanContact) {
      setPageBanner({
        type: "error",
        text: "Nama perusahaan, kode organisasi, dan nama kontak PIC wajib diisi.",
      });
      return;
    }

    if (organizations.some((o) => o.code.toUpperCase() === cleanCode)) {
      setPageBanner({
        type: "error",
        text: `Kode organisasi "${cleanCode}" sudah terdaftar. Gunakan kode unik lainnya.`,
      });
      return;
    }

    const newOrg: DemoOrganization = {
      id: `ORG-${cleanCode}-${Date.now().toString().slice(-3)}`,
      name: cleanName,
      code: cleanCode,
      domain: cleanDomain || undefined,
      verificationStatus: newOrgStatus,
      contactName: cleanContact,
      contactEmail: cleanEmail || undefined,
      employeeEstimate: newOrgEmployeeEst.trim() || "20+ Karyawan",
    };

    const updated = [newOrg, ...organizations];
    updateOrganizationList(updated);
    setNewOrgName("");
    setNewOrgCode("");
    setNewOrgDomain("");
    setNewOrgContactName("");
    setNewOrgContactEmail("");
    setNewOrgEmployeeEst("");
    setNewOrgStatus("UNVERIFIED");
    setShowAddOrgForm(false);
    setPageBanner({
      type: "success",
      text: `Organisasi "${newOrg.name}" (${newOrg.code}) berhasil ditambahkan dengan status ${
        orgVerificationLabels[newOrg.verificationStatus]
      }.`,
    });
  }

  function handleChangeOrgVerification(
    orgId: string,
    nextVerifStatus: OrganizationVerificationStatus,
  ) {
    setPageBanner(null);
    if (!activeAdmin.isLead) {
      setPageBanner({
        type: "error",
        text: "Hanya Lead Corporate Consultant yang berwenang mengubah status verifikasi organisasi klien.",
      });
      return;
    }

    const targetOrg = organizations.find((o) => o.id === orgId);
    if (!targetOrg) return;

    const updated = organizations.map((o) =>
      o.id === orgId ? { ...o, verificationStatus: nextVerifStatus } : o,
    );
    updateOrganizationList(updated);
    setPageBanner({
      type: "success",
      text: `Status verifikasi "${targetOrg.name}" berhasil diperbarui menjadi "${orgVerificationLabels[nextVerifStatus]}".`,
    });
  }

  // ==========================================
  // TAHAP 2B HANDLERS: AKUN & PERAN PENGGUNA
  // ==========================================
  function handleCreateAccount(event: FormEvent) {
    event.preventDefault();
    setPageBanner(null);

    if (!activeAdmin.isLead) {
      setPageBanner({
        type: "error",
        text: "Hanya Lead Corporate Consultant yang memiliki wewenang membuat akun pengguna baru.",
      });
      return;
    }

    const cleanName = newAccName.trim();
    const cleanEmail = newAccEmail.trim().toLowerCase();
    const cleanPassword = newAccPassword.trim();
    const cleanTitle = newAccTitle.trim();

    if (!cleanName || !cleanEmail || cleanPassword.length < 6) {
      setPageBanner({
        type: "error",
        text: "Nama lengkap, email, dan kata sandi (minimal 6 karakter) wajib diisi.",
      });
      return;
    }

    if (accounts.some((a) => a.email.toLowerCase() === cleanEmail)) {
      setPageBanner({
        type: "error",
        text: `Alamat email "${cleanEmail}" sudah terdaftar pada sistem.`,
      });
      return;
    }

    let linkedOrg: DemoOrganization | null = null;
    let initialStatus: AccountStatus = "ACTIVE";

    if (newAccRole !== "ADMIN") {
      linkedOrg = organizations.find((o) => o.id === newAccOrgId) ?? null;
      if (!linkedOrg) {
        setPageBanner({
          type: "error",
          text: "Akun HR / PIC dan Karyawan Peserta wajib dikaitkan dengan Organisasi Klien.",
        });
        return;
      }
      // Smart Business Rule: If organization is not yet VERIFIED, account starts as INVITED
      if (linkedOrg.verificationStatus !== "VERIFIED") {
        initialStatus = "INVITED";
      }
    }

    const newAcc: PortalUserAccount = {
      id: `USR-${newAccRole.slice(0, 3)}-${Date.now().toString().slice(-4)}`,
      name: cleanName,
      email: cleanEmail,
      password: cleanPassword,
      role: newAccRole,
      title:
        cleanTitle ||
        (newAccRole === "ADMIN"
          ? "Corporate Benefit Consultant"
          : newAccRole === "HR_PIC"
            ? "HR Representative"
            : "Karyawan Peserta"),
      organizationId: newAccRole === "ADMIN" ? null : linkedOrg?.id ?? null,
      organizationName: newAccRole === "ADMIN" ? "Internal Neo Agency" : linkedOrg?.name ?? null,
      accountStatus: initialStatus,
      isLead: false,
      createdAt: new Date().toISOString(),
    };

    const updated = [newAcc, ...accounts];
    updateAccountList(updated);

    setNewAccName("");
    setNewAccEmail("");
    setNewAccPassword("");
    setNewAccTitle("");
    setShowAddAccountForm(false);
    setPageBanner({
      type: "success",
      text:
        initialStatus === "INVITED"
          ? `Akun "${newAcc.name}" (${roleDisplayLabels[newAcc.role]}) berhasil dibuat dengan status "Menunggu Aktivasi" karena organisasi "${linkedOrg?.name}" belum terverifikasi.`
          : `Akun "${newAcc.name}" (${roleDisplayLabels[newAcc.role]}) berhasil dibuat dan langsung Aktif.`,
    });
  }

  function handleChangeAccountStatus(accId: string, nextAccStatus: AccountStatus) {
    setPageBanner(null);
    if (!activeAdmin.isLead) {
      setPageBanner({
        type: "error",
        text: "Hanya Lead Corporate Consultant yang berwenang mengubah status aktivasi akun.",
      });
      return;
    }

    const targetAcc = accounts.find((a) => a.id === accId);
    if (!targetAcc) return;

    if (targetAcc.id === activeAdmin.id && nextAccStatus !== "ACTIVE") {
      setPageBanner({
        type: "error",
        text: "Anda tidak dapat menonaktifkan akun konsultan yang sedang Anda gunakan saat ini.",
      });
      return;
    }

    // Business Rule Validation: HR_PIC and EMPLOYEE can only be ACTIVE if their linked Organization is VERIFIED
    if (nextAccStatus === "ACTIVE" && targetAcc.role !== "ADMIN" && targetAcc.organizationId) {
      const org = organizations.find((o) => o.id === targetAcc.organizationId);
      if (org && org.verificationStatus !== "VERIFIED") {
        setPageBanner({
          type: "error",
          text: `Tidak dapat mengaktifkan akun "${targetAcc.name}" karena organisasi "${org.name}" masih berstatus "${
            orgVerificationLabels[org.verificationStatus]
          }". Silakan verifikasi organisasi terlebih dahulu pada menu Organisasi Klien.`,
        });
        return;
      }
    }

    const updated = accounts.map((a) =>
      a.id === accId ? { ...a, accountStatus: nextAccStatus } : a,
    );
    updateAccountList(updated);
    setPageBanner({
      type: "success",
      text: `Status akun "${targetAcc.name}" berhasil diperbarui menjadi "${accountStatusLabels[nextAccStatus]}".`,
    });
  }

  // ==========================================
  // TAHAP 3 HANDLERS: PROGRAM KESEHATAN
  // ==========================================
  function openCreateProgramForm() {
    setEditingProgramId(null);
    setProgTitle("");
    setProgCategory("Panduan Kepesertaan & Cashless");
    setProgAudience("HR_AND_EMPLOYEE");
    setProgSummary("");
    setProgHighlightsText("");
    setProgOrgIds(
      organizations.filter((o) => o.verificationStatus === "VERIFIED").map((o) => o.id),
    );
    setProgPubStatus("PUBLISHED");
    setShowProgramForm(true);
    setPageBanner(null);
  }

  function openEditProgramForm(prg: DemoProgramInfo) {
    setEditingProgramId(prg.id);
    setProgTitle(prg.title);
    setProgCategory(prg.category || "Panduan Kepesertaan & Cashless");
    setProgAudience(prg.audienceScope || "HR_AND_EMPLOYEE");
    setProgSummary(prg.summary);
    setProgHighlightsText((prg.highlights ?? []).join("\n"));
    setProgOrgIds(prg.organizationIds);
    setProgPubStatus(prg.publicationStatus);
    setShowProgramForm(true);
    setPageBanner(null);
  }

  function toggleProgramOrgSelection(orgId: string) {
    setProgOrgIds((prev) =>
      prev.includes(orgId) ? prev.filter((id) => id !== orgId) : [...prev, orgId],
    );
  }

  function handleSaveProgram(event: FormEvent) {
    event.preventDefault();
    setPageBanner(null);

    const cleanTitle = progTitle.trim();
    const cleanSummary = progSummary.trim();
    const highlightsList = progHighlightsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    if (!cleanTitle || !cleanSummary) {
      setPageBanner({
        type: "error",
        text: "Judul materi program dan ringkasan penjelasan wajib diisi.",
      });
      return;
    }

    if (progPubStatus === "PUBLISHED" && progOrgIds.length === 0) {
      setPageBanner({
        type: "error",
        text: "Materi program yang berstatus Terbit wajib dikaitkan ke minimal 1 organisasi klien.",
      });
      return;
    }

    const slug = cleanTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const now = new Date().toISOString();

    if (editingProgramId) {
      const updated = programs.map((item) =>
        item.id === editingProgramId
          ? {
              ...item,
              title: cleanTitle,
              slug,
              category: progCategory,
              audienceScope: progAudience,
              summary: cleanSummary,
              highlights:
                highlightsList.length > 0
                  ? highlightsList
                  : ["Panduan resmi koordinasi manfaat kesehatan korporat Neo Agency"],
              organizationIds: progOrgIds,
              publicationStatus: progPubStatus,
              updatedAt: now,
            }
          : item,
      );
      updateProgramList(updated);
      setPageBanner({
        type: "success",
        text: `Materi program "${cleanTitle}" berhasil diperbarui (${publicationStatusLabels[progPubStatus]}).`,
      });
    } else {
      const newProgram: DemoProgramInfo = {
        id: `PRG-${Date.now().toString().slice(-4)}`,
        title: cleanTitle,
        slug,
        category: progCategory,
        audienceScope: progAudience,
        summary: cleanSummary,
        highlights:
          highlightsList.length > 0
            ? highlightsList
            : ["Panduan resmi koordinasi manfaat kesehatan korporat Neo Agency"],
        organizationIds: progOrgIds,
        publicationStatus: progPubStatus,
        updatedAt: now,
      };
      updateProgramList([newProgram, ...programs]);
      setPageBanner({
        type: "success",
        text: `Materi program "${cleanTitle}" berhasil ditambahkan dengan cakupan "${programAudienceLabels[progAudience]}".`,
      });
    }

    setShowProgramForm(false);
    setEditingProgramId(null);
  }

  function handleChangeProgramStatus(prgId: string, nextPubStatus: PublicationStatus) {
    setPageBanner(null);
    const target = programs.find((p) => p.id === prgId);
    if (!target) return;

    if (nextPubStatus === "PUBLISHED" && target.organizationIds.length === 0) {
      setPageBanner({
        type: "error",
        text: `Materi "${target.title}" belum memiliki organisasi klien tujuan. Klik Edit terlebih dahulu untuk memilih perusahaan klien sebelum menerbitkan.`,
      });
      return;
    }

    const now = new Date().toISOString();
    const updated = programs.map((p) =>
      p.id === prgId ? { ...p, publicationStatus: nextPubStatus, updatedAt: now } : p,
    );
    updateProgramList(updated);
    setPageBanner({
      type: "success",
      text: `Status publikasi "${target.title}" berhasil diubah menjadi "${publicationStatusLabels[nextPubStatus]}".`,
    });
  }

  // ==========================================
  // TAHAP 4 HANDLERS: KATALOG LAYANAN & FAQ
  // ==========================================
  function openCreateServiceForm() {
    setEditingServiceId(null);
    setSrvName("");
    setSrvCategory("Skema Kustom Korporat");
    setSrvTargetSegment("");
    setSrvSummary("");
    setSrvPubStatus("PUBLISHED");
    setShowServiceForm(true);
    setPageBanner(null);
  }

  function openEditServiceForm(srv: DemoService) {
    setEditingServiceId(srv.id);
    setSrvName(srv.name);
    setSrvCategory(srv.category ?? "Skema Kustom Korporat");
    setSrvTargetSegment(srv.targetSegment);
    setSrvSummary(srv.summary);
    setSrvPubStatus(srv.publicationStatus);
    setShowServiceForm(true);
    setPageBanner(null);
  }

  function handleSaveService(event: FormEvent) {
    event.preventDefault();
    setPageBanner(null);

    const cleanName = srvName.trim();
    const cleanSegment = srvTargetSegment.trim();
    const cleanSummary = srvSummary.trim();

    if (!cleanName || !cleanSegment || !cleanSummary) {
      setPageBanner({
        type: "error",
        text: "Nama skema layanan, segmen sasaran perusahaan, dan ringkasan wajib diisi.",
      });
      return;
    }

    const slug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const now = new Date().toISOString();

    if (editingServiceId) {
      const updated = services.map((item) =>
        item.id === editingServiceId
          ? {
              ...item,
              name: cleanName,
              slug,
              category: srvCategory,
              targetSegment: cleanSegment,
              summary: cleanSummary,
              publicationStatus: srvPubStatus,
              isActive: srvPubStatus === "PUBLISHED",
              updatedAt: now,
            }
          : item,
      );
      updateServiceList(updated);
      setPageBanner({
        type: "success",
        text: `Skema layanan "${cleanName}" berhasil diperbarui dan disinkronkan ke formulir publik.`,
      });
    } else {
      const newService: DemoService = {
        id: `SRV-${Date.now().toString().slice(-4)}`,
        name: cleanName,
        slug,
        category: srvCategory,
        targetSegment: cleanSegment,
        summary: cleanSummary,
        publicationStatus: srvPubStatus,
        isActive: srvPubStatus === "PUBLISHED",
        updatedAt: now,
      };
      updateServiceList([newService, ...services]);
      setPageBanner({
        type: "success",
        text: `Skema layanan "${cleanName}" berhasil ditambahkan ke Katalog Layanan.`,
      });
    }

    setShowServiceForm(false);
    setEditingServiceId(null);
  }

  function handleChangeServiceStatus(srvId: string, nextPubStatus: PublicationStatus) {
    setPageBanner(null);
    const target = services.find((s) => s.id === srvId);
    if (!target) return;

    const now = new Date().toISOString();
    const updated = services.map((s) =>
      s.id === srvId
        ? {
            ...s,
            publicationStatus: nextPubStatus,
            isActive: nextPubStatus === "PUBLISHED",
            updatedAt: now,
          }
        : s,
    );
    updateServiceList(updated);
    setPageBanner({
      type: "success",
      text: `Status layanan "${target.name}" berhasil diubah menjadi "${publicationStatusLabels[nextPubStatus]}".`,
    });
  }

  function openCreateFaqForm() {
    setEditingFaqId(null);
    setFaqCategory("Skema Program");
    setFaqQuestion("");
    setFaqAnswer("");
    setFaqPubStatus("PUBLISHED");
    setShowFaqForm(true);
    setPageBanner(null);
  }

  function openEditFaqForm(item: DemoFaqItem) {
    setEditingFaqId(item.id);
    setFaqCategory(item.category);
    setFaqQuestion(item.question);
    setFaqAnswer(item.answer);
    setFaqPubStatus(item.publicationStatus);
    setShowFaqForm(true);
    setPageBanner(null);
  }

  function handleSaveFaq(event: FormEvent) {
    event.preventDefault();
    setPageBanner(null);

    const cleanQuestion = faqQuestion.trim();
    const cleanAnswer = faqAnswer.trim();

    if (!cleanQuestion || !cleanAnswer) {
      setPageBanner({
        type: "error",
        text: "Pertanyaan dan penjelasan jawaban wajib diisi.",
      });
      return;
    }

    const now = new Date().toISOString();

    if (editingFaqId) {
      const updated = faqs.map((f) =>
        f.id === editingFaqId
          ? {
              ...f,
              category: faqCategory,
              question: cleanQuestion,
              answer: cleanAnswer,
              publicationStatus: faqPubStatus,
              updatedAt: now,
            }
          : f,
      );
      updateFaqList(updated);
      setPageBanner({
        type: "success",
        text: `Butir FAQ "${cleanQuestion}" berhasil diperbarui.`,
      });
    } else {
      const newFaq: DemoFaqItem = {
        id: `FAQ-${Date.now().toString().slice(-4)}`,
        category: faqCategory,
        question: cleanQuestion,
        answer: cleanAnswer,
        publicationStatus: faqPubStatus,
        updatedAt: now,
      };
      updateFaqList([newFaq, ...faqs]);
      setPageBanner({
        type: "success",
        text: `Butir FAQ baru berhasil ditambahkan ke Pusat Informasi.`,
      });
    }

    setShowFaqForm(false);
    setEditingFaqId(null);
  }

  function handleChangeFaqStatus(faqId: string, nextPubStatus: PublicationStatus) {
    setPageBanner(null);
    const target = faqs.find((f) => f.id === faqId);
    if (!target) return;

    const now = new Date().toISOString();
    const updated = faqs.map((f) =>
      f.id === faqId ? { ...f, publicationStatus: nextPubStatus, updatedAt: now } : f,
    );
    updateFaqList(updated);
    setPageBanner({
      type: "success",
      text: `Status FAQ berhasil diubah menjadi "${publicationStatusLabels[nextPubStatus]}".`,
    });
  }

  // ==========================================
  // TAHAP 1 HANDLERS: PENANGANAN KONSULTASI
  // ==========================================
  function handleAssignConsultant(event: FormEvent) {
    event.preventDefault();
    if (!selectedRequest) return;

    if (!activeAdmin.isLead) {
      setFeedback({
        type: "error",
        text: "Hanya Lead Corporate Consultant yang memiliki wewenang untuk menetapkan atau mengalihkan penugasan konsultan.",
      });
      return;
    }

    const targetConsultant = availableConsultants.find((c) => c.id === selectedConsultantId);
    if (!targetConsultant) return;

    const now = new Date().toISOString();
    const updatedAssignments: RequestAssignmentRecord[] = selectedRequest.assignments.map((a) =>
      a.assignmentStatus === "ACTIVE" ? { ...a, assignmentStatus: "REASSIGNED" } : a,
    );

    const newAssignment: RequestAssignmentRecord = {
      id: `ASG-${Date.now().toString().slice(-5)}`,
      requestId: selectedRequest.id,
      assignedToId: targetConsultant.id,
      assignedToName: targetConsultant.name,
      assignedToRole: targetConsultant.title,
      assignedByName: activeAdmin.name,
      assignedAt: now,
      assignmentStatus: "ACTIVE",
    };

    const shouldAdvanceStatus =
      autoSetAssignedStatus && (selectedRequest.status === "NEW" || selectedRequest.status === "IN_REVIEW");
    const newStatusValue: ConsultationStatus = shouldAdvanceStatus ? "ASSIGNED" : selectedRequest.status;

    const updatedHistory: StatusHistoryRecord[] = shouldAdvanceStatus
      ? [
          ...selectedRequest.statusHistory,
          {
            id: `STH-${Date.now().toString().slice(-5)}`,
            requestId: selectedRequest.id,
            oldStatus: selectedRequest.status,
            newStatus: "ASSIGNED",
            changedByName: activeAdmin.name,
            changedAt: now,
            reason: `Ditugaskan kepada ${targetConsultant.name} (${targetConsultant.title}).`,
          },
        ]
      : selectedRequest.statusHistory;

    const updatedItem: DemoConsultation = {
      ...selectedRequest,
      assignedTo: targetConsultant.name,
      status: newStatusValue,
      updatedAt: now,
      assignments: [newAssignment, ...updatedAssignments],
      statusHistory: updatedHistory,
    };

    updateConsultationList(consultations.map((c) => (c.id === selectedRequest.id ? updatedItem : c)));
    setNextStatus(newStatusValue);
    setFeedback({
      type: "success",
      text: `Penugasan berhasil disimpan kepada ${targetConsultant.name}.`,
    });
  }

  function handleUpdateStatus(event: FormEvent) {
    event.preventDefault();
    if (!selectedRequest) return;

    if (!canModifySelectedRequest) {
      setFeedback({
        type: "error",
        text: `Pengajuan ini ditugaskan kepada ${
          selectedRequest.assignedTo ?? "konsultan lain"
        }. Anda hanya dapat mengubah status pada pengajuan yang ditugaskan kepada Anda.`,
      });
      return;
    }

    const cleanReason = statusReason.trim();
    if (nextStatus === "CLOSED" && !cleanReason) {
      setFeedback({
        type: "error",
        text: "Alasan penutupan wajib diisi ketika mengubah status permintaan menjadi Ditutup.",
      });
      return;
    }

    const now = new Date().toISOString();
    const historyEntry: StatusHistoryRecord = {
      id: `STH-${Date.now().toString().slice(-5)}`,
      requestId: selectedRequest.id,
      oldStatus: selectedRequest.status,
      newStatus: nextStatus,
      changedByName: activeAdmin.name,
      changedAt: now,
      reason:
        cleanReason ||
        `Status diperbarui dari ${statusLabels[selectedRequest.status]} menjadi ${statusLabels[nextStatus]}.`,
    };

    const updatedAssignments: RequestAssignmentRecord[] =
      nextStatus === "COMPLETED" || nextStatus === "CLOSED"
        ? selectedRequest.assignments.map((a) =>
            a.assignmentStatus === "ACTIVE" ? { ...a, assignmentStatus: "COMPLETED" } : a,
          )
        : selectedRequest.assignments;

    const updatedItem: DemoConsultation = {
      ...selectedRequest,
      status: nextStatus,
      updatedAt: now,
      assignments: updatedAssignments,
      statusHistory: [...selectedRequest.statusHistory, historyEntry],
    };

    updateConsultationList(consultations.map((c) => (c.id === selectedRequest.id ? updatedItem : c)));
    setStatusReason("");
    setFeedback({
      type: "success",
      text: `Status permintaan berhasil diperbarui menjadi "${statusLabels[nextStatus]}".`,
    });
  }

  function handleAddFollowUp(event: FormEvent) {
    event.preventDefault();
    if (!selectedRequest) return;

    if (!canModifySelectedRequest) {
      setFeedback({
        type: "error",
        text: `Pengajuan ini ditugaskan kepada ${
          selectedRequest.assignedTo ?? "konsultan lain"
        }. Anda hanya dapat menambahkan catatan pada pengajuan yang ditugaskan kepada Anda.`,
      });
      return;
    }

    const cleanNote = followUpNote.trim();
    if (!cleanNote) {
      setFeedback({
        type: "error",
        text: "Isi catatan tindak lanjut tidak boleh kosong.",
      });
      return;
    }

    const now = new Date().toISOString();
    const newFollowUp: FollowUpRecord = {
      id: `FUP-${Date.now().toString().slice(-5)}`,
      requestId: selectedRequest.id,
      actorName: activeAdmin.name,
      actorRole: activeAdmin.title,
      note: cleanNote,
      visibility: followUpVisibility,
      createdAt: now,
    };

    const updatedItem: DemoConsultation = {
      ...selectedRequest,
      updatedAt: now,
      sharedSummary: followUpVisibility === "SHARED" ? cleanNote : selectedRequest.sharedSummary,
      internalNote: followUpVisibility === "INTERNAL" ? cleanNote : selectedRequest.internalNote,
      followUps: [newFollowUp, ...selectedRequest.followUps],
    };

    updateConsultationList(consultations.map((c) => (c.id === selectedRequest.id ? updatedItem : c)));
    setFollowUpNote("");
    setFeedback({
      type: "success",
      text:
        followUpVisibility === "SHARED"
          ? "Catatan tindak lanjut berhasil disimpan dan dibagikan kepada pihak organisasi."
          : "Catatan koordinasi internal berhasil disimpan.",
    });
  }

  function handleResolveDuplicate(action: "MARK_REVIEWED" | "CLOSE_DUPLICATE") {
    if (!selectedRequest) return;
    if (!canModifySelectedRequest) {
      setFeedback({
        type: "error",
        text: "Hanya Lead Consultant atau konsultan PIC terkait yang dapat menyelesaikan pemeriksaan duplikasi.",
      });
      return;
    }

    const now = new Date().toISOString();

    if (action === "MARK_REVIEWED") {
      const reviewFollowUp: FollowUpRecord = {
        id: `FUP-${Date.now().toString().slice(-5)}`,
        requestId: selectedRequest.id,
        actorName: activeAdmin.name,
        actorRole: activeAdmin.title,
        note: `Pemeriksaan kemiripan terhadap referensi #${
          selectedRequest.duplicateOfRequestId ?? "-"
        } selesai dilakukan. Pengajuan memiliki rincian kebutuhan tersendiri dan dilanjutkan.`,
        visibility: "INTERNAL",
        createdAt: now,
      };

      const updatedItem: DemoConsultation = {
        ...selectedRequest,
        reviewFlag: "REVIEWED",
        updatedAt: now,
        followUps: [reviewFollowUp, ...selectedRequest.followUps],
      };

      updateConsultationList(consultations.map((c) => (c.id === selectedRequest.id ? updatedItem : c)));
      setFeedback({
        type: "success",
        text: "Peninjauan kemiripan selesai. Pengajuan dilanjutkan sebagai permintaan mandiri.",
      });
    } else {
      const closeReason = `Ditutup karena terkonfirmasi duplikat dari pengajuan #${
        selectedRequest.duplicateOfRequestId ?? "sebelumnya"
      }.`;
      const historyEntry: StatusHistoryRecord = {
        id: `STH-${Date.now().toString().slice(-5)}`,
        requestId: selectedRequest.id,
        oldStatus: selectedRequest.status,
        newStatus: "CLOSED",
        changedByName: activeAdmin.name,
        changedAt: now,
        reason: closeReason,
      };
      const reviewFollowUp: FollowUpRecord = {
        id: `FUP-${Date.now().toString().slice(-5)}`,
        requestId: selectedRequest.id,
        actorName: activeAdmin.name,
        actorRole: activeAdmin.title,
        note: closeReason,
        visibility: "INTERNAL",
        createdAt: now,
      };

      const updatedItem: DemoConsultation = {
        ...selectedRequest,
        status: "CLOSED",
        reviewFlag: "REVIEWED",
        updatedAt: now,
        statusHistory: [...selectedRequest.statusHistory, historyEntry],
        followUps: [reviewFollowUp, ...selectedRequest.followUps],
      };

      updateConsultationList(consultations.map((c) => (c.id === selectedRequest.id ? updatedItem : c)));
      setNextStatus("CLOSED");
      setFeedback({
        type: "success",
        text: "Pengajuan telah ditutup sebagai duplikat dan riwayat status telah diperbarui.",
      });
    }
  }

  function handleOrgAccessAction(targetAccessStatus: "ACTIVE" | "REVOKED") {
    if (!selectedRequest) return;

    if (!activeAdmin.isLead) {
      setFeedback({
        type: "error",
        text: "Hanya Lead Corporate Consultant yang berwenang menyetujui atau mencabut akses organisasi klien.",
      });
      return;
    }

    const org = organizations.find((o) => o.id === selectedOrgId);
    if (!org) {
      setFeedback({ type: "error", text: "Pilih organisasi terlebih dahulu." });
      return;
    }

    if (targetAccessStatus === "ACTIVE" && org.verificationStatus !== "VERIFIED") {
      setFeedback({
        type: "error",
        text: `Akses hanya dapat diaktifkan untuk organisasi yang telah terverifikasi. Status "${org.name}" saat ini masih "${
          orgVerificationLabels[org.verificationStatus]
        }".`,
      });
      return;
    }

    const cleanVerificationNote = orgVerificationNote.trim();
    if (!cleanVerificationNote) {
      setFeedback({
        type: "error",
        text: "Catatan verifikasi kecocokan organisasi wajib diisi.",
      });
      return;
    }

    const now = new Date().toISOString();
    const updatedItem: DemoConsultation = {
      ...selectedRequest,
      organizationId: targetAccessStatus === "ACTIVE" ? org.id : selectedRequest.organizationId,
      updatedAt: now,
      orgAccess: {
        id: selectedRequest.orgAccess?.id ?? `ROA-${Date.now().toString().slice(-5)}`,
        requestId: selectedRequest.id,
        organizationId: org.id,
        organizationName: org.name,
        accessStatus: targetAccessStatus,
        verificationNote: cleanVerificationNote,
        approvedByName: activeAdmin.name,
        approvedAt: now,
      },
    };

    updateConsultationList(consultations.map((c) => (c.id === selectedRequest.id ? updatedItem : c)));
    setFeedback({
      type: "success",
      text:
        targetAccessStatus === "ACTIVE"
          ? `Pengajuan berhasil dikaitkan ke ${org.name} dan akses pemantauan HR telah diaktifkan.`
          : `Akses pemantauan organisasi untuk ${org.name} telah dicabut.`,
    });
  }

  function handleExportCsv() {
    const headers = [
      "No Referensi",
      "Perusahaan",
      "Nama Pemohon",
      "Email",
      "Layanan",
      "Subjek",
      "Tanggal Pengajuan",
      "Konsultan PIC",
      "Status",
    ];
    const rows = filteredConsultations.map((c) => [
      c.id,
      `"${c.companyName.replace(/"/g, '""')}"`,
      `"${c.requesterName.replace(/"/g, '""')}"`,
      c.requesterEmail,
      `"${c.serviceName.replace(/"/g, '""')}"`,
      `"${c.subject.replace(/"/g, '""')}"`,
      c.createdAt,
      c.assignedTo ?? "Belum ditugaskan",
      statusLabels[c.status],
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `laporan-konsultasi-neo-agency-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const chartPoints = useMemo(() => {
    const activeCompletedCount = consultations.filter(
      (c) => c.status === "COMPLETED" || c.status === "IN_FOLLOW_UP" || c.status === "ASSIGNED",
    ).length;
    const activeIncomingCount = consultations.length;

    return CHART_MONTHS.map((m, idx) => {
      const isLast = idx === CHART_MONTHS.length - 1;
      const incomingVal = isLast ? Math.max(m.incoming, activeIncomingCount + 11) : m.incoming;
      const completedVal = isLast ? Math.max(m.completed, activeCompletedCount + 18) : m.completed;

      const x = 60 + idx * 91;
      const yIn = valueToY(incomingVal);
      const yComp = valueToY(completedVal);
      const prev = idx > 0 ? CHART_MONTHS[idx - 1] : m;
      const compDelta = completedVal - prev.completed;
      const inDelta = incomingVal - prev.incoming;
      return {
        ...m,
        incoming: incomingVal,
        completed: completedVal,
        idx,
        x,
        yIn,
        yComp,
        compDelta,
        inDelta,
      };
    });
  }, [consultations]);

  const completedSpline = useMemo(
    () => buildCatmullRomPath(chartPoints.map((p) => ({ x: p.x, y: p.yComp }))),
    [chartPoints],
  );

  const incomingSpline = useMemo(
    () => buildCatmullRomPath(chartPoints.map((p) => ({ x: p.x, y: p.yIn }))),
    [chartPoints],
  );

  const activeMonthPoint = chartPoints[selectedMonthIdx] ?? chartPoints[2];

  // ==========================================
  // RENDER 1: SECURE PORTAL LOGIN SCREEN
  // ==========================================
  if (!isAuthenticated) {
    const isLockedOut = Boolean(lockoutUntil && Date.now() < lockoutUntil);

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
              <span className="salleist-login-badge">Portal Internal</span>
              <h1>Masuk ke Portal Admin</h1>
              <p>Gunakan email dan kata sandi pribadi konsultan Anda untuk mengakses ruang kerja.</p>
            </div>

            <form className="salleist-login-form" onSubmit={handleLoginSubmit}>
              <div className="salleist-login-field">
                <label htmlFor="admin-email">Email Konsultan</label>
                <input
                  id="admin-email"
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="portal@neo.example"
                  required
                  disabled={isLockedOut}
                  autoComplete="email"
                />
              </div>

              <div className="salleist-login-field">
                <label htmlFor="admin-password">Kata Sandi</label>
                <div className="salleist-password-wrap">
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Masukkan kata sandi pribadi"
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
                <Lock size={15} /> Masuk ke Dashboard <ArrowRight size={16} />
              </button>
            </form>

            <div className="salleist-login-security-note">
              Setiap sesi login tercatat pada log audit internal dan dilindungi penguncian otomatis setelah 5
              kali percobaan kata sandi yang tidak sesuai.
            </div>
          </div>
        </main>

        <footer className="salleist-login-footer">
          © {new Date().getFullYear()} Neo Agency — Sistem Manajemen Konsultasi Asuransi Kesehatan Korporat
        </footer>
      </div>
    );
  }

  // ==========================================
  // RENDER 2: ADMIN DASHBOARD
  // ==========================================
  return (
    <div className="salleist-shell">
      {/* Left Sidebar */}
      <aside className={`salleist-sidebar ${sidebarOpen ? "is-open" : ""}`} aria-label="Navigasi Portal Admin">
        <div className="salleist-sidebar-head">
          <Link href="/portal/admin" className="salleist-brand">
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

        <nav className="salleist-nav-group" aria-label="Menu Utama">
          <button
            type="button"
            className={`salleist-nav-item ${activeNav === "OVERVIEW" && !duplicateOnly ? "is-active" : ""}`}
            onClick={() => {
              setActiveNav("OVERVIEW");
              setDuplicateOnly(false);
              setStatusFilter("ALL");
              setPageBanner(null);
              setSidebarOpen(false);
            }}
          >
            <span className="salleist-nav-item-left">
              <LayoutGrid size={18} />
              <span>Overview</span>
            </span>
          </button>

          <button
            type="button"
            className={`salleist-nav-item ${activeNav === "QUEUE" && !duplicateOnly ? "is-active" : ""}`}
            onClick={() => {
              setActiveNav("QUEUE");
              setDuplicateOnly(false);
              setPageBanner(null);
              setSidebarOpen(false);
            }}
          >
            <span className="salleist-nav-item-left">
              <Inbox size={18} />
              <span>Permintaan Konsultasi</span>
            </span>
            <span className="salleist-nav-badge">{consultations.length}</span>
          </button>

          <button
            type="button"
            className={`salleist-nav-item ${activeNav === "DUPLICATES" || duplicateOnly ? "is-active" : ""}`}
            onClick={() => {
              setActiveNav("DUPLICATES");
              setDuplicateOnly(true);
              setStatusFilter("ALL");
              setPageBanner(null);
              setSidebarOpen(false);
            }}
          >
            <span className="salleist-nav-item-left">
              <AlertTriangle size={18} />
              <span>Verifikasi Duplikasi</span>
            </span>
            <span className="salleist-nav-badge">{duplicateCount}</span>
          </button>

          <span className="salleist-nav-section-label">Manajemen &amp; Layanan</span>

          <button
            type="button"
            className={`salleist-nav-item ${activeNav === "ORGANIZATIONS" ? "is-active" : ""}`}
            onClick={() => {
              setActiveNav("ORGANIZATIONS");
              setDuplicateOnly(false);
              setPageBanner(null);
              setSidebarOpen(false);
            }}
          >
            <span className="salleist-nav-item-left">
              <Building2 size={18} />
              <span>Organisasi Klien</span>
            </span>
            <span className="salleist-nav-badge">{organizations.length}</span>
          </button>

          <button
            type="button"
            className={`salleist-nav-item ${activeNav === "ACCOUNTS" ? "is-active" : ""}`}
            onClick={() => {
              setActiveNav("ACCOUNTS");
              setDuplicateOnly(false);
              setPageBanner(null);
              setSidebarOpen(false);
            }}
          >
            <span className="salleist-nav-item-left">
              <Users size={18} />
              <span>Tim Konsultan &amp; Akun</span>
            </span>
            <span className="salleist-nav-badge">{accounts.length}</span>
          </button>

          <button
            type="button"
            className={`salleist-nav-item ${activeNav === "PROGRAMS" ? "is-active" : ""}`}
            onClick={() => {
              setActiveNav("PROGRAMS");
              setDuplicateOnly(false);
              setPageBanner(null);
              setSidebarOpen(false);
            }}
          >
            <span className="salleist-nav-item-left">
              <BookOpen size={18} />
              <span>Program Kesehatan</span>
            </span>
            <span className="salleist-nav-badge">{programs.length}</span>
          </button>

          <button
            type="button"
            className={`salleist-nav-item ${activeNav === "SERVICES" ? "is-active" : ""}`}
            onClick={() => {
              setActiveNav("SERVICES");
              setDuplicateOnly(false);
              setPageBanner(null);
              setSidebarOpen(false);
            }}
          >
            <span className="salleist-nav-item-left">
              <Layers size={18} />
              <span>Katalog Layanan</span>
            </span>
            <span className="salleist-nav-badge">{services.length}</span>
          </button>

          <span className="salleist-nav-section-label">Pintasan Portal Klien</span>

          <Link href="/portal/hr" className="salleist-nav-item">
            <span className="salleist-nav-item-left">
              <ShieldCheck size={18} />
              <span>Ruang HR Perusahaan</span>
            </span>
          </Link>

          <Link href="/portal/peserta" className="salleist-nav-item">
            <span className="salleist-nav-item-left">
              <FileText size={18} />
              <span>Ruang Peserta</span>
            </span>
          </Link>
        </nav>

        {/* Bottom Dark Card */}
        <div className="salleist-sidebar-card">
          <div className="salleist-dark-promo">
            <div className="salleist-dark-promo-icon" aria-hidden="true">
              <Download size={17} />
            </div>
            <h3>Laporan Konsultasi</h3>
            <p>
              Unduh rekapitulasi pengajuan konsultasi korporat dan status tindak lanjut dalam format CSV.
            </p>
            <button type="button" className="salleist-dark-promo-btn" onClick={handleExportCsv}>
              Unduh Laporan CSV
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
                  activeNav === "ORGANIZATIONS"
                    ? "Cari nama perusahaan, kode organisasi, atau domain..."
                    : activeNav === "ACCOUNTS"
                      ? "Cari nama pengguna, email, jabatan, atau perusahaan..."
                      : activeNav === "PROGRAMS"
                        ? "Cari judul panduan program, kategori, atau nama perusahaan klien..."
                        : activeNav === "SERVICES"
                          ? "Cari skema layanan konsultasi atau pertanyaan umum (FAQ)..."
                          : "Cari nomor referensi, perusahaan, atau pemohon..."
                }
                aria-label="Pencarian data"
              />
            </div>
          </div>

          <div className="salleist-topbar-right">
            <button
              type="button"
              className="salleist-icon-btn"
              onClick={() => {
                setActiveNav("DUPLICATES");
                setDuplicateOnly(true);
              }}
              title="Lihat pengajuan yang memerlukan tinjauan"
              aria-label="Notifikasi"
            >
              <Bell size={18} />
              {needsAttentionCount > 0 && <span className="salleist-notif-dot" />}
            </button>

            <div className="salleist-profile-pill">
              <div className="salleist-avatar" aria-hidden="true">
                {activeAdmin.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .slice(0, 2)}
              </div>
              <div className="salleist-profile-meta">
                <strong>{activeAdmin.name}</strong>
                <small>{activeAdmin.email}</small>
              </div>
            </div>

            <button
              type="button"
              className="salleist-logout-btn"
              onClick={handleLogout}
              title="Keluar dari sesi Admin"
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
            VIEW A: ORGANISASI KLIEN (TAHAP 2A)
           ========================================================= */}
        {activeNav === "ORGANIZATIONS" && (
          <>
            <section className="salleist-greeting-row" aria-label="Header Organisasi Klien">
              <div className="salleist-greeting">
                <h1>Manajemen Organisasi Klien</h1>
                <p>
                  Kelola profil perusahaan klien, verifikasi domain email korporat, dan status kemitraan
                  konsultasi
                </p>
              </div>
              {activeAdmin.isLead && (
                <button
                  type="button"
                  className="salleist-btn is-primary"
                  onClick={() => setShowAddOrgForm((prev) => !prev)}
                >
                  <Plus size={15} /> {showAddOrgForm ? "Tutup Formulir" : "Tambah Perusahaan Klien"}
                </button>
              )}
            </section>

            {/* 3 KPI Cards for Organizations */}
            <section className="salleist-kpi-grid" aria-label="Metrik Organisasi">
              <article className="salleist-kpi-card is-dark">
                <div className="salleist-kpi-top">
                  <span className="salleist-kpi-label">Total Perusahaan Terdaftar</span>
                  <div className="salleist-kpi-icon" aria-hidden="true">
                    <Building2 size={18} />
                  </div>
                </div>
                <div className="salleist-kpi-value">{organizations.length} Perusahaan</div>
                <div className="salleist-kpi-foot">
                  <span className="salleist-trend-pos">Aktif</span>
                  <span>dalam ekosistem konsultasi B2B2E</span>
                </div>
              </article>

              <article className="salleist-kpi-card">
                <div className="salleist-kpi-top">
                  <span className="salleist-kpi-label">Organisasi Terverifikasi</span>
                  <div className="salleist-kpi-icon" aria-hidden="true">
                    <ShieldCheck size={18} />
                  </div>
                </div>
                <div className="salleist-kpi-value">{verifiedOrgsCount} Terverifikasi</div>
                <div className="salleist-kpi-foot">
                  <span className="salleist-trend-pos">Siap Terhubung</span>
                  <span>dengan Ruang HR &amp; Ruang Peserta</span>
                </div>
              </article>

              <article className="salleist-kpi-card">
                <div className="salleist-kpi-top">
                  <span className="salleist-kpi-label">Menunggu Verifikasi Domain</span>
                  <div className="salleist-kpi-icon" aria-hidden="true">
                    <ClipboardList size={18} />
                  </div>
                </div>
                <div className="salleist-kpi-value">{unverifiedOrgsCount} Antrean</div>
                <div className="salleist-kpi-foot">
                  <span className={unverifiedOrgsCount > 0 ? "salleist-trend-warn" : "salleist-trend-pos"}>
                    {unverifiedOrgsCount} perusahaan
                  </span>
                  <span>perlu validasi identitas korporat</span>
                </div>
              </article>
            </section>

            {/* Inline Form: Tambah Organisasi Klien */}
            {showAddOrgForm && (
              <section
                className="salleist-card"
                style={{ marginBottom: "20px" }}
                aria-labelledby="add-org-title"
              >
                <div className="salleist-card-header">
                  <div>
                    <h2 id="add-org-title" className="salleist-card-title">
                      Pendaftaran Organisasi Klien Baru
                    </h2>
                    <p className="salleist-card-subtitle">
                      Masukkan identitas perusahaan, domain email resmi, dan kontak perwakilan HR/PIC
                    </p>
                  </div>
                </div>

                <form onSubmit={handleCreateOrganization}>
                  <div className="salleist-form-row">
                    <div className="salleist-field">
                      <label htmlFor="org-name">Nama Resmi Perusahaan *</label>
                      <input
                        id="org-name"
                        value={newOrgName}
                        onChange={(e) => setNewOrgName(e.target.value)}
                        placeholder="Contoh: PT Nusantara Medika Sejahtera"
                        required
                      />
                    </div>
                    <div className="salleist-field">
                      <label htmlFor="org-code">Kode Singkat Organisasi (3–5 Huruf) *</label>
                      <input
                        id="org-code"
                        value={newOrgCode}
                        onChange={(e) => setNewOrgCode(e.target.value.toUpperCase().slice(0, 6))}
                        placeholder="Contoh: NMS"
                        required
                      />
                    </div>
                  </div>

                  <div className="salleist-form-row">
                    <div className="salleist-field">
                      <label htmlFor="org-domain">Domain Email Korporat</label>
                      <input
                        id="org-domain"
                        value={newOrgDomain}
                        onChange={(e) => setNewOrgDomain(e.target.value)}
                        placeholder="Contoh: nusantaramedika.co.id"
                      />
                    </div>
                    <div className="salleist-field">
                      <label htmlFor="org-emp-est">Estimasi Jumlah Karyawan</label>
                      <input
                        id="org-emp-est"
                        value={newOrgEmployeeEst}
                        onChange={(e) => setNewOrgEmployeeEst(e.target.value)}
                        placeholder="Contoh: 65 Karyawan"
                      />
                    </div>
                  </div>

                  <div className="salleist-form-row">
                    <div className="salleist-field">
                      <label htmlFor="org-contact">Nama &amp; Jabatan Kontak Utama (HR/PIC) *</label>
                      <input
                        id="org-contact"
                        value={newOrgContactName}
                        onChange={(e) => setNewOrgContactName(e.target.value)}
                        placeholder="Contoh: Hendri Gunawan (HR Head)"
                        required
                      />
                    </div>
                    <div className="salleist-field">
                      <label htmlFor="org-contact-email">Email Kontak HR/PIC</label>
                      <input
                        id="org-contact-email"
                        type="email"
                        value={newOrgContactEmail}
                        onChange={(e) => setNewOrgContactEmail(e.target.value)}
                        placeholder="hendri.hr@perusahaan.example"
                      />
                    </div>
                  </div>

                  <div className="salleist-field" style={{ maxWidth: "340px" }}>
                    <label htmlFor="org-init-status">Status Verifikasi Awal</label>
                    <select
                      id="org-init-status"
                      value={newOrgStatus}
                      onChange={(e) => setNewOrgStatus(e.target.value as OrganizationVerificationStatus)}
                    >
                      <option value="UNVERIFIED">Belum Terverifikasi (Perlu Pemeriksaan)</option>
                      <option value="VERIFIED">Terverifikasi (Domain &amp; Identitas Valid)</option>
                    </select>
                  </div>

                  <div className="salleist-btn-group">
                    <button type="submit" className="salleist-btn is-primary">
                      Simpan Organisasi Klien
                    </button>
                    <button
                      type="button"
                      className="salleist-btn"
                      onClick={() => setShowAddOrgForm(false)}
                    >
                      Batal
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* Organization Table Card */}
            <section className="salleist-card" aria-labelledby="org-table-heading">
              <div className="salleist-card-header">
                <div>
                  <h2 id="org-table-heading" className="salleist-card-title">
                    Daftar Perusahaan Klien
                  </h2>
                  <p className="salleist-card-subtitle">
                    Hanya organisasi berstatus Terverifikasi yang dapat diberikan akses aktif ke Ruang HR
                    dan Ruang Peserta
                  </p>
                </div>
              </div>

              <div className="salleist-filter-bar">
                <div className="salleist-filter-pills" role="tablist">
                  {(
                    [
                      { key: "ALL", label: `Semua (${organizations.length})` },
                      {
                        key: "VERIFIED",
                        label: `Terverifikasi (${
                          organizations.filter((o) => o.verificationStatus === "VERIFIED").length
                        })`,
                      },
                      {
                        key: "UNVERIFIED",
                        label: `Belum Terverifikasi (${
                          organizations.filter((o) => o.verificationStatus === "UNVERIFIED").length
                        })`,
                      },
                      {
                        key: "SUSPENDED",
                        label: `Ditangguhkan (${
                          organizations.filter((o) => o.verificationStatus === "SUSPENDED").length
                        })`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      className={`salleist-filter-pill ${orgFilter === tab.key ? "is-active" : ""}`}
                      onClick={() => setOrgFilter(tab.key)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="salleist-table-wrap">
                <table className="salleist-table">
                  <thead>
                    <tr>
                      <th>Kode</th>
                      <th>Nama Perusahaan &amp; Domain</th>
                      <th>Kontak Utama (HR / PIC)</th>
                      <th>Estimasi Peserta</th>
                      <th>Konsultasi Terkait</th>
                      <th>Status Verifikasi</th>
                      <th>Tindakan Verifikasi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrganizations.map((org) => {
                      const linkedCount = consultations.filter(
                        (c) =>
                          c.organizationId === org.id ||
                          c.orgAccess?.organizationId === org.id ||
                          c.companyName.toLowerCase() === org.name.toLowerCase(),
                      ).length;

                      return (
                        <tr key={org.id}>
                          <td>
                            <span className="salleist-ref-id">{org.code}</span>
                          </td>
                          <td>
                            <span className="salleist-cell-primary">{org.name}</span>
                            <span className="salleist-cell-secondary">
                              {org.domain ? `@${org.domain}` : "Domain belum dicantumkan"}
                            </span>
                          </td>
                          <td>
                            <span className="salleist-cell-primary">{org.contactName}</span>
                            {org.contactEmail && (
                              <span className="salleist-cell-secondary">{org.contactEmail}</span>
                            )}
                          </td>
                          <td>
                            <span className="salleist-cell-primary">
                              {org.employeeEstimate ?? "20+ Karyawan"}
                            </span>
                          </td>
                          <td>
                            <span className="salleist-cell-primary">{linkedCount} Pengajuan</span>
                          </td>
                          <td>
                            <span
                              className={`salleist-status-pill salleist-status-pill-${org.verificationStatus}`}
                            >
                              <span className="salleist-status-dot" aria-hidden="true" />
                              {orgVerificationLabels[org.verificationStatus]}
                            </span>
                          </td>
                          <td className="salleist-action-cell">
                            <div className="salleist-btn-group" style={{ justifyContent: "flex-end" }}>
                              {org.verificationStatus !== "VERIFIED" && (
                                <button
                                  type="button"
                                  className="salleist-btn is-primary"
                                  disabled={!activeAdmin.isLead}
                                  onClick={() => handleChangeOrgVerification(org.id, "VERIFIED")}
                                >
                                  <CheckCircle2 size={13} /> Verifikasi
                                </button>
                              )}
                              {org.verificationStatus === "VERIFIED" && (
                                <button
                                  type="button"
                                  className="salleist-btn"
                                  disabled={!activeAdmin.isLead}
                                  onClick={() => handleChangeOrgVerification(org.id, "SUSPENDED")}
                                >
                                  Tangguhkan
                                </button>
                              )}
                              {org.verificationStatus === "SUSPENDED" && (
                                <button
                                  type="button"
                                  className="salleist-btn"
                                  disabled={!activeAdmin.isLead}
                                  onClick={() => handleChangeOrgVerification(org.id, "UNVERIFIED")}
                                >
                                  Tinjau Ulang
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {/* =========================================================
            VIEW B: TIM KONSULTAN & AKUN PENGGUNA (TAHAP 2B)
           ========================================================= */}
        {activeNav === "ACCOUNTS" && (
          <>
            <section className="salleist-greeting-row" aria-label="Header Akun Pengguna">
              <div className="salleist-greeting">
                <h1>Tim Konsultan &amp; Akun Pengguna</h1>
                <p>
                  Kelola akun konsultan internal Neo Agency, perwakilan HR perusahaan klien, dan karyawan
                  peserta
                </p>
              </div>
              {activeAdmin.isLead && (
                <button
                  type="button"
                  className="salleist-btn is-primary"
                  onClick={() => setShowAddAccountForm((prev) => !prev)}
                >
                  <UserPlus size={15} /> {showAddAccountForm ? "Tutup Formulir" : "Tambah Akun Pengguna"}
                </button>
              )}
            </section>

            {/* 3 KPI Cards for Accounts */}
            <section className="salleist-kpi-grid" aria-label="Metrik Akun Pengguna">
              <article className="salleist-kpi-card is-dark">
                <div className="salleist-kpi-top">
                  <span className="salleist-kpi-label">Total Akun Terdaftar</span>
                  <div className="salleist-kpi-icon" aria-hidden="true">
                    <Users size={18} />
                  </div>
                </div>
                <div className="salleist-kpi-value">{accounts.length} Akun</div>
                <div className="salleist-kpi-foot">
                  <span className="salleist-trend-pos">
                    {accounts.filter((a) => a.accountStatus === "ACTIVE").length} Aktif
                  </span>
                  <span>memiliki otorisasi akses portal</span>
                </div>
              </article>

              <article className="salleist-kpi-card">
                <div className="salleist-kpi-top">
                  <span className="salleist-kpi-label">Tim Konsultan Internal</span>
                  <div className="salleist-kpi-icon" aria-hidden="true">
                    <UserCheck size={18} />
                  </div>
                </div>
                <div className="salleist-kpi-value">
                  {accounts.filter((a) => a.role === "ADMIN").length} Konsultan
                </div>
                <div className="salleist-kpi-foot">
                  <span className="salleist-trend-pos">1 Lead Consultant</span>
                  <span>&amp; konsultan spesialis korporat</span>
                </div>
              </article>

              <article className="salleist-kpi-card">
                <div className="salleist-kpi-top">
                  <span className="salleist-kpi-label">Akun HR &amp; Peserta Klien</span>
                  <div className="salleist-kpi-icon" aria-hidden="true">
                    <Building2 size={18} />
                  </div>
                </div>
                <div className="salleist-kpi-value">
                  {accounts.filter((a) => a.role !== "ADMIN").length} Pengguna
                </div>
                <div className="salleist-kpi-foot">
                  <span className="salleist-trend-pos">Terikat Organisasi</span>
                  <span>sesuai perusahaan klien masing-masing</span>
                </div>
              </article>
            </section>

            {/* Inline Form: Tambah Akun Pengguna */}
            {showAddAccountForm && (
              <section
                className="salleist-card"
                style={{ marginBottom: "20px" }}
                aria-labelledby="add-acc-title"
              >
                <div className="salleist-card-header">
                  <div>
                    <h2 id="add-acc-title" className="salleist-card-title">
                      Pembuatan Akun Pengguna Baru
                    </h2>
                    <p className="salleist-card-subtitle">
                      Tentukan peran akun. Akun HR/PIC dan Karyawan Peserta wajib dikaitkan dengan
                      organisasi klien.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleCreateAccount}>
                  <div className="salleist-form-row">
                    <div className="salleist-field">
                      <label htmlFor="acc-name">Nama Lengkap *</label>
                      <input
                        id="acc-name"
                        value={newAccName}
                        onChange={(e) => setNewAccName(e.target.value)}
                        placeholder="Contoh: Dewi Kartika"
                        required
                      />
                    </div>
                    <div className="salleist-field">
                      <label htmlFor="acc-email">Alamat Email Login *</label>
                      <input
                        id="acc-email"
                        type="email"
                        value={newAccEmail}
                        onChange={(e) => setNewAccEmail(e.target.value)}
                        placeholder="dewi.kartika@perusahaan.example"
                        required
                      />
                    </div>
                  </div>

                  <div className="salleist-form-row">
                    <div className="salleist-field">
                      <label htmlFor="acc-role">Peran Portal *</label>
                      <select
                        id="acc-role"
                        value={newAccRole}
                        onChange={(e) => setNewAccRole(e.target.value as PortalRole)}
                      >
                        <option value="HR_PIC">HR / PIC Perusahaan (Portal HR)</option>
                        <option value="EMPLOYEE">Karyawan Peserta (Portal Peserta)</option>
                        <option value="ADMIN">Konsultan Internal Neo Agency (Portal Admin)</option>
                      </select>
                    </div>

                    <div className="salleist-field">
                      <label htmlFor="acc-pass">Kata Sandi Pribadi (Minimal 6 Karakter) *</label>
                      <div className="salleist-password-wrap">
                        <input
                          id="acc-pass"
                          type={showNewAccPassword ? "text" : "password"}
                          value={newAccPassword}
                          onChange={(e) => setNewAccPassword(e.target.value)}
                          placeholder="Masukkan kata sandi unik"
                          required
                        />
                        <button
                          type="button"
                          className="salleist-spy-btn"
                          onClick={() => setShowNewAccPassword((prev) => !prev)}
                          aria-label="Lihat atau sembunyikan kata sandi"
                        >
                          {showNewAccPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="salleist-form-row">
                    <div className="salleist-field">
                      <label htmlFor="acc-title">Jabatan / Posisi</label>
                      <input
                        id="acc-title"
                        value={newAccTitle}
                        onChange={(e) => setNewAccTitle(e.target.value)}
                        placeholder={
                          newAccRole === "ADMIN"
                            ? "Contoh: Corporate Benefit Specialist"
                            : newAccRole === "HR_PIC"
                              ? "Contoh: People & Culture Manager"
                              : "Contoh: Staf Operasional"
                        }
                      />
                    </div>

                    {newAccRole !== "ADMIN" && (
                      <div className="salleist-field">
                        <label htmlFor="acc-org">Organisasi Perusahaan Klien *</label>
                        <select
                          id="acc-org"
                          value={newAccOrgId}
                          onChange={(e) => setNewAccOrgId(e.target.value)}
                        >
                          {organizations.map((org) => (
                            <option key={org.id} value={org.id}>
                              {org.name} ({orgVerificationLabels[org.verificationStatus]})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="salleist-btn-group">
                    <button type="submit" className="salleist-btn is-primary">
                      Simpan &amp; Terbitkan Akun
                    </button>
                    <button
                      type="button"
                      className="salleist-btn"
                      onClick={() => setShowAddAccountForm(false)}
                    >
                      Batal
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* Accounts Table Card */}
            <section className="salleist-card" aria-labelledby="acc-table-heading">
              <div className="salleist-card-header">
                <div>
                  <h2 id="acc-table-heading" className="salleist-card-title">
                    Daftar Akun &amp; Hak Akses Pengguna
                  </h2>
                  <p className="salleist-card-subtitle">
                    Akun HR/PIC dan Karyawan Peserta hanya dapat diaktifkan apabila organisasinya telah
                    berstatus Terverifikasi
                  </p>
                </div>
              </div>

              <div className="salleist-filter-bar">
                <div className="salleist-filter-pills" role="tablist">
                  {(
                    [
                      { key: "ALL", label: `Semua Peran (${accounts.length})` },
                      {
                        key: "ADMIN",
                        label: `Konsultan Internal (${
                          accounts.filter((a) => a.role === "ADMIN").length
                        })`,
                      },
                      {
                        key: "HR_PIC",
                        label: `HR / PIC Perusahaan (${
                          accounts.filter((a) => a.role === "HR_PIC").length
                        })`,
                      },
                      {
                        key: "EMPLOYEE",
                        label: `Karyawan Peserta (${
                          accounts.filter((a) => a.role === "EMPLOYEE").length
                        })`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      className={`salleist-filter-pill ${roleFilter === tab.key ? "is-active" : ""}`}
                      onClick={() => setRoleFilter(tab.key)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="salleist-table-wrap">
                <table className="salleist-table">
                  <thead>
                    <tr>
                      <th>Nama &amp; Jabatan</th>
                      <th>Email Login</th>
                      <th>Peran Portal</th>
                      <th>Organisasi Naungan</th>
                      <th>Status Akun</th>
                      <th>Kelola Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAccounts.map((acc) => (
                      <tr key={acc.id}>
                        <td>
                          <span className="salleist-cell-primary">
                            {acc.name} {acc.isLead ? "• Lead" : ""}
                          </span>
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
                          <span className="salleist-cell-primary">
                            {acc.organizationName ?? "Internal Neo Agency"}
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
                        <td className="salleist-action-cell">
                          <div className="salleist-btn-group" style={{ justifyContent: "flex-end" }}>
                            {acc.accountStatus !== "ACTIVE" && (
                              <button
                                type="button"
                                className="salleist-btn is-primary"
                                disabled={!activeAdmin.isLead}
                                onClick={() => handleChangeAccountStatus(acc.id, "ACTIVE")}
                              >
                                Aktifkan
                              </button>
                            )}
                            {acc.accountStatus === "ACTIVE" && acc.id !== activeAdmin.id && (
                              <button
                                type="button"
                                className="salleist-btn"
                                disabled={!activeAdmin.isLead}
                                onClick={() => handleChangeAccountStatus(acc.id, "DISABLED")}
                              >
                                Nonaktifkan
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {/* =========================================================
            VIEW C: PROGRAM KESEHATAN KLIEN (TAHAP 3)
           ========================================================= */}
        {activeNav === "PROGRAMS" && (
          <>
            <section className="salleist-greeting-row" aria-label="Header Program Kesehatan">
              <div className="salleist-greeting">
                <h1>Manajemen Informasi Program Kesehatan</h1>
                <p>
                  Kelola panduan prosedur manfaat, alur fasilitas cashless, dan visibilitas materi untuk HR
                  maupun karyawan peserta per perusahaan klien
                </p>
              </div>
              <button
                type="button"
                className="salleist-btn is-primary"
                onClick={() => {
                  if (showProgramForm) {
                    setShowProgramForm(false);
                    setEditingProgramId(null);
                  } else {
                    openCreateProgramForm();
                  }
                }}
              >
                <Plus size={15} />{" "}
                {showProgramForm ? "Tutup Formulir" : "Tambah Materi Program"}
              </button>
            </section>

            {/* 3 KPI Cards for Programs */}
            <section className="salleist-kpi-grid" aria-label="Metrik Program Kesehatan">
              <article className="salleist-kpi-card is-dark">
                <div className="salleist-kpi-top">
                  <span className="salleist-kpi-label">Total Materi &amp; Panduan Program</span>
                  <div className="salleist-kpi-icon" aria-hidden="true">
                    <BookOpen size={18} />
                  </div>
                </div>
                <div className="salleist-kpi-value">{programs.length} Modul</div>
                <div className="salleist-kpi-foot">
                  <span className="salleist-trend-pos">{publishedProgramsCount} Terbit</span>
                  <span>aktif didistribusikan ke organisasi klien</span>
                </div>
              </article>

              <article className="salleist-kpi-card">
                <div className="salleist-kpi-top">
                  <span className="salleist-kpi-label">Terbuka untuk Karyawan Peserta</span>
                  <div className="salleist-kpi-icon" aria-hidden="true">
                    <Users size={18} />
                  </div>
                </div>
                <div className="salleist-kpi-value">{participantProgramsCount} Panduan</div>
                <div className="salleist-kpi-foot">
                  <span className="salleist-trend-pos">HR &amp; Peserta</span>
                  <span>tampil di Portal HR dan Portal Peserta</span>
                </div>
              </article>

              <article className="salleist-kpi-card">
                <div className="salleist-kpi-top">
                  <span className="salleist-kpi-label">Khusus Koordinasi Internal HR</span>
                  <div className="salleist-kpi-icon" aria-hidden="true">
                    <ShieldCheck size={18} />
                  </div>
                </div>
                <div className="salleist-kpi-value">
                  {programs.filter((p) => p.audienceScope === "HR_ONLY").length} Pedoman
                </div>
                <div className="salleist-kpi-foot">
                  <span className="salleist-trend-pos">Eksklusif HR/PIC</span>
                  <span>hanya tampil pada Ruang HR Perusahaan</span>
                </div>
              </article>
            </section>

            {/* Inline Form: Tambah / Edit Materi Program Kesehatan */}
            {showProgramForm && (
              <section
                className="salleist-card"
                style={{ marginBottom: "20px" }}
                aria-labelledby="prog-form-title"
              >
                <div className="salleist-card-header">
                  <div>
                    <h2 id="prog-form-title" className="salleist-card-title">
                      {editingProgramId
                        ? "Perbarui Materi Program Kesehatan"
                        : "Tambah Materi Program Kesehatan Baru"}
                    </h2>
                    <p className="salleist-card-subtitle">
                      Atur judul panduan, cakupan visibilitas (HR Perusahaan saja vs HR &amp; Karyawan Peserta),
                      serta perusahaan klien yang berhak mengakses
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSaveProgram}>
                  <div className="salleist-form-row">
                    <div className="salleist-field">
                      <label htmlFor="prog-title">Judul Materi / Panduan Program *</label>
                      <input
                        id="prog-title"
                        value={progTitle}
                        onChange={(e) => setProgTitle(e.target.value)}
                        placeholder="Contoh: Panduan Alur Koordinasi Rawat Inap & Cashless"
                        required
                      />
                    </div>
                    <div className="salleist-field">
                      <label htmlFor="prog-category">Kategori Materi *</label>
                      <select
                        id="prog-category"
                        value={progCategory}
                        onChange={(e) => setProgCategory(e.target.value)}
                      >
                        <option value="Panduan Kepesertaan & Cashless">
                          Panduan Kepesertaan &amp; Cashless
                        </option>
                        <option value="Edukasi Manfaat Kesehatan">
                          Edukasi Manfaat Kesehatan
                        </option>
                        <option value="Tata Kelola HR & Evaluasi">
                          Tata Kelola HR &amp; Evaluasi
                        </option>
                        <option value="FAQ Layanan Korporat">FAQ Layanan Korporat</option>
                      </select>
                    </div>
                  </div>

                  <div className="salleist-form-row">
                    <div className="salleist-field">
                      <label htmlFor="prog-audience">Cakupan Visibilitas Audiens *</label>
                      <select
                        id="prog-audience"
                        value={progAudience}
                        onChange={(e) => setProgAudience(e.target.value as ProgramAudienceScope)}
                      >
                        <option value="HR_AND_EMPLOYEE">
                          HR &amp; Karyawan Peserta (Terbuka untuk Peserta Perusahaan)
                        </option>
                        <option value="HR_ONLY">
                          Khusus HR / PIC Perusahaan (Internal Manajemen HR)
                        </option>
                      </select>
                    </div>

                    <div className="salleist-field">
                      <label htmlFor="prog-status">Status Publikasi *</label>
                      <select
                        id="prog-status"
                        value={progPubStatus}
                        onChange={(e) => setProgPubStatus(e.target.value as PublicationStatus)}
                      >
                        <option value="PUBLISHED">Terbit (Tampil di Portal Klien)</option>
                        <option value="DRAFT">Draf (Persiapan Internal)</option>
                        <option value="ARCHIVED">Diarsipkan (Nonaktif)</option>
                      </select>
                    </div>
                  </div>

                  <div className="salleist-field">
                    <label htmlFor="prog-summary">Ringkasan Penjelasan Materi *</label>
                    <textarea
                      id="prog-summary"
                      value={progSummary}
                      onChange={(e) => setProgSummary(e.target.value)}
                      placeholder="Tuliskan penjelasan ringkas mengenai isi panduan dan manfaatnya bagi perusahaan..."
                      required
                    />
                  </div>

                  <div className="salleist-field">
                    <label htmlFor="prog-highlights">
                      Poin-Poin Utama Panduan (Pisahkan dengan baris baru / Enter)
                    </label>
                    <textarea
                      id="prog-highlights"
                      value={progHighlightsText}
                      onChange={(e) => setProgHighlightsText(e.target.value)}
                      placeholder={
                        "Tunjukkan kartu kepesertaan digital dan KTP di meja registrasi RS\nHubungi helpdesk 24 jam apabila memerlukan koordinasi surat jaminan rawat inap"
                      }
                    />
                  </div>

                  <div className="salleist-field">
                    <label>Organisasi Klien yang Diberikan Akses ({progOrgIds.length} dipilih)</label>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
                        gap: "10px",
                        marginTop: "4px",
                      }}
                    >
                      {organizations.map((org) => {
                        const checked = progOrgIds.includes(org.id);
                        return (
                          <label
                            key={org.id}
                            style={{
                              display: "flex",
                              alignItems: "flex-start",
                              gap: "9px",
                              padding: "10px 12px",
                              borderRadius: "10px",
                              border: checked ? "1.5px solid #141416" : "1px solid #e5e7eb",
                              background: checked ? "#f9fafb" : "#ffffff",
                              cursor: "pointer",
                              fontSize: "12.5px",
                              fontWeight: 500,
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleProgramOrgSelection(org.id)}
                              style={{ width: "auto", marginTop: "2px" }}
                            />
                            <div>
                              <div style={{ fontWeight: 600, color: "#111827" }}>
                                {org.name} ({org.code})
                              </div>
                              <div style={{ fontSize: "11px", color: "#6b7280", marginTop: "2px" }}>
                                Status: {orgVerificationLabels[org.verificationStatus]}
                              </div>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="salleist-btn-group">
                    <button type="submit" className="salleist-btn is-primary">
                      {editingProgramId ? "Simpan Perubahan Materi" : "Simpan & Terbitkan Materi"}
                    </button>
                    <button
                      type="button"
                      className="salleist-btn"
                      onClick={() => {
                        setShowProgramForm(false);
                        setEditingProgramId(null);
                      }}
                    >
                      Batal
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* Programs Table Card */}
            <section className="salleist-card" aria-labelledby="prog-table-heading">
              <div className="salleist-card-header">
                <div>
                  <h2 id="prog-table-heading" className="salleist-card-title">
                    Daftar Panduan &amp; Materi Program Kesehatan
                  </h2>
                  <p className="salleist-card-subtitle">
                    Atur visibilitas materi untuk HR Perusahaan maupun Karyawan Peserta serta status
                    publikasinya
                  </p>
                </div>
              </div>

              <div className="salleist-filter-bar">
                <div className="salleist-filter-pills" role="tablist">
                  {(
                    [
                      { key: "ALL", label: `Semua Status (${programs.length})` },
                      {
                        key: "PUBLISHED",
                        label: `Terbit (${
                          programs.filter((p) => p.publicationStatus === "PUBLISHED").length
                        })`,
                      },
                      {
                        key: "DRAFT",
                        label: `Draf (${
                          programs.filter((p) => p.publicationStatus === "DRAFT").length
                        })`,
                      },
                      {
                        key: "ARCHIVED",
                        label: `Diarsipkan (${
                          programs.filter((p) => p.publicationStatus === "ARCHIVED").length
                        })`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      className={`salleist-filter-pill ${progStatusFilter === tab.key ? "is-active" : ""}`}
                      onClick={() => setProgStatusFilter(tab.key)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="salleist-filter-controls">
                  <div className="salleist-select-wrap">
                    <Filter size={14} aria-hidden="true" />
                    <select
                      value={progAudienceFilter}
                      onChange={(e) =>
                        setProgAudienceFilter(e.target.value as ProgramAudienceScope | "ALL")
                      }
                      aria-label="Filter cakupan audiens"
                    >
                      <option value="ALL">Audiens: Semua Cakupan</option>
                      <option value="HR_AND_EMPLOYEE">Audiens: HR &amp; Karyawan Peserta</option>
                      <option value="HR_ONLY">Audiens: Khusus HR Perusahaan</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="salleist-table-wrap">
                <table className="salleist-table salleist-table-top-align">
                  <thead>
                    <tr>
                      <th>Judul &amp; Ringkasan Materi</th>
                      <th>Cakupan Visibilitas</th>
                      <th>Perusahaan Klien Terhubung</th>
                      <th>Status Publikasi</th>
                      <th>Aksi &amp; Pengaturan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPrograms.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: "center", padding: "32px", color: "#6b7280" }}>
                          Tidak ada materi program kesehatan yang cocok dengan filter pencarian.
                        </td>
                      </tr>
                    ) : (
                      filteredPrograms.map((prg) => (
                        <tr key={prg.id}>
                          <td className="salleist-content-cell">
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
                          <td>
                            <span
                              className={`salleist-audience-pill salleist-audience-pill-${prg.audienceScope}`}
                            >
                              {programAudienceLabels[prg.audienceScope]}
                            </span>
                            <span className="salleist-cell-secondary" style={{ marginTop: "5px", whiteSpace: "nowrap" }}>
                              {prg.audienceScope === "HR_AND_EMPLOYEE"
                                ? "Terbuka bagi HR & Peserta"
                                : "Internal HR Perusahaan"}
                            </span>
                          </td>
                          <td>
                            {prg.organizationIds.length === 0 ? (
                              <span className="salleist-cell-secondary">Belum dikaitkan</span>
                            ) : (
                              <div
                                style={{
                                  display: "flex",
                                  flexDirection: "column",
                                  alignItems: "flex-start",
                                  gap: "6px",
                                }}
                              >
                                {prg.organizationIds.map((oid) => {
                                  const orgObj = organizations.find((o) => o.id === oid);
                                  return (
                                    <span key={oid} className="salleist-org-chip">
                                      <Building2 size={11} />
                                      {orgObj ? `${orgObj.name} (${orgObj.code})` : oid}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </td>
                          <td style={{ whiteSpace: "nowrap" }}>
                            <span
                              className={`salleist-status-pill salleist-status-pill-${prg.publicationStatus}`}
                            >
                              <span className="salleist-status-dot" aria-hidden="true" />
                              {publicationStatusLabels[prg.publicationStatus]}
                            </span>
                            <span
                              className="salleist-cell-secondary"
                              style={{ marginTop: "5px", whiteSpace: "nowrap" }}
                            >
                              Diperbarui {formatShortDate(prg.updatedAt)}
                            </span>
                          </td>
                          <td className="salleist-action-cell">
                            <div className="salleist-row-actions">
                              <button
                                type="button"
                                className="salleist-btn-sm"
                                onClick={() => openEditProgramForm(prg)}
                              >
                                <Edit3 size={12} /> Edit
                              </button>
                              {prg.publicationStatus !== "PUBLISHED" ? (
                                <button
                                  type="button"
                                  className="salleist-btn-sm is-primary"
                                  onClick={() => handleChangeProgramStatus(prg.id, "PUBLISHED")}
                                >
                                  Terbitkan
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="salleist-btn-sm"
                                  onClick={() => handleChangeProgramStatus(prg.id, "DRAFT")}
                                >
                                  Jadikan Draf
                                </button>
                              )}
                              {prg.publicationStatus !== "ARCHIVED" && (
                                <button
                                  type="button"
                                  className="salleist-btn-sm"
                                  onClick={() => handleChangeProgramStatus(prg.id, "ARCHIVED")}
                                >
                                  Arsipkan
                                </button>
                              )}
                            </div>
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
            VIEW D: KATALOG LAYANAN & FAQ PUBLIK (TAHAP 4)
           ========================================================= */}
        {activeNav === "SERVICES" && (
          <>
            <section className="salleist-greeting-row" aria-label="Header Katalog Layanan">
              <div className="salleist-greeting">
                <h1>Manajemen Katalog Layanan &amp; FAQ Publik</h1>
                <p>
                  Kelola skema layanan konsultasi korporat yang ditampilkan pada formulir publik serta daftar
                  Pertanyaan Umum (FAQ)
                </p>
              </div>
              <div className="salleist-btn-group">
                {catalogTab === "SERVICES" ? (
                  <button
                    type="button"
                    className="salleist-btn is-primary"
                    onClick={() => {
                      if (showServiceForm) {
                        setShowServiceForm(false);
                        setEditingServiceId(null);
                      } else {
                        openCreateServiceForm();
                      }
                    }}
                  >
                    <Plus size={15} />{" "}
                    {showServiceForm ? "Tutup Formulir" : "Tambah Skema Layanan"}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="salleist-btn is-primary"
                    onClick={() => {
                      if (showFaqForm) {
                        setShowFaqForm(false);
                        setEditingFaqId(null);
                      } else {
                        openCreateFaqForm();
                      }
                    }}
                  >
                    <Plus size={15} /> {showFaqForm ? "Tutup Formulir" : "Tambah Pertanyaan FAQ"}
                  </button>
                )}
              </div>
            </section>

            {/* 3 KPI Cards for Services & FAQ */}
            <section className="salleist-kpi-grid" aria-label="Metrik Katalog Layanan">
              <article className="salleist-kpi-card is-dark">
                <div className="salleist-kpi-top">
                  <span className="salleist-kpi-label">Skema Layanan Konsultasi Aktif</span>
                  <div className="salleist-kpi-icon" aria-hidden="true">
                    <Layers size={18} />
                  </div>
                </div>
                <div className="salleist-kpi-value">{publishedServicesCount} Skema</div>
                <div className="salleist-kpi-foot">
                  <span className="salleist-trend-pos">Tersinkronisasi</span>
                  <span>dengan pilihan layanan di formulir /kontak</span>
                </div>
              </article>

              <article className="salleist-kpi-card">
                <div className="salleist-kpi-top">
                  <span className="salleist-kpi-label">Total Katalog Layanan</span>
                  <div className="salleist-kpi-icon" aria-hidden="true">
                    <ClipboardList size={18} />
                  </div>
                </div>
                <div className="salleist-kpi-value">{services.length} Layanan</div>
                <div className="salleist-kpi-foot">
                  <span className="salleist-trend-pos">
                    {services.filter((s) => s.publicationStatus === "DRAFT").length} Draf
                  </span>
                  <span>dalam penyiapan tim konsultan</span>
                </div>
              </article>

              <article className="salleist-kpi-card">
                <div className="salleist-kpi-top">
                  <span className="salleist-kpi-label">Pertanyaan Umum (FAQ) Terbit</span>
                  <div className="salleist-kpi-icon" aria-hidden="true">
                    <HelpCircle size={18} />
                  </div>
                </div>
                <div className="salleist-kpi-value">{publishedFaqsCount} Butir FAQ</div>
                <div className="salleist-kpi-foot">
                  <span className="salleist-trend-pos">Aktif</span>
                  <span>sebagai referensi literasi calon klien</span>
                </div>
              </article>
            </section>

            {/* Sub-navigation switch: Skema Layanan vs FAQ */}
            <div style={{ display: "flex", gap: "10px", marginBottom: "18px", flexWrap: "wrap" }}>
              <button
                type="button"
                className={`salleist-btn ${catalogTab === "SERVICES" ? "is-primary" : ""}`}
                onClick={() => {
                  setCatalogTab("SERVICES");
                  setShowFaqForm(false);
                }}
              >
                <Layers size={15} /> Skema Layanan Konsultasi ({services.length})
              </button>
              <button
                type="button"
                className={`salleist-btn ${catalogTab === "FAQS" ? "is-primary" : ""}`}
                onClick={() => {
                  setCatalogTab("FAQS");
                  setShowServiceForm(false);
                }}
              >
                <HelpCircle size={15} /> Daftar Pertanyaan Umum / FAQ ({faqs.length})
              </button>
              <Link href="/layanan" className="salleist-btn" style={{ marginLeft: "auto" }}>
                Lihat Halaman Layanan Publik <ArrowRight size={14} />
              </Link>
            </div>

            {/* Form: Tambah / Edit Skema Layanan */}
            {catalogTab === "SERVICES" && showServiceForm && (
              <section
                className="salleist-card"
                style={{ marginBottom: "20px" }}
                aria-labelledby="srv-form-title"
              >
                <div className="salleist-card-header">
                  <div>
                    <h2 id="srv-form-title" className="salleist-card-title">
                      {editingServiceId
                        ? "Perbarui Skema Layanan Konsultasi"
                        : "Tambah Skema Layanan Konsultasi Baru"}
                    </h2>
                    <p className="salleist-card-subtitle">
                      Layanan yang berstatus Terbit akan otomatis tampil sebagai pilihan pada formulir
                      pengajuan konsultasi publik
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSaveService}>
                  <div className="salleist-form-row">
                    <div className="salleist-field">
                      <label htmlFor="srv-name">Nama Skema Layanan *</label>
                      <input
                        id="srv-name"
                        value={srvName}
                        onChange={(e) => setSrvName(e.target.value)}
                        placeholder="Contoh: Sistem Kustom Korporat (Minimal 20 Peserta)"
                        required
                      />
                    </div>
                    <div className="salleist-field">
                      <label htmlFor="srv-category">Kategori Layanan *</label>
                      <select
                        id="srv-category"
                        value={srvCategory}
                        onChange={(e) => setSrvCategory(e.target.value)}
                      >
                        <option value="Skema Kustom Korporat">Skema Kustom Korporat</option>
                        <option value="Skema Paket Terstruktur">Skema Paket Terstruktur</option>
                        <option value="Edukasi & Literasi Peserta">
                          Edukasi &amp; Literasi Peserta
                        </option>
                        <option value="Evaluasi Tata Kelola HR">Evaluasi Tata Kelola HR</option>
                      </select>
                    </div>
                  </div>

                  <div className="salleist-form-row">
                    <div className="salleist-field">
                      <label htmlFor="srv-segment">Segmen Sasaran Perusahaan *</label>
                      <input
                        id="srv-segment"
                        value={srvTargetSegment}
                        onChange={(e) => setSrvTargetSegment(e.target.value)}
                        placeholder="Contoh: Perusahaan menengah & besar (Minimal 20 calon peserta)"
                        required
                      />
                    </div>
                    <div className="salleist-field">
                      <label htmlFor="srv-status">Status Publikasi *</label>
                      <select
                        id="srv-status"
                        value={srvPubStatus}
                        onChange={(e) => setSrvPubStatus(e.target.value as PublicationStatus)}
                      >
                        <option value="PUBLISHED">Terbit (Aktif di Formulir Publik)</option>
                        <option value="DRAFT">Draf (Disembunyikan Sementara)</option>
                        <option value="ARCHIVED">Diarsipkan (Nonaktif)</option>
                      </select>
                    </div>
                  </div>

                  <div className="salleist-field">
                    <label htmlFor="srv-summary">Ringkasan Ruang Lingkup Layanan *</label>
                    <textarea
                      id="srv-summary"
                      value={srvSummary}
                      onChange={(e) => setSrvSummary(e.target.value)}
                      placeholder="Tuliskan penjelasan mengenai cakupan pendampingan konsultasi pada skema ini..."
                      required
                    />
                  </div>

                  <div className="salleist-btn-group">
                    <button type="submit" className="salleist-btn is-primary">
                      {editingServiceId ? "Simpan Perubahan Layanan" : "Simpan Skema Layanan"}
                    </button>
                    <button
                      type="button"
                      className="salleist-btn"
                      onClick={() => {
                        setShowServiceForm(false);
                        setEditingServiceId(null);
                      }}
                    >
                      Batal
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* Form: Tambah / Edit FAQ */}
            {catalogTab === "FAQS" && showFaqForm && (
              <section
                className="salleist-card"
                style={{ marginBottom: "20px" }}
                aria-labelledby="faq-form-title"
              >
                <div className="salleist-card-header">
                  <div>
                    <h2 id="faq-form-title" className="salleist-card-title">
                      {editingFaqId ? "Perbarui Pertanyaan Umum (FAQ)" : "Tambah Pertanyaan Umum (FAQ) Baru"}
                    </h2>
                    <p className="salleist-card-subtitle">
                      Susun penjelasan transparan seputar skema konsultasi, batas kewenangan, dan tata kelola
                      data
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSaveFaq}>
                  <div className="salleist-form-row">
                    <div className="salleist-field">
                      <label htmlFor="faq-cat">Topik / Kategori FAQ *</label>
                      <select
                        id="faq-cat"
                        value={faqCategory}
                        onChange={(e) => setFaqCategory(e.target.value)}
                      >
                        <option value="Skema Program">Skema Program</option>
                        <option value="Kewenangan & Peran">Kewenangan &amp; Peran</option>
                        <option value="Akses Portal Klien">Akses Portal Klien</option>
                        <option value="Privasi & Keamanan">Privasi &amp; Keamanan</option>
                      </select>
                    </div>
                    <div className="salleist-field">
                      <label htmlFor="faq-status">Status Publikasi *</label>
                      <select
                        id="faq-status"
                        value={faqPubStatus}
                        onChange={(e) => setFaqPubStatus(e.target.value as PublicationStatus)}
                      >
                        <option value="PUBLISHED">Terbit</option>
                        <option value="DRAFT">Draf</option>
                        <option value="ARCHIVED">Diarsipkan</option>
                      </select>
                    </div>
                  </div>

                  <div className="salleist-field">
                    <label htmlFor="faq-question">Pertanyaan *</label>
                    <input
                      id="faq-question"
                      value={faqQuestion}
                      onChange={(e) => setFaqQuestion(e.target.value)}
                      placeholder="Contoh: Apa perbedaan Sistem Paket dan Sistem Kustom?"
                      required
                    />
                  </div>

                  <div className="salleist-field">
                    <label htmlFor="faq-answer">Penjelasan Jawaban *</label>
                    <textarea
                      id="faq-answer"
                      value={faqAnswer}
                      onChange={(e) => setFaqAnswer(e.target.value)}
                      placeholder="Tuliskan penjelasan yang jelas, akurat, dan sesuai batas kewenangan konsultasi..."
                      required
                    />
                  </div>

                  <div className="salleist-btn-group">
                    <button type="submit" className="salleist-btn is-primary">
                      {editingFaqId ? "Simpan Perubahan FAQ" : "Simpan Pertanyaan FAQ"}
                    </button>
                    <button
                      type="button"
                      className="salleist-btn"
                      onClick={() => {
                        setShowFaqForm(false);
                        setEditingFaqId(null);
                      }}
                    >
                      Batal
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* Table Card: Services OR FAQs */}
            {catalogTab === "SERVICES" ? (
              <section className="salleist-card" aria-labelledby="srv-table-heading">
                <div className="salleist-card-header">
                  <div>
                    <h2 id="srv-table-heading" className="salleist-card-title">
                      Daftar Skema Layanan Konsultasi
                    </h2>
                    <p className="salleist-card-subtitle">
                      Kelola ketersediaan skema konsultasi dan pantau jumlah permintaan yang masuk per layanan
                    </p>
                  </div>
                </div>

                <div className="salleist-filter-bar">
                  <div className="salleist-filter-pills" role="tablist">
                    {(
                      [
                        { key: "ALL", label: `Semua Status (${services.length})` },
                        {
                          key: "PUBLISHED",
                          label: `Terbit / Aktif (${
                            services.filter((s) => s.publicationStatus === "PUBLISHED").length
                          })`,
                        },
                        {
                          key: "DRAFT",
                          label: `Draf (${
                            services.filter((s) => s.publicationStatus === "DRAFT").length
                          })`,
                        },
                        {
                          key: "ARCHIVED",
                          label: `Diarsipkan (${
                            services.filter((s) => s.publicationStatus === "ARCHIVED").length
                          })`,
                        },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        className={`salleist-filter-pill ${srvStatusFilter === tab.key ? "is-active" : ""}`}
                        onClick={() => setSrvStatusFilter(tab.key)}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="salleist-table-wrap">
                  <table className="salleist-table salleist-table-top-align">
                    <thead>
                      <tr>
                        <th>Skema Layanan &amp; Ruang Lingkup</th>
                        <th>Segmen Sasaran</th>
                        <th>Permintaan Masuk</th>
                        <th>Status Publikasi</th>
                        <th>Aksi &amp; Pengaturan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredServices.length === 0 ? (
                        <tr>
                          <td colSpan={5} style={{ textAlign: "center", padding: "32px", color: "#6b7280" }}>
                            Tidak ada skema layanan yang cocok dengan filter pencarian.
                          </td>
                        </tr>
                      ) : (
                        filteredServices.map((srv) => {
                          const reqCount = consultations.filter(
                            (c) => c.serviceId === srv.id || c.serviceName === srv.name,
                          ).length;
                          return (
                            <tr key={srv.id}>
                              <td className="salleist-content-cell">
                                <div className="salleist-content-meta-row">
                                  <span className="salleist-category-badge">
                                    <Layers size={11} />
                                    {srv.category ?? "Layanan Konsultasi"}
                                  </span>
                                  <span className="salleist-code-tag">#{srv.id}</span>
                                </div>
                                <strong className="salleist-content-title">{srv.name}</strong>
                                <p className="salleist-content-summary">{srv.summary}</p>
                              </td>
                              <td>
                                <span className="salleist-cell-primary">{srv.targetSegment}</span>
                              </td>
                              <td style={{ whiteSpace: "nowrap" }}>
                                <span className="salleist-cell-primary">{reqCount} Pengajuan</span>
                                <span className="salleist-cell-secondary">tercatat di antrean</span>
                              </td>
                              <td style={{ whiteSpace: "nowrap" }}>
                                <span
                                  className={`salleist-status-pill salleist-status-pill-${srv.publicationStatus}`}
                                >
                                  <span className="salleist-status-dot" aria-hidden="true" />
                                  {publicationStatusLabels[srv.publicationStatus]}
                                </span>
                              </td>
                              <td className="salleist-action-cell">
                                <div className="salleist-row-actions">
                                  <button
                                    type="button"
                                    className="salleist-btn-sm"
                                    onClick={() => openEditServiceForm(srv)}
                                  >
                                    <Edit3 size={12} /> Edit
                                  </button>
                                  {srv.publicationStatus !== "PUBLISHED" ? (
                                    <button
                                      type="button"
                                      className="salleist-btn-sm is-primary"
                                      onClick={() => handleChangeServiceStatus(srv.id, "PUBLISHED")}
                                    >
                                      Terbitkan
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      className="salleist-btn-sm"
                                      onClick={() => handleChangeServiceStatus(srv.id, "DRAFT")}
                                    >
                                      Jadikan Draf
                                    </button>
                                  )}
                                  {srv.publicationStatus !== "ARCHIVED" && (
                                    <button
                                      type="button"
                                      className="salleist-btn-sm"
                                      onClick={() => handleChangeServiceStatus(srv.id, "ARCHIVED")}
                                    >
                                      Arsipkan
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            ) : (
              <section className="salleist-card" aria-labelledby="faq-table-heading">
                <div className="salleist-card-header">
                  <div>
                    <h2 id="faq-table-heading" className="salleist-card-title">
                      Daftar Pertanyaan Umum (FAQ Publik)
                    </h2>
                    <p className="salleist-card-subtitle">
                      Kelola daftar pertanyaan dan penjelasan edukasi yang menjadi acuan informasi publik
                    </p>
                  </div>
                </div>

                <div className="salleist-table-wrap">
                  <table className="salleist-table salleist-table-top-align">
                    <thead>
                      <tr>
                        <th>Topik</th>
                        <th>Pertanyaan &amp; Penjelasan Jawaban</th>
                        <th>Status Publikasi</th>
                        <th>Aksi &amp; Pengaturan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredFaqs.map((item) => (
                        <tr key={item.id}>
                          <td style={{ whiteSpace: "nowrap" }}>
                            <span className="salleist-category-badge">
                              <HelpCircle size={11} />
                              {item.category}
                            </span>
                          </td>
                          <td className="salleist-content-cell">
                            <strong className="salleist-content-title">{item.question}</strong>
                            <p className="salleist-content-summary">{item.answer}</p>
                          </td>
                          <td style={{ whiteSpace: "nowrap" }}>
                            <span
                              className={`salleist-status-pill salleist-status-pill-${item.publicationStatus}`}
                            >
                              <span className="salleist-status-dot" aria-hidden="true" />
                              {publicationStatusLabels[item.publicationStatus]}
                            </span>
                          </td>
                          <td className="salleist-action-cell">
                            <div className="salleist-row-actions">
                              <button
                                type="button"
                                className="salleist-btn-sm"
                                onClick={() => openEditFaqForm(item)}
                              >
                                <Edit3 size={12} /> Edit
                              </button>
                              {item.publicationStatus !== "PUBLISHED" ? (
                                <button
                                  type="button"
                                  className="salleist-btn-sm is-primary"
                                  onClick={() => handleChangeFaqStatus(item.id, "PUBLISHED")}
                                >
                                  Terbitkan
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="salleist-btn-sm"
                                  onClick={() => handleChangeFaqStatus(item.id, "DRAFT")}
                                >
                                  Jadikan Draf
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}

        {/* =========================================================
            VIEW C: OVERVIEW, ANTREAN KONSULTASI, & DUPLIKASI (TAHAP 1)
           ========================================================= */}
        {(activeNav === "OVERVIEW" || activeNav === "QUEUE" || activeNav === "DUPLICATES") && (
          <>
            {/* Greeting Section */}
            <section className="salleist-greeting-row" aria-label="Sapaan">
              <div className="salleist-greeting">
                <h1>
                  Selamat datang kembali,{" "}
                  {activeAdmin.name.toLowerCase() === "neo agency"
                    ? "Neo Agency"
                    : activeAdmin.name.split(" ")[0]}
                  !
                </h1>
                <p>
                  {activeAdmin.title} — Berikut ringkasan perkembangan permintaan konsultasi korporat hari
                  ini
                </p>
              </div>
            </section>

            {/* Row 1: 3 KPI Metric Cards */}
            <section className="salleist-kpi-grid" aria-label="Ringkasan Metrik">
              <article className="salleist-kpi-card is-dark">
                <div className="salleist-kpi-top">
                  <span className="salleist-kpi-label">Total Permintaan Konsultasi</span>
                  <div className="salleist-kpi-icon" aria-hidden="true">
                    <Database size={18} />
                  </div>
                </div>
                <div className="salleist-kpi-value">{totalRequestsCount} Pengajuan</div>
                <div className="salleist-kpi-foot">
                  <span className="salleist-trend-pos">+18.4%</span>
                  <span>dibandingkan periode bulan lalu</span>
                </div>
              </article>

              <article className="salleist-kpi-card">
                <div className="salleist-kpi-top">
                  <span className="salleist-kpi-label">Menunggu Tinjauan Awal</span>
                  <div className="salleist-kpi-icon" aria-hidden="true">
                    <ClipboardList size={18} />
                  </div>
                </div>
                <div className="salleist-kpi-value">{needsAttentionCount} Antrean</div>
                <div className="salleist-kpi-foot">
                  <span className={duplicateCount > 0 ? "salleist-trend-warn" : "salleist-trend-pos"}>
                    {duplicateCount} pengajuan serupa
                  </span>
                  <span>perlu pemeriksaan konsultan</span>
                </div>
              </article>

              <article className="salleist-kpi-card">
                <div className="salleist-kpi-top">
                  <span className="salleist-kpi-label">Organisasi Klien Terhubung</span>
                  <div className="salleist-kpi-icon" aria-hidden="true">
                    <Building2 size={18} />
                  </div>
                </div>
                <div className="salleist-kpi-value">{activeOrgAccessCount} Perusahaan</div>
                <div className="salleist-kpi-foot">
                  <span className="salleist-trend-pos">{verifiedOrgsCount} Terverifikasi</span>
                  <span>dari total {organizations.length} organisasi klien</span>
                </div>
              </article>
            </section>

            {/* Row 2: Middle 2-Column Section (Dual Curve Chart + Service Distribution) */}
            {activeNav === "OVERVIEW" && (
              <section className="salleist-mid-grid" aria-label="Grafik dan Layanan">
                <article className="salleist-card">
                  <div className="salleist-card-header">
                    <div>
                      <h2 className="salleist-card-title">Tren Permintaan &amp; Penyelesaian</h2>
                      <p className="salleist-card-subtitle">
                        Perbandingan penyelesaian tindak lanjut terhadap antrean pengajuan masuk
                      </p>
                    </div>
                    <div className="salleist-chart-legend">
                      <span className="salleist-legend-item">
                        <span className="salleist-legend-dot" style={{ background: "#10b981" }} />
                        Tindak Lanjut Selesai (▲)
                      </span>
                      <span className="salleist-legend-item">
                        <span className="salleist-legend-dot" style={{ background: "#ef4444" }} />
                        Antrean Pengajuan (▼)
                      </span>
                    </div>
                  </div>

                  <div className="salleist-chart-wrap">
                    <div className="salleist-chart-tooltip">
                      <strong>Ringkasan • {activeMonthPoint.label}</strong>
                      <div className="salleist-chart-tooltip-row">
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                          <TrendingUp size={13} color="#10b981" /> Selesai
                        </span>
                        <span style={{ color: "#10b981", fontWeight: 700 }}>
                          {activeMonthPoint.completed} ({activeMonthPoint.compDelta >= 0 ? "+" : ""}
                          {activeMonthPoint.compDelta})
                        </span>
                      </div>
                      <div className="salleist-chart-tooltip-row">
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                          <TrendingDown size={13} color="#ef4444" /> Antrean
                        </span>
                        <span style={{ color: "#ef4444", fontWeight: 700 }}>
                          {activeMonthPoint.incoming} ({activeMonthPoint.inDelta >= 0 ? "+" : ""}
                          {activeMonthPoint.inDelta})
                        </span>
                      </div>
                    </div>

                    <svg
                      className="salleist-chart-svg"
                      viewBox="0 0 640 215"
                      role="img"
                      aria-label="Grafik tren permintaan konsultasi"
                    >
                      <defs>
                        <linearGradient id="neoGradUpGreen" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
                          <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                        </linearGradient>
                        <linearGradient id="neoGradDownRed" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#ef4444" stopOpacity="0.16" />
                          <stop offset="100%" stopColor="#ef4444" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>

                      {Y_AXIS_TICKS.map((tick) => {
                        const y = valueToY(tick);
                        return (
                          <g key={tick}>
                            <text x="6" y={y + 4} fill="#9ca3af" fontSize="11" fontWeight="500">
                              {tick}
                            </text>
                            <line
                              x1="42"
                              y1={y}
                              x2="620"
                              y2={y}
                              stroke="#f1f3f5"
                              strokeWidth="1"
                            />
                          </g>
                        );
                      })}

                      <path d={incomingSpline.areaPath} fill="url(#neoGradDownRed)" />
                      <path
                        d={incomingSpline.linePath}
                        fill="none"
                        stroke="#ef4444"
                        strokeWidth="2.3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />

                      <path d={completedSpline.areaPath} fill="url(#neoGradUpGreen)" />
                      <path
                        d={completedSpline.linePath}
                        fill="none"
                        stroke="#10b981"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />

                      {chartPoints.map((pt) => {
                        const isSelected = pt.idx === selectedMonthIdx;
                        return (
                          <g
                            key={pt.month}
                            style={{ cursor: "pointer" }}
                            onClick={() => setSelectedMonthIdx(pt.idx)}
                          >
                            {isSelected && (
                              <line
                                x1={pt.x}
                                y1="30"
                                x2={pt.x}
                                y2="180"
                                stroke="#d1d5db"
                                strokeDasharray="4 4"
                                strokeWidth="1.2"
                              />
                            )}
                            <circle
                              cx={pt.x}
                              cy={pt.yIn}
                              r={isSelected ? 5 : 3.5}
                              fill="#ffffff"
                              stroke="#ef4444"
                              strokeWidth="2.2"
                            />
                            <circle
                              cx={pt.x}
                              cy={pt.yComp}
                              r={isSelected ? 5 : 3.5}
                              fill="#ffffff"
                              stroke="#10b981"
                              strokeWidth="2.4"
                            />
                            <text
                              x={pt.x}
                              y="202"
                              textAnchor="middle"
                              fill={isSelected ? "#111827" : "#6b7280"}
                              fontSize="11.5"
                              fontWeight={isSelected ? "600" : "500"}
                            >
                              {pt.month}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </article>

                {/* Right Card: Layanan Konsultasi Terpopuler */}
                <article className="salleist-card">
                  <div className="salleist-card-header">
                    <div>
                      <h2 className="salleist-card-title">Layanan Konsultasi Terpopuler</h2>
                      <p className="salleist-card-subtitle">Skema program kesehatan karyawan</p>
                    </div>
                    <Link href="/layanan" className="salleist-btn">
                      Lihat Semua
                    </Link>
                  </div>

                  <div className="salleist-top-list">
                    {serviceMetrics.map((srv) => (
                      <div key={srv.id} className="salleist-top-item">
                        <div className="salleist-top-item-left">
                          <div className="salleist-top-thumb" aria-hidden="true">
                            <Layers size={18} />
                          </div>
                          <div className="salleist-top-meta">
                            <strong>{srv.name}</strong>
                            <small>{srv.count} Permintaan Konsultasi</small>
                          </div>
                        </div>
                        <div className="salleist-top-item-right">
                          <span className="salleist-avail-tag">• Tersedia</span>
                          <small>{srv.activeCount} dalam proses</small>
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              </section>
            )}

            {/* Row 3: Bottom Main Consultation Queue Table */}
            <section id="antrean-konsultasi" className="salleist-card" aria-labelledby="queue-heading">
              <div className="salleist-card-header">
                <div>
                  <h2 id="queue-heading" className="salleist-card-title">
                    Permintaan Konsultasi Terbaru
                  </h2>
                </div>

                <div className="salleist-btn-group">
                  <select
                    value={assigneeFilter}
                    onChange={(e) => setAssigneeFilter(e.target.value)}
                    className="salleist-btn"
                    aria-label="Filter berdasarkan konsultan PIC"
                  >
                    <option value="ALL">Semua Konsultan</option>
                    <option value="UNASSIGNED">Belum Ditugaskan</option>
                    {availableConsultants.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    className={`salleist-btn ${duplicateOnly ? "is-active-filter" : ""}`}
                    onClick={() => setDuplicateOnly((prev) => !prev)}
                  >
                    <Filter size={14} /> Filter Serupa
                  </button>

                  <button type="button" className="salleist-btn" onClick={handleExportCsv}>
                    <Download size={14} /> Ekspor
                  </button>
                </div>
              </div>

              {/* Status Filter Pills */}
              <div className="salleist-filter-bar">
                <div className="salleist-filter-pills" role="tablist" aria-label="Filter status permintaan">
                  {(
                    [
                      { key: "ALL", label: `Semua (${consultations.length})` },
                      {
                        key: "NEW",
                        label: `Baru (${consultations.filter((c) => c.status === "NEW").length})`,
                      },
                      {
                        key: "IN_REVIEW",
                        label: `Dalam Peninjauan (${
                          consultations.filter((c) => c.status === "IN_REVIEW").length
                        })`,
                      },
                      {
                        key: "ASSIGNED",
                        label: `Ditugaskan (${
                          consultations.filter((c) => c.status === "ASSIGNED").length
                        })`,
                      },
                      {
                        key: "IN_FOLLOW_UP",
                        label: `Dalam Tindak Lanjut (${
                          consultations.filter((c) => c.status === "IN_FOLLOW_UP").length
                        })`,
                      },
                      {
                        key: "COMPLETED",
                        label: `Selesai (${
                          consultations.filter((c) => c.status === "COMPLETED").length
                        })`,
                      },
                      {
                        key: "CLOSED",
                        label: `Ditutup (${consultations.filter((c) => c.status === "CLOSED").length})`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      className={`salleist-filter-pill ${statusFilter === tab.key ? "is-active" : ""}`}
                      onClick={() => setStatusFilter(tab.key)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Table */}
              <div className="salleist-table-wrap">
                <table className="salleist-table">
                  <thead>
                    <tr>
                      <th>No. Referensi</th>
                      <th>Perusahaan &amp; Pemohon</th>
                      <th>Layanan &amp; Kebutuhan</th>
                      <th>Tanggal Masuk</th>
                      <th>Konsultan PIC</th>
                      <th>Status</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredConsultations.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          style={{ textAlign: "center", padding: "36px 16px", color: "#6b7280" }}
                        >
                          Tidak ada permintaan konsultasi yang cocok dengan kriteria pencarian.
                        </td>
                      </tr>
                    ) : (
                      filteredConsultations.map((req) => {
                        const isSelected = req.id === selectedRequestId;
                        return (
                          <tr
                            key={req.id}
                            className={isSelected ? "is-selected" : ""}
                            onClick={() => openRequestDrawer(req, "DETAIL")}
                          >
                            <td>
                              <span className="salleist-ref-id">#{req.id}</span>
                            </td>
                            <td>
                              <span className="salleist-cell-primary">{req.companyName}</span>
                              <span className="salleist-cell-secondary">{req.requesterName}</span>
                            </td>
                            <td style={{ maxWidth: "310px" }}>
                              <span className="salleist-cell-primary">{req.serviceName}</span>
                              <span className="salleist-cell-secondary">{req.subject}</span>
                              {req.reviewFlag === "POSSIBLE_DUPLICATE" && (
                                <span className="salleist-dup-indicator">
                                  <AlertTriangle size={12} /> Perlu verifikasi kemiripan
                                </span>
                              )}
                            </td>
                            <td style={{ whiteSpace: "nowrap", color: "#4b5563", fontSize: "12.5px" }}>
                              {formatShortDate(req.createdAt)}
                            </td>
                            <td>
                              {req.assignedTo ? (
                                <span className="salleist-cell-primary">{req.assignedTo}</span>
                              ) : (
                                <span className="salleist-cell-secondary">Belum ditugaskan</span>
                              )}
                            </td>
                            <td>
                              <span className={`salleist-status-pill salleist-status-pill-${req.status}`}>
                                <span className="salleist-status-dot" aria-hidden="true" />
                                {statusLabels[req.status]}
                              </span>
                            </td>
                            <td
                              className="salleist-action-cell"
                              onClick={(e) => {
                                e.stopPropagation();
                                openRequestDrawer(req, "DETAIL");
                              }}
                            >
                              <button
                                type="button"
                                className="salleist-dots-btn"
                                aria-label={`Kelola permintaan ${req.id}`}
                              >
                                <MoreHorizontal size={17} />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Slide-Over Detail & Handling Drawer */}
      {selectedRequest && (
        <div
          className="salleist-drawer-backdrop"
          onClick={() => setSelectedRequestId(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-req-title"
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
                <h2 id="drawer-req-title">{selectedRequest.subject}</h2>
                <p>
                  {selectedRequest.companyName} — {selectedRequest.requesterName} (
                  {selectedRequest.requesterEmail})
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

            <div className="salleist-drawer-tabs" role="tablist">
              <button
                type="button"
                className={`salleist-drawer-tab ${drawerTab === "DETAIL" ? "is-active" : ""}`}
                onClick={() => {
                  setDrawerTab("DETAIL");
                  setFeedback(null);
                }}
              >
                Rincian
              </button>
              <button
                type="button"
                className={`salleist-drawer-tab ${drawerTab === "ASSIGN_STATUS" ? "is-active" : ""}`}
                onClick={() => {
                  setDrawerTab("ASSIGN_STATUS");
                  setFeedback(null);
                }}
              >
                Penugasan &amp; Status
              </button>
              <button
                type="button"
                className={`salleist-drawer-tab ${drawerTab === "FOLLOW_UP" ? "is-active" : ""}`}
                onClick={() => {
                  setDrawerTab("FOLLOW_UP");
                  setFeedback(null);
                }}
              >
                Tindak Lanjut ({selectedRequest.followUps.length})
              </button>
              <button
                type="button"
                className={`salleist-drawer-tab ${drawerTab === "ORG_ACCESS" ? "is-active" : ""}`}
                onClick={() => {
                  setDrawerTab("ORG_ACCESS");
                  setFeedback(null);
                }}
              >
                Akses Organisasi
              </button>
            </div>

            <div className="salleist-drawer-body">
              {feedback && (
                <div
                  className={`salleist-feedback-banner ${feedback.type === "error" ? "is-error" : ""}`}
                  role="status"
                >
                  <span>{feedback.text}</span>
                  <button
                    type="button"
                    onClick={() => setFeedback(null)}
                    style={{ background: "none", border: 0, cursor: "pointer", color: "inherit" }}
                  >
                    <X size={15} />
                  </button>
                </div>
              )}

              {!canModifySelectedRequest && (
                <div className="salleist-feedback-banner" role="note">
                  <span>
                    Mode Baca: Pengajuan ini ditangani oleh{" "}
                    <strong>{selectedRequest.assignedTo ?? "Lead Consultant"}</strong>. Anda masuk sebagai{" "}
                    <strong>{activeAdmin.name}</strong>.
                  </span>
                </div>
              )}

              {/* TAB 1: Rincian */}
              {drawerTab === "DETAIL" && (
                <>
                  {selectedRequest.reviewFlag === "POSSIBLE_DUPLICATE" && (
                    <div className="salleist-dup-alert-box">
                      <h4>
                        <AlertTriangle size={16} /> Pemeriksaan Pengajuan Serupa
                      </h4>
                      <p>
                        Pengajuan ini memiliki kesamaan alamat email pemohon, layanan, dan subjek dengan
                        nomor referensi <strong>#{selectedRequest.duplicateOfRequestId ?? "Sebelumnya"}</strong>{" "}
                        dalam 24 jam terakhir. Silakan tinjau perbandingan pesan berikut:
                      </p>

                      {duplicateReferenceRequest && (
                        <div
                          style={{
                            background: "#ffffff",
                            border: "1px solid #e4e4e7",
                            borderRadius: "9px",
                            padding: "11px 13px",
                            marginBottom: "12px",
                            fontSize: "12px",
                            color: "#374151",
                          }}
                        >
                          <strong>Pengajuan Sebelumnya (#{duplicateReferenceRequest.id}):</strong>
                          <div style={{ marginTop: "4px" }}>
                            Status: <strong>{statusLabels[duplicateReferenceRequest.status]}</strong> | Waktu:{" "}
                            {formatFullDate(duplicateReferenceRequest.createdAt)}
                          </div>
                          <div style={{ marginTop: "4px", color: "#4b5563" }}>
                            Pesan: &ldquo;{duplicateReferenceRequest.message}&rdquo;
                          </div>
                        </div>
                      )}

                      {canModifySelectedRequest && (
                        <div className="salleist-btn-group">
                          <button
                            type="button"
                            className="salleist-btn is-primary"
                            onClick={() => handleResolveDuplicate("MARK_REVIEWED")}
                          >
                            <CheckCircle2 size={14} /> Tandai Sudah Ditinjau &amp; Lanjutkan
                          </button>
                          <button
                            type="button"
                            className="salleist-btn"
                            onClick={() => handleResolveDuplicate("CLOSE_DUPLICATE")}
                          >
                            Tutup sebagai Pengajuan Duplikat
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="salleist-section-box">
                    <h3>Informasi Pengajuan Konsultasi</h3>
                    <p>Rincian profil perusahaan, kontak pemohon, dan kebutuhan manfaat yang disampaikan.</p>

                    <div className="salleist-meta-grid">
                      <div className="salleist-meta-item">
                        <span>Nomor Referensi</span>
                        <strong>#{selectedRequest.id}</strong>
                      </div>
                      <div className="salleist-meta-item">
                        <span>Skema Layanan</span>
                        <strong>{selectedRequest.serviceName}</strong>
                      </div>
                      <div className="salleist-meta-item">
                        <span>Nama Perusahaan</span>
                        <strong>{selectedRequest.companyName}</strong>
                      </div>
                      <div className="salleist-meta-item">
                        <span>Nama Pemohon (PIC)</span>
                        <strong>{selectedRequest.requesterName}</strong>
                      </div>
                      <div className="salleist-meta-item">
                        <span>Alamat Email</span>
                        <strong>{selectedRequest.requesterEmail}</strong>
                      </div>
                      <div className="salleist-meta-item">
                        <span>Nomor Telepon</span>
                        <strong>{selectedRequest.requesterPhone ?? "Tidak dicantumkan"}</strong>
                        {selectedRequest.requesterPhone && (
                          <div style={{ marginTop: "6px" }}>
                            <a
                              href={`https://wa.me/${selectedRequest.requesterPhone.replace(/\D/g, "").replace(/^0/, "62")}?text=${encodeURIComponent(
                                `Halo Bapak/Ibu ${selectedRequest.requesterName}, saya ${activeAdmin.name} dari Neo Agency. Saya ingin menindaklanjuti pengajuan konsultasi ${selectedRequest.companyName || "perusahaan Anda"} (ref. ${selectedRequest.id}). Apakah ada waktu untuk mendiskusikan kebutuhan manfaat kesehatan tim Anda?`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="salleist-whatsapp-btn"
                              title="Hubungi PIC via WhatsApp"
                            >
                              <MessageCircle size={13} aria-hidden="true" />
                              <span>Hubungi via WhatsApp</span>
                            </a>
                          </div>
                        )}
                      </div>
                      <div className="salleist-meta-item">
                        <span>Waktu Pengajuan</span>
                        <strong>{formatFullDate(selectedRequest.createdAt)}</strong>
                      </div>
                      <div className="salleist-meta-item">
                        <span>Pembaruan Terakhir</span>
                        <strong>{formatFullDate(selectedRequest.updatedAt)}</strong>
                      </div>
                    </div>

                    <div className="salleist-message-box">
                      <strong style={{ display: "block", marginBottom: "6px", fontSize: "12px" }}>
                        Pesan &amp; Kebutuhan Perusahaan:
                      </strong>
                      {selectedRequest.message}
                    </div>
                  </div>

                  <div className="salleist-section-box">
                    <h3>Ringkasan Penanganan</h3>
                    <p>Status penugasan konsultan dan keterkaitan akses ruang organisasi.</p>
                    <div className="salleist-meta-grid">
                      <div className="salleist-meta-item">
                        <span>Konsultan Penanggung Jawab</span>
                        <strong>{selectedRequest.assignedTo ?? "Belum ditugaskan"}</strong>
                      </div>
                      <div className="salleist-meta-item">
                        <span>Status Pemeriksaan</span>
                        <strong>{reviewFlagLabels[selectedRequest.reviewFlag]}</strong>
                      </div>
                      <div className="salleist-meta-item">
                        <span>Organisasi Terkait</span>
                        <strong>
                          {selectedRequest.orgAccess?.organizationName ?? "Belum dikaitkan ke organisasi"}
                        </strong>
                      </div>
                      <div className="salleist-meta-item">
                        <span>Akses Ruang HR Perusahaan</span>
                        <strong>
                          {selectedRequest.orgAccess?.accessStatus === "ACTIVE"
                            ? "Aktif Disetujui"
                            : selectedRequest.orgAccess?.accessStatus === "REVOKED"
                              ? "Dicabut"
                              : "Belum Diaktifkan"}
                        </strong>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* TAB 2: Penugasan & Status */}
              {drawerTab === "ASSIGN_STATUS" && (
                <>
                  <div className="salleist-section-box">
                    <h3>Penugasan Konsultan Penanggung Jawab</h3>
                    <p>
                      Pilih konsultan internal yang menangani pengajuan ini. Apabila terdapat konsultan
                      sebelumnya, penugasan lama otomatis tercatat sebagai dialihkan.
                    </p>

                    <form onSubmit={handleAssignConsultant}>
                      <div className="salleist-field">
                        <label htmlFor="assign-select">Pilih Konsultan PIC</label>
                        <select
                          id="assign-select"
                          value={selectedConsultantId}
                          onChange={(e) => setSelectedConsultantId(e.target.value)}
                          disabled={!activeAdmin.isLead}
                        >
                          {availableConsultants.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} — {c.title}
                            </option>
                          ))}
                        </select>
                      </div>

                      <label
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          fontSize: "12px",
                          color: "#374151",
                          marginBottom: "14px",
                          cursor: activeAdmin.isLead ? "pointer" : "not-allowed",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={autoSetAssignedStatus}
                          onChange={(e) => setAutoSetAssignedStatus(e.target.checked)}
                          disabled={!activeAdmin.isLead}
                        />
                        Otomatis perbarui status pengajuan menjadi <strong>Ditugaskan</strong>
                      </label>

                      <button
                        type="submit"
                        className="salleist-btn is-primary"
                        disabled={!activeAdmin.isLead}
                      >
                        <UserCheck size={15} /> Simpan Penugasan
                      </button>
                    </form>

                    {selectedRequest.assignments.length > 0 && (
                      <ul className="salleist-timeline-list">
                        {selectedRequest.assignments.map((asg) => (
                          <li key={asg.id} className="salleist-timeline-item">
                            <div className="salleist-timeline-top">
                              <strong>
                                {asg.assignedToName} <small>({asg.assignedToRole})</small>
                              </strong>
                              <span
                                className={`salleist-visibility-tag ${
                                  asg.assignmentStatus === "ACTIVE"
                                    ? "salleist-visibility-SHARED"
                                    : "salleist-visibility-INTERNAL"
                                }`}
                              >
                                {asg.assignmentStatus === "ACTIVE"
                                  ? "Aktif"
                                  : asg.assignmentStatus === "REASSIGNED"
                                    ? "Dialihkan"
                                    : "Selesai"}
                              </span>
                            </div>
                            <div style={{ color: "#6b7280", fontSize: "11.5px" }}>
                              Ditugaskan oleh {asg.assignedByName} pada {formatFullDate(asg.assignedAt)}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="salleist-section-box">
                    <h3>Pembaruan Status Konsultasi</h3>
                    <p>
                      Perbarui tahapan penanganan pengajuan. Alasan wajib dicantumkan apabila pengajuan
                      ditutup.
                    </p>

                    <form onSubmit={handleUpdateStatus}>
                      <div className="salleist-form-row">
                        <div className="salleist-field">
                          <label htmlFor="status-select">Status Penanganan</label>
                          <select
                            id="status-select"
                            value={nextStatus}
                            onChange={(e) => setNextStatus(e.target.value as ConsultationStatus)}
                            disabled={!canModifySelectedRequest}
                          >
                            <option value="NEW">Baru</option>
                            <option value="IN_REVIEW">Dalam Peninjauan</option>
                            <option value="ASSIGNED">Ditugaskan</option>
                            <option value="IN_FOLLOW_UP">Dalam Tindak Lanjut</option>
                            <option value="COMPLETED">Selesai</option>
                            <option value="CLOSED">Ditutup</option>
                          </select>
                        </div>

                        <div className="salleist-field">
                          <label htmlFor="status-actor">Diperbarui Oleh</label>
                          <input id="status-actor" value={activeAdmin.name} disabled />
                        </div>
                      </div>

                      <div className="salleist-field">
                        <label htmlFor="status-reason">
                          Keterangan / Alasan Perubahan {nextStatus === "CLOSED" ? "(Wajib Diisi *)" : ""}
                        </label>
                        <textarea
                          id="status-reason"
                          value={statusReason}
                          onChange={(e) => setStatusReason(e.target.value)}
                          placeholder={
                            nextStatus === "CLOSED"
                              ? "Tuliskan alasan penutupan permintaan konsultasi..."
                              : "Tuliskan keterangan tahapan saat ini..."
                          }
                          required={nextStatus === "CLOSED"}
                          disabled={!canModifySelectedRequest}
                        />
                      </div>

                      <button
                        type="submit"
                        className="salleist-btn is-primary"
                        disabled={!canModifySelectedRequest}
                      >
                        Simpan Status
                      </button>
                    </form>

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
                            <div style={{ color: "#6b7280", fontSize: "11px", marginTop: "3px" }}>
                              Oleh: {sh.changedByName}
                            </div>
                          </li>
                        ))}
                    </ul>
                  </div>
                </>
              )}

              {/* TAB 3: Catatan Tindak Lanjut */}
              {drawerTab === "FOLLOW_UP" && (
                <div className="salleist-section-box">
                  <h3>Catatan Tindak Lanjut Konsultasi</h3>
                  <p>
                    Tambahkan catatan koordinasi tim internal atau ringkasan perkembangan resmi yang
                    dibagikan kepada perwakilan HR perusahaan.
                  </p>

                  <form onSubmit={handleAddFollowUp}>
                    <div className="salleist-field">
                      <label htmlFor="fup-visibility">Visibilitas Catatan</label>
                      <select
                        id="fup-visibility"
                        value={followUpVisibility}
                        onChange={(e) => setFollowUpVisibility(e.target.value as VisibilityScope)}
                        disabled={!canModifySelectedRequest}
                      >
                        <option value="INTERNAL">Catatan Internal (Hanya Tim Neo Agency)</option>
                        <option value="SHARED">Ringkasan Bersama (Dibagikan ke HR Perusahaan)</option>
                      </select>
                    </div>

                    <div className="salleist-field">
                      <label htmlFor="fup-note">Isi Catatan</label>
                      <textarea
                        id="fup-note"
                        value={followUpNote}
                        onChange={(e) => setFollowUpNote(e.target.value)}
                        placeholder={
                          followUpVisibility === "INTERNAL"
                            ? "Tuliskan catatan evaluasi internal atau persiapan materi konsultasi..."
                            : "Tuliskan ringkasan tindak lanjut yang dapat dilihat oleh HR perusahaan..."
                        }
                        required
                        disabled={!canModifySelectedRequest}
                      />
                    </div>

                    <button
                      type="submit"
                      className="salleist-btn is-primary"
                      disabled={!canModifySelectedRequest}
                    >
                      Simpan Catatan Tindak Lanjut
                    </button>
                  </form>

                  <ul className="salleist-timeline-list">
                    {selectedRequest.followUps.length === 0 ? (
                      <li className="salleist-timeline-item" style={{ color: "#6b7280" }}>
                        Belum ada catatan tindak lanjut pada pengajuan ini.
                      </li>
                    ) : (
                      selectedRequest.followUps.map((fup) => (
                        <li key={fup.id} className="salleist-timeline-item">
                          <div className="salleist-timeline-top">
                            <strong>
                              {fup.actorName} <small>({fup.actorRole})</small>
                            </strong>
                            <span className={`salleist-visibility-tag salleist-visibility-${fup.visibility}`}>
                              {fup.visibility === "SHARED" ? "Dibagikan ke HR" : "Internal"}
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
              )}

              {/* TAB 4: Akses Organisasi */}
              {drawerTab === "ORG_ACCESS" && (
                <div className="salleist-section-box">
                  <h3>Keterkaitan &amp; Akses Organisasi Klien</h3>
                  <p>
                    Kaitkan pengajuan konsultasi dengan profil organisasi yang telah terverifikasi agar
                    perwakilan HR perusahaan dapat memantau perkembangan melalui Ruang HR.
                  </p>

                  <div className="salleist-field">
                    <label htmlFor="org-select">Organisasi Klien</label>
                    <select
                      id="org-select"
                      value={selectedOrgId}
                      onChange={(e) => setSelectedOrgId(e.target.value)}
                      disabled={!activeAdmin.isLead}
                    >
                      {organizations.map((org) => (
                        <option key={org.id} value={org.id}>
                          {org.name} — {orgVerificationLabels[org.verificationStatus]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="salleist-field">
                    <label htmlFor="org-verif-note">Catatan Verifikasi Identitas Organisasi</label>
                    <textarea
                      id="org-verif-note"
                      value={orgVerificationNote}
                      onChange={(e) => setOrgVerificationNote(e.target.value)}
                      placeholder="Tuliskan dasar verifikasi kecocokan domain email atau identitas PIC perusahaan..."
                      disabled={!activeAdmin.isLead}
                    />
                  </div>

                  <div className="salleist-btn-group">
                    <button
                      type="button"
                      className="salleist-btn is-primary"
                      onClick={() => handleOrgAccessAction("ACTIVE")}
                      disabled={!activeAdmin.isLead}
                    >
                      <ShieldCheck size={15} /> Setujui &amp; Aktifkan Akses Organisasi
                    </button>

                    {selectedRequest.orgAccess && (
                      <button
                        type="button"
                        className="salleist-btn"
                        onClick={() => handleOrgAccessAction("REVOKED")}
                        disabled={!activeAdmin.isLead}
                      >
                        Cabut Akses
                      </button>
                    )}
                  </div>

                  {selectedRequest.orgAccess && (
                    <div
                      style={{
                        marginTop: "16px",
                        padding: "14px",
                        borderRadius: "10px",
                        background: "#f9fafb",
                        border: "1px solid #eceef2",
                        fontSize: "12.5px",
                      }}
                    >
                      <strong>Status Akses Saat Ini:</strong>
                      <div style={{ marginTop: "6px" }}>
                        Organisasi: <strong>{selectedRequest.orgAccess.organizationName}</strong>
                      </div>
                      <div style={{ marginTop: "4px" }}>
                        Status:{" "}
                        <strong>
                          {selectedRequest.orgAccess.accessStatus === "ACTIVE"
                            ? "Aktif Disetujui"
                            : "Dicabut"}
                        </strong>
                      </div>
                      <div style={{ marginTop: "4px" }}>
                        Catatan Verifikasi: {selectedRequest.orgAccess.verificationNote}
                      </div>
                      <div style={{ marginTop: "4px", color: "#6b7280", fontSize: "11.5px" }}>
                        Diperbarui oleh {selectedRequest.orgAccess.approvedByName} pada{" "}
                        {selectedRequest.orgAccess.approvedAt
                          ? formatFullDate(selectedRequest.orgAccess.approvedAt)
                          : "-"}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
