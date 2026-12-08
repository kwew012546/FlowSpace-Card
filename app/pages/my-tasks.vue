<!-- app/pages/my-tasks.vue -->
<template>
  <div class="min-h-full shrink-0 bg-grid text-stone-800 dark:text-slate-100 px-4 sm:px-6 py-5 sm:py-6">
    <div class="max-w-6xl mx-auto">
      <!-- Page Header -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
        <div>
          <h1 class="text-xl sm:text-2xl font-black text-stone-900 dark:text-white tracking-tight">
            {{ scope === 'mine' ? 'งานของฉัน (My Tasks)' : 'งานทั้งหมดในทุก Space' }}
          </h1>
          <p class="text-xs sm:text-sm text-stone-500 dark:text-slate-400 mt-0.5 font-medium">
            รวมการ์ดงานข้ามทุกโปรเจกต์ที่คุณมีสิทธิ์เข้าถึง เรียงตามความเร่งด่วนและกำหนดส่ง
          </p>
        </div>

        <!-- Scope Switcher (Mine vs All Accessible) -->
        <div class="inline-flex items-center p-1 rounded-xl bg-white/90 dark:bg-slate-900 border border-amber-200/80 dark:border-slate-700 shadow-2xs self-start">
          <button
            type="button"
            @click="switchScope('mine')"
            class="min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer"
            :class="scope === 'mine'
              ? 'bg-amber-500 text-white shadow-xs'
              : 'text-stone-600 dark:text-slate-300 hover:text-stone-900'"
          >
            งานของฉัน
          </button>
          <button
            type="button"
            @click="switchScope('all')"
            class="min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer"
            :class="scope === 'all'
              ? 'bg-amber-500 text-white shadow-xs'
              : 'text-stone-600 dark:text-slate-300 hover:text-stone-900'"
          >
            งานทั้งหมด
          </button>
        </div>
      </div>

      <!-- Summary KPI Strip -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        <div class="rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-amber-200/80 dark:border-slate-800 p-3.5 shadow-2xs">
          <p class="text-[11px] font-bold text-stone-400 uppercase tracking-wider">งานทั้งหมด</p>
          <p class="text-2xl font-black text-stone-900 dark:text-white tabular-nums mt-0.5">{{ summary.total }}</p>
        </div>
        <div class="rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-rose-200/80 dark:border-rose-500/30 p-3.5 shadow-2xs">
          <p class="text-[11px] font-bold text-rose-500 uppercase tracking-wider">เลยกำหนด</p>
          <p class="text-2xl font-black text-rose-600 dark:text-rose-400 tabular-nums mt-0.5">{{ summary.overdue }}</p>
        </div>
        <div class="rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-amber-200/80 dark:border-amber-500/30 p-3.5 shadow-2xs">
          <p class="text-[11px] font-bold text-amber-600 uppercase tracking-wider">ครบกำหนดวันนี้</p>
          <p class="text-2xl font-black text-amber-600 dark:text-amber-400 tabular-nums mt-0.5">{{ summary.dueToday }}</p>
        </div>
        <div class="rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-emerald-200/80 dark:border-emerald-500/30 p-3.5 shadow-2xs">
          <p class="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">กำลังจะมาถึง</p>
          <p class="text-2xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">{{ summary.upcoming }}</p>
        </div>
      </div>

      <!-- Filter Bar -->
      <div class="rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-amber-200/70 dark:border-slate-800 p-3 mb-5 flex flex-wrap items-center gap-2.5 shadow-2xs">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="ค้นหาชื่องาน หรือชื่อโปรเจกต์..."
          class="flex-1 min-w-[200px] min-h-[40px] px-3.5 py-2 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-slate-700 text-xs font-semibold focus:outline-none focus:border-amber-500"
        />
        <select
          v-model="selectedProjectId"
          class="min-h-[40px] px-3 py-2 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-slate-700 text-xs font-bold text-stone-700 dark:text-slate-200 cursor-pointer"
        >
          <option value="">ทุก Space</option>
          <option v-for="p in projects" :key="p.id" :value="String(p.id)">{{ p.name }}</option>
        </select>
        <select
          v-model="selectedPriority"
          class="min-h-[40px] px-3 py-2 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-slate-700 text-xs font-bold text-stone-700 dark:text-slate-200 cursor-pointer"
        >
          <option value="">ทุกความเร่งด่วน</option>
          <option value="URGENT">Urgent</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>
      </div>

      <!-- Loading Skeleton -->
      <div v-if="isLoading" class="space-y-2.5 animate-pulse">
        <div v-for="n in 5" :key="n" class="h-16 rounded-2xl bg-white/70 dark:bg-slate-900/70 border border-stone-200/60 dark:border-slate-800"></div>
      </div>

      <!-- Empty State -->
      <div
        v-else-if="filteredTasks.length === 0"
        class="rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-amber-200/80 dark:border-slate-800 p-10 text-center shadow-xs"
      >
        <h2 class="text-sm font-extrabold text-stone-800 dark:text-white mb-1">
          {{ scope === 'mine' ? 'ยังไม่มีงานที่มอบหมายให้คุณในขณะนี้' : 'ไม่พบรายการงานที่ตรงกับตัวกรอง' }}
        </h2>
        <p class="text-xs text-stone-500 dark:text-slate-400 mb-4">
          คุณสามารถเปิดดูโปรเจกต์เพื่อสร้างหรือรับมอบหมายงานได้ทันที
        </p>
        <NuxtLink
          to="/dashboard"
          class="inline-flex items-center justify-center min-h-[42px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold transition-colors shadow-sm"
        >
          ไปยังหน้าภาพรวม (Dashboard)
        </NuxtLink>
      </div>

      <!-- Grouped Tasks List -->
      <div v-else class="space-y-5">
        <section v-for="group in groupedTasks" :key="group.key" class="space-y-2">
          <div class="flex items-center gap-2 px-1">
            <span class="w-2.5 h-2.5 rounded-full" :class="group.dotClass"></span>
            <h2 class="text-xs font-black uppercase tracking-wider text-stone-700 dark:text-slate-300">
              {{ group.label }}
            </h2>
            <span class="text-[11px] font-bold text-stone-400 tabular-nums">({{ group.items.length }})</span>
          </div>

          <div class="rounded-2xl bg-white/95 dark:bg-slate-900/90 border border-amber-200/70 dark:border-slate-800 divide-y divide-stone-100 dark:divide-slate-800/80 overflow-hidden shadow-2xs">
            <NuxtLink
              v-for="task in group.items"
              :key="task.id"
              :to="buildProjectUrl(task.projectId, task.projectName)"
              class="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-amber-50/50 dark:hover:bg-slate-800/70 transition-colors"
            >
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <span
                    class="text-[10px] font-black px-2 py-0.5 rounded-md uppercase"
                    :class="getPriorityClass(task.priority)"
                  >
                    {{ task.priority }}
                  </span>
                  <span class="text-[11px] font-bold px-2 py-0.5 rounded-md bg-stone-100 dark:bg-slate-800 text-stone-600 dark:text-slate-300 truncate max-w-[180px]">
                    {{ task.projectName }}
                  </span>
                  <span v-if="task.column?.title" class="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                    • {{ task.column.title }}
                  </span>
                </div>
                <p class="text-sm font-bold text-stone-900 dark:text-white truncate">
                  {{ task.title }}
                </p>
              </div>

              <div class="flex flex-wrap items-center gap-3 text-xs shrink-0">
                <span v-if="task.subtaskTotal > 0" class="text-[11px] font-bold text-stone-500 dark:text-slate-400 tabular-nums">
                  ✓ {{ task.subtaskDone }}/{{ task.subtaskTotal }}
                </span>
                <span v-if="task.assignee" class="text-[11px] font-bold text-stone-600 dark:text-slate-300 bg-stone-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                  @{{ task.assignee.username }}
                </span>
                <span
                  v-if="task.dueDate"
                  class="text-[11px] font-bold tabular-nums px-2 py-0.5 rounded-md"
                  :class="task.dueBucket === 'overdue'
                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                    : 'bg-stone-100 text-stone-600 dark:bg-slate-800 dark:text-slate-300'"
                >
                  {{ formatDate(task.dueDate) }}
                </span>
                <span
                  v-if="!task.canEdit"
                  class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-stone-100 dark:bg-slate-800 text-stone-400"
                  title="สิทธิ์ดูอย่างเดียวในโปรเจกต์นี้"
                >
                  View Only
                </span>
              </div>
            </NuxtLink>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

