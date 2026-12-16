import { NextRequest, NextResponse } from "next/server";
import { type DemoConsultation, type ConsultationStatus } from "@/lib/neo-prototype";
import {
  findIdempotentConsultationId,
  readConsultations,
  saveIdempotencyRecord,
  writeConsultations,
} from "@/lib/server/consultation-store";
import { generateUniqueReference } from "@/lib/server/reference";
import { normalizeEmail, validateConsultationInput } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = validateConsultationInput(body, {
      fallbackServiceId: "SRV-CUSTOM-20",
      requireConsent: true,
    });
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error, fields: validation.fieldErrors },
        { status: 400 }
      );
    }

    const {
      serviceId,
      serviceName,
      requesterName,
      requesterEmail,
      requesterPhone,
      companyName,
      subject,
      message,
    } = validation.data;

    const currentList = readConsultations();
    const idempotencyKey = request.headers.get("idempotency-key")?.trim() ?? "";
    if (idempotencyKey) {
      const existingId = findIdempotentConsultationId(idempotencyKey);
      if (existingId) {
        const replayed = currentList.find((c) => c.id === existingId);
        if (replayed) {
          const fields = { serviceId, serviceName, requesterName, requesterEmail, requesterPhone, companyName: companyName ?? "", subject, message };
          if ((Object.keys(fields) as (keyof typeof fields)[]).some(key => replayed[key] !== fields[key])) {
            return NextResponse.json({ error: "Isi pengajuan berubah. Gunakan kunci pengiriman baru." }, { status: 409 });
          }
          return NextResponse.json(
            {
              success: true,
              kind: "idempotent_replay",
              consultation: { id: replayed.id },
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
      const isSameEmail = normalizeEmail(c.requesterEmail) === requesterEmail;
      const isSameSubject = c.subject.trim().toLowerCase() === subject.toLowerCase();
      const timeDiff = now.getTime() - new Date(c.createdAt).getTime();
      return isSameEmail && isSameSubject && timeDiff < duplicateWindowMs;
    });

    // Generate unique cryptographic Reference ID: NA-YYYYMMDD-XXXXXX
    const existingIds = new Set(currentList.map((c) => c.id.toUpperCase()));
    const newId = generateUniqueReference(now, existingIds);

    const newConsultation: DemoConsultation = {
      id: newId,
      organizationId: null,
      serviceId,
      serviceName,
      requesterName,
      requesterEmail,
      requesterPhone,
      companyName: companyName ?? "",
      subject,
      message,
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
      internalNote: "-",
    };

    // Prepend to list and persist atomically before acknowledging success
    const updated = [newConsultation, ...currentList];
    writeConsultations(updated, "create");
    if (idempotencyKey) {
      saveIdempotencyRecord(idempotencyKey, newId);
    }

    return NextResponse.json({
      success: true,
      kind: "accepted",
      consultation: { id: newConsultation.id },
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