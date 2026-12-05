// shared/templates/catalog.ts
// คลังเทมเพลตกลางของ FlowSpace Template Center (ใช้ร่วมกันระหว่าง Client Preview และ Server API)
// รองรับ 2 ประเภท: Space Templates (16 แบบ, 4 มุมมอง) และ Task Templates (8 แบบ, Checklist สำเร็จรูป)

export type TemplateCategory =
  | 'software'
  | 'marketing'
  | 'business'
  | 'hr'
  | 'event'
  | 'personal'

export type TemplateComplexity = 'beginner' | 'intermediate' | 'advanced'
export type TemplateDefaultView = 'board' | 'list' | 'calendar' | 'overview'

export interface TemplateCategoryMeta {
  id: TemplateCategory
  label: string
  shortLabel: string
  accentHex: string
}

export interface SpaceStarterTask {
  columnIndex: number
  title: string
  description: string
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  dueOffsetDays?: number
  labelNames?: string[]
  subtasks?: string[]
}

export interface SpaceTemplate {
  id: string
  kind: 'space'
  name: string
  defaultProjectName: string
  tagline: string
  description: string
  category: TemplateCategory
  complexity: TemplateComplexity
  defaultView: TemplateDefaultView
  featured?: boolean
  accentHex: string
  columns: string[]
  labels: Array<{ name: string; color: string }>
  starterTasks: SpaceStarterTask[]
}

export interface TaskTemplate {
  id: string
  kind: 'task'
  name: string
  tagline: string
  description: string
  category: TemplateCategory
  complexity: TemplateComplexity
  featured?: boolean
  accentHex: string
  defaultPriority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  taskTitle: string
  taskDescription: string
  subtasks: string[]
}

export type FlowSpaceTemplate = SpaceTemplate | TaskTemplate

export const TEMPLATE_CATEGORIES: readonly TemplateCategoryMeta[] = [
  { id: 'software', label: 'Software & IT', shortLabel: 'Software', accentHex: '#6366f1' },
  { id: 'marketing', label: 'Marketing & Content', shortLabel: 'Marketing', accentHex: '#f43f5e' },
  { id: 'business', label: 'Business, Sales & Freelance', shortLabel: 'Business', accentHex: '#10b981' },
  { id: 'hr', label: 'HR & Team', shortLabel: 'HR & Team', accentHex: '#8b5cf6' },
  { id: 'event', label: 'Event & Creative', shortLabel: 'Event', accentHex: '#f59e0b' },
  { id: 'personal', label: 'Personal & Education', shortLabel: 'Personal', accentHex: '#0ea5e9' }
]

export const COMPLEXITY_LABELS: Record<TemplateComplexity, string> = {
  beginner: 'เริ่มต้น',
  intermediate: 'มาตรฐาน',
  advanced: 'ขั้นสูง'
}

export const VIEW_LABELS: Record<TemplateDefaultView, string> = {
  board: 'Board',
  list: 'List',
  calendar: 'Calendar',
  overview: 'Overview'
}

