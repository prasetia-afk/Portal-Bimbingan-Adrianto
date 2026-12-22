import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  PRIMARY_ADMIN_EMAIL,
  normalizeEmail,
  sanitizeBackupAdminList,
} from '../utils/adminRoles';
import type {
  AnnouncementRecord,
  AppAdminConfig,
  DefenseAccessStatus,
  DefenseSessionRecord,
  ManuscriptReviewRecord,
  PublishedAuditRecord,
  SavedForensicRecord,
  SparringSessionRecord,
  StudentDefenseLogRecord,
  StudentRecord,
  StudentSubmissionRecord,
  StudentSurveySubmissionRecord,
  ThesisAuditRecord,
  WeeklyLogRecord,
} from '../types/agribusiness';

function toIso(ts: unknown, fallback = new Date().toISOString()): string {
  if (
    ts &&
    typeof ts === 'object' &&
    'toDate' in ts &&
    typeof (ts as Timestamp).toDate === 'function'
  ) {
    return (ts as Timestamp).toDate().toISOString();
  }
  if (typeof ts === 'string') return ts;
  return fallback;
}

function mapStudentDoc(id: string, data: Record<string, unknown>, fallbackOwner: string): StudentRecord {
  return {
    id,
    ownerId: String(data.ownerId ?? fallbackOwner),
    nim: String(data.nim ?? ''),
    name: String(data.name ?? ''),
    concentration:
      data.concentration === 'Ekonomi Pertanian' ? 'Ekonomi Pertanian' : 'Agribisnis',
    stage: (data.stage as StudentRecord['stage']) ?? 'Proposal',
    thesisTitle: String(data.thesisTitle ?? ''),
    analysisCluster: String(data.analysisCluster ?? ''),
    researchMethod: String(data.researchMethod ?? ''),
    progressPercent: Number(data.progressPercent ?? 0),
    readinessScore: Number(data.readinessScore ?? 0),
    readinessStatus: (data.readinessStatus as StudentRecord['readinessStatus']) ?? 'Revisi Mayor',
    lastCheckInDate: String(data.lastCheckInDate ?? ''),
    nextTarget: String(data.nextTarget ?? ''),
    daysSinceCheckIn: Number(data.daysSinceCheckIn ?? 0),
    studentUid: data.studentUid ? String(data.studentUid) : undefined,
    studentEmail: data.studentEmail ? normalizeEmail(String(data.studentEmail)) : undefined,
    registeredBy: data.registeredBy === 'student' ? 'student' : 'admin',
    latestSubmissionName: data.latestSubmissionName ? String(data.latestSubmissionName) : undefined,
    latestSubmissionAt: data.latestSubmissionAt ? toIso(data.latestSubmissionAt) : undefined,
    defenseAccessStatus:
      data.defenseAccessStatus === 'pending' ||
      data.defenseAccessStatus === 'approved' ||
      data.defenseAccessStatus === 'rejected'
        ? data.defenseAccessStatus
        : 'none',
    defenseRequestNote: data.defenseRequestNote ? String(data.defenseRequestNote) : undefined,
    defenseEvidenceName: data.defenseEvidenceName ? String(data.defenseEvidenceName) : undefined,
    defenseEvidenceType: data.defenseEvidenceType ? String(data.defenseEvidenceType) : undefined,
    defenseEvidenceSize: data.defenseEvidenceSize ? Number(data.defenseEvidenceSize) : undefined,
    defenseEvidenceText: data.defenseEvidenceText ? String(data.defenseEvidenceText) : undefined,
    defenseEvidenceUrl: data.defenseEvidenceUrl ? String(data.defenseEvidenceUrl) : undefined,
    defenseRequestedAtIso: data.defenseRequestedAt ? toIso(data.defenseRequestedAt) : undefined,
    defenseReviewedAtIso: data.defenseReviewedAt ? toIso(data.defenseReviewedAt) : undefined,
    createdAtIso: toIso(data.createdAt),
    updatedAtIso: toIso(data.updatedAt),
  };
}

function mapSubmissionDoc(id: string, data: Record<string, unknown>): StudentSubmissionRecord {
  return {
    id,
    ownerId: String(data.ownerId ?? ''),
    studentId: String(data.studentId ?? ''),
    studentUid: String(data.studentUid ?? ''),
    studentEmail: normalizeEmail(String(data.studentEmail ?? '')),
    studentName: String(data.studentName ?? ''),
    nim: String(data.nim ?? ''),
    fileName: String(data.fileName ?? ''),
    fileType: String(data.fileType ?? 'DOCX'),
    fileSize: Number(data.fileSize ?? 0),
    stageLabel: String(data.stageLabel ?? 'Proposal'),
    notes: String(data.notes ?? ''),
    extractedText: String(data.extractedText ?? ''),
    createdAtIso: toIso(data.createdAt),
  };
}

