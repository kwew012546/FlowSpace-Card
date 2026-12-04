<!-- app/pages/index.vue -->
<template>
  <div class="min-h-screen min-h-[100dvh] bg-[#fcf8f2] dark:bg-[#070b14]" />
</template>

<script setup>
definePageMeta({
  middleware: [
    () => {
      if (import.meta.server) {
        const user = useRequestEvent()?.context.auth?.user
        return navigateTo(user ? '/dashboard' : '/login', { replace: true })
      }
      if (import.meta.client) {
        let user = null
        try {
          user = sessionStorage.getItem('user') || localStorage.getItem('user')
        } catch {}
        return navigateTo(user ? '/dashboard' : '/login', { replace: true })
      }
    }
  ]
})
</script>