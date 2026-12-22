# Security Specification — AgriProf Co-Pilot

## 1. Data Invariants
- Setiap dokumen (`students`, `weeklyLogs`, `thesisAudits`, `defenseSessions`, `manuscriptReviews`, `sparringSessions`, `forensicReports`) wajib memiliki `ownerId` yang identik dengan `request.auth.uid`.
- Operasi tulis (`create`, `update`, `delete`) mewajibkan `request.auth != null && request.auth.token.email_verified == true`.
- Dokumen `weeklyLogs`, `thesisAudits`, dan `defenseSessions` tidak boleh dibuat tanpa `studentId` yang benar-benar ada di `/students/{studentId}` dan dimiliki oleh `request.auth.uid`.
- Seluruh `ownerId` dan `createdAt` bersifat *immutable* (tidak dapat diubah setelah pembuatan).
- Seluruh timestamp `createdAt` dan `updatedAt` wajib sama dengan `request.time`.
- Operasi `list` wajib memeriksa `resource.data.ownerId == request.auth.uid` sehingga tidak ada akses lintas dosen.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Cross-user `ownerId` spoofing**: Create `/students/s1` with `ownerId: "victim-uid"`.
2. **Unverified email write**: Authenticated user with `email_verified: false` attempts create on `/students/s2`.
3. **Ghost/shadow field injection**: Create `/students/s3` with unexpected key `isAdmin: true`.
4. **ID poisoning**: Create `/students/<150-char string with spaces and $>` exceeding 128 chars or failing regex.
5. **Orphaned weekly log**: Create `/weeklyLogs/l1` pointing to non-existent `studentId: "missing"`.
6. **Cross-owner student log**: Create `/weeklyLogs/l2` pointing to another lecturer's `studentId`.
7. **Forged client timestamp**: Create `/students/s4` with `createdAt: Timestamp(2020-01-01)`.
8. **Score overflow**: Create `/thesisAudits/a1` with `totalScore: 999`.
9. **Immutable field mutation**: Update `/students/s1` changing `ownerId` or `createdAt`.
10. **Value poisoning on update**: Update `/students/s1` setting `progressPercent: "seratus"`.
11. **Unscoped list scraping**: Execute `list` on `/students` without `where('ownerId', '==', uid)`.
12. **Oversized string DoS**: Create `/manuscriptReviews/r1` with `reportMarkdown` exceeding 8000 characters.

## 3. Red Team Checklist
- Default-deny catch-all at top of `firestore.rules`: PASS.
- `isValidId()` applied on all single-doc operations, omitted on `list`: PASS.
- Every string validated with `.size()` cap matching blueprint: PASS.
- Action-based `affectedKeys().hasOnly(...)` on every `update`: PASS.
- No `incoming()`/`request.resource` inside `read` or `delete`: PASS.
