import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractJournalUrl,
  filterStudentRecords,
  getLatestForStudent,
  recordBelongsToStudent,
} from './studentMatch.ts';

const alice = {
  id: 'std-alice',
  studentUid: 'uid-alice',
  studentEmail: 'alice@mail.ugm.ac.id',
  nim: '22/498111/PN/17801',
};

const bob = {
  id: 'std-bob',
  studentUid: 'uid-bob',
  studentEmail: 'bob@mail.ugm.ac.id',
  nim: '22/498222/PN/17802',
};

const unlinkedStudent = {
  id: 'std-charlie',
  studentUid: '',
  studentEmail: '',
  nim: '22/498333/PN/17803',
};

test('strictly isolates records per student and never mixes across students', () => {
  const submissions = [
    {
      id: 'sub-1',
      studentId: 'std-alice',
      studentUid: 'uid-alice',
      studentEmail: 'ALICE@mail.ugm.ac.id',
      nim: '22/498111/PN/17801',
      createdAtIso: '2026-12-10T08:00:00Z',
    },
    {
      id: 'sub-2',
      studentId: 'std-bob',
      studentUid: 'uid-bob',
      studentEmail: 'bob@mail.ugm.ac.id',
      nim: '22/498222/PN/17802',
      createdAtIso: '2026-12-12T08:00:00Z',
    },
    {
      id: 'sub-3',
      studentId: 'std-alice-alt',
      studentUid: '',
      studentEmail: 'alice@mail.ugm.ac.id',
      nim: '22/498111/PN/17801',
      createdAtIso: '2026-12-15T08:00:00Z',
    },
  ];

  assert.equal(recordBelongsToStudent(submissions[0], alice), true);
  assert.equal(recordBelongsToStudent(submissions[0], bob), false);
  assert.equal(recordBelongsToStudent(submissions[1], unlinkedStudent), false);

  const aliceSubs = filterStudentRecords(submissions, alice);
  assert.deepEqual(
    aliceSubs.map((s) => s.id),
    ['sub-3', 'sub-1']
  );

  assert.equal(getLatestForStudent(submissions, alice)?.id, 'sub-3');
  assert.equal(getLatestForStudent(submissions, bob)?.id, 'sub-2');
  assert.equal(getLatestForStudent(submissions, unlinkedStudent), null);
});

test('does not match when both identifiers are empty strings', () => {
  const emptyRecord = {
    studentId: '',
    studentUid: '',
    studentEmail: '',
    nim: '',
    createdAtIso: '2026-12-10T08:00:00Z',
  };
  assert.equal(recordBelongsToStudent(emptyRecord, unlinkedStudent), false);
});

test('extractJournalUrl parses valid http/https URLs and ignores plain journal names', () => {
  assert.equal(extractJournalUrl('Food Policy (Scopus Q1)'), null);
  assert.equal(
    extractJournalUrl('https://www.sciencedirect.com/journal/food-policy'),
    'https://www.sciencedirect.com/journal/food-policy'
  );
  assert.equal(
    extractJournalUrl('Target: http://example.org/journal/agribisnis mohon cek'),
    'http://example.org/journal/agribisnis'
  );
  assert.equal(extractJournalUrl('javascript:alert(1)'), null);
});
