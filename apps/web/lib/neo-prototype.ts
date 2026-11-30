export type PortalRole = "ADMIN" | "HR_PIC" | "EMPLOYEE";

export type OrganizationVerificationStatus = "UNVERIFIED" | "VERIFIED" | "SUSPENDED";
export type PublicationStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type ConsultationStatus =
  | "NEW"
  | "IN_REVIEW"
  | "ASSIGNED"
  | "IN_FOLLOW_UP"
  | "COMPLETED"
  | "CLOSED";
export type ReviewFlag = "NONE" | "POSSIBLE_DUPLICATE" | "REVIEWED";
export type VisibilityScope = "INTERNAL" | "SHARED";
export type AssignmentStatus = "ACTIVE" | "REASSIGNED" | "COMPLETED";
export type OrgAccessStatus = "PENDING" | "ACTIVE" | "REVOKED";
export type SourceChannel = "PUBLIC_FORM" | "HR_PORTAL" | "EMPLOYEE_PORTAL";
export type AccountStatus = "INVITED" | "ACTIVE" | "DISABLED";

export type PortalUserAccount = {
  id: string;
  name: string;
  email: string;
  password: string;
  role: PortalRole;
  title: string;
  organizationId: string | null;
  organizationName: string | null;
  accountStatus: AccountStatus;
  isLead?: boolean;
  createdAt: string;
};

export type AdminConsultant = {
  id: string;
  name: string;
  email: string;
  password: string;
  isLead: boolean;
  title: string;
  specialty: string;
};

export type RequestAssignmentRecord = {
  id: string;
  requestId: string;
  assignedToId: string;
  assignedToName: string;
  assignedToRole: string;
  assignedByName: string;
  assignedAt: string;
  assignmentStatus: AssignmentStatus;
};

export type FollowUpRecord = {
  id: string;
  requestId: string;
  actorName: string;
  actorRole: string;
  note: string;
  visibility: VisibilityScope;
  createdAt: string;
};

export type StatusHistoryRecord = {
  id: string;
  requestId: string;
  oldStatus: ConsultationStatus | null;
  newStatus: ConsultationStatus;
  changedByName: string;
  changedAt: string;
  reason: string | null;
};

export type RequestOrganizationAccessRecord = {
  id: string;
  requestId: string;
  organizationId: string;
  organizationName: string;
  accessStatus: OrgAccessStatus;
  verificationNote: string;
  approvedByName: string | null;
  approvedAt: string | null;
};

export type DemoOrganization = {
  id: string;
  name: string;
  code: string;
  domain?: string;
  verificationStatus: OrganizationVerificationStatus;
  contactName: string;
  contactEmail?: string;
  employeeEstimate?: string;
};

export type DemoService = {
  id: string;
  name: string;
  slug: string;
  summary: string;
  targetSegment: string;
  category?: string;
  isActive: boolean;
  publicationStatus: PublicationStatus;
  updatedAt?: string;
};

export type ProgramAudienceScope = "HR_ONLY" | "HR_AND_EMPLOYEE";

export type DemoProgramInfo = {
  id: string;
  title: string;
  slug: string;
  category: string;
  summary: string;
  highlights: string[];
  audienceScope: ProgramAudienceScope;
  publicationStatus: PublicationStatus;
  organizationIds: string[];
  updatedAt: string;
};

export type DemoFaqItem = {
  id: string;
  category: string;
  question: string;
  answer: string;
  publicationStatus: PublicationStatus;
  updatedAt: string;
};

export type DemoConsultation = {
  id: string;
  organizationId: string | null;
  serviceId: string;
  serviceName: string;
  requesterName: string;
  requesterEmail: string;
  requesterPhone: string | null;
  companyName: string;
  subject: string;
  message: string;
  sourceChannel: SourceChannel;
  createdAt: string;
  updatedAt: string;
  status: ConsultationStatus;
  reviewFlag: ReviewFlag;
  duplicateOfRequestId: string | null;
  assignedTo: string | null;
  sharedSummary: string | null;
  internalNote: string;
  assignments: RequestAssignmentRecord[];
  followUps: FollowUpRecord[];
  statusHistory: StatusHistoryRecord[];
  orgAccess: RequestOrganizationAccessRecord | null;
};

export const roleMeta: Record<
  PortalRole,
  {
    label: string;
    shortLabel: string;
    path: string;
    summary: string;
    modules: string[];
  }
> = {
  ADMIN: {
    label: "Admin Neo Agency",
    shortLabel: "Admin",
    path: "/portal/admin",
    summary: "Mengelola antrean permintaan konsultasi, penugasan PIC, tindak lanjut, organisasi, dan akses program.",
    modules: [
      "Overview & Antrean",
      "Permintaan Konsultasi",
      "Organisasi Klien",
      "Akun & Peran",
      "Program Kesehatan",
      "Katalog Layanan",
    ],
  },
  HR_PIC: {
    label: "HR / PIC Perusahaan",
    shortLabel: "HR / PIC",
    path: "/portal/hr",
    summary: "Mengajukan konsultasi organisasi dan memantau permintaan serta informasi program yang diizinkan.",
    modules: ["Ringkasan Organisasi", "Permintaan Organisasi", "Informasi Program"],
  },
  EMPLOYEE: {
    label: "Karyawan Peserta",
    shortLabel: "Karyawan",
    path: "/portal/peserta",
    summary: "Melihat informasi program kesehatan yang diizinkan untuk organisasinya dan mengirim pertanyaan informasi.",
    modules: ["Informasi Program", "Pertanyaan Saya"],
  },
};

export const statusLabels: Record<ConsultationStatus, string> = {
  NEW: "Baru",
  IN_REVIEW: "Dalam Peninjauan",
  ASSIGNED: "Ditugaskan",
  IN_FOLLOW_UP: "Dalam Tindak Lanjut",
  COMPLETED: "Selesai",
  CLOSED: "Ditutup",
};