function mapPublishedAuditDoc(id: string, data: Record<string, unknown>): PublishedAuditRecord {
  return {
    id,
    ownerId: String(data.ownerId ?? ''),
    studentId: String(data.studentId ?? ''),
    studentUid: String(data.studentUid ?? ''),
    studentEmail: normalizeEmail(String(data.studentEmail ?? '')),
    studentName: String(data.studentName ?? ''),
    nim: String(data.nim ?? ''),
    stageLabel: String(data.stageLabel ?? 'Proposal'),
    totalScore: Number(data.totalScore ?? 0),
    verdict: (data.verdict as PublishedAuditRecord['verdict']) ?? 'Revisi Mayor',
    dimensionScores: (data.dimensionScores ?? {}) as Record<string, number>,
    summary: String(data.summary ?? ''),
    alignmentMatrix: Array.isArray(data.alignmentMatrix)
      ? (data.alignmentMatrix as PublishedAuditRecord['alignmentMatrix'])
      : [],
    majorRevisions: Array.isArray(data.majorRevisions) ? data.majorRevisions.map(String) : [],
    minorRevisions: Array.isArray(data.minorRevisions) ? data.minorRevisions.map(String) : [],
    socraticQuestions: Array.isArray(data.socraticQuestions)
      ? data.socraticQuestions.map(String)
      : [],
    feedbackSheetText: String(data.feedbackSheetText ?? ''),
    sentByEmail: normalizeEmail(String(data.sentByEmail ?? '')),
    createdAtIso: toIso(data.createdAt),
  };
}

function mapStudentDefenseDoc(id: string, data: Record<string, unknown>): StudentDefenseLogRecord {
  return {
    id,
    ownerId: String(data.ownerId ?? ''),
    studentId: String(data.studentId ?? ''),
    studentUid: String(data.studentUid ?? ''),
    studentEmail: normalizeEmail(String(data.studentEmail ?? '')),
    level: (data.level as StudentDefenseLogRecord['level']) ?? 'Konsep Dasar',
    focusArea: String(data.focusArea ?? ''),
    question: String(data.question ?? ''),
    studentAnswer: String(data.studentAnswer ?? ''),
    selfConfidence: (data.selfConfidence as StudentDefenseLogRecord['selfConfidence']) ?? 'Cukup',
    evidenceFileName: data.evidenceFileName ? String(data.evidenceFileName) : undefined,
    evidenceFileType: data.evidenceFileType ? String(data.evidenceFileType) : undefined,
    evidenceFileSize: data.evidenceFileSize ? Number(data.evidenceFileSize) : undefined,
    evidenceExtractedText: data.evidenceExtractedText
      ? String(data.evidenceExtractedText)
      : undefined,
    evidenceUrl: data.evidenceUrl ? String(data.evidenceUrl) : undefined,
    createdAtIso: toIso(data.createdAt),
  };
}

function mapSurveySubmissionDoc(
  id: string,
  data: Record<string, unknown>
): StudentSurveySubmissionRecord {
  return {
    id,
    ownerId: String(data.ownerId ?? ''),
    studentId: String(data.studentId ?? ''),
    studentUid: String(data.studentUid ?? ''),
    studentEmail: normalizeEmail(String(data.studentEmail ?? '')),
    studentName: String(data.studentName ?? ''),
    nim: String(data.nim ?? ''),
    datasetLabel: String(data.datasetLabel ?? ''),
    commodity: String(data.commodity ?? 'padi'),
    analysisSoftware: String(data.analysisSoftware ?? 'Excel / Manual'),
    csvFileName: String(data.csvFileName ?? ''),
    csvFileSize: Number(data.csvFileSize ?? 0),
    rawCsv: String(data.rawCsv ?? ''),
    questionnaireFileName: data.questionnaireFileName
      ? String(data.questionnaireFileName)
      : undefined,
    questionnaireFileType: data.questionnaireFileType
      ? String(data.questionnaireFileType)
      : undefined,
    questionnaireFileSize: data.questionnaireFileSize
      ? Number(data.questionnaireFileSize)
      : undefined,
    questionnaireText: data.questionnaireText ? String(data.questionnaireText) : undefined,
    notes: String(data.notes ?? ''),
    rowCount: Number(data.rowCount ?? 0),
    anomalyCount: Number(data.anomalyCount ?? 0),
    riskLevel:
      data.riskLevel === 'Tinggi' || data.riskLevel === 'Rendah' ? data.riskLevel : 'Sedang',
    createdAtIso: toIso(data.createdAt),
  };
}

function mapAnnouncementDoc(id: string, data: Record<string, unknown>): AnnouncementRecord {
  const category =
    data.category === 'Jadwal Bimbingan' ||
    data.category === 'Tenggat Revisi' ||
    data.category === 'Seminar / Sidang'
      ? data.category
      : 'Umum';
  const priority =
    data.priority === 'Penting' || data.priority === 'Mendesak' ? data.priority : 'Normal';
  return {
    id,
    ownerId: String(data.ownerId ?? ''),
    title: String(data.title ?? ''),
    body: String(data.body ?? ''),
    category,
    priority,
    targetAudience: data.targetAudience === 'student' ? 'student' : 'all',
    targetStudentId: data.targetStudentId ? String(data.targetStudentId) : undefined,
    targetStudentUid: data.targetStudentUid ? String(data.targetStudentUid) : undefined,
    targetStudentEmail: data.targetStudentEmail
      ? normalizeEmail(String(data.targetStudentEmail))
      : undefined,
    targetStudentName: data.targetStudentName ? String(data.targetStudentName) : undefined,
    createdByEmail: normalizeEmail(String(data.createdByEmail ?? '')),
    createdAtIso: toIso(data.createdAt),
  };
}

/**
 * Checks whether the signed-in Google account is authorized as primary/backup admin.
 * Firestore rules restrict reading `appConfig/admins` to verified admins only,
 * so a permission-denied response cleanly means the user is a student (non-admin).
 */
