<!-- app/components/project/ProjectListView.vue -->
<template>
  <div class="shrink-0 lg:shrink lg:flex-1 lg:min-h-0 lg:overflow-y-auto px-3 sm:px-6 py-4">
    <div class="max-w-7xl mx-auto space-y-5 pb-6">
      <div v-if="columns.length === 0" class="rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-amber-200/80 dark:border-slate-800 p-8 sm:p-10 text-center space-y-3">
        <p class="text-sm font-extrabold text-stone-700 dark:text-slate-200">ยังไม่มีคอลัมน์ในโปรเจกต์นี้</p>
        <p class="text-xs text-stone-500 dark:text-slate-400">เพิ่มคอลัมน์หรือคืนค่าคอลัมน์เริ่มต้นที่หน้า Board เพื่อเริ่มสร้างรายการงาน</p>
        <button
          type="button"
          @click="$emit('switch-view', 'board')"
          class="min-h-[44px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <span>ไปเพิ่มคอลัมน์ที่หน้า Board →</span>
        </button>
      </div>

      <!-- Column Group (ClickUp List Style) -->
      <section
        v-for="(col, colIdx) in columns"
        :key="col.id"
        class="rounded-2xl bg-white/95 dark:bg-slate-900/90 border border-amber-200/75 dark:border-slate-800 shadow-2xs overflow-hidden"
      >
        <!-- Group Header -->
        <div class="px-4 py-2.5 bg-[#faf5ec]/90 dark:bg-slate-950/70 border-b border-amber-200/60 dark:border-slate-800 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              @click="toggleGroup(col.id)"
              class="w-7 h-7 rounded-lg flex items-center justify-center text-stone-500 hover:bg-amber-100/70 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              :aria-label="collapsedGroups[col.id] ? 'ขยายกลุ่ม' : 'ย่อกลุ่ม'"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="w-3.5 h-3.5 transition-transform duration-150"
                :class="collapsedGroups[col.id] ? '' : 'rotate-90'"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2.5"
              >
                <path stroke-linecap="round" stroke-linejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
              </svg>
            </button>
            <span
              class="px-2.5 py-1 rounded-lg text-[11px] font-black uppercase tracking-wide text-white shadow-2xs truncate"
              :class="getStatusPillClass(colIdx)"
            >
              {{ col.title }}
            </span>
            <span class="text-xs font-extrabold text-stone-400 tabular-nums">
              {{ getTasksForColumn(col.id).length }}
            </span>
          </div>

          <button
            v-if="canCreate"
            type="button"
            @click="$emit('add-task', col.id)"
            class="min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-100/80 dark:hover:bg-slate-800 transition-colors flex items-center gap-1 cursor-pointer shrink-0"
          >
            <span>+</span>
            <span>เพิ่มงาน</span>
          </button>
        </div>

        <!-- Column Table Header (Desktop) -->
        <div
          v-if="!collapsedGroups[col.id] && getTasksForColumn(col.id).length > 0"
          class="hidden md:grid grid-cols-12 gap-3 px-4 py-2 text-[10px] font-extrabold uppercase tracking-wider text-stone-400 dark:text-slate-500 border-b border-stone-100 dark:border-slate-800/80 bg-stone-50/60 dark:bg-slate-950/30"
        >
          <div class="col-span-5">ชื่องาน &amp; ป้ายกำกับ</div>
          <div class="col-span-2">สถานะ (Status)</div>
          <div class="col-span-2">ผู้รับผิดชอบ</div>
          <div class="col-span-1">ความเร่งด่วน</div>
          <div class="col-span-2 text-right">กำหนดส่ง</div>
        </div>

        <!-- Tasks Rows -->
        <div v-if="!collapsedGroups[col.id]" class="divide-y divide-stone-100 dark:divide-slate-800/80">
          <div
            v-if="getTasksForColumn(col.id).length === 0"
            class="px-4 py-4 text-center text-xs text-stone-400 font-medium"
          >
            ไม่มีการ์ดงานในสถานะนี้
          </div>

          <div
            v-for="task in getTasksForColumn(col.id)"
            :key="task.id"
            class="transition-colors hover:bg-amber-50/40 dark:hover:bg-slate-800/50"
          >
            <!-- Main Task Row -->
            <div class="px-4 py-2.5 grid grid-cols-1 md:grid-cols-12 gap-2.5 md:gap-3 items-center">
              <!-- Task Title + Expand Subtask Button + Labels -->
              <div class="md:col-span-5 flex items-start gap-2 min-w-0">
                <button
                  v-if="task.subtasks && task.subtasks.length > 0"
                  type="button"
                  @click.stop="toggleSubtaskTree(task.id)"
                  class="w-6 h-6 mt-0.5 rounded-md flex items-center justify-center text-stone-400 hover:text-amber-700 hover:bg-amber-100/70 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                  :title="expandedTaskIds[task.id] ? 'ซ่อนงานย่อย' : 'ดูงานย่อย'"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    class="w-3.5 h-3.5 transition-transform duration-150"
                    :class="expandedTaskIds[task.id] ? 'rotate-90' : ''"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    stroke-width="2.5"
                  >
                    <path stroke-linecap="round" stroke-linejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                  </svg>
                </button>
                <span v-else class="w-6 shrink-0 flex items-center justify-center mt-1.5">
                  <span class="w-2 h-2 rounded-full" :class="getStatusPillClass(colIdx)"></span>
                </span>

                <div class="min-w-0 flex-1">
                  <button
                    type="button"
                    @click="$emit('open-task', task)"
                    class="text-left text-xs sm:text-sm font-bold text-stone-800 dark:text-slate-100 hover:text-amber-700 dark:hover:text-amber-400 transition-colors line-clamp-1 cursor-pointer"
                  >
                    {{ task.title }}
                  </button>
                  <div class="flex flex-wrap items-center gap-1.5 mt-1">
                    <span
                      v-for="lbl in (task.labels || [])"
                      :key="lbl.id"
                      class="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md text-white"
                      :style="{ backgroundColor: lbl.color || '#D4AF37' }"
                    >
                      {{ lbl.name }}
                    </span>
                    <span
                      v-if="task.subtasks && task.subtasks.length > 0"
                      class="text-[10px] font-bold text-stone-400 dark:text-slate-400 tabular-nums"
                    >
                      ↳ {{ task.subtasks.filter((s: any) => s.isCompleted).length }}/{{ task.subtasks.length }} งานย่อย
                    </span>
                    <span
                      v-if="task.attachments && task.attachments.length > 0"
                      class="text-[10px] font-bold text-stone-400 tabular-nums"
                    >
                      📎 {{ task.attachments.length }}
                    </span>
                  </div>
                </div>
              </div>

              <!-- Inline Status / Column Selector -->
              <div class="md:col-span-2">
                <select
                  :value="task.columnId"
                  :disabled="!canMove"
                  @change="onStatusChange(task, ($event.target as HTMLSelectElement).value)"
                  aria-label="เปลี่ยนสถานะงาน"
                  class="w-full min-h-[34px] px-2 py-1 rounded-lg text-xs font-bold bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-slate-700 text-stone-700 dark:text-slate-200 disabled:opacity-60 cursor-pointer"
                >
                  <option v-for="c in columns" :key="c.id" :value="c.id">{{ c.title }}</option>
                </select>
              </div>

              <!-- Inline Assignee Selector -->
              <div class="md:col-span-2">
                <select
                  :value="task.assigneeId || ''"
                  :disabled="!canEdit"
                  @change="onAssigneeChange(task, ($event.target as HTMLSelectElement).value)"
                  aria-label="เปลี่ยนผู้รับผิดชอบ"
                  class="w-full min-h-[34px] px-2 py-1 rounded-lg text-xs font-semibold bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-slate-700 text-stone-700 dark:text-slate-200 disabled:opacity-60 cursor-pointer"
                >
                  <option value="">ยังไม่มอบหมาย</option>
                  <option v-for="m in members" :key="m.id" :value="m.user.id">{{ m.user.username }}</option>
                </select>
              </div>

              <!-- Inline Priority Selector -->
              <div class="md:col-span-1">
                <select
                  :value="task.priority"
                  :disabled="!canEdit"
                  @change="onPriorityChange(task, ($event.target as HTMLSelectElement).value)"
                  aria-label="เปลี่ยนความเร่งด่วน"
                  class="w-full min-h-[34px] px-1.5 py-1 rounded-lg text-[11px] font-extrabold border disabled:opacity-60 cursor-pointer"
                  :class="getPrioritySelectClass(task.priority)"
                >
                  <option value="URGENT">URGENT</option>
                  <option value="HIGH">HIGH</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="LOW">LOW</option>
                </select>
              </div>

              <!-- Inline Due Date Picker -->
              <div class="md:col-span-2 flex items-center md:justify-end">
                <input
                  type="date"
                  :value="toDateInputValue(task.dueDate)"
                  :disabled="!canEdit"
                  @change="onDueDateChange(task, ($event.target as HTMLInputElement).value)"
                  aria-label="เปลี่ยนวันกำหนดส่ง"
                  class="w-full md:w-auto min-h-[34px] px-2 py-1 rounded-lg text-xs font-bold bg-stone-50 dark:bg-slate-950 border disabled:opacity-60 cursor-pointer"
                  :class="isOverdue(task.dueDate)
                    ? 'border-rose-300 text-rose-600 dark:border-rose-500/40 dark:text-rose-300'
                    : 'border-stone-200 text-stone-600 dark:border-slate-700 dark:text-slate-300'"
                />
              </div>
            </div>

            <!-- Expanded Subtasks Tree (Inline Checklist) -->
            <div
              v-if="expandedTaskIds[task.id] && task.subtasks && task.subtasks.length > 0"
              class="pl-11 pr-4 pb-3 pt-1 bg-stone-50/50 dark:bg-slate-950/30 border-t border-stone-100/80 dark:border-slate-800/50 space-y-1.5"
            >
              <label
                v-for="sub in task.subtasks"
                :key="sub.id"
                class="flex items-center gap-2.5 text-xs py-1 px-2 rounded-lg hover:bg-white dark:hover:bg-slate-900 transition-colors"
                :class="canEdit ? 'cursor-pointer' : 'cursor-default'"
              >
                <input
                  type="checkbox"
                  :checked="sub.isCompleted"
                  :disabled="!canEdit"
                  @change="$emit('toggle-subtask', { taskId: task.id, subtaskId: sub.id, isCompleted: !sub.isCompleted })"
                  class="w-4 h-4 rounded accent-amber-600 cursor-pointer"
                />
                <span
                  class="font-medium"
                  :class="sub.isCompleted ? 'line-through text-stone-400' : 'text-stone-700 dark:text-slate-200'"
                >
                  {{ sub.title }}
                </span>
              </label>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{
  columns: any[]
  getTasksForColumn: (columnId: number) => any[]
  members: any[]
  canCreate: boolean
  canEdit: boolean
  canMove: boolean
}>()

