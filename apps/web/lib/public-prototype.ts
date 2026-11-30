import {
  demoConsultations,
  demoFaqs,
  demoOrganizations,
  demoPrograms,
  demoServices,
  demoUserAccounts,
  type ConsultationStatus,
  type DemoConsultation,
  type DemoFaqItem,
  type DemoOrganization,
  type DemoProgramInfo,
  type DemoService,
  type PortalUserAccount,
  type ReviewFlag,
} from "@/lib/neo-prototype";

const REQUESTS_KEY = "neo-agency-public-requests-v6";
const LAST_REQUEST_KEY = "neo-agency-last-public-request-v6";
const ADMIN_CONSULTATIONS_KEY = "neo-agency-admin-consultations-v6";
const ADMIN_ORGANIZATIONS_KEY = "neo-agency-admin-organizations-v6";
const ADMIN_ACCOUNTS_KEY = "neo-agency-admin-accounts-v6";
const ADMIN_PROGRAMS_KEY = "neo-agency-admin-programs-v6";
const ADMIN_SERVICES_KEY = "neo-agency-admin-services-v6";
const ADMIN_FAQS_KEY = "neo-agency-admin-faqs-v6";
const DUPLICATE_WINDOW_MS = 24 * 60 * 60 * 1000;

export type PublicRequest = {
  id: string;
  serviceId: string;
  requesterName: string;
  requesterEmail: string;
  requesterPhone: string | null;
  companyName: string | null;
  subject: string;
  message: string;
  createdAt: string;
  status: ConsultationStatus;
  reviewFlag: ReviewFlag;
  duplicateOfRequestId: string | null;
  consentAt: string;
  privacyPolicyVersion: "v1.0-prototype";
  statusHistory: { status: ConsultationStatus; changedAt: string; reason?: string | null }[];
};

export type PublicRequestInput = Pick<
  PublicRequest,
  "serviceId" | "requesterName" | "requesterEmail" | "requesterPhone" | "companyName" | "subject" | "message"
>;

export type SubmitResult =
  | { kind: "accepted"; request: PublicRequest }
  | { kind: "duplicate" }
  | { kind: "unavailable" };

const normalized = (value: string) => value.trim().replace(/\s+/g, " ").toLowerCase();

export function getPublicRequests(): PublicRequest[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(window.sessionStorage.getItem(REQUESTS_KEY) || "[]");
    return Array.isArray(parsed)
      ? parsed.filter((item): item is PublicRequest =>
          Boolean(item && typeof item === "object" && typeof item.id === "string" && typeof item.requesterEmail === "string"))
      : [];
  } catch {
    return [];
  }
}

export function getLastPublicRequest(): PublicRequest | null {
  if (typeof window === "undefined") return null;
  try {
    const id = window.sessionStorage.getItem(LAST_REQUEST_KEY);
    return getPublicRequests().find((item) => item.id === id) ?? null;
  } catch {
    return null;
  }
}

export function getAdminConsultations(): DemoConsultation[] {
  if (typeof window === "undefined") return demoConsultations;
  try {
    const raw = window.sessionStorage.getItem(ADMIN_CONSULTATIONS_KEY);
    const stored: DemoConsultation[] = raw ? JSON.parse(raw) : demoConsultations;
    const baseList = Array.isArray(stored) && stored.length > 0 ? stored : [...demoConsultations];

    // Merge any newly submitted public requests from /kontak that are not yet in baseList
    const publicList = getPublicRequests();
    const existingIds = new Set(baseList.map((item) => item.id.toUpperCase()));
    const mergedFromPublic: DemoConsultation[] = [];

    for (const pub of publicList) {
      if (!existingIds.has(pub.id.toUpperCase())) {
        const activeServices = getAdminServices();
        const serviceObj =
          activeServices.find((s) => s.id === pub.serviceId) ??
          demoServices.find((s) => s.id === pub.serviceId);
        mergedFromPublic.push({
          id: pub.id,
          organizationId: null,
          serviceId: pub.serviceId,
          serviceName: serviceObj?.name ?? "Sistem Paket (Minimal 5 Peserta)",
          requesterName: pub.requesterName,
          requesterEmail: pub.requesterEmail,
          requesterPhone: pub.requesterPhone,
          companyName: pub.companyName || "Perusahaan Pemohon (Publik)",
          subject: pub.subject,
          message: pub.message,
          sourceChannel: "PUBLIC_FORM",
          createdAt: pub.createdAt,
          updatedAt: pub.createdAt,
          status: pub.status,
          reviewFlag: pub.reviewFlag,
          duplicateOfRequestId: pub.duplicateOfRequestId,
          assignedTo: null,
          sharedSummary: null,
          internalNote:
            pub.reviewFlag === "POSSIBLE_DUPLICATE"
              ? `Terdeteksi kesamaan email, layanan, dan subjek dengan ${pub.duplicateOfRequestId ?? "pengajuan sebelumnya"}.`
              : "Pengajuan baru dari formulir publik menunggu peninjauan awal.",
          assignments: [],
          followUps: [],
          statusHistory: pub.statusHistory.map((sh, idx) => ({
            id: `STH-${pub.id}-${idx + 1}`,
            requestId: pub.id,
            oldStatus: idx === 0 ? null : pub.statusHistory[idx - 1].status,
            newStatus: sh.status,
            changedByName: idx === 0 ? "Sistem Publik" : "Admin Neo Agency",
            changedAt: sh.changedAt,
            reason: sh.reason ?? "Pengajuan diterima melalui formulir konsultasi publik.",
          })),
          orgAccess: null,
        });
      }
    }

    const combined = [...mergedFromPublic, ...baseList];
    if (mergedFromPublic.length > 0 || !raw) {
      window.sessionStorage.setItem(ADMIN_CONSULTATIONS_KEY, JSON.stringify(combined));
    }
    return combined;
  } catch {
    return demoConsultations;
  }
}

