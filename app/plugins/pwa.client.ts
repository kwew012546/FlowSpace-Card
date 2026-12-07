// app/plugins/pwa.client.ts
export default defineNuxtPlugin(() => {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return

  const registerSw = async () => {
    try {
      await navigator.serviceWorker.register('/sw.js', { scope: '/' })
    } catch {
      // Fail-Safe: ไม่บล็อกการใช้งานเว็บหากเบราว์เซอร์ปิด Service Worker
    }
  }

  if (document.readyState === 'complete') {
    registerSw()
  } else {
    window.addEventListener('load', registerSw, { once: true })
  }
})
