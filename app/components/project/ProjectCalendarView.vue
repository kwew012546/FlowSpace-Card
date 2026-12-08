<!-- app/components/project/ProjectCalendarView.vue -->
<template>
  <div class="shrink-0 lg:shrink lg:flex-1 lg:min-h-0 lg:overflow-y-auto px-3 sm:px-6 py-4">
    <div class="max-w-7xl mx-auto grid grid-cols-1 xl:grid-cols-12 gap-4 pb-6">
      <!-- Calendar Main Area (9 cols) -->
      <section class="xl:col-span-9 rounded-2xl bg-white/95 dark:bg-slate-900/90 border border-amber-200/80 dark:border-slate-800 shadow-2xs overflow-hidden flex flex-col">
        <!-- Calendar Toolbar -->
        <div class="px-4 py-3 bg-[#faf5ec]/90 dark:bg-slate-950/60 border-b border-amber-200/60 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="goToToday"
              class="min-h-[36px] px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-amber-50 dark:hover:bg-slate-800 border border-amber-200/90 dark:border-slate-700 text-xs font-extrabold text-stone-700 dark:text-slate-200 cursor-pointer"
            >
              วันนี้
            </button>
            <div class="flex items-center gap-1">
              <button
                type="button"
                @click="shiftMonth(-1)"
                class="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 hover:bg-amber-50 dark:hover:bg-slate-800 border border-stone-200/80 dark:border-slate-700 flex items-center justify-center text-stone-600 dark:text-slate-300 cursor-pointer"
                aria-label="เดือนก่อนหน้า"
              >
                ‹
              </button>
              <button
                type="button"
                @click="shiftMonth(1)"
                class="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 hover:bg-amber-50 dark:hover:bg-slate-800 border border-stone-200/80 dark:border-slate-700 flex items-center justify-center text-stone-600 dark:text-slate-300 cursor-pointer"
                aria-label="เดือนถัดไป"
              >
                ›
              </button>
            </div>
            <h2 class="text-sm sm:text-base font-black text-stone-900 dark:text-white ml-1">
              {{ currentMonthLabel }}
            </h2>
          </div>

          <p class="text-[11px] font-semibold text-stone-400 hidden sm:block">
            {{ canEdit ? 'ลากการ์ดจากแถบขวาหรือวันที่อื่นมาวางเพื่อตั้งวันส่งได้ทันที' : 'คลิกที่การ์ดเพื่อดูรายละเอียด' }}
          </p>
        </div>

        <!-- Day of Week Header -->
        <div class="grid grid-cols-7 border-b border-stone-200/80 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-950/30">
          <div
            v-for="day in weekDays"
            :key="day"
            class="py-2 text-center text-[11px] font-extrabold text-stone-500 dark:text-slate-400 uppercase"
          >
            {{ day }}
          </div>
        </div>

        <!-- Month Grid Cells -->
        <div class="grid grid-cols-7 divide-x divide-y divide-stone-200/70 dark:divide-slate-800">
          <div
            v-for="cell in calendarCells"
            :key="cell.dateKey"
            @dragover.prevent="onDragOverCell(cell.dateKey)"
            @dragleave="onDragLeaveCell(cell.dateKey)"
            @drop.prevent="onDropOnDate(cell.dateKey)"
            class="min-w-0 min-h-[96px] sm:min-h-[118px] p-1.5 sm:p-2 flex flex-col gap-1 transition-colors"
            :class="[
              cell.isCurrentMonth ? 'bg-white dark:bg-slate-900/80' : 'bg-stone-50/60 dark:bg-slate-950/50 opacity-65',
              dragOverDateKey === cell.dateKey ? '!bg-amber-100/80 dark:!bg-amber-500/20 ring-2 ring-inset ring-amber-400' : ''
            ]"
          >
            <!-- Day Number -->
            <div class="flex items-center justify-between">
              <span
                class="w-6 h-6 rounded-full text-[11px] font-extrabold flex items-center justify-center tabular-nums"
                :class="cell.isToday
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'text-stone-600 dark:text-slate-300'"
              >
                {{ cell.dayNum }}
              </span>
              <span v-if="cell.tasks.length > 0" class="text-[9px] font-bold text-stone-400 tabular-nums hidden sm:inline">
                {{ cell.tasks.length }}
              </span>
            </div>

            <!-- Tasks inside Date Cell -->
            <div class="space-y-1 flex-1 overflow-y-auto max-h-[86px]">
              <button
                v-for="task in cell.tasks"
                :key="task.id"
                type="button"
                :draggable="canEdit"
                @dragstart="onDragStartTask(task.id)"
                @click="$emit('open-task', task)"
                class="w-full px-1.5 py-1 rounded-md text-left text-[10px] sm:text-[11px] font-bold truncate transition-all cursor-pointer border"
                :class="getCalendarChipClass(task)"
                :title="`${task.title} (${getColumnTitle(task.columnId)})`"
              >
                {{ task.title }}
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- Right Sidebar Panel: Unscheduled & Overdue (Inspired by ClickUp Calendar!) -->
      <aside class="xl:col-span-3 rounded-2xl bg-white/95 dark:bg-slate-900/90 border border-amber-200/80 dark:border-slate-800 shadow-2xs flex flex-col overflow-hidden max-h-[650px]">
        <div class="p-2.5 border-b border-amber-200/60 dark:border-slate-800 bg-[#faf5ec]/90 dark:bg-slate-950/60 flex gap-1.5">
          <button
            type="button"
            @click="sideTab = 'unscheduled'"
            class="flex-1 min-h-[36px] px-2.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer"
            :class="sideTab === 'unscheduled'
              ? 'bg-amber-500 text-white shadow-xs'
              : 'text-stone-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'"
          >
            ยังไม่กำหนด ({{ unscheduledTasks.length }})
          </button>
          <button
            type="button"
            @click="sideTab = 'overdue'"
            class="flex-1 min-h-[36px] px-2.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer"
            :class="sideTab === 'overdue'
              ? 'bg-rose-500 text-white shadow-xs'
              : 'text-stone-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'"
          >
            เลยกำหนด ({{ overdueTasks.length }})
          </button>
        </div>

        <div class="flex-1 overflow-y-auto p-3 space-y-2">
          <div v-if="activeSideList.length === 0" class="py-8 text-center text-xs text-stone-400 font-medium">
            {{ sideTab === 'unscheduled' ? 'ทุกการ์ดมีวันกำหนดส่งครบแล้ว!' : 'ไม่มีงานเลยกำหนดส่ง' }}
          </div>

          <div
            v-for="task in activeSideList"
            :key="task.id"
            :draggable="canEdit"
            @dragstart="onDragStartTask(task.id)"
            class="p-2.5 rounded-xl bg-stone-50/90 dark:bg-slate-950/60 border border-stone-200/80 dark:border-slate-800 hover:border-amber-300 dark:hover:border-amber-500/40 transition-all space-y-2"
            :class="canEdit ? 'cursor-grab active:cursor-grabbing' : ''"
          >
            <button
              type="button"
              @click="$emit('open-task', task)"
              class="w-full text-left text-xs font-bold text-stone-800 dark:text-slate-100 hover:text-amber-700 line-clamp-2 cursor-pointer"
            >
              {{ task.title }}
            </button>

            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-bold text-stone-400 truncate">{{ getColumnTitle(task.columnId) }}</span>
              <!-- Touch-friendly Quick Date Picker (Law #5: No hover/drag-only dependency!) -->
              <input
                v-if="canEdit"
                type="date"
                :value="toDateKey(task.dueDate)"
                @change="onQuickPickDate(task.id, ($event.target as HTMLInputElement).value)"
                aria-label="ตั้งวันกำหนดส่ง"
                class="min-h-[30px] px-1.5 py-0.5 rounded-lg text-[10px] font-bold bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-stone-600 dark:text-slate-300 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'

const props = defineProps<{
  columns: any[]
  tasks: any[]
  canEdit: boolean
}>()

const emit = defineEmits<{
  (e: 'open-task', task: any): void
  (e: 'inline-update', payload: { taskId: number; patch: Record<string, any> }): void
}>()

const weekDays = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.']

const today = new Date()
const viewYear = ref(today.getFullYear())
const viewMonth = ref(today.getMonth()) // 0-11
const sideTab = ref<'unscheduled' | 'overdue'>('unscheduled')

const draggingTaskId = ref<number | null>(null)
const dragOverDateKey = ref<string | null>(null)

const toDateKey = (dateInput: string | Date | null) => {
  if (!dateInput) return ''
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dateInput)) {
    return dateInput.slice(0, 10)
  }
  const d = new Date(dateInput)
  if (isNaN(d.getTime())) return ''
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const todayKey = toDateKey(today)

