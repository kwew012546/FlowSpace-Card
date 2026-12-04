// server/utils/jwt.ts
import crypto from 'crypto'

const rawSecret = process.env.JWT_SECRET?.trim()

if (process.env.NODE_ENV === 'production' && (!rawSecret || rawSecret.length < 32)) {
  throw new Error('[Security] JWT_SECRET must be set and at least 32 characters long in production.')
}

// หากไม่ได้ตั้งค่า JWT_SECRET บน Dev/Test ให้สร้างคีย์ลับเฉพาะตัวจาก DATABASE_URL แทนการใช้ข้อความสาธารณะ
export const JWT_SECRET =
  rawSecret ||
  (process.env.DATABASE_URL
    ? crypto.createHash('sha256').update(`flowspace-jwt:${process.env.DATABASE_URL}`).digest('hex')
    : 'super-secret-fallback-key')
