// qa/_qa_helpers.mjs
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT_DIR = path.resolve(__dirname, '..')

const FEISTEL_KEYS = [0x5a3, 0x9e7, 0x3c9, 0x7f1]

let envLoaded = false

function parseEnvFileFallback(envPath) {
  if (!fs.existsSync(envPath)) return
  const raw = fs.readFileSync(envPath, 'utf8')
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIndex = trimmed.indexOf('=')
    if (eqIndex <= 0) continue

    const key = trimmed.slice(0, eqIndex).trim()
    if (!key || process.env[key] !== undefined) continue

    let value = trimmed.slice(eqIndex + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
      (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
    ) {
      value = value.slice(1, -1)
    }
    process.env[key] = value
  }
}

export function loadEnv() {
  if (envLoaded) return
  const envPath = path.resolve(ROOT_DIR, '.env')
  if (fs.existsSync(envPath)) {
    try {
      if (typeof process.loadEnvFile === 'function') {
        process.loadEnvFile(envPath)
      } else {
        parseEnvFileFallback(envPath)
      }
    } catch {
      parseEnvFileFallback(envPath)
    }
  }
  envLoaded = true
}

export function getBaseUrl() {
  loadEnv()
  return process.env.BASE_URL || 'http://localhost:3000'
}

export function resolveJwtSecret() {
  loadEnv()
  const rawSecret = process.env.JWT_SECRET?.trim()
  if (rawSecret) return rawSecret
  if (process.env.DATABASE_URL) {
    return crypto
      .createHash('sha256')
      .update(`flowspace-jwt:${process.env.DATABASE_URL}`)
      .digest('hex')
  }
  return 'super-secret-fallback-key'
}

function feistelRound(x, k) {
  return ((Math.imul(x, 2999) + k) ^ (x >>> 3)) & 0xfff
}

export function encodeProjectId(id) {
  const n = Number(id)
  if (!Number.isInteger(n) || n <= 0 || n >= 0xffffff) {
    return String(id)
  }
  let left = (n >>> 12) & 0xfff
  let right = n & 0xfff
  for (const k of FEISTEL_KEYS) {
    const nextLeft = right
    const nextRight = (left ^ feistelRound(right, k)) & 0xfff
    left = nextLeft
    right = nextRight
  }
  const encoded = ((left << 12) | right) >>> 0
  return `fs${encoded.toString(36).padStart(5, '0')}`
}

export function buildProjectPath(projectId, taskId = null) {
  const base = `/project/${encodeProjectId(projectId)}`
  const numericTaskId = taskId !== null && taskId !== undefined ? Number(taskId) : NaN
  if (Number.isInteger(numericTaskId) && numericTaskId > 0) {
    return `${base}?taskId=${numericTaskId}`
  }
  return base
}

export function buildSafeUsername(prefix, suffix = 'u') {
  const cleanPrefix = String(prefix).replace(/[^a-zA-Z0-9_]/g, '').slice(0, 14) || '__fs_e2e'
  const cleanSuffix = String(suffix).replace(/[^a-zA-Z0-9_]/g, '').slice(0, 8) || 'u'
  const rand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 5)
  return `${cleanPrefix}_${cleanSuffix}_${rand}`.slice(0, 30)
}

export class CookieJar {
  constructor() {
    this.cookies = {}
  }

  setFromHeaders(headers) {
    if (!headers) return
    if (typeof headers.getSetCookie === 'function') {
      const list = headers.getSetCookie()
      if (Array.isArray(list) && list.length > 0) {
        this.set(list)
        return
      }
    }
    const raw = typeof headers.get === 'function' ? headers.get('set-cookie') : null
    if (!raw) return
    const parts = raw.split(/,(?=[^;]+=[^;]+)/)
    this.set(parts)
  }

  set(cookieHeader) {
    if (!cookieHeader) return
    const parts = Array.isArray(cookieHeader) ? cookieHeader : [cookieHeader]
    for (const part of parts) {
      const segments = String(part).split(';')
      const kv = segments[0]?.trim()
      if (!kv) continue
      const eqIdx = kv.indexOf('=')
      if (eqIdx <= 0) continue

      const name = kv.slice(0, eqIdx).trim()
      const value = kv.slice(eqIdx + 1).trim()
      const attrs = segments.slice(1).map(s => s.trim().toLowerCase())
      const isExpired =
        value === '' ||
        attrs.some(a => a === 'max-age=0' || a.startsWith('max-age=-') || a.includes('1970'))

      if (isExpired) {
        delete this.cookies[name]
      } else {
        this.cookies[name] = value
      }
    }
  }

  toHeader() {
    return Object.entries(this.cookies)
      .map(([k, v]) => `${k}=${v}`)
      .join('; ')
  }
}

