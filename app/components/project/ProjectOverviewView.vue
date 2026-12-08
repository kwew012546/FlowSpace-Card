<!-- app/components/project/ProjectOverviewView.vue -->
<template>
  <div class="shrink-0 lg:shrink lg:flex-1 lg:min-h-0 lg:overflow-y-auto px-3 sm:px-6 py-4 sm:py-5">
    <div class="max-w-6xl mx-auto space-y-5 pb-6">
      <!-- Top KPI Cards -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div class="rounded-2xl bg-white/95 dark:bg-slate-900/90 border border-amber-200/80 dark:border-slate-800 p-4 shadow-2xs">
          <p class="text-[11px] font-extrabold text-stone-400 uppercase tracking-wider">การ์ดงานทั้งหมด</p>
          <p class="text-2xl sm:text-3xl font-black text-stone-900 dark:text-white tabular-nums mt-1">{{ tasks.length }}</p>
          <p class="text-[11px] font-semibold text-stone-500 dark:text-slate-400 mt-1">กระจายใน {{ columns.length }} คอลัมน์</p>
        </div>

        <div class="rounded-2xl bg-white/95 dark:bg-slate-900/90 border border-emerald-200/80 dark:border-emerald-500/30 p-4 shadow-2xs">
          <p class="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">ความคืบหน้างานย่อย</p>
          <div class="flex items-baseline gap-2 mt-1">
            <p class="text-2xl sm:text-3xl font-black text-emerald-700 dark:text-emerald-300 tabular-nums">{{ subtaskPercent }}%</p>
            <span class="text-xs font-bold text-stone-400 tabular-nums">({{ subtaskDone }}/{{ subtaskTotal }})</span>
          </div>
          <div class="w-full h-1.5 rounded-full bg-stone-100 dark:bg-slate-800 mt-2 overflow-hidden">
            <div class="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-300" :style="{ width: `${subtaskPercent}%` }"></div>
          </div>
        </div>

        <div class="rounded-2xl bg-white/95 dark:bg-slate-900/90 border border-rose-200/80 dark:border-rose-500/30 p-4 shadow-2xs">
          <p class="text-[11px] font-extrabold text-rose-500 uppercase tracking-wider">เลยกำหนดส่ง</p>
          <p class="text-2xl sm:text-3xl font-black text-rose-600 dark:text-rose-400 tabular-nums mt-1">{{ overdueTasks.length }}</p>
          <p class="text-[11px] font-semibold text-stone-500 dark:text-slate-400 mt-1">เร่งด่วนที่สุด (Urgent): {{ urgentTasks.length }}</p>
        </div>

        <div class="rounded-2xl bg-white/95 dark:bg-slate-900/90 border border-indigo-200/80 dark:border-indigo-500/30 p-4 shadow-2xs">
          <p class="text-[11px] font-extrabold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">สมาชิก &amp; ไฟล์แนบ</p>
          <p class="text-2xl sm:text-3xl font-black text-stone-900 dark:text-white tabular-nums mt-1">{{ members.length }}</p>
          <p class="text-[11px] font-semibold text-stone-500 dark:text-slate-400 mt-1">ไฟล์แนบรวม {{ allAttachments.length }} ไฟล์</p>
        </div>
      </div>

      <!-- Main 2-Column Bento Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        <!-- Left Column (7 cols): Status Distribution + Urgent/Overdue Focus -->
        <div class="lg:col-span-7 space-y-4 sm:space-y-5">
          <!-- Column Status Breakdown -->
          <section class="rounded-2xl bg-white/95 dark:bg-slate-900/90 border border-amber-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs">
            <div class="flex items-center justify-between gap-2 mb-4">
              <h2 class="text-sm font-black text-stone-900 dark:text-white flex items-center gap-2">
                <span>📊</span>
                <span>สถานะงานแยกตามคอลัมน์</span>
              </h2>
              <button
                type="button"
                @click="$emit('switch-view', 'board')"
                class="text-xs font-extrabold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
              >
                เปิดกระดาน Board →
              </button>
            </div>

            <div v-if="columns.length === 0" class="py-6 text-center text-xs text-stone-400">
              ยังไม่มีคอลัมน์ในโปรเจกต์นี้
            </div>
            <div v-else class="space-y-3">
              <div v-for="(col, idx) in columnStats" :key="col.id" class="space-y-1">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-bold text-stone-700 dark:text-slate-200 flex items-center gap-2 min-w-0">
                    <span class="w-2.5 h-2.5 rounded-full shrink-0" :class="getColDotClass(idx)"></span>
                    <span class="truncate">{{ col.title }}</span>
                  </span>
                  <span class="font-extrabold text-stone-500 dark:text-slate-400 tabular-nums shrink-0">
                    {{ col.count }} การ์ด ({{ col.percent }}%)
                  </span>
                </div>
                <div class="w-full h-2 rounded-full bg-stone-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    class="h-full rounded-full transition-all duration-300"
                    :class="getColBarClass(idx)"
                    :style="{ width: `${col.percent}%` }"
                  ></div>
                </div>
              </div>
            </div>
          </section>

          <!-- Urgent & Overdue Attention List -->
          <section class="rounded-2xl bg-white/95 dark:bg-slate-900/90 border border-amber-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs">
            <div class="flex items-center justify-between gap-2 mb-3.5">
              <h2 class="text-sm font-black text-stone-900 dark:text-white flex items-center gap-2">
                <span>🔥</span>
                <span>งานที่ต้องโฟกัส (เร่งด่วน / เลยกำหนด)</span>
              </h2>
              <button
                type="button"
                @click="$emit('switch-view', 'list')"
                class="text-xs font-extrabold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
              >
                ดูทั้งหมดใน List →
              </button>
            </div>

            <div v-if="focusTasks.length === 0" class="py-6 text-center">
              <p class="text-xs font-bold text-emerald-600 dark:text-emerald-400">เยี่ยมมาก! ไม่มีงานเร่งด่วนหรือเลยกำหนดค้างอยู่</p>
            </div>
            <div v-else class="divide-y divide-stone-100 dark:divide-slate-800">
              <button
                v-for="task in focusTasks.slice(0, 6)"
                :key="task.id"
                type="button"
                @click="$emit('open-task', task)"
                class="w-full py-2.5 px-2 -mx-2 rounded-xl hover:bg-amber-50/70 dark:hover:bg-slate-800/80 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <div class="min-w-0 flex-1">
                  <p class="text-xs font-bold text-stone-800 dark:text-slate-100 truncate">{{ task.title }}</p>
                  <p class="text-[11px] text-stone-400 mt-0.5 flex items-center gap-2">
                    <span>{{ getColumnTitle(task.columnId) }}</span>
                    <span v-if="task.assignee">• @{{ task.assignee.username }}</span>
                  </p>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <span
                    v-if="task.priority === 'URGENT'"
                    class="text-[10px] font-black px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                  >
                    URGENT
                  </span>
                  <span
                    v-if="task.dueDate"
                    class="text-[10px] font-bold px-2 py-0.5 rounded-md tabular-nums"
                    :class="isOverdue(task.dueDate) ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300' : 'bg-stone-100 text-stone-600 dark:bg-slate-800 dark:text-slate-300'"
                  >
                    {{ formatDate(task.dueDate) }}
                  </span>
                </div>
              </button>
            </div>
          </section>
        </div>

        <!-- Right Column (5 cols): Project Files Vault (R2) + Team Roster -->
        <div class="lg:col-span-5 space-y-4 sm:space-y-5">
          <!-- Project Files Hub (Aggregated from Task Attachments on Cloudflare R2) -->
          <section class="rounded-2xl bg-white/95 dark:bg-slate-900/90 border border-amber-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs">
            <div class="flex items-center justify-between gap-2 mb-3.5">
              <h2 class="text-sm font-black text-stone-900 dark:text-white flex items-center gap-2">
                <span>📁</span>
                <span>คลังไฟล์ของโปรเจกต์</span>
              </h2>
              <span class="text-[11px] font-bold text-stone-400 tabular-nums">{{ allAttachments.length }} ไฟล์</span>
            </div>

            <div v-if="allAttachments.length === 0" class="py-6 text-center text-xs text-stone-400">
              ยังไม่มีไฟล์แนบในโปรเจกต์นี้ (แนบไฟล์ได้จากการเปิดการ์ดงาน)
            </div>
            <div v-else class="space-y-2 max-h-64 overflow-y-auto pr-1">
              <a
                v-for="file in allAttachments"
                :key="file.id"
                :href="file.filePath"
                target="_blank"
                rel="noopener noreferrer"
                class="p-2.5 rounded-xl bg-stone-50/90 dark:bg-slate-950/60 hover:bg-amber-50/70 dark:hover:bg-slate-800/80 border border-stone-200/70 dark:border-slate-800 flex items-center justify-between gap-2.5 transition-colors"
              >
                <div class="min-w-0 flex-1">
                  <p class="text-xs font-bold text-stone-800 dark:text-slate-100 truncate">{{ file.fileName }}</p>
                  <p class="text-[10px] text-stone-400 truncate mt-0.5">
                    จากการ์ด: {{ file.taskTitle }} • {{ formatFileSize(file.fileSize) }}
                  </p>
                </div>
                <span class="text-xs font-bold text-amber-700 dark:text-amber-400 shrink-0">เปิด ↗</span>
              </a>
            </div>
          </section>

          <!-- Team Roster -->
          <section class="rounded-2xl bg-white/95 dark:bg-slate-900/90 border border-amber-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-2xs">
            <div class="flex items-center justify-between gap-2 mb-3.5">
              <h2 class="text-sm font-black text-stone-900 dark:text-white flex items-center gap-2">
                <span>👥</span>
                <span>สมาชิกใน Space</span>
              </h2>
              <span class="text-[11px] font-bold text-stone-400 tabular-nums">{{ members.length }} คน</span>
            </div>

            <div class="space-y-2 max-h-60 overflow-y-auto pr-1">
              <div
                v-for="m in members"
                :key="m.id"
                class="flex items-center justify-between gap-2.5 py-1.5"
              >
                <div class="flex items-center gap-2.5 min-w-0">
                  <div class="w-7 h-7 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 text-white text-[11px] font-black flex items-center justify-center uppercase shrink-0">
                    {{ (m.user?.username || '?').charAt(0) }}
                  </div>
                  <div class="min-w-0">
                    <p class="text-xs font-bold text-stone-800 dark:text-slate-100 truncate">{{ m.user?.username }}</p>
                    <p class="text-[10px] text-stone-400 truncate">{{ m.user?.email }}</p>
                  </div>
                </div>
                <span
                  class="text-[10px] font-extrabold px-2 py-0.5 rounded-md shrink-0"
                  :class="m.user?.id === ownerId
                    ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300'
                    : 'bg-stone-100 text-stone-600 dark:bg-slate-800 dark:text-slate-300'"
                >
                  {{ m.user?.id === ownerId ? 'Owner' : (m.role?.name || 'Member') }}
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  columns: any[]
  tasks: any[]
  members: any[]
  ownerId: number | null
}>()

