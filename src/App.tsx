import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Eye, Loader2, Menu, ShieldCheck } from 'lucide-react';
import { INITIAL_STUDENTS, INITIAL_WEEKLY_LOGS } from './data/knowledgeBase';
import {
  auth,
  signInWithGoogle,
  signOutUser,
  testFirestoreConnection,
} from './lib/firebase';
import {
  deleteAnnouncementCloud,
  deletePublishedAuditCloud,
  deleteStudentDefenseLogCloud,
  deleteStudentSubmissionCloud,
  deleteStudentSurveySubmissionCloud,
  fetchAdminConfigIfAuthorized,
  fetchAdminWorkspace,
  fetchStudentPortalData,
  publishAuditToStudentCloud,
  registerStudentSelfCloud,
  requestDefenseAccessCloud,
  reviewDefenseAccessCloud,
  saveAnnouncementCloud,
  saveAuditCloud,
  saveBackupAdminsCloud,
  saveDefenseSessionCloud,
  saveForensicReportCloud,
  saveManuscriptReviewCloud,
  saveSparringCloud,
  saveStudentDefenseLogCloud,
  saveStudentSubmissionCloud,
  saveStudentSurveySubmissionCloud,
  saveStudentToCloud,
  saveWeeklyLogCloud,
  seedDemoCohortToCloud,
  subscribeAnnouncementsForStudent,
  subscribePublishedAuditsForStudent,
  updateStudentProfileSelfCloud,
  updateStudentProgressCloud,
  type DefenseEvidencePayload,
} from './lib/firestoreRepo';
import type {
  AnnouncementAudience,
  AnnouncementCategory,
  AnnouncementPriority,
  AnnouncementRecord,
  AppAdminConfig,
  AppView,
  Concentration,
  DefenseAccessStatus,
  DefenseLevel,
  DefenseSessionRecord,
  ExtractedDocumentResult,
  ManuscriptReviewRecord,
  PublishedAuditRecord,
  RiskLevel,
  SavedForensicRecord,
  SparringSessionRecord,
  StudentDefenseLogRecord,
  StudentRecord,
  StudentSubmissionRecord,
  StudentSurveySubmissionRecord,
  ThesisAuditRecord,
  ThesisStage,
  UserRole,
  WeeklyLogRecord,
  WeeklyLogStatus,
} from './types/agribusiness';
import { PRIMARY_ADMIN_EMAIL, normalizeEmail } from './utils/adminRoles';
import { clampPercent } from './utils/rubric';
import { filterStudentRecords } from './utils/studentMatch';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { Sidebar } from './components/Sidebar';
import { OverviewView } from './components/OverviewView';
import { ThesisAuditorView } from './components/ThesisAuditorView';
import { DefenseSimulatorView } from './components/DefenseSimulatorView';
import { ManuscriptReviewView } from './components/ManuscriptReviewView';
import { SparringView } from './components/SparringView';
import { ForensicsView } from './components/ForensicsView';
import { CurriculumView } from './components/CurriculumView';
import { FileManagerView } from './components/FileManagerView';
import { AnnouncementsView } from './components/AnnouncementsView';
import { AdminAccessView } from './components/AdminAccessView';
import { StudentDashboardView } from './components/StudentDashboardView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { ThemeSwitcher } from './components/ThemeSwitcher';
import { useAppTheme } from './hooks/useAppTheme';

