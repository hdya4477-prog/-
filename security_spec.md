# Security Specification — منصة أستاذ علي غالب (السادس العلمي)

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` may only be created, read, or updated by its matching authenticated owner (`request.auth.uid == userId`) or a verified admin (`isAdmin()`). Self-assigned privileged roles are blocked (`role == 'student'` enforced).
2. All student subcollections (`progress`, `examAttempts`, `bookmarks`, `readNotifications`) verify both the path wildcard `{userId} == request.auth.uid` AND `incoming().userId == request.auth.uid`.
3. Every submitted `ExamAttempt` enters the terminal state `status == 'submitted'` and cannot be updated by students after submission. Only `isAdmin()` may remove invalid records.
4. `Announcement` documents at `/announcements/{announcementId}` are public read-only curriculum schedules (non-PII). Create, update, and delete are strictly restricted to verified admins (`isAdmin()` using `request.auth.token.email_verified == true` for bootstrapped admin `mohammed.29626@gmail.com` or existence in `/admins/{uid}`).
5. Every string has an explicit `.size()` bound, every document ID is validated with `isValidId()`, and every timestamp enforces `== request.time`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Shadow field on user profile create**: `{ uid, displayName, email, role: "student", isAdmin: true, createdAt, updatedAt }`
2. **Self-assigned admin role**: `{ uid, displayName, email, role: "admin", createdAt, updatedAt }`
3. **Unverified admin email spoof**: `request.auth.token.email == "mohammed.29626@gmail.com"` with `email_verified: false` creating an announcement.
4. **Cross-user PII read**: Student B reading `/users/{studentA}/profile`.
5. **Exam score tampering after submission**: Student A updating `/users/{studentA}/examAttempts/{id}` with `{ score: 100 }`.
6. **Out-of-bounds percentage**: Student A creating an `ExamAttempt` with `percentage: 150`.
7. **Forged client timestamp**: Creating a `LessonProgress` with `updatedAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
8. **ID poisoning**: Creating `/users/{uid}/progress/` with a 500-character document ID containing spaces or slashes.
9. **Note exhaustion attack**: Updating `LessonProgress.note` with a 10,000-character string (`> 1000`).
10. **Non-admin announcement creation**: Student A writing to `/announcements/{id}`.
11. **Identity mismatch in subcollection**: Student A writing `userId: studentB` inside `/users/{studentA}/bookmarks/{id}`.
12. **Mutating immutable `createdAt`**: Updating `/users/{uid}` changing `createdAt` to `request.time`.

## 3. Red Team Audit Checklist
- Global default deny catch-all at top: PASS
- Zero `incoming()` / `request.resource` in `read` or `delete`: PASS
- No blanket `allow list: if isSignedIn()`: PASS (user subcollections require `isOwner(userId)`; `announcements` is intentionally public non-PII curriculum metadata)
- Every write calls standalone `isValid[Entity]` helper: PASS
- `affectedKeys().hasOnly(...)` on every update branch: PASS
- `email_verified == true` verified on email-based admin check and standard writes: PASS
- Every string and ID enforces `.size()` limits: PASS