const currentMonthLabel = computed(() => {
  const d = new Date(viewYear.value, viewMonth.value, 1)
  return d.toLocaleDateString('th-TH', { month: 'long', year: 'numeric' })
})

const shiftMonth = (delta: number) => {
  const next = new Date(viewYear.value, viewMonth.value + delta, 1)
  viewYear.value = next.getFullYear()
  viewMonth.value = next.getMonth()
}

const goToToday = () => {
  const now = new Date()
  viewYear.value = now.getFullYear()
  viewMonth.value = now.getMonth()
}

const tasksByDateKey = computed(() => {
  const map = new Map<string, any[]>()
  for (const t of props.tasks) {
    const key = toDateKey(t.dueDate)
    if (!key) continue
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(t)
  }
  return map
})

const calendarCells = computed(() => {
  const firstOfMonth = new Date(viewYear.value, viewMonth.value, 1)
  const startDayOfWeek = firstOfMonth.getDay() // 0 = Sunday
  const gridStart = new Date(viewYear.value, viewMonth.value, 1 - startDayOfWeek)

  const cells = []
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i)
    const key = toDateKey(d)
    cells.push({
      dateKey: key,
      dayNum: d.getDate(),
      isCurrentMonth: d.getMonth() === viewMonth.value,
      isToday: key === todayKey,
      tasks: tasksByDateKey.value.get(key) || []
    })
  }
  return cells
})

