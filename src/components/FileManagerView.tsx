import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Database,
  Eye,
  FileCheck2,
  FileText,
  FolderOpen,
  GraduationCap,
  Loader2,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  PublishedAuditRecord,
  StudentDefenseLogRecord,
  StudentRecord,
  StudentSubmissionRecord,
  StudentSurveySubmissionRecord,
} from '../types/agribusiness';

export type ManagedFileType =
  | 'submission'
  | 'survey'
  | 'publishedAudit'
  | 'defenseLog';

interface ManagedFileItem {
  key: string;
  id: string;
  type: ManagedFileType;
  typeLabel: string;
  title: string;
  subtitle: string;
  studentId: string;
  studentName: string;
  nim: string;
  sizeBytes: number;
  createdAtIso: string;
  ageDays: number;
  previewText: string;
  rawSubmission?: StudentSubmissionRecord;
}

interface FileManagerViewProps {
  students: StudentRecord[];
  submissions: StudentSubmissionRecord[];
  surveySubmissions: StudentSurveySubmissionRecord[];
  publishedAudits: PublishedAuditRecord[];
  defenseLogs: StudentDefenseLogRecord[];
  onDeleteSubmission: (id: string) => Promise<void>;
  onDeleteSurveySubmission: (id: string) => Promise<void>;
  onDeletePublishedAudit: (id: string) => Promise<void>;
  onDeleteDefenseLog: (id: string) => Promise<void>;
  onOpenSubmissionInAudit: (submission: StudentSubmissionRecord) => void;
}

const TYPE_META: Record<
  ManagedFileType,
  { label: string; badgeClass: string; icon: typeof FileText }
> = {
  submission: {
    label: 'Naskah Skripsi',
    badgeClass: 'bg-[#E8F0EB] text-[#143628]',
    icon: FileText,
  },
  survey: {
    label: 'Data & Kuesioner',
    badgeClass: 'bg-[#E0F2FE] text-[#0369A1]',
    icon: Database,
  },
  publishedAudit: {
    label: 'Evaluasi Terkirim',
    badgeClass: 'bg-[#FEF3C7] text-[#92400E]',
    icon: FileCheck2,
  },
  defenseLog: {
    label: 'Latihan Sidang',
    badgeClass: 'bg-[#F3E8FF] text-[#6B21A8]',
    icon: GraduationCap,
  },
};

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function calcAgeDays(iso: string): number {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return 0;
  return Math.max(0, Math.floor((Date.now() - ts) / 86_400_000));
}

