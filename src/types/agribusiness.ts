export type Concentration = 'Agribisnis' | 'Ekonomi Pertanian';

export type ThesisStage =
  | 'Proposal'
  | 'Turun Lapang'
  | 'Olah Data'
  | 'Draft Bab IV-V'
  | 'Siap Sidang'
  | 'Pascasidang';

export type ReadinessVerdict =
  | 'Layak Seminar / Sidang'
  | 'Revisi Minor'
  | 'Revisi Mayor'
  | 'Belum Layak / Rombak';

export type WeeklyLogStatus = 'On Track' | 'Perlu Perhatian' | 'Terlambat';

export type DefenseLevel =
  | 'Konsep Dasar'
  | 'Celah Metodologi'
  | 'Verifikasi Lapangan';

export type DefenseVerdict =
  | 'Sangat Siap'
  | 'Siap dengan Catatan'
  | 'Perlu Latihan Ulang';

export type ReviewMode = 'Reviewer #2' | 'Developmental Editor';

export type RiskLevel = 'Rendah' | 'Sedang' | 'Tinggi';

export type UserRole = 'admin' | 'student';

export type DefenseAccessStatus = 'none' | 'pending' | 'approved' | 'rejected';

export type AppView =
  | 'overview'
  | 'auditor'
  | 'defense'
  | 'manuscript'
  | 'sparring'
  | 'forensics'
  | 'curriculum'
  | 'files'
  | 'announcements'
  | 'adminAccess';

export const ANALYSIS_SOFTWARE_OPTIONS = [
  'Excel / Manual',
  'SPSS',
  'Stata',
  'R / RStudio',
  'Python',
  'SmartPLS (SEM-PLS)',
  'AMOS / LISREL (CB-SEM)',
  'EViews',
  'Frontier 4.1 / DEAP',
  'NVivo / ATLAS.ti',
  'Lainnya',
] as const;

export type AnalysisSoftware = (typeof ANALYSIS_SOFTWARE_OPTIONS)[number];

export interface RubricDimensionDef {
  id: string;
  label: string;
  weight: number;
  excellent: string;
  good: string;
  major: string;
  unready: string;
}

export interface AnalysisClusterDef {
  id: string;
  cluster: string;
  standardTools: string;
  redFlags: string[];
  verificationStandard: string;
}