const unscheduledTasks = computed(() => props.tasks.filter(t => !t.dueDate))

const overdueTasks = computed(() => {
  return props.tasks.filter(t => {
    const key = toDateKey(t.dueDate)
    return key && key < todayKey
  })
})

const activeSideList = computed(() =>
  sideTab.value === 'unscheduled' ? unscheduledTasks.value : overdueTasks.value
)

const onDragStartTask = (taskId: number) => {
  if (!props.canEdit) return
  draggingTaskId.value = taskId
}

const onDragOverCell = (dateKey: string) => {
  if (!props.canEdit || !draggingTaskId.value) return
  dragOverDateKey.value = dateKey
}

const onDragLeaveCell = (dateKey: string) => {
  if (dragOverDateKey.value === dateKey) {
    dragOverDateKey.value = null
  }
}

const onDropOnDate = (dateKey: string) => {
  dragOverDateKey.value = null
  if (!props.canEdit || !draggingTaskId.value) return
  const taskId = draggingTaskId.value
  draggingTaskId.value = null
  emit('inline-update', { taskId, patch: { dueDate: dateKey } })
}

const onQuickPickDate = (taskId: number, dateStr: string) => {
  if (!props.canEdit) return
  emit('inline-update', { taskId, patch: { dueDate: dateStr || null } })
}

const getColumnTitle = (columnId: number) => {
  return props.columns.find(c => c.id === columnId)?.title || '-'
}

const getCalendarChipClass = (task: any) => {
  if (task.priority === 'URGENT') {
    return 'bg-rose-100/90 text-rose-800 border-rose-200 hover:bg-rose-200/80 dark:bg-rose-500/20 dark:text-rose-200 dark:border-rose-500/30'
  }
  if (task.priority === 'HIGH') {
    return 'bg-orange-100/90 text-orange-800 border-orange-200 hover:bg-orange-200/80 dark:bg-orange-500/20 dark:text-orange-200 dark:border-orange-500/30'
  }
  return 'bg-amber-100/90 text-amber-900 border-amber-200 hover:bg-amber-200/80 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-500/30'
}
</script>
