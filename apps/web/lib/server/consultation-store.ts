import fs from "fs";
import path from "path";
import { demoConsultations, type DemoConsultation } from "@/lib/neo-prototype";

const IDEMPOTENCY_WINDOW_MS = 24 * 60 * 60 * 1000;

export type IdempotencyRecord = {
  key: string;
  consultationId: string;
  createdAt: string;
};

export function getDataDir(): string {
  const configured = process.env.NEO_DATA_DIR?.trim();
  return configured ? path.resolve(configured) : path.join(process.cwd(), "data");
}

export function getConsultationsFilePath(): string {
  return path.join(getDataDir(), "consultations.json");
}

export function getIdempotencyFilePath(): string {
  return path.join(getDataDir(), "idempotency-keys.json");
}

export function ensureDataDir(): string {
  const dir = getDataDir();
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

export function verifyDataDirWritable(): boolean {
  try {
    const dir = ensureDataDir();
    const probePath = path.join(dir, `.health-probe-${process.pid}-${Date.now()}`);
    fs.writeFileSync(probePath, "ok", "utf-8");
    fs.unlinkSync(probePath);
    return true;
  } catch {
    return false;
  }
}

export function writeJsonAtomic(filePath: string, data: unknown): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${filePath}.tmp`;
  try {
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf-8");
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) {
        fs.unlinkSync(tmpPath);
      }
    } catch {
      // ignore cleanup error after primary write failure
    }
    throw err;
  }
}

export function writeConsultations(data: DemoConsultation[], operation = "write"): void {
  const filePath = getConsultationsFilePath();
  writeJsonAtomic(filePath, data);
  console.info(`[consultation-store] ${operation} persisted (${data.length} records)`);
}

export function readConsultations(): DemoConsultation[] {
  ensureDataDir();
  const filePath = getConsultationsFilePath();
  if (!fs.existsSync(filePath)) {
    const initial = [...demoConsultations];
    writeConsultations(initial, "init");
    return initial;
  }

  const raw = fs.readFileSync(filePath, "utf-8");
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error("Invalid consultations store format");
  }
  return parsed as DemoConsultation[];
}

export function readIdempotencyRecords(now = Date.now()): IdempotencyRecord[] {
  ensureDataDir();
  const filePath = getIdempotencyFilePath();
  if (!fs.existsSync(filePath)) {
    return [];
  }
  const raw = fs.readFileSync(filePath, "utf-8");
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error("Invalid idempotency store format");
  }
  return (parsed as IdempotencyRecord[]).filter((record) => {
    if (!record || typeof record.key !== "string" || typeof record.consultationId !== "string") {
      return false;
    }
    const timestamp = Date.parse(record.createdAt);
    return Number.isFinite(timestamp) && now - timestamp <= IDEMPOTENCY_WINDOW_MS;
  });
}

export function findIdempotentConsultationId(key: string): string | null {
  const cleanKey = key.trim();
  if (!cleanKey) return null;
  const records = readIdempotencyRecords();
  return records.find((record) => record.key === cleanKey)?.consultationId ?? null;
}

export function saveIdempotencyRecord(key: string, consultationId: string): void {
  const cleanKey = key.trim();
  if (!cleanKey) return;
  const now = Date.now();
  const records = readIdempotencyRecords(now).filter((record) => record.key !== cleanKey);
  records.unshift({
    key: cleanKey,
    consultationId,
    createdAt: new Date(now).toISOString(),
  });
  writeJsonAtomic(getIdempotencyFilePath(), records);
}
