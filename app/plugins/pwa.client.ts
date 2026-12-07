// app/plugins/pwa.client.ts
const CHUNK_RELOAD_KEY = 'flowspace_chunk_reload_at'

export default defineNuxtPlugin((nuxtApp) => {
  if (typeof window === 'undefined') return

  const { markUpdateAvailable } = useAppVersion()

  // 1. Auto-Recover เมื่อมีการ Deploy ใหม่ระหว่างใช้งานแล้วไฟล์ JS Chunk เก่าหาย (ป้องกันหน้าขาว/ปุ่มตาย)
  nuxtApp.hook('app:chunkError', () => {
    try {
      const lastReload = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0)
      if (Date.now() - lastReload > 15_000) {
        sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()))
        window.location.reload()
      }
    } catch {
      window.location.reload()
    }
  })

  // 2. ลงทะเบียน Service Worker + ตรวจจับอัปเดตเวอร์ชันใหม่แบบเงียบๆ
  if (!('serviceWorker' in navigator)) return

  const registerSw = async () => {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' })

      registration.addEventListener('updatefound', () => {
        const installing = registration.installing
        if (!installing) return
        installing.addEventListener('statechange', () => {
          // แจ้งเตือนเฉพาะเมื่อมี Service Worker ตัวเก่าคุมอยู่ก่อนแล้ว (แปลว่านี่คือการอัปเดต ไม่ใช่เข้าครั้งแรก)
          if (installing.state === 'installed' && navigator.serviceWorker.controller) {
            markUpdateAvailable()
          }
        })
      })

      // เช็กอัปเดตเงียบๆ เมื่อผู้ใช้สลับกลับมาเปิดแท็บ/แอปอีกครั้ง
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          registration.update().catch(() => {})
        }
      })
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
