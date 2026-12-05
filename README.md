# 🌌 FlowSpace v2.1: General-Purpose Workflow Workspace OS

[![Live Demo](https://img.shields.io/badge/Live_Demo-flow--space--card.vercel.app-d97706?style=for-the-badge&logo=vercel)](https://flow-space-card.vercel.app)
[![User Manual](https://img.shields.io/badge/User_Manual_v2.1-HTML_%7C_PDF-b45309?style=for-the-badge&logo=readme)](https://flow-space-card.vercel.app/manual.html)

**FlowSpace** เป็นแพลตฟอร์มบริหารจัดการงานและจัดระเบียบเวิร์กโฟลว์เอนกประสงค์ (Workspace OS) ที่ออกแบบในสไตล์พรีเมียมโทน Warm Sand / Midnight Dark Mode รองรับการทำงานหลากหลายสายงานตั้งแต่ Software/IT, Marketing/Content, Sales/CRM, HR, Event ไปจนถึงงานส่วนตัวและการเรียน

---

## 🌐 เข้าใช้งานระบบ (Live Demo & Manual v2.1)
* 🚀 **เว็บไซต์หลัก (Production)**: [https://flow-space-card.vercel.app](https://flow-space-card.vercel.app)
* 📖 **คู่มือการใช้งานระบบ v2.1 (Online HTML)**: [https://flow-space-card.vercel.app/manual.html](https://flow-space-card.vercel.app/manual.html)
* 📑 **ดาวน์โหลดคู่มือฉบับเอกสาร v2.1 (PDF)**: [FlowSpace_User_Manual.pdf](https://flow-space-card.vercel.app/FlowSpace_User_Manual.pdf)

---

## ✨ ฟีเจอร์เด่นใน FlowSpace v2.1
* 🗂️ **Template Center (24 เทมเพลตพร้อมใช้)**: 16 Space Templates (6 สายงาน ครอบคลุม 4 มุมมองเริ่มต้น) + 8 Task Checklist Templates สร้างคอลัมน์ ป้ายสี และเช็คลิสต์ให้ใน 1 คลิก
* 🧭 **Multi-View Switcher (4 มุมมอง)**: สลับดูข้อมูลในโปรเจกต์ได้ทันทีระหว่าง **Overview**, **Board**, **List** และ **Calendar**
* 🧭 **Unified Sidebar & Personalization**: แถบนำทางย่อขยายได้ (`Ctrl+\`), ค้นหาด่วน (`Ctrl+K`), ปรับซ่อน/แสดงเมนู, Compact Mode, Light/Dark Mode และเลือกสีเน้น 4 โทน (`Amber | Indigo | Emerald | Rose`) แบบ SSR-Safe
* 💬 **`@mention` & Inbox Deep-Linking**: แท็กสมาชิกเฉพาะในโปรเจกต์ในช่องคอมเมนต์ ส่งแจ้งเตือนเข้า `/inbox` และคลิกเปิดการ์ดงานตรงผ่าน `?taskId=` (ป้องกัน XSS 100%)
* ✅ **My Tasks Hub**: รวมการ์ดงานข้ามทุกโปรเจกต์ แบ่งกลุ่มตามกำหนดส่ง (เลยกำหนด / วันนี้ / เร็วๆ นี้) พร้อมเคารพสิทธิ์ RBAC
* 🛡️ **Role-Based Access Control (RBAC) & Security Hardening**: จัดการยศสิทธิ์ละเอียด (`CREATE_TASK`, `MOVE_TASK`, `DELETE_TASK`, `INVITE_MEMBERS`, `MANAGE_PROJECT`), Remember Me (Session vs 7-Day Cookie), HTTP Security Headers, Rate Limiting (Upstash Redis) และ Zero-Column Guard
* 📎 **Secure Attachments & Real-time SSE**: แนบไฟล์ผ่าน Cloudflare R2 พร้อมตรวจ MIME และซิงก์การเปลี่ยนแปลงแบบเรียลไทม์
* 📱 **Mobile-First & Anti-Freeze**: ปิด heavy GPU blur บนหน้าจอมือถืออัตโนมัติ ป้องกันอาการค้าง/เครื่องร้อน และรองรับ `100dvh` ไม่มี horizontal overflow

---

## 🛠️ Tech Stack
* **Frontend**: Nuxt 4, Vue 3, TailwindCSS (Light/Dark + 4 Accent Themes)
* **Backend**: Nitro Server Engine, Zod Validation, SSE Real-time, Nodemailer SMTP
* **Database & Cloud**: PostgreSQL (Neon), Prisma ORM, Cloudflare R2, Upstash Redis
* **Testing**: Playwright E2E Suite (`tests/`) & Automated Security/Regression QA (`qa/`)
* **Container**: Multi-stage Dockerfile & Docker Compose

---

## 🚀 Setup & Installation

### 1. โคลนและเตรียมไฟล์คอนฟิก
```bash
cp .env.example .env
```
ระบุค่า `DATABASE_URL`, `JWT_SECRET`, `SMTP_*` (และ `R2_*` / `UPSTASH_*` หากใช้งานบนคลาวด์)

### 2. ติดตั้งและเริ่มรันงานพัฒนา (Development)
```bash
npm install
npx prisma generate
npx prisma db push
npm run dev
```
เข้าใช้งานได้ผ่าน `http://localhost:3000`

### 3. รันชุดทดสอบ (Playwright E2E & QA)
```bash
npx playwright test
node qa/test_phase2_security.mjs
node qa/run_suite.mjs
```

### 4. รันผ่าน Docker Container (Production)
```bash
docker compose up --build
```