export const reviewFlagLabels: Record<ReviewFlag, string> = {
  NONE: "Normal",
  POSSIBLE_DUPLICATE: "Dugaan Duplikat",
  REVIEWED: "Selesai Ditinjau",
};

export const orgVerificationLabels: Record<OrganizationVerificationStatus, string> = {
  VERIFIED: "Terverifikasi",
  UNVERIFIED: "Belum Terverifikasi",
  SUSPENDED: "Ditangguhkan",
};

export const accountStatusLabels: Record<AccountStatus, string> = {
  ACTIVE: "Aktif",
  INVITED: "Menunggu Aktivasi",
  DISABLED: "Dinonaktifkan",
};

export const roleDisplayLabels: Record<PortalRole, string> = {
  ADMIN: "Konsultan Internal",
  HR_PIC: "HR / PIC Perusahaan",
  EMPLOYEE: "Karyawan Peserta",
};

export const publicationStatusLabels: Record<PublicationStatus, string> = {
  PUBLISHED: "Terbit",
  DRAFT: "Draf",
  ARCHIVED: "Diarsipkan",
};

export const programAudienceLabels: Record<ProgramAudienceScope, string> = {
  HR_AND_EMPLOYEE: "HR & Karyawan Peserta",
  HR_ONLY: "Khusus HR Perusahaan",
};

const demoPassword = "demo-demo";

export const adminConsultants: AdminConsultant[] = [
  {
    id: "ADM-01",
    name: "Yoga Adiyatma",
    email: "lead@neo.example",
    password: demoPassword,
    isLead: true,
    title: "Lead Consultant & Project Manager",
    specialty: "Sistem Kustom Korporat & Arsitektur B2B2E",
  },
  {
    id: "ADM-02",
    name: "Ratih Intan Dwyatmasari",
    email: "ratih.intan@neoagency.example",
    password: demoPassword,
    isLead: false,
    title: "Frontend & Corporate Benefit Advisor",
    specialty: "Sistem Paket Korporat (5+ Peserta) & UX",
  },
  {
    id: "ADM-03",
    name: "Direktur Konsultan Demo",
    email: "direktur@neo.example",
    password: demoPassword,
    isLead: false,
    title: "Direktur Konsultan Demo",
    specialty: "Supervisi konsultasi korporat",
  },
  {
    id: "ADM-04",
    name: "Konsultan Senior Demo",
    email: "konsultan@neo.example",
    password: demoPassword,
    isLead: false,
    title: "Senior Corporate Insurance Advisor",
    specialty: "Underwriting & Fasilitasi PRUCorporate / PRUWorks",
  },
];

export const demoOrganizations: DemoOrganization[] = [
  {
    id: "ORG-DEMO-A",
    name: "PT Contoh Karya Sejahtera",
    code: "CKS",
    domain: "contohkarya.example",
    verificationStatus: "VERIFIED",
    contactName: "Nadia Putri (HR Manager)",
    contactEmail: "nadia.putri@contohkarya.example",
    employeeEstimate: "145 Karyawan",
  },
  {
    id: "ORG-DEMO-B",
    name: "PT Maju Bersama Logistik",
    code: "MBL",
    domain: "majubersama.example",
    verificationStatus: "UNVERIFIED",
    contactName: "Rama Wirawan (General Affairs)",
    contactEmail: "rama.w@majubersama.example",
    employeeEstimate: "18 Karyawan",
  },
  {
    id: "ORG-DEMO-C",
    name: "PT Sentosa Medika Nusantara",
    code: "SMN",
    domain: "sentosamedika.example",
    verificationStatus: "VERIFIED",
    contactName: "Anita Maharani (VP People & Culture)",
    contactEmail: "anita.m@sentosamedika.example",
    employeeEstimate: "85 Karyawan",
  },
];