const emit = defineEmits<{
  (e: 'open-task', task: any): void
  (e: 'add-task', columnId: number): void
  (e: 'inline-update', payload: { taskId: number; patch: Record<string, any> }): void
  (e: 'toggle-subtask', payload: { taskId: number; subtaskId: number; isCompleted: boolean }): void
  (e: 'switch-view', viewId: 'overview' | 'board' | 'list' | 'calendar'): void
}>()

const collapsedGroups = ref<Record<number, boolean>>({})
const expandedTaskIds = ref<Record<number, boolean>>({})

const toggleGroup = (colId: number) => {
  collapsedGroups.value[colId] = !collapsedGroups.value[colId]
}

const toggleSubtaskTree = (taskId: number) => {
  expandedTaskIds.value[taskId] = !expandedTaskIds.value[taskId]
}

const onStatusChange = (task: any, nextColId: string) => {
  const num = Number(nextColId)
  if (!num || num === task.columnId) return
  emit('inline-update', { taskId: task.id, patch: { columnId: num } })
}

const onAssigneeChange = (task: any, nextAssigneeId: string) => {
  const val = nextAssigneeId ? Number(nextAssigneeId) : null
  emit('inline-update', { taskId: task.id, patch: { assigneeId: val } })
}

const onPriorityChange = (task: any, nextPriority: string) => {
  if (nextPriority === task.priority) return
  emit('inline-update', { taskId: task.id, patch: { priority: nextPriority } })
}

