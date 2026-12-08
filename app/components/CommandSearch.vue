<!-- app/components/CommandSearch.vue -->
<template>
  <Teleport to="body">
    <div
      v-if="isCommandSearchOpen"
      @click.self="close"
      class="fixed inset-0 z-[200] bg-stone-950/55 backdrop-blur-xs flex items-start justify-center pt-[8dvh] sm:pt-[12dvh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="ค้นหาด่วน"
    >
      <div class="w-full max-w-lg bg-white dark:bg-slate-900 border border-amber-200/90 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[70dvh]">
        <!-- Search Input -->
        <div class="flex items-center gap-2.5 px-4 py-3 border-b border-stone-200/80 dark:border-slate-800">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-amber-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
          </svg>
          <input
            ref="inputRef"
            v-model="query"
            type="text"
            placeholder="พิมพ์ชื่อโปรเจกต์ หน้าหลัก หรือคำสั่งด่วน..."
            class="flex-1 bg-transparent border-0 text-sm font-semibold text-stone-800 dark:text-slate-100 placeholder-stone-400 focus:outline-none focus:ring-0 !p-0"
            @keydown.down.prevent="moveSelection(1)"
            @keydown.up.prevent="moveSelection(-1)"
            @keydown.enter.prevent="executeSelected"
            @keydown.esc.prevent="close"
          />
          <button
            type="button"
            @click="close"
            class="px-2 py-0.5 text-[10px] font-mono font-bold text-stone-400 bg-stone-100 dark:bg-slate-800 rounded-md cursor-pointer hover:text-stone-700"
          >
            ESC
          </button>
        </div>

        <!-- Results List -->
        <div class="overflow-y-auto p-2 space-y-1">
          <div v-if="flatResults.length === 0" class="py-8 text-center text-xs font-medium text-stone-400">
            ไม่พบรายการที่ตรงกับ "{{ query }}"
          </div>

          <button
            v-for="(item, idx) in flatResults"
            :key="item.key"
            type="button"
            @click="runItem(item)"
            @mouseenter="selectedIndex = idx"
            class="w-full min-h-[42px] px-3 py-2 rounded-xl text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
            :class="selectedIndex === idx
              ? 'bg-amber-100/90 dark:bg-amber-500/20 text-amber-950 dark:text-amber-200'
              : 'text-stone-700 dark:text-slate-300 hover:bg-stone-50 dark:hover:bg-slate-800/80'"
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <span
                class="w-6 h-6 rounded-lg text-[11px] font-black flex items-center justify-center shrink-0"
                :class="item.badgeClass"
              >
                {{ item.badge }}
              </span>
              <div class="min-w-0">
                <p class="text-xs font-bold truncate">{{ item.label }}</p>
                <p v-if="item.subtitle" class="text-[10px] text-stone-400 dark:text-slate-500 truncate">{{ item.subtitle }}</p>
              </div>
            </div>
            <span class="text-[10px] font-bold text-stone-400 shrink-0">{{ item.category }}</span>
          </button>
        </div>

        <!-- Footer Hint -->
        <div class="px-4 py-2 border-t border-stone-100 dark:border-slate-800 bg-stone-50/70 dark:bg-slate-950/60 flex items-center justify-between text-[10px] font-semibold text-stone-400">
          <span>ใช้ปุ่ม ↑ ↓ เพื่อเลือก และ Enter เพื่อเปิด</span>
          <span>Ctrl + K</span>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'

interface SearchResultItem {
  key: string
  label: string
  subtitle?: string
  category: string
  badge: string
  badgeClass: string
  action: () => void
}

const {
  isCommandSearchOpen,
  isQuickCreateModalOpen,
  isQuickJoinModalOpen,
  currentUser,
  projects,
  getSpaceBadgeClass
} = useWorkspaceNav()

const { toggleTheme, isDark } = useTheme()

const query = ref('')
const selectedIndex = ref(0)
const inputRef = ref<HTMLInputElement | null>(null)

const close = () => {
  isCommandSearchOpen.value = false
  query.value = ''
  selectedIndex.value = 0
}