const VIEW_LABELS: Record<AppView, string> = {
  overview: 'Progres Mingguan',
  auditor: 'Audit Skripsi & AI',
  defense: 'Simulasi Sidang',
  manuscript: 'Review Manuskrip',
  sparring: 'Diskusi Ilmiah',
  forensics: 'Forensik Data',
  curriculum: 'Kurikulum & Hibah',
  announcements: 'Pengumuman',
  files: 'Manajemen Berkas',
  adminAccess: 'Akses Admin',
};

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function AgriProfApp() {
  const { theme, setTheme } = useAppTheme();
  const [activeView, setActiveView] = useState<AppView>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Auth & RBAC
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [roleLoading, setRoleLoading] = useState(false);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [selectedPortal, setSelectedPortal] = useState<'admin' | 'student'>('admin');
  const [adminPreviewStudent, setAdminPreviewStudent] = useState(false);
  const [adminConfig, setAdminConfig] = useState<AppAdminConfig>({
    primaryAdminEmail: PRIMARY_ADMIN_EMAIL,
    backupAdminEmails: [],
  });
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  // Admin workspace state
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [weeklyLogs, setWeeklyLogs] = useState<WeeklyLogRecord[]>([]);
  const [audits, setAudits] = useState<ThesisAuditRecord[]>([]);
  const [defenseSessions, setDefenseSessions] = useState<DefenseSessionRecord[]>([]);
  const [manuscriptReviews, setManuscriptReviews] = useState<ManuscriptReviewRecord[]>([]);
  const [sparringSessions, setSparringSessions] = useState<SparringSessionRecord[]>([]);
  const [forensicReports, setForensicReports] = useState<SavedForensicRecord[]>([]);
  const [studentSubmissions, setStudentSubmissions] = useState<StudentSubmissionRecord[]>([]);
  const [publishedAudits, setPublishedAudits] = useState<PublishedAuditRecord[]>([]);
  const [studentDefenseLogs, setStudentDefenseLogs] = useState<StudentDefenseLogRecord[]>([]);
  const [studentSurveySubmissions, setStudentSurveySubmissions] = useState<
    StudentSurveySubmissionRecord[]
  >([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [incomingAuditDraft, setIncomingAuditDraft] = useState<{
    studentId: string;
    stageLabel: string;
    text: string;
    fileName: string;
  } | null>(null);

  // Student portal state
  const [studentProfile, setStudentProfile] = useState<StudentRecord | null>(null);
  const [mySubmissions, setMySubmissions] = useState<StudentSubmissionRecord[]>([]);
  const [mySurveySubmissions, setMySurveySubmissions] = useState<StudentSurveySubmissionRecord[]>(
    []
  );
  const [myPublishedAudits, setMyPublishedAudits] = useState<PublishedAuditRecord[]>([]);
  const [myDefenseLogs, setMyDefenseLogs] = useState<StudentDefenseLogRecord[]>([]);
  const [myAnnouncements, setMyAnnouncements] = useState<AnnouncementRecord[]>([]);

  // Startup connection check & Auth listener
  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setUserRole(null);
        setAdminPreviewStudent(false);
        setStudentProfile(null);
        setMySubmissions([]);
        setMySurveySubmissions([]);
        setMyPublishedAudits([]);
        setMyDefenseLogs([]);
        setStudents([]);
        setWeeklyLogs([]);
        setAudits([]);
        setDefenseSessions([]);
        setManuscriptReviews([]);
        setSparringSessions([]);
        setForensicReports([]);
        setStudentSubmissions([]);
        setPublishedAudits([]);
        setStudentDefenseLogs([]);
        setStudentSurveySubmissions([]);
        setAnnouncements([]);
        setMyAnnouncements([]);
        setSyncNotice(null);
      }
    });
    return unsub;
  }, []);

  // Resolve RBAC role and load role-specific Firestore data
  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    setRoleLoading(true);
    setAuthError(null);
    setSyncNotice('Memverifikasi hak akses akun...');

    (async () => {
      try {
        const { isAdmin, config } = await fetchAdminConfigIfAuthorized(user.email);
        if (!active) return;
        setAdminConfig(config);

        if (isAdmin) {
          setUserRole('admin');
          setSyncNotice('Memuat ruang kerja admin...');
          const data = await fetchAdminWorkspace(user.uid);
          if (!active) return;
          if (data.students.length === 0 && data.weeklyLogs.length === 0) {
            setStudents(INITIAL_STUDENTS.map((s) => ({ ...s, ownerId: user.uid })));
            setWeeklyLogs(INITIAL_WEEKLY_LOGS.map((l) => ({ ...l, ownerId: user.uid })));
            setSelectedStudentId(INITIAL_STUDENTS[0]?.id ?? '');
          } else {
            setStudents(data.students);
            setWeeklyLogs(data.weeklyLogs);
            setSelectedStudentId(data.students[0]?.id ?? '');
          }
          setAudits(data.audits);
          setDefenseSessions(data.defenseSessions);
          setManuscriptReviews(data.manuscriptReviews);
          setSparringSessions(data.sparringSessions);
          setForensicReports(data.forensicReports);
          setStudentSubmissions(data.studentSubmissions);
          setPublishedAudits(data.publishedAudits);
          setStudentDefenseLogs(data.studentDefenseLogs);
          setStudentSurveySubmissions(data.studentSurveySubmissions);
          setAnnouncements(data.announcements);
          setSyncNotice(null);
        } else {
          setUserRole('student');
          setSyncNotice('Memuat portal mahasiswa...');
          const portalData = await fetchStudentPortalData(user.uid, user.email);
          if (!active) return;
          setStudentProfile(portalData.studentProfile);
          setMySubmissions(portalData.submissions);
          setMySurveySubmissions(portalData.surveySubmissions);
          setMyPublishedAudits(portalData.publishedAudits);
          setMyDefenseLogs(portalData.defenseLogs);
          setSyncNotice(null);
        }
      } catch (err) {
        if (!active) return;
        console.error('Role/workspace loading error:', err);
        setSyncNotice('Gagal memuat sebagian data dari cloud. Silakan coba muat ulang.');
      } finally {
        if (active) setRoleLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [authReady, user]);

  // Real-time listener for student published evaluations so notifications trigger live
  useEffect(() => {
    if (!user || userRole !== 'student') return;
    const unsubAudits = subscribePublishedAuditsForStudent(
      user.uid,
      user.email,
      (auditsList) => {
        setMyPublishedAudits(auditsList);
      }
    );
    const unsubAnnouncements = subscribeAnnouncementsForStudent(
      user.uid,
      user.email,
      (items) => {
        setMyAnnouncements(items);
      }
    );
    return () => {
      unsubAudits();
      unsubAnnouncements();
    };
  }, [user, userRole]);

  const overdueCount = useMemo(
    () => students.filter((s) => s.daysSinceCheckIn > 14).length,
    [students]
  );

  const pendingDefenseCount = useMemo(
    () => students.filter((s) => s.defenseAccessStatus === 'pending').length,
    [students]
  );

  const totalFilesCount = useMemo(
    () =>
      studentSubmissions.length +
      studentSurveySubmissions.length +
      publishedAudits.length +
      studentDefenseLogs.length,
    [
      studentSubmissions.length,
      studentSurveySubmissions.length,
      publishedAudits.length,
      studentDefenseLogs.length,
    ]
  );

  const previewTargetStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) ?? students[0] ?? null,
    [students, selectedStudentId]
  );

  async function handleSignIn(portal?: 'admin' | 'student') {
    if (portal) setSelectedPortal(portal);
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? `Login dibatalkan atau gagal: ${err.message}`
          : 'Gagal masuk dengan akun Google.'
      );
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    await signOutUser();
  }

  async function handleSeedCloud() {
    if (!user || userRole !== 'admin') return;
    setSyncNotice('Memuat 6 mahasiswa contoh ke database cloud...');
    await seedDemoCohortToCloud(user.uid, INITIAL_STUDENTS);
    setStudents(INITIAL_STUDENTS.map((s) => ({ ...s, ownerId: user.uid })));
    setSelectedStudentId(INITIAL_STUDENTS[0].id);
    setSyncNotice(null);
  }

  async function handleSaveBackupAdmins(nextEmails: string[]) {
    if (!user || userRole !== 'admin') return;
    const saved = await saveBackupAdminsCloud(user.email ?? '', nextEmails);
    setAdminConfig(saved);
  }

  async function handleAddStudent(
    input: Omit<StudentRecord, 'id' | 'ownerId' | 'createdAtIso' | 'updatedAtIso'>
  ) {
    if (!user || userRole !== 'admin') return;
    const now = new Date().toISOString();
    const record: StudentRecord = {
      ...input,
      id: makeId('std'),
      ownerId: user.uid,
      registeredBy: 'admin',
      defenseAccessStatus: 'none',
      createdAtIso: now,
      updatedAtIso: now,
    };
    setStudents((prev) => [record, ...prev]);
    setSelectedStudentId(record.id);
    await saveStudentToCloud(user.uid, record);
  }

  async function handleLogProgress(
    studentId: string,
    payload: {
      weekNumber: number;
      milestone: string;
      progressDelta: number;
      newStage: ThesisStage;
      blocker: string;
      advisorNote: string;
      nextTarget: string;
      status: WeeklyLogStatus;
    }
  ) {
    if (!user || userRole !== 'admin') return;
    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    const logRecord: WeeklyLogRecord = {
      id: makeId('log'),
      ownerId: user.uid,
      studentId,
      weekNumber: payload.weekNumber,
      logDate: today,
      milestone: payload.milestone,
      progressDelta: payload.progressDelta,
      blocker: payload.blocker,
      advisorNote: payload.advisorNote,
      status: payload.status,
      createdAtIso: now,
    };
    setWeeklyLogs((prev) => [logRecord, ...prev]);

    const target = students.find((s) => s.id === studentId);
    if (target) {
      const updatedPatch = {
        stage: payload.newStage,
        progressPercent: clampPercent(target.progressPercent + payload.progressDelta),
        readinessScore: target.readinessScore,
        readinessStatus: target.readinessStatus,
        lastCheckInDate: today,
        nextTarget: payload.nextTarget || target.nextTarget,
        daysSinceCheckIn: 0,
      };
      setStudents((prev) =>
        prev.map((s) => (s.id === studentId ? { ...s, ...updatedPatch, updatedAtIso: now } : s))
      );
      await updateStudentProgressCloud(studentId, updatedPatch, target, user.uid);
      await saveWeeklyLogCloud(user.uid, logRecord);
    }
  }

  async function handleSaveAudit(
    input: Omit<ThesisAuditRecord, 'id' | 'ownerId' | 'createdAtIso'>
  ) {
    if (!user || userRole !== 'admin') return;
    const now = new Date().toISOString();
    const auditRecord: ThesisAuditRecord = {
      ...input,
      id: makeId('aud'),
      ownerId: user.uid,
      createdAtIso: now,
    };
    setAudits((prev) => [auditRecord, ...prev]);

    const target = students.find((s) => s.id === input.studentId);
    if (target) {
      const patch = {
        stage: target.stage,
        progressPercent: target.progressPercent,
        readinessScore: input.totalScore,
        readinessStatus: input.verdict,
        lastCheckInDate: now.slice(0, 10),
        nextTarget: input.majorRevisions[0]?.slice(0, 200) || target.nextTarget,
        daysSinceCheckIn: 0,
      };
      setStudents((prev) =>
        prev.map((s) => (s.id === target.id ? { ...s, ...patch, updatedAtIso: now } : s))
      );
      await saveAuditCloud(user.uid, auditRecord);
      await updateStudentProgressCloud(target.id, patch, target, user.uid);
    }
  }

  async function handleSendAuditToStudent(
    input: Omit<PublishedAuditRecord, 'id' | 'ownerId' | 'sentByEmail' | 'createdAtIso'>
  ) {
    if (!user || userRole !== 'admin') return;
    const now = new Date().toISOString();
    const record: PublishedAuditRecord = {
      ...input,
      id: makeId('pub'),
      ownerId: user.uid,
      sentByEmail: normalizeEmail(user.email),
      createdAtIso: now,
    };
    await publishAuditToStudentCloud(record);
    setPublishedAudits((prev) => [record, ...prev]);
  }

  async function handleSaveDefenseSession(
    input: Omit<DefenseSessionRecord, 'id' | 'ownerId' | 'createdAtIso'>
  ) {
    if (!user || userRole !== 'admin') return;
    const now = new Date().toISOString();
    const record: DefenseSessionRecord = {
      ...input,
      id: makeId('def'),
      ownerId: user.uid,
      createdAtIso: now,
    };
    setDefenseSessions((prev) => [record, ...prev]);
    await saveDefenseSessionCloud(user.uid, record);
  }

  async function handleAdminReviewDefenseAccess(
    studentId: string,
    status: Extract<DefenseAccessStatus, 'approved' | 'rejected'>
  ) {
    if (!user || userRole !== 'admin') return;
    const now = new Date().toISOString();
    const target = students.find((s) => s.id === studentId);
    await reviewDefenseAccessCloud(studentId, status, target, user.uid);
    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId
          ? {
              ...s,
              defenseAccessStatus: status,
              defenseReviewedAtIso: now,
              updatedAtIso: now,
            }
          : s
      )
    );
  }

  async function handleSaveManuscriptReview(
    input: Omit<ManuscriptReviewRecord, 'id' | 'ownerId' | 'createdAtIso'>
  ) {
    if (!user || userRole !== 'admin') return;
    const now = new Date().toISOString();
    const record: ManuscriptReviewRecord = {
      ...input,
      id: makeId('rev'),
      ownerId: user.uid,
      createdAtIso: now,
    };
    setManuscriptReviews((prev) => [record, ...prev]);
    await saveManuscriptReviewCloud(user.uid, record);
  }

  async function handleSaveSparring(
    input: Omit<SparringSessionRecord, 'id' | 'ownerId' | 'createdAtIso'>
  ) {
    if (!user || userRole !== 'admin') return;
    const now = new Date().toISOString();
    const record: SparringSessionRecord = {
      ...input,
      id: makeId('spr'),
      ownerId: user.uid,
      createdAtIso: now,
    };
    setSparringSessions((prev) => [record, ...prev]);
    await saveSparringCloud(user.uid, record);
  }

  async function handleSaveForensic(
    input: Omit<SavedForensicRecord, 'id' | 'ownerId' | 'createdAtIso'>
  ) {
    if (!user || userRole !== 'admin') return;
    const now = new Date().toISOString();
    const record: SavedForensicRecord = {
      ...input,
      id: makeId('for'),
      ownerId: user.uid,
      createdAtIso: now,
    };
    setForensicReports((prev) => [record, ...prev]);
    await saveForensicReportCloud(user.uid, record);
  }

  // File Manager delete handlers (Admin only)
  async function handleDeleteSubmission(id: string) {
    if (!user || userRole !== 'admin') return;
    await deleteStudentSubmissionCloud(id);
    setStudentSubmissions((prev) => prev.filter((item) => item.id !== id));
  }

  async function handleDeleteSurveySubmission(id: string) {
    if (!user || userRole !== 'admin') return;
    await deleteStudentSurveySubmissionCloud(id);
    setStudentSurveySubmissions((prev) => prev.filter((item) => item.id !== id));
  }

  async function handleDeletePublishedAudit(id: string) {
    if (!user || userRole !== 'admin') return;
    await deletePublishedAuditCloud(id);
    setPublishedAudits((prev) => prev.filter((item) => item.id !== id));
  }

  async function handleDeleteStudentDefenseLog(id: string) {
    if (!user || userRole !== 'admin') return;
    await deleteStudentDefenseLogCloud(id);
    setStudentDefenseLogs((prev) => prev.filter((item) => item.id !== id));
  }

  async function handleCreateAnnouncement(payload: {
    title: string;
    body: string;
    category: AnnouncementCategory;
    priority: AnnouncementPriority;
    targetAudience: AnnouncementAudience;
    targetStudentId?: string;
    targetStudentUid?: string;
    targetStudentEmail?: string;
    targetStudentName?: string;
  }) {
    if (!user || userRole !== 'admin') return;
    const now = new Date().toISOString();
    const record: AnnouncementRecord = {
      id: makeId('ann'),
      ownerId: user.uid,
      title: payload.title,
      body: payload.body,
      category: payload.category,
      priority: payload.priority,
      targetAudience: payload.targetAudience,
      targetStudentId: payload.targetStudentId,
      targetStudentUid: payload.targetStudentUid,
      targetStudentEmail: payload.targetStudentEmail,
      targetStudentName: payload.targetStudentName,
      createdByEmail: normalizeEmail(user.email),
      createdAtIso: now,
    };
    await saveAnnouncementCloud(record);
    setAnnouncements((prev) => [record, ...prev]);
  }

  async function handleDeleteAnnouncement(id: string) {
    if (!user || userRole !== 'admin') return;
    await deleteAnnouncementCloud(id);
    setAnnouncements((prev) => prev.filter((item) => item.id !== id));
  }

  function handleOpenSubmissionInAudit(submission: StudentSubmissionRecord) {
    const matchedStudent = students.find(
      (s) => s.id === submission.studentId || s.nim === submission.nim
    );
    const targetId = matchedStudent?.id ?? students[0]?.id ?? '';
    setIncomingAuditDraft({
      studentId: targetId,
      stageLabel: submission.stageLabel,
      text: submission.extractedText,
      fileName: submission.fileName,
    });
    if (targetId) setSelectedStudentId(targetId);
    setActiveView('auditor');
  }

  // Student Portal Handlers (ZERO AI)
  async function handleStudentSelfRegister(payload: {
    nim: string;
    name: string;
    concentration: Concentration;
    stage: ThesisStage;
    thesisTitle: string;
    analysisCluster: string;
    researchMethod: string;
    nextTarget: string;
  }) {
    if (!user) return;
    const now = new Date().toISOString();
    const record: StudentRecord = {
      id: makeId('std'),
      ownerId: user.uid,
      studentUid: user.uid,
      studentEmail: normalizeEmail(user.email),
      registeredBy: 'student',
      nim: payload.nim,
      name: payload.name,
      concentration: payload.concentration,
      stage: payload.stage,
      thesisTitle: payload.thesisTitle,
      analysisCluster: payload.analysisCluster,
      researchMethod: payload.researchMethod,
      progressPercent: payload.stage === 'Proposal' ? 15 : 40,
      readinessScore: 0,
      readinessStatus: 'Revisi Mayor',
      lastCheckInDate: now.slice(0, 10),
      nextTarget: payload.nextTarget,
      daysSinceCheckIn: 0,
      defenseAccessStatus: 'none',
      createdAtIso: now,
      updatedAtIso: now,
    };
    await registerStudentSelfCloud(record);
    setStudentProfile(record);
  }

  async function handleStudentUpdateProfile(payload: {
    nim: string;
    name: string;
    concentration: Concentration;
    stage: ThesisStage;
    thesisTitle: string;
    analysisCluster: string;
    researchMethod: string;
    nextTarget: string;
  }) {
    if (!user || !studentProfile) return;
    if (userRole === 'admin' && adminPreviewStudent) {
      throw new Error('Perubahan profil dinonaktifkan pada mode pratinjau admin.');
    }
    const now = new Date().toISOString();
    await updateStudentProfileSelfCloud(studentProfile.id, payload);
    setStudentProfile((prev) => (prev ? { ...prev, ...payload, updatedAtIso: now } : prev));
  }

  async function handleStudentRequestDefenseAccess(
    note: string,
    evidence?: DefenseEvidencePayload
  ) {
    if (!user || !studentProfile) return;
    if (userRole === 'admin' && adminPreviewStudent) {
      throw new Error('Pengajuan akses dinonaktifkan pada mode pratinjau admin.');
    }
    const now = new Date().toISOString();
    await requestDefenseAccessCloud(studentProfile.id, note, evidence);
    setStudentProfile((prev) =>
      prev
        ? {
            ...prev,
            defenseAccessStatus: 'pending',
            defenseRequestNote: note,
            defenseEvidenceName: evidence?.fileName,
            defenseEvidenceType: evidence?.fileType,
            defenseEvidenceSize: evidence?.fileSize,
            defenseEvidenceText: evidence?.extractedText,
            defenseEvidenceUrl: evidence?.url,
            defenseRequestedAtIso: now,
            updatedAtIso: now,
          }
        : prev
    );
  }

  async function handleStudentUploadSubmission(payload: {
    stageLabel: string;
    notes: string;
    doc: ExtractedDocumentResult;
  }) {
    if (!user || !studentProfile) return;
    const now = new Date().toISOString();
    const record: StudentSubmissionRecord = {
      id: makeId('sub'),
      ownerId: user.uid,
      studentId: studentProfile.id,
      studentUid: user.uid,
      studentEmail: normalizeEmail(user.email),
      studentName: studentProfile.name,
      nim: studentProfile.nim,
      fileName: payload.doc.fileName,
      fileType: payload.doc.fileType,
      fileSize: payload.doc.fileSize,
      stageLabel: payload.stageLabel,
      notes: payload.notes,
      extractedText: payload.doc.text,
      createdAtIso: now,
    };
    await saveStudentSubmissionCloud(record);
    setMySubmissions((prev) => [record, ...prev]);
    setStudentProfile((prev) =>
      prev
        ? {
            ...prev,
            stage: payload.stageLabel as ThesisStage,
            latestSubmissionName: payload.doc.fileName,
            latestSubmissionAt: now,
            daysSinceCheckIn: 0,
          }
        : prev
    );
  }

  async function handleStudentUploadSurveySubmission(payload: {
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
  }) {
    if (!user || !studentProfile) return;
    const now = new Date().toISOString();
    const record: StudentSurveySubmissionRecord = {
      id: makeId('srv'),
      ownerId: user.uid,
      studentId: studentProfile.id,
      studentUid: user.uid,
      studentEmail: normalizeEmail(user.email),
      studentName: studentProfile.name,
      nim: studentProfile.nim,
      datasetLabel: payload.datasetLabel,
      commodity: payload.commodity,
      analysisSoftware: payload.analysisSoftware,
      csvFileName: payload.csvFileName,
      csvFileSize: payload.csvFileSize,
      rawCsv: payload.rawCsv,
      questionnaireFileName: payload.questionnaireDoc?.fileName,
      questionnaireFileType: payload.questionnaireDoc?.fileType,
      questionnaireFileSize: payload.questionnaireDoc?.fileSize,
      questionnaireText: payload.questionnaireDoc?.text,
      notes: payload.notes,
      rowCount: payload.rowCount,
      anomalyCount: payload.anomalyCount,
      riskLevel: payload.riskLevel,
      createdAtIso: now,
    };
    await saveStudentSurveySubmissionCloud(record);
    setMySurveySubmissions((prev) => [record, ...prev]);
  }

  async function handleStudentSaveDefenseLog(payload: {
    level: DefenseLevel;
    focusArea: string;
    question: string;
    studentAnswer: string;
    selfConfidence: 'Siap' | 'Cukup' | 'Perlu Latihan';
    evidence?: DefenseEvidencePayload;
  }) {
    if (!user || !studentProfile) return;
    const now = new Date().toISOString();
    const record: StudentDefenseLogRecord = {
      id: makeId('sdl'),
      ownerId: user.uid,
      studentId: studentProfile.id,
      studentUid: user.uid,
      studentEmail: normalizeEmail(user.email),
      level: payload.level,
      focusArea: payload.focusArea,
      question: payload.question,
      studentAnswer: payload.studentAnswer,
      selfConfidence: payload.selfConfidence,
      evidenceFileName: payload.evidence?.fileName,
      evidenceFileType: payload.evidence?.fileType,
      evidenceFileSize: payload.evidence?.fileSize,
      evidenceExtractedText: payload.evidence?.extractedText,
      evidenceUrl: payload.evidence?.url,
      createdAtIso: now,
    };
    await saveStudentDefenseLogCloud(record);
    setMyDefenseLogs((prev) => [record, ...prev]);
  }

  // Loading state while Firebase Auth initializes
  if (!authReady || (user && roleLoading)) {
    return (
      <>
        <OfflineIndicator />
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#F6F7F4] text-[#17211C] gap-3 p-6">
          <Loader2 className="h-6 w-6 animate-spin text-[#143628]" />
          <p className="text-xs font-medium text-[#4D5B53]">
            {!authReady ? 'Memuat autentikasi...' : 'Memverifikasi hak akses akun...'}
          </p>
        </div>
      </>
    );
  }

  // Strict Gate: Unauthenticated users always see the AuthGate
  if (!user) {
    return (
      <>
        <OfflineIndicator />
        <AuthGate
          user={null}
          authBusy={authBusy}
          errorMessage={authError}
          selectedPortal={selectedPortal}
          onSelectPortal={setSelectedPortal}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          theme={theme}
          onSelectTheme={setTheme}
        />
      </>
    );
  }

  // If a non-admin signed in while selecting the Admin portal, show clear denial with switch option
  if (userRole === 'student' && selectedPortal === 'admin') {
    return (
      <>
        <OfflineIndicator />
        <AuthGate
          user={user}
          authBusy={authBusy}
          errorMessage={authError}
          selectedPortal={selectedPortal}
          onSelectPortal={setSelectedPortal}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          deniedAdminEmail={normalizeEmail(user.email)}
          theme={theme}
          onSelectTheme={setTheme}
        />
      </>
    );
  }

  // Dedicated Student Portal (ZERO AI) — also available as strictly isolated preview for Admin
  if (userRole === 'student' || adminPreviewStudent) {
    const isAdminPreview = userRole === 'admin' && adminPreviewStudent;
    return (
      <>
        <OfflineIndicator />
        <div className="min-h-screen flex flex-col bg-[#F6F7F4]">
          {isAdminPreview && (
            <div className="bg-[#143628] text-white px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-2 min-w-0">
                <Eye className="h-4 w-4 shrink-0" />
                <span className="truncate">
                  Pratinjau Portal Mahasiswa: {previewTargetStudent?.name ?? 'Belum dipilih'}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setAdminPreviewStudent(false)}
                className="inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-1 text-xs font-semibold text-[#143628] hover:bg-[#EAF1EC] whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Kembali ke Konsol Admin</span>
              </button>
            </div>
          )}
          <div className="flex-1">
            <StudentDashboardView
              user={user}
              studentProfile={isAdminPreview ? previewTargetStudent : studentProfile}
              submissions={
                isAdminPreview
                  ? filterStudentRecords(studentSubmissions, previewTargetStudent)
                  : mySubmissions
              }
              surveySubmissions={
                isAdminPreview
                  ? filterStudentRecords(studentSurveySubmissions, previewTargetStudent)
                  : mySurveySubmissions
              }
              publishedAudits={
                isAdminPreview
                  ? filterStudentRecords(publishedAudits, previewTargetStudent)
                  : myPublishedAudits
              }
              defenseLogs={
                isAdminPreview
                  ? filterStudentRecords(studentDefenseLogs, previewTargetStudent)
                  : myDefenseLogs
              }
              announcements={
                isAdminPreview
                  ? announcements.filter(
                      (a) =>
                        a.targetAudience === 'all' ||
                        (previewTargetStudent && a.targetStudentId === previewTargetStudent.id) ||
                        (previewTargetStudent?.studentEmail &&
                          a.targetStudentEmail === normalizeEmail(previewTargetStudent.studentEmail))
                    )
                  : myAnnouncements
              }
              theme={theme}
              onSelectTheme={setTheme}
              onRegisterStudent={handleStudentSelfRegister}
              onUpdateProfile={handleStudentUpdateProfile}
              onRequestDefenseAccess={handleStudentRequestDefenseAccess}
              onUploadSubmission={handleStudentUploadSubmission}
              onUploadSurveySubmission={handleStudentUploadSurveySubmission}
              onSaveDefenseLog={handleStudentSaveDefenseLog}
              onSignOut={handleSignOut}
            />
          </div>
        </div>
      </>
    );
  }

  // Full Admin Console (locked to primary admin + backup admin emails)
  const isJurnal = theme === 'jurnal';
  const isStudio = theme === 'studio';

  return (
    <>
      <OfflineIndicator />
      <div
        className={`min-h-screen bg-[#F6F7F4] text-[#17211C] ${
          isJurnal ? 'flex flex-col' : 'flex'
        }`}
      >
        <Sidebar
          activeView={activeView}
          onSelectView={setActiveView}
          overdueCount={overdueCount}
          pendingDefenseCount={pendingDefenseCount}
          totalFilesCount={totalFilesCount}
          announcementCount={announcements.length}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onOpenMobile={() => setMobileMenuOpen(true)}
          user={user}
          authBusy={authBusy}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          theme={theme}
          onSelectTheme={setTheme}
          onOpenStudentPreview={() => setAdminPreviewStudent(true)}
        />

        <div className="flex-1 min-w-0 flex flex-col">
          {!isJurnal && (
            <header className="sticky top-0 z-30 flex items-center justify-between gap-2 sm:gap-4 border-b border-[#DDE2DA] bg-[#F6F7F4]/95 backdrop-blur-xs px-3 sm:px-8 h-14">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Buka menu navigasi"
                  className="lg:hidden rounded-md p-1.5 text-[#17211C] hover:bg-[#E8ECE6] shrink-0"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div className="flex items-center gap-1.5 sm:gap-2 text-xs text-[#6C7A72] min-w-0">
                  <span className="font-medium text-[#17211C] whitespace-nowrap hidden sm:inline">
                    AgriProf Co-Pilot
                  </span>
                  <span aria-hidden="true" className="text-[#CBD3C9] hidden sm:inline">/</span>
                  <span className="font-medium sm:font-normal text-[#17211C] sm:text-[#6C7A72] truncate">
                    {VIEW_LABELS[activeView]}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <ThemeSwitcher theme={theme} onSelectTheme={setTheme} variant="light" />
                <PWAInstallButton variant="light" />
                <button
                  type="button"
                  onClick={() => setAdminPreviewStudent(true)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#C5CEC2] bg-white px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[#17211C] hover:bg-[#EFF2ED] whitespace-nowrap"
                >
                  <Eye className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">Portal Mahasiswa</span>
                </button>
                <div className="hidden lg:block text-xs text-[#6C7A72] whitespace-nowrap">
                  Konsol Admin Dosen
                </div>
              </div>
            </header>
          )}

          {syncNotice && (
            <div className="border-b border-[#DDE2DA] bg-[#EFF2ED] px-4 sm:px-8 py-2 text-xs text-[#4D5B53]">
              {syncNotice}
            </div>
          )}

          <main
            className={`flex-1 w-full mx-auto px-4 sm:px-8 py-6 sm:py-9 ${
              isStudio
                ? 'max-w-[1440px] pb-24 lg:pb-12'
                : isJurnal
                  ? 'max-w-[1160px]'
                  : 'max-w-[1280px]'
            }`}
          >
            {activeView === 'overview' && (
              <OverviewView
                students={students}
                weeklyLogs={weeklyLogs}
                onAddStudent={handleAddStudent}
                onLogProgress={handleLogProgress}
                onSelectForAudit={(id) => {
                  setSelectedStudentId(id);
                  setActiveView('auditor');
                }}
                onSelectForDefense={(id) => {
                  setSelectedStudentId(id);
                  setActiveView('defense');
                }}
                isSignedIn={Boolean(user)}
                onSeedCloud={handleSeedCloud}
              />
            )}

            {activeView === 'auditor' && (
              <ThesisAuditorView
                students={students}
                selectedStudentId={selectedStudentId}
                onSelectStudent={setSelectedStudentId}
                audits={audits}
                studentSubmissions={studentSubmissions}
                onSaveAudit={handleSaveAudit}
                onSendToStudent={handleSendAuditToStudent}
                incomingDraft={incomingAuditDraft}
                onClearIncomingDraft={() => setIncomingAuditDraft(null)}
              />
            )}

            {activeView === 'defense' && (
              <DefenseSimulatorView
                students={students}
                selectedStudentId={selectedStudentId}
                onSelectStudent={setSelectedStudentId}
                sessions={defenseSessions}
                studentSubmissions={studentSubmissions}
                studentDefenseLogs={studentDefenseLogs}
                onSaveSession={handleSaveDefenseSession}
                onReviewDefenseAccess={handleAdminReviewDefenseAccess}
              />
            )}

            {activeView === 'manuscript' && (
              <ManuscriptReviewView
                reviews={manuscriptReviews}
                onSaveReview={handleSaveManuscriptReview}
              />
            )}

            {activeView === 'sparring' && (
              <SparringView
                sessions={sparringSessions}
                onSaveSession={handleSaveSparring}
              />
            )}

            {activeView === 'forensics' && (
              <ForensicsView
                reports={forensicReports}
                studentSurveySubmissions={studentSurveySubmissions}
                onSaveReport={handleSaveForensic}
              />
            )}

            {activeView === 'curriculum' && <CurriculumView />}

            {activeView === 'announcements' && (
              <AnnouncementsView
                students={students}
                announcements={announcements}
                onCreateAnnouncement={handleCreateAnnouncement}
                onDeleteAnnouncement={handleDeleteAnnouncement}
              />
            )}

            {activeView === 'files' && (
              <FileManagerView
                students={students}
                submissions={studentSubmissions}
                surveySubmissions={studentSurveySubmissions}
                publishedAudits={publishedAudits}
                defenseLogs={studentDefenseLogs}
                onDeleteSubmission={handleDeleteSubmission}
                onDeleteSurveySubmission={handleDeleteSurveySubmission}
                onDeletePublishedAudit={handleDeletePublishedAudit}
                onDeleteDefenseLog={handleDeleteStudentDefenseLog}
                onOpenSubmissionInAudit={handleOpenSubmissionInAudit}
              />
            )}

            {activeView === 'adminAccess' && (
              <AdminAccessView
                adminConfig={adminConfig}
                currentAdminEmail={normalizeEmail(user.email)}
                submissions={studentSubmissions}
                onSaveBackupAdmins={handleSaveBackupAdmins}
                onOpenSubmissionInAudit={handleOpenSubmissionInAudit}
                onOpenFileManager={() => setActiveView('files')}
              />
            )}
          </main>
        </div>
      </div>
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AgriProfApp />
    </ErrorBoundary>
  );
}
