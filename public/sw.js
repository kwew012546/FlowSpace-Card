// public/sw.js — Lightweight, SSE-Safe & API-Safe Service Worker for FlowSpace PWA
const SW_VERSION = 'flowspace-pwa-v2.2.1'

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

// Network-only pass-through for all API, Auth, and SSE requests (zero stale data / zero SSE interference)
// Navigation requests show a clean Thai offline recovery screen only when the network actually fails
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return

  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/')) return

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(() => {
        const offlineHtml = `<!doctype html>
<html lang="th">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>FlowSpace — ออฟไลน์ชั่วคราว</title>
  <style>
    body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#0b1120;color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;padding:24px;text-align:center}
    .card{max-width:380px;background:#111827;border:1px solid #334155;border-radius:20px;padding:28px}
    h1{font-size:18px;margin:12px 0 8px}
    p{font-size:13px;color:#94a3b8;line-height:1.6;margin:0 0 20px}
    button{background:#f59e0b;color:#fff;border:0;border-radius:12px;padding:12px 20px;font-weight:700;font-size:14px;cursor:pointer;min-height:44px}
  </style>
</head>
<body>
  <div class="card">
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="56" height="56" aria-hidden="true" style="border-radius:14px">
      <defs><linearGradient id="g" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#F59E0B"/><stop offset="100%" stop-color="#EA580C"/></linearGradient></defs>
      <rect width="64" height="64" rx="16" fill="url(#g)"/>
      <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif" font-weight="900" font-size="26">FS</text>
    </svg>
    <h1>ไม่สามารถเชื่อมต่ออินเทอร์เน็ตได้</h1>
    <p>กรุณาตรวจสอบสัญญาณอินเทอร์เน็ตของคุณ แล้วกดลองใหม่อีกครั้งเพื่อใช้งาน FlowSpace ต่อ</p>
    <button onclick="location.reload()">ลองเชื่อมต่อใหม่</button>
  </div>
</body>
</html>`
        return new Response(offlineHtml, {
          status: 503,
          headers: { 'Content-Type': 'text/html; charset=utf-8' }
        })
      })
    )
  }
})
