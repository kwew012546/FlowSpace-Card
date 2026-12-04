import type { BrowserContext, Page } from '@playwright/test'
import jwt from 'jsonwebtoken'
import { getBaseUrl, getJwtSecret } from './env'

export interface TestUserIdentity {
  id: number
  email: string
  username: string
  role?: string
}

const FEISTEL_KEYS = [0x5a3, 0x9e7, 0x3c9, 0x7f1] as const

function feistelRound(x: number, k: number): number {
  return ((Math.imul(x, 2999) + k) ^ (x >>> 3)) & 0xfff
}

export function encodeProjectId(id: number | string): string {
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

export function toProjectSlug(name?: string | null): string {
  const raw = String(name || '').trim().toLowerCase()
  if (!raw) return ''
  return raw
    .replace(/[^a-z0-9\u0E00-\u0E7F]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function buildProjectUrl(id: number | string, name?: string | null): string {
  const shortHash = encodeProjectId(id)
  const slug = toProjectSlug(name)
  return slug ? `/project/${shortHash}-${slug}` : `/project/${shortHash}`
}

export function createE2eToken(user: TestUserIdentity): string {
  const secret = getJwtSecret()
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role || 'USER',
    },
    secret,
    { expiresIn: '1d' }
  )
}

export async function authenticateContext(
  context: BrowserContext,
  page: Page,
  user: TestUserIdentity,
  baseURL: string = getBaseUrl()
): Promise<void> {
  const token = createE2eToken(user)
  const role = user.role || 'USER'

  await context.clearCookies()
  await context.addCookies([
    {
      name: 'auth_token',
      value: token,
      url: baseURL,
    },
  ])

  const loginUrl = new URL('/login', baseURL).toString()
  await page.goto(loginUrl, { waitUntil: 'domcontentloaded' })
  await page.evaluate(
    (payload) => {
      localStorage.setItem('user', JSON.stringify(payload))
      localStorage.removeItem('flowspace_theme')
    },
    {
      id: user.id,
      email: user.email,
      username: user.username,
      role,
    }
  )
}