export const demoUserAccounts: PortalUserAccount[] = [
  // Akun simulasi untuk tiap peran
  {
    id: "USR-ADM-OFFICIAL",
    name: "Admin Utama Demo",
    email: "lead@neo.example",
    password: demoPassword,
    role: "ADMIN",
    title: "Lead Corporate Consultant",
    organizationId: null,
    organizationName: "Internal Neo Agency",
    accountStatus: "ACTIVE",
    isLead: true,
    createdAt: "2026-04-11T00:00:00.000Z",
  },
  {
    id: "USR-HR-OFFICIAL",
    name: "HR PIC Partner",
    email: "lead@neo.example",
    password: demoPassword,
    role: "HR_PIC",
    title: "Head of People & Culture",
    organizationId: "ORG-DEMO-A",
    organizationName: "PT Contoh Karya Sejahtera",
    accountStatus: "ACTIVE",
    createdAt: "2026-04-11T00:00:00.000Z",
  },
  {
    id: "USR-EMP-OFFICIAL",
    name: "Karyawan Peserta Partner",
    email: "lead@neo.example",
    password: demoPassword,
    role: "EMPLOYEE",
    title: "Karyawan Peserta Terverifikasi",
    organizationId: "ORG-DEMO-A",
    organizationName: "PT Contoh Karya Sejahtera",
    accountStatus: "ACTIVE",
    createdAt: "2026-04-11T00:00:00.000Z",
  },
  // Akun portal yang dipakai dalam panduan demo
  {
    id: "USR-ADM-DEMO",
    name: "Neo Agency",
    email: "portal@neo.example",
    password: demoPassword,
    role: "ADMIN",
    title: "Lead Corporate Consultant",
    organizationId: null,
    organizationName: "Internal Neo Agency",
    accountStatus: "ACTIVE",
    isLead: true,
    createdAt: "2026-04-11T00:00:00.000Z",
  },
  {
    id: "USR-HR-DEMO",
    name: "Neo Agency",
    email: "portal@neo.example",
    password: demoPassword,
    role: "HR_PIC",
    title: "Head of People & Culture",
    organizationId: "ORG-DEMO-A",
    organizationName: "PT Contoh Karya Sejahtera",
    accountStatus: "ACTIVE",
    createdAt: "2026-04-11T00:00:00.000Z",
  },
  {
    id: "USR-EMP-DEMO",
    name: "Neo Agency",
    email: "portal@neo.example",
    password: demoPassword,
    role: "EMPLOYEE",
    title: "Karyawan Peserta Terverifikasi",
    organizationId: "ORG-DEMO-A",
    organizationName: "PT Contoh Karya Sejahtera",
    accountStatus: "ACTIVE",
    createdAt: "2026-04-11T00:00:00.000Z",
  },
  {
    id: "USR-ADM-DEMO-SHORT",
    name: "Neo Agency",
    email: "preview@neo.example",
    password: demoPassword,
    role: "ADMIN",
    title: "Lead Corporate Consultant",
    organizationId: null,
    organizationName: "Internal Neo Agency",
    accountStatus: "ACTIVE",
    isLead: true,
    createdAt: "2026-04-11T00:00:00.000Z",
  },
  {
    id: "USR-HR-DEMO-SHORT",
    name: "Neo Agency",
    email: "preview@neo.example",
    password: demoPassword,
    role: "HR_PIC",
    title: "Head of People & Culture",
    organizationId: "ORG-DEMO-A",
    organizationName: "PT Contoh Karya Sejahtera",
    accountStatus: "ACTIVE",
    createdAt: "2026-04-11T00:00:00.000Z",
  },
  {
    id: "USR-EMP-DEMO-SHORT",
    name: "Neo Agency",
    email: "preview@neo.example",
    password: demoPassword,
    role: "EMPLOYEE",
    title: "Karyawan Peserta Terverifikasi",
    organizationId: "ORG-DEMO-A",
    organizationName: "PT Contoh Karya Sejahtera",
    accountStatus: "ACTIVE",
    createdAt: "2026-04-11T00:00:00.000Z",
  },
  {
    id: "USR-ADM-01",
    name: "Raka Pratama",
    email: "raka.admin@neoagency.example",
    password: demoPassword,
    role: "ADMIN",
    title: "Lead Corporate Consultant",
    organizationId: null,
    organizationName: "Internal Neo Agency",
    accountStatus: "ACTIVE",
    isLead: true,
    createdAt: "2026-01-15T08:00:00.000Z",
  },
  {
    id: "USR-ADM-02",
    name: "Nadia Kusuma",
    email: "nadia.kusuma@neoagency.example",
    password: demoPassword,
    role: "ADMIN",
    title: "Senior Benefit Advisor",
    organizationId: null,
    organizationName: "Internal Neo Agency",
    accountStatus: "ACTIVE",
    isLead: false,
    createdAt: "2026-01-20T09:00:00.000Z",
  },
  {
    id: "USR-ADM-03",
    name: "Hendra Wijaya",
    email: "hendra.wijaya@neoagency.example",
    password: demoPassword,
    role: "ADMIN",
    title: "Corporate Account Executive",
    organizationId: null,
    organizationName: "Internal Neo Agency",
    accountStatus: "ACTIVE",
    isLead: false,
    createdAt: "2026-02-02T09:00:00.000Z",
  },
  {
    id: "USR-HR-01",
    name: "Nadia Putri",
    email: "nadia.putri@contohkarya.example",
    password: demoPassword,
    role: "HR_PIC",
    title: "HR Manager",
    organizationId: "ORG-DEMO-A",
    organizationName: "PT Contoh Karya Sejahtera",
    accountStatus: "ACTIVE",
    createdAt: "2026-03-10T04:00:00.000Z",
  },
  {
    id: "USR-HR-02",
    name: "Anita Maharani",
    email: "anita.m@sentosamedika.example",
    password: demoPassword,
    role: "HR_PIC",
    title: "VP People & Culture",
    organizationId: "ORG-DEMO-C",
    organizationName: "PT Sentosa Medika Nusantara",
    accountStatus: "ACTIVE",
    createdAt: "2026-03-18T06:30:00.000Z",
  },
  {
    id: "USR-HR-03",
    name: "Rama Wirawan",
    email: "rama.w@majubersama.example",
    password: demoPassword,
    role: "HR_PIC",
    title: "General Affairs Lead",
    organizationId: "ORG-DEMO-B",
    organizationName: "PT Maju Bersama Logistik",
    accountStatus: "INVITED",
    createdAt: "2026-04-10T16:45:00.000Z",
  },
  {
    id: "USR-EMP-01",
    name: "Dimas Prakoso",
    email: "dimas.p@contohkarya.example",
    password: demoPassword,
    role: "EMPLOYEE",
    title: "Senior Product Engineer",
    organizationId: "ORG-DEMO-A",
    organizationName: "PT Contoh Karya Sejahtera",
    accountStatus: "ACTIVE",
    createdAt: "2026-03-15T08:00:00.000Z",
  },
  {
    id: "USR-EMP-02",
    name: "Sinta Dewi",
    email: "sinta.dewi@sentosamedika.example",
    password: demoPassword,
    role: "EMPLOYEE",
    title: "Clinical Operations Specialist",
    organizationId: "ORG-DEMO-C",
    organizationName: "PT Sentosa Medika Nusantara",
    accountStatus: "ACTIVE",
    createdAt: "2026-03-22T09:15:00.000Z",
  },
];

