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

test.describe('FlowSpace CSS Layout, Overflow & Responsive QA Suite', () => {
  const tracker = createFixtureTracker()

  test.afterEach(async () => {
    await cleanupRunFixtures(tracker)
  })

  test.afterAll(async () => {
    await disconnectPrisma()
  })

  test('CSS-01 & CSS-02: Board with 7 columns scrolls horizontally cleanly on Desktop (1280x800) and Mobile (390x844) with zero page overflow', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('css7')
    const user = await createTestUser(prefix, { suffix: 'c7', tracker })
    const { project } = await createTestProject(user.id, prefix, { tracker })

    // Add 4 more columns (total 7 columns)
    for (let i = 4; i <= 7; i++) {
      await prisma.column.create({
        data: { projectId: project.id, title: `Column ${i}`, position: i - 1 },
      })
    }

    await authenticateContext(context, page, user)

    // 1. Desktop (1280x800)
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto(`/project/${project.id}`, { waitUntil: 'domcontentloaded' })
    await expect(page.locator('[data-testid="column-container"]')).toHaveCount(7, { timeout: 15000 })

    const desktopMetrics = await page.evaluate(() => {
      const main = document.querySelector('main')!
      const pageOverflow = document.documentElement.scrollWidth - window.innerWidth
      const canScrollX = main.scrollWidth > main.clientWidth
      main.scrollLeft = main.scrollWidth
      return {
        pageOverflow,
        canScrollX,
        scrollWidth: main.scrollWidth,
        clientWidth: main.clientWidth,
        scrollLeftAfter: main.scrollLeft,
      }
    })
    expect(desktopMetrics.pageOverflow).toBeLessThanOrEqual(1)
    expect(desktopMetrics.canScrollX).toBe(true)
    expect(desktopMetrics.scrollLeftAfter).toBeGreaterThan(200)

    // Verify 7th column is actually visible after scrolling right
    await expect(page.locator('[data-testid="column-container"]').nth(6)).toBeInViewport()

    // 2. Mobile (390x844)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForTimeout(200)
    const mobileMetrics = await page.evaluate(() => {
      const main = document.querySelector('main')!
      const pageOverflow = document.documentElement.scrollWidth - window.innerWidth
      const canScrollX = main.scrollWidth > main.clientWidth
      main.scrollLeft = main.scrollWidth
      return { pageOverflow, canScrollX, scrollLeftAfter: main.scrollLeft }
    })
    expect(mobileMetrics.pageOverflow).toBeLessThanOrEqual(1)
    expect(mobileMetrics.canScrollX).toBe(true)
    expect(mobileMetrics.scrollLeftAfter).toBeGreaterThan(300)
  })

  test('CSS-03: Column with 12 tasks scrolls vertically inside column without clipping add-task button', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('cssv')
    const user = await createTestUser(prefix, { suffix: 'cv', tracker })
    const { project, columns } = await createTestProject(user.id, prefix, { tracker })

    const colId = columns[0]!.id
    for (let i = 1; i <= 12; i++) {
      await prisma.task.create({
        data: {
          projectId: project.id,
          columnId: colId,
          title: `การ์ดงานทดสอบลำดับที่ ${i} สำหรับตรวจสอบการเลื่อนแนวตั้งในคอลัมน์`,
          position: i,
        },
      })
    }

    await authenticateContext(context, page, user)
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto(`/project/${project.id}`, { waitUntil: 'domcontentloaded' })
    const firstCol = page.locator('[data-testid="column-container"]').first()
    await expect(firstCol).toBeVisible({ timeout: 15000 })

    // Bottom "+ เพิ่มการ์ดงานใหม่" button inside the column must remain in viewport (not pushed off screen)
    const addBtn = firstCol.getByRole('button', { name: /เพิ่มการ์ดงานใหม่/ })
    await expect(addBtn).toBeInViewport()
  })

  test('CSS-04: List, Calendar, and Overview views have zero horizontal page overflow on Mobile (390x844)', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('cssm')
    const user = await createTestUser(prefix, { suffix: 'cm', tracker })
    const { project, columns } = await createTestProject(user.id, prefix, { tracker })

    await prisma.task.create({
      data: {
        projectId: project.id,
        columnId: columns[0]!.id,
        title: 'หัวข้องานที่ยาวมากๆๆๆเพื่อตรวจสอบว่าข้อความตัดบรรทัดได้ไม่ทะลุจอมือถือ390px',
        dueDate: new Date(),
        priority: 'URGENT',
      },
    })

    await authenticateContext(context, page, user)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`/project/${project.id}`, { waitUntil: 'domcontentloaded' })
    await expect(page.locator('[data-testid="column-container"]').first()).toBeVisible({ timeout: 15000 })

    for (const tabName of [/Overview/i, /List/i, /Calendar/i]) {
      await page.getByRole('tab', { name: tabName }).click()
      await page.waitForTimeout(200)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow, `Overflow detected on tab ${tabName}`).toBeLessThanOrEqual(1)
    }

    // CSS-06: Verify Mobile (390x844) can scroll vertically past header+filter bar on Board, List, and Calendar!
    for (const tabName of [/Board/i, /List/i, /Calendar/i]) {
      await page.getByRole('tab', { name: tabName }).click()
      await page.waitForTimeout(200)
      const scrollCheck = await page.evaluate(() => {
        const scroller = document.querySelector('div.overflow-y-auto.overflow-x-hidden') as HTMLElement | null
        if (!scroller) return { ok: false, scrollHeight: 0, clientHeight: 0, scrollTopAfter: 0 }
        const canScrollY = scroller.scrollHeight > scroller.clientHeight + 100
        scroller.scrollTop = scroller.scrollHeight
        return {
          ok: canScrollY && scroller.scrollTop > 100,
          scrollHeight: scroller.scrollHeight,
          clientHeight: scroller.clientHeight,
          scrollTopAfter: scroller.scrollTop,
        }
      })
      expect(scrollCheck.ok, `Mobile vertical scroll blocked on tab ${tabName}: ${JSON.stringify(scrollCheck)}`).toBe(true)
    }
  })

  test('CSS-05: Dashboard, My Tasks, and Inbox scroll cleanly with zero horizontal overflow on Mobile (375x667)', async ({
    page,
    context,
  }) => {
    const prefix = makeRunPrefix('cssp')
    const user = await createTestUser(prefix, { suffix: 'cp', tracker })
    // Create 4 projects so Dashboard exceeds mobile viewport height
    for (let i = 1; i <= 4; i++) {
      await createTestProject(user.id, `${prefix}_p${i}`, { tracker })
    }

    await authenticateContext(context, page, user)
    // iPhone SE (375x667) — strictest small mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })

    for (const route of ['/dashboard', '/my-tasks', '/inbox']) {
      await page.goto(route, { waitUntil: 'networkidle' })
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow, `Overflow detected on ${route}`).toBeLessThanOrEqual(1)
    }

    // Verify Dashboard actually scrolls vertically inside workspace scroller (no flex-shrink trap!)
    await page.goto('/dashboard', { waitUntil: 'networkidle' })
    const dashScroll = await page.evaluate(() => {
      const scroller = document.querySelector('div.overflow-y-auto.overflow-x-hidden') as HTMLElement | null
      if (!scroller) return { ok: false, scrollHeight: 0, clientHeight: 0, scrollTopAfter: 0 }
      const canScrollY = scroller.scrollHeight > scroller.clientHeight + 100
      scroller.scrollTop = scroller.scrollHeight
      return {
        ok: canScrollY && scroller.scrollTop > 100,
        scrollHeight: scroller.scrollHeight,
        clientHeight: scroller.clientHeight,
        scrollTopAfter: scroller.scrollTop,
      }
    })
    expect(dashScroll.ok, `Dashboard mobile vertical scroll blocked: ${JSON.stringify(dashScroll)}`).toBe(true)
  })

  test('CSS-07: Modals fit inside short Mobile viewport (375x667) without clipping or horizontal overflow', async ({
    page,
    context,
  }) => {
    const prefix = makeRunPrefix('cssmod')
    const user = await createTestUser(prefix, { suffix: 'cm2', tracker })
    const { project } = await createTestProject(user.id, prefix, { tracker })

    await authenticateContext(context, page, user)
    await page.setViewportSize({ width: 375, height: 667 })

    // 1. Task Modal on /project/[id]
    await page.goto(`/project/${project.id}`, { waitUntil: 'domcontentloaded' })
    await expect(page.locator('[data-testid="column-container"]').first()).toBeVisible({ timeout: 15000 })
    await page.getByRole('button', { name: /เพิ่มงานใหม่/ }).first().click()
    const taskModal = page.locator('[data-testid="task-modal"]')
    await expect(taskModal).toBeVisible({ timeout: 10000 })

    const modalBox = await taskModal.boundingBox()
    expect(modalBox).not.toBeNull()
    expect(modalBox!.height, 'Task modal exceeds 375x667 viewport height').toBeLessThanOrEqual(667)
    expect(modalBox!.width, 'Task modal exceeds 375px viewport width').toBeLessThanOrEqual(375)

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow, 'Horizontal overflow while Task modal is open on 375x667').toBeLessThanOrEqual(1)
  })
})
