import { NextRequest, NextResponse } from "next/server";
import { type DemoConsultation, type ConsultationStatus } from "@/lib/neo-prototype";
import {
  findIdempotentConsultationId,
  readConsultations,
  saveIdempotencyRecord,
  writeConsultations,
} from "@/lib/server/consultation-store";
import { generateUniqueReference } from "@/lib/server/reference";

function validateIndonesianPhone(phone: string): boolean {
  if (!phone.trim()) return true;
  const clean = phone.trim();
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

function sanitizePublicConsultation(item: DemoConsultation) {
  return {
    id: item.id,
    status: item.status,
    serviceName: item.serviceName,
    subject: item.subject,
    companyName: item.companyName,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    statusHistory: item.statusHistory.map(({ oldStatus, newStatus, changedAt, reason }) => ({
      oldStatus,
      newStatus,
      changedAt,
      reason,
    })),
  };
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const ref = searchParams.get("ref")?.trim() ?? "";
    const email = searchParams.get("email")?.trim().toLowerCase() ?? "";

    if (!ref || !email) {
      return NextResponse.json(
        { error: "Parameter ref dan email wajib disertakan." },
        { status: 400 }
      );
    }

    const list = readConsultations();
    const match = list.find(
      (c) =>
        c.id.toUpperCase() === ref.toUpperCase() &&
        c.requesterEmail.toLowerCase() === email
    );

    if (!match) {
      return NextResponse.json({ error: "Permintaan tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ consultation: sanitizePublicConsultation(match) });
  } catch (err) {
    console.error("GET /api/consultations storage error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Gagal membaca data konsultasi." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      serviceId,
      serviceName,
      requesterName,
      requesterEmail,
      requesterPhone,
      companyName,
      subject,
      message,
      fileName,
      fileSize,
    } = body;

    // Backend validations
    if (!requesterName || requesterName.trim().length < 2) {
      return NextResponse.json({ error: "Nama pemohon minimal 2 karakter" }, { status: 400 });
    }
    if (!requesterEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(requesterEmail)) {
      return NextResponse.json({ error: "Format email tidak valid" }, { status: 400 });
    }
    if (requesterPhone && !validateIndonesianPhone(requesterPhone)) {
      return NextResponse.json(
        { error: "Format nomor WhatsApp tidak valid. Gunakan format Indonesia diawali 08 atau +628." },
        { status: 400 }
      );
    }
    if (!subject || subject.trim().length < 5) {
      return NextResponse.json({ error: "Subjek pengajuan minimal 5 karakter" }, { status: 400 });
    }
    if (!message || message.trim().length < 20) {
      return NextResponse.json({ error: "Uraian kebutuhan minimal 20 karakter" }, { status: 400 });
    }

    const currentList = readConsultations();
    const idempotencyKey = request.headers.get("idempotency-key")?.trim() ?? "";
    if (idempotencyKey) {
      const existingId = findIdempotentConsultationId(idempotencyKey);
      if (existingId) {
        const replayed = currentList.find((c) => c.id === existingId);
        if (replayed) {
          return NextResponse.json(
            {
              success: true,
              kind: "idempotent_replay",
              consultation: replayed,
            },
            { status: 200 }
          );
        }
      }
    }

    const now = new Date();
    const nowIso = now.toISOString();

    // Check duplicate within 24 hours
    const duplicateWindowMs = 24 * 60 * 60 * 1000;
    const existing = currentList.find((c) => {
      const isSameEmail = c.requesterEmail.toLowerCase() === requesterEmail.trim().toLowerCase();
      const isSameSubject = c.subject.toLowerCase() === subject.trim().toLowerCase();
      const timeDiff = now.getTime() - new Date(c.createdAt).getTime();
      return isSameEmail && isSameSubject && timeDiff < duplicateWindowMs;
    });

    // Generate unique cryptographic Reference ID: NA-YYYYMMDD-XXXXXX
    const existingIds = new Set(currentList.map((c) => c.id.toUpperCase()));
    const newId = generateUniqueReference(now, existingIds);

    const newConsultation: DemoConsultation = {
      id: newId,
      organizationId: null,
      serviceId: serviceId || "SRV-CUSTOM-20",
      serviceName: serviceName || "Konsultasi Asuransi Kumpulan",
      requesterName: requesterName.trim(),
      requesterEmail: requesterEmail.trim(),
      requesterPhone: requesterPhone?.trim() || null,
      companyName: companyName?.trim() || null,
      subject: subject.trim(),
      message: message.trim(),
      sourceChannel: "PUBLIC_FORM",
      status: "NEW",
      reviewFlag: existing ? "POSSIBLE_DUPLICATE" : "NONE",
      duplicateOfRequestId: existing ? existing.id : null,
      assignedTo: null,
      createdAt: nowIso,
      updatedAt: nowIso,
      statusHistory: [
        {
          id: `SH-${Date.now()}`,
          requestId: newId,
          oldStatus: "NEW",
          newStatus: "NEW",
          reason: existing
            ? `Pengajuan diterima dengan tanda potensi duplikasi tiket #${existing.id}`
            : "Permintaan konsultasi baru berhasil diterima dari portal publik Neo Agency.",
          changedByName: "Sistem Otomatis",
          changedAt: nowIso,
        },
      ],
      assignments: [],
      followUps: [],

      orgAccess: null,
      sharedSummary: null,
      internalNote: fileName ? `Lampiran terlampir: ${fileName} (${(fileSize / 1024 / 1024).toFixed(2)} MB)` : "-",
    };

    // Prepend to list and persist atomically before acknowledging success
    const updated = [newConsultation, ...currentList];
    writeConsultations(updated, "create");
    if (idempotencyKey) {
      saveIdempotencyRecord(idempotencyKey, newId);
    }

    return NextResponse.json({
      success: true,
      kind: existing ? "duplicate" : "accepted",
      consultation: newConsultation,
    });
  } catch (err: unknown) {
    console.error("POST /api/consultations error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Gagal menyimpan data konsultasi. Silakan coba lagi." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, status, assignedTo, note, actorName } = body;

    if (!id) {
      return NextResponse.json({ error: "ID tiket wajib disertakan" }, { status: 400 });
    }

    const currentList = readConsultations();
    const targetIdx = currentList.findIndex((c) => c.id === id);

    if (targetIdx === -1) {
      return NextResponse.json({ error: "Tiket tidak ditemukan" }, { status: 404 });
    }

    const item = currentList[targetIdx];
    const nowIso = new Date().toISOString();

    const updatedItem: DemoConsultation = {
      ...item,
      status: (status as ConsultationStatus) || item.status,
      assignedTo: assignedTo !== undefined ? assignedTo : item.assignedTo,
      updatedAt: nowIso,
      statusHistory: status && status !== item.status
        ? [
            ...item.statusHistory,
            {
              id: `SH-${Date.now()}`,
              requestId: id,
              oldStatus: item.status,
              newStatus: status as ConsultationStatus,
              reason: note || `Status diubah menjadi ${status}`,
              changedByName: actorName || "Admin Konsultan",
              changedAt: nowIso,
            },
          ]
        : item.statusHistory,
    };

    currentList[targetIdx] = updatedItem;
    writeConsultations(currentList, "patch");

    return NextResponse.json({ success: true, consultation: updatedItem });
  } catch (err: unknown) {
    console.error("PATCH /api/consultations error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "Gagal memperbarui status konsultasi" }, { status: 500 });
  }
}
