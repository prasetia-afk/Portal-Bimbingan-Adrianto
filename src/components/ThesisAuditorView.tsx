import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ClipboardCopy,
  Loader2,
  RefreshCw,
  Save,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  ANALYSIS_CLUSTERS,
  RUBRIC_DIMENSIONS,
  SAMPLE_THESIS_DRAFT,
} from '../data/knowledgeBase';
import { requestThesisAudit, type AuditThesisResponse } from '../lib/apiClient';
import type {
  ExtractedDocumentResult,
  PublishedAuditRecord,
  StudentRecord,
  StudentSubmissionRecord,
  ThesisAuditRecord,
} from '../types/agribusiness';
import {
  calculateRubricTotal,
  formatFeedbackSheet,
  getReadinessVerdict,
} from '../utils/rubric';
import { getLatestForStudent } from '../utils/studentMatch';
import { DocumentUploadDropzone } from './DocumentUploadDropzone';

interface ThesisAuditorViewProps {
  students: StudentRecord[];
  selectedStudentId: string;
  onSelectStudent: (id: string) => void;
  audits: ThesisAuditRecord[];
  studentSubmissions: StudentSubmissionRecord[];
  onSaveAudit: (audit: Omit<ThesisAuditRecord, 'id' | 'ownerId' | 'createdAtIso'>) => Promise<void>;
  onSendToStudent: (
    payload: Omit<PublishedAuditRecord, 'id' | 'ownerId' | 'sentByEmail' | 'createdAtIso'>
  ) => Promise<void>;
  incomingDraft?: { studentId: string; stageLabel: string; text: string; fileName: string } | null;
  onClearIncomingDraft?: () => void;
}

const DEFAULT_SCORES: Record<string, number> = {
  urgensi: 78,
  teori: 72,
  keselarasan: 60,
  sampling: 74,
  integritas: 65,
  pembahasan: 68,
  tatatulis: 82,
};

