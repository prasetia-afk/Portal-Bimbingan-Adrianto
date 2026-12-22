import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCopy,
  Clock,
  ExternalLink,
  Loader2,
  MessageSquare,
  Paperclip,
  Play,
  RefreshCw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { getClusterDefenseQuestions } from '../data/knowledgeBase';
import {
  requestDefenseEvaluation,
  requestDefenseQuestions,
} from '../lib/apiClient';
import type {
  DefenseAccessStatus,
  DefenseLevel,
  DefenseQuestion,
  DefenseSessionRecord,
  ExtractedDocumentResult,
  StudentDefenseLogRecord,
  StudentRecord,
  StudentSubmissionRecord,
} from '../types/agribusiness';
import { filterStudentRecords, getLatestForStudent } from '../utils/studentMatch';
import { sanitizeExternalUrl } from '../utils/auditPdf';
import { DocumentUploadDropzone } from './DocumentUploadDropzone';

interface DefenseSimulatorViewProps {
  students: StudentRecord[];
  selectedStudentId: string;
  onSelectStudent: (id: string) => void;
  sessions: DefenseSessionRecord[];
  studentSubmissions: StudentSubmissionRecord[];
  studentDefenseLogs: StudentDefenseLogRecord[];
  onSaveSession: (session: Omit<DefenseSessionRecord, 'id' | 'ownerId' | 'createdAtIso'>) => Promise<void>;
  onReviewDefenseAccess: (
    studentId: string,
    status: Extract<DefenseAccessStatus, 'approved' | 'rejected'>
  ) => Promise<void>;
}

const ACCESS_META: Record<DefenseAccessStatus, { label: string; className: string }> = {
  none: { label: 'Belum Mengajukan', className: 'bg-[#EFF2ED] text-[#4D5B53]' },
  pending: { label: 'Menunggu Persetujuan', className: 'bg-[#FEF3C7] text-[#92400E]' },
  approved: { label: 'Disetujui (Terbuka)', className: 'bg-[#E8F0EB] text-[#15803D]' },
  rejected: { label: 'Ditolak / Perlu Revisi', className: 'bg-[#FEF2F2] text-[#B91C1C]' },
};