definePageMeta({
  middleware: 'auth',
  layout: 'workspace'
})

interface CrossProjectTask {
  id: number
  projectId: number
  projectName: string
  title: string
  priority: string
  dueDate: string | null
  dueBucket: 'overdue' | 'today' | 'upcoming' | 'none'
  column: { id: number; title: string } | null
  assignee: { id: number; username: string } | null
  subtaskTotal: number
  subtaskDone: number
  canEdit: boolean
}

const { projects, myTaskCount } = useWorkspaceNav()

const scope = ref<'mine' | 'all'>('mine')
const tasks = ref<CrossProjectTask[]>([])
const summary = ref({ total: 0, overdue: 0, dueToday: 0, upcoming: 0 })
const isLoading = ref(true)

const searchQuery = ref('')
const selectedProjectId = ref('')
const selectedPriority = ref('')

const fetchTasks = async () => {
  isLoading.value = true
  try {
    const res: any = await $fetch(`/api/tasks/my?scope=${scope.value}`)
    if (res?.success) {
      tasks.value = res.tasks || []
      summary.value = res.summary || { total: 0, overdue: 0, dueToday: 0, upcoming: 0 }
      if (scope.value === 'mine') {
        myTaskCount.value = summary.value.total
      }
    }
  } catch (err) {
    console.error('Failed to load tasks:', err)
  } finally {
    isLoading.value = false
  }
}

