# Enlight Homework Checker — Firestore Security Spec

## 1. Data Invariants
1. **Default Deny**: All paths are denied unless explicitly matched and authorized.
2. **Owner-Only PII Isolation**: `/users/{userId}/profile/{docId}` contains `email` and `displayName`. Only `request.auth.uid == userId` may read, create, update, or delete it. No cross-user reads or list queries are allowed.
3. **Owner-Only Homework Records**: `/users/{userId}/homeworks/{homeworkId}` belongs strictly to `userId`. `ownerId` MUST match both `userId` and `request.auth.uid` on create and remain immutable on update.
4. **Strict Keys & Validation Blueprint**: `isValidUserProfile` and `isValidHomeworkRecord` run on every `create` and `update`. No shadow fields are accepted (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update).
5. **Path Hardening**: All document IDs (`userId`, `docId`, `homeworkId`) are checked with `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars) on single-doc operations.
6. **Temporal Integrity**: `createdAt == request.time` on create; `createdAt` is immutable on update; `updatedAt == request.time` on create and update.
7. **Bounded Sizes**: All strings and arrays have explicit size bounds matching `firebase-blueprint.json` to prevent resource exhaustion.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Be Denied)
1. Unauthenticated read of `/users/alice/homeworks/hw-1` → `PERMISSION_DENIED`.
2. Signed-in user `bob` reading `/users/alice/profile/info` (PII leak) → `PERMISSION_DENIED`.
3. Signed-in user `bob` listing `/users/alice/homeworks` → `PERMISSION_DENIED`.
4. Signed-in user `alice` creating homework with `ownerId: "bob"` (identity spoof) → `PERMISSION_DENIED`.
5. Signed-in user `alice` creating profile with extra field `role: "admin"` (shadow field / privilege escalation) → `PERMISSION_DENIED`.
6. Signed-in user `alice` creating homework with 1.5KB junk `homeworkId` (ID poisoning) → `PERMISSION_DENIED`.
7. Signed-in user `alice` updating homework `ownerId` or `createdAt` (immutable field mutation) → `PERMISSION_DENIED`.
8. Signed-in user `alice` updating homework with extra ghost field `isVerified: true` (shadow update) → `PERMISSION_DENIED`.
9. Signed-in user `alice` creating homework with `title` length > 140 chars or `originalText` > 20,000 chars → `PERMISSION_DENIED`.
10. Signed-in user `alice` forging `createdAt` with a client timestamp instead of `request.time` → `PERMISSION_DENIED`.
11. Signed-in user `alice` updating homework `currentText` to a number `12345` (value poisoning) → `PERMISSION_DENIED`.
12. Signed-in user `alice` reading/writing an undeclared collection `/admin/secrets` → `PERMISSION_DENIED`.