defineEmits<{
  (e: 'open-task', task: any): void
  (e: 'switch-view', view: 'board' | 'list' | 'calendar' | 'overview'): void
}>()

const isOverdue = (dueDateStr: string | null) => {
  if (!dueDateStr) return false
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const due = new Date(dueDateStr)
  due.setHours(0, 0, 0, 0)
  return due < now
}

const formatDate = (dueDateStr: string) => {
  const d = new Date(dueDateStr)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })
}

const formatFileSize = (bytes: number) => {
  if (!bytes || bytes <= 0) return '0 KB'
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const subtaskTotal = computed(() =>
  props.tasks.reduce((acc, t) => acc + (t.subtasks?.length || 0), 0)
)
const subtaskDone = computed(() =>
  props.tasks.reduce((acc, t) => acc + (t.subtasks?.filter((s: any) => s.isCompleted).length || 0), 0)
)
const subtaskPercent = computed(() =>
  subtaskTotal.value === 0 ? 0 : Math.round((subtaskDone.value / subtaskTotal.value) * 100)
)

const overdueTasks = computed(() => props.tasks.filter(t => isOverdue(t.dueDate)))
const urgentTasks = computed(() => props.tasks.filter(t => t.priority === 'URGENT'))

const focusTasks = computed(() => {
  return props.tasks
    .filter(t => t.priority === 'URGENT' || isOverdue(t.dueDate))
    .sort((a, b) => {
      const aUrgent = a.priority === 'URGENT' ? 0 : 1
      const bUrgent = b.priority === 'URGENT' ? 0 : 1
      if (aUrgent !== bUrgent) return aUrgent - bUrgent
      const aTime = a.dueDate ? new Date(a.dueDate).getTime() : Infinity
      const bTime = b.dueDate ? new Date(b.dueDate).getTime() : Infinity
      return aTime - bTime
    })
})

const columnStats = computed(() => {
  const total = props.tasks.length || 1
  return props.columns.map(col => {
    const count = props.tasks.filter(t => t.columnId === col.id).length
    return {
      id: col.id,
      title: col.title,
      count,
      percent: props.tasks.length === 0 ? 0 : Math.round((count / total) * 100)
    }
  })
})

const allAttachments = computed(() => {
  const files: any[] = []
  for (const t of props.tasks) {
    if (Array.isArray(t.attachments)) {
      for (const att of t.attachments) {
        files.push({ ...att, taskTitle: t.title, taskId: t.id })
      }
    }
  }
  return files.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
})

const getColumnTitle = (columnId: number) => {
  return props.columns.find(c => c.id === columnId)?.title || '-'
}

const colDots = ['bg-stone-500', 'bg-amber-500', 'bg-violet-500', 'bg-sky-500', 'bg-emerald-500', 'bg-rose-500']
const colBars = ['bg-stone-500', 'bg-amber-500', 'bg-violet-500', 'bg-sky-500', 'bg-emerald-500', 'bg-rose-500']
const getColDotClass = (idx: number) => colDots[idx % colDots.length]
const getColBarClass = (idx: number) => colBars[idx % colBars.length]
</script>