const switchScope = (next: 'mine' | 'all') => {
  if (scope.value === next) return
  scope.value = next
  fetchTasks()
}

const filteredTasks = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return tasks.value.filter(t => {
    if (selectedProjectId.value && String(t.projectId) !== selectedProjectId.value) return false
    if (selectedPriority.value && t.priority !== selectedPriority.value) return false
    if (q) {
      const matchTitle = t.title.toLowerCase().includes(q)
      const matchProj = t.projectName.toLowerCase().includes(q)
      if (!matchTitle && !matchProj) return false
    }
    return true
  })
})

const groupedTasks = computed(() => {
  const defs = [
    { key: 'overdue', label: 'เลยกำหนดส่ง (Overdue)', dotClass: 'bg-rose-500' },
    { key: 'today', label: 'ครบกำหนดวันนี้ (Today)', dotClass: 'bg-amber-500' },
    { key: 'upcoming', label: 'กำลังจะมาถึง (Upcoming)', dotClass: 'bg-emerald-500' },
    { key: 'none', label: 'ยังไม่ระบุวันกำหนดส่ง (Unscheduled)', dotClass: 'bg-stone-400' }
  ] as const

  return defs
    .map(def => ({
      ...def,
      items: filteredTasks.value.filter(t => t.dueBucket === def.key)
    }))
    .filter(g => g.items.length > 0)
})

const getPriorityClass = (priority: string) => {
  if (priority === 'URGENT') return 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
  if (priority === 'HIGH') return 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300'
  if (priority === 'MEDIUM') return 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
  return 'bg-stone-100 text-stone-600 dark:bg-slate-800 dark:text-slate-300'
}

const formatDate = (iso: string) => {
  try {
    return new Date(iso).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })
  } catch {
    return ''
  }
}

onMounted(() => {
  fetchTasks()
})
</script>
