// shared/changelog.ts
export interface ChangelogEntry {
  version: string
  date: string
  highlights: string[]
}

export const APP_VERSION = '2.2.0'

export const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    version: '2.2.0',
    date: '8 ธ.ค. 2569',
    highlights: [
      'ติดตั้ง FlowSpace เป็นแอปลงเครื่องได้แล้ว (PWA) พร้อมไอคอน FlowSpace (FS) เปิดแยกหน้าต่างเต็มจอได้ทั้ง Windows, Mac, Android และ iOS',
      'เพิ่มหน้าต่าง "มีอะไรใหม่" พร้อมระบบแจ้งเตือนเมื่อมีอัปเดตเวอร์ชันใหม่ และกู้คืนหน้าจออัตโนมัติหากมีการอัปเดตระหว่างใช้งาน',
      'อัปเกรดความปลอดภัยรอบใหญ่: ป้องกัน JWT Token Confusion, ตรวจสิทธิ์ลบคอมเมนต์สำหรับอดีตสมาชิก, ตรวจ Magic Bytes ไฟล์อัปโหลด และล้างไฟล์บน Cloudflare R2 ให้สมบูรณ์',
      'เพิ่มระบบป้องกันพิมพ์อีเมลผิด 3 ชั้นตอนสมัครสมาชิก: แนะนำแก้โดเมนผิดใน 1 คลิก, ตรวจสอบโดเมนอีเมลจริง และปุ่มแก้ไขอีเมลในหน้ารอยืนยันตัวตน'
    ]
  },
  {
    version: '2.1.1',
    date: '6 ธ.ค. 2569',
    highlights: [
      'ลบคอลัมน์ออกได้ทั้งหมดเหลือ 0 คอลัมน์อย่างอิสระ พร้อมปุ่ม 1-Click "คืนค่า To Do / Doing / Done" และปุ่มกลับหน้า Board ใน List View',
      'Task Template สร้างคอลัมน์ "To Do" ให้อัตโนมัติในคลิกเดียวเมื่อเลือก Space ที่ยังไม่มีคอลัมน์',
      'เพิ่มโซน "ลบโปรเจกต์ถาวร" ในหน้าต่างแก้ไขโปรเจกต์บนหน้า Dashboard',
      'ขยายความยาวรายละเอียดการ์ดงานเป็น 5,000 ตัวอักษร และแก้คอนทราสต์การ์ด KPI 3 ช่องใน Dark Mode'
    ]
  },
  {
    version: '2.1.0',
    date: '5 ธ.ค. 2569',
    highlights: [
      'เปิดตัว FlowSpace Template Center (16 Space Templates + 8 Task Templates) พร้อมพรีวิวโครงสร้างและสร้างบอร์ดได้ทันที',
      'ปรับปรุง Mobile Responsive และปิด Heavy Blur บนมือถือเพื่อป้องกันเครื่องร้อนและอาการค้าง',
      'อัปเดตคู่มือการใช้งานบนเว็บและไฟล์ PDF เป็นเวอร์ชัน 2.1 Official'
    ]
  },
  {
    version: '2.0.1',
    date: '4 ธ.ค. 2569',
    highlights: [
      'เพิ่มระบบ @mention เพื่อนร่วมทีมในคอมเมนต์ พร้อมลิงก์แจ้งเตือนเปิดตรงไปยังการ์ดงานทันที',
      'เพิ่ม Customize Sidebar ปรับสี Accent 4 โทน และตัวเลือก "จำฉันไว้ในระบบ (Remember Me)" ตอนเข้าสู่ระบบ'
    ]
  }
]