export const SPACE_TEMPLATES: readonly SpaceTemplate[] = [
  // ======================== 1. SOFTWARE & IT ========================
  {
    id: 'agile-sprint',
    kind: 'space',
    name: 'Agile Sprint Board',
    defaultProjectName: 'Agile Sprint Board',
    tagline: 'วางแผนสปรินต์และติดตามงานพัฒนาแบบทีม Dev มืออาชีพ',
    description: 'โครงสร้าง 6 คอลัมน์ตั้งแต่ Backlog จนถึง Deployed พร้อมป้ายประเภทงานและการ์ดตัวอย่างสปรินต์',
    category: 'software',
    complexity: 'advanced',
    defaultView: 'board',
    featured: true,
    accentHex: '#6366f1',
    columns: ['Backlog', 'Ready', 'In Progress', 'Code Review', 'QA Testing', 'Done'],
    labels: [
      { name: 'Feature', color: '#6366f1' },
      { name: 'Bug', color: '#ef4444' },
      { name: 'Tech Debt', color: '#f59e0b' },
      { name: 'Urgent', color: '#ec4899' }
    ],
    starterTasks: [
      {
        columnIndex: 0,
        title: 'ออกแบบ API Endpoint สำหรับระบบแจ้งเตือน',
        description: 'กำหนด Schema, Validation และสิทธิ์การเข้าถึง (RBAC) ให้ครบถ้วน',
        priority: 'HIGH',
        dueOffsetDays: 5,
        labelNames: ['Feature'],
        subtasks: ['ออกแบบ Request/Response Zod Schema', 'เขียน Unit Test', 'อัปเดตเอกสาร API']
      },
      {
        columnIndex: 2,
        title: 'ปรับปรุงความเร็วการโหลดหน้า Dashboard',
        description: 'ลด Query ซ้ำซ้อนและตรวจสอบ bundle size ของหน้าหลัก',
        priority: 'MEDIUM',
        dueOffsetDays: 2,
        labelNames: ['Tech Debt'],
        subtasks: ['วัดผลเวลาโหลดเดิม', 'ปรับ Parallel Fetch']
      },
      {
        columnIndex: 3,
        title: 'ตรวจสอบบั๊กแสดงผลบนหน้าจอมือถือ',
        description: 'เช็ก horizontal overflow และการกดปุ่มบน iOS Safari',
        priority: 'URGENT',
        dueOffsetDays: 1,
        labelNames: ['Bug', 'Urgent'],
        subtasks: ['ทดสอบที่ความกว้าง 390px', 'ยืนยัน touch target >= 44px']
      }
    ]
  },
  {
    id: 'bug-tracker',
    kind: 'space',
    name: 'Bug & Issue Tracker',
    defaultProjectName: 'Bug & Issue Tracker',
    tagline: 'รวบรวม แยกความรุนแรง และไล่ปิดบั๊กแบบตาราง List ชัดเจน',
    description: 'เปิดด้วยมุมมอง List เพื่อเรียงความเร่งด่วนและตรวจสอบสถานะการแก้บั๊กได้รวดเร็ว',
    category: 'software',
    complexity: 'intermediate',
    defaultView: 'list',
    accentHex: '#ef4444',
    columns: ['แจ้งปัญหาใหม่', 'กำลังตรวจสอบ', 'กำลังแก้ไข', 'รอทดสอบ', 'ปิดเคส'],
    labels: [
      { name: 'Critical', color: '#dc2626' },
      { name: 'UI/UX', color: '#8b5cf6' },
      { name: 'Backend', color: '#0284c7' },
      { name: 'Security', color: '#d97706' }
    ],
    starterTasks: [
      {
        columnIndex: 0,
        title: '[BUG] ปุ่มบันทึกค้างเมื่อเน็ตหลุดชั่วคราว',
        description: 'ขั้นตอน: ปิดเน็ต -> กดบันทึก -> ปุ่มไม่ปลดล็อก disabled state',
        priority: 'HIGH',
        dueOffsetDays: 2,
        labelNames: ['UI/UX'],
        subtasks: ['จำลองสถานะ Offline', 'เพิ่ม try/finally ปลดล็อกปุ่ม', 'เขียนเทสต์ยืนยัน']
      },
      {
        columnIndex: 1,
        title: '[Security] ตรวจสอบ Rate Limit ของ API ค้นหา',
        description: 'ตรวจสอบการป้องกันการยิงคำขอถี่เกินกำหนดจาก IP เดียวกัน',
        priority: 'URGENT',
        dueOffsetDays: 1,
        labelNames: ['Security', 'Backend']
      }
    ]
  },
  {
    id: 'it-support',
    kind: 'space',
    name: 'IT Support & Helpdesk',
    defaultProjectName: 'IT Helpdesk',
    tagline: 'รับแจ้งปัญหาไอทีในองค์กรและติดตาม SLA แบบเป็นระบบ',
    description: 'เหมาะสำหรับทีม IT Support ที่ต้องการจัดการเคสแจ้งซ่อม บัญชีผู้ใช้ และอุปกรณ์',
    category: 'software',
    complexity: 'intermediate',
    defaultView: 'list',
    accentHex: '#0ea5e9',
    columns: ['รับแจ้งใหม่', 'กำลังวิเคราะห์', 'รอข้อมูลผู้ใช้', 'แก้ไขแล้ว'],
    labels: [
      { name: 'Hardware', color: '#64748b' },
      { name: 'Network', color: '#0ea5e9' },
      { name: 'Account', color: '#6366f1' },
      { name: 'ด่วน', color: '#ef4444' }
    ],
    starterTasks: [
      {
        columnIndex: 0,
        title: 'ขอเปิดสิทธิ์อีเมลและ VPN พนักงานใหม่',
        description: 'แผนกการตลาด เริ่มงานวันจันทร์นี้',
        priority: 'HIGH',
        dueOffsetDays: 2,
        labelNames: ['Account'],
        subtasks: ['สร้างบัญชีอีเมลองค์กร', 'ตั้งค่า 2FA และ VPN', 'ส่งคู่มือเข้าใช้งาน']
      }
    ]
  },

  // ======================== 2. MARKETING & CONTENT ========================
  {
    id: 'content-studio',
    kind: 'space',
    name: 'Content Studio & Social Media',
    defaultProjectName: 'Content Calendar',
    tagline: 'วางแผนตารางลงคอนเทนต์ TikTok, YouTube, Facebook บนปฏิทิน',
    description: 'เปิดด้วยมุมมอง Calendar ให้เห็นวันลงโพสต์ชัดเจน พร้อมสลับดู Board ขั้นตอนการผลิตได้ทันที',
    category: 'marketing',
    complexity: 'intermediate',
    defaultView: 'calendar',
    featured: true,
    accentHex: '#f43f5e',
    columns: ['ไอเดีย', 'เขียนสคริปต์', 'ถ่ายทำ/ตัดต่อ', 'รอตรวจ', 'โพสต์แล้ว'],
    labels: [
      { name: 'TikTok', color: '#0f172a' },
      { name: 'YouTube', color: '#ef4444' },
      { name: 'Facebook', color: '#2563eb' },
      { name: 'Sponsor', color: '#f59e0b' }
    ],
    starterTasks: [
      {
        columnIndex: 1,
        title: 'คลิปสั้น: 5 เทคนิคจัดตารางงานให้เสร็จไวขึ้น 2 เท่า',
        description: 'ความยาว 45-60 วินาที เน้น Hook แรงใน 3 วินาทีแรก',
        priority: 'HIGH',
        dueOffsetDays: 3,
        labelNames: ['TikTok'],
        subtasks: ['เขียนสคริปต์ + Hook', 'ถ่ายทำและใส่ซับไตเติล', 'ตั้งเวลาโพสต์ 18:00 น.']
      },
      {
        columnIndex: 2,
        title: 'รีวิวฟีเจอร์ใหม่ประจำเดือน (Full Walkthrough)',
        description: 'วิดีโอสอนใช้งานจริงแบบ Step-by-step ลง YouTube',
        priority: 'MEDIUM',
        dueOffsetDays: 7,
        labelNames: ['YouTube'],
        subtasks: ['อัดหน้าจอ 1080p 60fps', 'ออกแบบปก Thumbnail', 'ใส่ Timestamp คำอธิบาย']
      }
    ]
  },
  {
    id: 'product-launch',
    kind: 'space',
    name: 'Product Launch Campaign',
    defaultProjectName: 'Product Launch 2026',
    tagline: 'บริหารแผนเปิดตัวสินค้า/ฟีเจอร์ใหม่แบบเห็นภาพรวม KPI ครบ',
    description: 'เปิดด้วยหน้า Overview ให้ติดตามความคืบหน้าทั้งแคมเปญ ครอบคลุมตั้งแต่เตรียมสื่อจนถึงวัดผล',
    category: 'marketing',
    complexity: 'advanced',
    defaultView: 'overview',
    featured: true,
    accentHex: '#ec4899',
    columns: ['วิจัยตลาด', 'วางแผนแคมเปญ', 'ผลิตสื่อ', 'เปิดตัว', 'วัดผล'],
    labels: [
      { name: 'PR', color: '#8b5cf6' },
      { name: 'Ads', color: '#f97316' },
      { name: 'Design', color: '#ec4899' },
      { name: 'Landing Page', color: '#0ea5e9' }
    ],
    starterTasks: [
      {
        columnIndex: 1,
        title: 'กำหนด Key Message และกลุ่มเป้าหมายหลัก',
        description: 'สรุปจุดขาย 3 ข้อหลักและกลุ่มลูกค้าที่ต้องการสื่อสารในสัปดาห์เปิดตัว',
        priority: 'HIGH',
        dueOffsetDays: 4,
        labelNames: ['PR'],
        subtasks: ['วิเคราะห์คู่แข่ง 3 เจ้า', 'สรุปสโลแกนหลัก', 'อนุมัติงบโฆษณา']
      },
      {
        columnIndex: 2,
        title: 'ออกแบบ Landing Page และภาพ Banner โปรโมท',
        description: 'เตรียมชุดภาพขนาด 16:9, 1:1 และ Story 9:16',
        priority: 'HIGH',
        dueOffsetDays: 6,
        labelNames: ['Design', 'Landing Page']
      }
    ]
  },
  {
    id: 'seo-blog',
    kind: 'space',
    name: 'SEO & Blog Pipeline',
    defaultProjectName: 'SEO & Blog Hub',
    tagline: 'จัดการคีย์เวิร์ด ร่างบทความ ตรวจ SEO และกำหนดวันเผยแพร่',
    description: 'เหมาะสำหรับทีมคอนเทนต์และบล็อกเกอร์ที่ต้องการคุมคุณภาพบทความ SEO อย่างสม่ำเสมอ',
    category: 'marketing',
    complexity: 'beginner',
    defaultView: 'calendar',
    accentHex: '#14b8a6',
    columns: ['วิจัยคีย์เวิร์ด', 'ร่างบทความ', 'ตรวจ SEO', 'เผยแพร่แล้ว'],
    labels: [
      { name: 'How-to', color: '#14b8a6' },
      { name: 'Review', color: '#f59e0b' },
      { name: 'Evergreen', color: '#10b981' }
    ],
    starterTasks: [
      {
        columnIndex: 0,
        title: 'บทความ: คู่มือวางแผนงานด้วย Kanban สำหรับมือใหม่',
        description: 'Target Keyword: ระบบจัดการงาน Kanban ภาษาไทย',
        priority: 'MEDIUM',
        dueOffsetDays: 5,
        labelNames: ['How-to', 'Evergreen'],
        subtasks: ['วางโครง H1/H2/H3', 'เตรียมภาพประกอบและ Alt text', 'ตรวจ Meta Title & Description']
      }
    ]
  },

  // ======================== 3. BUSINESS, SALES & FREELANCE ========================
  {
    id: 'sales-crm',
    kind: 'space',
    name: 'Sales CRM Pipeline',
    defaultProjectName: 'Sales CRM Pipeline',
    tagline: 'ติดตามลีดลูกค้า เสนอราคา เจรจา จนถึงปิดการขายไม่หลุดมือ',
    description: 'มองเห็นมูลค่าและสถานะดีลลูกค้าทุกเจ้าในหน้าเดียว แยกป้าย Hot Lead และ Follow-up ชัดเจน',
    category: 'business',
    complexity: 'intermediate',
    defaultView: 'board',
    featured: true,
    accentHex: '#10b981',
    columns: ['ลีดใหม่', 'ติดต่อแล้ว', 'เสนอราคา', 'เจรจาต่อรอง', 'ปิดการขาย'],
    labels: [
      { name: 'Hot Lead', color: '#ef4444' },
      { name: 'Enterprise', color: '#6366f1' },
      { name: 'Follow-up', color: '#f59e0b' },
      { name: 'ปิดดีลแล้ว', color: '#10b981' }
    ],
    starterTasks: [
      {
        columnIndex: 0,
        title: 'บริษัท A — สนใจแพ็กเกจทีม 25 ผู้ใช้งาน',
        description: 'ติดต่อผ่านฟอร์มหน้าเว็บ ต้องการเดโมระบบภายในสัปดาห์นี้',
        priority: 'URGENT',
        dueOffsetDays: 2,
        labelNames: ['Hot Lead', 'Enterprise'],
        subtasks: ['โทรสอบถามความต้องการเบื้องต้น', 'นัดหมายเวลา Demo ออนไลน์', 'ส่งใบเสนอราคา']
      },
      {
        columnIndex: 2,
        title: 'สตูดิโอ B — ส่งใบเสนอราคาแพ็กเกจรายปี',
        description: 'รอฝ่ายจัดซื้อพิจารณาภายในวันศุกร์',
        priority: 'MEDIUM',
        dueOffsetDays: 4,
        labelNames: ['Follow-up']
      }
    ]
  },
  {
    id: 'client-freelance',
    kind: 'space',
    name: 'Client / Freelance Project',
    defaultProjectName: 'Client Projects',
    tagline: 'คุมงานลูกค้าตั้งแต่รับบรีฟ ส่งตรวจ แก้ไข จนถึงส่งมอบและวางบิล',
    description: 'เหมาะสำหรับฟรีแลนซ์และเอเจนซี่ ช่วยจัดการรอบ Revision และเดดไลน์ส่งมอบงานให้ชัดเจน',
    category: 'business',
    complexity: 'intermediate',
    defaultView: 'board',
    accentHex: '#059669',
    columns: ['รับบรีฟ', 'กำลังดำเนินงาน', 'ส่งตรวจรอบแรก', 'แก้ไข (Revision)', 'ส่งมอบแล้ว'],
    labels: [
      { name: 'รอชำระเงิน', color: '#f59e0b' },
      { name: 'งานด่วน', color: '#ef4444' },
      { name: 'Revision', color: '#8b5cf6' }
    ],
    starterTasks: [
      {
        columnIndex: 1,
        title: 'ออกแบบเว็บไซต์หน้าแรก — ลูกค้าแบรนด์กาแฟ',
        description: 'โทนอบอุ่น มินิมอล รองรับมือถือ ส่ง Draft แรกวันพฤหัสบดี',
        priority: 'HIGH',
        dueOffsetDays: 3,
        labelNames: ['งานด่วน'],
        subtasks: ['สรุป Moodboard กับลูกค้า', 'ออกแบบ Desktop + Mobile', 'ส่งลิงก์ให้ลูกค้าตรวจ']
      }
    ]
  },
  {
    id: 'order-fulfillment',
    kind: 'space',
    name: 'Order & Fulfillment',
    defaultProjectName: 'Order Tracker',
    tagline: 'จัดการออเดอร์ร้านค้า แพ็กของ แจ้งเลขพัสดุ แบบตาราง List ไวๆ',
    description: 'เปิดด้วยมุมมอง List สำหรับร้านค้าออนไลน์และทีมแพ็กสินค้า ลดการตกหล่นออเดอร์',
    category: 'business',
    complexity: 'beginner',
    defaultView: 'list',
    accentHex: '#f97316',
    columns: ['รับออเดอร์ใหม่', 'กำลังเตรียมสินค้า', 'จัดส่งแล้ว', 'เสร็จสิ้น'],
    labels: [
      { name: 'โอนแล้ว', color: '#10b981' },
      { name: 'COD', color: '#f59e0b' },
      { name: 'ส่งด่วน', color: '#ef4444' }
    ],
    starterTasks: [
      {
        columnIndex: 0,
        title: 'ออเดอร์ #ORD-1042 — ชุดสินค้าพรีเมียม x2',
        description: 'ที่อยู่จัดส่ง กรุงเทพฯ (ส่งด่วนภายในวัน)',
        priority: 'HIGH',
        dueOffsetDays: 1,
        labelNames: ['โอนแล้ว', 'ส่งด่วน'],
        subtasks: ['ตรวจสต็อกสินค้า', 'แพ็กกันกระแทกและติดใบปะหน้า', 'แจ้งเลขพัสดุให้ลูกค้า']
      }
    ]
  },

  // ======================== 4. HR & TEAM ========================
  {
    id: 'hiring-pipeline',
    kind: 'space',
    name: 'Hiring & Recruitment',
    defaultProjectName: 'Hiring Pipeline',
    tagline: 'คัดกรองผู้สมัคร นัดสัมภาษณ์ และติดตามสถานะแต่ละตำแหน่ง',
    description: 'ช่วยให้ทีม HR และหัวหน้าแผนกเห็นผู้สมัครทุกคนในทุกด่านโดยไม่สับสน',
    category: 'hr',
    complexity: 'intermediate',
    defaultView: 'board',
    accentHex: '#8b5cf6',
    columns: ['รับสมัครใหม่', 'คัดกรองเรซูเม่', 'นัดสัมภาษณ์', 'ยื่นข้อเสนอ', 'รับเข้าทำงาน'],
    labels: [
      { name: 'Tech', color: '#6366f1' },
      { name: 'Design', color: '#ec4899' },
      { name: 'Marketing', color: '#f59e0b' },
      { name: 'ผ่านรอบแรก', color: '#10b981' }
    ],
    starterTasks: [
      {
        columnIndex: 2,
        title: 'คุณสมชาย — ตำแหน่ง Frontend Developer',
        description: 'นัดสัมภาษณ์ Technical รอบที่ 2 เวลา 14:00 น.',
        priority: 'HIGH',
        dueOffsetDays: 2,
        labelNames: ['Tech', 'ผ่านรอบแรก'],
        subtasks: ['ส่งโจทย์ทดสอบล่วงหน้า', 'ประสานห้องประชุม/Google Meet', 'สรุปผลประเมินหลังสัมภาษณ์']
      }
    ]
  },
  {
    id: 'employee-onboarding',
    kind: 'space',
    name: 'Employee Onboarding',
    defaultProjectName: 'Onboarding Checklist',
    tagline: 'เตรียมความพร้อมพนักงานใหม่ตั้งแต่ก่อนเริ่มงานจนผ่านโปร',
    description: 'มุมมอง List ชัดเจน ลดงานตกหล่นทั้งเอกสาร HR อุปกรณ์ IT และการเทรนนิ่ง',
    category: 'hr',
    complexity: 'beginner',
    defaultView: 'list',
    accentHex: '#a855f7',
    columns: ['ก่อนเริ่มงาน', 'สัปดาห์ที่ 1', 'เดือนที่ 1', 'ผ่านทดลองงาน'],
    labels: [
      { name: 'เอกสาร HR', color: '#8b5cf6' },
      { name: 'อุปกรณ์ IT', color: '#0ea5e9' },
      { name: 'Training', color: '#10b981' }
    ],
    starterTasks: [
      {
        columnIndex: 0,
        title: 'เตรียมสัญญาจ้าง อุปกรณ์ และบัญชีระบบให้พนักงานใหม่',
        description: 'ตรวจสอบให้พร้อมล่วงหน้าอย่างน้อย 2 วันทำการ',
        priority: 'HIGH',
        dueOffsetDays: 3,
        labelNames: ['เอกสาร HR', 'อุปกรณ์ IT'],
        subtasks: ['เตรียมโน้ตบุ๊กและบัตรพนักงาน', 'เชิญเข้า FlowSpace และอีเมลทีม', 'จัดตารางปฐมนิเทศวันแรก']
      }
    ]
  },

  // ======================== 5. EVENT & CREATIVE ========================
  {
    id: 'event-planner',
    kind: 'space',
    name: 'Event & Conference Planner',
    defaultProjectName: 'Event Planner',
    tagline: 'วางแผนจัดอีเวนต์ สัมมนา หรืองานเปิดตัวครบทุกกำหนดการ',
    description: 'เปิดด้วยมุมมอง Calendar คุมไทม์ไลน์วันงาน ประสานงานสถานที่ วิทยากร และทีมหน้างาน',
    category: 'event',
    complexity: 'advanced',
    defaultView: 'calendar',
    featured: true,
    accentHex: '#f59e0b',
    columns: ['วางแผน & งบ', 'ประสานงาน/สถานที่', 'โปรโมท', 'เตรียมหน้างาน', 'สรุปงาน'],
    labels: [
      { name: 'งบประมาณ', color: '#10b981' },
      { name: 'สถานที่', color: '#f59e0b' },
      { name: 'วิทยากร', color: '#6366f1' },
      { name: 'สื่อ/PR', color: '#ec4899' }
    ],
    starterTasks: [
      {
        columnIndex: 1,
        title: 'ยืนยันสถานที่ ระบบเสียง และอาหารว่างผู้เข้าร่วม',
        description: 'รองรับผู้เข้าร่วม 120 คน เช็กพื้นที่จอดรถและจุดลงทะเบียน',
        priority: 'URGENT',
        dueOffsetDays: 5,
        labelNames: ['สถานที่', 'งบประมาณ'],
        subtasks: ['เซ็นสัญญาจองห้องประชุม', 'ทดสอบไมค์และโปรเจกเตอร์', 'สรุปจำนวนอาหารว่าง']
      },
      {
        columnIndex: 2,
        title: 'เปิดหน้าลงทะเบียนและยิงโพสต์โปรโมทชุดแรก',
        description: 'ตั้งเป้าผู้ลงทะเบียน 80 คนในสัปดาห์แรก',
        priority: 'HIGH',
        dueOffsetDays: 3,
        labelNames: ['สื่อ/PR']
      }
    ]
  },
  {
    id: 'design-studio',
    kind: 'space',
    name: 'Design & UI/UX Studio',
    defaultProjectName: 'UI/UX Design Hub',
    tagline: 'จัดการคำขอออกแบบ Wireframe, UI, Prototype และส่งต่อ Dev',
    description: 'แยกขั้นตอนชัดเจนตั้งแต่รับบรีฟจนถึง Handoff ลดการแก้ซ้ำซ้อนระหว่างดีไซน์กับเดฟ',
    category: 'event',
    complexity: 'intermediate',
    defaultView: 'board',
    accentHex: '#d946ef',
    columns: ['รับบรีฟ', 'Wireframe', 'UI Design', 'Review', 'ส่งต่อ Dev'],
    labels: [
      { name: 'Mobile', color: '#0ea5e9' },
      { name: 'Web', color: '#6366f1' },
      { name: 'Design System', color: '#d946ef' },
      { name: 'Prototype', color: '#f59e0b' }
    ],
    starterTasks: [
      {
        columnIndex: 1,
        title: 'ออกแบบหน้า Onboarding สำหรับผู้ใช้ใหม่',
        description: 'เน้น 3 ขั้นตอนสั้นๆ ใช้งานง่ายทั้งมือถือและเดสก์ท็อป',
        priority: 'MEDIUM',
        dueOffsetDays: 4,
        labelNames: ['Mobile', 'Web'],
        subtasks: ['ร่าง User Flow', 'ทำ Interactive Prototype', 'รีวิวกับทีม Product']
      }
    ]
  },

  // ======================== 6. PERSONAL & EDUCATION ========================
  {
    id: 'study-planner',
    kind: 'space',
    name: 'Study & Exam Planner',
    defaultProjectName: 'แผนอ่านหนังสือสอบ',
    tagline: 'จัดตารางอ่านหนังสือ ทบทวนบทเรียน และนับถอยหลังวันสอบ',
    description: 'เปิดด้วยมุมมอง Calendar ให้วางแผนวันอ่านหนังสือและวันสอบได้อย่างไม่ตกหล่น',
    category: 'personal',
    complexity: 'beginner',
    defaultView: 'calendar',
    featured: true,
    accentHex: '#0ea5e9',
    columns: ['บทที่ต้องอ่าน', 'กำลังทบทวน', 'ทำแบบฝึกหัด', 'เข้าใจแล้ว'],
    labels: [
      { name: 'สอบกลางภาค', color: '#f59e0b' },
      { name: 'สอบปลายภาค', color: '#ef4444' },
      { name: 'สรุปโน้ต', color: '#0ea5e9' }
    ],
    starterTasks: [
      {
        columnIndex: 0,
        title: 'ทบทวนบทที่ 1–3 และทำสรุป Mindmap',
        description: 'เน้นหัวข้อออกสอบบ่อยและลองทำข้อสอบเก่า 2 ชุด',
        priority: 'HIGH',
        dueOffsetDays: 3,
        labelNames: ['สอบกลางภาค', 'สรุปโน้ต'],
        subtasks: ['อ่านสไลด์สรุป', 'จดสูตรสำคัญลงกระดาษ 1 หน้า', 'จับเวลาทำข้อสอบเก่า']
      }
    ]
  },
  {
    id: 'personal-goals',
    kind: 'space',
    name: 'Personal Goals & Weekly Plan',
    defaultProjectName: 'เป้าหมายส่วนตัว',
    tagline: 'ตั้งเป้าหมายรายเดือนและติดตามความคืบหน้าชีวิตประจำวัน',
    description: 'เปิดด้วยหน้า Overview ให้เห็นภาพรวมความสำเร็จและเปอร์เซ็นต์เป้าหมายที่ทำได้แล้ว',
    category: 'personal',
    complexity: 'beginner',
    defaultView: 'overview',
    accentHex: '#06b6d4',
    columns: ['เป้าหมายเดือนนี้', 'ทำสัปดาห์นี้', 'กำลังทำ', 'สำเร็จแล้ว'],
    labels: [
      { name: 'สุขภาพ', color: '#10b981' },
      { name: 'การเงิน', color: '#f59e0b' },
      { name: 'พัฒนาตัวเอง', color: '#6366f1' }
    ],
    starterTasks: [
      {
        columnIndex: 1,
        title: 'ออกกำลังกายสัปดาห์ละ 3 วัน + สรุปรายรับรายจ่าย',
        description: 'สร้างนิสัยสม่ำเสมอโดยไม่กดดันตัวเองเกินไป',
        priority: 'MEDIUM',
        dueOffsetDays: 6,
        labelNames: ['สุขภาพ', 'การเงิน'],
        subtasks: ['วิ่งหรือเดินเร็ว 30 นาที (วันอังคาร)', 'วิ่งหรือเดินเร็ว 30 นาที (วันพฤหัส)', 'อัปเดตตารางออมเงินปลายสัปดาห์']
      }
    ]
  },
  {
    id: 'kanban-standard',
    kind: 'space',
    name: 'Kanban พื้นฐาน (Standard)',
    defaultProjectName: 'My Workspace',
    tagline: 'บอร์ดคานบันมาตรฐาน 3 คอลัมน์ เรียบง่าย ใช้ได้กับทุกงาน',
    description: 'โครงสร้างมาตรฐาน To Do → Doing → Done เหมาะสำหรับเริ่มต้นเร็วโดยไม่ซับซ้อน',
    category: 'personal',
    complexity: 'beginner',
    defaultView: 'board',
    accentHex: '#d97706',
    columns: ['To Do', 'Doing', 'Done'],
    labels: [
      { name: 'งานสำคัญ', color: '#ef4444' },
      { name: 'ทั่วไป', color: '#d97706' }
    ],
    starterTasks: [
      {
        columnIndex: 0,
        title: 'เริ่มต้นจัดระเบียบงานแรกของคุณใน FlowSpace',
        description: 'ลองลากการ์ดนี้ข้ามคอลัมน์ หรือกดเพิ่มเพื่อนร่วมทีมด้วยรหัสเชิญ 6 หลัก',
        priority: 'MEDIUM',
        labelNames: ['ทั่วไป'],
        subtasks: ['ปรับชื่อคอลัมน์ตามที่ต้องการ', 'สร้างการ์ดงานจริงใบแรก']
      }
    ]
  }
]

