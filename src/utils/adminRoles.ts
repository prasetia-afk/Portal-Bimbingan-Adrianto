export const PRIMARY_ADMIN_EMAIL = 'pebriadriaantoprasetia@mail.ugm.ac.id';

export function normalizeEmail(email: string | null | undefined): string {
  return (email ?? '').trim().toLowerCase();
}

export function isValidEmailFormat(email: string): boolean {
  const normalized = normalizeEmail(email);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) && normalized.length <= 160;
}

export function isPrimaryAdminEmail(email: string | null | undefined): boolean {
  return normalizeEmail(email) === PRIMARY_ADMIN_EMAIL;
}

export function isAdminEmail(
  email: string | null | undefined,
  backupAdminEmails: string[] = []
): boolean {
  const normalized = normalizeEmail(email);
  if (!normalized) return false;
  if (normalized === PRIMARY_ADMIN_EMAIL) return true;
  return backupAdminEmails.some((e) => normalizeEmail(e) === normalized);
}

export function sanitizeBackupAdminList(emails: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of emails) {
    const clean = normalizeEmail(raw);
    if (!clean || clean === PRIMARY_ADMIN_EMAIL || !isValidEmailFormat(clean)) continue;
    if (seen.has(clean)) continue;
    seen.add(clean);
    result.push(clean);
    if (result.length >= 20) break;
  }
  return result;
}
