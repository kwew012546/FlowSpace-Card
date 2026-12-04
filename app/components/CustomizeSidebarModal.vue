<!-- app/components/CustomizeSidebarModal.vue -->
<template>
  <Teleport to="body">
    <div
      v-if="isCustomizeSidebarOpen"
      @click.self="closeModal"
      class="fixed inset-0 z-[185] bg-stone-950/55 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="ปรับแต่งแถบนำทางและธีม"
    >
      <div
        data-testid="customize-sidebar-modal"
        class="w-full max-w-md bg-white dark:bg-slate-900 border border-amber-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]"
      >
        <!-- Header -->
        <div class="px-5 py-4 border-b border-amber-200/70 dark:border-slate-800 flex items-center justify-between bg-[#fdfaf5] dark:bg-slate-900/90">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75" />
              </svg>
            </span>
            <div class="min-w-0">
              <h2 class="text-sm font-black text-stone-900 dark:text-white truncate">ปรับแต่งแถบข้าง (Customize Sidebar)</h2>
              <p class="text-[11px] text-stone-500 dark:text-slate-400 truncate">บันทึกอัตโนมัติและซิงก์แบบ SSR ไม่มีอาการกระพริบ</p>
            </div>
          </div>
          <button
            type="button"
            data-testid="pref-close-btn"
            @click="closeModal"
            class="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-stone-400 hover:text-stone-700 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            aria-label="ปิดหน้าต่างปรับแต่ง"
          >
            ✕
          </button>
        </div>

        <!-- Body -->
        <div class="p-5 space-y-5 overflow-y-auto">
          <!-- Section 1: Home Navigation Visibility -->
          <section class="space-y-2">
            <h3 class="text-[11px] font-extrabold uppercase tracking-wider text-stone-400 dark:text-slate-500">
              เมนูหน้าหลัก (Home)
            </h3>

            <button
              type="button"
              data-testid="pref-home-inbox"
              @click="togglePref('showInbox')"
              :aria-pressed="prefs.showInbox"
              class="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 transition-all cursor-pointer text-left"
              :class="prefs.showInbox
                ? 'bg-amber-50/70 dark:bg-amber-500/10 border-amber-300/80 dark:border-amber-500/35 text-stone-900 dark:text-white'
                : 'bg-stone-50 dark:bg-slate-950/70 border-stone-200 dark:border-slate-800 text-stone-500 dark:text-slate-400'"
            >
              <div>
                <p class="text-xs font-extrabold">แสดงกล่องแจ้งเตือน (Inbox)</p>
                <p class="text-[11px] text-stone-500 dark:text-slate-400">แสดงลิงก์ Inbox และตัวเลขแจ้งเตือนบนแถบข้าง</p>
              </div>
              <span
                class="w-10 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0"
                :class="prefs.showInbox ? 'bg-amber-500 justify-end' : 'bg-stone-300 dark:bg-slate-700 justify-start'"
              >
                <span class="w-5 h-5 rounded-full bg-white shadow-xs"></span>
              </span>
            </button>

            <button
              type="button"
              data-testid="pref-home-mytasks"
              @click="togglePref('showMyTasks')"
              :aria-pressed="prefs.showMyTasks"
              class="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 transition-all cursor-pointer text-left"
              :class="prefs.showMyTasks
                ? 'bg-amber-50/70 dark:bg-amber-500/10 border-amber-300/80 dark:border-amber-500/35 text-stone-900 dark:text-white'
                : 'bg-stone-50 dark:bg-slate-950/70 border-stone-200 dark:border-slate-800 text-stone-500 dark:text-slate-400'"
            >
              <div>
                <p class="text-xs font-extrabold">แสดงงานของฉัน (My Tasks)</p>
                <p class="text-[11px] text-stone-500 dark:text-slate-400">แสดงทางลัดหน้ารวมการ์ดงานที่รับผิดชอบ</p>
              </div>
              <span
                class="w-10 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0"
                :class="prefs.showMyTasks ? 'bg-amber-500 justify-end' : 'bg-stone-300 dark:bg-slate-700 justify-start'"
              >
                <span class="w-5 h-5 rounded-full bg-white shadow-xs"></span>
              </span>
            </button>
          </section>

          <!-- Section 2: Workspace Sections & Density -->
          <section class="space-y-2">
            <h3 class="text-[11px] font-extrabold uppercase tracking-wider text-stone-400 dark:text-slate-500">
              พื้นที่ทำงานและความหนาแน่น (Sections)
            </h3>

            <button
              type="button"
              data-testid="pref-show-spaces"
              @click="togglePref('showSpaces')"
              :aria-pressed="prefs.showSpaces"
              class="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 transition-all cursor-pointer text-left"
              :class="prefs.showSpaces
                ? 'bg-amber-50/70 dark:bg-amber-500/10 border-amber-300/80 dark:border-amber-500/35 text-stone-900 dark:text-white'
                : 'bg-stone-50 dark:bg-slate-950/70 border-stone-200 dark:border-slate-800 text-stone-500 dark:text-slate-400'"
            >
              <div>
                <p class="text-xs font-extrabold">แสดงรายการ Spaces</p>
                <p class="text-[11px] text-stone-500 dark:text-slate-400">แสดงรายชื่อโปรเจกต์ทั้งหมดในแถบนำทางด้านข้าง</p>
              </div>
              <span
                class="w-10 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0"
                :class="prefs.showSpaces ? 'bg-amber-500 justify-end' : 'bg-stone-300 dark:bg-slate-700 justify-start'"
              >
                <span class="w-5 h-5 rounded-full bg-white shadow-xs"></span>
              </span>
            </button>

            <button
              type="button"
              data-testid="pref-compact-mode"
              @click="togglePref('compactMode')"
              :aria-pressed="prefs.compactMode"
              class="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 transition-all cursor-pointer text-left"
              :class="prefs.compactMode
                ? 'bg-amber-50/70 dark:bg-amber-500/10 border-amber-300/80 dark:border-amber-500/35 text-stone-900 dark:text-white'
                : 'bg-stone-50 dark:bg-slate-950/70 border-stone-200 dark:border-slate-800 text-stone-500 dark:text-slate-400'"
            >
              <div>
                <p class="text-xs font-extrabold">โหมดกะทัดรัด (Compact Mode)</p>
                <p class="text-[11px] text-stone-500 dark:text-slate-400">ลดระยะห่างรายการในแถบข้างเพื่อแสดงพื้นที่ได้มากขึ้น</p>
              </div>
              <span
                class="w-10 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0"
                :class="prefs.compactMode ? 'bg-amber-500 justify-end' : 'bg-stone-300 dark:bg-slate-700 justify-start'"
              >
                <span class="w-5 h-5 rounded-full bg-white shadow-xs"></span>
              </span>
            </button>
          </section>

          <!-- Section 3: Accent Color -->
          <section class="space-y-2">
            <h3 class="text-[11px] font-extrabold uppercase tracking-wider text-stone-400 dark:text-slate-500">
              สีเน้นหลัก (Accent Color)
            </h3>
            <div class="grid grid-cols-4 gap-2">
              <button
                v-for="opt in accentOptions"
                :key="opt.id"
                type="button"
                :data-testid="`pref-accent-${opt.id}`"
                @click="setAccent(opt.id)"
                :aria-pressed="prefs.accent === opt.id"
                class="min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-extrabold flex flex-col items-center justify-center gap-1 transition-all cursor-pointer"
                :class="prefs.accent === opt.id
                  ? 'border-stone-900 dark:border-white bg-stone-100/90 dark:bg-slate-800 ring-2 ring-amber-400/50'
                  : 'border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-stone-50 dark:hover:bg-slate-800/80'"
              >
                <span class="w-4 h-4 rounded-full shadow-xs" :style="{ backgroundColor: opt.hex }"></span>
                <span class="text-[11px]">{{ opt.label }}</span>
              </button>
            </div>
          </section>

          <!-- Section 4: Theme Mode -->
          <section class="space-y-2">
            <h3 class="text-[11px] font-extrabold uppercase tracking-wider text-stone-400 dark:text-slate-500">
              ธีมการแสดงผล (Theme)
            </h3>
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-testid="pref-theme-light"
                @click="setTheme('light')"
                :aria-pressed="theme === 'light'"
                class="min-h-[44px] px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer"
                :class="theme === 'light'
                  ? 'bg-amber-100/90 border-amber-400 text-amber-950 shadow-xs'
                  : 'bg-white dark:bg-slate-950 border-stone-200 dark:border-slate-700 text-stone-600 dark:text-slate-300'"
              >
                <span>☀️</span>
                <span>โหมดสว่าง (Light)</span>
              </button>
              <button
                type="button"
                data-testid="pref-theme-dark"
                @click="setTheme('dark')"
                :aria-pressed="theme === 'dark'"
                class="min-h-[44px] px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer"
                :class="theme === 'dark'
                  ? 'bg-slate-800 border-amber-400 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-950 border-stone-200 dark:border-slate-700 text-stone-600 dark:text-slate-300'"
              >
                <span>🌙</span>
                <span>โหมดมืด (Dark)</span>
              </button>
            </div>
          </section>
        </div>

        <!-- Footer -->
        <div class="px-5 py-3.5 border-t border-amber-200/70 dark:border-slate-800 bg-[#faf5ec]/80 dark:bg-slate-950/60 flex items-center justify-between gap-2">
          <button
            type="button"
            data-testid="pref-reset-btn"
            @click="handleReset"
            class="min-h-[40px] px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-stone-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
          >
            รีเซ็ตค่าเริ่มต้น
          </button>
          <button
            type="button"
            @click="closeModal"
            class="min-h-[40px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold transition-colors shadow-xs cursor-pointer"
          >
            เสร็จสิ้น
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import type { WorkspaceAccent } from '~/composables/useWorkspacePrefs'

const {
  prefs,
  isCustomizeSidebarOpen,
  togglePref,
  setAccent,
  resetPrefs
} = useWorkspacePrefs()

const { theme, setTheme } = useTheme()

const accentOptions: Array<{ id: WorkspaceAccent; label: string; hex: string }> = [
  { id: 'amber', label: 'Amber', hex: '#f59e0b' },
  { id: 'indigo', label: 'Indigo', hex: '#6366f1' },
  { id: 'emerald', label: 'Emerald', hex: '#10b981' },
  { id: 'rose', label: 'Rose', hex: '#f43f5e' }
]

const closeModal = () => {
  isCustomizeSidebarOpen.value = false
}

const handleReset = () => {
  resetPrefs()
  setTheme('light')
}
</script>
