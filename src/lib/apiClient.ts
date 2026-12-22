import type {
  AlignmentRow,
  DefenseLevel,
  DefenseQuestion,
  DefenseVerdict,
  ExtractedDocumentResult,
  ReviewMode,
  TridharmaOutput,
} from '../types/agribusiness';

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data?.error === 'string'
        ? data.error
        : `Permintaan gagal (${response.status}). Silakan coba kembali.`;
    throw new Error(message);
  }
  return data as T;
}

export interface AuditThesisPayload {
  studentName: string;
  nim: string;
  stageLabel: string;
  thesisTitle: string;
  researchMethod: string;
  draftText: string;
}

export interface AuditThesisResponse {
  summary: string;
  dimensionScores: Record<string, number>;
  alignmentMatrix: AlignmentRow[];
  majorRevisions: string[];
  minorRevisions: string[];
  socraticQuestions: string[];
  studentFeedbackDraft: string;
}

export function requestThesisAudit(payload: AuditThesisPayload) {
  return postJson<AuditThesisResponse>('/api/ai/audit-thesis', { ...payload });
}

export function requestDefenseQuestions(payload: {
  thesisTitle: string;
  researchMethod: string;
  concentration: string;
  level: string;
  draftContext?: string;
}) {
  return postJson<{ questions: DefenseQuestion[] }>('/api/ai/defense-questions', payload);
}

export function requestDefenseEvaluation(payload: {
  thesisTitle: string;
  researchMethod: string;
  level: DefenseLevel;
  question: string;
  studentAnswer: string;
}) {
  return postJson<{
    aiScore: number;
    readinessVerdict: DefenseVerdict;
    aiFeedback: string;
    strengths: string[];
    gaps: string[];
  }>('/api/ai/evaluate-defense', payload);
}

export function requestManuscriptReview(payload: {
  title: string;
  targetJournal: string;
  mode: ReviewMode;
  abstractText: string;
}) {
  return postJson<{
    decision: string;
    rejectionProbability: string;
    majorComments: string[];
    minorComments: string[];
    journalMatches: { name: string; index: string; reason: string }[];
    journalLookupSummary?: string;
    journalCitedUrls?: { url: string; title?: string }[];
    reportMarkdown: string;
  }>('/api/ai/review-manuscript', payload);
}

export function requestSparringReply(payload: {
  topic: string;
  lens: string;
  userThesis: string;
  history: { role: 'user' | 'professor'; content: string }[];
}) {
  return postJson<{ reply: string }>('/api/ai/sparring', payload);
}

export function requestTridharmaConversion(researchSummary: string) {
  return postJson<TridharmaOutput>('/api/ai/tridharma', { researchSummary });
}

export function requestForensicSynthesis(payload: {
  commodity: string;
  rowCount: number;
  riskLevel: string;
  anomaliesSummary: string;
  analysisSoftware?: string;
}) {
  return postJson<{ synthesis: string }>('/api/ai/forensic-synthesis', payload);
}

export async function extractDocumentText(file: File): Promise<ExtractedDocumentResult> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch('/api/extract-document', {
    method: 'POST',
    body: formData,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data?.error === 'string'
        ? data.error
        : `Gagal memproses berkas (${response.status}). Pastikan format DOC, DOCX, PDF, TXT, atau CSV.`;
    throw new Error(message);
  }
  return data as ExtractedDocumentResult;
}
