# รายการตรวจซ้ำหลังการแก้ไข (Regression Checklist) — FlowSpace v2.0.1 Hardening + Phase 2

- **สาขาเป้าหมาย (Branch)**: `develop` (ห้าม push ขึ้น `main` จนกว่าจะผ่านการตรวจรับรองครบทุกขั้น)
- **ขอบเขตงาน**:
  1. **v2.0.1 Production Hardening**: แก้ไข RBAC `CREATE_TASK` ใน `tasks/my.get.ts`, คงค่า `description` ใน `projects/update.put.ts`, ลบ `email` PII ออกจาก `comments`/`logs` และ `?user=` ใน `verify-email.get.ts`, ป้องกัน `data:` MIME XSS ใน `attachments.post.ts`, ตรวจรับอินพุตด้วย Zod 4 (`roles/*`, `projects/*`, `members/*`), เพิ่ม HTTP Security Headers และปรับ SSR Theme/Middleware Hydration Safety
  2. **Phase 2 Collaboration & Workspace Customization**: ระบบ `@mention` ในคอมเมนต์ที่ส่งแจ้งเตือนเข้า `/inbox` แบบจำกัดขอบเขตโปรเจกต์ + diff-only เมื่อแก้ไขคอมเมนต์, ลิงก์เปิดงานตรง `?taskId=` Deep-Link, และการปรับแต่ง Sidebar (`SidebarCustomizeModal.vue` + `fs_workspace_prefs` + `flowspace_theme`) แบบปลอดภัยต่อ SSR
- **สถานะปัจจุบัน**: เตรียมชุดทดสอบ Phase A ครบถ้วนแล้ว — **รอการยืนยันผลรันจริงใน Phase B** หลัง `M1` และ `M2` ปิดงาน

---

## 1. สายธารการวิเคราะห์ผลกระทบ (Impact Traceability)

```text
M1 — Backend, Schema & Security (server/**, prisma/**):
  - prisma/schema.prisma, server/utils/prisma.ts (Notification: type, projectId, taskId, link)
  - server/utils/jwt.ts (Production JWT_SECRET guard + sha256(DATABASE_URL) fallback)
  - server/utils/mentions.ts, server/utils/projectUrl.ts
  - server/api/tasks/my.get.ts (CREATE_TASK & ADMIN RBAC -> .tasks)
  - server/api/tasks/comments.post.ts, comments.put.ts (Project-scoped @mention, diff-only edit, zero email)
  - server/api/tasks/logs.get.ts (zero email PII, taskId Zod/int guard)
  - server/api/tasks/attachments.post.ts (ALLOWED_EXTENSION_MIME server-side map)
  - server/api/projects/create.post.ts, update.put.ts, invite.post.ts, join.post.ts
  - server/api/roles/create.post.ts, update.put.ts, members/update-role.put.ts
  - server/api/auth/verify-email.get.ts (no &user= PII), notifications.get.ts
    ↓
M2 — Frontend, SSR & Security Headers (nuxt.config.ts, app/**):
  - nuxt.config.ts (HTTP Security Headers + cookie-first <head> theme/accent script)
  - app/composables/useTheme.ts, useWorkspacePrefs.ts, useWorkspaceNav.ts
  - app/middleware/auth.ts, admin.ts & app/pages/verify-email.vue, register.vue, login.vue
  - app/components/AppSidebar.vue, SidebarCustomizeModal.vue, MentionCommentInput.vue, MentionText.vue
  - app/pages/inbox.vue, my-tasks.vue, dashboard.vue, project/[id].vue (?taskId= deep-link)
    ↓
ชุดทดสอบที่ครอบคลุม (E2E Playwright + QA API/Security Scripts):
  - Playwright E2E: tests/example.spec.ts, tests/flowspace.spec.ts, tests/rbac.spec.ts, tests/phase2-mentions-sidebar.spec.ts
  - QA API & Security: qa/test_phase2_security.mjs (P2-01..P2-10), qa/test_password_reset.mjs,
    qa/run_suite.mjs (TC-01..TC-06), qa/test_admin_board_access_and_sync.mjs,
    qa/test_admin_portal.mjs, qa/test_admin_delete_user.mjs
```

---

## 2. รายการเคสที่ต้องตรวจซ้ำแบบแบ่งระดับ (Ranked Regression Scope)

### ระดับต้องตรวจซ้ำแน่นอน (Must-Run P0 — ความปลอดภัย, สิทธิ์ และข้อมูลหลัก)