const onDueDateChange = (task: any, dateStr: string) => {
  emit('inline-update', { taskId: task.id, patch: { dueDate: dateStr || null } })
}

const toDateInputValue = (dueDateStr: string | null) => {
  if (!dueDateStr) return ''
  if (typeof dueDateStr === 'string' && /^\d{4}-\d{2}-\d{2}/.test(dueDateStr)) {
    return dueDateStr.slice(0, 10)
  }
  const d = new Date(dueDateStr)
  if (isNaN(d.getTime())) return ''
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const isOverdue = (dueDateStr: string | null) => {
  if (!dueDateStr) return false
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const d = new Date(dueDateStr)
  d.setHours(0, 0, 0, 0)
  return d < now
}

const statusPills = ['bg-stone-600', 'bg-amber-500', 'bg-violet-600', 'bg-sky-600', 'bg-emerald-600', 'bg-rose-600']
const getStatusPillClass = (idx: number) => statusPills[idx % statusPills.length]

const getPrioritySelectClass = (priority: string) => {
  if (priority === 'URGENT') return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/30'
  if (priority === 'HIGH') return 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/20 dark:text-orange-300 dark:border-orange-500/30'
  if (priority === 'MEDIUM') return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30'
  return 'bg-stone-50 text-stone-600 border-stone-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
}
</script>
