// app/utils/authStorage.ts
// จัดการแคชข้อมูลผู้ใช้ฝั่ง Client ให้สอดคล้องกับโหมด "ลงชื่อเข้าใช้ค้างไว้ (Remember Me)"
// - โหมดปกติ (ไม่ติ๊ก): เก็บใน sessionStorage เพื่อไม่ให้เหลือข้อมูลค้างในเครื่องหลังปิดเบราว์เซอร์
// - โหมดจดจำ (ติ๊ก 7 วัน): เก็บใน localStorage

export function getStoredUserRaw(): string | null {
  if (typeof window === 'undefined') return null
  try {
    return sessionStorage.getItem('user') || localStorage.getItem('user')
  } catch {
    return null
  }
}

export function setStoredUser(user: unknown, persistent?: boolean): void {
  if (typeof window === 'undefined') return
  try {
    const serialized = JSON.stringify(user)
    if (persistent === true) {
      localStorage.setItem('user', serialized)
      sessionStorage.removeItem('user')
      return
    }
    if (persistent === false) {
      sessionStorage.setItem('user', serialized)
      localStorage.removeItem('user')
      return
    }
    // กรณีอัปเดตข้อมูลระหว่างใช้งาน (เช่น /api/auth/me) ให้คงพื้นที่จัดเก็บเดิมไว้
    if (localStorage.getItem('user') !== null) {
      localStorage.setItem('user', serialized)
    } else {
      sessionStorage.setItem('user', serialized)
    }
  } catch {}
}

export function clearStoredUser(): void {
  if (typeof window === 'undefined') return
  try { sessionStorage.removeItem('user') } catch {}
  try { localStorage.removeItem('user') } catch {}
}
