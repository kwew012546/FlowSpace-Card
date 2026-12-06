// server/utils/emailDomain.ts
import { resolveMx, resolve4, resolve6, lookup } from 'node:dns/promises'

const DNS_TIMEOUT_MS = 2000

const DEFINITIVE_MISSING_CODES = new Set(['ENOTFOUND', 'NXDOMAIN'])
const NO_RECORD_CODES = new Set(['ENODATA', 'NODATA'])

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      const err: any = new Error('DNS_TIMEOUT')
      err.code = 'ETIMEOUT'
      reject(err)
    }, ms)
    promise.then(
      (val) => {
        clearTimeout(timer)
        resolve(val)
      },
      (err) => {
        clearTimeout(timer)
        reject(err)
      }
    )
  })
}

/**
 * ตรวจสอบว่าโดเมนของอีเมลมีเซิร์ฟเวอร์รับจดหมายอยู่จริง (DNS MX / A / AAAA)
 * ใช้หลัก Fail-Open: จะปฏิเสธเฉพาะเมื่อ DNS ยืนยันชัดเจนว่าไม่มีโดเมน/ไม่มีที่รับเมล
 * หาก DNS ตอบช้า (timeout) หรือเครือข่ายขัดข้องชั่วคราว จะปล่อยผ่านเพื่อไม่ขวางผู้ใช้จริง
 */
export async function verifyEmailDomainExists(email: string): Promise<boolean> {
  if (process.env.PLAYWRIGHT_TEST === '1') {
    return true
  }

  const domain = email.split('@')[1]?.trim().toLowerCase()
  if (!domain || !domain.includes('.')) {
    return false
  }

  try {
    const mxRecords = await withTimeout(resolveMx(domain), DNS_TIMEOUT_MS)
    if (Array.isArray(mxRecords) && mxRecords.length > 0) {
      // RFC 7505 Null MX (exchange ว่างหรือ ".") แปลว่าโดเมนประกาศไม่รับอีเมล
      const hasValidMx = mxRecords.some(
        (rec) => typeof rec?.exchange === 'string' && rec.exchange.trim() !== '' && rec.exchange.trim() !== '.'
      )
      return hasValidMx
    }
  } catch (err: any) {
    const code = String(err?.code || '')
    if (DEFINITIVE_MISSING_CODES.has(code)) {
      return false
    }
    if (code === 'ECONNREFUSED') {
      // Fallback ไปใช้ OS resolver (เช่นบน Windows ที่ c-ares ติด ECONNREFUSED)
      try {
        const res = await withTimeout(lookup(domain), DNS_TIMEOUT_MS)
        return Boolean(res?.address)
      } catch (lookupErr: any) {
        const lCode = String(lookupErr?.code || '')
        if (DEFINITIVE_MISSING_CODES.has(lCode)) return false
        return true // Transient error -> Fail-Open
      }
    }
    if (!NO_RECORD_CODES.has(code)) {
      // Transient DNS error / timeout -> Fail-Open
      return true
    }
  }

  // RFC 5321 fallback: โดเมนบางแห่งไม่มี MX แต่ใช้ A/AAAA record รับเมลโดยตรง
  try {
    const ipv4 = await withTimeout(resolve4(domain), DNS_TIMEOUT_MS)
    if (Array.isArray(ipv4) && ipv4.length > 0) return true
  } catch (err: any) {
    const code = String(err?.code || '')
    if (DEFINITIVE_MISSING_CODES.has(code)) return false
    if (!NO_RECORD_CODES.has(code)) return true
  }

  try {
    const ipv6 = await withTimeout(resolve6(domain), DNS_TIMEOUT_MS)
    if (Array.isArray(ipv6) && ipv6.length > 0) return true
    return false
  } catch (err: any) {
    const code = String(err?.code || '')
    if (DEFINITIVE_MISSING_CODES.has(code) || NO_RECORD_CODES.has(code)) {
      return false
    }
    return true
  }
}
