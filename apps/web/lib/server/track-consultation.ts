import { NextResponse } from "next/server";
import { readConsultations } from "@/lib/server/consultation-store";
import { normalizeEmail } from "@/lib/validation";

export function trackConsultation(reference: unknown, address: unknown) {
  const ref = typeof reference === "string" ? reference.trim().toUpperCase() : "";
  const email = typeof address === "string" ? normalizeEmail(address) : "";
  if (!ref || !email) return NextResponse.json({ error: "Referensi dan email wajib diisi." }, { status: 400 });
  try {
    const item = readConsultations().find((c) => c.id.toUpperCase() === ref && normalizeEmail(c.requesterEmail) === email);
    if (!item) return NextResponse.json({ error: "Permintaan tidak ditemukan." }, { status: 404 });
    const { id, status, createdAt, updatedAt, statusHistory } = item;
    return NextResponse.json({ consultation: {
      id, status, createdAt, updatedAt,
      statusHistory: statusHistory.map(({ newStatus, changedAt }) => ({ newStatus, changedAt })),
    } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Status belum dapat dibaca." }, { status: 500 });
  }
}