export const TASK_TEMPLATES: readonly TaskTemplate[] = [
  {
    id: 'task-event-promotion',
    kind: 'task',
    name: 'Event Promotion',
    tagline: 'เช็คลิสต์โปรโมทอีเวนต์ครบทุกช่องทางตั้งแต่ต้นจนจบงาน',
    description: 'การ์ดงานสำเร็จรูปพร้อมโครงข้อมูลงบประมาณและ 8 ข้อย่อยสำหรับทีมโปรโมทอีเวนต์',
    category: 'event',
    complexity: 'beginner',
    featured: true,
    accentHex: '#8b5cf6',
    defaultPriority: 'HIGH',
    taskTitle: 'Event Promotion — แผนโปรโมทงาน',
    taskDescription: 'งบประมาณ (Budget): ระบุงบ\nประเภทงาน (Event Type): สัมมนา / เวิร์กชอป\nกลุ่มเป้าหมาย: ระบุกลุ่มผู้เข้าร่วม\nหมายเหตุ: ใส่ลิงก์ลงทะเบียนและสื่อประกอบ',
    subtasks: [
      'ตั้งค่าแคมเปญและกำหนดคีย์ข้อความหลัก',
      'ส่งข้อความโปรโมทให้ทีมกราฟิกออกแบบภาพ',
      'ตั้งหน้าลงทะเบียน (Registration Page) และทดสอบฟอร์ม',
      'จองช่างภาพและทีมบันทึกวิดีโอหน้างาน',
      'โพสต์โปรโมทชุดที่ 1 (เปิดตัว + Early Bird)',
      'โพสต์โปรโมทชุดที่ 2 (แนะนำวิทยากร/ไฮไลต์)',
      'ส่งอีเมลแจ้งเตือนผู้ลงทะเบียนก่อนวันงาน 24 ชม.',
      'สรุปผลและแชร์ภาพบรรยากาศหลังจบงาน (Event Summary)'
    ]
  },
  {
    id: 'task-bug-report',
    kind: 'task',
    name: 'Bug Report & Fix',
    tagline: 'โครงแจ้งบั๊กและขั้นตอนไล่แก้แบบมืออาชีพไม่ตกหล่น',
    description: 'เติมโครงสร้างขั้นตอนการเกิดปัญหา ผลที่คาดหวัง และเช็คลิสต์การแก้ไขพร้อมเขียนเทสต์',
    category: 'software',
    complexity: 'beginner',
    featured: true,
    accentHex: '#ef4444',
    defaultPriority: 'URGENT',
    taskTitle: '[BUG] ระบุอาการผิดปกติที่พบ',
    taskDescription: 'สภาพแวดล้อม (Browser / Device): \nขั้นตอนการเกิดปัญหา (Steps to Reproduce):\n1. \n2. \nผลที่คาดหวัง (Expected): \nผลที่เกิดขึ้นจริง (Actual): ',
    subtasks: [
      'จำลองปัญหา (Reproduce) ให้เกิดขึ้นซ้ำได้จริง',
      'ระบุสาเหตุหลัก (Root Cause) และไฟล์ที่เกี่ยวข้อง',
      'แก้ไขโค้ดและตรวจผลกระทบข้างเคียง',
      'เขียน Regression Test กันบั๊กกลับมาซ้ำ',
      'ยืนยันผลการแก้บน Build จริงและปิดเคส'
    ]
  },
  {
    id: 'task-release-checklist',
    kind: 'task',
    name: 'Release Checklist',
    tagline: 'เช็คลิสต์ก่อนปล่อยเวอร์ชันขึ้น Production อย่างมั่นใจ',
    description: 'ลดความเสี่ยง Deploy พังด้วยรายการตรวจ Build, Migration, Env และ Smoke Test',
    category: 'software',
    complexity: 'intermediate',
    accentHex: '#6366f1',
    defaultPriority: 'HIGH',
    taskTitle: 'Release Checklist — เตรียมปล่อยเวอร์ชันใหม่',
    taskDescription: 'เวอร์ชัน: vX.Y.Z\nBranch ต้นทาง: develop -> main\nผู้รับผิดชอบตรวจปล่อย: ',
    subtasks: [
      'ตรวจสอบ git diff และลบโค้ด/ไฟล์ชั่วคราวที่ไม่ใช้',
      'รัน Production Build ผ่าน 0 errors',
      'รัน Automated E2E / QA Suite ผ่านครบทุกข้อ',
      'ตรวจสอบ Environment Variables และฐานข้อมูลให้ตรงกับ Production',
      'Merge เข้า main และสร้าง Release Tag',
      'ทำ Smoke Test บนเว็บจริงหลัง Deploy เสร็จ'
    ]
  },
  {
    id: 'task-email-campaign',
    kind: 'task',
    name: 'Email Campaign',
    tagline: 'วางแผนและทดสอบอีเมลมาร์เก็ตติ้งก่อนกดส่งถึงลูกค้า',
    description: 'ครอบคลุมตั้งแต่คัดรายชื่อกลุ่มเป้าหมาย เขียนหัวข้อ ทดสอบแสดงผล ไปจนถึงวัดอัตราเปิดอ่าน',
    category: 'marketing',
    complexity: 'beginner',
    accentHex: '#f43f5e',
    defaultPriority: 'MEDIUM',
    taskTitle: 'Email Campaign — แคมเปญส่งอีเมลประจำเดือน',
    taskDescription: 'กลุ่มผู้รับ (Segment): \nวันเวลาที่ตั้งส่ง: \nเป้าหมาย (Open Rate / CTR): ',
    subtasks: [
      'คัดแยกกลุ่มรายชื่อผู้รับและตัดอีเมลซ้ำ',
      'ร่างหัวข้ออีเมล (Subject Line) และข้อความหลัก',
      'เตรียมภาพแบนเนอร์และปุ่ม CTA พร้อมลิงก์ UTM',
      'ส่งอีเมลทดสอบเช็กการแสดงผลทั้ง Desktop และ Mobile',
      'ตั้งเวลาส่งจริงและบันทึกผลหลังผ่านไป 48 ชม.'
    ]
  },
  {
    id: 'task-content-production',
    kind: 'task',
    name: 'Content Production Brief',
    tagline: 'เช็คลิสต์ผลิตคอนเทนต์ 1 ชิ้นตั้งแต่ไอเดียจนลงทุกแพลตฟอร์ม',
    description: 'เหมาะสำหรับครีเอเตอร์และทีมการตลาดที่ผลิตคลิปหรือบทความเป็นประจำ',
    category: 'marketing',
    complexity: 'beginner',
    accentHex: '#f59e0b',
    defaultPriority: 'MEDIUM',
    taskTitle: 'ผลิตคอนเทนต์: ระบุชื่อตอน/หัวข้อ',
    taskDescription: 'แพลตฟอร์ม: TikTok / YouTube / Facebook\nกลุ่มเป้าหมาย: \nCall-to-Action (CTA): ',
    subtasks: [
      'สรุป Hook เปิดเรื่องและโครงสคริปต์',
      'ถ่ายทำ / บันทึกเสียง / อัดหน้าจอ',
      'ตัดต่อ ใส่ซับไตเติล และปรับระดับเสียง',
      'ออกแบบภาพปก (Thumbnail) และเขียนแคปชัน + แฮชแท็ก',
      'ตรวจความถูกต้องและตั้งเวลาเผยแพร่',
      'ตอบคอมเมนต์ช่วงชั่วโมงแรกหลังโพสต์'
    ]
  },
  {
    id: 'task-client-brief',
    kind: 'task',
    name: 'Client Project Kickoff',
    tagline: 'เช็คลิสต์เปิดโปรเจกต์ลูกค้าใหม่ไม่ให้ตกหล่นขอบเขตงาน',
    description: 'รวบรวมเอกสาร สัญญา มัดจำ ไฟล์แบรนด์ และตารางส่งมอบในใบเดียว',
    category: 'business',
    complexity: 'intermediate',
    accentHex: '#10b981',
    defaultPriority: 'HIGH',
    taskTitle: 'Kickoff โปรเจกต์ลูกค้าใหม่: ระบุชื่อลูกค้า',
    taskDescription: 'ผู้ติดต่อหลัก: \nขอบเขตงาน (Scope): \nกำหนดส่งมอบ: \nเงื่อนไขการชำระเงิน: ',
    subtasks: [
      'สรุปขอบเขตงานและจำนวนรอบแก้ไข (Revision)',
      'ส่งใบเสนอราคา/สัญญาและรับยืนยันมัดจำ',
      'ขอไฟล์โลโก้ ฟอนต์ และ Brand Guideline จากลูกค้า',
      'กำหนดวันส่งตรวจ Draft แรกและวันส่งมอบจริง',
      'เชิญลูกค้าเข้าบอร์ดหรือช่องทางอัปเดตงาน'
    ]
  },
  {
    id: 'task-employee-onboarding',
    kind: 'task',
    name: 'New Hire Onboarding',
    tagline: 'เช็คลิสต์รับพนักงานใหม่ 1 คนครบทั้ง HR, IT และทีม',
    description: 'ใช้สร้างการ์ดต่อพนักงานใหม่ 1 คนเพื่อตามสถานะการเตรียมความพร้อมได้ครบถ้วน',
    category: 'hr',
    complexity: 'beginner',
    accentHex: '#a855f7',
    defaultPriority: 'MEDIUM',
    taskTitle: 'Onboarding พนักงานใหม่: ระบุชื่อ-ตำแหน่ง',
    taskDescription: 'วันเริ่มงาน: \nแผนก/หัวหน้าทีม: \nพี่เลี้ยง (Buddy): ',
    subtasks: [
      'เก็บเอกสารส่วนตัวและเซ็นสัญญาจ้าง',
      'เตรียมอุปกรณ์คอมพิวเตอร์และสิทธิ์บัญชีอีเมล/ระบบงาน',
      'ปฐมนิเทศวัฒนธรรมองค์กรและคู่มือการทำงาน',
      'แนะนำสมาชิกในทีมและมอบหมายงานเริ่มต้นสัปดาห์แรก',
      'นัด Check-in พูดคุยรับฟีดแบ็กครบ 30 วัน'
    ]
  },
  {
    id: 'task-meeting-actions',
    kind: 'task',
    name: 'Meeting Notes & Actions',
    tagline: 'บันทึกสรุปการประชุมพร้อมรายการงานที่ต้องตามต่อทันที',
    description: 'เปลี่ยนการประชุมให้เกิดผลจริงด้วยโครงบันทึกมติที่ประชุมและ Action Items',
    category: 'personal',
    complexity: 'beginner',
    accentHex: '#0ea5e9',
    defaultPriority: 'MEDIUM',
    taskTitle: 'สรุปการประชุม: ระบุหัวข้อและวันที่',
    taskDescription: 'ผู้เข้าร่วมประชุม: \nประเด็นสำคัญที่หารือ:\n- \nมติที่ประชุม (Decisions):\n- ',
    subtasks: [
      'สรุปประเด็นสำคัญและมติที่ประชุม',
      'ระบุผู้รับผิดชอบและกำหนดส่งของแต่ละงาน',
      'แชร์สรุปการประชุมให้ผู้เกี่ยวข้องทุกคน',
      'ติดตามความคืบหน้าก่อนการประชุมครั้งถัดไป'
    ]
  }
]

export const ALL_TEMPLATES: readonly FlowSpaceTemplate[] = [
  ...SPACE_TEMPLATES,
  ...TASK_TEMPLATES
]

export function findSpaceTemplateById(id?: string | null): SpaceTemplate | undefined {
  if (!id) return undefined
  return SPACE_TEMPLATES.find(t => t.id === id)
}

export function findTaskTemplateById(id?: string | null): TaskTemplate | undefined {
  if (!id) return undefined
  return TASK_TEMPLATES.find(t => t.id === id)
}
