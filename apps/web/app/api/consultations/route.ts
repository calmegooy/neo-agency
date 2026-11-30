import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { demoConsultations, type DemoConsultation, type ConsultationStatus, type ReviewFlag } from "@/lib/neo-prototype";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "consultations.json");

function readConsultations(): DemoConsultation[] {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(demoConsultations, null, 2), "utf-8");
      return demoConsultations;
    }
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    const data = JSON.parse(raw);
    if (Array.isArray(data) && data.length > 0) {
      return data;
    }
    return demoConsultations;
  } catch (err) {
    console.error("Error reading consultations file, falling back to demo data:", err);
    return demoConsultations;
  }
}

function writeConsultations(data: DemoConsultation[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing consultations file:", err);
  }
}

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

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const ref = searchParams.get("ref");
  const email = searchParams.get("email");

  const list = readConsultations();

  // If tracking query
  if (ref && email) {
    const match = list.find(
      (c) =>
        c.id.toUpperCase() === ref.trim().toUpperCase() &&
        c.requesterEmail.toLowerCase() === email.trim().toLowerCase()
    );
    if (!match) {
      return NextResponse.json({ error: "Permintaan tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ consultation: match });
  }

  return NextResponse.json({ consultations: list });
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

    // Generate unique Reference ID: NA-YYYYMMDD-XXXX
    const dateStr = nowIso.slice(0, 10).replace(/-/g, "");
    const randomHex = Math.random().toString(36).substring(2, 6).toUpperCase();
    const newId = `NA-${dateStr}-${randomHex}`;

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

    // Prepend to list and persist
    const updated = [newConsultation, ...currentList];
    writeConsultations(updated);

    return NextResponse.json({
      success: true,
      kind: existing ? "duplicate" : "accepted",
      consultation: newConsultation,
    });
  } catch (err: any) {
    console.error("POST /api/consultations error:", err);
    return NextResponse.json({ error: "Gagal memproses permohonan konsultasi" }, { status: 500 });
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
    writeConsultations(currentList);

    return NextResponse.json({ success: true, consultation: updatedItem });
  } catch (err: any) {
    console.error("PATCH /api/consultations error:", err);
    return NextResponse.json({ error: "Gagal memperbarui status konsultasi" }, { status: 500 });
  }
}
