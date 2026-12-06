import { randomInt } from "node:crypto";

export const REFERENCE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const SUFFIX_LENGTH = 6;

export function formatReferenceDate(now: Date): string {
  return now.toISOString().slice(0, 10).replace(/-/g, "");
}

export function generateReferenceSuffix(length = SUFFIX_LENGTH): string {
  let suffix = "";
  for (let i = 0; i < length; i += 1) {
    suffix += REFERENCE_ALPHABET[randomInt(0, REFERENCE_ALPHABET.length)];
  }
  return suffix;
}

export function generateUniqueReference(
  now: Date,
  existingIds: ReadonlySet<string>,
  maxAttempts = 5
): string {
  const datePart = formatReferenceDate(now);
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const candidate = `NA-${datePart}-${generateReferenceSuffix()}`;
    if (!existingIds.has(candidate.toUpperCase())) {
      return candidate;
    }
  }
  throw new Error("Gagal menghasilkan nomor referensi unik setelah batas percobaan.");
}
