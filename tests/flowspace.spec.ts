import { expect, test } from '@playwright/test'
import { authenticateContext, buildProjectUrl } from './helpers/auth'
import {
  cleanupRunFixtures,
  createFixtureTracker,
  createTestProject,
  createTestUser,
  disconnectPrisma,
  getPrisma,
  makeRunPrefix,
} from './helpers/fixtures'

test.describe('FlowSpace Core Kanban Lifecycle & Attachments E2E', () => {
  const tracker = createFixtureTracker()

  test.afterEach(async () => {
    await cleanupRunFixtures(tracker)
  })

  test.afterAll(async () => {
    await disconnectPrisma()
  })

  test('creates a new task via modal and persists it in To Do after reload', async ({
    page,
    context,
  }) => {
    const prefix = makeRunPrefix('fl1')
    const user = await createTestUser(prefix, { suffix: 'own', tracker })
    const { project } = await createTestProject(user.id, prefix, { tracker })

    await authenticateContext(context, page, user)
    await page.goto(buildProjectUrl(project.id, project.name), { waitUntil: 'domcontentloaded' })
    await expect(page.locator('div[data-testid="column-container"]').first()).toBeVisible()

    const taskTitle = `${prefix}_CreateTask`
    const taskDesc = 'Task description created by Playwright E2E'

    await page.click('button:has-text("+ เพิ่มงานใหม่")')
    const modal = page.locator('[data-testid="task-modal"]')
    await expect(modal).toBeVisible()

    await modal.locator('input[placeholder="เช่น เขียนคู่มือระบบ..."]').fill(taskTitle)
    await modal.locator('textarea[placeholder="อธิบายรายละเอียดงานเล็กน้อย..."]').fill(taskDesc)

    const createResponse = page.waitForResponse(
      (resp) => resp.url().includes('/api/tasks') && resp.request().method() === 'POST'
    )
    await modal.locator('button:has-text("บันทึกงาน")').click()
    const res = await createResponse
    expect(res.status()).toBe(200)

    const toDoCol = page.locator('div[data-testid="column-container"]:has-text("To Do")').first()
    await expect(toDoCol).toContainText(taskTitle)

    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(
      page.locator('div[data-testid="column-container"]:has-text("To Do")').first()
    ).toContainText(taskTitle)
  })

  test('moves a task from To Do to Doing via Task Modal column selector', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('fl2')
    const user = await createTestUser(prefix, { suffix: 'own', tracker })
    const { project, columns } = await createTestProject(user.id, prefix, { tracker })
    const toDoColData = columns.find((c) => c.title === 'To Do')!
    const doingColData = columns.find((c) => c.title === 'Doing')!

    const task = await prisma.task.create({
      data: {
        projectId: project.id,
        columnId: toDoColData.id,
        title: `${prefix}_MoveModalTask`,
        description: 'Task queued for modal move',
      },
    })

    await authenticateContext(context, page, user)
    await page.goto(buildProjectUrl(project.id, project.name), { waitUntil: 'domcontentloaded' })

    const toDoCol = page.locator('div[data-testid="column-container"]:has-text("To Do")').first()
    await expect(toDoCol).toContainText(task.title)

    await toDoCol.getByText(task.title).first().click()
    const modal = page.locator('[data-testid="task-modal"]')
    await expect(modal).toBeVisible()

    const columnSelect = modal.locator('div:has(> label:has-text("คอลัมน์")) select')
    await columnSelect.selectOption(String(doingColData.id))

    const updateResponse = page.waitForResponse(
      (resp) => resp.url().endsWith('/api/tasks') && resp.request().method() === 'PUT'
    )
    await modal.locator('button:has-text("บันทึกการแก้ไข")').click()
    const res = await updateResponse
    expect(res.status()).toBe(200)

    const doingCol = page.locator('div[data-testid="column-container"]:has-text("Doing")').first()
    await expect(doingCol).toContainText(task.title)
    await expect(toDoCol).toContainText('ไม่มีงานค้างอยู่ในช่องนี้')
  })

  test('moves a task in List View and completes a subtask in Task Modal', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('fl3')
    const user = await createTestUser(prefix, { suffix: 'own', tracker })
    const { project, columns } = await createTestProject(user.id, prefix, { tracker })
    const toDoColData = columns.find((c) => c.title === 'To Do')!
    const doneColData = columns.find((c) => c.title === 'Done')!

    const task = await prisma.task.create({
      data: {
        projectId: project.id,
        columnId: toDoColData.id,
        title: `${prefix}_ListSubtask`,
      },
    })

    await authenticateContext(context, page, user)
    await page.goto(buildProjectUrl(project.id, project.name), { waitUntil: 'domcontentloaded' })
    await expect(page.locator('div[data-testid="column-container"]').first()).toBeVisible()

    await page.locator('button[role="tab"]:has-text("List")').click()
    const statusSelect = page.locator('select[aria-label="เปลี่ยนสถานะงาน"]').first()
    await expect(statusSelect).toBeVisible()

    const inlineMoveRes = page.waitForResponse(
      (resp) => resp.url().endsWith('/api/tasks') && resp.request().method() === 'PUT'
    )
    await statusSelect.selectOption(String(doneColData.id))
    expect((await inlineMoveRes).status()).toBe(200)

    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(page.locator('select[aria-label="เปลี่ยนสถานะงาน"]').first()).toHaveValue(
      String(doneColData.id)
    )
    await page.locator('button[role="tab"]:has-text("Board")').click()
    const doneCol = page.locator('div[data-testid="column-container"]:has-text("Done")').first()
    await expect(doneCol).toContainText(task.title)

    await doneCol.getByText(task.title).first().click()
    const modal = page.locator('[data-testid="task-modal"]')
    await expect(modal).toBeVisible()

    const addSubtaskRes = page.waitForResponse(
      (resp) => resp.url().includes('/api/tasks/subtasks') && resp.request().method() === 'POST'
    )
    await modal.locator('input[placeholder="ระบุงานย่อยใหม่..."]').fill('Verify checklist item')
    await modal.getByRole('button', { name: 'เพิ่ม', exact: true }).click()
    expect((await addSubtaskRes).status()).toBe(200)
    await expect(modal).toContainText('Verify checklist item')

    const toggleSubtaskRes = page.waitForResponse(
      (resp) => resp.url().includes('/api/tasks/subtasks') && resp.request().method() === 'PUT'
    )
    await modal.locator('input[type="checkbox"]').first().check()
    expect((await toggleSubtaskRes).status()).toBe(200)

    await modal.locator('button[aria-label="ปิดหน้าต่าง"]').click()
    await expect(doneCol).toContainText('1/1')
  })

  test('sanitizes spoofed attachment MIME types and rejects disallowed executable/HTML extensions', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('fl4')
    const user = await createTestUser(prefix, { suffix: 'att', tracker })
    const { project, columns } = await createTestProject(user.id, prefix, { tracker })
    const task = await prisma.task.create({
      data: {
        projectId: project.id,
        columnId: columns[0]!.id,
        title: `${prefix}_AttachmentTask`,
      },
    })

    await authenticateContext(context, page, user)

    const spoofedRes = await page.request.post('/api/tasks/attachments', {
      multipart: {
        taskId: String(task.id),
        file: {
          name: 'safe-notes.txt',
          mimeType: 'text/html',
          buffer: Buffer.from('plain text payload', 'utf8'),
        },
      },
    })
    expect(spoofedRes.status()).toBe(200)
    const spoofedJson = await spoofedRes.json()
    expect(spoofedJson.success).toBe(true)
    const createdAttachment = spoofedJson.data
    expect(createdAttachment.filePath).not.toMatch(/^data:text\/html/i)
    expect(createdAttachment.filePath).not.toMatch(/^data:image\/svg\+xml/i)
    if (createdAttachment?.filePath) {
      tracker.attachmentPaths.push(createdAttachment.filePath)
    }

    const htmlRes = await page.request.post('/api/tasks/attachments', {
      multipart: {
        taskId: String(task.id),
        file: {
          name: 'xss.html',
          mimeType: 'text/html',
          buffer: Buffer.from('<script>alert(1)</script>', 'utf8'),
        },
      },
    })
    expect(htmlRes.status()).toBe(400)

    const exeRes = await page.request.post('/api/tasks/attachments', {
      multipart: {
        taskId: String(task.id),
        file: {
          name: 'payload.exe',
          mimeType: 'application/octet-stream',
          buffer: Buffer.from('MZ', 'utf8'),
        },
      },
    })
    expect(exeRes.status()).toBe(400)

    const deleteAttRes = await page.request.delete(
      `/api/tasks/attachments?id=${createdAttachment.id}`
    )
    expect(deleteAttRes.status()).toBe(200)
  })

  test('validates empty task title and deletes a task via confirmation modal', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('fl5')
    const user = await createTestUser(prefix, { suffix: 'del', tracker })
    const { project, columns } = await createTestProject(user.id, prefix, { tracker })
    const task = await prisma.task.create({
      data: {
        projectId: project.id,
        columnId: columns[0]!.id,
        title: `${prefix}_TaskToDelete`,
      },
    })

    await authenticateContext(context, page, user)
    await page.goto(buildProjectUrl(project.id, project.name), { waitUntil: 'domcontentloaded' })

    await page.click('button:has-text("+ เพิ่มงานใหม่")')
    const modal = page.locator('[data-testid="task-modal"]')
    await expect(modal).toBeVisible()
    await modal.locator('button:has-text("บันทึกงาน")').click()
    await expect(modal).toContainText('กรุณาระบุหัวข้องาน')
    await modal.locator('button[aria-label="ปิดหน้าต่าง"]').click()

    const toDoCol = page.locator('div[data-testid="column-container"]:has-text("To Do")').first()
    await expect(toDoCol).toContainText(task.title)

    await toDoCol.locator('button:has-text("ลบ")').first().click()
    const deleteRes = page.waitForResponse(
      (resp) => resp.url().includes('/api/tasks') && resp.request().method() === 'DELETE'
    )
    await page.locator('button:has-text("ยืนยันลบถาวร")').click()
    expect((await deleteRes).status()).toBe(200)

    await expect(toDoCol).not.toContainText(task.title)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(
      page.locator('div[data-testid="column-container"]:has-text("To Do")').first()
    ).not.toContainText(task.title)
  })
})
