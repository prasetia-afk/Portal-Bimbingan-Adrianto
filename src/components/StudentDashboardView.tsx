import { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Bell,
  BellOff,
  CheckCircle2,
  ClipboardList,
  Clock,
  Database,
  Download,
  ExternalLink,
  FileDown,
  FileSpreadsheet,
  FileText,
  FileUp,
  GraduationCap,
  Link2,
  Lock,
  LogOut,
  Megaphone,
  Paperclip,
  Pencil,
  ShieldAlert,
  Upload,
  X,
} from 'lucide-react';
import {
  ANALYSIS_CLUSTERS,
  COMMODITY_BENCHMARKS,
  RUBRIC_DIMENSIONS,
  getClusterDefenseQuestions,
} from '../data/knowledgeBase';
import {
  ANALYSIS_SOFTWARE_OPTIONS,
  type AnnouncementPriority,
  type AnnouncementRecord,
  type AppTheme,
  type Concentration,
  type DefenseLevel,
  type ExtractedDocumentResult,
  type PublishedAuditRecord,
  type RiskLevel,
  type StudentDefenseLogRecord,
  type StudentRecord,
  type StudentSubmissionRecord,
  type StudentSurveySubmissionRecord,
  type ThesisStage,
} from '../types/agribusiness';
import { analyzeSurveyForensics } from '../utils/forensics';
import { downloadAuditPdf, sanitizeExternalUrl } from '../utils/auditPdf';
import { useStudentNotifications } from '../hooks/useStudentNotifications';
import { DocumentUploadDropzone } from './DocumentUploadDropzone';
import { PWAInstallButton } from './PWAInstallButton';
import { ThemeSwitcher } from './ThemeSwitcher';

interface DefenseEvidenceInput {
  fileName?: string;
  fileType?: string;
  fileSize?: number;
  extractedText?: string;
  url?: string;
}

interface StudentProfilePayload {
  nim: string;
  name: string;
  concentration: Concentration;
  stage: ThesisStage;
  thesisTitle: string;
  analysisCluster: string;
  researchMethod: string;
  nextTarget: string;
}

interface StudentDashboardViewProps {
  user: User;
  studentProfile: StudentRecord | null;
  submissions: StudentSubmissionRecord[];
  surveySubmissions: StudentSurveySubmissionRecord[];
  publishedAudits: PublishedAuditRecord[];
  defenseLogs: StudentDefenseLogRecord[];
  announcements: AnnouncementRecord[];
  theme: AppTheme;
  onSelectTheme: (theme: AppTheme) => void;
  onRegisterStudent: (payload: StudentProfilePayload) => Promise<void>;
  onUpdateProfile: (payload: StudentProfilePayload) => Promise<void>;
  onRequestDefenseAccess: (note: string, evidence?: DefenseEvidenceInput) => Promise<void>;
  onUploadSubmission: (payload: {
    stageLabel: string;
    notes: string;
    doc: ExtractedDocumentResult;
  }) => Promise<void>;
  onUploadSurveySubmission: (payload: {
    datasetLabel: string;
    commodity: string;
    analysisSoftware: string;
    csvFileName: string;
    csvFileSize: number;
    rawCsv: string;
    questionnaireDoc: ExtractedDocumentResult | null;
    notes: string;
    rowCount: number;
    anomalyCount: number;
    riskLevel: RiskLevel;
  }) => Promise<void>;
  onSaveDefenseLog: (payload: {
    level: DefenseLevel;
    focusArea: string;
    question: string;
    studentAnswer: string;
    selfConfidence: 'Siap' | 'Cukup' | 'Perlu Latihan';
    evidence?: DefenseEvidenceInput;
  }) => Promise<void>;
  onSignOut: () => void;
}

const STAGES: ThesisStage[] = [
  'Proposal',
  'Turun Lapang',
  'Olah Data',
  'Draft Bab IV-V',
  'Siap Sidang',
  'Pascasidang',
];

function verdictColorClass(verdict: string) {
  if (verdict === 'Layak Seminar / Sidang') return 'text-[#15803D]';
  if (verdict === 'Revisi Minor') return 'text-[#B45309]';
  return 'text-[#B91C1C]';
}

function announcementPriorityClass(priority: AnnouncementPriority) {
  if (priority === 'Mendesak') return 'text-[#B91C1C] font-semibold';
  if (priority === 'Penting') return 'text-[#B45309] font-semibold';
  return 'text-[#4D5B53]';
}

const SENSITIVE_DATA_EXAMPLES = [
  'NIK, nomor KTP/KK, paspor, NPWP, atau foto kartu identitas pribadi.',
  'Nomor HP pribadi, email pribadi, alamat rumah lengkap, atau titik koordinat persis responden.',
  'Nomor rekening bank, slip gaji/tabungan asli, kata sandi, atau PIN.',
  'Nama lengkap responden tanpa anonimisasi (ganti menjadi kode seperti R01, R02, dst.).',
  'Dokumen rahasia instansi/perusahaan atau perjanjian NDA tanpa izin tertulis.',
];

