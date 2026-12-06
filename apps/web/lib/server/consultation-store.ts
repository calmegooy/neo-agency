import fs from "fs";
import path from "path";
import { demoConsultations, type DemoConsultation } from "@/lib/neo-prototype";

export function getDataDir(): string {
  const configured = process.env.NEO_DATA_DIR?.trim();
  return configured ? path.resolve(configured) : path.join(process.cwd(), "data");
}

export function getConsultationsFilePath(): string {
  return path.join(getDataDir(), "consultations.json");
}

export function ensureDataDir(): string {
  const dir = getDataDir();
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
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
