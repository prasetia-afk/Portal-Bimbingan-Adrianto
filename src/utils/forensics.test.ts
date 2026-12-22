import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseTabularData,
  computeBenford,
  analyzeSurveyForensics,
} from './forensics';
import { SAMPLE_FORENSIC_CSV } from '../data/knowledgeBase';

test('parseTabularData parses CSV headers and rows cleanly', () => {
  const parsed = parseTabularData('id,luas_ha,produksi_kg\nR1,0.5,3200\nR2,1.0,6100');
  assert.deepEqual(parsed.headers, ['id', 'luas_ha', 'produksi_kg']);
  assert.equal(parsed.rows.length, 2);
  assert.equal(parsed.rows[0].produksi_kg, '3200');
});

test('computeBenford produces 9 digits summing near 100%', () => {
  const { points, mad } = computeBenford([12, 15, 19, 23, 31, 45, 58, 72, 81, 93]);
  assert.equal(points.length, 9);
  const sum = points.reduce((acc, p) => acc + p.observedPct, 0);
  assert.ok(sum >= 99 && sum <= 101);
  assert.ok(mad >= 0);
});

test('analyzeSurveyForensics detects anomalies, duplicates, straight-lining, and PII in sample data', () => {
  const report = analyzeSurveyForensics(SAMPLE_FORENSIC_CSV, 'padi', 'Sample Padi Sleman');
  assert.equal(report.rowCount, 15);
  assert.ok(report.piiColumns.includes('nik'));
  assert.ok(report.piiColumns.includes('no_hp'));
  assert.ok(report.duplicateRowCount >= 1);
  assert.ok(report.straightLiningCount >= 1);
  assert.equal(report.riskLevel, 'Tinggi');
  assert.ok(report.anomalies.some((a) => a.category === 'Agronomi' && a.respondentId === 'R004'));
  assert.ok(report.anomalies.some((a) => a.category === 'Ekonomi' && a.respondentId === 'R014'));
  assert.ok(!report.anonymizedCsv.includes('3404011203780001'));
  assert.ok(report.anonymizedCsv.includes('R001'));
});

test('analyzeSurveyForensics handles empty input gracefully', () => {
  const empty = analyzeSurveyForensics('', 'padi', 'Kosong');
  assert.equal(empty.rowCount, 0);
  assert.equal(empty.riskLevel, 'Rendah');
});
