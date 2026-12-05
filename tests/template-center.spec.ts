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

test.describe('FlowSpace Template Center (Space & Task Templates)', () => {
  const tracker = createFixtureTracker()

  test.afterEach(async () => {
    await cleanupRunFixtures(tracker)
  })

  test.afterAll(async () => {
    await disconnectPrisma()
  })

  test('creates a Calendar-view Space from Content Studio template with columns, labels, and starter tasks', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('tpls')
    const user = await createTestUser(prefix, { suffix: 'own', tracker })

    await authenticateContext(context, page, user)
    await page.goto('/dashboard', { waitUntil: 'networkidle' })

    await page.locator('[data-testid="empty-open-templates"]').click()
    const modal = page.locator('[data-testid="template-center-modal"]')
    await expect(modal).toBeVisible()

    // Filter by Calendar view & search
    await modal.locator('[data-testid="template-view-calendar"]').click()
    await modal.locator('[data-testid="template-search-input"]').fill('Content Studio')

    const contentCard = modal.locator('[data-testid="template-card-content-studio"]')
    await expect(contentCard).toBeVisible()
    await contentCard.click()

    const spaceNameInput = modal.locator('[data-testid="template-space-name-input"]')
    const customSpaceName = `${prefix}_ContentCal`
    await spaceNameInput.fill('')
    await spaceNameInput.fill(customSpaceName)

    const createResPromise = page.waitForResponse(
      (resp) => resp.url().includes('/api/projects/create') && resp.request().method() === 'POST'
    )
    await modal.locator('[data-testid="template-use-space-btn"]').click()

    const createRes = await createResPromise
    expect(createRes.status()).toBe(200)
    const createJson = await createRes.json()
    expect(createJson.defaultView).toBe('calendar')
    const createdProjectId = createJson.project.id as number
    tracker.projectIds.push(createdProjectId)

    // Redirects straight into Calendar View
    await expect(page).toHaveURL(/view=calendar/, { timeout: 10000 })

    // Verify seeded columns, labels, tasks, and subtasks in DB
    const dbProject = await prisma.project.findUnique({
      where: { id: createdProjectId },
      include: {
        columns: { orderBy: { position: 'asc' } },
        labels: true,
        tasks: { include: { subtasks: true } },
      },
    })
    expect(dbProject?.columns.map((c) => c.title)).toEqual([
      'ไอเดีย',
      'เขียนสคริปต์',
      'ถ่ายทำ/ตัดต่อ',
      'รอตรวจ',
      'โพสต์แล้ว',
    ])
    expect(dbProject?.labels.length).toBe(4)
    expect(dbProject?.tasks.length).toBe(2)
    expect(dbProject?.tasks.some((t) => t.subtasks.length >= 3)).toBe(true)
  })

  test('creates a Task with 8 subtasks from Event Promotion Task Template into existing Space', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('tplt')
    const user = await createTestUser(prefix, { suffix: 'tsk', tracker })
    const { project } = await createTestProject(user.id, prefix, { tracker })

    await authenticateContext(context, page, user)
    await page.goto('/dashboard', { waitUntil: 'networkidle' })
    await expect(page.locator('main')).toContainText(project.name)

    await page.locator('[data-testid="dashboard-open-templates"]').click()
    const modal = page.locator('[data-testid="template-center-modal"]')
    await expect(modal).toBeVisible()

    await modal.locator('[data-testid="template-scope-task"]').click()
    const eventPromoCard = modal.locator('[data-testid="template-card-task-event-promotion"]')
    await expect(eventPromoCard).toBeVisible()
    await eventPromoCard.click()

    const titleInput = modal.locator('[data-testid="template-task-title-input"]')
    const customTaskTitle = `${prefix}_EventPromoTask`
    await titleInput.fill('')
    await titleInput.fill(customTaskTitle)

    // Wait for columns dropdown to be populated
    const colSelect = modal.locator('[data-testid="template-target-column-select"]')
    await expect(colSelect).toBeEnabled()

    const createTaskPromise = page.waitForResponse(
      (resp) => resp.url().endsWith('/api/tasks') && resp.request().method() === 'POST'
    )
    await modal.locator('[data-testid="template-use-task-btn"]').click()

    const createTaskRes = await createTaskPromise
    expect(createTaskRes.status()).toBe(200)
    const createdTask = (await createTaskRes.json()).data

    // Deep-links directly into the board with task modal open
    await expect(page).toHaveURL(new RegExp(`taskId=${createdTask.id}`), { timeout: 10000 })
    await expect(page.locator('[data-testid="task-modal"]')).toBeVisible()

    const dbSubtasks = await prisma.subtask.findMany({ where: { taskId: createdTask.id } })
    expect(dbSubtasks.length).toBe(8)
  })

  test('auto-creates "To Do" column in 1 click when applying a Task Template to a 0-column Space', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('tplz')
    const user = await createTestUser(prefix, { suffix: 'zcol', tracker })
    const { project } = await createTestProject(user.id, prefix, { tracker })

    // Remove all columns so the Space has 0 columns
    await prisma.column.deleteMany({ where: { projectId: project.id } })

    await authenticateContext(context, page, user)
    await page.goto('/dashboard', { waitUntil: 'networkidle' })
    await expect(page.locator('main')).toContainText(project.name)

    await page.locator('[data-testid="dashboard-open-templates"]').click()
    const modal = page.locator('[data-testid="template-center-modal"]')
    await expect(modal).toBeVisible()

    await modal.locator('[data-testid="template-scope-task"]').click()
    await modal.locator('[data-testid="template-card-task-event-promotion"]').click()

    // Shows the auto-create "To Do" notice instead of a blank disabled dropdown
    const autoNotice = modal.locator('[data-testid="template-target-column-auto"]')
    await expect(autoNotice).toBeVisible()
    await expect(autoNotice).toContainText('To Do')

    const submitBtn = modal.locator('[data-testid="template-use-task-btn"]')
    await expect(submitBtn).toBeEnabled()

    const createTaskPromise = page.waitForResponse(
      (resp) => resp.url().endsWith('/api/tasks') && resp.request().method() === 'POST'
    )
    await submitBtn.click()

    const createTaskRes = await createTaskPromise
    expect(createTaskRes.status()).toBe(200)
    const createdTask = (await createTaskRes.json()).data

    await expect(page).toHaveURL(new RegExp(`taskId=${createdTask.id}`), { timeout: 10000 })
    await expect(page.locator('[data-testid="task-modal"]')).toBeVisible()

    const dbColumns = await prisma.column.findMany({ where: { projectId: project.id } })
    expect(dbColumns.length).toBe(1)
    expect(dbColumns[0]?.title).toBe('To Do')
    expect(createdTask.columnId).toBe(dbColumns[0]?.id)
  })

  test('mobile viewport (390x844) renders Template Center gallery and preview with zero horizontal overflow and disabled backdrop-blur', async ({
    page,
    context,
  }) => {
    const prefix = makeRunPrefix('tplm')
    const user = await createTestUser(prefix, { suffix: 'mob', tracker })

    await page.setViewportSize({ width: 390, height: 844 })
    await authenticateContext(context, page, user)
    await page.goto('/dashboard', { waitUntil: 'networkidle' })

    await page.locator('[data-testid="empty-open-templates"]').click()
    const modal = page.locator('[data-testid="template-center-modal"]')
    await expect(modal).toBeVisible()

    const galleryOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    )
    expect(galleryOverflow).toBeLessThanOrEqual(1)

    // Verify mobile GPU shield disables backdrop-blur on modal backdrop
    const backdropFilter = await page.evaluate(() => {
      const dialog = document.querySelector('[role="dialog"]')
      return dialog ? getComputedStyle(dialog).backdropFilter : 'none'
    })
    expect(backdropFilter).toBe('none')

    // Open preview on mobile and ensure zero overflow
    await modal.locator('[data-testid="template-card-agile-sprint"]').click()
    await expect(modal.locator('[data-testid="template-use-space-btn"]')).toBeVisible()
    const previewOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    )
    expect(previewOverflow).toBeLessThanOrEqual(1)
  })
})
