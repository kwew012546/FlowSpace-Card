<!-- app/layouts/workspace.vue -->
<template>
  <div class="h-[100dvh] max-h-[100dvh] w-full flex overflow-hidden bg-gradient-to-br from-[#fcf8f2] via-[#f7f0e4] to-[#f3e9d7] dark:from-[#070b14] dark:via-[#0b1120] dark:to-[#0f172a] text-stone-800 dark:text-slate-100 relative">
    <!-- Persistent Unified Sidebar -->
    <AppSidebar />

    <!-- Right Content Shell -->
    <div class="flex-1 min-w-0 h-full flex flex-col overflow-hidden relative">
      <!-- Mobile Compact Top Bar (< lg only) -->
      <div class="lg:hidden h-14 px-3 bg-[#fdfaf5]/95 dark:bg-[#0b1120]/95 backdrop-blur-md border-b border-amber-200/80 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0 z-40">
        <div class="flex items-center gap-2 min-w-0">
          <button
            type="button"
            @click="isMobileDrawerOpen = true"
            class="min-w-[44px] min-h-[44px] -ml-1 rounded-xl flex items-center justify-center text-stone-700 dark:text-slate-200 hover:bg-amber-100/70 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            aria-label="เปิดแถบเมนูด้านข้าง"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
          </button>
          <NuxtLink to="/dashboard" class="flex items-center gap-2 min-w-0">
            <span class="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white text-xs font-black shrink-0">
              FS
            </span>
            <span class="text-sm font-black text-stone-900 dark:text-white truncate">FlowSpace</span>
          </NuxtLink>
        </div>

        <div class="flex items-center gap-1 shrink-0">
          <button
            type="button"
            @click="isCommandSearchOpen = true"
            class="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-stone-600 dark:text-slate-300 hover:bg-amber-100/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="ค้นหาด่วน"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
            </svg>
          </button>
          <NuxtLink
            to="/inbox"
            class="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-stone-600 dark:text-slate-300 hover:bg-amber-100/70 dark:hover:bg-slate-800 transition-colors relative"
            aria-label="กล่องแจ้งเตือน"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
            </svg>
            <span
              v-if="unreadNotificationCount > 0"
              class="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-[#fdfaf5] dark:ring-[#0b1120]"
            />
          </NuxtLink>
        </div>
      </div>

      <!-- Active Page Slot -->
      <div class="flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden flex flex-col">
        <slot />
      </div>
    </div>

    <!-- Global Command Search (Ctrl+K) -->
    <CommandSearch />

    <!-- Global Customize Sidebar & Theme Modal -->
    <CustomizeSidebarModal />

    <!-- Global Template Center Modal (Space & Task Templates) -->
    <TemplateCenterModal />

    <!-- Global What's New Changelog Modal & Quiet Update Pill -->
    <WhatsNewModal />

    <!-- Global Quick Create Project Modal (Triggered from Sidebar +) -->
    <div
      v-if="isQuickCreateModalOpen"
      @click.self="closeQuickCreate"
      class="fixed inset-0 z-[180] bg-stone-950/55 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="สร้าง Space ใหม่"
    >
      <div class="w-full max-w-md bg-white dark:bg-slate-900 border border-amber-200 dark:border-slate-700 rounded-2xl p-6 shadow-2xl max-h-[90dvh] overflow-y-auto">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-lg font-black text-stone-800 dark:text-white flex items-center gap-2">
            <span class="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center text-sm">+</span>
            <span>สร้าง Space ใหม่</span>
          </h2>
          <button type="button" @click="closeQuickCreate" class="w-8 h-8 rounded-lg text-stone-400 hover:text-stone-700 flex items-center justify-center cursor-pointer" aria-label="ปิด">✕</button>
        </div>

        <form @submit.prevent="submitQuickCreate" class="space-y-4">
          <div>
            <label for="quick-space-name" class="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1.5">ชื่อ Space / โปรเจกต์ *</label>
            <input
              id="quick-space-name"
              v-model="quickCreateName"
              type="text"
              maxlength="50"
              required
              placeholder="เช่น Product Launch 2026"
              class="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-slate-700 text-sm font-semibold focus:outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label for="quick-space-desc" class="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1.5">คำอธิบายสั้นๆ (ไม่บังคับ)</label>
            <textarea
              id="quick-space-desc"
              v-model="quickCreateDesc"
              rows="2"
              maxlength="500"
              placeholder="อธิบายเป้าหมายของพื้นที่ทำงานนี้..."
              class="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-slate-700 text-sm focus:outline-none focus:border-amber-500"
            />
          </div>
          <p v-if="quickCreateError" class="text-xs font-bold text-rose-600 bg-rose-50 dark:bg-rose-500/15 px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-500/30">
            {{ quickCreateError }}
          </p>
          <div class="flex items-center justify-between gap-2 pt-2">
            <button
              type="button"
              @click="openTemplatesFromQuickCreate"
              class="text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
            >
              เลือกจากเทมเพลต →
            </button>
            <div class="flex items-center gap-2">
              <button type="button" @click="closeQuickCreate" class="min-h-[42px] px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold cursor-pointer">
                ยกเลิก
              </button>
              <button
                type="submit"
                :disabled="isSubmittingQuickCreate || !quickCreateName.trim()"
                class="min-h-[42px] px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 disabled:opacity-50 text-white text-xs font-extrabold shadow-md cursor-pointer"
              >
                {{ isSubmittingQuickCreate ? 'กำลังสร้าง...' : 'สร้างและเปิดใช้งาน' }}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>

    <!-- Global Quick Join Project Modal (Triggered from Sidebar +) -->
    <div
      v-if="isQuickJoinModalOpen"
      @click.self="closeQuickJoin"
      class="fixed inset-0 z-[180] bg-stone-950/55 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="เข้าร่วม Space ด้วยรหัสเชิญ"
    >
      <div class="w-full max-w-sm bg-white dark:bg-slate-900 border border-amber-200 dark:border-slate-700 rounded-2xl p-6 shadow-2xl">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-lg font-black text-stone-800 dark:text-white">เข้าร่วมด้วยรหัสเชิญ</h2>
          <button type="button" @click="closeQuickJoin" class="w-8 h-8 rounded-lg text-stone-400 hover:text-stone-700 flex items-center justify-center cursor-pointer" aria-label="ปิด">✕</button>
        </div>

        <form @submit.prevent="submitQuickJoin" class="space-y-4">
          <div>
            <label for="quick-join-code" class="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1.5">รหัสเชิญ 6 หลัก</label>
            <input
              id="quick-join-code"
              v-model="quickJoinCode"
              type="text"
              required
              placeholder="กรอกรหัสเชิญ เช่น A1B2C3"
              class="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-slate-700 text-sm font-mono font-bold tracking-widest uppercase focus:outline-none focus:border-amber-500"
            />
          </div>
          <p v-if="quickJoinError" class="text-xs font-bold text-rose-600 bg-rose-50 dark:bg-rose-500/15 px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-500/30">
            {{ quickJoinError }}
          </p>
          <div class="flex items-center justify-end gap-2 pt-2">
            <button type="button" @click="closeQuickJoin" class="min-h-[42px] px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold cursor-pointer">
              ยกเลิก
            </button>
            <button
              type="submit"
              :disabled="isSubmittingQuickJoin || !quickJoinCode.trim()"
              class="min-h-[42px] px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 disabled:opacity-50 text-white text-xs font-extrabold shadow-md cursor-pointer"
            >
              {{ isSubmittingQuickJoin ? 'กำลังตรวจสอบ...' : 'เข้าร่วมทีม' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Global Logout Confirmation Modal -->
    <div
      v-if="isLogoutModalOpen"
      @click.self="isLogoutModalOpen = false"
      class="fixed inset-0 z-[190] bg-stone-950/55 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="ยืนยันการออกจากระบบ"
    >
      <div class="w-full max-w-sm bg-white dark:bg-slate-900 border border-amber-200 dark:border-slate-700 rounded-2xl p-6 shadow-2xl text-center">
        <div class="w-12 h-12 mx-auto mb-3 rounded-2xl bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" />
          </svg>
        </div>
        <h3 class="text-base font-black text-stone-800 dark:text-white mb-1">ออกจากระบบใช่หรือไม่?</h3>
        <p class="text-xs text-stone-500 dark:text-slate-400 mb-5">คุณสามารถกลับเข้าสู่ระบบใหม่ได้ทุกเมื่อ</p>
        <div class="flex items-center justify-center gap-2.5">
          <button
            type="button"
            @click="isLogoutModalOpen = false"
            class="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            @click="confirmLogout"
            class="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer shadow-sm"
          >
            ออกจากระบบ
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { clearStoredUser } from '~/utils/authStorage'

const {
  isMobileDrawerOpen,
  isCommandSearchOpen,
  isQuickCreateModalOpen,
  isQuickJoinModalOpen,
  isTemplateCenterOpen,
  isLogoutModalOpen,
  unreadNotificationCount,
  toggleSidebarCollapsed,
  initWorkspaceNav,
  refreshProjects,
  refreshNotifications,
  refreshMyTaskCount,
  resetWorkspaceNav
} = useWorkspaceNav()

const { isCustomizeSidebarOpen } = useWorkspacePrefs()

const quickCreateName = ref('')
const quickCreateDesc = ref('')
const quickCreateError = ref('')
const isSubmittingQuickCreate = ref(false)

const quickJoinCode = ref('')
const quickJoinError = ref('')
const isSubmittingQuickJoin = ref(false)

const closeQuickCreate = () => {
  isQuickCreateModalOpen.value = false
  quickCreateName.value = ''
  quickCreateDesc.value = ''
  quickCreateError.value = ''
}

const openTemplatesFromQuickCreate = () => {
  closeQuickCreate()
  isTemplateCenterOpen.value = true
}

const closeQuickJoin = () => {
  isQuickJoinModalOpen.value = false
  quickJoinCode.value = ''
  quickJoinError.value = ''
}

const submitQuickCreate = async () => {
  if (!quickCreateName.value.trim() || isSubmittingQuickCreate.value) return
  isSubmittingQuickCreate.value = true
  quickCreateError.value = ''
  try {
    const res: any = await $fetch('/api/projects/create', {
      method: 'POST',
      body: {
        name: quickCreateName.value.trim(),
        description: quickCreateDesc.value.trim()
      }
    })
    if (res?.success && res.project) {
      closeQuickCreate()
      await refreshProjects()
      navigateTo(buildProjectUrl(res.project.id, res.project.name))
    }
  } catch (err: any) {
    quickCreateError.value = err?.data?.message || 'ไม่สามารถสร้าง Space ได้ กรุณาลองใหม่'
  } finally {
    isSubmittingQuickCreate.value = false
  }
}

const submitQuickJoin = async () => {
  if (!quickJoinCode.value.trim() || isSubmittingQuickJoin.value) return
  isSubmittingQuickJoin.value = true
  quickJoinError.value = ''
  try {
    const res: any = await $fetch('/api/projects/join', {
      method: 'POST',
      body: { inviteCode: quickJoinCode.value.trim() }
    })
    if (res?.success) {
      closeQuickJoin()
      await refreshProjects()
      navigateTo(buildProjectUrl(res.projectId))
    }
  } catch (err: any) {
    quickJoinError.value = err?.data?.message || 'รหัสเชิญไม่ถูกต้องหรือหมดอายุ'
  } finally {
    isSubmittingQuickJoin.value = false
  }
}

const confirmLogout = async () => {
  isLogoutModalOpen.value = false
  try {
    await $fetch('/api/auth/logout', { method: 'POST' })
  } catch {}
  clearStoredUser()
  resetWorkspaceNav()
  navigateTo('/login')
}

const handleGlobalShortcut = (e: KeyboardEvent) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    isCommandSearchOpen.value = !isCommandSearchOpen.value
    return
  }
  if ((e.ctrlKey || e.metaKey) && e.key === '\\') {
    e.preventDefault()
    toggleSidebarCollapsed()
    return
  }
  if (e.key === 'Escape') {
    if (isTemplateCenterOpen.value) isTemplateCenterOpen.value = false
    if (isCustomizeSidebarOpen.value) isCustomizeSidebarOpen.value = false
    if (isQuickCreateModalOpen.value) closeQuickCreate()
    if (isQuickJoinModalOpen.value) closeQuickJoin()
    if (isLogoutModalOpen.value) isLogoutModalOpen.value = false
    if (isMobileDrawerOpen.value) isMobileDrawerOpen.value = false
  }
}

const handleVisibilitySync = () => {
  if (document.visibilityState === 'visible') {
    refreshProjects()
    refreshNotifications()
    refreshMyTaskCount()
  }
}

const { checkWhatsNewOnWorkspace } = useAppVersion()

onMounted(() => {
  initWorkspaceNav()
  checkWhatsNewOnWorkspace()
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', handleGlobalShortcut)
    window.addEventListener('visibilitychange', handleVisibilitySync)
  }
})

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleGlobalShortcut)
    window.removeEventListener('visibilitychange', handleVisibilitySync)
  }
})
</script>