export const demoServices: DemoService[] = [
  {
    id: "SRV-CUSTOM-20",
    name: "Sistem Kustom (Minimal 20 Peserta)",
    slug: "sistem-kustom-minimal-20-peserta",
    category: "Skema Kustom Korporat",
    summary:
      "Pendampingan penyusunan manfaat kesehatan karyawan yang disesuaikan dengan struktur jabatan, profil demografi, dan kapasitas anggaran perusahaan.",
    targetSegment: "Perusahaan menengah & besar (Minimal 20 calon peserta)",
    isActive: true,
    publicationStatus: "PUBLISHED",
    updatedAt: "2026-04-08T09:00:00.000Z",
  },
  {
    id: "SRV-PACKAGE-5",
    name: "Sistem Paket (Minimal 5 Peserta)",
    slug: "sistem-paket-minimal-5-peserta",
    category: "Skema Paket Terstruktur",
    summary:
      "Pilihan paket program kesehatan karyawan yang ringkas dan terstandar untuk perusahaan yang membutuhkan pembahasan awal lebih cepat.",
    targetSegment: "Perusahaan berkembang & UKM (Minimal 5 calon peserta)",
    isActive: true,
    publicationStatus: "PUBLISHED",
    updatedAt: "2026-04-08T09:30:00.000Z",
  },
  {
    id: "SRV-PROGRAM-QNA",
    name: "Pendampingan Literasi & Sosialisasi Manfaat",
    slug: "pendampingan-literasi-sosialisasi-manfaat",
    category: "Edukasi & Literasi Peserta",
    summary:
      "Sesi orientasi dan materi panduan informasi program bagi HR/PIC maupun karyawan peserta agar prosedur fasilitas kesehatan dipahami dengan tepat.",
    targetSegment: "HR/PIC dan karyawan organisasi klien terdaftar",
    isActive: true,
    publicationStatus: "PUBLISHED",
    updatedAt: "2026-04-09T10:15:00.000Z",
  },
  {
    id: "SRV-ANNUAL-REVIEW",
    name: "Evaluasi & Penyelarasan Manfaat Tahunan",
    slug: "evaluasi-penyelarasan-manfaat-tahunan",
    category: "Evaluasi Tata Kelola HR",
    summary:
      "Telaah komparatif menjelang pembaruan periode program tahunan berdasarkan perkembangan jumlah karyawan dan kebutuhan divisi.",
    targetSegment: "Manajemen & HR perusahaan mitra",
    isActive: false,
    publicationStatus: "DRAFT",
    updatedAt: "2026-04-10T11:00:00.000Z",
  },
];

export const demoPrograms: DemoProgramInfo[] = [
  {
    id: "PRG-CORP-CARE",
    title: "Panduan Alur Berobat Cashless & Jaringan RS Rekanan",
    slug: "panduan-alur-berobat-cashless-rs-rekanan",
    category: "Panduan Kepesertaan & Cashless",
    summary:
      "Langkah praktis bagi karyawan peserta dan tanggungan saat mengakses layanan rawat jalan maupun rawat inap menggunakan identitas kepesertaan di jaringan rumah sakit rekanan.",
    highlights: [
      "Tunjukkan kartu identitas kepesertaan digital/fisik dan KTP pada meja registrasi RS rekanan",
      "Alur koordinasi penjaminan awal rawat inap melalui helpdesk penyedia administrasi medis (TPA)",
      "Batasan layanan non-medis atau vitamin non-resep yang tidak termasuk cakupan manfaat standar",
    ],
    audienceScope: "HR_AND_EMPLOYEE",
    publicationStatus: "PUBLISHED",
    organizationIds: ["ORG-DEMO-A", "ORG-DEMO-C"],
    updatedAt: "2026-04-09T08:30:00.000Z",
  },
  {
    id: "PRG-ORIENTASI-MANFAAT",
    title: "Orientasi Manfaat Kesehatan Karyawan & Keluarga (Skema 1+3)",
    slug: "orientasi-manfaat-kesehatan-karyawan-keluarga",
    category: "Edukasi Manfaat Kesehatan",
    summary:
      "Ringkasan modul perlindungan inti (Rawat Inap & Pembedahan) serta modul tambahan (Rawat Jalan, Gigi, dan Persalinan) beserta ketentuan pendaftaran anggota keluarga.",
    highlights: [
      "Cakupan pasangan sah dan hingga 3 anak sesuai ketentuan usia kepesertaan",
      "Panduan membaca tabel kelas kamar rawat inap sesuai kelompok jabatan",
      "Jalur penyampaian pertanyaan informasi program melalui Portal Peserta",
    ],
    audienceScope: "HR_AND_EMPLOYEE",
    publicationStatus: "PUBLISHED",
    organizationIds: ["ORG-DEMO-A", "ORG-DEMO-C"],
    updatedAt: "2026-04-09T14:20:00.000Z",
  },
  {
    id: "PRG-HR-GOVERNANCE",
    title: "Panduan Koordinasi HR: Pemutakhiran Data Peserta & Evaluasi Kuartalan",
    slug: "panduan-koordinasi-hr-pemutakhiran-data-evaluasi",
    category: "Tata Kelola HR & Evaluasi",
    summary:
      "Pedoman eksklusif bagi tim HR/PIC perusahaan untuk pelaporan penambahan karyawan baru, penghentian kepesertaan (resign), serta pembacaan laporan tren pemanfaatan program.",
    highlights: [
      "Jadwal cut-off bulanan pembaruan daftar karyawan aktif oleh HR/PIC",
      "Format standar pengajuan sesi tinjauan kuartalan bersama konsultan Neo Agency",
      "Prosedur eskalasi kendala layanan rumah sakit melalui konsultan pendamping",
    ],
    audienceScope: "HR_ONLY",
    publicationStatus: "PUBLISHED",
    organizationIds: ["ORG-DEMO-A", "ORG-DEMO-C"],
    updatedAt: "2026-04-10T04:15:00.000Z",
  },
  {
    id: "PRG-REIMBURSE-GUIDE",
    title: "Tata Cara Dokumentasi Penggantian Biaya (Reimbursement) Non-Rekanan",
    slug: "tata-cara-dokumentasi-reimbursement-non-rekanan",
    category: "Panduan Kepesertaan & Cashless",
    summary:
      "Daftar kelengkapan dokumen medis dan kuitansi resmi yang wajib disiapkan peserta apabila berobat pada fasilitas kesehatan di luar jaringan cashless.",
    highlights: [
      "Kuitansi asli bermeterai beserta rincian biaya tindakan dan obat-obatan",
      "Formulir keterangan medis yang diisi oleh dokter pemeriksa",
      "Batas waktu penyerahan berkas melalui HR perusahaan maksimal 30 hari kalender",
    ],
    audienceScope: "HR_AND_EMPLOYEE",
    publicationStatus: "PUBLISHED",
    organizationIds: ["ORG-DEMO-A"],
    updatedAt: "2026-04-10T06:00:00.000Z",
  },
  {
    id: "PRG-ONBOARDING-NOTE",
    title: "Checklist Persiapan Data Demografi untuk Klien Baru",
    slug: "checklist-persiapan-data-demografi-klien-baru",
    category: "Tata Kelola HR & Evaluasi",
    summary:
      "Daftar parameter demografi usia, sebaran lokasi kerja, dan preferensi kelas kamar yang perlu disiapkan HR sebelum sesi komparasi lanjutan.",
    highlights: [
      "Rekapitulasi jumlah karyawan berdasarkan rentang usia dan status keluarga",
      "Pemetaan kota operasional utama untuk kecocokan jaringan rumah sakit",
    ],
    audienceScope: "HR_ONLY",
    publicationStatus: "DRAFT",
    organizationIds: ["ORG-DEMO-B"],
    updatedAt: "2026-04-10T09:45:00.000Z",
  },
];