export async function fetchAdminConfigIfAuthorized(
  userEmail: string | null | undefined
): Promise<{ isAdmin: boolean; config: AppAdminConfig }> {
  const cleanEmail = normalizeEmail(userEmail);
  const fallbackConfig: AppAdminConfig = {
    primaryAdminEmail: PRIMARY_ADMIN_EMAIL,
    backupAdminEmails: [],
  };

  try {
    const snap = await getDoc(doc(db, 'appConfig', 'admins'));
    if (!snap.exists()) {
      return {
        isAdmin: cleanEmail === PRIMARY_ADMIN_EMAIL,
        config: fallbackConfig,
      };
    }
    const data = snap.data();
    const backups = sanitizeBackupAdminList(
      Array.isArray(data.backupAdminEmails) ? data.backupAdminEmails.map(String) : []
    );
    const config: AppAdminConfig = {
      primaryAdminEmail: PRIMARY_ADMIN_EMAIL,
      backupAdminEmails: backups,
      updatedAtIso: toIso(data.updatedAt),
      updatedBy: data.updatedBy ? String(data.updatedBy) : undefined,
    };
    const isAdmin =
      cleanEmail === PRIMARY_ADMIN_EMAIL || backups.includes(cleanEmail);
    return { isAdmin, config };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes('permission') || msg.includes('PERMISSION_DENIED')) {
      return {
        isAdmin: cleanEmail === PRIMARY_ADMIN_EMAIL,
        config: fallbackConfig,
      };
    }
    console.warn('Could not read appConfig/admins:', msg);
    return {
      isAdmin: cleanEmail === PRIMARY_ADMIN_EMAIL,
      config: fallbackConfig,
    };
  }
}

export async function saveBackupAdminsCloud(
  actorEmail: string,
  backupAdminEmails: string[]
): Promise<AppAdminConfig> {
  const sanitized = sanitizeBackupAdminList(backupAdminEmails);
  const path = 'appConfig/admins';
  try {
    await setDoc(doc(db, 'appConfig', 'admins'), {
      primaryAdminEmail: PRIMARY_ADMIN_EMAIL,
      backupAdminEmails: sanitized,
      updatedBy: normalizeEmail(actorEmail),
      updatedAt: serverTimestamp(),
    });
    return {
      primaryAdminEmail: PRIMARY_ADMIN_EMAIL,
      backupAdminEmails: sanitized,
      updatedBy: normalizeEmail(actorEmail),
      updatedAtIso: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchAdminWorkspace(uid: string) {
  const [
    studentsSnap,
    logsSnap,
    auditsSnap,
    defenseSnap,
    reviewsSnap,
    sparringSnap,
    forensicSnap,
    submissionsSnap,
    publishedAuditsSnap,
    studentDefenseLogsSnap,
    surveySubmissionsSnap,
    announcementsSnap,
  ] = await Promise.all([
    getDocs(query(collection(db, 'students'), limit(100))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'students')
    ),
    getDocs(query(collection(db, 'weeklyLogs'), limit(100))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'weeklyLogs')
    ),
    getDocs(query(collection(db, 'thesisAudits'), limit(100))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'thesisAudits')
    ),
    getDocs(query(collection(db, 'defenseSessions'), limit(100))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'defenseSessions')
    ),
    getDocs(query(collection(db, 'manuscriptReviews'), limit(100))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'manuscriptReviews')
    ),
    getDocs(query(collection(db, 'sparringSessions'), limit(100))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'sparringSessions')
    ),
    getDocs(query(collection(db, 'forensicReports'), limit(100))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'forensicReports')
    ),
    getDocs(query(collection(db, 'studentSubmissions'), limit(100))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'studentSubmissions')
    ),
    getDocs(query(collection(db, 'publishedAudits'), limit(100))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'publishedAudits')
    ),
    getDocs(query(collection(db, 'studentDefenseLogs'), limit(100))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'studentDefenseLogs')
    ),
    getDocs(query(collection(db, 'studentSurveySubmissions'), limit(100))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'studentSurveySubmissions')
    ),
    getDocs(query(collection(db, 'announcements'), limit(100))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'announcements')
    ),
  ]);

  const students = studentsSnap.docs
    .map((d) => mapStudentDoc(d.id, d.data(), uid))
    .sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso));

  const weeklyLogs: WeeklyLogRecord[] = logsSnap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        studentId: String(data.studentId ?? ''),
        weekNumber: Number(data.weekNumber ?? 1),
        logDate: String(data.logDate ?? ''),
        milestone: String(data.milestone ?? ''),
        progressDelta: Number(data.progressDelta ?? 0),
        blocker: String(data.blocker ?? ''),
        advisorNote: String(data.advisorNote ?? ''),
        status: data.status ?? 'On Track',
        createdAtIso: toIso(data.createdAt),
      };
    })
    .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

  const audits: ThesisAuditRecord[] = auditsSnap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        studentId: String(data.studentId ?? ''),
        stageLabel: String(data.stageLabel ?? ''),
        totalScore: Number(data.totalScore ?? 0),
        verdict: data.verdict ?? 'Revisi Mayor',
        dimensionScores: (data.dimensionScores ?? {}) as Record<string, number>,
        summary: String(data.summary ?? ''),
        alignmentMatrix: [],
        majorRevisions: Array.isArray(data.majorRevisions) ? data.majorRevisions.map(String) : [],
        minorRevisions: Array.isArray(data.minorRevisions) ? data.minorRevisions.map(String) : [],
        socraticQuestions: Array.isArray(data.socraticQuestions)
          ? data.socraticQuestions.map(String)
          : [],
        studentFeedbackDraft: '',
        createdAtIso: toIso(data.createdAt),
      };
    })
    .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

  const defenseSessions: DefenseSessionRecord[] = defenseSnap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        studentId: String(data.studentId ?? ''),
        level: data.level ?? 'Konsep Dasar',
        question: String(data.question ?? ''),
        studentAnswer: String(data.studentAnswer ?? ''),
        aiScore: Number(data.aiScore ?? 0),
        aiFeedback: String(data.aiFeedback ?? ''),
        strengths: [],
        gaps: [],
        readinessVerdict: data.readinessVerdict ?? 'Siap dengan Catatan',
        createdAtIso: toIso(data.createdAt),
      };
    })
    .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

  const manuscriptReviews: ManuscriptReviewRecord[] = reviewsSnap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        title: String(data.title ?? ''),
        targetJournal: String(data.targetJournal ?? ''),
        mode: (data.mode === 'Developmental Editor'
          ? 'Developmental Editor'
          : 'Reviewer #2') as 'Reviewer #2' | 'Developmental Editor',
        decision: String(data.decision ?? ''),
        rejectionProbability: '',
        majorComments: [],
        minorComments: [],
        journalMatches: [],
        reportMarkdown: String(data.reportMarkdown ?? ''),
        createdAtIso: toIso(data.createdAt),
      };
    })
    .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

  const sparringSessions: SparringSessionRecord[] = sparringSnap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        topic: String(data.topic ?? ''),
        lens: String(data.lens ?? ''),
        userThesis: String(data.userThesis ?? ''),
        professorResponse: String(data.professorResponse ?? ''),
        createdAtIso: toIso(data.createdAt),
      };
    })
    .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

  const forensicReports: SavedForensicRecord[] = forensicSnap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        datasetLabel: String(data.datasetLabel ?? ''),
        commodity: String(data.commodity ?? ''),
        rowCount: Number(data.rowCount ?? 0),
        riskLevel: data.riskLevel ?? 'Sedang',
        anomalyCount: Number(data.anomalyCount ?? 0),
        summary: String(data.summary ?? ''),
        createdAtIso: toIso(data.createdAt),
      };
    })
    .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

  const studentSubmissions = submissionsSnap.docs
    .map((d) => mapSubmissionDoc(d.id, d.data()))
    .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

  const publishedAudits = publishedAuditsSnap.docs
    .map((d) => mapPublishedAuditDoc(d.id, d.data()))
    .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

  const studentDefenseLogs = studentDefenseLogsSnap.docs
    .map((d) => mapStudentDefenseDoc(d.id, d.data()))
    .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

  const studentSurveySubmissions = surveySubmissionsSnap.docs
    .map((d) => mapSurveySubmissionDoc(d.id, d.data()))
    .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

  const announcements = announcementsSnap.docs
    .map((d) => mapAnnouncementDoc(d.id, d.data()))
    .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

  return {
    students,
    weeklyLogs,
    audits,
    defenseSessions,
    manuscriptReviews,
    sparringSessions,
    forensicReports,
    studentSubmissions,
    publishedAudits,
    studentDefenseLogs,
    studentSurveySubmissions,
    announcements,
  };
}

