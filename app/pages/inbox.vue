<!-- app/pages/inbox.vue -->
<template>
  <div class="min-h-full shrink-0 bg-grid text-stone-800 dark:text-slate-100 px-4 sm:px-6 py-5 sm:py-6">
    <div class="max-w-4xl mx-auto">
      <!-- Page Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h1 class="text-xl sm:text-2xl font-black text-stone-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <span>กล่องแจ้งเตือน (Inbox)</span>
            <span
              v-if="unreadNotificationCount > 0"
              class="text-xs font-black px-2 py-0.5 rounded-full bg-rose-500 text-white tabular-nums"
            >
              {{ unreadNotificationCount }} ใหม่
            </span>
          </h1>
          <p class="text-xs sm:text-sm text-stone-500 dark:text-slate-400 mt-0.5 font-medium">
            ติดตามการมอบหมายงาน คำเชิญ และการแจ้งเตือนล่าสุดจากทุก Space
          </p>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <button
            v-if="unreadNotificationCount > 0"
            type="button"
            @click="markAllRead"
            class="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-100/90 hover:bg-amber-200/90 text-amber-900 text-xs font-extrabold transition-colors cursor-pointer"
          >
            อ่านทั้งหมด
          </button>
          <button
            v-if="notifications.length > 0"
            type="button"
            @click="clearAll"
            class="min-h-[40px] px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-stone-600 hover:text-rose-600 border border-stone-200/90 text-xs font-bold transition-colors cursor-pointer"
          >
            ล้างทั้งหมด
          </button>
        </div>
      </div>

      <!-- Filter Tabs -->
      <div class="flex items-center gap-2 mb-4 border-b border-amber-200/70 dark:border-slate-800 pb-3">
        <button
          type="button"
          @click="filterMode = 'unread'"
          class="min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer"
          :class="filterMode === 'unread'
            ? 'bg-amber-500 text-white shadow-sm'
            : 'bg-white/80 dark:bg-slate-900 text-stone-600 dark:text-slate-300 border border-amber-200/70 dark:border-slate-700 hover:bg-amber-50'"
        >
          ยังไม่อ่าน ({{ unreadNotificationCount }})
        </button>
        <button
          type="button"
          @click="filterMode = 'all'"
          class="min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer"
          :class="filterMode === 'all'
            ? 'bg-amber-500 text-white shadow-sm'
            : 'bg-white/80 dark:bg-slate-900 text-stone-600 dark:text-slate-300 border border-amber-200/70 dark:border-slate-700 hover:bg-amber-50'"
        >
          ทั้งหมด ({{ notifications.length }})
        </button>
      </div>

      <!-- Empty State -->
      <div
        v-if="filteredNotifications.length === 0"
        class="rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-amber-200/80 dark:border-slate-800 p-10 text-center shadow-xs"
      >
        <div class="w-12 h-12 mx-auto mb-3 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
          </svg>
        </div>
        <h2 class="text-sm font-extrabold text-stone-800 dark:text-white mb-1">
          {{ filterMode === 'unread' ? 'อ่านครบทุกรายการแล้ว!' : 'ยังไม่มีการแจ้งเตือน' }}
        </h2>
        <p class="text-xs text-stone-500 dark:text-slate-400 mb-4">
          {{ filterMode === 'unread' ? 'ไม่มีข้อความค้างอยู่ในกล่องแจ้งเตือนของคุณ' : 'เมื่อมีการมอบหมายงานหรือความเคลื่อนไหวสำคัญ ระบบจะแจ้งเตือนที่นี่' }}
        </p>
        <NuxtLink
          to="/my-tasks"
          class="inline-flex items-center justify-center min-h-[42px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold transition-colors shadow-sm"
        >
          ดูงานของฉัน (My Tasks)
        </NuxtLink>
      </div>

      <!-- Notifications List -->
      <div v-else class="space-y-2.5">
        <div
          v-for="item in filteredNotifications"
          :key="item.id"
          data-testid="inbox-notification-item"
          @click="handleNotificationClick(item)"
          class="rounded-2xl bg-white/95 dark:bg-slate-900/90 border p-4 transition-all cursor-pointer flex items-start justify-between gap-3 shadow-2xs hover:shadow-sm"
          :class="item.isRead
            ? 'border-stone-200/80 dark:border-slate-800 opacity-85'
            : 'border-amber-300/90 dark:border-amber-500/40 bg-amber-50/40 dark:bg-amber-500/5 border-l-4 border-l-amber-500'"
        >
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2 mb-1 flex-wrap">
              <span v-if="!item.isRead" class="w-2 h-2 rounded-full bg-amber-500 shrink-0"></span>
              <span
                v-if="item.type === 'MENTION'"
                class="px-1.5 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-[10px] font-black uppercase tracking-wider shrink-0"
              >
                @Mention
              </span>
              <h3 class="text-sm font-extrabold text-stone-900 dark:text-white truncate">
                {{ item.title }}
              </h3>
            </div>
            <p class="text-xs text-stone-600 dark:text-slate-300 leading-relaxed break-words">
              {{ item.message }}
            </p>
            <p class="text-[11px] text-stone-400 dark:text-slate-500 mt-1.5 font-medium tabular-nums">
              {{ formatDateTime(item.createdAt) }}
            </p>
          </div>

          <button
            type="button"
            @click.stop="deleteSingle(item.id)"
            class="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-stone-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer shrink-0"
            title="ลบการแจ้งเตือน"
            aria-label="ลบการแจ้งเตือน"
          >
            ✕
          </button>
        </div>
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