export function DefenseSimulatorView({
  students,
  selectedStudentId,
  onSelectStudent,
  sessions,
  studentSubmissions,
  studentDefenseLogs,
  onSaveSession,
  onReviewDefenseAccess,
}: DefenseSimulatorViewProps) {
  const activeStudent = students.find((s) => s.id === selectedStudentId) ?? students[0];
  const latestSubmission = useMemo(
    () => (activeStudent ? getLatestForStudent(studentSubmissions, activeStudent) : null),
    [studentSubmissions, activeStudent]
  );
  const pendingRequests = useMemo(
    () => students.filter((s) => s.defenseAccessStatus === 'pending'),
    [students]
  );
  const activeStudentPracticeLogs = useMemo(
    () => (activeStudent ? filterStudentRecords(studentDefenseLogs, activeStudent) : []),
    [studentDefenseLogs, activeStudent]
  );

  const [questions, setQuestions] = useState<DefenseQuestion[]>(() =>
    getClusterDefenseQuestions(activeStudent?.analysisCluster ?? '')
  );
  const [activeQuestionId, setActiveQuestionId] = useState(() => questions[0]?.id ?? 'dq-1');
  const [levelFilter, setLevelFilter] = useState<DefenseLevel | 'Semua'>('Semua');
  const [studentAnswer, setStudentAnswer] = useState('');
  const [draftContext, setDraftContext] = useState('');
  const [draftMeta, setDraftMeta] = useState<Omit<ExtractedDocumentResult, 'text' | 'truncated'> | null>(null);
  const [answerMeta, setAnswerMeta] = useState<Omit<ExtractedDocumentResult, 'text' | 'truncated'> | null>(null);
  const [generating, setGenerating] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [latestEvaluation, setLatestEvaluation] = useState<DefenseSessionRecord | null>(null);

  // Strict per-student isolation & auto-sync with latest uploaded submission
  useEffect(() => {
    if (!activeStudent) return;
    const clusterQuestions = getClusterDefenseQuestions(activeStudent.analysisCluster);
    setQuestions(clusterQuestions);
    setActiveQuestionId(clusterQuestions[0]?.id ?? 'dq-1');
    setStudentAnswer('');
    setAnswerMeta(null);
    setLatestEvaluation(null);
    setError(null);
    if (latestSubmission) {
      setDraftContext(latestSubmission.extractedText.slice(0, 12000));
      setDraftMeta({
        fileName: latestSubmission.fileName,
        fileSize: latestSubmission.fileSize,
        fileType: `${latestSubmission.fileType} · Auto-sinkron`,
        charCount: latestSubmission.extractedText.length,
      });
    } else {
      setDraftContext('');
      setDraftMeta(null);
    }
  }, [activeStudent?.id, latestSubmission?.id]);

  const filteredQuestions = useMemo(
    () => questions.filter((q) => levelFilter === 'Semua' || q.level === levelFilter),
    [questions, levelFilter]
  );

  const activeQuestion =
    questions.find((q) => q.id === activeQuestionId) ?? filteredQuestions[0] ?? questions[0];

  const studentSessions = useMemo(
    () => (activeStudent ? sessions.filter((s) => s.studentId === activeStudent.id) : []),
    [sessions, activeStudent]
  );

  const avgScore = useMemo(() => {
    if (studentSessions.length === 0) return null;
    const sum = studentSessions.reduce((acc, s) => acc + s.aiScore, 0);
    return Math.round(sum / studentSessions.length);
  }, [studentSessions]);

  function handleResyncSubmission() {
    if (!activeStudent) return;
    if (latestSubmission) {
      setDraftContext(latestSubmission.extractedText.slice(0, 12000));
      setDraftMeta({
        fileName: latestSubmission.fileName,
        fileSize: latestSubmission.fileSize,
        fileType: `${latestSubmission.fileType} · Auto-sinkron`,
        charCount: latestSubmission.extractedText.length,
      });
      setNotice(`Konteks sidang disinkronkan ke berkas terakhir milik ${activeStudent.name}: "${latestSubmission.fileName}".`);
    } else {
      setDraftContext('');
      setDraftMeta(null);
      setNotice(`${activeStudent.name} belum mengunggah berkas skripsi di Portal Mahasiswa.`);
    }
  }

  async function handleReviewRequest(
    studentId: string,
    studentName: string,
    status: Extract<DefenseAccessStatus, 'approved' | 'rejected'>
  ) {
    setReviewingId(studentId);
    setError(null);
    setNotice(null);
    try {
      await onReviewDefenseAccess(studentId, status);
      setNotice(
        status === 'approved'
          ? `Akses Simulasi Sidang untuk ${studentName} telah DISETUJUI dan terbuka di portal mahasiswa.`
          : `Pengajuan Simulasi Sidang untuk ${studentName} telah ditolak sementara.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui status pengajuan sidang.');
    } finally {
      setReviewingId(null);
    }
  }

  async function handleGenerateQuestions() {
    if (!activeStudent) return;
    setGenerating(true);
    setError(null);
    setNotice(null);
    try {
      const res = await requestDefenseQuestions({
        thesisTitle: activeStudent.thesisTitle,
        researchMethod: activeStudent.researchMethod,
        concentration: activeStudent.concentration,
        level: levelFilter === 'Semua' ? 'Campuran 3 Level' : levelFilter,
        draftContext: draftContext.trim() || undefined,
      });
      if (Array.isArray(res.questions) && res.questions.length > 0) {
        setQuestions(res.questions);
        setActiveQuestionId(res.questions[0].id);
        setStudentAnswer('');
        setLatestEvaluation(null);
        setNotice(`${res.questions.length} killer questions berhasil disusun untuk ${activeStudent.name}.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat pertanyaan penguji.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleEvaluateAnswer(e: React.FormEvent) {
    e.preventDefault();
    if (!activeStudent || !activeQuestion) return;
    if (studentAnswer.trim().length < 10) {
      setError('Tuliskan jawaban latihan mahasiswa minimal 10 karakter.');
      return;
    }
    setEvaluating(true);
    setError(null);
    try {
      const evalRes = await requestDefenseEvaluation({
        thesisTitle: activeStudent.thesisTitle,
        researchMethod: activeStudent.researchMethod,
        level: activeQuestion.level,
        question: activeQuestion.question,
        studentAnswer: studentAnswer.trim(),
      });
      const recordData = {
        studentId: activeStudent.id,
        level: activeQuestion.level,
        question: activeQuestion.question,
        studentAnswer: studentAnswer.trim(),
        aiScore: Math.max(0, Math.min(100, Math.round(evalRes.aiScore))),
        aiFeedback: evalRes.aiFeedback,
        strengths: evalRes.strengths ?? [],
        gaps: evalRes.gaps ?? [],
        readinessVerdict: evalRes.readinessVerdict,
      };
      await onSaveSession(recordData);
      setLatestEvaluation({
        ...recordData,
        id: 'latest',
        ownerId: activeStudent.ownerId,
        createdAtIso: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengevaluasi jawaban simulasi.');
    } finally {
      setEvaluating(false);
    }
  }

  function handleLoadPracticeLogIntoEvaluator(log: StudentDefenseLogRecord) {
    setStudentAnswer(log.studentAnswer);
    const matchedQ = questions.find((q) => q.question === log.question);
    if (matchedQ) {
      setActiveQuestionId(matchedQ.id);
    } else {
      const injected: DefenseQuestion = {
        id: `log-${log.id}`,
        level: log.level,
        focusArea: log.focusArea || 'Latihan Mahasiswa',
        question: log.question,
        probeHint: `Evaluasi jawaban latihan mandiri mahasiswa (keyakinan diri: ${log.selfConfidence}).`,
      };
      setQuestions((prev) => [injected, ...prev]);
      setActiveQuestionId(injected.id);
    }
    setLatestEvaluation(null);
    setNotice('Draft jawaban latihan mahasiswa dimuat ke kotak Evaluasi Kesiapan AI.');
  }

  if (!activeStudent) {
    return (
      <div className="rounded-lg border border-[#DDE2DA] bg-white p-10 text-center text-sm text-[#4D5B53]">
        Tambahkan mahasiswa bimbingan terlebih dahulu untuk menjalankan simulasi sidang.
      </div>
    );
  }

  const accessStatus: DefenseAccessStatus = activeStudent.defenseAccessStatus ?? 'none';
  const accessBadge = ACCESS_META[accessStatus];

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-[#DDE2DA] pb-6">
        <div>
          <p className="text-xs font-medium text-[#6C7A72]">
            Simulator Sidang Skripsi · Min. 10 Killer Questions Kelas Profesor
          </p>
          <h1 className="mt-1 font-display text-3xl md:text-4xl font-semibold tracking-tight text-[#17211C]">
            Simulasi Sidang &amp; Evaluasi Kesiapan
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4D5B53]">
            Setujui pengajuan akses latihan mahasiswa, bangkitkan minimal 10 pertanyaan penguji killer dari berkas terakhir mahasiswa, serta tinjau draft jawaban latihan yang dikirim mahasiswa.
          </p>
        </div>
        <button
          type="button"
          onClick={handleGenerateQuestions}
          disabled={generating}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-[#143628] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4A37] disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          <span>{generating ? 'Menyusun 10+ Soal...' : 'Buat 10+ Killer Questions AI'}</span>
        </button>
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

      {/* Approval Queue for Student Defense Access Requests */}
      {pendingRequests.length > 0 && (
        <section className="rounded-lg border border-[#F59E0B]/50 bg-[#FFFBEB] p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[#92400E]">
              <Clock className="h-4 w-4 shrink-0" />
              <h2 className="font-display text-base font-semibold text-[#17211C]">
                Antrean Pengajuan Simulasi Sidang ({pendingRequests.length})
              </h2>
            </div>
            <span className="text-[11px] font-medium text-[#92400E]">
              Setujui agar fitur latihan terbuka di Portal Mahasiswa
            </span>
          </div>
          <div className="divide-y divide-[#FDE68A] rounded-md border border-[#FDE68A] bg-white">
            {pendingRequests.map((st) => (
              <div
                key={st.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => onSelectStudent(st.id)}
                    className="text-left text-sm font-semibold text-[#17211C] hover:text-[#143628]"
                  >
                    {st.name} <span className="font-mono text-xs font-normal text-[#6C7A72]">({st.nim})</span>
                  </button>
                  <p className="text-xs text-[#4D5B53] truncate">{st.thesisTitle}</p>
                  {st.defenseRequestNote && (
                    <p className="text-[11px] text-[#6C7A72]">Catatan: {st.defenseRequestNote}</p>
                  )}
                  {(st.defenseEvidenceName || sanitizeExternalUrl(st.defenseEvidenceUrl)) && (
                    <div className="pt-1 space-y-1 text-[11px]">
                      <div className="flex flex-wrap items-center gap-3">
                        {st.defenseEvidenceName && (
                          <span className="inline-flex items-center gap-1 font-medium text-[#143628]">
                            <Paperclip className="h-3 w-3 shrink-0" />
                            <span>{st.defenseEvidenceName}</span>
                          </span>
                        )}
                        {sanitizeExternalUrl(st.defenseEvidenceUrl) && (
                          <a
                            href={sanitizeExternalUrl(st.defenseEvidenceUrl)!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#143628] underline hover:text-[#1D4A37]"
                          >
                            <ExternalLink className="h-3 w-3 shrink-0" />
                            <span>Buka tautan bukti</span>
                          </a>
                        )}
                      </div>
                      {st.defenseEvidenceText && (
                        <details className="rounded border border-[#E5E9E2] bg-[#FAFBFA] px-2.5 py-1.5">
                          <summary className="cursor-pointer font-medium text-[#4D5B53]">
                            Lihat teks bukti pengajuan
                          </summary>
                          <pre className="mt-1.5 max-h-36 overflow-y-auto whitespace-pre-wrap font-mono text-[10px] leading-relaxed text-[#17211C]">
                            {st.defenseEvidenceText}
                          </pre>
                        </details>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={reviewingId === st.id}
                    onClick={() => void handleReviewRequest(st.id, st.name, 'approved')}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#143628] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4A37] disabled:opacity-60 whitespace-nowrap"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Setujui</span>
                  </button>
                  <button
                    type="button"
                    disabled={reviewingId === st.id}
                    onClick={() => void handleReviewRequest(st.id, st.name, 'rejected')}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#FECACA] bg-white px-3 py-1.5 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] disabled:opacity-60 whitespace-nowrap"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Tolak</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Student Selector + Auto-Sync + Question Cards */}
        <aside className="xl:col-span-5 space-y-5">
          <section className="rounded-lg border border-[#DDE2DA] bg-white p-5 space-y-4">
            <div>
              <label htmlFor="def-student" className="block text-xs font-medium text-[#17211C]">
                Pilih Mahasiswa
              </label>
              <select
                id="def-student"
                value={activeStudent.id}
                onChange={(e) => {
                  onSelectStudent(e.target.value);
                  setLatestEvaluation(null);
                }}
                className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {s.stage}
                    {s.defenseAccessStatus === 'pending' ? ' (Mengajukan)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-[#F6F7F4] px-3 py-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[#6C7A72]">Akses Portal:</span>
                <span className={`rounded px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${accessBadge.className}`}>
                  {accessBadge.label}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {accessStatus !== 'approved' && (
                  <button
                    type="button"
                    disabled={reviewingId === activeStudent.id}
                    onClick={() => void handleReviewRequest(activeStudent.id, activeStudent.name, 'approved')}
                    className="rounded bg-[#143628] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1D4A37] disabled:opacity-60 whitespace-nowrap"
                  >
                    Buka Akses
                  </button>
                )}
                {accessStatus === 'approved' && (
                  <button
                    type="button"
                    disabled={reviewingId === activeStudent.id}
                    onClick={() => void handleReviewRequest(activeStudent.id, activeStudent.name, 'rejected')}
                    className="rounded border border-[#FECACA] bg-white px-2.5 py-1 text-[11px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2] disabled:opacity-60 whitespace-nowrap"
                  >
                    Kunci
                  </button>
                )}
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[#4D5B53]">
              {activeStudent.thesisTitle}
            </p>

            {latestSubmission ? (
              <div className="flex items-center justify-between gap-2 rounded-md border border-[#C3D5C9] bg-[#F4F8F5] px-3 py-2 text-[11px]">
                <div className="min-w-0">
                  <div className="font-semibold text-[#143628]">Auto-sinkron berkas terakhir</div>
                  <div className="text-[#4D5B53] truncate">{latestSubmission.fileName}</div>
                </div>
                <button
                  type="button"
                  onClick={handleResyncSubmission}
                  className="inline-flex items-center gap-1 rounded border border-[#143628]/30 bg-white px-2 py-1 text-[11px] font-medium text-[#143628] hover:bg-[#E8F0EB] shrink-0"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Ulang</span>
                </button>
              </div>
            ) : (
              <div className="rounded-md border border-[#E5E9E2] bg-[#FAFBFA] px-3 py-2 text-[11px] text-[#6C7A72]">
                Belum ada unggahan berkas dari <strong>{activeStudent.name}</strong>.
              </div>
            )}

            <DocumentUploadDropzone
              compact
              label="Unggah Naskah Manual / Pengganti (.doc, .docx, .pdf)"
              uploadedMeta={draftMeta}
              onExtracted={(res) => {
                setDraftContext(res.text.slice(0, 12000));
                setDraftMeta({
                  fileName: res.fileName,
                  fileSize: res.fileSize,
                  fileType: res.fileType,
                  charCount: res.charCount,
                });
              }}
              onClear={() => {
                setDraftContext('');
                setDraftMeta(null);
              }}
            />

            <div className="flex items-center justify-between border-t border-[#EEF1EC] pt-3 text-xs">
              <span className="text-[#6C7A72]">Sesi evaluasi AI: {studentSessions.length}</span>
              <span className="font-mono font-semibold tabular-nums text-[#17211C]">
                {avgScore !== null ? `Rata-rata ${avgScore}/100` : 'Belum ada skor'}
              </span>
            </div>
          </section>

          <section className="rounded-lg border border-[#DDE2DA] bg-white overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DDE2DA] px-4 py-3">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-semibold text-[#17211C]">
                  Killer Questions
                </h2>
                <span className="rounded bg-[#E8F0EB] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#143628]">
                  {filteredQuestions.length} soal
                </span>
              </div>
              <select
                aria-label="Filter level pertanyaan"
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value as DefenseLevel | 'Semua')}
                className="rounded border border-[#DDE2DA] bg-[#F6F7F4] px-2 py-1 text-[11px] text-[#17211C]"
              >
                <option value="Semua">Semua Level ({questions.length})</option>
                <option value="Konsep Dasar">Konsep Dasar</option>
                <option value="Celah Metodologi">Celah Metodologi</option>
                <option value="Verifikasi Lapangan">Verifikasi Lapangan</option>
              </select>
            </div>
            <div className="divide-y divide-[#EEF1EC] max-h-[520px] overflow-y-auto">
              {filteredQuestions.map((q, idx) => {
                const selected = q.id === activeQuestion?.id;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setActiveQuestionId(q.id);
                      setStudentAnswer('');
                      setLatestEvaluation(null);
                    }}
                    className={`w-full text-left p-4 transition-colors ${
                      selected ? 'bg-[#E8F0EB]' : 'hover:bg-[#F9FAF8]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#143628]">
                      <span className="truncate">
                        {String(idx + 1).padStart(2, '0')} · {q.level}
                      </span>
                      <span className="text-[#6C7A72] font-normal truncate max-w-[140px]">
                        {q.focusArea}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#17211C]">
                      {q.question}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        </aside>

        {/* Right: Interactive Defense Room, AI Readiness Eval, & Student Practice Logs */}
        <div className="xl:col-span-7 space-y-6">
          <section className="rounded-lg border border-[#DDE2DA] bg-white p-5 sm:p-6 space-y-5">
            <div>
              <div className="text-xs font-semibold text-[#143628]">
                {activeQuestion.level} · {activeQuestion.focusArea}
              </div>
              <h2 className="mt-2 font-display text-lg sm:text-xl font-semibold leading-snug text-[#17211C]">
                &ldquo;{activeQuestion.question}&rdquo;
              </h2>
              <p className="mt-2 text-xs text-[#6C7A72]">
                Fokus penilaian penguji: {activeQuestion.probeHint}
              </p>
            </div>

            <form onSubmit={handleEvaluateAnswer} className="space-y-4">
              <DocumentUploadDropzone
                compact
                label="Unggah Berkas Jawaban / Transkrip (.doc, .docx, .pdf)"
                uploadedMeta={answerMeta}
                onExtracted={(res) => {
                  setStudentAnswer(res.text.slice(0, 12000));
                  setAnswerMeta({
                    fileName: res.fileName,
                    fileSize: res.fileSize,
                    fileType: res.fileType,
                    charCount: res.charCount,
                  });
                }}
                onClear={() => setAnswerMeta(null)}
              />
              <div>
                <label htmlFor="defense-answer" className="block text-xs font-medium text-[#17211C]">
                  Jawaban Simulasi Mahasiswa
                </label>
                <textarea
                  id="defense-answer"
                  rows={6}
                  value={studentAnswer}
                  onChange={(e) => setStudentAnswer(e.target.value)}
                  placeholder="Unggah berkas jawaban di atas, pilih draft latihan mahasiswa di bawah, atau ketik argumen jawaban mahasiswa..."
                  className="mt-1.5 w-full rounded-md border border-[#DDE2DA] bg-[#FCFCFB] p-3 text-sm leading-relaxed text-[#17211C] focus:border-[#143628] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={evaluating}
                  className="inline-flex items-center gap-2 rounded-md bg-[#143628] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4A37] disabled:opacity-60"
                >
                  {evaluating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                  <span>{evaluating ? 'Mengevaluasi...' : 'Evaluasi Kesiapan AI'}</span>
                </button>
              </div>
            </form>
          </section>

          {latestEvaluation && (
            <section className="rounded-lg border border-[#C3D5C9] bg-[#F4F8F5] p-5 sm:p-6 space-y-4">
              <div className="flex items-baseline justify-between border-b border-[#DCE6DF] pb-4">
                <div>
                  <p className="text-xs font-medium text-[#4D5B53]">Hasil Evaluasi Kesiapan Sidang</p>
                  <p
                    className={`mt-1 text-base font-semibold ${
                      latestEvaluation.readinessVerdict === 'Sangat Siap'
                        ? 'text-[#15803D]'
                        : latestEvaluation.readinessVerdict === 'Siap dengan Catatan'
                          ? 'text-[#B45309]'
                          : 'text-[#B91C1C]'
                    }`}
                  >
                    {latestEvaluation.readinessVerdict}
                  </p>
                </div>
                <div className="text-right">
                  <span className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums text-[#17211C]">
                    {latestEvaluation.aiScore}
                  </span>
                  <span className="ml-1 font-mono text-sm text-[#6C7A72]">/100</span>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[#17211C]">
                {latestEvaluation.aiFeedback}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div>
                  <h3 className="text-xs font-semibold text-[#15803D]">Poin Kekuatan</h3>
                  <ul className="mt-1.5 list-disc pl-4 space-y-1 text-xs text-[#17211C]">
                    {latestEvaluation.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#B91C1C]">Celah Argumen</h3>
                  <ul className="mt-1.5 list-disc pl-4 space-y-1 text-xs text-[#17211C]">
                    {latestEvaluation.gaps.map((g, i) => (
                      <li key={i}>{g}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          )}

          {/* Student's Self-Submitted Practice Answer Drafts */}
          <section className="rounded-lg border border-[#DDE2DA] bg-white overflow-hidden">
            <div className="border-b border-[#DDE2DA] px-5 py-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-[#143628]" />
                <h2 className="font-display text-base font-semibold text-[#17211C]">
                  Draft Jawaban Latihan Mahasiswa
                </h2>
              </div>
              <span className="font-mono text-xs text-[#6C7A72]">
                {activeStudentPracticeLogs.length} draft
              </span>
            </div>
            {activeStudentPracticeLogs.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#6C7A72]">
                Belum ada draft jawaban latihan yang disimpan oleh {activeStudent.name} di Portal Mahasiswa.
              </div>
            ) : (
              <div className="divide-y divide-[#EEF1EC] max-h-[360px] overflow-y-auto">
                {activeStudentPracticeLogs.map((log) => (
                  <div key={log.id} className="p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-[#143628]">
                        {log.level} · {log.focusArea || 'Umum'}
                      </span>
                      <span className="text-[#6C7A72]">
                        Keyakinan: <strong className="text-[#17211C]">{log.selfConfidence}</strong> ·{' '}
                        {new Date(log.createdAtIso).toLocaleDateString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                        })}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-[#17211C]">{log.question}</p>
                    <p className="rounded bg-[#F6F7F4] p-2.5 text-xs leading-relaxed text-[#4D5B53] whitespace-pre-wrap">
                      {log.studentAnswer}
                    </p>
                    {(log.evidenceFileName || sanitizeExternalUrl(log.evidenceUrl)) && (
                      <div className="space-y-1.5 text-[11px]">
                        <div className="flex flex-wrap items-center gap-3">
                          {log.evidenceFileName && (
                            <span className="inline-flex items-center gap-1 font-medium text-[#143628]">
                              <Paperclip className="h-3 w-3 shrink-0" />
                              <span>{log.evidenceFileName}</span>
                            </span>
                          )}
                          {sanitizeExternalUrl(log.evidenceUrl) && (
                            <a
                              href={sanitizeExternalUrl(log.evidenceUrl)!}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#143628] underline hover:text-[#1D4A37]"
                            >
                              <ExternalLink className="h-3 w-3 shrink-0" />
                              <span>Buka tautan bukti</span>
                            </a>
                          )}
                        </div>
                        {log.evidenceExtractedText && (
                          <details className="rounded border border-[#DDE2DA] bg-[#FAFBFA] px-2.5 py-1.5">
                            <summary className="cursor-pointer font-medium text-[#4D5B53]">
                              Lihat cuplikan teks bukti
                            </summary>
                            <pre className="mt-1.5 max-h-36 overflow-y-auto whitespace-pre-wrap font-mono text-[10px] leading-relaxed text-[#17211C]">
                              {log.evidenceExtractedText}
                            </pre>
                          </details>
                        )}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => handleLoadPracticeLogIntoEvaluator(log)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#C5CEC2] bg-white px-2.5 py-1 text-[11px] font-medium text-[#143628] hover:bg-[#E8F0EB]"
                    >
                      <ClipboardCopy className="h-3 w-3" />
                      <span>Gunakan untuk Evaluasi AI</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {studentSessions.length > 0 && (
            <section className="rounded-lg border border-[#DDE2DA] bg-white overflow-hidden">
              <div className="border-b border-[#DDE2DA] px-5 py-3.5">
                <h2 className="font-display text-base font-semibold text-[#17211C]">
                  Riwayat Evaluasi AI
                </h2>
              </div>
              <div className="divide-y divide-[#EEF1EC]">
                {studentSessions.slice(0, 6).map((s) => (
                  <div key={s.id} className="p-4 flex items-start justify-between gap-4 text-xs">
                    <div className="space-y-1 min-w-0">
                      <div className="font-semibold text-[#143628]">{s.level}</div>
                      <p className="text-[#17211C] line-clamp-2">{s.question}</p>
                      <p className="text-[#6C7A72] line-clamp-1">{s.aiFeedback}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-sm font-semibold tabular-nums text-[#17211C]">
                        {s.aiScore}/100
                      </div>
                      <div className="text-[11px] text-[#4D5B53]">{s.readinessVerdict}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