export function ThesisAuditorView({
  students,
  selectedStudentId,
  onSelectStudent,
  audits,
  studentSubmissions,
  onSaveAudit,
  onSendToStudent,
  incomingDraft,
  onClearIncomingDraft,
}: ThesisAuditorViewProps) {
  const activeStudent = students.find((s) => s.id === selectedStudentId) ?? students[0];
  const latestSubmission = useMemo(
    () => (activeStudent ? getLatestForStudent(studentSubmissions, activeStudent) : null),
    [studentSubmissions, activeStudent]
  );

  const [stageLabel, setStageLabel] = useState<string>(activeStudent?.stage ?? 'Proposal');
  const [draftText, setDraftText] = useState('');
  const [uploadedMeta, setUploadedMeta] = useState<Omit<ExtractedDocumentResult, 'text' | 'truncated'> | null>(null);
  const [syncedSubmissionId, setSyncedSubmissionId] = useState<string | null>(null);
  const [dimensionScores, setDimensionScores] = useState<Record<string, number>>(DEFAULT_SCORES);
  const [activeTab, setActiveTab] = useState<'matrix' | 'revisions' | 'questions' | 'sheet'>('matrix');
  const [aiResult, setAiResult] = useState<AuditThesisResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sendingToStudent, setSendingToStudent] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  // Strict per-student auto-sync: whenever activeStudent or their latest submission changes,
  // isolate draftText and metadata to ONLY that student's newest uploaded file.
  useEffect(() => {
    if (!activeStudent) return;
    if (incomingDraft && incomingDraft.studentId === activeStudent.id) return;
    setAiResult(null);
    setError(null);
    if (latestSubmission) {
      setStageLabel(latestSubmission.stageLabel || activeStudent.stage);
      setDraftText(latestSubmission.extractedText);
      setUploadedMeta({
        fileName: latestSubmission.fileName,
        fileSize: latestSubmission.fileSize,
        fileType: `${latestSubmission.fileType} · Auto-sinkron`,
        charCount: latestSubmission.extractedText.length,
      });
      setSyncedSubmissionId(latestSubmission.id);
    } else {
      setStageLabel(activeStudent.stage);
      setDraftText('');
      setUploadedMeta(null);
      setSyncedSubmissionId(null);
    }
  }, [activeStudent?.id, latestSubmission?.id]);

  useEffect(() => {
    if (incomingDraft) {
      onSelectStudent(incomingDraft.studentId);
      setStageLabel(incomingDraft.stageLabel);
      setDraftText(incomingDraft.text);
      setUploadedMeta({
        fileName: incomingDraft.fileName,
        fileSize: incomingDraft.text.length,
        fileType: 'Kiriman Mahasiswa',
        charCount: incomingDraft.text.length,
      });
      setSyncedSubmissionId('incoming');
      setSavedMessage(`Berkas kiriman "${incomingDraft.fileName}" dimuat ke ruang audit.`);
      onClearIncomingDraft?.();
    }
  }, [incomingDraft, onClearIncomingDraft, onSelectStudent]);

  function handleManualResync() {
    if (!activeStudent) return;
    if (latestSubmission) {
      setStageLabel(latestSubmission.stageLabel || activeStudent.stage);
      setDraftText(latestSubmission.extractedText);
      setUploadedMeta({
        fileName: latestSubmission.fileName,
        fileSize: latestSubmission.fileSize,
        fileType: `${latestSubmission.fileType} · Auto-sinkron`,
        charCount: latestSubmission.extractedText.length,
      });
      setSyncedSubmissionId(latestSubmission.id);
      setSavedMessage(`Disinkronkan ulang ke berkas terakhir milik ${activeStudent.name}: "${latestSubmission.fileName}".`);
    } else {
      setDraftText('');
      setUploadedMeta(null);
      setSyncedSubmissionId(null);
      setSavedMessage(`${activeStudent.name} belum mengunggah berkas di Portal Mahasiswa.`);
    }
  }

  const totalScore = useMemo(() => calculateRubricTotal(dimensionScores), [dimensionScores]);
  const verdict = useMemo(() => getReadinessVerdict(totalScore), [totalScore]);

  const previewAudit: ThesisAuditRecord | null = activeStudent
    ? {
        id: 'preview',
        ownerId: activeStudent.ownerId,
        studentId: activeStudent.id,
        stageLabel,
        totalScore,
        verdict,
        dimensionScores,
        summary:
          aiResult?.summary ??
          'Gunakan tombol "Jalankan Audit AI" untuk memperoleh diagnosis koherensi metodologis otomatis, atau sesuaikan skor tiap dimensi rubrik 100 poin secara manual.',
        alignmentMatrix: aiResult?.alignmentMatrix ?? [],
        majorRevisions:
          aiResult?.majorRevisions ?? [
            'Periksa keselarasan tujuan adopsi teknologi biner (gunakan Logit/Probit + Marginal Effects, bukan OLS).',
            'Pisahkan biaya tunai (eksplisit) dan biaya tenaga kerja keluarga/TKDK (implisit).',
          ],
        minorRevisions:
          aiResult?.minorRevisions ?? [
            'Pastikan seluruh sitasi teks sinkron dengan daftar pustaka (APA 7th / Harvard).',
          ],
        socraticQuestions:
          aiResult?.socraticQuestions ?? [
            'Mengapa Anda memilih regresi OLS dibanding Stochastic Frontier Analysis (SFA) untuk klaim efisiensi teknis?',
            'Bagaimana Anda memvalidasi pemisahan biaya tunai vs TKDK pada tabel biaya usahatani?',
          ],
        studentFeedbackDraft: aiResult?.studentFeedbackDraft ?? '',
        createdAtIso: new Date().toISOString(),
      }
    : null;

  const feedbackText =
    activeStudent && previewAudit ? formatFeedbackSheet(activeStudent, previewAudit) : '';

  const matchedCluster = useMemo(() => {
    if (!activeStudent) return ANALYSIS_CLUSTERS[0];
    return (
      ANALYSIS_CLUSTERS.find((c) => c.cluster === activeStudent.analysisCluster) ??
      ANALYSIS_CLUSTERS[0]
    );
  }, [activeStudent]);

  async function handleRunAiAudit() {
    if (!activeStudent) return;
    if (draftText.trim().length < 20) {
      setError('Masukkan potongan naskah skripsi minimal 20 karakter.');
      return;
    }
    setLoading(true);
    setError(null);
    setSavedMessage(null);
    try {
      const result = await requestThesisAudit({
        studentName: activeStudent.name,
        nim: activeStudent.nim,
        stageLabel,
        thesisTitle: activeStudent.thesisTitle,
        researchMethod: activeStudent.researchMethod,
        draftText,
      });
      setAiResult(result);
      if (result.dimensionScores) {
        setDimensionScores(result.dimensionScores);
      }
      setActiveTab('matrix');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menjalankan audit AI.');
    } finally {
      setLoading(false);
    }
  }

  async function handlePersistAudit() {
    if (!activeStudent || !previewAudit) return;
    setSaving(true);
    setError(null);
    try {
      await onSaveAudit({
        studentId: activeStudent.id,
        stageLabel,
        totalScore,
        verdict,
        dimensionScores,
        summary: previewAudit.summary,
        alignmentMatrix: previewAudit.alignmentMatrix,
        majorRevisions: previewAudit.majorRevisions,
        minorRevisions: previewAudit.minorRevisions,
        socraticQuestions: previewAudit.socraticQuestions,
        studentFeedbackDraft: feedbackText,
      });
      setSavedMessage(`Hasil audit (${totalScore}/100 · ${verdict}) disimpan ke profil ${activeStudent.name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan hasil audit.');
    } finally {
      setSaving(false);
    }
  }

  async function handleCopyFeedback() {
    await navigator.clipboard.writeText(feedbackText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function handleSendToStudentDashboard() {
    if (!activeStudent || !previewAudit) return;
    setSendingToStudent(true);
    setError(null);
    setSavedMessage(null);
    try {
      await onSendToStudent({
        studentId: activeStudent.id,
        studentUid: activeStudent.studentUid ?? '',
        studentEmail: (activeStudent.studentEmail ?? '').toLowerCase(),
        studentName: activeStudent.name,
        nim: activeStudent.nim,
        stageLabel,
        totalScore,
        verdict,
        dimensionScores,
        summary: previewAudit.summary,
        alignmentMatrix: previewAudit.alignmentMatrix,
        majorRevisions: previewAudit.majorRevisions,
        minorRevisions: previewAudit.minorRevisions,
        socraticQuestions: previewAudit.socraticQuestions,
        feedbackSheetText: feedbackText,
      });
      if (!activeStudent.studentEmail && !activeStudent.studentUid) {
        setSavedMessage(
          `Hasil evaluasi (${totalScore}/100) tersimpan untuk ${activeStudent.name}, namun akun Google mahasiswa belum terhubung — pastikan mahasiswa mendaftar di Portal Mahasiswa dengan NIM yang sama.`
        );
      } else {
        setSavedMessage(`Hasil evaluasi (${totalScore}/100 · ${verdict}) berhasil dikirim ke Dashboard Mahasiswa ${activeStudent.name}.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim hasil ke dashboard mahasiswa.');
    } finally {
      setSendingToStudent(false);
    }
  }

  const studentAudits = useMemo(
    () => (activeStudent ? audits.filter((a) => a.studentId === activeStudent.id) : []),
    [audits, activeStudent]
  );

  const verdictColor =
    verdict === 'Layak Seminar / Sidang'
      ? 'text-[#15803D]'
      : verdict === 'Revisi Minor'
        ? 'text-[#B45309]'
        : 'text-[#B91C1C]';

  if (!activeStudent) {
    return (
      <div className="rounded-lg border border-[#DDE2DA] bg-white p-10 text-center">
        <p className="text-sm font-medium text-[#17211C]">Tambahkan mahasiswa terlebih dahulu untuk memulai audit skripsi.</p>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-[#DDE2DA] pb-6">
        <div>
          <p className="text-xs font-medium text-[#6C7A72]">
            Modul 1 · Thesis Auditor & Evaluasi Kesiapan AI
          </p>
          <h1 className="mt-1 font-display text-3xl md:text-4xl font-semibold tracking-tight text-[#17211C]">
            Audit Skripsi & Rubrik 100 Poin
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4D5B53]">
            Periksa koherensi judul–tujuan–variabel–alat analisis, identifikasi red flags metodologi agribisnis, dan hasilkan lembar evaluasi bimbingan tanpa menulis ulang bab mahasiswa.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handlePersistAudit}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-md border border-[#C5CEC2] bg-white px-4 py-2 text-xs font-medium text-[#17211C] hover:bg-[#EFF2ED] disabled:opacity-60 whitespace-nowrap"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Skor ke Mahasiswa'}</span>
          </button>
          <button
            type="button"
            onClick={handleSendToStudentDashboard}
            disabled={sendingToStudent}
            className="inline-flex items-center gap-2 rounded-md border border-[#143628] bg-[#E8F0EB] px-4 py-2 text-xs font-semibold text-[#143628] hover:bg-[#DCE7DF] disabled:opacity-60 whitespace-nowrap"
          >
            {sendingToStudent ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span>{sendingToStudent ? 'Mengirim...' : 'Kirim ke Dashboard'}</span>
          </button>
          <button
            type="button"
            onClick={handleRunAiAudit}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-md bg-[#143628] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4A37] disabled:opacity-60 whitespace-nowrap"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>{loading ? 'Menganalisis...' : 'Jalankan Audit AI'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]">
          {error}
        </div>
      )}
      {savedMessage && (
        <div className="rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-xs text-[#166534]">
          {savedMessage}
        </div>
      )}

      {/* Two-zone sandbox layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Input + AI Diagnostic Report */}
        <div className="xl:col-span-7 space-y-6">
          <section className="rounded-lg border border-[#DDE2DA] bg-white p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="audit-student" className="block text-xs font-medium text-[#17211C]">
                  Mahasiswa Bimbingan
                </label>
                <select
                  id="audit-student"
                  value={activeStudent.id}
                  onChange={(e) => onSelectStudent(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — {s.nim}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="audit-stage" className="block text-xs font-medium text-[#17211C]">
                  Tahap Naskah
                </label>
                <select
                  id="audit-stage"
                  value={stageLabel}
                  onChange={(e) => setStageLabel(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                >
                  <option value="Proposal">Proposal (Bab I–III)</option>
                  <option value="Olah Data">Olah Data & Hasil</option>
                  <option value="Draft Bab IV-V">Draft Lengkap Bab I–V</option>
                  <option value="Siap Sidang">Pra-Sidang / Kompre</option>
                </select>
              </div>
            </div>

            <div className="rounded-md bg-[#F6F7F4] px-3.5 py-2.5 text-xs text-[#4D5B53]">
              <span className="font-semibold text-[#17211C]">Judul:</span> {activeStudent.thesisTitle}
              <div className="mt-1 text-[#6C7A72]">
                Klaster: {activeStudent.analysisCluster} · Metode: {activeStudent.researchMethod}
              </div>
              {!activeStudent.studentEmail && !activeStudent.studentUid && (
                <div className="mt-1.5 text-[11px] font-medium text-[#92400E]">
                  Akun portal mahasiswa belum terhubung — pengiriman otomatis aktif setelah mahasiswa masuk dengan Google.
                </div>
              )}
            </div>

            {latestSubmission ? (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-md border border-[#C3D5C9] bg-[#F4F8F5] px-3.5 py-2.5 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-[#143628]">
                    Auto-sinkron dengan berkas terakhir {activeStudent.name}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#4D5B53] truncate">
                    {latestSubmission.fileName} · {latestSubmission.stageLabel} ·{' '}
                    {new Date(latestSubmission.createdAtIso).toLocaleDateString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                    {syncedSubmissionId === latestSubmission.id ? ' · Terpasang' : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleManualResync}
                  className="inline-flex items-center gap-1.5 rounded border border-[#143628]/30 bg-white px-2.5 py-1 text-[11px] font-medium text-[#143628] hover:bg-[#E8F0EB] whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Sinkron Ulang</span>
                </button>
              </div>
            ) : (
              <div className="rounded-md border border-[#E5E9E2] bg-[#FAFBFA] px-3.5 py-2.5 text-xs text-[#6C7A72]">
                Belum ada unggahan berkas dari <strong>{activeStudent.name}</strong> di Portal Mahasiswa. Anda dapat mengunggah naskah secara manual di bawah atau memuat contoh draft.
              </div>
            )}

            <DocumentUploadDropzone
              label="Unggah Naskah Manual / Pengganti (.doc, .docx, .pdf)"
              helperText="Otomatis terisi dari unggahan terakhir mahasiswa; unggah manual bila ingin mengganti teks (maks. 10 MB)."
              uploadedMeta={uploadedMeta}
              onExtracted={(res) => {
                setDraftText(res.text);
                setUploadedMeta({
                  fileName: res.fileName,
                  fileSize: res.fileSize,
                  fileType: res.fileType,
                  charCount: res.charCount,
                });
                setSyncedSubmissionId('manual');
                setSavedMessage(
                  res.truncated
                    ? `Berkas "${res.fileName}" dimuat (dipotong otomatis pada 40.000 karakter pertama).`
                    : `Berkas "${res.fileName}" berhasil diekstrak (${res.charCount.toLocaleString('id-ID')} karakter).`
                );
              }}
              onClear={() => setUploadedMeta(null)}
            />

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="thesis-draft" className="block text-xs font-medium text-[#17211C]">
                  Potongan Naskah / Bab I–V (Anonimkan data responden sebelum diproses)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setDraftText(SAMPLE_THESIS_DRAFT);
                    setUploadedMeta(null);
                  }}
                  className="text-xs font-medium text-[#143628] hover:underline"
                >
                  Muat Contoh Draft
                </button>
              </div>
              <textarea
                id="thesis-draft"
                rows={7}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder="Unggah berkas DOC/PDF di atas atau tempelkan judul, rumusan masalah, tujuan, metodologi, atau ringkasan hasil BAB IV–V..."
                className="mt-1.5 w-full rounded-md border border-[#DDE2DA] bg-[#FCFCFB] p-3 text-xs leading-relaxed text-[#17211C] focus:border-[#143628] focus:bg-white focus:outline-none"
              />
            </div>
          </section>

          {/* Diagnostic Output Tabs */}
          <section className="rounded-lg border border-[#DDE2DA] bg-white overflow-hidden">
            <div className="flex items-center gap-1 border-b border-[#DDE2DA] bg-[#FAFBFA] p-2 overflow-x-auto">
              {(
                [
                  { id: 'matrix', label: 'Matriks Keselarasan' },
                  { id: 'revisions', label: 'Revisi Mayor & Minor' },
                  { id: 'questions', label: '5 Pertanyaan Sokratik' },
                  { id: 'sheet', label: 'Lembar Evaluasi' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    activeTab === tab.id
                      ? 'bg-white text-[#17211C] shadow-xs border border-[#DDE2DA]'
                      : 'text-[#4D5B53] hover:text-[#17211C]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-5">
              {activeTab === 'matrix' && (
                <div className="space-y-4">
                  <p className="text-xs leading-relaxed text-[#4D5B53]">
                    {previewAudit?.summary}
                  </p>
                  {previewAudit && previewAudit.alignmentMatrix.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-[#DDE2DA] text-[#526058]">
                            <th className="py-2 pr-3 font-semibold">Tujuan</th>
                            <th className="py-2 px-2 font-semibold">Variabel</th>
                            <th className="py-2 px-2 font-semibold">Alat di Naskah</th>
                            <th className="py-2 px-2 font-semibold">Evaluasi</th>
                            <th className="py-2 pl-2 font-semibold">Rekomendasi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EEF1EC]">
                          {previewAudit.alignmentMatrix.map((row, idx) => (
                            <tr key={idx} className="align-top">
                              <td className="py-2.5 pr-3 font-medium text-[#17211C]">{row.objective}</td>
                              <td className="py-2.5 px-2 text-[#4D5B53]">{row.variables}</td>
                              <td className="py-2.5 px-2 text-[#4D5B53]">{row.methodInDraft}</td>
                              <td
                                className={`py-2.5 px-2 font-semibold whitespace-nowrap ${
                                  row.assessment === 'Selaras'
                                    ? 'text-[#15803D]'
                                    : row.assessment === 'Mismatch'
                                      ? 'text-[#B91C1C]'
                                      : 'text-[#B45309]'
                                }`}
                              >
                                {row.assessment}
                              </td>
                              <td className="py-2.5 pl-2 text-[#4D5B53]">{row.recommendation}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="rounded-md bg-[#F6F7F4] p-4 space-y-2">
                      <p className="text-xs font-semibold text-[#17211C]">
                        Acuan Verifikasi Klaster: {matchedCluster.cluster}
                      </p>
                      <p className="text-xs text-[#4D5B53]">
                        Alat Baku: {matchedCluster.standardTools}
                      </p>
                      <ul className="list-disc pl-4 space-y-1 text-xs text-[#B91C1C]">
                        {matchedCluster.redFlags.map((flag, idx) => (
                          <li key={idx}>{flag}</li>
                        ))}
                      </ul>
                      <p className="text-xs text-[#143628]">
                        Standar Profesor: {matchedCluster.verificationStandard}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'revisions' && previewAudit && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-xs font-semibold text-[#B91C1C]">
                      Revisi Mayor (Substansi & Metodologi)
                    </h3>
                    <ol className="mt-2 list-decimal pl-5 space-y-1.5 text-xs leading-relaxed text-[#17211C]">
                      {previewAudit.majorRevisions.map((rev, i) => (
                        <li key={i}>{rev}</li>
                      ))}
                    </ol>
                  </div>
                  <div className="border-t border-[#EEF1EC] pt-4">
                    <h3 className="text-xs font-semibold text-[#B45309]">
                      Revisi Minor (Tata Tulis, Tabel & Sitasi)
                    </h3>
                    <ol className="mt-2 list-decimal pl-5 space-y-1.5 text-xs leading-relaxed text-[#4D5B53]">
                      {previewAudit.minorRevisions.map((rev, i) => (
                        <li key={i}>{rev}</li>
                      ))}
                    </ol>
                  </div>
                </div>
              )}

              {activeTab === 'questions' && previewAudit && (
                <div className="space-y-3">
                  <p className="text-xs text-[#6C7A72]">
                    Pertanyaan pemandu saat bimbingan tatap muka untuk menguji pemahaman asli mahasiswa:
                  </p>
                  <ol className="space-y-2.5">
                    {previewAudit.socraticQuestions.map((q, i) => (
                      <li key={i} className="rounded-md border border-[#EEF1EC] bg-[#FAFBFA] p-3 text-xs leading-relaxed text-[#17211C]">
                        <span className="font-mono font-semibold text-[#143628] mr-2">0{i + 1}.</span>
                        {q}
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {activeTab === 'sheet' && (
                <div className="space-y-3">
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-[#6C7A72]">
                      Siap disalin atau langsung dikirim ke dashboard mahasiswa bersangkutan.
                    </p>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleSendToStudentDashboard}
                        disabled={sendingToStudent}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#143628] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4A37] disabled:opacity-60 whitespace-nowrap"
                      >
                        {sendingToStudent ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                        <span>{sendingToStudent ? 'Mengirim...' : 'Kirim ke Dashboard Mahasiswa'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyFeedback}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#C5CEC2] bg-white px-3 py-1.5 text-xs font-medium text-[#17211C] hover:bg-[#EFF2ED] whitespace-nowrap"
                      >
                        {copied ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
                        <span>{copied ? 'Disalin' : 'Salin Lembar'}</span>
                      </button>
                    </div>
                  </div>
                  <pre className="whitespace-pre-wrap rounded-md border border-[#DDE2DA] bg-[#F6F7F4] p-4 font-mono text-[11px] leading-relaxed text-[#17211C]">
                    {feedbackText}
                  </pre>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right: 7-Dimension 100-Point Rubric Interactive Sliders */}
        <aside className="xl:col-span-5 space-y-6">
          <section className="rounded-lg border border-[#DDE2DA] bg-white p-5">
            <div className="flex items-baseline justify-between border-b border-[#EEF1EC] pb-4">
              <div>
                <p className="text-xs font-medium text-[#6C7A72]">Skor Kesiapan Naskah</p>
                <div className={`mt-1 text-sm font-semibold ${verdictColor}`}>{verdict}</div>
              </div>
              <div className="text-right">
                <span className="font-mono text-4xl font-semibold tabular-nums text-[#17211C]">
                  {totalScore}
                </span>
                <span className="ml-1 font-mono text-sm text-[#6C7A72]">/100</span>
              </div>
            </div>

            <div className="mt-4 space-y-4">
              {RUBRIC_DIMENSIONS.map((dim) => {
                const val = dimensionScores[dim.id] ?? 0;
                const descriptor =
                  val >= 85
                    ? dim.excellent
                    : val >= 70
                      ? dim.good
                      : val >= 50
                        ? dim.major
                        : dim.unready;
                return (
                  <div key={dim.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor={`rubric-${dim.id}`} className="font-medium text-[#17211C]">
                        {dim.label} <span className="text-[#6C7A72]">(Bobot {dim.weight})</span>
                      </label>
                      <span className="font-mono font-semibold tabular-nums text-[#143628]">
                        {val}
                      </span>
                    </div>
                    <input
                      id={`rubric-${dim.id}`}
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={val}
                      onChange={(e) =>
                        setDimensionScores((prev) => ({
                          ...prev,
                          [dim.id]: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#143628] cursor-pointer"
                    />
                    <p className="text-[11px] leading-snug text-[#6C7A72]">{descriptor}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {studentAudits.length > 0 && (
            <section className="rounded-lg border border-[#DDE2DA] bg-white p-5">
              <h2 className="font-display text-base font-semibold text-[#17211C]">
                Riwayat Audit Tersimpan
              </h2>
              <div className="mt-3 divide-y divide-[#EEF1EC]">
                {studentAudits.slice(0, 4).map((a) => (
                  <div key={a.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-medium text-[#17211C]">{a.stageLabel}</div>
                      <div className="text-[11px] text-[#6C7A72]">
                        {new Date(a.createdAtIso).toLocaleDateString('id-ID')}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-semibold tabular-nums text-[#17211C]">
                        {a.totalScore}/100
                      </div>
                      <div className="text-[11px] text-[#4D5B53]">{a.verdict}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