const { notifications, unreadNotificationCount, refreshNotifications } = useWorkspaceNav()
const filterMode = ref<'unread' | 'all'>('all')

const filteredNotifications = computed(() => {
  if (filterMode.value === 'unread') {
    return notifications.value.filter(n => !n.isRead)
  }
  return notifications.value
})

const formatDateTime = (iso: string) => {
  try {
    return new Date(iso).toLocaleDateString('th-TH', {
      day: 'numeric',
      month: 'short',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch {
    return ''
  }
}

const markSingleRead = async (item: { id: number; isRead: boolean }) => {
  if (item.isRead) return
  notifications.value = notifications.value.map(n => n.id === item.id ? { ...n, isRead: true } : n)
  try {
    await $fetch('/api/notifications', { method: 'PUT', body: { id: item.id } })
  } catch {
    refreshNotifications()
  }
}

const handleNotificationClick = async (item: {
  id: number
  isRead: boolean
  link?: string | null
  projectId?: number | null
  taskId?: number | null
}) => {
  await markSingleRead(item)
  if (item.link && item.link.startsWith('/')) {
    await navigateTo(item.link)
    return
  }
  if (item.projectId && item.taskId) {
    await navigateTo(`${buildProjectUrl(item.projectId)}?taskId=${item.taskId}`)
  } else if (item.projectId) {
    await navigateTo(buildProjectUrl(item.projectId))
  }
}

const markAllRead = async () => {
  notifications.value = notifications.value.map(n => ({ ...n, isRead: true }))
  try {
    await $fetch('/api/notifications', { method: 'PUT', body: { all: true } })
  } catch {
    refreshNotifications()
  }
}

const deleteSingle = async (id: number) => {
  const backup = [...notifications.value]
  notifications.value = notifications.value.filter(n => n.id !== id)
  try {
    await $fetch(`/api/notifications?id=${id}`, { method: 'DELETE' })
  } catch {
    notifications.value = backup
  }
}

const clearAll = async () => {
  const backup = [...notifications.value]
  notifications.value = []
  try {
    await $fetch('/api/notifications?all=true', { method: 'DELETE' })
  } catch {
    notifications.value = backup
  }
}

onMounted(() => {
  refreshNotifications()
})
</script>