export async function fetchStudentPortalData(uid: string, email: string | null | undefined) {
  const cleanEmail = normalizeEmail(email);

  const [byUidSnap, byEmailSnap] = await Promise.all([
    getDocs(query(collection(db, 'students'), where('studentUid', '==', uid), limit(1))).catch(
      (err) => handleFirestoreError(err, OperationType.LIST, 'students')
    ),
    cleanEmail
      ? getDocs(
          query(collection(db, 'students'), where('studentEmail', '==', cleanEmail), limit(1))
        ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'students'))
      : Promise.resolve(null),
  ]);

  let profileDoc = byUidSnap.docs[0] ?? byEmailSnap?.docs[0] ?? null;
  let studentProfile: StudentRecord | null = null;

  if (profileDoc) {
    studentProfile = mapStudentDoc(profileDoc.id, profileDoc.data(), uid);
    // Link studentUid if admin pre-registered by email
    if (!studentProfile.studentUid && cleanEmail && studentProfile.studentEmail === cleanEmail) {
      await updateDoc(doc(db, 'students', studentProfile.id), {
        studentUid: uid,
        updatedAt: serverTimestamp(),
      }).catch((err) => console.warn('Could not link studentUid:', err));
      studentProfile.studentUid = uid;
    }
  }

  const [subSnap, auditByUidSnap, auditByEmailSnap, defenseSnap, surveySnap] = await Promise.all([
    getDocs(query(collection(db, 'studentSubmissions'), where('studentUid', '==', uid), limit(50))).catch(
      (err) => handleFirestoreError(err, OperationType.LIST, 'studentSubmissions')
    ),
    getDocs(query(collection(db, 'publishedAudits'), where('studentUid', '==', uid), limit(50))).catch(
      (err) => handleFirestoreError(err, OperationType.LIST, 'publishedAudits')
    ),
    cleanEmail
      ? getDocs(
          query(collection(db, 'publishedAudits'), where('studentEmail', '==', cleanEmail), limit(50))
        ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'publishedAudits'))
      : Promise.resolve(null),
    getDocs(query(collection(db, 'studentDefenseLogs'), where('studentUid', '==', uid), limit(50))).catch(
      (err) => handleFirestoreError(err, OperationType.LIST, 'studentDefenseLogs')
    ),
    getDocs(query(collection(db, 'studentSurveySubmissions'), where('studentUid', '==', uid), limit(50))).catch(
      (err) => handleFirestoreError(err, OperationType.LIST, 'studentSurveySubmissions')
    ),
  ]);

  const submissions = subSnap.docs
    .map((d) => mapSubmissionDoc(d.id, d.data()))
    .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

  const auditMap = new Map<string, PublishedAuditRecord>();
  for (const d of auditByUidSnap.docs) {
    auditMap.set(d.id, mapPublishedAuditDoc(d.id, d.data()));
  }
  if (auditByEmailSnap) {
    for (const d of auditByEmailSnap.docs) {
      auditMap.set(d.id, mapPublishedAuditDoc(d.id, d.data()));
    }
  }
  const publishedAudits = Array.from(auditMap.values()).sort((a, b) =>
    b.createdAtIso.localeCompare(a.createdAtIso)
  );

  const defenseLogs = defenseSnap.docs
    .map((d) => mapStudentDefenseDoc(d.id, d.data()))
    .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

  const surveySubmissions = surveySnap.docs
    .map((d) => mapSurveySubmissionDoc(d.id, d.data()))
    .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

  return {
    studentProfile,
    submissions,
    publishedAudits,
    defenseLogs,
    surveySubmissions,
  };
}

