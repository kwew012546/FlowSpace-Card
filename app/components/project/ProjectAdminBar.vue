<!-- app/components/project/ProjectAdminBar.vue -->
<template>
  <aside
    v-if="visible"
    aria-label="Admin Control Bar"
    :class="isAdminEditUnlocked ? 'from-rose-700 via-amber-700 to-amber-800' : 'from-amber-600 via-amber-700 to-amber-800'"
    class="bg-gradient-to-r text-amber-50 px-3 sm:px-6 py-2 shadow-sm text-xs relative z-50 flex flex-wrap items-center justify-between gap-2 border-b border-amber-900/30 transition-all shrink-0"
  >
    <div class="flex flex-wrap items-center gap-2">
      <span class="flex h-2 w-2 relative shrink-0">
        <span class="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" :class="isAdminEditUnlocked ? 'bg-rose-300' : 'bg-amber-200'"></span>
        <span class="relative inline-flex rounded-full h-2 w-2" :class="isAdminEditUnlocked ? 'bg-rose-400' : 'bg-amber-300'"></span>
      </span>
      <span class="font-black tracking-wide flex items-center gap-1.5 shrink-0">
        <span>🛡️</span>
        <span>{{ isAdminEditUnlocked ? 'โหมดผู้ดูแลระบบ (เปิดแก้ไขฉุกเฉิน)' : 'โหมดผู้ดูแลระบบ (ดูอย่างเดียว)' }}</span>
      </span>
      <span class="text-amber-300/60 hidden sm:inline">•</span>
      <span class="text-amber-100 hidden sm:inline">
        เจ้าของบอร์ด: <strong class="text-white font-bold">{{ projectOwnerUsername || 'กำลังโหลด...' }}</strong>
      </span>
    </div>

    <div class="flex flex-wrap items-center gap-2 shrink-0">
      <button
        type="button"
        @click="$emit('toggle-edit')"
        :class="isAdminEditUnlocked
          ? 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-300/50'
          : 'bg-amber-950/50 hover:bg-amber-950/80 text-amber-100 border-amber-400/30'"
        class="min-h-[36px] px-2.5 py-1 font-bold rounded-lg transition-all text-xs flex items-center gap-1 shadow-sm border cursor-pointer"
        :title="isAdminEditUnlocked ? 'คลิกเพื่อกลับสู่โหมดดูอย่างเดียว (ป้องกันการเผลอแก้ไข)' : 'คลิกเพื่อปลดล็อกแก้ไขบอร์ดนี้ (ทุกการกระทำจะติดป้าย 🛡️ [ผู้ดูแลระบบ])'"
      >
        <span>{{ isAdminEditUnlocked ? '🔓' : '🔒' }}</span>
        <span>{{ isAdminEditUnlocked ? 'เปิดโหมดแก้ไขอยู่ (คลิกเพื่อล็อก)' : 'โหมดดูอย่างเดียว (คลิกเพื่อแก้ไข)' }}</span>
      </button>

      <button
        type="button"
        @click="$emit('request-delete')"
        class="min-h-[36px] px-2.5 py-1 bg-rose-600/90 hover:bg-rose-600 text-white font-bold rounded-lg transition-all text-xs flex items-center gap-1 shadow-sm border border-rose-400/40 cursor-pointer"
        title="ลบโปรเจกต์นี้ในฐานะผู้ดูแลระบบ"
      >
        <span>🗑️</span>
        <span>ลบโครงการนี้</span>
      </button>

      <NuxtLink
        to="/admin"
        class="min-h-[36px] px-3 py-1 bg-white hover:bg-amber-50 text-amber-900 font-extrabold rounded-lg transition-all text-xs flex items-center gap-1 shadow-sm"
        title="กลับสู่หน้าแผงควบคุมหลัก Admin Portal"
      >
        <span>⬅️</span>
        <span>กลับหน้า Admin</span>
      </NuxtLink>
    </div>
  </aside>
</template>

<script setup lang="ts">
defineProps<{
  visible: boolean
  isAdminEditUnlocked: boolean
  projectOwnerUsername?: string | null
}>()

defineEmits<{
  (e: 'toggle-edit'): void
  (e: 'request-delete'): void
}>()
</script>
