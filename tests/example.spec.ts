import { expect, test } from '@playwright/test'
import jwt from 'jsonwebtoken'
import { authenticateContext } from './helpers/auth'
import { getJwtSecret } from './helpers/env'
import {
  cleanupRunFixtures,
  createFixtureTracker,
  createTestUser,
  disconnectPrisma,
  getPrisma,
  makeRunPrefix,
} from './helpers/fixtures'

test.describe('FlowSpace SSR Smoke, Auth Routes & Security Headers', () => {
  const tracker = createFixtureTracker()

  test.afterEach(async () => {
    await cleanupRunFixtures(tracker)
  })

  test.afterAll(async () => {
    await disconnectPrisma()
  })

  test('unauthenticated root redirects to /login with clean SSR and zero console/page errors', async ({
    page,
  }) => {
    const pageErrors: string[] = []
    const consoleErrors: string[] = []

    page.on('pageerror', (err) => pageErrors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text())
      }
    })

    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await expect(page).toHaveURL(/\/login/)
    await expect(page.locator('h1')).toContainText('เข้าสู่ระบบ')
    await expect(page.locator('#login-email')).toBeVisible()
    await expect(page.locator('#login-password')).toBeVisible()

    expect(pageErrors).toEqual([])
    expect(consoleErrors).toEqual([])
  })

  test('public auth routes render SSR 200 without PII leakage in URL', async ({ page }) => {
    const routes = [
      { path: '/login', heading: 'เข้าสู่ระบบ' },
      { path: '/register', heading: 'สมัครสมาชิก' },
      { path: '/forgot-password', heading: 'ลืมรหัสผ่าน?' },
      { path: '/verify-email?status=error&message=expired', heading: 'ยืนยันอีเมลไม่สำเร็จ' },
    ]

    for (const route of routes) {
      const response = await page.goto(route.path, { waitUntil: 'domcontentloaded' })
      expect(response?.status()).toBe(200)
      await expect(page.locator('h1')).toContainText(route.heading)
      expect(page.url()).not.toContain('user=')
    }
  })

  test('SSR and API responses include hardened HTTP security headers', async ({ page }) => {
    const pageRes = await page.request.get('/login')
    expect(pageRes.status()).toBe(200)
    const headers = pageRes.headers()

    expect(headers['x-frame-options']).toMatch(/DENY|SAMEORIGIN/i)
    expect(headers['x-content-type-options']).toBe('nosniff')
    expect(headers['referrer-policy']).toBeTruthy()
    expect(headers['content-security-policy']).toBeTruthy()

    const meRes = await page.request.get('/api/auth/me')
    expect(meRes.status()).toBe(401)
    const meHeaders = meRes.headers()
    expect(meHeaders['x-frame-options']).toMatch(/DENY|SAMEORIGIN/i)
    expect(meHeaders['x-content-type-options']).toBe('nosniff')
    expect(meHeaders['referrer-policy']).toBeTruthy()
    expect(meHeaders['content-security-policy']).toBeTruthy()

    const unauthDashRes = await page.request.get('/dashboard', { maxRedirects: 0 })
    expect(unauthDashRes.status()).toBe(302)
    expect(unauthDashRes.headers()['location']).toMatch(/\/login/)
  })

  test('GET /api/auth/verify-email redirects to /verify-email?status=success without user= PII and rejects forged token', async ({
    page,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('ver')
    const user = await createTestUser(prefix, { isVerified: false, suffix: 'v', tracker })
    const verifyToken = jwt.sign({ email: user.email }, getJwtSecret(), { expiresIn: '15m' })

    const verifyRes = await page.request.get(
      `/api/auth/verify-email?token=${encodeURIComponent(verifyToken)}`,
      { maxRedirects: 0 }
    )
    expect(verifyRes.status()).toBe(302)
    const successLocation = verifyRes.headers()['location'] || ''
    expect(successLocation).toMatch(/^\/verify-email\?status=success/)
    expect(successLocation).not.toContain('user=')

    const setCookieHeader = verifyRes.headers()['set-cookie'] || ''
    expect(setCookieHeader).toContain('auth_token=')
    expect(setCookieHeader).toMatch(/httponly/i)

    const updatedUser = await prisma.user.findUnique({ where: { id: user.id } })
    expect(updatedUser?.isVerified).toBe(true)

    const invalidRes = await page.request.get('/api/auth/verify-email?token=forged_invalid_token', {
      maxRedirects: 0,
    })
    expect(invalidRes.status()).toBe(302)
    const errorLocation = invalidRes.headers()['location'] || ''
    expect(errorLocation).toContain('status=error')
    expect(errorLocation).toContain('message=invalid')
    expect(errorLocation).not.toContain('user=')
  })

  test('authenticated user visiting / lands on /dashboard with user greeting', async ({
    page,
    context,
  }) => {
    const prefix = makeRunPrefix('smk')
    const user = await createTestUser(prefix, { suffix: 'home', tracker })

    await authenticateContext(context, page, user)
    await page.goto('/', { waitUntil: 'domcontentloaded' })

    await expect(page).toHaveURL(/\/dashboard/)
    await expect(page.locator('main')).toContainText(`สวัสดี, ${user.username}`)
  })

  test('mobile viewport (390x844) has zero horizontal overflow on /login and /dashboard', async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/login', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('#login-email')).toBeVisible()

    const loginOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    )
    expect(loginOverflow).toBeLessThanOrEqual(1)

    const prefix = makeRunPrefix('mob')
    const user = await createTestUser(prefix, { suffix: 'm', tracker })
    await authenticateContext(context, page, user)
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('main')).toContainText(user.username)

    const dashOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    )
    expect(dashOverflow).toBeLessThanOrEqual(1)
  })

  test('UI login with Remember Me unchecked redirects to /dashboard using sessionStorage only', async ({
    page,
  }) => {
    const prefix = makeRunPrefix('lgn')
    const user = await createTestUser(prefix, { suffix: 'ui', tracker })

    await page.goto('/login', { waitUntil: 'networkidle' })
    await expect(page.locator('[data-testid="login-remember-me"]')).not.toBeChecked()

    await page.locator('#login-email').fill(user.email)
    await page.locator('#login-password').fill(user.plainPassword)
    await page.locator('button[type="submit"]').click()

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 })
    await expect(page.locator('main')).toContainText(`สวัสดี, ${user.username}`)

    const storageState = await page.evaluate(() => ({
      sessionUser: sessionStorage.getItem('user'),
      localUser: localStorage.getItem('user'),
    }))
    expect(storageState.sessionUser).toBeTruthy()
    expect(storageState.localUser).toBeNull()
  })
})
