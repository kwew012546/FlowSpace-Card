<!-- app/components/WhatsNewModal.vue -->
<template>
  <Teleport to="body">
    <!-- 1. Quiet Update Pill (แสดงเฉพาะเมื่อมีเวอร์ชันใหม่ระหว่างเปิดแอปค้างไว้) -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 translate-y-2"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 translate-y-2"
    >
      <div
        v-if="isUpdateAvailable && !isWhatsNewOpen"
        data-testid="pwa-update-pill"
        role="status"
        aria-live="polite"
        class="fixed bottom-4 right-4 z-[190] max-w-[calc(100vw-2rem)] rounded-2xl bg-slate-900/95 dark:bg-slate-900 border border-amber-400/40 text-white shadow-2xl px-3.5 py-2.5 flex items-center gap-3"
      >
        <span class="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" aria-hidden="true"></span>
        <span class="text-xs font-bold leading-snug">มีเวอร์ชันใหม่พร้อมใช้งาน</span>
        <button
          type="button"
          @click="applyAppUpdate"
          class="min-h-[34px] px-3 py-1 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition-colors cursor-pointer shrink-0"
        >
          อัปเดตเลย
        </button>
        <button
          type="button"
          @click="isUpdateAvailable = false"
          aria-label="ซ่อนการแจ้งเตือนอัปเดต"
          class="w-7 h-7 rounded-lg text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
        >
          ✕
        </button>
      </div>
    </Transition>

    <!-- 2. What's New / Changelog Modal (กดพื้นที่ว่างด้านนอกเพื่อปิดได้) -->
    <div
      v-if="isWhatsNewOpen"
      data-testid="whats-new-modal"
      @click.self="dismissWhatsNew"
      class="fixed inset-0 z-[210] bg-stone-950/65 sm:backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="whats-new-title"
    >
      <div class="w-full max-w-lg max-h-[85dvh] flex flex-col rounded-2xl bg-[#fdfaf5] dark:bg-[#111827] border border-amber-200/90 dark:border-slate-700/90 shadow-2xl overflow-hidden">
        <!-- Header -->
        <div class="px-5 py-4 border-b border-amber-200/70 dark:border-slate-800 flex items-start justify-between gap-3 shrink-0">
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <span class="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                FS
              </span>
              <h2 id="whats-new-title" class="text-base sm:text-lg font-black text-stone-900 dark:text-white">
                มีอะไรใหม่
              </h2>
            </div>
            <p class="text-xs font-semibold text-stone-500 dark:text-slate-400 mt-1.5">
              <template v-if="previousSeenVersion">
                แอปอัปเดตจาก <span class="text-amber-700 dark:text-amber-400 font-extrabold">v{{ previousSeenVersion }}</span> เป็น <span class="text-amber-700 dark:text-amber-400 font-extrabold">v{{ appVersion }}</span> แล้ว
              </template>
              <template v-else>
                ประวัติการอัปเดตของ FlowSpace (เวอร์ชันล่าสุด v{{ appVersion }})
              </template>
            </p>
          </div>
          <button
            type="button"
            data-testid="whats-new-close-x"
            @click="dismissWhatsNew"
            aria-label="ปิดหน้าต่างมีอะไรใหม่"
            class="min-w-[38px] min-h-[38px] rounded-xl text-stone-400 hover:text-stone-800 dark:hover:text-white hover:bg-stone-200/60 dark:hover:bg-slate-800 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>

        <!-- Scrollable Changelog Entries -->
        <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4 space-y-5">
          <section
            v-for="entry in visibleEntries"
            :key="entry.version"
            class="space-y-2"
          >
            <div class="flex items-baseline gap-2.5">
              <h3 class="text-sm font-black text-amber-700 dark:text-amber-400 tabular-nums">
                V{{ entry.version }}
              </h3>
              <span class="text-[11px] font-semibold text-stone-400 dark:text-slate-500">
                {{ entry.date }}
              </span>
            </div>
            <ul class="space-y-2 pl-4 list-disc marker:text-amber-500 dark:marker:text-amber-400">
              <li
                v-for="(item, idx) in entry.highlights"
                :key="idx"
                class="text-xs sm:text-[13px] font-medium text-stone-700 dark:text-slate-200 leading-relaxed"
              >
                {{ item }}
              </li>
            </ul>
          </section>

          <div v-if="hasHiddenOlderEntries" class="pt-1">
            <button
              type="button"
              @click="showAllHistory = true"
              class="text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
            >
              ดูประวัติเวอร์ชันก่อนหน้าทั้งหมด →
            </button>
          </div>
        </div>

        <!-- Footer -->
        <div class="px-5 py-3.5 border-t border-amber-200/70 dark:border-slate-800 bg-white/60 dark:bg-slate-900/70 flex items-center justify-between gap-3 shrink-0">
          <span class="text-[11px] font-medium text-stone-400 dark:text-slate-500">
            กดพื้นที่ว่างด้านนอกเพื่อปิดได้
          </span>
          <button
            type="button"
            data-testid="whats-new-ok-btn"
            @click="dismissWhatsNew"
            class="min-h-[42px] px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-xs sm:text-sm font-extrabold shadow-sm transition-colors cursor-pointer"
          >
            เข้าใจแล้ว
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'

const {
  appVersion,
  isWhatsNewOpen,
  previousSeenVersion,
  showAllHistory,
  isUpdateAvailable,
  visibleEntries,
  hasHiddenOlderEntries,
  dismissWhatsNew,
  applyAppUpdate
} = useAppVersion()

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && isWhatsNewOpen.value) {
    dismissWhatsNew()
  }
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', handleKeydown)
  }
})

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleKeydown)
  }
})
</script>
