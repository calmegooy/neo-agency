export type ConsultationValidationRaw = {
  serviceId?: unknown;
  serviceName?: unknown;
  requesterName?: unknown;
  requesterEmail?: unknown;
  requesterPhone?: unknown;
  companyName?: unknown;
  employeeCount?: unknown;
  subject?: unknown;
  message?: unknown;
  consent?: unknown;
};

export type NormalizedConsultationInput = {
  serviceId: string;
  serviceName: string;
  requesterName: string;
  requesterEmail: string;
  requesterPhone: string | null;
  companyName: string | null;
  employeeCount: string | null;
  subject: string;
  message: string;
};

export type ConsultationValidationResult =
  | { valid: true; data: NormalizedConsultationInput }
  | { valid: false; error: string; fieldErrors: Record<string, string> };

export function normalizeText(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

export function normalizeMultilineText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function normalizeEmail(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function validateIndonesianPhone(phone: string): boolean {
  const clean = phone.trim();
  if (!clean) return true;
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

export function validateConsultationInput(
  raw: ConsultationValidationRaw,
  options: { requireConsent?: boolean; fallbackServiceId?: string } = {}
): ConsultationValidationResult {
  const serviceId =
    typeof raw.serviceId === "string" && raw.serviceId.trim()
      ? raw.serviceId.trim()
      : (options.fallbackServiceId ?? "");
  const serviceName = normalizeText(raw.serviceName);
  const requesterName = normalizeText(raw.requesterName);
  const requesterEmail = normalizeEmail(raw.requesterEmail);
  const requesterPhoneRaw = normalizeText(raw.requesterPhone);
  const companyNameRaw = normalizeText(raw.companyName);
  const employeeCountRaw = normalizeText(raw.employeeCount);
  const subject = normalizeText(raw.subject);
  const message = normalizeMultilineText(raw.message);
  const consent = Boolean(raw.consent);

  const fieldErrors: Record<string, string> = {};

  if (!serviceId) {
    fieldErrors.serviceId = "Pilih jenis layanan konsultasi.";
  }
  if (requesterName.length < 2 || requesterName.length > 100) {
    fieldErrors.requesterName = "Nama pemohon minimal 2 dan maksimal 100 karakter.";
  }
  if (
    !requesterEmail ||
    requesterEmail.length > 150 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(requesterEmail)
  ) {
    fieldErrors.requesterEmail = "Format email tidak valid.";
  }
  if (requesterPhoneRaw && !validateIndonesianPhone(requesterPhoneRaw)) {
    fieldErrors.requesterPhone =
      "Format nomor WhatsApp tidak valid. Gunakan format Indonesia diawali 08 atau +628 (10-14 digit).";
  }
  if (companyNameRaw.length > 150) {
    fieldErrors.companyName = "Nama perusahaan maksimal 150 karakter.";
  }
  if (employeeCountRaw.length > 60) {
    fieldErrors.employeeCount = "Perkiraan jumlah karyawan maksimal 60 karakter.";
  }
  if (subject.length < 5 || subject.length > 150) {
    fieldErrors.subject = "Subjek pengajuan minimal 5 dan maksimal 150 karakter.";
  }
  if (message.length < 20 || message.length > 2000) {
    fieldErrors.message = "Uraian kebutuhan minimal 20 dan maksimal 2000 karakter.";
  }
  if (options.requireConsent && !consent) {
    fieldErrors.consent = "Persetujuan privasi wajib dicentang sebelum mengirim.";
  }

  const firstError = Object.values(fieldErrors)[0];
  if (firstError) {
    return { valid: false, error: firstError, fieldErrors };
  }

  return {
    valid: true,
    data: {
      serviceId,
      serviceName: serviceName || "Konsultasi Asuransi Kumpulan",
      requesterName,
      requesterEmail,
      requesterPhone: requesterPhoneRaw || null,
      companyName: companyNameRaw || null,
      employeeCount: employeeCountRaw || null,
      subject,
      message,
    },
  };
}