export const demoFaqs: DemoFaqItem[] = [
  {
    id: "FAQ-01",
    category: "Skema Program",
    question: "Apa perbedaan utama antara Sistem Paket (Minimal 5 Peserta) dan Sistem Kustom (Minimal 20 Peserta)?",
    answer:
      "Sistem Paket dirancang dengan komposisi manfaat terstandar agar perusahaan dengan minimal 5 peserta dapat memulai program secara cepat dan praktis. Sistem Kustom (minimal 20 peserta) memungkinkan penyesuaian menyeluruh atas penjenjangan kelas kamar, plafon rawat jalan, hingga modul tambahan sesuai anggaran korporasi.",
    publicationStatus: "PUBLISHED",
    updatedAt: "2026-04-05T08:00:00.000Z",
  },
  {
    id: "FAQ-02",
    category: "Kewenangan & Peran",
    question: "Apakah Neo Agency menerbitkan polis atau memutus persetujuan klaim medis?",
    answer:
      "Tidak. Neo Agency berperan sebagai agensi konsultan independen yang mendampingi pemetaan kebutuhan perusahaan, menyusun komparasi skema manfaat, dan memfasilitasi literasi program bagi HR serta karyawan. Penerbitan polis dan keputusan klaim merupakan wewenang penyedia asuransi resmi yang dipilih perusahaan.",
    publicationStatus: "PUBLISHED",
    updatedAt: "2026-04-06T10:00:00.000Z",
  },
  {
    id: "FAQ-03",
    category: "Akses Portal Klien",
    question: "Kapan akun HR dan Karyawan Peserta dapat mengakses materi Program Kesehatan di portal?",
    answer:
      "Akun HR dan Karyawan Peserta dapat diaktifkan setelah profil perusahaan diverifikasi oleh Lead Consultant Neo Agency dan materi program kesehatan telah diterbitkan untuk organisasi tersebut.",
    publicationStatus: "PUBLISHED",
    updatedAt: "2026-04-08T11:30:00.000Z",
  },
  {
    id: "FAQ-04",
    category: "Privasi & Keamanan",
    question: "Bagaimana kerahasiaan data demografi karyawan perusahaan kami dijaga?",
    answer:
      "Seluruh informasi kebutuhan perusahaan dan rekapitulasi demografi hanya digunakan untuk penyusunan telaah komparasi program dan dilindungi dengan kontrol akses berbasis peran.",
    publicationStatus: "PUBLISHED",
    updatedAt: "2026-04-09T15:00:00.000Z",
  },
];

