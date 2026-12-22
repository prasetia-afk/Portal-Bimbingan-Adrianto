import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRubricTotal,
  getReadinessVerdict,
  getCheckInStatus,
  summarizeCohort,
  clampPercent,
  formatFeedbackSheet,
} from './rubric';
import { INITIAL_STUDENTS } from '../data/knowledgeBase';

test('calculateRubricTotal weights all 7 dimensions accurately', () => {
  const allPerfect = {
    urgensi: 100,
    teori: 100,
    keselarasan: 100,
    sampling: 100,
    integritas: 100,
    pembahasan: 100,
    tatatulis: 100,
  };
  assert.equal(calculateRubricTotal(allPerfect), 100);

  const mixed = {
    urgensi: 80, // * 10 = 800
    teori: 80, // * 15 = 1200
    keselarasan: 60, // * 25 = 1500
    sampling: 80, // * 15 = 1200
    integritas: 60, // * 15 = 900
    pembahasan: 70, // * 15 = 1050
    tatatulis: 90, // * 5 = 450
  };
  // Total = 7100 / 100 = 71
  assert.equal(calculateRubricTotal(mixed), 71);
});

test('getReadinessVerdict follows official thresholds', () => {
  assert.equal(getReadinessVerdict(90), 'Layak Seminar / Sidang');
  assert.equal(getReadinessVerdict(85), 'Layak Seminar / Sidang');
  assert.equal(getReadinessVerdict(84), 'Revisi Minor');
  assert.equal(getReadinessVerdict(70), 'Revisi Minor');
  assert.equal(getReadinessVerdict(69), 'Revisi Mayor');
  assert.equal(getReadinessVerdict(50), 'Revisi Mayor');
  assert.equal(getReadinessVerdict(49), 'Belum Layak / Rombak');
});

test('getCheckInStatus flags >14 days as Terlambat', () => {
  assert.equal(getCheckInStatus(3), 'On Track');
  assert.equal(getCheckInStatus(7), 'Perlu Perhatian');
  assert.equal(getCheckInStatus(14), 'Perlu Perhatian');
  assert.equal(getCheckInStatus(15), 'Terlambat');
});

test('summarizeCohort computes accurate counts', () => {
  const summary = summarizeCohort(INITIAL_STUDENTS);
  assert.equal(summary.total, 6);
  assert.equal(summary.readyCount, 2);
  assert.equal(summary.overdueCount, 2);
  assert.equal(summary.attentionCount, 1);
  assert.ok(summary.avgProgress > 0 && summary.avgProgress <= 100);
});

test('clampPercent prevents out-of-range values', () => {
  assert.equal(clampPercent(120), 100);
  assert.equal(clampPercent(-10), 0);
  assert.equal(clampPercent(55.6), 56);
});

test('formatFeedbackSheet includes student identity and score', () => {
  const sheet = formatFeedbackSheet(INITIAL_STUDENTS[0], {
    id: 'a-1',
    ownerId: 'demo',
    studentId: INITIAL_STUDENTS[0].id,
    stageLabel: 'Olah Data',
    totalScore: 76,
    verdict: 'Revisi Minor',
    dimensionScores: { keselarasan: 70 },
    summary: 'Ringkasan evaluasi baik.',
    alignmentMatrix: [],
    majorRevisions: ['Perbaiki uji gamma SFA.'],
    minorRevisions: ['Rapikan sitasi APA 7th.'],
    socraticQuestions: ['Mengapa memakai SFA dibanding DEA?'],
    studentFeedbackDraft: '',
    createdAtIso: '2026-12-20T10:00:00Z',
  });
  assert.match(sheet, /Nadia Kartika Putri/);
  assert.match(sheet, /76 \/ 100/);
  assert.match(sheet, /Revisi Minor/);
  assert.doesNotMatch(sheet, /Sistem tidak menuliskan teks jawaban jadi/);
});