| รหัสเคส / ไฟล์ | รายการตรวจสอบ | ความเชื่อมโยง (M1 / M2) | สถานะ |
|---|---|---|---|
| **P2-01** (`qa/test_phase2_security.mjs`) | ตรวจ HTTP Security Headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `CSP`) บน SSR | `nuxt.config.ts` | `[ ] รอการยืนยันใน Phase B` |
| **P2-02** (`qa/test_phase2_security.mjs`) | ตรวจ `GET /api/tasks/my` (`CREATE_TASK`, Viewer `403`/read-only, `ADMIN`, IDOR `403`, bad `projectId` `400`) | `server/api/tasks/my.get.ts` | `[ ] รอการยืนยันใน Phase B` |
| **P2-03** (`qa/test_phase2_security.mjs`) | ตรวจ `PUT /api/projects/update` คงค่า `description` เมื่อไม่ส่งมา, เคลียร์เป็น `null` เมื่อส่ง `""`, `403`/`400` | `server/api/projects/update.put.ts` | `[ ] รอการยืนยันใน Phase B` |
| **P2-04** (`qa/test_phase2_security.mjs`) | ตรวจ Zod 4 Input Hardening บน `roles/*`, `projects/*`, `members/update-role` (ต้องคืน `400` ห้าม `500`) | `roles/*`, `projects/*`, `members/*` | `[ ] รอการยืนยันใน Phase B` |
| **P2-05** (`qa/test_phase2_security.mjs`) | `@mention` ใน `POST /api/tasks/comments` สร้าง Notification `MENTION` + `link` ตรงงาน และไม่แจ้งเตือนตัวเอง | `mentions.ts`, `comments.post.ts` | `[ ] รอการยืนยันใน Phase B` |
| **P2-06** (`qa/test_phase2_security.mjs`) | ป้องกัน `@mention` ข้ามโปรเจกต์ และไม่สร้าง Notification ซ้ำเมื่อแท็กชื่อเดิมหลายครั้ง | `mentions.ts`, `comments.post.ts` | `[ ] รอการยืนยันใน Phase B` |
| **P2-07** (`qa/test_phase2_security.mjs`) | แก้ไขคอมเมนต์ (`PUT`) แจ้งเตือนเฉพาะผู้ถูกแท็กใหม่ (Non-Spam) และไม่หลุด `user.email` ทั้ง edit และ no-op | `comments.put.ts` | `[ ] รอการยืนยันใน Phase B` |
| **P2-08** (`qa/test_phase2_security.mjs`) | `GET /api/tasks/logs` และ `comments` ปลอด `user.email` PII และคืน `400` เมื่อ `taskId` ผิดรูปแบบ | `logs.get.ts`, `comments.get.ts` | `[ ] รอการยืนยันใน Phase B` |
| **P2-09** (`qa/test_phase2_security.mjs`) | `GET /api/auth/verify-email` redirect ไป `/verify-email?status=success` ไม่มี `user=` และตั้ง `HttpOnly` `auth_token` | `verify-email.get.ts` | `[ ] รอการยืนยันใน Phase B` |
| **P2-10** (`qa/test_phase2_security.mjs`) | `POST /api/tasks/attachments` กัน `.html`/`.svg`/`.exe` (`400`), กัน Viewer (`403`), และล้าง MIME ปลอม | `attachments.post.ts`, `delete.ts` | `[ ] รอการยืนยันใน Phase B` |
| **PW-SMOKE** (`tests/example.spec.ts`) | SSR `/login`, `/register` (`สมัครสมาชิก`), Security Headers, Auth Redirects, และ `verify-email` | `login.vue`, `register.vue`, `auth.ts` | `[ ] รอการยืนยันใน Phase B` |
| **PW-RBAC** (`tests/rbac.spec.ts`) | สิทธิ์ `CREATE_TASK`/`MOVE_TASK`, `/my-tasks` (`.tasks`), Board controls, `ADMIN` Read-Only/Override | `my.get.ts`, `my-tasks.vue`, `[id].vue` | `[ ] รอการยืนยันใน Phase B` |
| **PW-P2** (`tests/phase2-mentions-sidebar.spec.ts`) | `@mention` Autocomplete -> XSS-safe render -> Inbox -> `?taskId=` Modal, Sidebar SSR Reload & Rename Preserve | `Mention*`, `SidebarCustomizeModal`, `inbox.vue` | `[ ] รอการยืนยันใน Phase B` |

### ระดับควรตรวจซ้ำ (Recommended P1 — กระบวนการหลักและผู้ดูแลระบบ)

| รหัสเคส / ไฟล์ | รายการตรวจสอบ | ความเชื่อมโยง | สถานะ |
|---|---|---|---|
| **PW-CORE** (`tests/flowspace.spec.ts`) | สร้าง/ย้ายการ์ดงาน, List View (`?view=list`) reload -> Board tab, Checklist Subtasks, Attachments, ลบการ์ด | `project/[id].vue`, `tasks/*` | `[ ] รอการยืนยันใน Phase B` |
| **QA-PW-RESET** (`qa/test_password_reset.mjs`) | สมัคร + `verify-email` (Dual-Mode SMTP / Fallback), Zod email `400`, anti-enumeration, reset & anti-replay | `register.post.ts`, `forgot-password.post.ts`, `reset-password.post.ts` | `[ ] รอการยืนยันใน Phase B` |
| **QA-SUITE** (`qa/run_suite.mjs`) | ชุด API หลัก `TC-01`..`TC-06` (รวม Zero-Column Guard `TC-03-02` และ Rate Limit ท้ายสุด `TC-01-05`) | `server/api/**`, `rateLimit.ts` | `[ ] รอการยืนยันใน Phase B` |
| **QA-ADM-SYNC** (`qa/test_admin_board_access_and_sync.mjs`) | `ADMIN` เข้าบอร์ด, Stale Token Auto-Repair (`resolveJwtSecret`), Rename คง `description`, ลบโปรเจกต์ `404` | `auth.ts`, `me.get.ts`, `projects/update.put.ts` | `[ ] รอการยืนยันใน Phase B` |

