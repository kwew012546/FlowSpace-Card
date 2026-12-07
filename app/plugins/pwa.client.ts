// app/plugins/pwa.client.ts
const CHUNK_RELOAD_KEY = 'flowspace_chunk_reload_at'
const VERSION_CHECK_THROTTLE_MS = 60_000
const VERSION_POLL_INTERVAL_MS = 5 * 60_000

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

  // 2. ตรวจจับ Deploy ใหม่ทุกครั้งที่ Push ขึ้น main ผ่าน /api/version (ไม่ต้องคอยแก้ sw.js เอง)
  let initialBuildId: string | null = null
  let lastCheckedAt = 0

  const checkServerVersion = async (force = false) => {
    const now = Date.now()
    if (!force && now - lastCheckedAt < VERSION_CHECK_THROTTLE_MS) return
    lastCheckedAt = now
    try {
      const res = await fetch('/api/version', { cache: 'no-store' })
      if (!res.ok) return
      const data = await res.json()
      const remoteBuildId = typeof data?.buildId === 'string' ? data.buildId : null
      if (!remoteBuildId) return

      if (!initialBuildId) {
        initialBuildId = remoteBuildId
        return
      }
      if (remoteBuildId !== initialBuildId) {
        markUpdateAvailable()
      }
    } catch {
      // Fail-Safe: ออฟไลน์หรือเน็ตสะดุดชั่วคราวให้ข้ามเงียบๆ
    }
  }

  // 3. ลงทะเบียน Service Worker + เช็กอัปเดตทั้ง SW และ /api/version
  const initPwa = async () => {
    checkServerVersion(true)

    let registration: ServiceWorkerRegistration | null = null
    if ('serviceWorker' in navigator) {
      try {
        registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' })
        registration.addEventListener('updatefound', () => {
          const installing = registration?.installing
          if (!installing) return
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              markUpdateAvailable()
            }
          })
        })
      } catch {
        // Fail-Safe: ไม่บล็อกการใช้งานเว็บหากเบราว์เซอร์ปิด Service Worker
      }
    }

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkServerVersion(false)
        registration?.update().catch(() => {})
      }
    })

    window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        checkServerVersion(false)
      }
    }, VERSION_POLL_INTERVAL_MS)
  }

  if (document.readyState === 'complete') {
    initPwa()
  } else {
    window.addEventListener('load', initPwa, { once: true })
  }
})