export const demoConsultations: DemoConsultation[] = [
  {
    id: "NA-20260410-1042",
    organizationId: "ORG-DEMO-A",
    serviceId: "SRV-CUSTOM-20",
    serviceName: "Sistem Kustom (Minimal 20 Peserta)",
    requesterName: "Nadia Putri",
    requesterEmail: "nadia.putri@contohkarya.example",
    requesterPhone: "",
    companyName: "PT Contoh Karya Sejahtera",
    subject: "Penjajakan manfaat rawat inap dan rawat jalan untuk 45 karyawan",
    message:
      "Kami berencana memperbarui program benefit kesehatan tahunan untuk 45 karyawan tetap (divisi operasional dan kantor pusat). Mohon rekomendasi komparasi skema rawat inap kamar standar 2 tempat tidur beserta plafon rawat jalan tahunan.",
    sourceChannel: "PUBLIC_FORM",
    createdAt: "2026-04-10T02:30:00.000Z",
    updatedAt: "2026-04-10T07:15:00.000Z",
    status: "IN_FOLLOW_UP",
    reviewFlag: "NONE",
    duplicateOfRequestId: null,
    assignedTo: "Raka Pratama",
    sharedSummary:
      "Tim Neo Agency sedang menyiapkan bahan diskusi komparasi 2 opsi plafon manfaat untuk jadwal pertemuan awal dengan HR.",
    internalNote:
      "Perlu konfirmasi kisaran jumlah peserta per level jabatan dan estimasi anggaran tahunan sebelum menyusun tabel ilustrasi.",
    assignments: [
      {
        id: "ASG-1042-1",
        requestId: "NA-20260410-1042",
        assignedToId: "ADM-01",
        assignedToName: "Raka Pratama",
        assignedToRole: "Lead Corporate Consultant",
        assignedByName: "Raka Pratama",
        assignedAt: "2026-04-10T04:10:00.000Z",
        assignmentStatus: "ACTIVE",
      },
    ],
    followUps: [
      {
        id: "FUP-1042-1",
        requestId: "NA-20260410-1042",
        actorName: "Raka Pratama",
        actorRole: "Lead Corporate Consultant",
        note: "Perlu konfirmasi kisaran jumlah peserta per level jabatan dan estimasi anggaran tahunan sebelum menyusun tabel ilustrasi.",
        visibility: "INTERNAL",
        createdAt: "2026-04-10T05:00:00.000Z",
      },
      {
        id: "FUP-1042-2",
        requestId: "NA-20260410-1042",
        actorName: "Raka Pratama",
        actorRole: "Lead Corporate Consultant",
        note: "Tim Neo Agency sedang menyiapkan bahan diskusi komparasi 2 opsi plafon manfaat untuk jadwal pertemuan awal dengan HR.",
        visibility: "SHARED",
        createdAt: "2026-04-10T07:15:00.000Z",
      },
    ],
    statusHistory: [
      {
        id: "STH-1042-1",
        requestId: "NA-20260410-1042",
        oldStatus: null,
        newStatus: "NEW",
        changedByName: "Sistem Publik",
        changedAt: "2026-04-10T02:30:00.000Z",
        reason: "Pengajuan diterima melalui formulir konsultasi publik.",
      },
      {
        id: "STH-1042-2",
        requestId: "NA-20260410-1042",
        oldStatus: "NEW",
        newStatus: "IN_REVIEW",
        changedByName: "Raka Pratama",
        changedAt: "2026-04-10T03:45:00.000Z",
        reason: "Pemeriksaan kelengkapan data profil perusahaan dan jumlah peserta.",
      },
      {
        id: "STH-1042-3",
        requestId: "NA-20260410-1042",
        oldStatus: "IN_REVIEW",
        newStatus: "ASSIGNED",
        changedByName: "Raka Pratama",
        changedAt: "2026-04-10T04:10:00.000Z",
        reason: "Ditugaskan kepada Raka Pratama untuk penyusunan skema kustom 45 peserta.",
      },
      {
        id: "STH-1042-4",
        requestId: "NA-20260410-1042",
        oldStatus: "ASSIGNED",
        newStatus: "IN_FOLLOW_UP",
        changedByName: "Raka Pratama",
        changedAt: "2026-04-10T07:15:00.000Z",
        reason: "Materi komparasi tahap awal sedang disiapkan bersama tim aktuaria mitra.",
      },
    ],
    orgAccess: {
      id: "ROA-1042-1",
      requestId: "NA-20260410-1042",
      organizationId: "ORG-DEMO-A",
      organizationName: "PT Contoh Karya Sejahtera",
      accessStatus: "ACTIVE",
      verificationNote: "Domain email @contohkarya.example terverifikasi cocok dengan akun HR PIC terdaftar.",
      approvedByName: "Raka Pratama",
      approvedAt: "2026-04-10T04:20:00.000Z",
    },
  },
  {
    id: "NA-20260411-1180",
    organizationId: null,
    serviceId: "SRV-PACKAGE-5",
    serviceName: "Sistem Paket (Minimal 5 Peserta)",
    requesterName: "Rama Wirawan",
    requesterEmail: "rama.w@majubersama.example",
    requesterPhone: "",
    companyName: "PT Maju Bersama Logistik",
    subject: "Konsultasi paket awal untuk 8 karyawan operasional",
    message:
      "Kami mengirimkan ulang permohonan informasi paket kesehatan untuk 8 staf operasional gudang dan armada, ditambah pertanyaan apakah keluarga inti bisa disertakan pada paket dasar.",
    sourceChannel: "PUBLIC_FORM",
    createdAt: "2026-04-11T03:15:00.000Z",
    updatedAt: "2026-04-11T04:00:00.000Z",
    status: "IN_REVIEW",
    reviewFlag: "POSSIBLE_DUPLICATE",
    duplicateOfRequestId: "NA-20260411-1102",
    assignedTo: null,
    sharedSummary: null,
    internalNote:
      "Terdeteksi pengajuan dengan email, layanan, dan subjek serupa dalam 24 jam terakhir (Ref: NA-20260411-1102). Perlu ditinjau apakah digabung atau ditutup.",
    assignments: [],
    followUps: [
      {
        id: "FUP-1180-1",
        requestId: "NA-20260411-1180",
        actorName: "Sistem Deteksi Duplikasi",
        actorRole: "Automated Guardrail",
        note: "Ditandai sebagai POSSIBLE_DUPLICATE terhadap referensi NA-20260411-1102 karena kesamaan email pemohon, jenis layanan, dan subjek dalam rentang 24 jam.",
        visibility: "INTERNAL",
        createdAt: "2026-04-11T03:15:00.000Z",
      },
    ],
    statusHistory: [
      {
        id: "STH-1180-1",
        requestId: "NA-20260411-1180",
        oldStatus: null,
        newStatus: "NEW",
        changedByName: "Sistem Publik",
        changedAt: "2026-04-11T03:15:00.000Z",
        reason: "Pengajuan diterima dengan penanda dugaan duplikasi (POSSIBLE_DUPLICATE).",
      },
      {
        id: "STH-1180-2",
        requestId: "NA-20260411-1180",
        oldStatus: "NEW",
        newStatus: "IN_REVIEW",
        changedByName: "Nadia Kusuma",
        changedAt: "2026-04-11T04:00:00.000Z",
        reason: "Sedang membandingkan isi pesan dengan pengajuan sebelumnya (NA-20260411-1102).",
      },
    ],
    orgAccess: null,
  },
  {
    id: "NA-20260411-1102",
    organizationId: null,
    serviceId: "SRV-PACKAGE-5",
    serviceName: "Sistem Paket (Minimal 5 Peserta)",
    requesterName: "Rama Wirawan",
    requesterEmail: "rama.w@majubersama.example",
    requesterPhone: "",
    companyName: "PT Maju Bersama Logistik",
    subject: "Konsultasi paket awal untuk 8 karyawan operasional",
    message:
      "Mohon informasi pilihan Sistem Paket untuk 8 karyawan operasional logistik kami di cabang Bekasi beserta estimasi premi tahunannya.",
    sourceChannel: "PUBLIC_FORM",
    createdAt: "2026-04-10T16:40:00.000Z",
    updatedAt: "2026-04-11T02:10:00.000Z",
    status: "ASSIGNED",
    reviewFlag: "NONE",
    duplicateOfRequestId: null,
    assignedTo: "Nadia Kusuma",
    sharedSummary: "Permintaan telah ditugaskan kepada konsultan paket korporat untuk penyiapan brosur skema 5-19 peserta.",
    internalNote: "Organisasi PT Maju Bersama Logistik masih berstatus UNVERIFIED, tindak lanjut dilakukan via email & telepon dulu.",
    assignments: [
      {
        id: "ASG-1102-1",
        requestId: "NA-20260411-1102",
        assignedToId: "ADM-02",
        assignedToName: "Nadia Kusuma",
        assignedToRole: "Senior Benefit Advisor",
        assignedByName: "Raka Pratama",
        assignedAt: "2026-04-11T02:10:00.000Z",
        assignmentStatus: "ACTIVE",
      },
    ],
    followUps: [
      {
        id: "FUP-1102-1",
        requestId: "NA-20260411-1102",
        actorName: "Nadia Kusuma",
        actorRole: "Senior Benefit Advisor",
        note: "Organisasi PT Maju Bersama Logistik masih berstatus UNVERIFIED, tindak lanjut dilakukan via email & telepon dulu.",
        visibility: "INTERNAL",
        createdAt: "2026-04-11T02:15:00.000Z",
      },
      {
        id: "FUP-1102-2",
        requestId: "NA-20260411-1102",
        actorName: "Nadia Kusuma",
        actorRole: "Senior Benefit Advisor",
        note: "Permintaan telah ditugaskan kepada konsultan paket korporat untuk penyiapan brosur skema 5-19 peserta.",
        visibility: "SHARED",
        createdAt: "2026-04-11T02:20:00.000Z",
      },
    ],
    statusHistory: [
      {
        id: "STH-1102-1",
        requestId: "NA-20260411-1102",
        oldStatus: null,
        newStatus: "NEW",
        changedByName: "Sistem Publik",
        changedAt: "2026-04-10T16:40:00.000Z",
        reason: "Pengajuan diterima melalui formulir publik.",
      },
      {
        id: "STH-1102-2",
        requestId: "NA-20260411-1102",
        oldStatus: "NEW",
        newStatus: "ASSIGNED",
        changedByName: "Raka Pratama",
        changedAt: "2026-04-11T02:10:00.000Z",
        reason: "Ditugaskan kepada Nadia Kusuma (spesialis Sistem Paket).",
      },
    ],
    orgAccess: null,
  },
  {
    id: "NA-20260409-0985",
    organizationId: "ORG-DEMO-C",
    serviceId: "SRV-CUSTOM-20",
    serviceName: "Sistem Kustom (Minimal 20 Peserta)",
    requesterName: "Anita Maharani",
    requesterEmail: "anita.m@sentosamedika.example",
    requesterPhone: "",
    companyName: "PT Sentosa Medika Nusantara",
    subject: "Evaluasi pembaruan skema manfaat rawat inap & maternitas 85 peserta",
    message:
      "Kami ingin menjadwalkan sesi review struktur manfaat tahun berjalan untuk 85 karyawan tetap dan mengevaluasi penambahan manfaat maternitas bagi karyawan perempuan.",
    sourceChannel: "HR_PORTAL",
    createdAt: "2026-04-09T04:00:00.000Z",
    updatedAt: "2026-04-10T09:30:00.000Z",
    status: "COMPLETED",
    reviewFlag: "NONE",
    duplicateOfRequestId: null,
    assignedTo: "Hendra Wijaya",
    sharedSummary:
      "Sesi presentasi komparasi manfaat selesai dilaksanakan. Ringkasan skema terpilih telah diserahkan kepada VP People & Culture.",
    internalNote: "Dokumentasi hasil konsultasi telah diarsipkan dan informasi program telah diterbitkan ke portal organisasi.",
    assignments: [
      {
        id: "ASG-0985-1",
        requestId: "NA-20260409-0985",
        assignedToId: "ADM-03",
        assignedToName: "Hendra Wijaya",
        assignedToRole: "Corporate Account Executive",
        assignedByName: "Raka Pratama",
        assignedAt: "2026-04-09T05:00:00.000Z",
        assignmentStatus: "COMPLETED",
      },
    ],
    followUps: [
      {
        id: "FUP-0985-1",
        requestId: "NA-20260409-0985",
        actorName: "Hendra Wijaya",
        actorRole: "Corporate Account Executive",
        note: "Sesi presentasi komparasi manfaat selesai dilaksanakan. Ringkasan skema terpilih telah diserahkan kepada VP People & Culture.",
        visibility: "SHARED",
        createdAt: "2026-04-10T09:30:00.000Z",
      },
    ],
    statusHistory: [
      {
        id: "STH-0985-1",
        requestId: "NA-20260409-0985",
        oldStatus: null,
        newStatus: "NEW",
        changedByName: "Anita Maharani",
        changedAt: "2026-04-09T04:00:00.000Z",
        reason: "Pengajuan dibuat melalui Portal HR/PIC.",
      },
      {
        id: "STH-0985-2",
        requestId: "NA-20260409-0985",
        oldStatus: "NEW",
        newStatus: "IN_FOLLOW_UP",
        changedByName: "Hendra Wijaya",
        changedAt: "2026-04-09T06:00:00.000Z",
        reason: "Penyusunan dokumen perbandingan opsi manfaat maternitas.",
      },
      {
        id: "STH-0985-3",
        requestId: "NA-20260409-0985",
        oldStatus: "IN_FOLLOW_UP",
        newStatus: "COMPLETED",
        changedByName: "Hendra Wijaya",
        changedAt: "2026-04-10T09:30:00.000Z",
        reason: "Seluruh rangkaian konsultasi dan penyampaian ringkasan manfaat telah selesai.",
      },
    ],
    orgAccess: {
      id: "ROA-0985-1",
      requestId: "NA-20260409-0985",
      organizationId: "ORG-DEMO-C",
      organizationName: "PT Sentosa Medika Nusantara",
      accessStatus: "ACTIVE",
      verificationNote: "Pengajuan langsung dari akun HR terverifikasi PT Sentosa Medika Nusantara.",
      approvedByName: "Raka Pratama",
      approvedAt: "2026-04-09T04:15:00.000Z",
    },
  },
  {
    id: "NA-20260412-1294",
    organizationId: null,
    serviceId: "SRV-CUSTOM-20",
    serviceName: "Sistem Kustom (Minimal 20 Peserta)",
    requesterName: "Budi Santoso",
    requesterEmail: "budi.hrd@kreasiindo.example",
    requesterPhone: "",
    companyName: "PT Kreasi Indotama Digital",
    subject: "Permintaan konsultasi awal skema kesehatan 32 engineer & staf",
    message:
      "Perusahaan kami bergerak di bidang pengembangan perangkat lunak dengan 32 karyawan penuh waktu. Kami ingin berkonsultasi mengenai penyusunan skema asuransi kesehatan korporat dengan sistem cashless rumah sakit rekanan.",
    sourceChannel: "PUBLIC_FORM",
    createdAt: "2026-04-12T01:20:00.000Z",
    updatedAt: "2026-04-12T01:20:00.000Z",
    status: "NEW",
    reviewFlag: "NONE",
    duplicateOfRequestId: null,
    assignedTo: null,
    sharedSummary: null,
    internalNote: "Permintaan baru masuk dari kanal publik, menunggu peninjauan awal dan penugasan konsultan.",
    assignments: [],
    followUps: [],
    statusHistory: [
      {
        id: "STH-1294-1",
        requestId: "NA-20260412-1294",
        oldStatus: null,
        newStatus: "NEW",
        changedByName: "Sistem Publik",
        changedAt: "2026-04-12T01:20:00.000Z",
        reason: "Pengajuan diterima melalui formulir konsultasi publik.",
      },
    ],
    orgAccess: null,
  },
  {
    id: "NA-20260408-0811",
    organizationId: "ORG-DEMO-A",
    serviceId: "SRV-PROGRAM-QNA",
    serviceName: "Pertanyaan Informasi Program Karyawan",
    requesterName: "Dimas Prakoso",
    requesterEmail: "dimas.p@contohkarya.example",
    requesterPhone: null,
    companyName: "PT Contoh Karya Sejahtera",
    subject: "Pertanyaan batas cakupan pemeriksaan kacamata pada ringkasan program",
    message:
      "Apakah pada program kesehatan karyawan tahun berjalan terdapat alokasi penggantian lensa kacamata atau hanya pemeriksaan dokter mata?",
    sourceChannel: "EMPLOYEE_PORTAL",
    createdAt: "2026-04-08T08:00:00.000Z",
    updatedAt: "2026-04-08T11:45:00.000Z",
    status: "CLOSED",
    reviewFlag: "REVIEWED",
    duplicateOfRequestId: null,
    assignedTo: "Nadia Kusuma",
    sharedSummary:
      "Telah dijelaskan bahwa skema aktif saat ini mencakup konsultasi dokter spesialis mata sesuai indikasi medis; manfaat optik tambahan sedang dibahas untuk periode pembaruan berikutnya.",
    internalNote: "Pertanyaan telah dijawab sesuai ringkasan manfaat terbit ORG-DEMO-A.",
    assignments: [
      {
        id: "ASG-0811-1",
        requestId: "NA-20260408-0811",
        assignedToId: "ADM-02",
        assignedToName: "Nadia Kusuma",
        assignedToRole: "Senior Benefit Advisor",
        assignedByName: "Raka Pratama",
        assignedAt: "2026-04-08T08:30:00.000Z",
        assignmentStatus: "COMPLETED",
      },
    ],
    followUps: [
      {
        id: "FUP-0811-1",
        requestId: "NA-20260408-0811",
        actorName: "Nadia Kusuma",
        actorRole: "Senior Benefit Advisor",
        note: "Telah dijelaskan bahwa skema aktif saat ini mencakup konsultasi dokter spesialis mata sesuai indikasi medis; manfaat optik tambahan sedang dibahas untuk periode pembaruan berikutnya.",
        visibility: "SHARED",
        createdAt: "2026-04-08T11:40:00.000Z",
      },
    ],
    statusHistory: [
      {
        id: "STH-0811-1",
        requestId: "NA-20260408-0811",
        oldStatus: null,
        newStatus: "NEW",
        changedByName: "Dimas Prakoso",
        changedAt: "2026-04-08T08:00:00.000Z",
        reason: "Pertanyaan diajukan dari Portal Karyawan.",
      },
      {
        id: "STH-0811-2",
        requestId: "NA-20260408-0811",
        oldStatus: "NEW",
        newStatus: "CLOSED",
        changedByName: "Nadia Kusuma",
        changedAt: "2026-04-08T11:45:00.000Z",
        reason: "Penjelasan informasi manfaat telah disampaikan dan dikonfirmasi selesai oleh penanya.",
      },
    ],
    orgAccess: {
      id: "ROA-0811-1",
      requestId: "NA-20260408-0811",
      organizationId: "ORG-DEMO-A",
      organizationName: "PT Contoh Karya Sejahtera",
      accessStatus: "ACTIVE",
      verificationNote: "Peserta terhubung dengan organisasi aktif ORG-DEMO-A.",
      approvedByName: "Raka Pratama",
      approvedAt: "2026-04-08T08:30:00.000Z",
    },
  },
];
