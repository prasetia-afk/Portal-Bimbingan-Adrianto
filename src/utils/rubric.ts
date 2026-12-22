import { RUBRIC_DIMENSIONS } from '../data/knowledgeBase';
import type {
  ReadinessVerdict,
  StudentRecord,
  ThesisAuditRecord,
  WeeklyLogStatus,
} from '../types/agribusiness';

/**
 * Computes weighted total score (0-100) from 0-100 scores per rubric dimension.
 */
export function calculateRubricTotal(dimensionScores: Record<string, number>): number {
  const totalWeight = RUBRIC_DIMENSIONS.reduce((sum, dim) => sum + dim.weight, 0);
  if (totalWeight <= 0) return 0;

  const weightedSum = RUBRIC_DIMENSIONS.reduce((sum, dim) => {
    const raw = dimensionScores[dim.id] ?? 0;
    const clamped = Math.max(0, Math.min(100, Number.isFinite(raw) ? raw : 0));
    return sum + clamped * dim.weight;
  }, 0);

  return Math.round(weightedSum / totalWeight);
}

/**
 * Maps a 0-100 score to the official readiness classification from Lampiran Teknis.
 */
export function getReadinessVerdict(score: number): ReadinessVerdict {
  if (score >= 85) return 'Layak Seminar / Sidang';
  if (score >= 70) return 'Revisi Minor';
  if (score >= 50) return 'Revisi Mayor';
  return 'Belum Layak / Rombak';
}

/**
 * Evaluates weekly advising health based on days since last check-in.
 */
export function getCheckInStatus(daysSinceCheckIn: number): WeeklyLogStatus {
  if (daysSinceCheckIn > 14) return 'Terlambat';
  if (daysSinceCheckIn >= 7) return 'Perlu Perhatian';
  return 'On Track';
}

/**
 * Calculates cohort summary statistics for the command center dashboard.
 */
export function summarizeCohort(students: StudentRecord[]) {
  const total = students.length;
  if (total === 0) {
    return {
      total: 0,
      avgProgress: 0,
      avgReadiness: 0,
      readyCount: 0,
      overdueCount: 0,
      attentionCount: 0,
    };
  }

  const sumProgress = students.reduce((acc, s) => acc + s.progressPercent, 0);
  const sumReadiness = students.reduce((acc, s) => acc + s.readinessScore, 0);
  const readyCount = students.filter((s) => s.readinessScore >= 85).length;
  const overdueCount = students.filter((s) => s.daysSinceCheckIn > 14).length;
  const attentionCount = students.filter(
    (s) => s.daysSinceCheckIn >= 7 && s.daysSinceCheckIn <= 14
  ).length;

  return {
    total,
    avgProgress: Math.round(sumProgress / total),
    avgReadiness: Math.round(sumReadiness / total),
    readyCount,
    overdueCount,
    attentionCount,
  };
}

/**
 * Clamps progress percentage safely within 0-100 range.
 */
export function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Generates the official copy-paste ready Lembar Evaluasi Bimbingan Skripsi Agribisnis.
 */
export function formatFeedbackSheet(student: StudentRecord, audit: ThesisAuditRecord): string {
  const dateLabel = new Date(audit.createdAtIso).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const majorLines =
    audit.majorRevisions.length > 0
      ? audit.majorRevisions.map((item, i) => `  ${i + 1}. ${item}`).join('\n')
      : '  - Tidak ada temuan revisi mayor kritis.';

  const minorLines =
    audit.minorRevisions.length > 0
      ? audit.minorRevisions.map((item, i) => `  ${i + 1}. ${item}`).join('\n')
      : '  - Perhatikan kerapian sitasi dan tabel sesuai pedoman prodi.';

  const questionLines =
    audit.socraticQuestions.length > 0
      ? audit.socraticQuestions.map((q, i) => `  ${i + 1}) ${q}`).join('\n')
      : '  1) Jelaskan kembali alasan pemilihan alat analisis dibandingkan alternatif lainnya.';

  return `=====================================================
LEMBAR EVALUASI BIMBINGAN TUGAS AKHIR / SKRIPSI
Nama Mahasiswa : ${student.name} (${student.nim})
Tanggal Review : ${dateLabel}
Tahap Naskah   : ${audit.stageLabel} | Skor Kesiapan: ${audit.totalScore} / 100
Status         : ${audit.verdict}
=====================================================

1. RINGKASAN & KEKUATAN UTAMA:
${audit.summary}

2. REVISI MAYOR (WAJIB DISELESAIKAN SEBELUM BIMBINGAN BERIKUTNYA):
${majorLines}

3. REVISI MINOR (TATA TULIS, TABEL & SITASI):
${minorLines}

4. PERTANYAAN YANG HARUS SIAP ANDA JAWAB SAAT BIMBINGAN TATAP MUKA:
${questionLines}`;
}