function downloadTextFile(fileName: string, content: string, mime = 'text/plain;charset=utf-8;') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export function StudentDashboardView({
  user,
  studentProfile,
  submissions,
  surveySubmissions,
  publishedAudits,
  defenseLogs,
  announcements,
  theme,
  onSelectTheme,
  onRegisterStudent,
  onUpdateProfile,
  onRequestDefenseAccess,
  onUploadSubmission,
  onUploadSurveySubmission,
  onSaveDefenseLog,
  onSignOut,
}: StudentDashboardViewProps) {
  const [tab, setTab] = useState<'upload' | 'survey' | 'results' | 'defense' | 'announcements'>('upload');

  // Registration form
  const [name, setName] = useState(user.displayName ?? '');
  const [nim, setNim] = useState('');
  const [concentration, setConcentration] = useState<Concentration>('Agribisnis');
  const [stage, setStage] = useState<ThesisStage>('Proposal');
  const [thesisTitle, setThesisTitle] = useState('');
  const [analysisCluster, setAnalysisCluster] = useState(ANALYSIS_CLUSTERS[0].cluster);
  const [researchMethod, setResearchMethod] = useState('');
  const [nextTarget, setNextTarget] = useState('Finalisasi matriks keselarasan Bab I–III');
  const [registering, setRegistering] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);

  // Edit profile modal state
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editNim, setEditNim] = useState('');
  const [editConc, setEditConc] = useState<Concentration>('Agribisnis');
  const [editStage, setEditStage] = useState<ThesisStage>('Proposal');
  const [editTitle, setEditTitle] = useState('');
  const [editCluster, setEditCluster] = useState(ANALYSIS_CLUSTERS[0].cluster);
  const [editMethod, setEditMethod] = useState('');
  const [editTarget, setEditTarget] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);

  // Upload thesis state
  const [uploadStage, setUploadStage] = useState<string>(studentProfile?.stage ?? 'Proposal');
  const [uploadNotes, setUploadNotes] = useState('');
  const [stagedDoc, setStagedDoc] = useState<ExtractedDocumentResult | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Survey & questionnaire state (deterministic local check)
  const [surveyLabel, setSurveyLabel] = useState('');
  const [surveyCommodity, setSurveyCommodity] = useState('padi');
  const [customCommodity, setCustomCommodity] = useState('');
  const [surveySoftware, setSurveySoftware] = useState<string>('Excel / Manual');
  const [surveyCsvName, setSurveyCsvName] = useState('');
  const [surveyCsvSize, setSurveyCsvSize] = useState(0);
  const [surveyCsvText, setSurveyCsvText] = useState('');
  const [surveyDoc, setSurveyDoc] = useState<ExtractedDocumentResult | null>(null);
  const [surveyNotes, setSurveyNotes] = useState('');
  const [surveySending, setSurveySending] = useState(false);
  const [surveyMessage, setSurveyMessage] = useState<string | null>(null);
  const [surveyError, setSurveyError] = useState<string | null>(null);

  const resolvedCommodity =
    surveyCommodity === 'lainnya' ? customCommodity.trim().slice(0, 60) : surveyCommodity;

  const surveyCheck = useMemo(() => {
    if (!surveyCsvText.trim()) return null;
    return analyzeSurveyForensics(
      surveyCsvText,
      resolvedCommodity || 'padi',
      surveyLabel.trim() || surveyCsvName || 'Tabulasi Survei'
    );
  }, [surveyCsvText, resolvedCommodity, surveyLabel, surveyCsvName]);

  // Defense access request state
  const [defenseNote, setDefenseNote] = useState('');
  const [requestEvidenceDoc, setRequestEvidenceDoc] = useState<ExtractedDocumentResult | null>(null);
  const [requestEvidenceUrl, setRequestEvidenceUrl] = useState('');
  const [requestingDefense, setRequestingDefense] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [requestSuccess, setRequestSuccess] = useState<string | null>(null);

  // Self-practice defense state (static curated bank, 10+ questions)
  const questions = useMemo(
    () => getClusterDefenseQuestions(studentProfile?.analysisCluster ?? ANALYSIS_CLUSTERS[0].cluster),
    [studentProfile?.analysisCluster]
  );
  const [activeQuestionId, setActiveQuestionId] = useState<string>('');
  const activeQuestion = questions.find((q) => q.id === activeQuestionId) ?? questions[0];
  const [practiceAnswer, setPracticeAnswer] = useState('');
  const [practiceEvidenceDoc, setPracticeEvidenceDoc] = useState<ExtractedDocumentResult | null>(null);
  const [practiceEvidenceUrl, setPracticeEvidenceUrl] = useState('');
  const [confidence, setConfidence] = useState<'Siap' | 'Cukup' | 'Perlu Latihan'>('Cukup');
  const [savingDefense, setSavingDefense] = useState(false);
  const [defenseNotice, setDefenseNotice] = useState<string | null>(null);
  const [defenseError, setDefenseError] = useState<string | null>(null);

  const [selectedAuditId, setSelectedAuditId] = useState<string>('');
  const activeAudit =
    publishedAudits.find((a) => a.id === selectedAuditId) ?? publishedAudits[0] ?? null;

  const {
    enabled: notifEnabled,
    permission: notifPermission,
    notice: notifNotice,
    unreadCount,
    newAuditAlert,
    enableNotifications,
    disableNotifications,
    dismissAlert,
    markAuditSeen,
    markAllSeen,
  } = useStudentNotifications(user.uid, publishedAudits);

  // Announcement unread tracking & live arrival alert
  const annStorageKey = `agriprof:seen-announcements:${user.uid}`;
  const [seenAnnouncementIds, setSeenAnnouncementIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(annStorageKey);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [newAnnAlert, setNewAnnAlert] = useState<AnnouncementRecord | null>(null);
  const annInitRef = useRef(false);
  const prevAnnIdsRef = useRef<Set<string>>(new Set());

  const unreadAnnouncementCount = useMemo(
    () => announcements.filter((item) => !seenAnnouncementIds.includes(item.id)).length,
    [announcements, seenAnnouncementIds]
  );

  function markAllAnnouncementsSeen() {
    const allIds = announcements.map((a) => a.id);
    setSeenAnnouncementIds(allIds);
    try {
      window.localStorage.setItem(annStorageKey, JSON.stringify(allIds));
    } catch {
      // Ignore storage quota errors
    }
  }

  useEffect(() => {
    const currentSet = new Set(announcements.map((a) => a.id));
    if (!annInitRef.current) {
      annInitRef.current = true;
      prevAnnIdsRef.current = currentSet;
      return;
    }
    const fresh = announcements.find((a) => !prevAnnIdsRef.current.has(a.id));
    prevAnnIdsRef.current = currentSet;
    if (fresh) {
      setNewAnnAlert(fresh);
      if (notifEnabled && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification(`Pengumuman Baru: ${fresh.title}`, {
            body: fresh.body.slice(0, 120),
          });
        } catch {
          // Ignore environments disallowing direct Notification constructor
        }
      }
    }
  }, [announcements, notifEnabled]);

  const defenseAccessStatus = studentProfile?.defenseAccessStatus ?? 'none';

  function openEditProfile() {
    if (!studentProfile) return;
    setEditName(studentProfile.name);
    setEditNim(studentProfile.nim);
    setEditConc(studentProfile.concentration);
    setEditStage(studentProfile.stage);
    setEditTitle(studentProfile.thesisTitle);
    setEditCluster(studentProfile.analysisCluster || ANALYSIS_CLUSTERS[0].cluster);
    setEditMethod(studentProfile.researchMethod);
    setEditTarget(studentProfile.nextTarget);
    setEditError(null);
    setEditOpen(true);
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!editName.trim() || !editNim.trim() || editTitle.trim().length < 5) {
      setEditError('Nama lengkap, NIM, dan judul skripsi (minimal 5 karakter) wajib diisi.');
      return;
    }
    setEditSaving(true);
    setEditError(null);
    try {
      await onUpdateProfile({
        name: editName.trim(),
        nim: editNim.trim(),
        concentration: editConc,
        stage: editStage,
        thesisTitle: editTitle.trim(),
        analysisCluster: editCluster,
        researchMethod: editMethod.trim() || 'Perlu ditetapkan',
        nextTarget: editTarget.trim() || 'Finalisasi matriks keselarasan Bab I–III',
      });
      setEditOpen(false);
      setProfileNotice('Profil penelitian berhasil diperbarui.');
      setTimeout(() => setProfileNotice(null), 4000);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Gagal memperbarui profil.');
    } finally {
      setEditSaving(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !nim.trim() || thesisTitle.trim().length < 5) {
      setRegError('Nama lengkap, NIM, dan judul skripsi (minimal 5 karakter) wajib diisi.');
      return;
    }
    setRegistering(true);
    setRegError(null);
    try {
      await onRegisterStudent({
        nim: nim.trim(),
        name: name.trim(),
        concentration,
        stage,
        thesisTitle: thesisTitle.trim(),
        analysisCluster,
        researchMethod: researchMethod.trim() || 'Perlu ditetapkan',
        nextTarget: nextTarget.trim() || 'Finalisasi matriks keselarasan Bab I–III',
      });
    } catch (err) {
      setRegError(err instanceof Error ? err.message : 'Gagal menyimpan pendaftaran mahasiswa.');
    } finally {
      setRegistering(false);
    }
  }

  async function handleSubmitFile(e: React.FormEvent) {
    e.preventDefault();
    if (!stagedDoc) {
      setUploadError('Silakan unggah berkas skripsi (DOC, DOCX, atau PDF) terlebih dahulu.');
      return;
    }
    setUploading(true);
    setUploadError(null);
    setUploadMessage(null);
    try {
      await onUploadSubmission({
        stageLabel: uploadStage,
        notes: uploadNotes.trim(),
        doc: stagedDoc,
      });
      setStagedDoc(null);
      setUploadNotes('');
      setUploadMessage('Berkas skripsi berhasil dikirim ke dosen pembimbing.');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal mengirim berkas skripsi.');
    } finally {
      setUploading(false);
    }
  }

  function handleCsvFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setSurveyError('Ukuran berkas CSV/TSV maksimal 5 MB.');
      return;
    }
    setSurveyError(null);
    setSurveyMessage(null);
    setSurveyCsvName(file.name);
    setSurveyCsvSize(file.size);
    if (!surveyLabel.trim()) {
      setSurveyLabel(file.name.replace(/\.(csv|tsv|txt)$/i, ''));
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSurveyCsvText(reader.result.slice(0, 40000));
      }
    };
    reader.readAsText(file);
  }

  async function handleSubmitSurvey(e: React.FormEvent) {
    e.preventDefault();
    if (surveyCommodity === 'lainnya' && !customCommodity.trim()) {
      setSurveyError('Tuliskan nama komoditas utama secara manual terlebih dahulu.');
      return;
    }
    if (!surveyCsvText.trim() && !surveyDoc) {
      setSurveyError('Unggah minimal file data survei (CSV/TSV) atau dokumen kuesioner (DOC/DOCX/PDF).');
      return;
    }
    setSurveySending(true);
    setSurveyError(null);
    setSurveyMessage(null);
    try {
      await onUploadSurveySubmission({
        datasetLabel: surveyLabel.trim() || surveyDoc?.fileName || surveyCsvName || 'Data Survei Mahasiswa',
        commodity: resolvedCommodity,
        analysisSoftware: surveySoftware,
        csvFileName: surveyCsvName || 'data_survei.csv',
        csvFileSize: surveyCsvSize || surveyCsvText.length,
        rawCsv: surveyCsvText,
        questionnaireDoc: surveyDoc,
        notes: surveyNotes.trim(),
        rowCount: surveyCheck?.rowCount ?? 0,
        anomalyCount: surveyCheck?.anomalies.length ?? 0,
        riskLevel: surveyCheck?.riskLevel ?? 'Rendah',
      });
      setSurveyLabel('');
      setCustomCommodity('');
      setSurveyCsvName('');
      setSurveyCsvSize(0);
      setSurveyCsvText('');
      setSurveyDoc(null);
      setSurveyNotes('');
      setSurveyMessage('Data survei dan kuesioner berhasil dikirim ke dosen pembimbing.');
    } catch (err) {
      setSurveyError(err instanceof Error ? err.message : 'Gagal mengirim data survei.');
    } finally {
      setSurveySending(false);
    }
  }

  function handleDownloadAudit(audit: PublishedAuditRecord) {
    const safeNim = (audit.nim || 'mahasiswa').replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeStage = (audit.stageLabel || 'evaluasi').replace(/[^a-zA-Z0-9_-]/g, '_');
    const matrixLines =
      audit.alignmentMatrix.length > 0
        ? [
            '',
            'MATRIKS KESELARASAN RISET:',
            ...audit.alignmentMatrix.map(
              (r, i) =>
                `${i + 1}. [${r.assessment}] ${r.objective}\n   Variabel: ${r.variables}\n   Metode: ${r.methodInDraft}\n   Saran: ${r.recommendation}`
            ),
          ]
        : [];
    const dimLines = [
      '',
      'RINCIAN SKOR PER DIMENSI:',
      ...RUBRIC_DIMENSIONS.map(
        (d) => `- ${d.label} (Bobot ${d.weight}): ${audit.dimensionScores[d.id] ?? 0}`
      ),
    ];
    const fullContent = [
      audit.feedbackSheetText,
      ...dimLines,
      ...matrixLines,
    ].join('\n');
    downloadTextFile(`hasil-pemeriksaan-${safeNim}-${safeStage}.txt`, fullContent);
  }

  async function handleSubmitDefenseRequest(e: React.FormEvent) {
    e.preventDefault();
    const cleanedUrl = requestEvidenceUrl.trim();
    if (cleanedUrl && !sanitizeExternalUrl(cleanedUrl)) {
      setRequestError('Tautan bukti harus diawali dengan https:// atau http://');
      return;
    }
    setRequestingDefense(true);
    setRequestError(null);
    setRequestSuccess(null);
    try {
      const evidence: DefenseEvidenceInput | undefined =
        requestEvidenceDoc || cleanedUrl
          ? {
              fileName: requestEvidenceDoc?.fileName,
              fileType: requestEvidenceDoc?.fileType,
              fileSize: requestEvidenceDoc?.fileSize,
              extractedText: requestEvidenceDoc?.text.slice(0, 20000),
              url: cleanedUrl || undefined,
            }
          : undefined;
      await onRequestDefenseAccess(defenseNote.trim(), evidence);
      setDefenseNote('');
      setRequestEvidenceDoc(null);
      setRequestEvidenceUrl('');
      setRequestSuccess('Pengajuan simulasi sidang berhasil dikirim. Tunggu persetujuan dosen pembimbing.');
    } catch (err) {
      setRequestError(err instanceof Error ? err.message : 'Gagal mengirim pengajuan simulasi sidang.');
    } finally {
      setRequestingDefense(false);
    }
  }

  async function handleSavePractice(e: React.FormEvent) {
    e.preventDefault();
    if (!activeQuestion) return;
    if (practiceAnswer.trim().length < 10) {
      setDefenseError('Tuliskan latihan jawaban Anda minimal 10 karakter.');
      return;
    }
    const cleanedUrl = practiceEvidenceUrl.trim();
    if (cleanedUrl && !sanitizeExternalUrl(cleanedUrl)) {
      setDefenseError('Tautan bukti harus diawali dengan https:// atau http://');
      return;
    }
    setSavingDefense(true);
    setDefenseError(null);
    setDefenseNotice(null);
    try {
      const evidence: DefenseEvidenceInput | undefined =
        practiceEvidenceDoc || cleanedUrl
          ? {
              fileName: practiceEvidenceDoc?.fileName,
              fileType: practiceEvidenceDoc?.fileType,
              fileSize: practiceEvidenceDoc?.fileSize,
              extractedText: practiceEvidenceDoc?.text.slice(0, 20000),
              url: cleanedUrl || undefined,
            }
          : undefined;
      await onSaveDefenseLog({
        level: activeQuestion.level,
        focusArea: activeQuestion.focusArea,
        question: activeQuestion.question,
        studentAnswer: practiceAnswer.trim(),
        selfConfidence: confidence,
        evidence,
      });
      setPracticeAnswer('');
      setPracticeEvidenceDoc(null);
      setPracticeEvidenceUrl('');
      setDefenseNotice('Catatan latihan simulasi sidang dan bukti pendukung berhasil disimpan untuk ditinjau dosen pembimbing.');
    } catch (err) {
      setDefenseError(err instanceof Error ? err.message : 'Gagal menyimpan latihan sidang.');
    } finally {
      setSavingDefense(false);
    }
  }

  const isJurnal = theme === 'jurnal';
  const isStudio = theme === 'studio';

  const studentTabs: {
    id: 'upload' | 'survey' | 'results' | 'defense' | 'announcements';
    label: string;
    shortLabel: string;
    icon: typeof FileUp;
    badge?: number;
  }[] = [
    { id: 'upload', label: 'Unggah Berkas', shortLabel: 'Unggah', icon: FileUp },
    {
      id: 'survey',
      label: `Data & Kuesioner (${surveySubmissions.length})`,
      shortLabel: 'Data',
      icon: Database,
    },
    {
      id: 'results',
      label: `Hasil Pemeriksaan (${publishedAudits.length})`,
      shortLabel: 'Hasil',
      icon: ClipboardList,
      badge: unreadCount,
    },
    {
      id: 'defense',
      label: 'Simulasi Sidang',
      shortLabel: 'Sidang',
      icon: defenseAccessStatus === 'approved' ? GraduationCap : Lock,
    },
    {
      id: 'announcements',
      label: `Pengumuman (${announcements.length})`,
      shortLabel: 'Info',
      icon: Megaphone,
      badge: unreadAnnouncementCount,
    },
  ];

  function handleSelectStudentTab(nextTab: 'upload' | 'survey' | 'results' | 'defense' | 'announcements') {
    setTab(nextTab);
    if (nextTab === 'results') markAllSeen();
    if (nextTab === 'announcements') markAllAnnouncementsSeen();
  }

  return (
    <div className="min-h-screen bg-[#F6F7F4] text-[#17211C] flex flex-col">
      <header
        className={`sticky top-0 z-30 border-b print:hidden ${
          isJurnal
            ? 'border-[#D6CFC2] bg-[#FBF8F2] text-[#181512]'
            : 'border-[#DDE2DA] bg-[#143628] text-white'
        }`}
      >
        <div
          className={`mx-auto px-4 sm:px-8 flex items-center justify-between gap-3 ${
            isJurnal ? 'max-w-[1180px] py-3.5' : isStudio ? 'max-w-[1400px] h-14' : 'max-w-6xl h-14'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/logo.png"
              alt="Logo Portal Mahasiswa Bimbingan"
              referrerPolicy="no-referrer"
              className={`h-8 w-8 object-cover shrink-0 ${
                isJurnal ? 'rounded-xs border border-[#B8AE9E]' : 'rounded-lg border border-white/20'
              }`}
            />
            <div className="min-w-0">
              <div
                className={`font-display text-base sm:text-lg font-semibold tracking-tight truncate ${
                  isJurnal ? 'sm:text-2xl text-[#181512]' : ''
                }`}
              >
                {isJurnal ? (
                  <>
                    Portal <span className="text-[#7C2D12]">Mahasiswa</span> Bimbingan
                  </>
                ) : (
                  'Portal Mahasiswa Bimbingan'
                )}
              </div>
              {isJurnal && (
                <p className="hidden sm:block text-[11px] text-[#6F6558]">
                  Lembar Kerja & Evaluasi Tugas Akhir Agribisnis
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`hidden md:inline text-xs truncate max-w-[190px] ${
                isJurnal ? 'text-[#6F6558]' : 'text-[#C2D1C8]'
              }`}
            >
              {user.email}
            </span>
            <ThemeSwitcher
              theme={theme}
              onSelectTheme={onSelectTheme}
              variant={isJurnal ? 'editorial' : 'dark'}
            />
            <PWAInstallButton variant={isJurnal ? 'light' : 'dark'} />
            <button
              type="button"
              onClick={onSignOut}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 sm:px-3 py-1.5 text-xs font-medium ${
                isJurnal
                  ? 'border-[#B8AE9E] text-[#181512] hover:bg-[#F2ECE1]'
                  : 'border-white/25 text-white hover:bg-white/10'
              }`}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main
        className={`flex-1 w-full mx-auto px-4 sm:px-8 py-6 sm:py-8 ${
          isStudio ? 'max-w-[1400px] pb-24 lg:pb-10' : isJurnal ? 'max-w-[1180px]' : 'max-w-6xl'
        }`}
      >
        {!studentProfile ? (
          <div className="max-w-2xl mx-auto rounded-xl border border-[#DDE2DA] bg-white overflow-hidden">
            <div className="border-b border-[#DDE2DA] px-5 sm:px-6 py-5 bg-[#FAFBFA]">
              <p className="text-xs font-medium text-[#6C7A72]">Langkah Pertama</p>
              <h1 className="mt-1 font-display text-2xl font-semibold text-[#17211C]">
                Pendaftaran Mahasiswa Bimbingan
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-[#4D5B53]">
                Lengkapi data penelitian tugas akhir/skripsi Anda agar dosen pembimbing dapat memeriksa berkas dan mengirimkan lembar evaluasi ke akun ini.
              </p>
            </div>

            <form onSubmit={handleRegister} className="p-5 sm:p-6 space-y-4">
              {regError && (
                <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]">
                  {regError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="mhs-name" className="block text-xs font-medium text-[#17211C]">
                    Nama Lengkap
                  </label>
                  <input
                    id="mhs-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="mis. Aulia Rahman"
                    className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="mhs-nim" className="block text-xs font-medium text-[#17211C]">
                    NIM
                  </label>
                  <input
                    id="mhs-nim"
                    type="text"
                    required
                    value={nim}
                    onChange={(e) => setNim(e.target.value)}
                    placeholder="23/512000/PN/18200"
                    className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm font-mono focus:border-[#143628] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="mhs-conc" className="block text-xs font-medium text-[#17211C]">
                    Minat / Konsentrasi
                  </label>
                  <select
                    id="mhs-conc"
                    value={concentration}
                    onChange={(e) => setConcentration(e.target.value as Concentration)}
                    className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                  >
                    <option value="Agribisnis">Agribisnis</option>
                    <option value="Ekonomi Pertanian">Ekonomi Pertanian</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="mhs-stage" className="block text-xs font-medium text-[#17211C]">
                    Tahap Saat Ini
                  </label>
                  <select
                    id="mhs-stage"
                    value={stage}
                    onChange={(e) => setStage(e.target.value as ThesisStage)}
                    className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="mhs-title" className="block text-xs font-medium text-[#17211C]">
                  Judul Tugas Akhir / Skripsi
                </label>
                <textarea
                  id="mhs-title"
                  required
                  rows={2}
                  value={thesisTitle}
                  onChange={(e) => setThesisTitle(e.target.value)}
                  placeholder="Tuliskan judul penelitian tugas akhir Anda..."
                  className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="mhs-cluster" className="block text-xs font-medium text-[#17211C]">
                    Klaster Analisis
                  </label>
                  <select
                    id="mhs-cluster"
                    value={analysisCluster}
                    onChange={(e) => setAnalysisCluster(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-xs focus:border-[#143628] focus:outline-none"
                  >
                    {ANALYSIS_CLUSTERS.map((c) => (
                      <option key={c.id} value={c.cluster}>{c.cluster}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="mhs-method" className="block text-xs font-medium text-[#17211C]">
                    Alat Analisis Utama
                  </label>
                  <input
                    id="mhs-method"
                    type="text"
                    value={researchMethod}
                    onChange={(e) => setResearchMethod(e.target.value)}
                    placeholder="mis. SFA, Logit, Hayami, PAM"
                    className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="mhs-target" className="block text-xs font-medium text-[#17211C]">
                  Target Mingguan Berikutnya
                </label>
                <input
                  id="mhs-target"
                  type="text"
                  value={nextTarget}
                  onChange={(e) => setNextTarget(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                />
              </div>

              <div className="pt-2 border-t border-[#EEF1EC] flex justify-end">
                <button
                  type="submit"
                  disabled={registering}
                  className="w-full sm:w-auto rounded-md bg-[#143628] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4A37] disabled:opacity-60"
                >
                  {registering ? 'Mendaftarkan...' : 'Simpan & Masuk Dashboard'}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="space-y-6">
            {profileNotice && (
              <div className="rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-2.5 text-xs text-[#166534] flex items-center gap-2 print:hidden">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{profileNotice}</span>
              </div>
            )}

            {newAuditAlert && (
              <div className="rounded-lg border border-[#143628]/30 bg-[#E8F0EB] px-4 py-3 text-xs text-[#143628] flex flex-wrap items-center justify-between gap-3 print:hidden">
                <div className="flex items-center gap-2 min-w-0">
                  <Bell className="h-4 w-4 shrink-0" />
                  <span className="truncate">
                    <strong>Hasil pemeriksaan baru tersedia:</strong> Tahap {newAuditAlert.stageLabel} ({newAuditAlert.totalScore}/100 · {newAuditAlert.verdict})
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAuditId(newAuditAlert.id);
                      markAuditSeen(newAuditAlert.id);
                      setTab('results');
                      dismissAlert();
                    }}
                    className="rounded-md bg-[#143628] px-3 py-1.5 font-semibold text-white hover:bg-[#1D4A37]"
                  >
                    Lihat Hasil
                  </button>
                  <button
                    type="button"
                    aria-label="Tutup pemberitahuan"
                    onClick={dismissAlert}
                    className="rounded p-1 hover:bg-[#143628]/10"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {newAnnAlert && (
              <div className="rounded-lg border border-[#143628]/30 bg-[#E8F0EB] px-4 py-3 text-xs text-[#143628] flex flex-wrap items-center justify-between gap-3 print:hidden">
                <div className="flex items-center gap-2 min-w-0">
                  <Megaphone className="h-4 w-4 shrink-0" />
                  <span className="truncate">
                    <strong>Pengumuman baru ({newAnnAlert.priority}):</strong> {newAnnAlert.title}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      handleSelectStudentTab('announcements');
                      setNewAnnAlert(null);
                    }}
                    className="rounded-md bg-[#143628] px-3 py-1.5 font-semibold text-white hover:bg-[#1D4A37]"
                  >
                    Buka Pengumuman
                  </button>
                  <button
                    type="button"
                    aria-label="Tutup pemberitahuan pengumuman"
                    onClick={() => setNewAnnAlert(null)}
                    className="rounded p-1 hover:bg-[#143628]/10"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {notifNotice && (
              <div className="rounded-md border border-[#DDE2DA] bg-white px-4 py-2.5 text-xs text-[#4D5B53] flex items-center gap-2 print:hidden">
                <Bell className="h-4 w-4 shrink-0 text-[#143628]" />
                <span>{notifNotice}</span>
              </div>
            )}

            {/* Student Header Summary */}
            <section className="rounded-lg border border-[#DDE2DA] bg-white p-5 sm:p-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6C7A72]">
                    <span className="font-mono">{studentProfile.nim}</span>
                    <span>·</span>
                    <span>{studentProfile.concentration}</span>
                    <span>·</span>
                    <span>Tahap {studentProfile.stage}</span>
                  </div>
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#17211C] break-words">
                    {studentProfile.name}
                  </h1>
                  <p className="text-sm text-[#4D5B53] max-w-3xl leading-relaxed">
                    {studentProfile.thesisTitle}
                  </p>
                  <p className="text-xs text-[#6C7A72]">
                    Klaster: {studentProfile.analysisCluster} · Metode: {studentProfile.researchMethod}
                  </p>
                  <div className="pt-1 flex flex-wrap items-center gap-2 print:hidden">
                    <button
                      type="button"
                      onClick={openEditProfile}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#C5CEC2] bg-white px-3 py-1.5 text-xs font-medium text-[#17211C] hover:bg-[#EFF2ED]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit Profil</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (notifEnabled && notifPermission !== 'denied') {
                          disableNotifications();
                        } else {
                          void enableNotifications();
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                        notifEnabled && notifPermission !== 'denied'
                          ? 'border-[#143628]/40 bg-[#E8F0EB] text-[#143628] hover:bg-[#DCE7DF]'
                          : 'border-[#C5CEC2] bg-white text-[#17211C] hover:bg-[#EFF2ED]'
                      }`}
                    >
                      {notifEnabled && notifPermission !== 'denied' ? (
                        <>
                          <Bell className="h-3.5 w-3.5" />
                          <span>Notifikasi Aktif</span>
                        </>
                      ) : notifPermission === 'denied' ? (
                        <>
                          <BellOff className="h-3.5 w-3.5" />
                          <span>Notifikasi Diblokir</span>
                        </>
                      ) : (
                        <>
                          <Bell className="h-3.5 w-3.5" />
                          <span>Aktifkan Notifikasi</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4 sm:gap-6 shrink-0 border-t md:border-t-0 md:border-l border-[#EEF1EC] pt-4 md:pt-0 md:pl-6">
                  <div>
                    <p className="text-[11px] text-[#6C7A72]">Skripsi</p>
                    <p className="mt-1 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-[#17211C]">
                      {submissions.length}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#6C7A72]">Data Survei</p>
                    <p className="mt-1 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-[#17211C]">
                      {surveySubmissions.length}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#6C7A72]">Evaluasi</p>
                    <p className="mt-1 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-[#143628]">
                      {publishedAudits.length}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Layout wrapper: horizontal tabs (botani), broadsheet underline strip (jurnal), vertical cockpit sidebar (studio) */}
            <div className={isStudio ? 'grid grid-cols-1 lg:grid-cols-[224px_minmax(0,1fr)] gap-6 items-start' : 'space-y-6'}>
              {isStudio ? (
                <aside className="hidden lg:block sticky top-20 rounded-xl border border-[#243630] bg-[#121C19] p-2.5 space-y-1 print:hidden">
                  <p className="px-3 pt-1.5 pb-2 text-[11px] font-medium text-[#88A096]">
                    Navigasi Portal
                  </p>
                  {studentTabs.map((item) => {
                    const Icon = item.icon;
                    const active = tab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectStudentTab(item.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-[#10B981]/20 text-[#34D399]'
                            : 'text-[#B2C5BD] hover:bg-[#182521] hover:text-[#ECF3F0]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.badge && item.badge > 0 ? (
                          <span className="rounded-full bg-[#B45309] px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-white">
                            {item.badge}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </aside>
              ) : isJurnal ? (
                <nav
                  aria-label="Navigasi lembar kerja"
                  className="flex items-center gap-6 border-b border-[#D6CFC2] overflow-x-auto max-w-full print:hidden"
                >
                  {studentTabs.map((item) => {
                    const Icon = item.icon;
                    const active = tab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectStudentTab(item.id)}
                        className={`inline-flex items-center gap-1.5 border-b-2 -mb-[1px] py-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                          active
                            ? 'border-[#7C2D12] text-[#7C2D12] font-semibold'
                            : 'border-transparent text-[#4B4339] hover:text-[#181512]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{item.label}</span>
                        {item.badge && item.badge > 0 ? (
                          <span className="font-mono text-[10px] font-semibold text-[#7C2D12]">
                            ({item.badge})
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </nav>
              ) : (
                <div className="flex items-center gap-1 p-1 bg-[#EFF2ED] rounded-md overflow-x-auto max-w-full print:hidden">
                  {studentTabs.map((item) => {
                    const Icon = item.icon;
                    const active = tab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectStudentTab(item.id)}
                        className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs font-semibold rounded whitespace-nowrap shrink-0 ${
                          active ? 'bg-white text-[#143628] shadow-xs' : 'text-[#4D5B53] hover:text-[#17211C]'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                        {item.badge && item.badge > 0 ? (
                          <span className="ml-0.5 rounded-full bg-[#B45309] px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-white">
                            {item.badge}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="min-w-0 space-y-6">
            {tab === 'upload' && (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <form onSubmit={handleSubmitFile} className="xl:col-span-6 rounded-lg border border-[#DDE2DA] bg-white p-5 sm:p-6 space-y-4">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#17211C]">
                      Unggah Draf untuk Diperiksa Dosen
                    </h2>
                    <p className="mt-1 text-xs text-[#6C7A72]">
                      Format yang diterima: DOC, DOCX, PDF, atau TXT (maksimal 10 MB). Berkas terbaru otomatis tersinkronisasi ke meja pemeriksaan dosen.
                    </p>
                  </div>

                  {uploadError && (
                    <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
                      {uploadError}
                    </div>
                  )}
                  {uploadMessage && (
                    <div className="rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-xs text-[#166534] flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{uploadMessage}</span>
                    </div>
                  )}

                  <div>
                    <label htmlFor="up-stage" className="block text-xs font-medium text-[#17211C]">
                      Tahap Naskah
                    </label>
                    <select
                      id="up-stage"
                      value={uploadStage}
                      onChange={(e) => setUploadStage(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                    >
                      <option value="Proposal">Proposal (Bab I–III)</option>
                      <option value="Turun Lapang">Instrumen / Turun Lapang</option>
                      <option value="Olah Data">Olah Data & Hasil</option>
                      <option value="Draft Bab IV-V">Draft Lengkap Bab I–V</option>
                      <option value="Siap Sidang">Pra-Sidang / Kompre</option>
                    </select>
                  </div>

                  <div
                    role="note"
                    className="rounded-md border border-[#FDE68A] bg-[#FFFBEB] p-3.5 space-y-1.5 text-xs text-[#92400E]"
                  >
                    <div className="flex items-start gap-2 font-semibold">
                      <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>Peringatan: Jangan Unggah Data Sensitif</span>
                    </div>
                    <p className="text-[11px] leading-relaxed pl-6">
                      Sebelum mengunggah naskah atau lampiran, pastikan berkas tidak memuat informasi pribadi maupun rahasia. Contoh yang <strong>tidak boleh</strong> diunggah:
                    </p>
                    <ul className="list-disc pl-10 space-y-0.5 text-[11px] leading-relaxed">
                      {SENSITIVE_DATA_EXAMPLES.map((example, idx) => (
                        <li key={idx}>{example}</li>
                      ))}
                    </ul>
                  </div>

                  <DocumentUploadDropzone
                    label="Seret atau pilih berkas skripsi Anda"
                    helperText="DOC, DOCX, PDF, atau TXT · maks. 10 MB"
                    accept=".doc,.docx,.pdf,.txt"
                    uploadedMeta={stagedDoc}
                    onExtracted={(res) => {
                      setStagedDoc(res);
                      setUploadError(null);
                      setUploadMessage(null);
                    }}
                    onClear={() => setStagedDoc(null)}
                  />

                  <div>
                    <label htmlFor="up-notes" className="block text-xs font-medium text-[#17211C]">
                      Catatan untuk Dosen Pembimbing (opsional)
                    </label>
                    <textarea
                      id="up-notes"
                      rows={3}
                      value={uploadNotes}
                      onChange={(e) => setUploadNotes(e.target.value)}
                      placeholder="Tuliskan bagian yang sudah direvisi atau pertanyaan untuk bimbingan..."
                      className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                    />
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={uploading || !stagedDoc}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-[#143628] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4A37] disabled:opacity-50"
                    >
                      <FileUp className="h-4 w-4" />
                      <span>{uploading ? 'Mengirim Berkas...' : 'Kirim Berkas ke Dosen'}</span>
                    </button>
                  </div>
                </form>

                <section className="xl:col-span-6 rounded-lg border border-[#DDE2DA] bg-white overflow-hidden">
                  <div className="border-b border-[#DDE2DA] px-5 py-4">
                    <h2 className="font-display text-lg font-semibold text-[#17211C]">
                      Riwayat Berkas Terunggah
                    </h2>
                  </div>
                  {submissions.length === 0 ? (
                    <div className="px-6 py-12 text-center text-xs text-[#6C7A72]">
                      Belum ada berkas yang diunggah.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#EEF1EC]">
                      {submissions.map((sub) => (
                        <div key={sub.id} className="p-4 space-y-1">
                          <div className="flex items-center gap-2 text-sm font-medium text-[#17211C]">
                            <FileText className="h-4 w-4 text-[#143628] shrink-0" />
                            <span className="truncate">{sub.fileName}</span>
                          </div>
                          <div className="text-[11px] text-[#6C7A72] font-mono">
                            {sub.stageLabel} · {sub.fileType} · {(sub.fileSize / 1024).toFixed(1)} KB ·{' '}
                            {new Date(sub.createdAtIso).toLocaleDateString('id-ID')}
                          </div>
                          {sub.notes && <p className="text-xs text-[#4D5B53]">{sub.notes}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}

            {tab === 'survey' && (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <form onSubmit={handleSubmitSurvey} className="xl:col-span-7 rounded-lg border border-[#DDE2DA] bg-white p-5 sm:p-6 space-y-4">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#17211C]">
                      Unggah & Periksa Data Survei / Kuesioner
                    </h2>
                    <p className="mt-1 text-xs text-[#6C7A72] leading-relaxed">
                      Kirim tabulasi data survei lapangan (CSV/TSV) dan/atau dokumen kuesioner (DOC/DOCX/PDF). Pemeriksaan awal kewajaran data dan kolom identitas sensitif dilakukan langsung di perangkat Anda sebelum dikirim ke dosen.
                    </p>
                  </div>

                  <div
                    role="note"
                    className="rounded-md border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 flex items-start gap-2 text-[11px] leading-relaxed text-[#92400E]"
                  >
                    <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>
                      <strong>Keamanan Data:</strong> Jangan unggah NIK/KTP, no. HP, alamat rumah lengkap, koordinat persis, nomor rekening, kata sandi, atau nama lengkap responden tanpa kode anonim (mis. <span className="font-mono">R01</span>, <span className="font-mono">R02</span>).
                    </span>
                  </div>

                  {surveyError && (
                    <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
                      {surveyError}
                    </div>
                  )}
                  {surveyMessage && (
                    <div className="rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-xs text-[#166534] flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{surveyMessage}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label htmlFor="sv-label" className="block text-xs font-medium text-[#17211C]">
                        Nama Dataset / Survei
                      </label>
                      <input
                        id="sv-label"
                        type="text"
                        value={surveyLabel}
                        onChange={(e) => setSurveyLabel(e.target.value)}
                        placeholder="mis. Tabulasi 90 Petani Padi Sleman"
                        className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="sv-comm" className="block text-xs font-medium text-[#17211C]">
                        Komoditas Utama
                      </label>
                      <select
                        id="sv-comm"
                        value={surveyCommodity}
                        onChange={(e) => setSurveyCommodity(e.target.value)}
                        className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                      >
                        {Object.entries(COMMODITY_BENCHMARKS).map(([key, item]) => (
                          <option key={key} value={key}>{item.label}</option>
                        ))}
                        <option value="lainnya">Lainnya (isi manual)</option>
                      </select>
                      {surveyCommodity === 'lainnya' && (
                        <input
                          id="sv-comm-manual"
                          type="text"
                          required
                          maxLength={60}
                          value={customCommodity}
                          onChange={(e) => setCustomCommodity(e.target.value)}
                          placeholder="Ketik nama komoditas, mis. Bawang Merah / Vanili"
                          className="mt-2 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                        />
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label htmlFor="sv-soft" className="block text-xs font-medium text-[#17211C]">
                        Software / Alat Olah Data
                      </label>
                      <select
                        id="sv-soft"
                        value={surveySoftware}
                        onChange={(e) => setSurveySoftware(e.target.value)}
                        className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                      >
                        {ANALYSIS_SOFTWARE_OPTIONS.map((sw) => (
                          <option key={sw} value={sw}>{sw}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-end">
                      <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-[#AEB8AA] bg-[#F6F7F4] px-3 py-2 text-xs font-medium text-[#17211C] hover:bg-[#EFF2ED]">
                        <Upload className="h-4 w-4 shrink-0" />
                        <span className="truncate">
                          {surveyCsvName || 'Pilih File CSV / TSV'}
                        </span>
                        <input
                          type="file"
                          accept=".csv,.tsv,.txt"
                          onChange={handleCsvFileSelect}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  </div>

                  {surveyCheck && (
                    <div className="rounded-md border border-[#DDE2DA] bg-[#FAFBFA] p-4 space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#17211C]">
                          Hasil Pemeriksaan Awal (Lokal di Perangkat)
                        </span>
                        <span
                          className={`font-semibold ${
                            surveyCheck.riskLevel === 'Tinggi'
                              ? 'text-[#B91C1C]'
                              : surveyCheck.riskLevel === 'Sedang'
                                ? 'text-[#B45309]'
                                : 'text-[#15803D]'
                          }`}
                        >
                          Risiko {surveyCheck.riskLevel}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-[11px] text-[#4D5B53]">
                        <div>Baris data: <strong className="text-[#17211C]">{surveyCheck.rowCount}</strong></div>
                        <div>Temuan: <strong className="text-[#17211C]">{surveyCheck.anomalies.length}</strong></div>
                        <div>Duplikat: <strong className="text-[#17211C]">{surveyCheck.duplicateRowCount}</strong></div>
                      </div>
                      {surveyCheck.piiColumns.length > 0 && (
                        <div className="flex items-start gap-2 rounded border border-[#FDE68A] bg-[#FFFBEB] p-2.5 text-[11px] text-[#92400E]">
                          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <p>
                              Terdeteksi kolom identitas sensitif ({surveyCheck.piiColumns.join(', ')}). Disarankan memakai versi anonim sebelum mengirim.
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setSurveyCsvText(surveyCheck.anonymizedCsv);
                                setSurveyCsvName(
                                  (surveyCsvName || 'data_survei.csv').replace(/(\.[^.]+)?$/, '_anonim.csv')
                                );
                              }}
                              className="font-semibold underline text-[#78350F]"
                            >
                              Gunakan Data Anonim Otomatis
                            </button>
                          </div>
                        </div>
                      )}
                      {surveyCheck.anomalies.length > 0 && (
                        <ul className="list-disc pl-4 space-y-1 text-[11px] text-[#4D5B53]">
                          {surveyCheck.anomalies.slice(0, 4).map((a, idx) => (
                            <li key={idx}>
                              <strong className="text-[#17211C]">{a.respondentId}</strong> ({a.variable}): {a.reason}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  <DocumentUploadDropzone
                    compact
                    label="Unggah Dokumen Kuesioner / Pedoman Wawancara (.doc, .docx, .pdf)"
                    helperText="Opsional · maks. 10 MB"
                    accept=".doc,.docx,.pdf,.txt"
                    uploadedMeta={surveyDoc}
                    onExtracted={(res) => {
                      setSurveyDoc(res);
                      setSurveyError(null);
                    }}
                    onClear={() => setSurveyDoc(null)}
                  />

                  <div>
                    <label htmlFor="sv-notes" className="block text-xs font-medium text-[#17211C]">
                      Catatan Lapangan / Penjelasan Satuan Lokal (opsional)
                    </label>
                    <textarea
                      id="sv-notes"
                      rows={3}
                      value={surveyNotes}
                      onChange={(e) => setSurveyNotes(e.target.value)}
                      placeholder="mis. Konversi 1 rante = 400 m2, survei dilakukan pada musim tanam kedua..."
                      className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                    />
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={surveySending || (!surveyCsvText.trim() && !surveyDoc)}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-md bg-[#143628] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4A37] disabled:opacity-50"
                    >
                      <FileSpreadsheet className="h-4 w-4" />
                      <span>{surveySending ? 'Mengirim Data...' : 'Kirim Data & Kuesioner ke Dosen'}</span>
                    </button>
                  </div>
                </form>

                <section className="xl:col-span-5 rounded-lg border border-[#DDE2DA] bg-white overflow-hidden">
                  <div className="border-b border-[#DDE2DA] px-5 py-4">
                    <h2 className="font-display text-lg font-semibold text-[#17211C]">
                      Riwayat Data & Kuesioner Terkirim
                    </h2>
                  </div>
                  {surveySubmissions.length === 0 ? (
                    <div className="px-6 py-12 text-center text-xs text-[#6C7A72]">
                      Belum ada data survei atau kuesioner yang dikirim.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#EEF1EC]">
                      {surveySubmissions.map((item) => (
                        <div key={item.id} className="p-4 space-y-1 text-xs">
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-[#17211C] break-words">{item.datasetLabel}</span>
                            <span
                              className={`shrink-0 font-semibold ${
                                item.riskLevel === 'Tinggi'
                                  ? 'text-[#B91C1C]'
                                  : item.riskLevel === 'Sedang'
                                    ? 'text-[#B45309]'
                                    : 'text-[#15803D]'
                              }`}
                            >
                              {item.riskLevel}
                            </span>
                          </div>
                          <div className="font-mono text-[11px] text-[#6C7A72]">
                            {item.analysisSoftware} · {item.rowCount} responden · {item.anomalyCount} temuan
                          </div>
                          {item.questionnaireFileName && (
                            <div className="text-[11px] text-[#143628]">
                              Lampiran kuesioner: {item.questionnaireFileName}
                            </div>
                          )}
                          <div className="text-[11px] text-[#6C7A72]">
                            {new Date(item.createdAtIso).toLocaleDateString('id-ID')}
                          </div>
                          {item.notes && <p className="text-[#4D5B53]">{item.notes}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}

            {tab === 'results' && (
              <div className="space-y-6">
                {publishedAudits.length === 0 || !activeAudit ? (
                  <section className="rounded-lg border border-[#DDE2DA] bg-white p-10 sm:p-12 text-center space-y-2">
                    <p className="font-display text-lg font-semibold text-[#17211C]">
                      Belum Ada Hasil Pemeriksaan
                    </p>
                    <p className="text-xs text-[#6C7A72] max-w-md mx-auto">
                      Setelah dosen pembimbing menyelesaikan pemeriksaan berkas dan mengirimkan hasilnya, seluruh rincian nilai, catatan revisi, dan pertanyaan bimbingan akan tampil di sini.
                    </p>
                  </section>
                ) : (
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                    <aside className="xl:col-span-4 rounded-lg border border-[#DDE2DA] bg-white overflow-hidden print:hidden">
                      <div className="border-b border-[#DDE2DA] px-4 py-3">
                        <h2 className="font-display text-base font-semibold text-[#17211C]">
                          Daftar Evaluasi
                        </h2>
                      </div>
                      <div className="divide-y divide-[#EEF1EC]">
                        {publishedAudits.map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => {
                              setSelectedAuditId(a.id);
                              markAuditSeen(a.id);
                            }}
                            className={`w-full text-left p-4 transition-colors ${
                              activeAudit.id === a.id ? 'bg-[#E8F0EB]' : 'hover:bg-[#F9FAF8]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#17211C]">{a.stageLabel}</span>
                              <span className="font-mono text-xs font-semibold text-[#143628]">
                                {a.totalScore}/100
                              </span>
                            </div>
                            <div className={`mt-0.5 text-[11px] font-medium ${verdictColorClass(a.verdict)}`}>
                              {a.verdict}
                            </div>
                            <div className="mt-1 text-[11px] text-[#6C7A72]">
                              {new Date(a.createdAtIso).toLocaleDateString('id-ID', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </div>
                          </button>
                        ))}
                      </div>
                    </aside>

                    <section className="xl:col-span-8 rounded-lg border border-[#DDE2DA] bg-white p-5 sm:p-6 space-y-6">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-[#EEF1EC] pb-4">
                        <div className="min-w-0">
                          <p className="text-xs text-[#6C7A72]">Tahap {activeAudit.stageLabel}</p>
                          <h2 className={`mt-1 font-display text-2xl font-semibold ${verdictColorClass(activeAudit.verdict)}`}>
                            {activeAudit.verdict}
                          </h2>
                          <p className="mt-1 text-[11px] text-[#6C7A72] break-all">
                            Dikirim oleh {activeAudit.sentByEmail} ·{' '}
                            {new Date(activeAudit.createdAtIso).toLocaleDateString('id-ID')}
                          </p>
                        </div>
                        <div className="flex items-center justify-between sm:flex-col sm:items-end gap-2 shrink-0">
                          <div>
                            <span className="font-mono text-4xl font-semibold tabular-nums text-[#17211C]">
                              {activeAudit.totalScore}
                            </span>
                            <span className="ml-1 font-mono text-sm text-[#6C7A72]">/100</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 print:hidden">
                            <button
                              type="button"
                              onClick={() => downloadAuditPdf(activeAudit)}
                              className="inline-flex items-center gap-1.5 rounded-md bg-[#143628] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4A37]"
                            >
                              <FileDown className="h-3.5 w-3.5" />
                              <span>Unduh PDF</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadAudit(activeAudit)}
                              className="inline-flex items-center gap-1.5 rounded-md border border-[#C5CEC2] bg-white px-3 py-1.5 text-xs font-medium text-[#17211C] hover:bg-[#EFF2ED]"
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>Unduh (.txt)</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="text-xs font-semibold text-[#17211C]">Ringkasan Pemeriksaan</h3>
                        <p className="text-sm leading-relaxed text-[#4D5B53]">{activeAudit.summary}</p>
                      </div>

                      <div className="border-t border-[#EEF1EC] pt-4 space-y-3">
                        <h3 className="text-xs font-semibold text-[#17211C]">Rincian Skor per Dimensi</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {RUBRIC_DIMENSIONS.map((dim) => {
                            const val = activeAudit.dimensionScores[dim.id] ?? 0;
                            return (
                              <div key={dim.id} className="rounded-md bg-[#F6F7F4] px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                                <span className="text-[#17211C]">{dim.label}</span>
                                <span className="font-mono font-semibold tabular-nums text-[#143628] shrink-0">
                                  {val}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {activeAudit.alignmentMatrix.length > 0 && (
                        <div className="border-t border-[#EEF1EC] pt-4 space-y-2.5">
                          <h3 className="text-xs font-semibold text-[#17211C]">Matriks Keselarasan Riset</h3>
                          <div className="overflow-x-auto -mx-2 px-2">
                            <table className="w-full min-w-[560px] text-left border-collapse text-xs">
                              <thead>
                                <tr className="border-b border-[#DDE2DA] text-[#526058]">
                                  <th className="py-2 pr-3 font-semibold">Tujuan</th>
                                  <th className="py-2 px-2 font-semibold">Variabel</th>
                                  <th className="py-2 px-2 font-semibold">Metode</th>
                                  <th className="py-2 px-2 font-semibold">Status</th>
                                  <th className="py-2 pl-2 font-semibold">Saran</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#EEF1EC] align-top">
                                {activeAudit.alignmentMatrix.map((row, idx) => (
                                  <tr key={idx}>
                                    <td className="py-2 pr-3 font-medium text-[#17211C]">{row.objective}</td>
                                    <td className="py-2 px-2 text-[#4D5B53]">{row.variables}</td>
                                    <td className="py-2 px-2 text-[#4D5B53]">{row.methodInDraft}</td>
                                    <td className="py-2 px-2 font-semibold whitespace-nowrap text-[#143628]">
                                      {row.assessment}
                                    </td>
                                    <td className="py-2 pl-2 text-[#4D5B53]">{row.recommendation}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 border-t border-[#EEF1EC] pt-4">
                        <div>
                          <h3 className="text-xs font-semibold text-[#B91C1C]">Revisi Mayor</h3>
                          <ol className="mt-2 list-decimal pl-5 space-y-1.5 text-xs leading-relaxed text-[#17211C]">
                            {activeAudit.majorRevisions.map((r, i) => (
                              <li key={i}>{r}</li>
                            ))}
                          </ol>
                        </div>
                        <div>
                          <h3 className="text-xs font-semibold text-[#B45309]">Revisi Minor</h3>
                          <ol className="mt-2 list-decimal pl-5 space-y-1.5 text-xs leading-relaxed text-[#4D5B53]">
                            {activeAudit.minorRevisions.map((r, i) => (
                              <li key={i}>{r}</li>
                            ))}
                          </ol>
                        </div>
                      </div>

                      {activeAudit.socraticQuestions.length > 0 && (
                        <div className="border-t border-[#EEF1EC] pt-4 space-y-2">
                          <h3 className="text-xs font-semibold text-[#17211C]">
                            Pertanyaan Persiapan Bimbingan Tatap Muka
                          </h3>
                          <ol className="space-y-2">
                            {activeAudit.socraticQuestions.map((q, i) => (
                              <li key={i} className="rounded-md bg-[#FAFBFA] border border-[#EEF1EC] p-3 text-xs leading-relaxed text-[#17211C]">
                                <span className="font-mono font-semibold text-[#143628] mr-2">0{i + 1}.</span>
                                {q}
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}

                      <div className="border-t border-[#EEF1EC] pt-4 space-y-2">
                        <h3 className="text-xs font-semibold text-[#17211C]">Lembar Evaluasi Lengkap</h3>
                        <pre className="whitespace-pre-wrap break-words rounded-md border border-[#DDE2DA] bg-[#F6F7F4] p-3.5 sm:p-4 font-mono text-[11px] leading-relaxed text-[#17211C] overflow-x-auto">
                          {activeAudit.feedbackSheetText}
                        </pre>
                      </div>
                    </section>
                  </div>
                )}
              </div>
            )}

            {tab === 'defense' && defenseAccessStatus !== 'approved' && (
              <section className="max-w-2xl mx-auto rounded-xl border border-[#DDE2DA] bg-white p-6 sm:p-8 space-y-5">
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-[#EFF2ED] p-2.5 text-[#143628] shrink-0">
                    {defenseAccessStatus === 'pending' ? (
                      <Clock className="h-5 w-5" />
                    ) : (
                      <Lock className="h-5 w-5" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <h2 className="font-display text-2xl font-semibold text-[#17211C]">
                      {defenseAccessStatus === 'pending'
                        ? 'Pengajuan Menunggu Persetujuan'
                        : defenseAccessStatus === 'rejected'
                          ? 'Pengajuan Perlu Diperbarui'
                          : 'Simulasi Sidang Terkunci'}
                    </h2>
                    <p className="text-xs leading-relaxed text-[#4D5B53]">
                      {defenseAccessStatus === 'pending'
                        ? 'Pengajuan akses simulasi sidang Anda sudah diterima sistem dan sedang menunggu persetujuan dosen pembimbing. Fitur akan otomatis terbuka setelah disetujui.'
                        : defenseAccessStatus === 'rejected'
                          ? 'Dosen pembimbing belum membuka simulasi sidang saat ini. Perbaiki draf sesuai catatan evaluasi terbaru lalu ajukan kembali.'
                          : 'Fitur latihan simulasi sidang hanya terbuka setelah Anda mengajukan permohonan dan disetujui oleh dosen pembimbing.'}
                    </p>
                  </div>
                </div>

                {requestError && (
                  <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]">
                    {requestError}
                  </div>
                )}
                {requestSuccess && (
                  <div className="rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2.5 text-xs text-[#166534]">
                    {requestSuccess}
                  </div>
                )}

                {defenseAccessStatus === 'pending' ? (
                  <div className="rounded-md bg-[#F6F7F4] border border-[#DDE2DA] p-4 space-y-2 text-xs">
                    <p className="font-semibold text-[#143628]">Status: Menunggu Persetujuan Dosen</p>
                    {studentProfile.defenseRequestedAtIso && (
                      <p className="text-[#6C7A72]">
                        Diajukan pada:{' '}
                        {new Date(studentProfile.defenseRequestedAtIso).toLocaleString('id-ID')}
                      </p>
                    )}
                    {studentProfile.defenseRequestNote && (
                      <p className="text-[#4D5B53]">Catatan Anda: {studentProfile.defenseRequestNote}</p>
                    )}
                    {studentProfile.defenseEvidenceName && (
                      <p className="inline-flex items-center gap-1.5 text-[#143628] font-medium">
                        <Paperclip className="h-3.5 w-3.5 shrink-0" />
                        <span>Bukti berkas: {studentProfile.defenseEvidenceName}</span>
                      </p>
                    )}
                    {sanitizeExternalUrl(studentProfile.defenseEvidenceUrl) && (
                      <p>
                        <a
                          href={sanitizeExternalUrl(studentProfile.defenseEvidenceUrl)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-[#143628] underline hover:text-[#1D4A37]"
                        >
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          <span>Buka tautan bukti pendukung</span>
                        </a>
                      </p>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleSubmitDefenseRequest} className="space-y-4 border-t border-[#EEF1EC] pt-4">
                    <div>
                      <label htmlFor="def-req-note" className="block text-xs font-medium text-[#17211C]">
                        Catatan Kesiapan untuk Dosen (opsional)
                      </label>
                      <textarea
                        id="def-req-note"
                        rows={3}
                        value={defenseNote}
                        onChange={(e) => setDefenseNote(e.target.value)}
                        placeholder="mis. Draf Bab I–V sudah direvisi dan siap latihan menjelang seminar hasil..."
                        className="mt-1.5 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-2.5 rounded-md border border-[#EEF1EC] bg-[#FAFBFA] p-3.5">
                      <p className="text-xs font-semibold text-[#17211C] flex items-center gap-1.5">
                        <Paperclip className="h-3.5 w-3.5 text-[#143628]" />
                        <span>Upload Bukti Kesiapan / Pendukung (opsional)</span>
                      </p>
                      <DocumentUploadDropzone
                        compact
                        label="Unggah berkas bukti (persetujuan, matriks revisi, atau ringkasan)"
                        helperText="DOC, DOCX, PDF, atau TXT · maks. 10 MB"
                        accept=".doc,.docx,.pdf,.txt"
                        uploadedMeta={requestEvidenceDoc}
                        onExtracted={(res) => {
                          setRequestEvidenceDoc(res);
                          setRequestError(null);
                        }}
                        onClear={() => setRequestEvidenceDoc(null)}
                      />
                      <div>
                        <label htmlFor="def-req-url" className="flex items-center gap-1 text-[11px] font-medium text-[#4D5B53]">
                          <Link2 className="h-3 w-3" />
                          <span>Atau tautan foto/video/Google Drive bukti (opsional)</span>
                        </label>
                        <input
                          id="def-req-url"
                          type="url"
                          value={requestEvidenceUrl}
                          onChange={(e) => setRequestEvidenceUrl(e.target.value)}
                          placeholder="https://drive.google.com/..."
                          className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-1.5 text-xs focus:border-[#143628] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={requestingDefense}
                        className="w-full sm:w-auto rounded-md bg-[#143628] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4A37] disabled:opacity-60"
                      >
                        {requestingDefense
                          ? 'Mengirim Pengajuan...'
                          : defenseAccessStatus === 'rejected'
                            ? 'Ajukan Ulang Simulasi Sidang'
                            : 'Ajukan Simulasi Sidang'}
                      </button>
                    </div>
                  </form>
                )}
              </section>
            )}

            {tab === 'defense' && defenseAccessStatus === 'approved' && (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <aside className="xl:col-span-5 rounded-lg border border-[#DDE2DA] bg-white overflow-hidden">
                  <div className="border-b border-[#DDE2DA] px-4 py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-base font-semibold text-[#17211C]">
                        Kartu Latihan Sidang Mandiri
                      </h2>
                      <span className="font-mono text-[11px] font-semibold text-[#143628]">
                        {questions.length} soal
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#6C7A72]">
                      Disusun sesuai klaster: {studentProfile.analysisCluster}
                    </p>
                  </div>
                  <div className="divide-y divide-[#EEF1EC] max-h-[520px] overflow-y-auto">
                    {questions.map((q, idx) => {
                      const selected = q.id === activeQuestion?.id;
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => {
                            setActiveQuestionId(q.id);
                            setDefenseNotice(null);
                            setDefenseError(null);
                          }}
                          className={`w-full text-left p-4 transition-colors ${
                            selected ? 'bg-[#E8F0EB]' : 'hover:bg-[#F9FAF8]'
                          }`}
                        >
                          <div className="text-[11px] font-semibold text-[#143628]">
                            {String(idx + 1).padStart(2, '0')} · {q.level} · {q.focusArea}
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-[#17211C]">{q.question}</p>
                        </button>
                      );
                    })}
                  </div>
                </aside>

                <div className="xl:col-span-7 space-y-6">
                  {activeQuestion && (
                    <section className="rounded-lg border border-[#DDE2DA] bg-white p-5 sm:p-6 space-y-4">
                      <div>
                        <p className="text-xs font-semibold text-[#143628]">
                          {activeQuestion.level} · {activeQuestion.focusArea}
                        </p>
                        <h2 className="mt-2 font-display text-lg sm:text-xl font-semibold leading-snug text-[#17211C]">
                          &ldquo;{activeQuestion.question}&rdquo;
                        </h2>
                        <p className="mt-2 rounded-md bg-[#F6F7F4] px-3.5 py-2 text-xs text-[#4D5B53]">
                          <strong>Panduan kesiapan:</strong> {activeQuestion.probeHint}
                        </p>
                      </div>

                      {defenseError && (
                        <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
                          {defenseError}
                        </div>
                      )}
                      {defenseNotice && (
                        <div className="rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-xs text-[#166534]">
                          {defenseNotice}
                        </div>
                      )}

                      <form onSubmit={handleSavePractice} className="space-y-4">
                        <div>
                          <label htmlFor="mhs-def-ans" className="block text-xs font-medium text-[#17211C]">
                            Draft Jawaban Latihan Anda
                          </label>
                          <textarea
                            id="mhs-def-ans"
                            rows={6}
                            value={practiceAnswer}
                            onChange={(e) => setPracticeAnswer(e.target.value)}
                            placeholder="Susun jawaban terstruktur berdasarkan teori, metode, dan bukti lapangan Anda..."
                            className="mt-1.5 w-full rounded-md border border-[#DDE2DA] bg-[#FCFCFB] p-3 text-sm leading-relaxed focus:border-[#143628] focus:bg-white focus:outline-none"
                          />
                          <p className="mt-1 text-[11px] text-[#6C7A72]">
                            Catatan latihan ini tersimpan di riwayat akun Anda dan dapat dibaca langsung oleh dosen pembimbing pada menu Simulasi Sidang.
                          </p>
                        </div>

                        <div className="space-y-2.5 rounded-md border border-[#EEF1EC] bg-[#FAFBFA] p-3.5">
                          <p className="text-xs font-semibold text-[#17211C] flex items-center gap-1.5">
                            <Paperclip className="h-3.5 w-3.5 text-[#143628]" />
                            <span>Upload Bukti Pendukung Jawaban (opsional)</span>
                          </p>
                          <DocumentUploadDropzone
                            compact
                            label="Unggah bukti output olah data, catatan lapangan, atau lampiran (.doc, .docx, .pdf)"
                            helperText="DOC, DOCX, PDF, atau TXT · maks. 10 MB"
                            accept=".doc,.docx,.pdf,.txt"
                            uploadedMeta={practiceEvidenceDoc}
                            onExtracted={(res) => {
                              setPracticeEvidenceDoc(res);
                              setDefenseError(null);
                            }}
                            onClear={() => setPracticeEvidenceDoc(null)}
                          />
                          <div>
                            <label htmlFor="mhs-def-url" className="flex items-center gap-1 text-[11px] font-medium text-[#4D5B53]">
                              <Link2 className="h-3 w-3" />
                              <span>Atau tautan foto/video/Google Drive bukti (opsional)</span>
                            </label>
                            <input
                              id="mhs-def-url"
                              type="url"
                              value={practiceEvidenceUrl}
                              onChange={(e) => setPracticeEvidenceUrl(e.target.value)}
                              placeholder="https://drive.google.com/..."
                              className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-1.5 text-xs focus:border-[#143628] focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="text-[#4D5B53]">Keyakinan mandiri:</span>
                            {(['Siap', 'Cukup', 'Perlu Latihan'] as const).map((lvl) => (
                              <button
                                key={lvl}
                                type="button"
                                onClick={() => setConfidence(lvl)}
                                className={`rounded border px-2.5 py-1 text-[11px] font-medium ${
                                  confidence === lvl
                                    ? 'border-[#143628] bg-[#E8F0EB] text-[#143628]'
                                    : 'border-[#DDE2DA] bg-white text-[#4D5B53]'
                                }`}
                              >
                                {lvl}
                              </button>
                            ))}
                          </div>
                          <button
                            type="submit"
                            disabled={savingDefense}
                            className="w-full sm:w-auto rounded-md bg-[#143628] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4A37] disabled:opacity-60"
                          >
                            {savingDefense ? 'Menyimpan...' : 'Simpan Catatan Latihan'}
                          </button>
                        </div>
                      </form>
                    </section>
                  )}

                  {defenseLogs.length > 0 && (
                    <section className="rounded-lg border border-[#DDE2DA] bg-white overflow-hidden">
                      <div className="border-b border-[#DDE2DA] px-5 py-3.5">
                        <h3 className="font-display text-base font-semibold text-[#17211C]">
                          Riwayat Latihan Sidang Anda
                        </h3>
                      </div>
                      <div className="divide-y divide-[#EEF1EC]">
                        {defenseLogs.slice(0, 10).map((log) => {
                          const safeUrl = sanitizeExternalUrl(log.evidenceUrl);
                          return (
                            <div key={log.id} className="p-4 space-y-1.5 text-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-[#143628]">{log.level} · {log.focusArea}</span>
                                <span className="font-medium text-[#4D5B53] shrink-0">{log.selfConfidence}</span>
                              </div>
                              <p className="text-[#17211C]">{log.question}</p>
                              <p className="text-[#4D5B53] whitespace-pre-wrap line-clamp-4">{log.studentAnswer}</p>
                              {(log.evidenceFileName || safeUrl) && (
                                <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px]">
                                  {log.evidenceFileName && (
                                    <span className="inline-flex items-center gap-1 text-[#143628] font-medium">
                                      <Paperclip className="h-3 w-3 shrink-0" />
                                      <span>{log.evidenceFileName}</span>
                                    </span>
                                  )}
                                  {safeUrl && (
                                    <a
                                      href={safeUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-[#143628] underline hover:text-[#1D4A37]"
                                    >
                                      <ExternalLink className="h-3 w-3 shrink-0" />
                                      <span>Tautan Bukti</span>
                                    </a>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}
                </div>
              </div>
            )}

            {tab === 'announcements' && (
              <section className="rounded-lg border border-[#DDE2DA] bg-white overflow-hidden">
                <div className="border-b border-[#DDE2DA] px-5 sm:px-6 py-4 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#17211C]">
                      Pengumuman dari Dosen Pembimbing
                    </h2>
                    <p className="mt-0.5 text-xs text-[#6C7A72]">
                      Informasi jadwal bimbingan, tenggat revisi, dan pemberitahuan penting lainnya.
                    </p>
                  </div>
                  <Megaphone className="h-5 w-5 text-[#143628] shrink-0" />
                </div>

                {announcements.length === 0 ? (
                  <div className="px-6 py-14 text-center space-y-1.5">
                    <p className="font-display text-base font-semibold text-[#17211C]">
                      Belum Ada Pengumuman
                    </p>
                    <p className="text-xs text-[#6C7A72]">
                      Saat dosen pembimbing mengirim pengumuman baru, informasinya akan muncul langsung di halaman ini.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#EEF1EC]">
                    {announcements.map((item) => {
                      const isDirect = item.targetAudience === 'student';
                      return (
                        <article key={item.id} className="p-5 sm:p-6 space-y-2">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#6C7A72]">
                            <span className={announcementPriorityClass(item.priority)}>
                              {item.priority}
                            </span>
                            <span>·</span>
                            <span>{item.category}</span>
                            <span>·</span>
                            <span>{isDirect ? 'Khusus untuk Anda' : 'Semua Mahasiswa'}</span>
                            <span>·</span>
                            <span className="font-mono">
                              {new Date(item.createdAtIso).toLocaleDateString('id-ID', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                          <h3 className="font-display text-lg font-semibold text-[#17211C] break-words">
                            {item.title}
                          </h3>
                          <p className="text-sm leading-relaxed text-[#4D5B53] whitespace-pre-line break-words">
                            {item.body}
                          </p>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Floating mobile bottom quick-nav bar for Studio Malam theme */}
      {studentProfile && isStudio && (
        <nav
          aria-label="Navigasi cepat portal mahasiswa"
          className="lg:hidden fixed bottom-3 left-3 right-3 z-40 flex items-center justify-around rounded-2xl border border-[#243630] bg-[#0F1815]/95 backdrop-blur-md px-1.5 py-2 shadow-2xl print:hidden"
        >
          {studentTabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectStudentTab(item.id)}
                className={`relative flex flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[10px] font-medium transition-colors ${
                  active ? 'bg-[#10B981]/20 text-[#34D399]' : 'text-[#88A096]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.shortLabel}</span>
                {item.badge && item.badge > 0 ? (
                  <span className="absolute top-0.5 right-1 min-w-[14px] h-3.5 rounded-full bg-[#B45309] px-1 font-mono text-[9px] font-semibold leading-[14px] text-white text-center">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      )}

      {/* Edit Profile Modal */}
      {editOpen && studentProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl border border-[#DDE2DA] bg-white shadow-xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-[#DDE2DA] bg-white px-5 py-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#17211C]">
                  Edit Profil Penelitian
                </h2>
                <p className="text-[11px] text-[#6C7A72]">
                  Perbaiki kesalahan input awal atau perbarui judul, klaster, dan metode penelitian Anda.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Tutup edit profil"
                className="rounded p-1.5 text-[#6C7A72] hover:bg-[#EFF2ED]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveProfile} className="p-5 space-y-4">
              {editError && (
                <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
                  {editError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ed-name" className="block text-xs font-medium text-[#17211C]">
                    Nama Lengkap
                  </label>
                  <input
                    id="ed-name"
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="ed-nim" className="block text-xs font-medium text-[#17211C]">
                    NIM
                  </label>
                  <input
                    id="ed-nim"
                    type="text"
                    required
                    value={editNim}
                    onChange={(e) => setEditNim(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm font-mono focus:border-[#143628] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ed-conc" className="block text-xs font-medium text-[#17211C]">
                    Minat / Konsentrasi
                  </label>
                  <select
                    id="ed-conc"
                    value={editConc}
                    onChange={(e) => setEditConc(e.target.value as Concentration)}
                    className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                  >
                    <option value="Agribisnis">Agribisnis</option>
                    <option value="Ekonomi Pertanian">Ekonomi Pertanian</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ed-stage" className="block text-xs font-medium text-[#17211C]">
                    Tahap Saat Ini
                  </label>
                  <select
                    id="ed-stage"
                    value={editStage}
                    onChange={(e) => setEditStage(e.target.value as ThesisStage)}
                    className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="ed-title" className="block text-xs font-medium text-[#17211C]">
                  Judul Tugas Akhir / Skripsi
                </label>
                <textarea
                  id="ed-title"
                  rows={2}
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ed-cluster" className="block text-xs font-medium text-[#17211C]">
                    Klaster Analisis
                  </label>
                  <select
                    id="ed-cluster"
                    value={editCluster}
                    onChange={(e) => setEditCluster(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#DDE2DA] bg-white px-3 py-2 text-xs focus:border-[#143628] focus:outline-none"
                  >
                    {ANALYSIS_CLUSTERS.map((c) => (
                      <option key={c.id} value={c.cluster}>{c.cluster}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ed-method" className="block text-xs font-medium text-[#17211C]">
                    Alat Analisis Utama
                  </label>
                  <input
                    id="ed-method"
                    type="text"
                    value={editMethod}
                    onChange={(e) => setEditMethod(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="ed-target" className="block text-xs font-medium text-[#17211C]">
                  Target Mingguan Berikutnya
                </label>
                <input
                  id="ed-target"
                  type="text"
                  value={editTarget}
                  onChange={(e) => setEditTarget(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#DDE2DA] px-3 py-2 text-sm focus:border-[#143628] focus:outline-none"
                />
              </div>
              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2 border-t border-[#EEF1EC]">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="rounded-md border border-[#C5CEC2] bg-white px-4 py-2 text-xs font-medium text-[#17211C] hover:bg-[#EFF2ED]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="rounded-md bg-[#143628] px-5 py-2 text-xs font-semibold text-white hover:bg-[#1D4A37] disabled:opacity-60"
                >
                  {editSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
