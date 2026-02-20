import { createHash } from "crypto";

function normalizeForDedup(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/\s*\(remote\)\s*/gi, "")
    .replace(/\s*\[remote\]\s*/gi, "")
    .replace(/\s*-\s*remote\s*/gi, "")
    .replace(/\s+/g, " ");
}

export function generateDedupHash(
  companyName: string,
  jobTitle: string
): string {
  const normalized = `${normalizeForDedup(companyName)}::${normalizeForDedup(jobTitle)}`;
  return createHash("md5").update(normalized).digest("hex");
}