export function saveAdminConsultations(items: DemoConsultation[]): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(ADMIN_CONSULTATIONS_KEY, JSON.stringify(items));

    // Also sync status & statusHistory back to public requests so /lacak stays updated
    const publicList = getPublicRequests();
    if (publicList.length > 0) {
      const byId = new Map(items.map((item) => [item.id.toUpperCase(), item]));
      const updatedPublic = publicList.map((pub) => {
        const match = byId.get(pub.id.toUpperCase());
        if (!match) return pub;
        return {
          ...pub,
          status: match.status,
          reviewFlag: match.reviewFlag,
          statusHistory: match.statusHistory.map((sh) => ({
            status: sh.newStatus,
            changedAt: sh.changedAt,
            reason: sh.reason,
          })),
        };
      });
      window.sessionStorage.setItem(REQUESTS_KEY, JSON.stringify(updatedPublic));
    }
  } catch {
    // ignore storage errors
  }
}

export function resetAdminConsultations(): DemoConsultation[] {
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(ADMIN_CONSULTATIONS_KEY);
      window.sessionStorage.removeItem(REQUESTS_KEY);
      window.sessionStorage.removeItem(LAST_REQUEST_KEY);
    } catch {
      // ignore
    }
  }
  return demoConsultations;
}

export function getAdminOrganizations(): DemoOrganization[] {
  if (typeof window === "undefined") return demoOrganizations;
  try {
    const raw = window.sessionStorage.getItem(ADMIN_ORGANIZATIONS_KEY);
    if (!raw) return demoOrganizations;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as DemoOrganization[]) : demoOrganizations;
  } catch {
    return demoOrganizations;
  }
}

export function saveAdminOrganizations(orgs: DemoOrganization[]): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(ADMIN_ORGANIZATIONS_KEY, JSON.stringify(orgs));
  } catch {
    // ignore
  }
}

export function getAdminAccounts(): PortalUserAccount[] {
  if (typeof window === "undefined") return demoUserAccounts;
  try {
    const raw = window.sessionStorage.getItem(ADMIN_ACCOUNTS_KEY);
    if (!raw) return demoUserAccounts;
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      // Restore seeded demo accounts when the browser has an older account list.
      const accountsList = (parsed as PortalUserAccount[]).map((a) => {
        if (a.email.toLowerCase() === "portal@neo.example" || a.email.toLowerCase() === "preview@neo.example") {
          return { ...a, name: "Neo Agency" };
        }
        return a;
      });
      const hasDemoGmail = accountsList.some(
        (a) => a.email.toLowerCase() === "portal@neo.example",
      );
      const hasDemoShort = accountsList.some(
        (a) => a.email.toLowerCase() === "preview@neo.example",
      );

      if (!hasDemoGmail || !hasDemoShort) {
        const demoAccounts = demoUserAccounts.filter(
          (d) => d.email.toLowerCase() === "portal@neo.example" || d.email.toLowerCase() === "preview@neo.example",
        );
        const merged = [
          ...demoAccounts,
          ...accountsList.filter(
            (a) => a.email.toLowerCase() !== "portal@neo.example" && a.email.toLowerCase() !== "preview@neo.example",
          ),
        ];
        window.sessionStorage.setItem(ADMIN_ACCOUNTS_KEY, JSON.stringify(merged));
        return merged;
      }
      window.sessionStorage.setItem(ADMIN_ACCOUNTS_KEY, JSON.stringify(accountsList));
      return accountsList;
    }
    return demoUserAccounts;
  } catch {
    return demoUserAccounts;
  }
}

export function saveAdminAccounts(accounts: PortalUserAccount[]): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(ADMIN_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // ignore
  }
}

export function getAdminPrograms(): DemoProgramInfo[] {
  if (typeof window === "undefined") return demoPrograms;
  try {
    const raw = window.sessionStorage.getItem(ADMIN_PROGRAMS_KEY);
    if (!raw) return demoPrograms;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as DemoProgramInfo[]) : demoPrograms;
  } catch {
    return demoPrograms;
  }
}

export function saveAdminPrograms(programs: DemoProgramInfo[]): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(ADMIN_PROGRAMS_KEY, JSON.stringify(programs));
  } catch {
    // ignore
  }
}

