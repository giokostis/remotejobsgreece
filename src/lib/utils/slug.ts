export function generateSlug(text: string, maxLength = 80): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, maxLength);
}

export function generateJobSlug(
  companyName: string,
  title: string,
  id: number
): string {
  const base = generateSlug(`${title} at ${companyName}`, 120);
  return `${base}-${id}`;
}
