import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(__dirname, "..");
const repoRoot = path.resolve(webRoot, "../..");
const MAX_BACKUPS = 7;

function parseArgs(argv) {
  let date = new Date().toISOString().slice(0, 10);
  let backupDir = path.join(repoRoot, "backups");

  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--date" && argv[i + 1]) {
      date = argv[i + 1].trim();
      i += 1;
    } else if (argv[i] === "--backup-dir" && argv[i + 1]) {
      backupDir = path.resolve(argv[i + 1].trim());
      i += 1;
    }
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error(`Format tanggal harus YYYY-MM-DD, diterima: ${date}`);
  }
  return { date, backupDir };
}

function main() {
  const { date, backupDir } = parseArgs(process.argv.slice(2));
  const dataDir = process.env.NEO_DATA_DIR?.trim()
    ? path.resolve(process.env.NEO_DATA_DIR.trim())
    : path.join(webRoot, "data");
  const sourceFile = path.join(dataDir, "consultations.json");

  if (!fs.existsSync(sourceFile)) {
    throw new Error(`Sumber data tidak ditemukan: ${sourceFile}`);
  }

  const raw = fs.readFileSync(sourceFile, "utf-8");
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error("Format consultations.json tidak valid (harus berupa array JSON).");
  }

  fs.mkdirSync(backupDir, { recursive: true });
  const targetFile = path.join(backupDir, `consultations-${date}.json`);
  const tmpFile = `${targetFile}.tmp`;
  fs.writeFileSync(tmpFile, `${JSON.stringify(parsed, null, 2)}\n`, "utf-8");
  fs.renameSync(tmpFile, targetFile);

  const backupFiles = fs
    .readdirSync(backupDir)
    .filter((name) => /^consultations-\d{4}-\d{2}-\d{2}\.json$/.test(name))
    .sort()
    .reverse();

  const removed = [];
  for (const oldFile of backupFiles.slice(MAX_BACKUPS)) {
    fs.unlinkSync(path.join(backupDir, oldFile));
    removed.push(oldFile);
  }

  console.log(
    JSON.stringify({
      ok: true,
      backupFile: targetFile,
      records: parsed.length,
      retained: Math.min(backupFiles.length, MAX_BACKUPS),
      pruned: removed.length,
    })
  );
}

main();