const allItems = computed<SearchResultItem[]>(() => {
  const list: SearchResultItem[] = []

  // Spaces / Projects
  for (const p of projects.value) {
    list.push({
      key: `project-${p.id}`,
      label: p.name,
      subtitle: p.description || `เจ้าของ: ${p.ownerName}`,
      category: 'Space',
      badge: (p.name || 'P').charAt(0).toUpperCase(),
      badgeClass: getSpaceBadgeClass(p.id),
      action: () => navigateTo(buildProjectUrl(p.id, p.name))
    })
  }

  // Core Navigation
  list.push(
    {
      key: 'nav-dashboard',
      label: 'ภาพรวม (Dashboard)',
      subtitle: 'ศูนย์รวมโปรเจกต์และสถิติทั้งหมด',
      category: 'หน้าหลัก',
      badge: '🏠',
      badgeClass: 'bg-amber-100 dark:bg-slate-800',
      action: () => navigateTo('/dashboard')
    },
    {
      key: 'nav-inbox',
      label: 'กล่องแจ้งเตือน (Inbox)',
      subtitle: 'ดูการแจ้งเตือนและรายการอัปเดตทั้งหมด',
      category: 'หน้าหลัก',
      badge: '📥',
      badgeClass: 'bg-amber-100 dark:bg-slate-800',
      action: () => navigateTo('/inbox')
    },
    {
      key: 'nav-my-tasks',
      label: 'งานของฉัน (My Tasks)',
      subtitle: 'รวมการ์ดงานที่ได้รับมอบหมายข้ามทุก Space',
      category: 'หน้าหลัก',
      badge: '✅',
      badgeClass: 'bg-amber-100 dark:bg-slate-800',
      action: () => navigateTo('/my-tasks')
    }
  )

  if (currentUser.value?.role === 'ADMIN') {
    list.push({
      key: 'nav-admin',
      label: 'แผงควบคุม Admin',
      subtitle: 'จัดการผู้ใช้งานและเวิร์กสเปซทั้งระบบ',
      category: 'ระบบ',
      badge: '🛡️',
      badgeClass: 'bg-amber-500 text-white',
      action: () => navigateTo('/admin')
    })
  }

  // Quick Actions
  list.push(
    {
      key: 'action-create-space',
      label: 'สร้าง Space (โปรเจกต์) ใหม่',
      subtitle: 'เปิดหน้าต่างสร้างกระดานงานใหม่ทันที',
      category: 'คำสั่งด่วน',
      badge: '+',
      badgeClass: 'bg-emerald-500 text-white',
      action: () => { isQuickCreateModalOpen.value = true }
    },
    {
      key: 'action-join-space',
      label: 'เข้าร่วมทีมด้วยรหัสเชิญ 6 หลัก',
      subtitle: 'กรอกรหัสเชิญเพื่อเข้า Space ของทีม',
      category: 'คำสั่งด่วน',
      badge: '🔑',
      badgeClass: 'bg-indigo-500 text-white',
      action: () => { isQuickJoinModalOpen.value = true }
    },
    {
      key: 'action-toggle-theme',
      label: isDark.value ? 'สลับเป็นโหมดสว่าง (Light Mode)' : 'สลับเป็นโหมดมืด (Dark Mode)',
      subtitle: 'เปลี่ยนสีหน้าจอทันที',
      category: 'คำสั่งด่วน',
      badge: isDark.value ? '☀️' : '🌙',
      badgeClass: 'bg-stone-200 dark:bg-slate-800',
      action: () => toggleTheme()
    }
  )

  return list
})

const flatResults = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return allItems.value.slice(0, 12)
  return allItems.value
    .filter(item =>
      item.label.toLowerCase().includes(q) ||
      (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
      item.category.toLowerCase().includes(q)
    )
    .slice(0, 12)
})

const moveSelection = (delta: number) => {
  const len = flatResults.value.length
  if (len === 0) return
  selectedIndex.value = (selectedIndex.value + delta + len) % len
}

const runItem = (item: SearchResultItem) => {
  close()
  item.action()
}

const executeSelected = () => {
  const item = flatResults.value[selectedIndex.value]
  if (item) runItem(item)
}

watch(isCommandSearchOpen, async (open) => {
  if (open) {
    query.value = ''
    selectedIndex.value = 0
    await nextTick()
    inputRef.value?.focus()
  }
})

watch(query, () => {
  selectedIndex.value = 0
})
</script>