export async function request(reqPath, options = {}, jar = null) {
  const baseUrl = getBaseUrl()
  const fetchOptions = { ...options }
  const headers = { ...(options.headers || {}) }

  if (jar) {
    const cookieStr = jar.toHeader()
    if (cookieStr && !headers['Cookie'] && !headers['cookie']) {
      headers['Cookie'] = cookieStr
    }
  }

  const isFormData = typeof FormData !== 'undefined' && fetchOptions.body instanceof FormData
  if (isFormData) {
    delete headers['Content-Type']
    delete headers['content-type']
  } else if (
    fetchOptions.body !== undefined &&
    fetchOptions.body !== null &&
    typeof fetchOptions.body === 'object' &&
    !(fetchOptions.body instanceof Uint8Array) &&
    !Buffer.isBuffer(fetchOptions.body)
  ) {
    if (!headers['Content-Type'] && !headers['content-type']) {
      headers['Content-Type'] = 'application/json'
    }
    fetchOptions.body = JSON.stringify(fetchOptions.body)
  }

  const url = reqPath.startsWith('http://') || reqPath.startsWith('https://')
    ? reqPath
    : `${baseUrl}${reqPath}`

  const res = await fetch(url, { ...fetchOptions, headers })
  if (jar) {
    jar.setFromHeaders(res.headers)
  }

  const text = await res.text()
  let data = text
  try {
    data = JSON.parse(text)
  } catch {
    // Non-JSON response
  }

  return { status: res.status, ok: res.ok, headers: res.headers, data }
}

export function getSetCookieValues(headers) {
  if (!headers) return []
  if (typeof headers.getSetCookie === 'function') {
    const list = headers.getSetCookie()
    if (Array.isArray(list)) return list
  }
  const raw = typeof headers.get === 'function' ? headers.get('set-cookie') : null
  if (!raw) return []
  return raw.split(/,(?=[^;]+=[^;]+)/)
}

export function assertNoEmailFieldDeep(value, pathLabel = 'root') {
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertNoEmailFieldDeep(item, `${pathLabel}[${index}]`))
    return
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (k === 'email') {
        throw new Error(`Unexpected PII field "email" leaked at ${pathLabel}.${k}`)
      }
      assertNoEmailFieldDeep(v, `${pathLabel}.${k}`)
    }
  }
}

export async function cleanupQaEntities(
  prisma,
  { projectIds = [], userIds = [], emails = [], attachmentPaths = [] } = {}
) {
  if (!prisma) return

  const normalizedEmails = [
    ...new Set(
      emails
        .map(e => String(e || '').trim().toLowerCase())
        .filter(Boolean)
    ),
  ]

  let foundUsers = []
  if (normalizedEmails.length > 0) {
    foundUsers = await prisma.user
      .findMany({
        where: { email: { in: normalizedEmails } },
        select: { id: true },
      })
      .catch(() => [])
  }

  const allUserIds = [...new Set([...userIds, ...foundUsers.map(u => u.id)].filter(Boolean))]

  let ownedProjects = []
  if (allUserIds.length > 0) {
    ownedProjects = await prisma.project
      .findMany({
        where: { ownerId: { in: allUserIds } },
        select: { id: true },
      })
      .catch(() => [])
  }

  const allProjectIds = [...new Set([...projectIds, ...ownedProjects.map(p => p.id)].filter(Boolean))]

  let dbAttachments = []
  if (allProjectIds.length > 0) {
    dbAttachments = await prisma.attachment
      .findMany({
        where: { task: { projectId: { in: allProjectIds } } },
        select: { filePath: true },
      })
      .catch(() => [])
  }

  const allAttachmentPaths = [
    ...new Set([...attachmentPaths, ...dbAttachments.map(a => a.filePath)].filter(Boolean)),
  ]

  const uploadsDir = path.resolve(ROOT_DIR, 'public', 'uploads')
  for (const relPath of allAttachmentPaths) {
    if (typeof relPath === 'string' && relPath.startsWith('/uploads/')) {
      const target = path.resolve(ROOT_DIR, 'public', relPath.replace(/^\/+/, ''))
      if (target.startsWith(uploadsDir + path.sep) && fs.existsSync(target)) {
        try {
          fs.unlinkSync(target)
        } catch {
          // Best-effort cleanup
        }
      }
    }
  }

  if (allProjectIds.length > 0) {
    await prisma.project
      .deleteMany({
        where: { id: { in: allProjectIds } },
      })
      .catch(() => {})
  }

  if (allUserIds.length > 0) {
    await prisma.notification
      .deleteMany({
        where: { userId: { in: allUserIds } },
      })
      .catch(() => {})
    await prisma.user
      .deleteMany({
        where: { id: { in: allUserIds } },
      })
      .catch(() => {})
  }
}