export async function registerStudentSelfCloud(student: StudentRecord) {
  const path = `students/${student.id}`;
  try {
    await setDoc(doc(db, 'students', student.id), {
      ownerId: student.ownerId,
      studentUid: student.studentUid ?? student.ownerId,
      studentEmail: normalizeEmail(student.studentEmail),
      registeredBy: 'student',
      nim: student.nim.slice(0, 40),
      name: student.name.slice(0, 120),
      concentration: student.concentration,
      stage: student.stage,
      thesisTitle: student.thesisTitle.slice(0, 320),
      analysisCluster: student.analysisCluster.slice(0, 100),
      researchMethod: student.researchMethod.slice(0, 120),
      progressPercent: student.progressPercent,
      readinessScore: student.readinessScore,
      readinessStatus: student.readinessStatus,
      lastCheckInDate: student.lastCheckInDate.slice(0, 32),
      nextTarget: student.nextTarget.slice(0, 240),
      daysSinceCheckIn: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveStudentSubmissionCloud(sub: StudentSubmissionRecord) {
  const path = `studentSubmissions/${sub.id}`;
  try {
    await setDoc(doc(db, 'studentSubmissions', sub.id), {
      ownerId: sub.ownerId,
      studentId: sub.studentId,
      studentUid: sub.studentUid,
      studentEmail: normalizeEmail(sub.studentEmail),
      studentName: sub.studentName.slice(0, 120),
      nim: sub.nim.slice(0, 40),
      fileName: sub.fileName.slice(0, 200),
      fileType: sub.fileType.slice(0, 40),
      fileSize: sub.fileSize,
      stageLabel: sub.stageLabel.slice(0, 60),
      notes: sub.notes.slice(0, 1000),
      extractedText: sub.extractedText.slice(0, 40000),
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'students', sub.studentId), {
      stage: sub.stageLabel,
      latestSubmissionName: sub.fileName.slice(0, 200),
      latestSubmissionAt: serverTimestamp(),
      lastCheckInDate: new Date().toISOString().slice(0, 10),
      daysSinceCheckIn: 0,
      updatedAt: serverTimestamp(),
    }).catch((err) => console.warn('Could not update student submission metadata:', err));
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function publishAuditToStudentCloud(audit: PublishedAuditRecord) {
  const path = `publishedAudits/${audit.id}`;
  try {
    await setDoc(doc(db, 'publishedAudits', audit.id), {
      ownerId: audit.ownerId,
      studentId: audit.studentId,
      studentUid: audit.studentUid,
      studentEmail: normalizeEmail(audit.studentEmail),
      studentName: audit.studentName.slice(0, 120),
      nim: audit.nim.slice(0, 40),
      stageLabel: audit.stageLabel.slice(0, 60),
      totalScore: audit.totalScore,
      verdict: audit.verdict,
      dimensionScores: audit.dimensionScores,
      summary: audit.summary.slice(0, 2500),
      alignmentMatrix: audit.alignmentMatrix.slice(0, 20),
      majorRevisions: audit.majorRevisions.slice(0, 20),
      minorRevisions: audit.minorRevisions.slice(0, 20),
      socraticQuestions: audit.socraticQuestions.slice(0, 15),
      feedbackSheetText: audit.feedbackSheetText.slice(0, 12000),
      sentByEmail: normalizeEmail(audit.sentByEmail),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveStudentDefenseLogCloud(log: StudentDefenseLogRecord) {
  const path = `studentDefenseLogs/${log.id}`;
  try {
    await setDoc(doc(db, 'studentDefenseLogs', log.id), {
      ownerId: log.ownerId,
      studentId: log.studentId,
      studentUid: log.studentUid,
      studentEmail: normalizeEmail(log.studentEmail),
      level: log.level,
      focusArea: log.focusArea.slice(0, 120),
      question: log.question.slice(0, 800),
      studentAnswer: log.studentAnswer.slice(0, 3000),
      selfConfidence: log.selfConfidence,
      evidenceFileName: (log.evidenceFileName ?? '').slice(0, 200),
      evidenceFileType: (log.evidenceFileType ?? '').slice(0, 40),
      evidenceFileSize: Number(log.evidenceFileSize ?? 0),
      evidenceExtractedText: (log.evidenceExtractedText ?? '').slice(0, 20000),
      evidenceUrl: (log.evidenceUrl ?? '').slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveStudentToCloud(uid: string, student: StudentRecord) {
  const path = `students/${student.id}`;
  try {
    await setDoc(doc(db, 'students', student.id), {
      ownerId: uid,
      nim: student.nim.slice(0, 40),
      name: student.name.slice(0, 120),
      concentration: student.concentration,
      stage: student.stage,
      thesisTitle: student.thesisTitle.slice(0, 320),
      analysisCluster: student.analysisCluster.slice(0, 100),
      researchMethod: student.researchMethod.slice(0, 120),
      studentEmail: student.studentEmail ? normalizeEmail(student.studentEmail) : '',
      registeredBy: student.registeredBy ?? 'admin',
      progressPercent: student.progressPercent,
      readinessScore: student.readinessScore,
      readinessStatus: student.readinessStatus,
      lastCheckInDate: student.lastCheckInDate.slice(0, 32),
      nextTarget: student.nextTarget.slice(0, 240),
      daysSinceCheckIn: student.daysSinceCheckIn,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

function isFirestoreNotFound(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = 'code' in err ? String((err as { code?: unknown }).code) : '';
  const msg = err instanceof Error ? err.message : String(err);
  return code === 'not-found' || msg.includes('No document to update');
}

export async function updateStudentProgressCloud(
  studentId: string,
  patch: Pick<
    StudentRecord,
    | 'stage'
    | 'progressPercent'
    | 'readinessScore'
    | 'readinessStatus'
    | 'lastCheckInDate'
    | 'nextTarget'
    | 'daysSinceCheckIn'
  >,
  fallbackStudent?: StudentRecord,
  ownerUid?: string
) {
  const path = `students/${studentId}`;
  try {
    await updateDoc(doc(db, 'students', studentId), {
      stage: patch.stage,
      progressPercent: patch.progressPercent,
      readinessScore: patch.readinessScore,
      readinessStatus: patch.readinessStatus,
      lastCheckInDate: patch.lastCheckInDate.slice(0, 32),
      nextTarget: patch.nextTarget.slice(0, 240),
      daysSinceCheckIn: patch.daysSinceCheckIn,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (isFirestoreNotFound(err) && fallbackStudent && ownerUid) {
      await saveStudentToCloud(ownerUid, {
        ...fallbackStudent,
        ...patch,
      });
      return;
    }
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function saveWeeklyLogCloud(uid: string, log: WeeklyLogRecord) {
  const path = `weeklyLogs/${log.id}`;
  try {
    await setDoc(doc(db, 'weeklyLogs', log.id), {
      ownerId: uid,
      studentId: log.studentId,
      weekNumber: log.weekNumber,
      logDate: log.logDate.slice(0, 32),
      milestone: log.milestone.slice(0, 160),
      progressDelta: log.progressDelta,
      blocker: log.blocker.slice(0, 400),
      advisorNote: log.advisorNote.slice(0, 600),
      status: log.status,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveAuditCloud(uid: string, audit: ThesisAuditRecord) {
  const path = `thesisAudits/${audit.id}`;
  try {
    await setDoc(doc(db, 'thesisAudits', audit.id), {
      ownerId: uid,
      studentId: audit.studentId,
      stageLabel: audit.stageLabel.slice(0, 60),
      totalScore: audit.totalScore,
      verdict: audit.verdict,
      dimensionScores: audit.dimensionScores,
      summary: audit.summary.slice(0, 2500),
      majorRevisions: audit.majorRevisions.slice(0, 20),
      minorRevisions: audit.minorRevisions.slice(0, 20),
      socraticQuestions: audit.socraticQuestions.slice(0, 15),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveDefenseSessionCloud(uid: string, session: DefenseSessionRecord) {
  const path = `defenseSessions/${session.id}`;
  try {
    await setDoc(doc(db, 'defenseSessions', session.id), {
      ownerId: uid,
      studentId: session.studentId,
      level: session.level,
      question: session.question.slice(0, 800),
      studentAnswer: session.studentAnswer.slice(0, 2500),
      aiScore: session.aiScore,
      aiFeedback: session.aiFeedback.slice(0, 2000),
      readinessVerdict: session.readinessVerdict,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveManuscriptReviewCloud(uid: string, review: ManuscriptReviewRecord) {
  const path = `manuscriptReviews/${review.id}`;
  try {
    await setDoc(doc(db, 'manuscriptReviews', review.id), {
      ownerId: uid,
      title: review.title.slice(0, 280),
      targetJournal: review.targetJournal.slice(0, 320),
      mode: review.mode,
      decision: review.decision.slice(0, 60),
      reportMarkdown: review.reportMarkdown.slice(0, 8000),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveSparringCloud(uid: string, session: SparringSessionRecord) {
  const path = `sparringSessions/${session.id}`;
  try {
    await setDoc(doc(db, 'sparringSessions', session.id), {
      ownerId: uid,
      topic: session.topic.slice(0, 240),
      lens: session.lens.slice(0, 160),
      userThesis: session.userThesis.slice(0, 2500),
      professorResponse: session.professorResponse.slice(0, 6000),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveForensicReportCloud(uid: string, report: SavedForensicRecord) {
  const path = `forensicReports/${report.id}`;
  try {
    await setDoc(doc(db, 'forensicReports', report.id), {
      ownerId: uid,
      datasetLabel: report.datasetLabel.slice(0, 160),
      commodity: report.commodity.slice(0, 80),
      rowCount: report.rowCount,
      riskLevel: report.riskLevel,
      anomalyCount: report.anomalyCount,
      summary: report.summary.slice(0, 2000),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function seedDemoCohortToCloud(uid: string, students: StudentRecord[]) {
  const batch = writeBatch(db);
  students.slice(0, 6).forEach((s) => {
    batch.set(doc(db, 'students', s.id), {
      ownerId: uid,
      nim: s.nim,
      name: s.name,
      concentration: s.concentration,
      stage: s.stage,
      thesisTitle: s.thesisTitle,
      analysisCluster: s.analysisCluster.slice(0, 100),
      researchMethod: s.researchMethod,
      studentEmail: s.studentEmail ? normalizeEmail(s.studentEmail) : '',
      registeredBy: 'admin',
      progressPercent: s.progressPercent,
      readinessScore: s.readinessScore,
      readinessStatus: s.readinessStatus,
      lastCheckInDate: s.lastCheckInDate,
      nextTarget: s.nextTarget,
      daysSinceCheckIn: s.daysSinceCheckIn,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'students');
  }
}

export async function updateStudentProfileSelfCloud(
  studentId: string,
  patch: Pick<
    StudentRecord,
    | 'name'
    | 'nim'
    | 'concentration'
    | 'stage'
    | 'thesisTitle'
    | 'analysisCluster'
    | 'researchMethod'
    | 'nextTarget'
  >
) {
  const path = `students/${studentId}`;
  try {
    await updateDoc(doc(db, 'students', studentId), {
      name: patch.name.slice(0, 120),
      nim: patch.nim.slice(0, 40),
      concentration: patch.concentration,
      stage: patch.stage,
      thesisTitle: patch.thesisTitle.slice(0, 320),
      analysisCluster: patch.analysisCluster.slice(0, 100),
      researchMethod: patch.researchMethod.slice(0, 120),
      nextTarget: patch.nextTarget.slice(0, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export interface DefenseEvidencePayload {
  fileName?: string;
  fileType?: string;
  fileSize?: number;
  extractedText?: string;
  url?: string;
}

export async function requestDefenseAccessCloud(
  studentId: string,
  note: string,
  evidence?: DefenseEvidencePayload
) {
  const path = `students/${studentId}`;
  try {
    await updateDoc(doc(db, 'students', studentId), {
      defenseAccessStatus: 'pending',
      defenseRequestNote: note.slice(0, 600),
      defenseEvidenceName: (evidence?.fileName ?? '').slice(0, 200),
      defenseEvidenceType: (evidence?.fileType ?? '').slice(0, 40),
      defenseEvidenceSize: Number(evidence?.fileSize ?? 0),
      defenseEvidenceText: (evidence?.extractedText ?? '').slice(0, 20000),
      defenseEvidenceUrl: (evidence?.url ?? '').slice(0, 500),
      defenseRequestedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribePublishedAuditsForStudent(
  uid: string,
  email: string | null | undefined,
  onUpdate: (audits: PublishedAuditRecord[]) => void
): () => void {
  const cleanEmail = normalizeEmail(email);
  const byUid = new Map<string, PublishedAuditRecord>();
  const byEmail = new Map<string, PublishedAuditRecord>();

  const emit = () => {
    const merged = new Map<string, PublishedAuditRecord>();
    for (const [k, v] of byUid) merged.set(k, v);
    for (const [k, v] of byEmail) merged.set(k, v);
    const list = Array.from(merged.values()).sort((a, b) =>
      b.createdAtIso.localeCompare(a.createdAtIso)
    );
    onUpdate(list);
  };

  const unsubs: Array<() => void> = [];

  unsubs.push(
    onSnapshot(
      query(collection(db, 'publishedAudits'), where('studentUid', '==', uid), limit(25)),
      (snap) => {
        byUid.clear();
        for (const d of snap.docs) {
          byUid.set(d.id, mapPublishedAuditDoc(d.id, d.data()));
        }
        emit();
      },
      (err) => {
        console.warn('Audit listener (uid) stopped:', err.message);
      }
    )
  );

  if (cleanEmail) {
    unsubs.push(
      onSnapshot(
        query(collection(db, 'publishedAudits'), where('studentEmail', '==', cleanEmail), limit(25)),
        (snap) => {
          byEmail.clear();
          for (const d of snap.docs) {
            byEmail.set(d.id, mapPublishedAuditDoc(d.id, d.data()));
          }
          emit();
        },
        (err) => {
          console.warn('Audit listener (email) stopped:', err.message);
        }
      )
    );
  }

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

export async function reviewDefenseAccessCloud(
  studentId: string,
  status: Extract<DefenseAccessStatus, 'approved' | 'rejected'>,
  fallbackStudent?: StudentRecord,
  ownerUid?: string
) {
  const path = `students/${studentId}`;
  try {
    await updateDoc(doc(db, 'students', studentId), {
      defenseAccessStatus: status,
      defenseReviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (isFirestoreNotFound(err) && fallbackStudent && ownerUid) {
      await saveStudentToCloud(ownerUid, fallbackStudent);
      await updateDoc(doc(db, 'students', studentId), {
        defenseAccessStatus: status,
        defenseReviewedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    }
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function saveStudentSurveySubmissionCloud(record: StudentSurveySubmissionRecord) {
  const path = `studentSurveySubmissions/${record.id}`;
  try {
    await setDoc(doc(db, 'studentSurveySubmissions', record.id), {
      ownerId: record.ownerId,
      studentId: record.studentId,
      studentUid: record.studentUid,
      studentEmail: normalizeEmail(record.studentEmail),
      studentName: record.studentName.slice(0, 120),
      nim: record.nim.slice(0, 40),
      datasetLabel: record.datasetLabel.slice(0, 160),
      commodity: record.commodity.slice(0, 60),
      analysisSoftware: record.analysisSoftware.slice(0, 60),
      csvFileName: record.csvFileName.slice(0, 200),
      csvFileSize: record.csvFileSize,
      rawCsv: record.rawCsv.slice(0, 40000),
      questionnaireFileName: (record.questionnaireFileName ?? '').slice(0, 200),
      questionnaireFileType: (record.questionnaireFileType ?? '').slice(0, 40),
      questionnaireFileSize: record.questionnaireFileSize ?? 0,
      questionnaireText: (record.questionnaireText ?? '').slice(0, 25000),
      notes: record.notes.slice(0, 1000),
      rowCount: record.rowCount,
      anomalyCount: record.anomalyCount,
      riskLevel: record.riskLevel,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteStudentSubmissionCloud(id: string) {
  const path = `studentSubmissions/${id}`;
  try {
    await deleteDoc(doc(db, 'studentSubmissions', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function deleteStudentSurveySubmissionCloud(id: string) {
  const path = `studentSurveySubmissions/${id}`;
  try {
    await deleteDoc(doc(db, 'studentSurveySubmissions', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function deletePublishedAuditCloud(id: string) {
  const path = `publishedAudits/${id}`;
  try {
    await deleteDoc(doc(db, 'publishedAudits', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function deleteStudentDefenseLogCloud(id: string) {
  const path = `studentDefenseLogs/${id}`;
  try {
    await deleteDoc(doc(db, 'studentDefenseLogs', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveAnnouncementCloud(announcement: AnnouncementRecord) {
  const path = `announcements/${announcement.id}`;
  try {
    await setDoc(doc(db, 'announcements', announcement.id), {
      ownerId: announcement.ownerId,
      title: announcement.title.trim().slice(0, 160),
      body: announcement.body.trim().slice(0, 3000),
      category: announcement.category,
      priority: announcement.priority,
      targetAudience: announcement.targetAudience,
      targetStudentId: (announcement.targetStudentId ?? '').slice(0, 128),
      targetStudentUid: (announcement.targetStudentUid ?? '').slice(0, 128),
      targetStudentEmail: normalizeEmail(announcement.targetStudentEmail ?? '').slice(0, 160),
      targetStudentName: (announcement.targetStudentName ?? '').slice(0, 120),
      createdByEmail: normalizeEmail(announcement.createdByEmail).slice(0, 160),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteAnnouncementCloud(id: string) {
  const path = `announcements/${id}`;
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeAnnouncementsForStudent(
  uid: string,
  email: string | null | undefined,
  onUpdate: (items: AnnouncementRecord[]) => void
): () => void {
  const cleanEmail = normalizeEmail(email);
  const byAll = new Map<string, AnnouncementRecord>();
  const byUid = new Map<string, AnnouncementRecord>();
  const byEmail = new Map<string, AnnouncementRecord>();

  const emit = () => {
    const merged = new Map<string, AnnouncementRecord>();
    for (const [k, v] of byAll) merged.set(k, v);
    for (const [k, v] of byUid) merged.set(k, v);
    for (const [k, v] of byEmail) merged.set(k, v);
    const list = Array.from(merged.values()).sort((a, b) =>
      b.createdAtIso.localeCompare(a.createdAtIso)
    );
    onUpdate(list);
  };

  const unsubs: Array<() => void> = [];

  unsubs.push(
    onSnapshot(
      query(collection(db, 'announcements'), where('targetAudience', '==', 'all'), limit(30)),
      (snap) => {
        byAll.clear();
        for (const d of snap.docs) {
          byAll.set(d.id, mapAnnouncementDoc(d.id, d.data()));
        }
        emit();
      },
      (err) => console.warn('Announcement listener (all) stopped:', err.message)
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'announcements'), where('targetStudentUid', '==', uid), limit(30)),
      (snap) => {
        byUid.clear();
        for (const d of snap.docs) {
          byUid.set(d.id, mapAnnouncementDoc(d.id, d.data()));
        }
        emit();
      },
      (err) => console.warn('Announcement listener (uid) stopped:', err.message)
    )
  );

  if (cleanEmail) {
    unsubs.push(
      onSnapshot(
        query(
          collection(db, 'announcements'),
          where('targetStudentEmail', '==', cleanEmail),
          limit(30)
        ),
        (snap) => {
          byEmail.clear();
          for (const d of snap.docs) {
            byEmail.set(d.id, mapAnnouncementDoc(d.id, d.data()));
          }
          emit();
        },
        (err) => console.warn('Announcement listener (email) stopped:', err.message)
      )
    );
  }

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

