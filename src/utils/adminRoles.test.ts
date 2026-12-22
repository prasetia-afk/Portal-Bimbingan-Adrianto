import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRIMARY_ADMIN_EMAIL,
  isAdminEmail,
  isPrimaryAdminEmail,
  isValidEmailFormat,
  normalizeEmail,
  sanitizeBackupAdminList,
} from './adminRoles';

test('normalizeEmail trims and lowercases email', () => {
  assert.equal(normalizeEmail('  PebriAdriaantoPrasetia@Mail.UGM.ac.id '), PRIMARY_ADMIN_EMAIL);
});

test('isPrimaryAdminEmail matches primary admin case-insensitively', () => {
  assert.equal(isPrimaryAdminEmail(PRIMARY_ADMIN_EMAIL.toUpperCase()), true);
  assert.equal(isPrimaryAdminEmail('dosen.lain@ugm.ac.id'), false);
  assert.equal(isPrimaryAdminEmail(null), false);
});

test('isAdminEmail grants access to primary and backup admins only', () => {
  const backups = ['backup.dosen@mail.ugm.ac.id', 'Cadangan@gmail.com'];
  assert.equal(isAdminEmail(PRIMARY_ADMIN_EMAIL, backups), true);
  assert.equal(isAdminEmail('BACKUP.DOSEN@MAIL.UGM.AC.ID', backups), true);
  assert.equal(isAdminEmail('cadangan@gmail.com', backups), true);
  assert.equal(isAdminEmail('mahasiswa@mail.ugm.ac.id', backups), false);
});

test('isValidEmailFormat rejects invalid addresses', () => {
  assert.equal(isValidEmailFormat('valid.user@ugm.ac.id'), true);
  assert.equal(isValidEmailFormat('not-an-email'), false);
  assert.equal(isValidEmailFormat('missing@domain'), false);
  assert.equal(isValidEmailFormat(''), false);
});

test('sanitizeBackupAdminList deduplicates, filters primary, and removes invalid entries', () => {
  const cleaned = sanitizeBackupAdminList([
    PRIMARY_ADMIN_EMAIL,
    '  Backup@Gmail.com ',
    'backup@gmail.com',
    'invalid-email',
    'second@ugm.ac.id',
  ]);
  assert.deepEqual(cleaned, ['backup@gmail.com', 'second@ugm.ac.id']);
});
