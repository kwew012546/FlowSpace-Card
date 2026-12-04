import { expect, test } from '@playwright/test'
import { authenticateContext, buildProjectUrl } from './helpers/auth'
import {
  addProjectMember,
  cleanupRunFixtures,
  createFixtureTracker,
  createTestProject,
  createTestUser,
  disconnectPrisma,
  getPrisma,
  makeRunPrefix,
} from './helpers/fixtures'

test.describe('FlowSpace Project & /my-tasks RBAC E2E', () => {
  const tracker = createFixtureTracker()

  test.afterEach(async () => {
    await cleanupRunFixtures(tracker)
  })

  test.afterAll(async () => {
    await disconnectPrisma()
  })

  test('toggles board "+ เพิ่มงานใหม่" and card edit button when CREATE_TASK permission changes', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('rb1')
    const owner = await createTestUser(prefix, { suffix: 'own', tracker })
    const member = await createTestUser(prefix, { suffix: 'mem', tracker })
    const { project, columns } = await createTestProject(owner.id, prefix, { tracker })
    const { role } = await addProjectMember(project.id, member.id, ['CREATE_TASK'], 'Editor')

    await prisma.task.create({
      data: {
        projectId: project.id,
        columnId: columns[0]!.id,
        title: `${prefix}_RbacBoardTask`,
      },
    })

    await authenticateContext(context, page, member)
    await page.goto(buildProjectUrl(project.id, project.name), { waitUntil: 'domcontentloaded' })
    await expect(page.locator('div[data-testid="column-container"]').first()).toBeVisible()

    const addButton = page.locator('button:has-text("+ เพิ่มงานใหม่")')
    await expect(addButton).toBeVisible()
    await expect(page.locator('button:has-text("แก้ไข")').first()).toBeVisible()

    await prisma.role.update({
      where: { id: role!.id },
      data: { permissions: [] },
    })

    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(page.locator('div[data-testid="column-container"]').first()).toBeVisible()
    await expect(addButton).not.toBeVisible()
    await expect(page.locator('button:has-text("ดูรายละเอียด")').first()).toBeVisible()
  })

  test('/my-tasks reflects CREATE_TASK for canEdit/canMove and toggles "View Only" badge', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('rb2')
    const owner = await createTestUser(prefix, { suffix: 'own', tracker })
    const contributor = await createTestUser(prefix, { suffix: 'con', tracker })
    const { project, columns } = await createTestProject(owner.id, prefix, { tracker })
    const { role } = await addProjectMember(project.id, contributor.id, ['CREATE_TASK'], 'Editor')

    const task = await prisma.task.create({
      data: {
        projectId: project.id,
        columnId: columns[0]!.id,
        title: `${prefix}_MyTaskEditCheck`,
        assigneeId: contributor.id,
      },
    })

    await authenticateContext(context, page, contributor)

    const myEditRes = await page.request.get('/api/tasks/my?scope=mine')
    expect(myEditRes.status()).toBe(200)
    const myEditJson = await myEditRes.json()
    const apiTaskEditable = myEditJson.tasks.find((t: any) => t.id === task.id)
    expect(apiTaskEditable).toBeTruthy()
    expect(apiTaskEditable.canEdit).toBe(true)
    expect(apiTaskEditable.canMove).toBe(true)

    await page.goto('/my-tasks', { waitUntil: 'domcontentloaded' })
    const taskRowEditable = page.locator(`a:has-text("${task.title}")`).first()
    await expect(taskRowEditable).toBeVisible()
    await expect(taskRowEditable).not.toContainText('View Only')

    await prisma.role.update({
      where: { id: role!.id },
      data: { permissions: [] },
    })

    const myViewRes = await page.request.get('/api/tasks/my?scope=mine')
    expect(myViewRes.status()).toBe(200)
    const myViewJson = await myViewRes.json()
    const apiTaskReadOnly = myViewJson.tasks.find((t: any) => t.id === task.id)
    expect(apiTaskReadOnly).toBeTruthy()
    expect(apiTaskReadOnly.canEdit).toBe(false)
    expect(apiTaskReadOnly.canMove).toBe(false)

    await page.reload({ waitUntil: 'domcontentloaded' })
    const taskRowReadOnly = page.locator(`a:has-text("${task.title}")`).first()
    await expect(taskRowReadOnly).toBeVisible()
    await expect(taskRowReadOnly).toContainText('View Only')
  })

  test('MOVE_TASK-only contributor can move columns via modal/API but cannot edit task title', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('rb3')
    const owner = await createTestUser(prefix, { suffix: 'own', tracker })
    const mover = await createTestUser(prefix, { suffix: 'mov', tracker })
    const { project, columns } = await createTestProject(owner.id, prefix, { tracker })
    await addProjectMember(project.id, mover.id, ['MOVE_TASK'], 'Mover')

    const toDoCol = columns.find((c) => c.title === 'To Do')!
    const doingCol = columns.find((c) => c.title === 'Doing')!
    const task = await prisma.task.create({
      data: {
        projectId: project.id,
        columnId: toDoCol.id,
        title: `${prefix}_MoverOnlyTask`,
      },
    })

    await authenticateContext(context, page, mover)
    await page.goto(buildProjectUrl(project.id, project.name), { waitUntil: 'domcontentloaded' })
    await expect(page.locator('button:has-text("+ เพิ่มงานใหม่")')).not.toBeVisible()

    const toDoContainer = page.locator('div[data-testid="column-container"]:has-text("To Do")').first()
    await toDoContainer.getByText(task.title).first().click()

    const modal = page.locator('[data-testid="task-modal"]')
    await expect(modal).toBeVisible()
    await expect(modal.locator('input[placeholder="เช่น เขียนคู่มือระบบ..."]')).toBeDisabled()

    const columnSelect = modal.locator('div:has(> label:has-text("คอลัมน์")) select')
    await expect(columnSelect).toBeEnabled()
    await columnSelect.selectOption(String(doingCol.id))

    const moveResPromise = page.waitForResponse(
      (resp) => resp.url().endsWith('/api/tasks') && resp.request().method() === 'PUT'
    )
    await modal.locator('button:has-text("บันทึกการแก้ไข")').click()
    expect((await moveResPromise).status()).toBe(200)

    await expect(
      page.locator('div[data-testid="column-container"]:has-text("Doing")').first()
    ).toContainText(task.title)

    const forbiddenEditRes = await page.request.put('/api/tasks', {
      data: { id: task.id, title: 'Unauthorized title tamper' },
    })
    expect(forbiddenEditRes.status()).toBe(403)
  })

  test('API enforces 403 for Viewer mutations and Outsider project reads', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('rb4')
    const owner = await createTestUser(prefix, { suffix: 'own', tracker })
    const viewer = await createTestUser(prefix, { suffix: 'vwr', tracker })
    const outsider = await createTestUser(prefix, { suffix: 'out', tracker })
    const { project, columns } = await createTestProject(owner.id, prefix, { tracker })
    await addProjectMember(project.id, viewer.id, [], 'Viewer')

    const task = await prisma.task.create({
      data: {
        projectId: project.id,
        columnId: columns[0]!.id,
        title: `${prefix}_ProtectedTask`,
      },
    })

    await authenticateContext(context, page, viewer)
    const createRes = await page.request.post('/api/tasks', {
      data: { projectId: project.id, columnId: columns[0]!.id, title: 'Denied' },
    })
    expect(createRes.status()).toBe(403)

    const deleteRes = await page.request.delete(`/api/tasks?id=${task.id}`)
    expect(deleteRes.status()).toBe(403)

    const renameRes = await page.request.put('/api/projects/update', {
      data: { id: project.id, name: 'Denied Rename' },
    })
    expect(renameRes.status()).toBe(403)

    await authenticateContext(context, page, outsider)
    const outsiderReadRes = await page.request.get(`/api/tasks?projectId=${project.id}`)
    expect(outsiderReadRes.status()).toBe(403)
  })

  test('Platform ADMIN sees ProjectAdminBar read-only first and unlocks edit controls via override toggle', async ({
    page,
    context,
  }) => {
    const prefix = makeRunPrefix('rb5')
    const owner = await createTestUser(prefix, { suffix: 'own', tracker })
    const admin = await createTestUser(prefix, { role: 'ADMIN', suffix: 'adm', tracker })
    const { project } = await createTestProject(owner.id, prefix, { tracker })

    await authenticateContext(context, page, admin)
    await page.goto(buildProjectUrl(project.id, project.name), { waitUntil: 'domcontentloaded' })

    const adminBar = page.locator('aside[aria-label="Admin Control Bar"]')
    await expect(adminBar).toBeVisible()
    await expect(adminBar).toContainText('โหมดผู้ดูแลระบบ (ดูอย่างเดียว)')

    const addButton = page.locator('button:has-text("+ เพิ่มงานใหม่")')
    await expect(addButton).not.toBeVisible()

    await adminBar.locator('button:has-text("โหมดดูอย่างเดียว (คลิกเพื่อแก้ไข)")').click()
    await expect(adminBar).toContainText('โหมดผู้ดูแลระบบ (เปิดแก้ไขฉุกเฉิน)')
    await expect(addButton).toBeVisible()
  })
})