export function getAdminServices(): DemoService[] {
  if (typeof window === "undefined") return demoServices;
  try {
    const raw = window.sessionStorage.getItem(ADMIN_SERVICES_KEY);
    if (!raw) return demoServices;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as DemoService[]) : demoServices;
  } catch {
    return demoServices;
  }
}

export function saveAdminServices(services: DemoService[]): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(ADMIN_SERVICES_KEY, JSON.stringify(services));
  } catch {
    // ignore
  }
}

export function getAdminFaqs(): DemoFaqItem[] {
  if (typeof window === "undefined") return demoFaqs;
  try {
    const raw = window.sessionStorage.getItem(ADMIN_FAQS_KEY);
    if (!raw) return demoFaqs;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as DemoFaqItem[]) : demoFaqs;
  } catch {
    return demoFaqs;
  }
}

export function saveAdminFaqs(faqs: DemoFaqItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(ADMIN_FAQS_KEY, JSON.stringify(faqs));
  } catch {
    // ignore
  }
}

export function submitPublicRequest(input: PublicRequestInput): SubmitResult {
  if (typeof window === "undefined") return { kind: "unavailable" };

  const requests = getPublicRequests();
  const adminItems = getAdminConsultations();

  const recentPublic = requests.filter((item) => Date.now() - new Date(item.createdAt).getTime() <= DUPLICATE_WINDOW_MS);
  const sameSubjectPublic = recentPublic.filter(
    (item) =>
      normalized(item.requesterEmail) === normalized(input.requesterEmail) &&
      item.serviceId === input.serviceId &&
      normalized(item.subject) === normalized(input.subject),
  );
  const sameSubjectAdmin = adminItems.filter(
    (item) =>
      normalized(item.requesterEmail) === normalized(input.requesterEmail) &&
      item.serviceId === input.serviceId &&
      normalized(item.subject) === normalized(input.subject),
  );

  const exactDuplicate =
    sameSubjectPublic.some((item) => normalized(item.message) === normalized(input.message)) ||
    sameSubjectAdmin.some((item) => normalized(item.message) === normalized(input.message));

  if (exactDuplicate) return { kind: "duplicate" };

  const possibleDuplicateId = sameSubjectPublic[0]?.id ?? sameSubjectAdmin[0]?.id ?? null;
  const timestamp = new Date().toISOString();
  const random = new Uint32Array(2);
  crypto.getRandomValues(random);
  const suffix = Array.from(random, (part) => part.toString(16).padStart(8, "0")).join("").slice(0, 8).toUpperCase();
  const reference = "NA-" + timestamp.slice(0, 10).replaceAll("-", "") + "-" + suffix;
  const request: PublicRequest = {
    id: reference,
    serviceId: input.serviceId,
    requesterName: input.requesterName.trim(),
    requesterEmail: input.requesterEmail.trim().toLowerCase(),
    requesterPhone: input.requesterPhone?.trim() || null,
    companyName: input.companyName?.trim() || null,
    subject: input.subject.trim(),
    message: input.message.trim(),
    createdAt: timestamp,
    status: "NEW",
    reviewFlag: possibleDuplicateId ? "POSSIBLE_DUPLICATE" : "NONE",
    duplicateOfRequestId: possibleDuplicateId,
    consentAt: timestamp,
    privacyPolicyVersion: "v1.0-prototype",
    statusHistory: [{ status: "NEW", changedAt: timestamp }],
  };

  try {
    window.sessionStorage.setItem(REQUESTS_KEY, JSON.stringify([request, ...requests]));
    window.sessionStorage.setItem(LAST_REQUEST_KEY, request.id);
    // Sync into admin consultations immediately
    getAdminConsultations();
    return { kind: "accepted", request };
  } catch {
    return { kind: "unavailable" };
  }
}

export function findOwnPublicRequest(reference: string, email: string): PublicRequest | null {
  const cleanReference = reference.trim().replace(/^#/, "").toUpperCase();
  const cleanEmail = normalized(email);

  // First check admin consultations (which holds both demo & merged public requests with live status updates)
  const adminMatch = getAdminConsultations().find(
    (item) => item.id.toUpperCase() === cleanReference && normalized(item.requesterEmail) === cleanEmail,
  );
  if (adminMatch) {
    return {
      id: adminMatch.id,
      serviceId: adminMatch.serviceId,
      requesterName: adminMatch.requesterName,
      requesterEmail: adminMatch.requesterEmail,
      requesterPhone: adminMatch.requesterPhone,
      companyName: adminMatch.companyName,
      subject: adminMatch.subject,
      message: adminMatch.message,
      createdAt: adminMatch.createdAt,
      status: adminMatch.status,
      reviewFlag: adminMatch.reviewFlag,
      duplicateOfRequestId: adminMatch.duplicateOfRequestId,
      consentAt: adminMatch.createdAt,
      privacyPolicyVersion: "v1.0-prototype",
      statusHistory: adminMatch.statusHistory.map((sh) => ({
        status: sh.newStatus,
        changedAt: sh.changedAt,
        reason: sh.reason,
      })),
    };
  }

  return (
    getPublicRequests().find(
      (item) => item.id.toUpperCase() === cleanReference && normalized(item.requesterEmail) === cleanEmail,
    ) ?? null
  );
}