export interface StudentRecord {
  id: string;
  ownerId: string;
  nim: string;
  name: string;
  concentration: Concentration;
  stage: ThesisStage;
  thesisTitle: string;
  analysisCluster: string;
  researchMethod: string;
  progressPercent: number;
  readinessScore: number;
  readinessStatus: ReadinessVerdict;
  lastCheckInDate: string;
  nextTarget: string;
  daysSinceCheckIn: number;
  studentUid?: string;
  studentEmail?: string;
  registeredBy?: 'admin' | 'student';
  latestSubmissionName?: string;
  latestSubmissionAt?: string;
  defenseAccessStatus?: DefenseAccessStatus;
  defenseRequestNote?: string;
  defenseEvidenceName?: string;
  defenseEvidenceType?: string;
  defenseEvidenceSize?: number;
  defenseEvidenceText?: string;
  defenseEvidenceUrl?: string;
  defenseRequestedAtIso?: string;
  defenseReviewedAtIso?: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface WeeklyLogRecord {
  id: string;
  ownerId: string;
  studentId: string;
  weekNumber: number;
  logDate: string;
  milestone: string;
  progressDelta: number;
  blocker: string;
  advisorNote: string;
  status: WeeklyLogStatus;
  createdAtIso: string;
}

export interface AlignmentRow {
  objective: string;
  variables: string;
  methodInDraft: string;
  assessment: 'Selaras' | 'Perlu Penyesuaian' | 'Mismatch';
  recommendation: string;
}

export interface ThesisAuditRecord {
  id: string;
  ownerId: string;
  studentId: string;
  stageLabel: string;
  totalScore: number;
  verdict: ReadinessVerdict;
  dimensionScores: Record<string, number>;
  summary: string;
  alignmentMatrix: AlignmentRow[];
  majorRevisions: string[];
  minorRevisions: string[];
  socraticQuestions: string[];
  studentFeedbackDraft: string;
  createdAtIso: string;
}

export interface DefenseQuestion {
  id: string;
  level: DefenseLevel;
  question: string;
  focusArea: string;
  probeHint: string;
}

export interface DefenseSessionRecord {
  id: string;
  ownerId: string;
  studentId: string;
  level: DefenseLevel;
  question: string;
  studentAnswer: string;
  aiScore: number;
  aiFeedback: string;
  strengths: string[];
  gaps: string[];
  readinessVerdict: DefenseVerdict;
  createdAtIso: string;
}

export interface ManuscriptReviewRecord {
  id: string;
  ownerId: string;
  title: string;
  targetJournal: string;
  mode: ReviewMode;
  decision: string;
  rejectionProbability: string;
  majorComments: string[];
  minorComments: string[];
  journalMatches: { name: string; index: string; reason: string }[];
  journalLookupSummary?: string;
  journalCitedUrls?: { url: string; title?: string }[];
  reportMarkdown: string;
  createdAtIso: string;
}

export interface SparringMessage {
  role: 'user' | 'professor';
  content: string;
  timestamp: string;
}

export interface SparringSessionRecord {
  id: string;
  ownerId: string;
  topic: string;
  lens: string;
  userThesis: string;
  professorResponse: string;
  createdAtIso: string;
}

export interface ForensicAnomaly {
  respondentId: string;
  variable: string;
  recordedValue: string;
  category: 'Statistik' | 'Agronomi' | 'Ekonomi' | 'Etika / PII';
  severity: 'Tinggi' | 'Sedang' | 'Rendah';
  reason: string;
}

export interface BenfordPoint {
  digit: string;
  observedPct: number;
  expectedPct: number;
  count: number;
}

export interface ForensicReportResult {
  datasetLabel: string;
  commodity: string;
  rowCount: number;
  headers: string[];
  piiColumns: string[];
  anomalies: ForensicAnomaly[];
  benfordDistribution: BenfordPoint[];
  benfordMad: number;
  straightLiningCount: number;
  duplicateRowCount: number;
  cvMetrics: { column: string; mean: number; stdDev: number; cv: number; flag: string }[];
  riskLevel: RiskLevel;
  verificationQuestions: string[];
  summary: string;
  anonymizedCsv: string;
}

export interface SavedForensicRecord {
  id: string;
  ownerId: string;
  datasetLabel: string;
  commodity: string;
  rowCount: number;
  riskLevel: RiskLevel;
  anomalyCount: number;
  summary: string;
  createdAtIso: string;
}

export interface TridharmaOutput {
  policyBrief: string;
  extensionGuide: string;
  teachingCase: string;
}

export interface ExtractedDocumentResult {
  fileName: string;
  fileSize: number;
  fileType: string;
  charCount: number;
  truncated: boolean;
  text: string;
}

export interface AppAdminConfig {
  primaryAdminEmail: string;
  backupAdminEmails: string[];
  updatedAtIso?: string;
  updatedBy?: string;
}

export interface StudentSubmissionRecord {
  id: string;
  ownerId: string;
  studentId: string;
  studentUid: string;
  studentEmail: string;
  studentName: string;
  nim: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  stageLabel: string;
  notes: string;
  extractedText: string;
  createdAtIso: string;
}

export interface PublishedAuditRecord {
  id: string;
  ownerId: string;
  studentId: string;
  studentUid: string;
  studentEmail: string;
  studentName: string;
  nim: string;
  stageLabel: string;
  totalScore: number;
  verdict: ReadinessVerdict;
  dimensionScores: Record<string, number>;
  summary: string;
  alignmentMatrix: AlignmentRow[];
  majorRevisions: string[];
  minorRevisions: string[];
  socraticQuestions: string[];
  feedbackSheetText: string;
  sentByEmail: string;
  createdAtIso: string;
}

export interface StudentDefenseLogRecord {
  id: string;
  ownerId: string;
  studentId: string;
  studentUid: string;
  studentEmail: string;
  level: DefenseLevel;
  focusArea: string;
  question: string;
  studentAnswer: string;
  selfConfidence: 'Siap' | 'Cukup' | 'Perlu Latihan';
  evidenceFileName?: string;
  evidenceFileType?: string;
  evidenceFileSize?: number;
  evidenceExtractedText?: string;
  evidenceUrl?: string;
  createdAtIso: string;
}

export interface StudentSurveySubmissionRecord {
  id: string;
  ownerId: string;
  studentId: string;
  studentUid: string;
  studentEmail: string;
  studentName: string;
  nim: string;
  datasetLabel: string;
  commodity: string;
  analysisSoftware: string;
  csvFileName: string;
  csvFileSize: number;
  rawCsv: string;
  questionnaireFileName?: string;
  questionnaireFileType?: string;
  questionnaireFileSize?: number;
  questionnaireText?: string;
  notes: string;
  rowCount: number;
  anomalyCount: number;
  riskLevel: RiskLevel;
  createdAtIso: string;
}

export type AnnouncementCategory =
  | 'Umum'
  | 'Jadwal Bimbingan'
  | 'Tenggat Revisi'
  | 'Seminar / Sidang';

export type AnnouncementPriority = 'Normal' | 'Penting' | 'Mendesak';

export type AnnouncementAudience = 'all' | 'student';

export interface AnnouncementRecord {
  id: string;
  ownerId: string;
  title: string;
  body: string;
  category: AnnouncementCategory;
  priority: AnnouncementPriority;
  targetAudience: AnnouncementAudience;
  targetStudentId?: string;
  targetStudentUid?: string;
  targetStudentEmail?: string;
  targetStudentName?: string;
  createdByEmail: string;
  createdAtIso: string;
}

export type AppTheme = 'botani' | 'jurnal' | 'studio';

