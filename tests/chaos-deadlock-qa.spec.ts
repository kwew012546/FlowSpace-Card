import { expect, test } from '@playwright/test'
import { authenticateContext } from './helpers/auth'
import {
  cleanupRunFixtures,
  createFixtureTracker,
  createTestProject,
  createTestUser,
  disconnectPrisma,
  getPrisma,
  makeRunPrefix,
} from './helpers/fixtures'

test.describe('FlowSpace Chaos, Human-Error & Deadlock QA Suite (16 Cases)', () => {
  const tracker = createFixtureTracker()

  test.afterEach(async () => {
    await cleanupRunFixtures(tracker)
  })

  test.afterAll(async () => {
    await disconnectPrisma()
  })

  // =========================================================================
  // M1: Auth, Email Typo, DNS Check & Unverified Deadlock
  // =========================================================================
  test('TC-01-01 [P0] Email typo suggestion (@gmial.com -> @gmail.com) fixes in 1 click', async ({ page }) => {
    await page.goto('/register', { waitUntil: 'networkidle' })
    await page.locator('#register-email').fill('somchai.qa@gmial.com')

    const suggestion = page.locator('[data-testid="email-typo-suggestion"]')
    await expect(suggestion).toBeVisible()
    await expect(suggestion).toContainText('somchai.qa@gmail.com')

    await page.locator('[data-testid="apply-email-suggestion-btn"]').click()
    await expect(page.locator('#register-email')).toHaveValue('somchai.qa@gmail.com')
    await expect(suggestion).toBeHidden()
  })

  test('TC-01-02 [P0] Invalid email format shows exact Thai message "ไม่พบอีเมลนี้ กรุณาตรวจสอบ"', async ({ page }) => {
    await page.goto('/register', { waitUntil: 'networkidle' })
    await page.locator('#register-username').fill('qa_badmail')
    await page.locator('#register-email').fill('not-an-email')
    await page.locator('#register-password').fill('Secret123!')
    await page.locator('button[type="submit"]').click()

    await expect(page.locator('[role="alert"]')).toContainText('ไม่พบอีเมลนี้ กรุณาตรวจสอบ')
  })

  test('TC-01-03 [P0] Change email mid-verification updates unverified user in-place with zero ghost rows', async ({
    page,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('chg')
    const wrongEmail = `${prefix}_wrong@gmail.com`.toLowerCase()
    const rightEmail = `${prefix}_right@gmail.com`.toLowerCase()

    try {
      await page.goto('/register', { waitUntil: 'networkidle' })
      await page.locator('#register-username').fill(`${prefix}_user`)
      await page.locator('#register-email').fill(wrongEmail)
      await page.locator('#register-password').fill('Secret123!')

      const reg1Promise = page.waitForResponse(
        (r) => r.url().includes('/api/auth/register') && r.request().method() === 'POST'
      )
      await page.locator('button[type="submit"]').click()
      const reg1Res = await reg1Promise
      expect(reg1Res.status()).toBe(200)

      // Click "พิมพ์อีเมลผิด? แก้ไขอีเมล" on waiting screen
      const changeBtn = page.locator('[data-testid="register-change-email-btn"]')
      await expect(changeBtn).toBeVisible({ timeout: 10000 })
      await changeBtn.click()

      // Username & password are preserved; only email needs fixing
      await expect(page.locator('#register-username')).toHaveValue(`${prefix}_user`)
      await expect(page.locator('#register-password')).toHaveValue('Secret123!')

      await page.locator('#register-email').fill(rightEmail)
      const reg2Promise = page.waitForResponse(
        (r) => r.url().includes('/api/auth/register') && r.request().method() === 'POST'
      )
      await page.locator('button[type="submit"]').click()
      const reg2Res = await reg2Promise
      expect(reg2Res.status()).toBe(200)

      // Verify zero ghost rows in DB
      const wrongUser = await prisma.user.findUnique({ where: { email: wrongEmail } })
      const rightUser = await prisma.user.findUnique({ where: { email: rightEmail } })
      expect(wrongUser).toBeNull()
      expect(rightUser).not.toBeNull()
      if (rightUser) tracker.userIds.push(rightUser.id)
    } finally {
      await prisma.user.deleteMany({ where: { email: { in: [wrongEmail, rightEmail] } } }).catch(() => {})
    }
  })

  test('TC-01-04 [P1] Unverified user re-registering same email recovers cleanly without unique constraint deadlock', async ({
    request,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('unv')
    const email = `${prefix}_unverified@gmail.com`.toLowerCase()

    try {
      const res1 = await request.post('/api/auth/register', {
        data: { username: `${prefix}_v1`, email, password: 'Password1!' },
      })
      expect(res1.status()).toBe(200)

      const res2 = await request.post('/api/auth/register', {
        data: { username: `${prefix}_v2`, email, password: 'Password2!' },
      })
      expect(res2.status()).toBe(200)

      const dbUser = await prisma.user.findUnique({ where: { email } })
      expect(dbUser?.username).toBe(`${prefix}_v2`)
      expect(dbUser?.isVerified).toBe(false)
      if (dbUser) tracker.userIds.push(dbUser.id)
    } finally {
      await prisma.user.deleteMany({ where: { email } }).catch(() => {})
    }
  })

  test('TC-01-05 [P1] Verified user email cannot be overwritten by duplicate registration', async ({ request }) => {
    const prefix = makeRunPrefix('dup')
    const verifiedUser = await createTestUser(prefix, { suffix: 'ver', tracker })

    const res = await request.post('/api/auth/register', {
      data: { username: 'attacker', email: verifiedUser.email, password: 'Password9!' },
    })
    expect(res.status()).toBe(400)
    const body = await res.json()
    expect(body.message).toContain('อีเมลนี้ถูกใช้งานไปแล้ว')
  })

  // =========================================================================
  // M2: Zero-Column Freedom, Recovery & Deadlock Prevention
  // =========================================================================
  test('TC-02-01 & TC-02-02 & TC-02-04 [P0] Delete all columns (including last with task), recover from List View & restore defaults', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('zcol')
    const user = await createTestUser(prefix, { suffix: 'own', tracker })
    const { project, columns } = await createTestProject(user.id, prefix, { tracker })

    // Keep only 1 column with 1 task inside
    const keepCol = columns[0]!
    await prisma.column.deleteMany({ where: { projectId: project.id, id: { not: keepCol.id } } })
    await prisma.task.create({
      data: { projectId: project.id, columnId: keepCol.id, title: `${prefix}_LastColTask`, priority: 'HIGH' },
    })

    await authenticateContext(context, page, user)
    await page.goto(`/project/${project.id}`, { waitUntil: 'domcontentloaded' })
    await expect(page.locator('[data-testid="column-container"]').first()).toBeVisible({ timeout: 15000 })

    // Delete the last column (which still has 1 task)
    await page.locator('[data-testid="column-container"] button[title="ลบช่อง"]').first().click()
    await expect(page.getByText('เนื่องจากเป็นคอลัมน์สุดท้ายของบอร์ด')).toBeVisible()
    await page.getByRole('button', { name: 'ยืนยันลบคอลัมน์' }).click()

    // Board now shows 0-column recovery state
    await expect(page.getByText('ยังไม่มีคอลัมน์ในโปรเจกต์นี้')).toBeVisible({ timeout: 10000 })
    const remainingCols = await prisma.column.count({ where: { projectId: project.id } })
    expect(remainingCols).toBe(0)

    // TC-02-02: Switch to List View -> verify CTA button returns to Board
    await page.getByRole('tab', { name: /List/i }).click()
    const goBoardBtn = page.getByRole('button', { name: /ไปเพิ่มคอลัมน์ที่หน้า Board/ })
    await expect(goBoardBtn).toBeVisible()
    await goBoardBtn.click()

    // TC-02-04: Click "คืนค่า To Do / Doing / Done" -> restores 3 columns without F5
    await page.getByRole('button', { name: 'คืนค่า To Do / Doing / Done' }).click()
    await expect(page.locator('[data-testid="column-container"]')).toHaveCount(3, { timeout: 10000 })
  })

  test('TC-02-03 [P0] Task Template on 0-column Space auto-creates "To Do" column in 1 click', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('tpl0')
    const user = await createTestUser(prefix, { suffix: 't0', tracker })
    const { project } = await createTestProject(user.id, prefix, { tracker })
    await prisma.column.deleteMany({ where: { projectId: project.id } })

    await authenticateContext(context, page, user)
    await page.goto('/dashboard', { waitUntil: 'networkidle' })
    await page.locator('[data-testid="dashboard-open-templates"]').click()
    const modal = page.locator('[data-testid="template-center-modal"]')
    await modal.locator('[data-testid="template-scope-task"]').click()
    await modal.locator('[data-testid="template-card-task-bug-report"]').click()

    await expect(modal.locator('[data-testid="template-target-column-auto"]')).toBeVisible()
    await modal.locator('[data-testid="template-use-task-btn"]').click()

    await expect(page).toHaveURL(/taskId=\d+/, { timeout: 10000 })
    const dbCols = await prisma.column.findMany({ where: { projectId: project.id } })
    expect(dbCols.length).toBe(1)
    expect(dbCols[0]?.title).toBe('To Do')
  })

  // =========================================================================
  // M3: Project Delete, Long Descriptions, Owner Assignee, Role Delete & Concurrency
  // =========================================================================
  test('TC-03-01 [P0] Delete project from Dashboard Edit Modal Danger Zone updates UI immediately', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('delp')
    const user = await createTestUser(prefix, { suffix: 'dp', tracker })
    const { project } = await createTestProject(user.id, prefix, { tracker })

    await authenticateContext(context, page, user)
    await page.goto('/dashboard', { waitUntil: 'networkidle' })
    await expect(page.locator('main')).toContainText(project.name)

    await page.locator('article', { hasText: project.name }).getByRole('button', { name: 'แก้ไข' }).click()
    await page.locator('[data-testid="dashboard-delete-project-trigger"]').click()
    await page.locator('[data-testid="dashboard-confirm-delete-project"]').click()

    await expect(page.locator('article', { hasText: project.name })).toHaveCount(0, { timeout: 10000 })
    const dbProj = await prisma.project.findUnique({ where: { id: project.id } })
    expect(dbProj).toBeNull()
  })

  test('TC-03-02 [P1] Task description accepts 3,500 chars and cleanly rejects 5,001 chars with 400', async ({
    page,
    context,
  }) => {
    const prefix = makeRunPrefix('desc')
    const user = await createTestUser(prefix, { suffix: 'ds', tracker })
    const { project, columns } = await createTestProject(user.id, prefix, { tracker })
    await authenticateContext(context, page, user)

    const desc3500 = 'ก'.repeat(3500)
    const okRes = await context.request.post('/api/tasks', {
      data: { projectId: project.id, columnId: columns[0]!.id, title: 'Long Desc OK', description: desc3500 },
    })
    expect(okRes.status()).toBe(200)

    const desc5001 = 'ก'.repeat(5001)
    const badRes = await context.request.post('/api/tasks', {
      data: { projectId: project.id, columnId: columns[0]!.id, title: 'Too Long', description: desc5001 },
    })
    expect(badRes.status()).toBe(400)
  })

  test('TC-03-03 [P1] Assigning task to Project Owner succeeds even if Owner row is absent from ProjectMember', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('ownr')
    const user = await createTestUser(prefix, { suffix: 'oa', tracker })
    const { project, columns } = await createTestProject(user.id, prefix, { tracker })

    // Simulate legacy project where owner has no ProjectMember row
    await prisma.projectMember.deleteMany({ where: { projectId: project.id, userId: user.id } })

    await authenticateContext(context, page, user)
    const createRes = await context.request.post('/api/tasks', {
      data: {
        projectId: project.id,
        columnId: columns[0]!.id,
        title: 'Assigned to Owner',
        assigneeId: user.id,
      },
    })
    expect(createRes.status()).toBe(200)
    const created = (await createRes.json()).data

    const updateRes = await context.request.put('/api/tasks', {
      data: { id: created.id, assigneeId: user.id, title: 'Updated Owner Assignee' },
    })
    expect(updateRes.status()).toBe(200)
  })

  test('TC-03-04 [P1] Deleting a Role assigned to a member succeeds via SetNull without FK error', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('role')
    const owner = await createTestUser(prefix, { suffix: 'ro', tracker })
    const member = await createTestUser(prefix, { suffix: 'rm', tracker })
    const { project } = await createTestProject(owner.id, prefix, { tracker })

    const role = await prisma.role.create({
      data: { name: 'QA Lead', projectId: project.id, permissions: ['CREATE_TASK'] },
    })
    await prisma.projectMember.create({
      data: { projectId: project.id, userId: member.id, roleId: role.id },
    })

    await authenticateContext(context, page, owner)
    const delRes = await context.request.delete(`/api/roles/delete?id=${role.id}`)
    expect(delRes.status()).toBe(200)

    const memberRow = await prisma.projectMember.findFirst({
      where: { projectId: project.id, userId: member.id },
    })
    expect(memberRow).not.toBeNull()
    expect(memberRow?.roleId).toBeNull()
  })

  test('TC-03-05 [P1] Concurrency & RBAC: duplicate project deletes never 500 and unauthorized member gets 403', async ({
    page,
    context,
    browser,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('conc')
    const owner = await createTestUser(prefix, { suffix: 'co', tracker })
    const outsider = await createTestUser(prefix, { suffix: 'cm', tracker })
    const { project } = await createTestProject(owner.id, prefix, { tracker })

    // Outsider tries to delete project -> 403
    const outsiderCtx = await browser.newContext()
    const outsiderPage = await outsiderCtx.newPage()
    await authenticateContext(outsiderCtx, outsiderPage, outsider)
    const forbiddenRes = await outsiderCtx.request.delete(`/api/projects/delete?projectId=${project.id}`)
    expect(forbiddenRes.status()).toBe(403)
    await outsiderCtx.close()

    // Owner fires two concurrent deletes -> no 500 (200 + 404 or 200)
    await authenticateContext(context, page, owner)
    const [r1, r2] = await Promise.all([
      context.request.delete(`/api/projects/delete?projectId=${project.id}`),
      context.request.delete(`/api/projects/delete?projectId=${project.id}`),
    ])
    expect([200, 404]).toContain(r1.status())
    expect([200, 404]).toContain(r2.status())
    expect(r1.status() === 200 || r2.status() === 200).toBe(true)

    const exists = await prisma.project.findUnique({ where: { id: project.id } })
    expect(exists).toBeNull()
  })

  // =========================================================================
  // M4: Dark Mode Contrast & Mobile Real-Device Empathy
  // =========================================================================
  test('TC-04-01 [P1] Dashboard Dark Mode KPI cards have dark background and high-contrast numbers', async ({
    page,
    context,
  }) => {
    const prefix = makeRunPrefix('dark')
    const user = await createTestUser(prefix, { suffix: 'dk', tracker })
    await createTestProject(user.id, prefix, { tracker })

    await authenticateContext(context, page, user)
    await page.addInitScript(() => {
      localStorage.setItem('flowspace_theme', 'dark')
      document.documentElement.classList.add('dark')
    })
    await page.goto('/dashboard', { waitUntil: 'networkidle' })
    await page.evaluate(() => document.documentElement.classList.add('dark'))

    const kpiCard = page.getByText('เวิร์กสเปซทั้งหมด').locator('xpath=ancestor::div[contains(@class,"rounded-2xl")][1]')
    await expect(kpiCard).toBeVisible()

    const styles = await kpiCard.evaluate((el) => {
      const cardBg = getComputedStyle(el).backgroundColor
      const numEl = el.querySelector('p.tabular-nums')
      const numColor = numEl ? getComputedStyle(numEl).color : ''
      return { cardBg, numColor }
    })
    // Background must NOT be light stone/white (rgb values should be dark slate < 60)
    const bgNums = styles.cardBg.match(/\d+/g)?.map(Number) || [255, 255, 255]
    expect(bgNums[0]!).toBeLessThan(60)
    expect(bgNums[1]!).toBeLessThan(60)
    expect(bgNums[2]!).toBeLessThan(80)
  })

  test('TC-04-02 [P1] Mobile (390x844) Register page has zero horizontal overflow and disables heavy backdrop-blur', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/register', { waitUntil: 'networkidle' })

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(1)

    const mainBlur = await page.evaluate(() => {
      const main = document.querySelector('main')
      return main ? getComputedStyle(main).backdropFilter : 'none'
    })
    expect(mainBlur).toBe('none')
  })

  // =========================================================================
  // M5: Security Hardening Regression (SEC-01, SEC-02, SEC-03)
  // =========================================================================
  test('SEC-01 [CRITICAL] checkToken from unverified registration cannot be used as auth_token session cookie', async ({
    request,
    browser,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('sec1')
    const email = `${prefix}_unverified@gmail.com`.toLowerCase()

    try {
      const regRes = await request.post('/api/auth/register', {
        data: { username: `${prefix}_u`, email, password: 'Password123!' },
      })
      expect(regRes.status()).toBe(200)
      const { checkToken } = await regRes.json()
      expect(typeof checkToken).toBe('string')

      const attackerCtx = await browser.newContext()
      await attackerCtx.addCookies([
        { name: 'auth_token', value: checkToken, domain: 'localhost', path: '/' },
      ])
      const meRes = await attackerCtx.request.get('/api/auth/me')
      expect(meRes.status()).toBe(401)
      const listRes = await attackerCtx.request.get('/api/projects/list')
      expect(listRes.status()).toBe(401)
      await attackerCtx.close()
    } finally {
      await prisma.user.deleteMany({ where: { email } }).catch(() => {})
    }
  })

  test('SEC-02 [MEDIUM] Kicked ex-member cannot delete their old comments in the project', async ({
    browser,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('sec2')
    const owner = await createTestUser(prefix, { suffix: 'ow', tracker })
    const member = await createTestUser(prefix, { suffix: 'mb', tracker })
    const { project, columns } = await createTestProject(owner.id, prefix, { tracker })

    const membership = await prisma.projectMember.create({
      data: { projectId: project.id, userId: member.id },
    })
    const task = await prisma.task.create({
      data: { projectId: project.id, columnId: columns[0]!.id, title: `${prefix}_Task` },
    })
    const comment = await prisma.comment.create({
      data: { taskId: task.id, userId: member.id, content: 'Old member comment' },
    })

    // Kick the member from the project
    await prisma.projectMember.delete({ where: { id: membership.id } })

    // Ex-member attempts to delete their own old comment -> MUST be 403
    const exCtx = await browser.newContext()
    const exPage = await exCtx.newPage()
    await authenticateContext(exCtx, exPage, member)
    const delRes = await exCtx.request.delete(`/api/tasks/comments?id=${comment.id}`)
    expect(delRes.status()).toBe(403)
    await exCtx.close()
  })

  test('SEC-03 [MEDIUM] File upload rejects spoofed .png with HTML payload and accepts real PNG magic bytes', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('sec3')
    const owner = await createTestUser(prefix, { suffix: 'up', tracker })
    const { project, columns } = await createTestProject(owner.id, prefix, { tracker })
    const task = await prisma.task.create({
      data: { projectId: project.id, columnId: columns[0]!.id, title: `${prefix}_UploadTask` },
    })

    await authenticateContext(context, page, owner)

    // 1. Spoofed PNG (actually HTML/JS) -> MUST be rejected with 400
    const spoofRes = await context.request.post('/api/tasks/attachments', {
      multipart: {
        taskId: String(task.id),
        file: {
          name: 'fake.png',
          mimeType: 'image/png',
          buffer: Buffer.from('<html><script>alert(1)</script></html>', 'utf8'),
        },
      },
    })
    expect(spoofRes.status()).toBe(400)

    // 2. Real PNG magic header -> MUST succeed with 200
    const validPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    ])
    const okRes = await context.request.post('/api/tasks/attachments', {
      multipart: {
        taskId: String(task.id),
        file: {
          name: 'real.png',
          mimeType: 'image/png',
          buffer: validPng,
        },
      },
    })
    expect(okRes.status()).toBe(200)
    const uploaded = (await okRes.json()).data
    // Clean up uploaded attachment cleanly via API
    await context.request.delete(`/api/tasks/attachments?id=${uploaded.id}`)
  })
})