### ระดับทางเลือก / ตรวจความสมบูรณ์รวม (Optional P2 — Admin Portal & Cascade Delete)

| รหัสเคส / ไฟล์ | รายการตรวจสอบ | ความเชื่อมโยง | สถานะ |
|---|---|---|---|
| **QA-ADM-PORTAL** (`qa/test_admin_portal.mjs`) | `promote-admin.mjs`, Non-Admin `403`, Stats/Users/Projects, Ban/Unban, Reset Temp Password | `server/api/admin/**`, `scripts/promote-admin.mjs` | `[ ] รอการยืนยันใน Phase B` |
| **QA-ADM-DEL** (`qa/test_admin_delete_user.mjs`) | Anti-Self-Delete, Transfer Project Ownership, Bulk Delete, Email Re-Register, SSR `/login` ล้าง Cookie | `admin/users/delete.delete.ts`, `login.vue` | `[ ] รอการยืนยันใน Phase B` |

---

## 3. เกณฑ์ 4-Tier Coverage และมาตรฐานความสะอาดของ Neon DB

- **Tier 1 (Feature Coverage)**: ครอบคลุม Happy Path อย่างน้อย `5` assertions/cases ต่อฟีเจอร์ (`F1`–`F10`, เป้า `>= 50`)
- **Tier 2 (Boundary & Corner Cases)**: ครอบคลุมค่าขอบเขต/อินพุตผิดพลาดอย่างน้อย `5` cases ต่อฟีเจอร์ (`>= 50`) เช่น malformed cookie `fs_workspace_prefs`, Zod boundaries (`name: ''`, `name.length > 50`, invalid enum), forged JWT, `taskId=99999999`
- **Tier 3 (Cross-Feature Pairwise Combinations)**: อย่างน้อย `10` คู่ผสมข้ามฟีเจอร์ (เช่น `@mention` + RBAC isolation, `@mention` + `?taskId=`, Sidebar prefs + SSR dark theme, `CREATE_TASK` + `/my-tasks` + Board)
- **Tier 4 (Real-World Workloads)**: อย่างน้อย `5` สถานการณ์ใช้งานจริงครบวงจร
- **Neon Cloud DB & Local Storage Cleanup (`__fs_e2e_`)**:
  - ข้อมูลทดสอบทั้งหมดใน `tests/**` และ `qa/*.mjs` ต้องใช้คำนำหน้า `__fs_e2e_`
  - ทุกชุดทดสอบต้องล้างข้อมูลผ่าน `cleanupRunFixtures` (`tests/helpers/fixtures.ts`) หรือ `cleanupQaEntities` (`qa/_qa_helpers.mjs`) ภายใน `afterEach`/`afterAll` หรือ `try ... finally` เสมอ (รวมไฟล์แนบใน `public/uploads/` และบัญชีที่ re-register)

---

## 4. คู่มือคำสั่งรันทดสอบบน Windows (PowerShell)

> **หมายเหตุสำคัญบน Windows:** ให้ใช้ `npm.cmd` และ `npx.cmd` เสมอ (หลีกเลี่ยง `.ps1` shim ที่อาจถูกบล็อกโดย ExecutionPolicy)

### Phase A — Static Verification (ไม่ต้องสตาร์ทเซิร์ฟเวอร์)
```powershell
# 1. ตรวจ syntax ของสคริปต์ QA ทั้งหมด
Get-ChildItem qa\*.mjs | ForEach-Object { node --check $_.FullName; if ($LASTEXITCODE -ne 0) { throw "Syntax error: $($_.Name)" } }

# 2. ตรวจรายการทดสอบ Playwright ทั้งหมด
.\node_modules\.bin\playwright.cmd test --list

# 3. ตรวจความสะอาดของ workspace (ต้องได้ False)
Test-Path "d:\Code\my-kanban-app\.agents"
```

### Phase B — Live Execution (รันหลัง M1 + M2 เสร็จสิ้นและ Build ผ่านแล้ว)
```powershell
# 1. ตรวจ Build และ Prisma Client
npx.cmd prisma generate
npm.cmd run build

# 2. รัน Playwright E2E Suite ทั้งหมด (จะจัดการ webServer พร้อม PLAYWRIGHT_TEST=1 ให้อัตโนมัติ)
npx.cmd playwright test

# 3. รันชุด QA API & Security (เมื่อมีเซิร์ฟเวอร์ทำงานที่ http://localhost:3000)
node qa/test_phase2_security.mjs
node qa/test_password_reset.mjs
node qa/run_suite.mjs
node qa/test_admin_board_access_and_sync.mjs
node qa/test_admin_portal.mjs
node qa/test_admin_delete_user.mjs
```
