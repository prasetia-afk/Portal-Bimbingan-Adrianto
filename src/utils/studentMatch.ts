import type { StudentRecord } from '../types/agribusiness';

export interface StudentMatchable {
  studentId?: string;
  studentUid?: string;
  studentEmail?: string;
  nim?: string;
  createdAtIso?: string;
}

function norm(val: string | undefined | null): string {
  return (val ?? '').trim().toLowerCase();
}

function normNim(val: string | undefined | null): string {
  return (val ?? '').replace(/\s+/g, '').toLowerCase();
}

/**
 * Strictly checks whether a submission / audit / survey / defense record belongs
 * to a specific student. Never falls back to an unrelated student.
 */
export function recordBelongsToStudent(
  record: StudentMatchable,
  student: Pick<StudentRecord, 'id' | 'studentUid' | 'studentEmail' | 'nim'> | null | undefined
): boolean {
  if (!student) return false;

  const rId = (record.studentId ?? '').trim();
  const sId = (student.id ?? '').trim();
  if (rId && sId && rId === sId) return true;

  const rUid = (record.studentUid ?? '').trim();
  const sUid = (student.studentUid ?? '').trim();
  if (rUid && sUid && rUid === sUid) return true;

  const rEmail = norm(record.studentEmail);
  const sEmail = norm(student.studentEmail);
  if (rEmail && sEmail && rEmail === sEmail) return true;

  const rNim = normNim(record.nim);
  const sNim = normNim(student.nim);
  if (rNim && sNim && rNim === sNim) return true;

  return false;
}

/**
 * Filters records strictly to the given student and sorts newest first.
 */
export function filterStudentRecords<T extends StudentMatchable>(
  records: T[],
  student: Pick<StudentRecord, 'id' | 'studentUid' | 'studentEmail' | 'nim'> | null | undefined
): T[] {
  if (!student) return [];
  return records
    .filter((rec) => recordBelongsToStudent(rec, student))
    .sort((a, b) => (b.createdAtIso ?? '').localeCompare(a.createdAtIso ?? ''));
}

/**
 * Returns the single latest record strictly belonging to the given student, or null.
 */
export function getLatestForStudent<T extends StudentMatchable>(
  records: T[],
  student: Pick<StudentRecord, 'id' | 'studentUid' | 'studentEmail' | 'nim'> | null | undefined
): T | null {
  const list = filterStudentRecords(records, student);
  return list[0] ?? null;
}

/**
 * Returns true if a string contains an http(s) URL.
 */
export function extractJournalUrl(input: string): string | null {
  const match = input.match(/https?:\/\/[^\s<>"{}|\\^`[\]]+/i);
  if (!match) return null;
  try {
    const parsed = new URL(match[0]);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}