export function FileManagerView({
  students,
  submissions,
  surveySubmissions,
  publishedAudits,
  defenseLogs,
  onDeleteSubmission,
  onDeleteSurveySubmission,
  onDeletePublishedAudit,
  onDeleteDefenseLog,
  onOpenSubmissionInAudit,
}: FileManagerViewProps) {
  const [typeFilter, setTypeFilter] = useState<'Semua' | ManagedFileType>('Semua');
  const [studentFilter, setStudentFilter] = useState<string>('Semua');
  const [ageFilter, setAgeFilter] = useState<'Semua' | '30' | '90'>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewItem, setPreviewItem] = useState<ManagedFileItem | null>(null);
  const [confirmTargets, setConfirmTargets] = useState<{
    title: string;
    description: string;
    items: ManagedFileItem[];
  } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const studentById = useMemo(() => {
    const map = new Map<string, StudentRecord>();
    students.forEach((s) => map.set(s.id, s));
    return map;
  }, [students]);

  const allItems = useMemo<ManagedFileItem[]>(() => {
    const list: ManagedFileItem[] = [];

    submissions.forEach((sub) => {
      list.push({
        key: `submission:${sub.id}`,
        id: sub.id,
        type: 'submission',
        typeLabel: TYPE_META.submission.label,
        title: sub.fileName || 'Naskah Tanpa Judul',
        subtitle: `${sub.fileType} · ${sub.stageLabel}${sub.notes ? ` · ${sub.notes}` : ''}`,
        studentId: sub.studentId,
        studentName: sub.studentName || studentById.get(sub.studentId)?.name || 'Mahasiswa',
        nim: sub.nim || studentById.get(sub.studentId)?.nim || '-',
        sizeBytes: sub.fileSize || sub.extractedText.length,
        createdAtIso: sub.createdAtIso,
        ageDays: calcAgeDays(sub.createdAtIso),
        previewText: sub.extractedText || '(Tidak ada teks terekstrak)',
        rawSubmission: sub,
      });
    });

    surveySubmissions.forEach((srv) => {
      const sizeBytes =
        (srv.csvFileSize || srv.rawCsv.length) +
        (srv.questionnaireFileSize || srv.questionnaireText?.length || 0);
      const previewParts = [
        `Dataset: ${srv.datasetLabel}`,
        `Komoditas: ${srv.commodity} · Software: ${srv.analysisSoftware}`,
        `Baris: ${srv.rowCount} · Anomali: ${srv.anomalyCount} · Risiko: ${srv.riskLevel}`,
        srv.notes ? `Catatan: ${srv.notes}` : '',
        '',
        '--- CUPLIKAN CSV ---',
        srv.rawCsv.slice(0, 4000),
      ];
      if (srv.questionnaireText) {
        previewParts.push(
          '',
          `--- KUESIONER (${srv.questionnaireFileName || 'lampiran'}) ---`,
          srv.questionnaireText.slice(0, 3000)
        );
      }
      list.push({
        key: `survey:${srv.id}`,
        id: srv.id,
        type: 'survey',
        typeLabel: TYPE_META.survey.label,
        title: srv.csvFileName || srv.datasetLabel,
        subtitle: `${srv.commodity} · ${srv.analysisSoftware} · ${srv.rowCount} baris · Risiko ${srv.riskLevel}`,
        studentId: srv.studentId,
        studentName: srv.studentName || studentById.get(srv.studentId)?.name || 'Mahasiswa',
        nim: srv.nim || studentById.get(srv.studentId)?.nim || '-',
        sizeBytes,
        createdAtIso: srv.createdAtIso,
        ageDays: calcAgeDays(srv.createdAtIso),
        previewText: previewParts.filter(Boolean).join('\n'),
      });
    });

    publishedAudits.forEach((aud) => {
      list.push({
        key: `publishedAudit:${aud.id}`,
        id: aud.id,
        type: 'publishedAudit',
        typeLabel: TYPE_META.publishedAudit.label,
        title: `Evaluasi ${aud.stageLabel} (${aud.totalScore}/100)`,
        subtitle: `${aud.verdict} · Dikirim ke ${aud.studentEmail || 'Dashboard Mahasiswa'}`,
        studentId: aud.studentId,
        studentName: aud.studentName || studentById.get(aud.studentId)?.name || 'Mahasiswa',
        nim: aud.nim || studentById.get(aud.studentId)?.nim || '-',
        sizeBytes: aud.feedbackSheetText.length + aud.summary.length,
        createdAtIso: aud.createdAtIso,
        ageDays: calcAgeDays(aud.createdAtIso),
        previewText: aud.feedbackSheetText || aud.summary || '(Tidak ada ringkasan)',
      });
    });

    defenseLogs.forEach((log) => {
      const s = studentById.get(log.studentId);
      const evidenceParts = [
        log.evidenceFileName ? `Berkas Bukti: ${log.evidenceFileName}` : '',
        log.evidenceUrl ? `Tautan Bukti: ${log.evidenceUrl}` : '',
        log.evidenceExtractedText
          ? `\n--- TEKS BUKTI ---\n${log.evidenceExtractedText.slice(0, 4000)}`
          : '',
      ].filter(Boolean);
      const subtitleExtra = log.evidenceFileName
        ? ` · Bukti: ${log.evidenceFileName}`
        : log.evidenceUrl
          ? ' · Disertai tautan bukti'
          : '';
      list.push({
        key: `defenseLog:${log.id}`,
        id: log.id,
        type: 'defenseLog',
        typeLabel: TYPE_META.defenseLog.label,
        title: `${log.level} — ${log.focusArea || 'Latihan Sidang'}`,
        subtitle: `Keyakinan diri: ${log.selfConfidence}${subtitleExtra}`,
        studentId: log.studentId,
        studentName: s?.name || log.studentEmail || 'Mahasiswa',
        nim: s?.nim || '-',
        sizeBytes:
          log.question.length +
          log.studentAnswer.length +
          (log.evidenceFileSize || log.evidenceExtractedText?.length || 0),
        createdAtIso: log.createdAtIso,
        ageDays: calcAgeDays(log.createdAtIso),
        previewText: [
          `PERTANYAAN:\n${log.question}`,
          `\nDRAFT JAWABAN MAHASISWA:\n${log.studentAnswer}`,
          evidenceParts.length > 0 ? `\n${evidenceParts.join('\n')}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
      });
    });

    return list.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  }, [submissions, surveySubmissions, publishedAudits, defenseLogs, studentById]);

  const totalBytes = useMemo(
    () => allItems.reduce((acc, item) => acc + item.sizeBytes, 0),
    [allItems]
  );
  const olderThan30 = useMemo(
    () => allItems.filter((item) => item.ageDays >= 30),
    [allItems]
  );
  const olderThan90 = useMemo(
    () => allItems.filter((item) => item.ageDays >= 90),
    [allItems]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allItems.filter((item) => {
      if (typeFilter !== 'Semua' && item.type !== typeFilter) return false;
      if (studentFilter !== 'Semua' && item.studentId !== studentFilter) return false;
      if (ageFilter === '30' && item.ageDays < 30) return false;
      if (ageFilter === '90' && item.ageDays < 90) return false;
      if (q) {
        const hay = `${item.title} ${item.subtitle} ${item.studentName} ${item.nim} ${item.typeLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allItems, typeFilter, studentFilter, ageFilter, searchQuery]);

  async function executeDelete(items: ManagedFileItem[]) {
    if (items.length === 0) return;
    setDeleting(true);
    setError(null);
    setNotice(null);
    let deletedCount = 0;
    try {
      for (const item of items) {
        if (item.type === 'submission') {
          await onDeleteSubmission(item.id);
        } else if (item.type === 'survey') {
          await onDeleteSurveySubmission(item.id);
        } else if (item.type === 'publishedAudit') {
          await onDeletePublishedAudit(item.id);
        } else if (item.type === 'defenseLog') {
          await onDeleteDefenseLog(item.id);
        }
        deletedCount += 1;
      }
      setConfirmTargets(null);
      if (previewItem && items.some((i) => i.key === previewItem.key)) {
        setPreviewItem(null);
      }
      setNotice(`${deletedCount} berkas berhasil dihapus dari penyimpanan cloud.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? `Sebagian berkas gagal dihapus (${deletedCount}/${items.length}): ${err.message}`
          : 'Gagal menghapus berkas dari penyimpanan cloud.'
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-[#DDE2DA] pb-6">
        <div>
          <p className="text-xs font-medium text-[#6C7A72]">
            Tata Kelola Penyimpanan Cloud · Seluruh Modul Portal
          </p>
          <h1 className="mt-1 font-display text-3xl md:text-4xl font-semibold tracking-tight text-[#17211C]">
            Manajemen Berkas
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4D5B53]">
            Pantau, pratinjau, dan bersihkan berkas lama lintas naskah skripsi, tabulasi kuesioner, evaluasi terkirim, dan draft latihan sidang agar penyimpanan tetap rapi.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={olderThan30.length === 0}
            onClick={() =>
              setConfirmTargets({
                title: 'Hapus Berkas Lebih dari 30 Hari',
                description: `Tindakan ini akan menghapus permanen ${olderThan30.length} berkas yang berumur ≥ 30 hari dari Firestore.`,
                items: olderThan30,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-md border border-[#F59E0B]/60 bg-[#FFFBEB] px-3.5 py-2 text-xs font-semibold text-[#92400E] hover:bg-[#FEF3C7] disabled:opacity-40 whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Bersihkan &gt; 30 Hari ({olderThan30.length})</span>
          </button>
          <button
            type="button"
            disabled={olderThan90.length === 0}
            onClick={() =>
              setConfirmTargets({
                title: 'Hapus Berkas Lebih dari 90 Hari',
                description: `Tindakan ini akan menghapus permanen ${olderThan90.length} berkas yang berumur ≥ 90 hari dari Firestore.`,
                items: olderThan90,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] disabled:opacity-40 whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Bersihkan &gt; 90 Hari ({olderThan90.length})</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-xs text-[#166534]">
          {notice}
        </div>
      )}

      {/* Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-[#DDE2DA] bg-white rounded-lg overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-[#DDE2DA]">
        <div className="p-4 sm:p-5">
          <p className="text-xs text-[#6C7A72]">Total Berkas Cloud</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#17211C]">
            {allItems.length}
          </p>
          <p className="mt-1 text-[11px] text-[#4D5B53]">
            {submissions.length} naskah · {surveySubmissions.length} data survei
          </p>
        </div>
        <div className="p-4 sm:p-5 border-l border-[#DDE2DA] lg:border-l-0">
          <p className="text-xs text-[#6C7A72]">Estimasi Ukuran</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#143628]">
            {formatBytes(totalBytes)}
          </p>
          <p className="mt-1 text-[11px] text-[#4D5B53]">
            {publishedAudits.length} evaluasi · {defenseLogs.length} latihan
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-[#6C7A72]">Berumur &gt; 30 Hari</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#B45309]">
            {olderThan30.length}
          </p>
          <p className="mt-1 text-[11px] text-[#4D5B53]">Kandidat arsip berkala</p>
        </div>
        <div className="p-4 sm:p-5 border-l border-[#DDE2DA] lg:border-l-0">
          <p className="text-xs text-[#6C7A72]">Berumur &gt; 90 Hari</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#B91C1C]">
            {olderThan90.length}
          </p>
          <p className="mt-1 text-[11px] text-[#4D5B53]">Disarankan dibersihkan</p>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="rounded-lg border border-[#DDE2DA] bg-white p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-[#6C7A72] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama berkas, mahasiswa, NIM..."
              aria-label="Cari berkas"
              className="w-full rounded-md border border-[#DDE2DA] pl-8 pr-3 py-2 text-xs focus:border-[#143628] focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter tipe berkas"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'Semua' | ManagedFileType)}
            className="rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-xs focus:border-[#143628] focus:outline-none"
          >
            <option value="Semua">Semua Jenis Berkas</option>
            <option value="submission">Naskah Skripsi</option>
            <option value="survey">Data &amp; Kuesioner</option>
            <option value="publishedAudit">Evaluasi Terkirim</option>
            <option value="defenseLog">Latihan Sidang</option>
          </select>
          <select
            aria-label="Filter mahasiswa"
            value={studentFilter}
            onChange={(e) => setStudentFilter(e.target.value)}
            className="rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-xs focus:border-[#143628] focus:outline-none"
          >
            <option value="Semua">Semua Mahasiswa</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.nim})
              </option>
            ))}
          </select>
          <select
            aria-label="Filter umur berkas"
            value={ageFilter}
            onChange={(e) => setAgeFilter(e.target.value as 'Semua' | '30' | '90')}
            className="rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-xs focus:border-[#143628] focus:outline-none"
          >
            <option value="Semua">Semua Umur Berkas</option>
            <option value="30">Lebih dari 30 Hari</option>
            <option value="90">Lebih dari 90 Hari</option>
          </select>
        </div>
        <div className="flex items-center justify-between text-[11px] text-[#6C7A72]">
          <span>
            Menampilkan <strong className="text-[#17211C]">{filteredItems.length}</strong> dari{' '}
            {allItems.length} berkas
          </span>
          {(typeFilter !== 'Semua' ||
            studentFilter !== 'Semua' ||
            ageFilter !== 'Semua' ||
            searchQuery.trim() !== '') && (
            <button
              type="button"
              onClick={() => {
                setTypeFilter('Semua');
                setStudentFilter('Semua');
                setAgeFilter('Semua');
                setSearchQuery('');
              }}
              className="font-medium text-[#143628] hover:underline"
            >
              Reset Filter
            </button>
          )}
        </div>
      </section>

      {/* File List */}
      <section className="rounded-lg border border-[#DDE2DA] bg-white overflow-hidden">
        {filteredItems.length === 0 ? (
          <div className="px-6 py-14 text-center space-y-2">
            <FolderOpen className="h-8 w-8 mx-auto text-[#A8BCB1]" />
            <p className="text-sm font-medium text-[#17211C]">Tidak ada berkas yang cocok</p>
            <p className="text-xs text-[#6C7A72]">
              Coba ubah filter pencarian atau tunggu mahasiswa mengunggah dokumen baru.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#EEF1EC]">
            {filteredItems.map((item) => {
              const meta = TYPE_META[item.type];
              const Icon = meta.icon;
              return (
                <div
                  key={item.key}
                  className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 hover:bg-[#FAFBFA] transition-colors"
                >
                  <div className="min-w-0 space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${meta.badgeClass}`}
                      >
                        <Icon className="h-3 w-3" />
                        {meta.label}
                      </span>
                      <span className="text-sm font-semibold text-[#17211C] truncate">
                        {item.title}
                      </span>
                      {item.ageDays >= 30 && (
                        <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#92400E]">
                          {item.ageDays}h
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#4D5B53] line-clamp-1">{item.subtitle}</p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#6C7A72]">
                      <span className="font-medium text-[#17211C]">
                        {item.studentName} ({item.nim})
                      </span>
                      <span className="font-mono">{formatBytes(item.sizeBytes)}</span>
                      <span className="font-mono">
                        {new Date(item.createdAtIso).toLocaleDateString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {item.rawSubmission && (
                      <button
                        type="button"
                        onClick={() => onOpenSubmissionInAudit(item.rawSubmission!)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#143628]/30 bg-[#E8F0EB] px-2.5 py-1.5 text-xs font-medium text-[#143628] hover:bg-[#DCE7DF] whitespace-nowrap"
                      >
                        <span>Audit</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setPreviewItem(item)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#DDE2DA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#17211C] hover:bg-[#EFF2ED] whitespace-nowrap"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Pratinjau</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmTargets({
                          title: 'Hapus Berkas Permanen',
                          description: `Hapus "${item.title}" milik ${item.studentName} dari penyimpanan cloud? Tindakan ini tidak dapat dibatalkan.`,
                          items: [item],
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-[#FECACA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] whitespace-nowrap"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Preview Modal */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau berkas"
        >
          <div className="w-full max-w-2xl rounded-lg border border-[#DDE2DA] bg-white shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="flex items-start justify-between gap-4 border-b border-[#DDE2DA] px-5 py-4">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#143628]">
                  {previewItem.typeLabel} · {previewItem.studentName} ({previewItem.nim})
                </p>
                <h2 className="mt-0.5 font-display text-lg font-semibold text-[#17211C] truncate">
                  {previewItem.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Tutup pratinjau"
                className="rounded-md p-1.5 text-[#6C7A72] hover:bg-[#EFF2ED] hover:text-[#17211C]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1">
              <pre className="whitespace-pre-wrap rounded-md border border-[#EEF1EC] bg-[#FAFBFA] p-4 font-mono text-[11px] leading-relaxed text-[#17211C]">
                {previewItem.previewText}
              </pre>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-[#DDE2DA] bg-[#FAFBFA] px-5 py-3">
              <span className="font-mono text-[11px] text-[#6C7A72]">
                {formatBytes(previewItem.sizeBytes)} · {previewItem.ageDays} hari lalu
              </span>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="rounded-md border border-[#C5CEC2] bg-white px-4 py-1.5 text-xs font-medium text-[#17211C] hover:bg-[#EFF2ED]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-Page Delete Confirmation Modal (never window.confirm) */}
      {confirmTargets && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Konfirmasi hapus berkas"
        >
          <div className="w-full max-w-md rounded-lg border border-[#DDE2DA] bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-[#FEF2F2] p-2 text-[#B91C1C] shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-lg font-semibold text-[#17211C]">
                  {confirmTargets.title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#4D5B53]">
                  {confirmTargets.description}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmTargets(null)}
                className="rounded-md border border-[#C5CEC2] bg-white px-4 py-2 text-xs font-medium text-[#17211C] hover:bg-[#EFF2ED] disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void executeDelete(confirmTargets.items)}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#B91C1C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#991B1B] disabled:opacity-60"
              >
                {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                <span>{deleting ? 'Menghapus...' : `Ya, Hapus (${confirmTargets.items.length})`}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
