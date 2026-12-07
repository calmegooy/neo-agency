import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(__dirname, "..");

function resolveSourceBackup(argv) {
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--file" && argv[i + 1]) {
      return path.resolve(argv[i + 1].trim());
    }
    if (!argv[i].startsWith("--")) {
      return path.resolve(argv[i].trim());
    }
  }
  throw new Error("Sertakan path file backup, mis. npm run restore:interim -- ../../backups/consultations-2026-12-06.json");
}

function main() {
  const backupFile = resolveSourceBackup(process.argv.slice(2));
  if (!fs.existsSync(backupFile)) {
    throw new Error(`File backup tidak ditemukan: ${backupFile}`);
  }

  const raw = fs.readFileSync(backupFile, "utf-8");
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error("Isi file backup tidak valid (harus berupa array JSON).");
  }

  const dataDir = process.env.NEO_DATA_DIR?.trim()
    ? path.resolve(process.env.NEO_DATA_DIR.trim())
    : path.join(webRoot, "data");
  fs.mkdirSync(dataDir, { recursive: true });

  const targetFile = path.join(dataDir, "consultations.json");
  const tmpFile = `${targetFile}.tmp`;
  fs.writeFileSync(tmpFile, `${JSON.stringify(parsed, null, 2)}\n`, "utf-8");
  fs.renameSync(tmpFile, targetFile);

  console.log(
    JSON.stringify({
      ok: true,
      restoredFrom: backupFile,
      targetFile,
      records: parsed.length,
    })
  );
}

main();
