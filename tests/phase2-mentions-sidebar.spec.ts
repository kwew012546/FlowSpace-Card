import { expect, test } from '@playwright/test'
import { authenticateContext, buildProjectUrl } from './helpers/auth'
import { getBaseUrl } from './helpers/env'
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

function assertNoEmailFieldDeep(value: unknown, pathLabel = 'root'): void {
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertNoEmailFieldDeep(item, `${pathLabel}[${index}]`))
    return
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k === 'email') {
        throw new Error(`Unexpected PII field "email" leaked at ${pathLabel}.${k}`)
      }
      assertNoEmailFieldDeep(v, `${pathLabel}.${k}`)
    }
  }
}

test.describe('Phase 2: @mention -> Inbox Deep-Link, Privacy & SSR Sidebar Customization', () => {
  const tracker = createFixtureTracker()

  test.afterEach(async () => {
    await cleanupRunFixtures(tracker)
  })

  test.afterAll(async () => {
    await disconnectPrisma()
  })

  test('@mention autocomplete -> XSS-safe rendering -> Inbox notification -> ?taskId= deep-link modal', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('p2a')
    const userA = await createTestUser(prefix, { suffix: 'a', tracker })
    const userB = await createTestUser(prefix, { suffix: 'b', tracker })
    const { project, columns } = await createTestProject(userA.id, prefix, { tracker })
    await addProjectMember(project.id, userB.id, ['CREATE_TASK'], 'Collaborator')

    const task = await prisma.task.create({
      data: {
        projectId: project.id,
        columnId: columns[0]!.id,
        title: `${prefix}_MentionDeepLinkTask`,
      },
    })

    await authenticateContext(context, page, userA)
    await page.goto(buildProjectUrl(project.id, project.name), { waitUntil: 'domcontentloaded' })
    await expect(page.locator('div[data-testid="column-container"]').first()).toBeVisible()

    await page.getByText(task.title).first().click()
    const modal = page.locator('[data-testid="task-modal"]')
    await expect(modal).toBeVisible()

    const commentInput = modal.locator('[data-testid="comment-input"]')
    await expect(commentInput).toBeVisible()
    await commentInput.click()
    await commentInput.pressSequentially('Check this @', { delay: 15 })

    const suggestions = modal.locator('[data-testid="mention-suggestions"]')
    await expect(suggestions).toBeVisible()
    const userBOption = modal.locator(`[data-testid="mention-option-${userB.username}"]`)
    await expect(userBOption).toBeVisible()
    await userBOption.click()

    await expect(commentInput).toHaveValue(new RegExp(`@${userB.username}`))

    const postCommentRes = page.waitForResponse(
      (resp) => resp.url().includes('/api/tasks/comments') && resp.request().method() === 'POST'
    )
    await modal.getByRole('button', { name: 'ส่ง', exact: true }).click()
    expect((await postCommentRes).status()).toBe(200)

    const xssPayload = `<img src=x onerror="window.__xssTriggered=true"> @${userB.username}`
    await commentInput.fill(xssPayload)
    const xssCommentRes = page.waitForResponse(
      (resp) => resp.url().includes('/api/tasks/comments') && resp.request().method() === 'POST'
    )
    await modal.getByRole('button', { name: 'ส่ง', exact: true }).click()
    expect((await xssCommentRes).status()).toBe(200)

    await expect(modal).toContainText('<img src=x onerror="window.__xssTriggered=true">')
    const xssState = await page.evaluate(() => ({
      triggered: (window as any).__xssTriggered === true,
      imgCount: document.querySelectorAll('[data-testid="task-modal"] img').length,
    }))
    expect(xssState.triggered).toBe(false)
    expect(xssState.imgCount).toBe(0)

    await authenticateContext(context, page, userB)
    await page.goto('/inbox', { waitUntil: 'domcontentloaded' })

    const mentionNotif = page
      .locator('[data-testid="inbox-notification-item"]')
      .filter({ hasText: task.title })
      .first()
    await expect(mentionNotif).toBeVisible()
    await mentionNotif.click()

    await expect(page).toHaveURL(new RegExp(`taskId=${task.id}`))
    const deepLinkedModal = page.locator('[data-testid="task-modal"]')
    await expect(deepLinkedModal).toBeVisible()
    await expect(deepLinkedModal.locator('input[placeholder="เช่น เขียนคู่มือระบบ..."]')).toHaveValue(
      task.title
    )
    await expect(deepLinkedModal).toContainText(`@${userB.username}`)
  })

  test('comment edit uses diff-only notifications (non-spam) and suppresses self-mentions', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('p2b')
    const userA = await createTestUser(prefix, { suffix: 'a', tracker })
    const userB = await createTestUser(prefix, { suffix: 'b', tracker })
    const userC = await createTestUser(prefix, { suffix: 'c', tracker })
    const { project, columns } = await createTestProject(userA.id, prefix, { tracker })
    await addProjectMember(project.id, userB.id, ['CREATE_TASK'], 'Member')
    await addProjectMember(project.id, userC.id, ['CREATE_TASK'], 'Member')

    const task = await prisma.task.create({
      data: {
        projectId: project.id,
        columnId: columns[0]!.id,
        title: `${prefix}_EditNonSpamTask`,
      },
    })

    await authenticateContext(context, page, userA)

    const createCommentRes = await page.request.post('/api/tasks/comments', {
      data: {
        taskId: task.id,
        content: `Initial ping @${userB.username} and self @${userA.username}`,
      },
    })
    expect(createCommentRes.status()).toBe(200)
    const createdComment = (await createCommentRes.json()).data

    expect(
      await prisma.notification.count({ where: { userId: userB.id, type: 'MENTION' } })
    ).toBe(1)
    expect(
      await prisma.notification.count({ where: { userId: userA.id, type: 'MENTION' } })
    ).toBe(0)

    const editSameMentionRes = await page.request.put('/api/tasks/comments', {
      data: {
        id: createdComment.id,
        content: `Updated ping @${userB.username} without new tags`,
      },
    })
    expect(editSameMentionRes.status()).toBe(200)
    expect(
      await prisma.notification.count({ where: { userId: userB.id, type: 'MENTION' } })
    ).toBe(1)

    const editAddUserCRes = await page.request.put('/api/tasks/comments', {
      data: {
        id: createdComment.id,
        content: `Updated ping @${userB.username} now adding @${userC.username}`,
      },
    })
    expect(editAddUserCRes.status()).toBe(200)
    expect(
      await prisma.notification.count({ where: { userId: userB.id, type: 'MENTION' } })
    ).toBe(1)
    expect(
      await prisma.notification.count({ where: { userId: userC.id, type: 'MENTION' } })
    ).toBe(1)
  })

  test('enforces cross-project @mention isolation and omits user.email PII in comments and logs', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('p2c')
    const userA = await createTestUser(prefix, { suffix: 'a', tracker })
    const outsider = await createTestUser(prefix, { suffix: 'out', tracker })
    const { project: projectP, columns: colsP } = await createTestProject(userA.id, prefix, {
      name: `${prefix}_ProjectP`,
      tracker,
    })
    await createTestProject(outsider.id, prefix, {
      name: `${prefix}_ProjectQ`,
      tracker,
    })

    const taskP = await prisma.task.create({
      data: {
        projectId: projectP.id,
        columnId: colsP[0]!.id,
        title: `${prefix}_IsolatedTask`,
      },
    })

    await authenticateContext(context, page, userA)
    await page.goto(buildProjectUrl(projectP.id, projectP.name), { waitUntil: 'domcontentloaded' })
    await page.getByText(taskP.title).first().click()

    const modal = page.locator('[data-testid="task-modal"]')
    await expect(modal).toBeVisible()

    const commentInput = modal.locator('[data-testid="comment-input"]')
    await commentInput.click()
    await commentInput.pressSequentially(`@${outsider.username}`, { delay: 10 })
    await expect(
      modal.locator(`[data-testid="mention-option-${outsider.username}"]`)
    ).toHaveCount(0)

    const postRes = await page.request.post('/api/tasks/comments', {
      data: { taskId: taskP.id, content: `Hello @${outsider.username}` },
    })
    expect(postRes.status()).toBe(200)
    const postJson = await postRes.json()
    assertNoEmailFieldDeep(postJson, 'POST /api/tasks/comments')

    expect(
      await prisma.notification.count({ where: { userId: outsider.id } })
    ).toBe(0)

    const putRes = await page.request.put('/api/tasks/comments', {
      data: { id: postJson.data.id, content: `Edited @${outsider.username}` },
    })
    expect(putRes.status()).toBe(200)
    assertNoEmailFieldDeep(await putRes.json(), 'PUT /api/tasks/comments')

    const listCommentsRes = await page.request.get(`/api/tasks/comments?taskId=${taskP.id}`)
    expect(listCommentsRes.status()).toBe(200)
    assertNoEmailFieldDeep(await listCommentsRes.json(), 'GET /api/tasks/comments')

    const logsRes = await page.request.get(`/api/tasks/logs?taskId=${taskP.id}`)
    expect(logsRes.status()).toBe(200)
    assertNoEmailFieldDeep(await logsRes.json(), 'GET /api/tasks/logs')
  })

  test('Customize Sidebar modal persists prefs/theme/accent across SSR reload with zero hydration warnings, recovers malformed cookie, and resets cleanly', async ({
    page,
    context,
  }) => {
    const prefix = makeRunPrefix('p2d')
    const user = await createTestUser(prefix, { suffix: 'pref', tracker })
    const { project } = await createTestProject(user.id, prefix, { tracker })

    const hydrationWarnings: string[] = []
    const pageErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'warning' || msg.type() === 'error') {
        const text = msg.text()
        if (/hydration|mismatch/i.test(text)) {
          hydrationWarnings.push(text)
        }
      }
    })
    page.on('pageerror', (err) => pageErrors.push(err.message))

    await authenticateContext(context, page, user)
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('main')).toContainText(project.name)

    await page.locator('[data-testid="customize-sidebar-btn"]').click()
    const modal = page.locator('[data-testid="customize-sidebar-modal"]')
    await expect(modal).toBeVisible()

    await modal.locator('[data-testid="pref-home-inbox"]').click()
    await modal.locator('[data-testid="pref-home-mytasks"]').click()
    await modal.locator('[data-testid="pref-show-spaces"]').click()
    await modal.locator('[data-testid="pref-compact-mode"]').click()
    await modal.locator('[data-testid="pref-accent-indigo"]').click()
    await modal.locator('[data-testid="pref-theme-dark"]').click()
    await modal.locator('[data-testid="pref-close-btn"]').click()
    await expect(modal).not.toBeVisible()

    const sidebar = page.locator('aside[aria-label="แถบนำทางหลัก FlowSpace"]')
    await expect(sidebar.locator('a[href="/inbox"]')).toHaveCount(0)
    await expect(sidebar.locator('a[href="/my-tasks"]')).toHaveCount(0)
    await expect(sidebar.getByText(project.name)).toHaveCount(0)

    await expect(page.locator('html')).toHaveClass(/\bdark\b/)
    await expect(page.locator('html')).toHaveAttribute('data-accent', 'indigo')

    const cookies = await context.cookies()
    expect(cookies.some((c) => c.name === 'fs_workspace_prefs')).toBe(true)
    expect(cookies.some((c) => c.name === 'flowspace_theme' && c.value === 'dark')).toBe(true)

    const ssrResponse = await page.request.get('/dashboard')
    expect(ssrResponse.status()).toBe(200)
    const ssrHtml = await ssrResponse.text()
    expect(ssrHtml).toMatch(/<html[^>]*class="[^"]*\bdark\b/i)
    expect(ssrHtml).toContain('data-accent="indigo"')

    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(page.locator('html')).toHaveClass(/\bdark\b/)
    await expect(page.locator('html')).toHaveAttribute('data-accent', 'indigo')
    await expect(sidebar.locator('a[href="/inbox"]')).toHaveCount(0)
    await expect(sidebar.locator('a[href="/my-tasks"]')).toHaveCount(0)

    await context.addCookies([
      {
        name: 'fs_workspace_prefs',
        value: 'not-valid-json',
        url: getBaseUrl(),
      },
    ])
    const malformedRes = await page.goto('/dashboard', { waitUntil: 'domcontentloaded' })
    expect(malformedRes?.status()).toBe(200)
    await expect(page.locator('main')).toContainText(project.name)
    await expect(sidebar.locator('a[href="/inbox"]')).toBeVisible()
    await expect(sidebar.locator('a[href="/my-tasks"]')).toBeVisible()

    await page.locator('[data-testid="customize-sidebar-btn"]').click()
    await expect(modal).toBeVisible()
    await modal.locator('[data-testid="pref-reset-btn"]').click()
    await modal.locator('[data-testid="pref-close-btn"]').click()
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(sidebar.locator('a[href="/inbox"]')).toBeVisible()
    await expect(sidebar.locator('a[href="/my-tasks"]')).toBeVisible()

    expect(hydrationWarnings).toEqual([])
    expect(pageErrors).toEqual([])
  })

  test('inline project rename preserves existing description and invalid ?taskId= does not crash board', async ({
    page,
    context,
  }) => {
    const prisma = getPrisma()
    const prefix = makeRunPrefix('p2e')
    const owner = await createTestUser(prefix, { suffix: 'own', tracker })
    const preservedDescription = `Important ${prefix} description preserved`
    const { project } = await createTestProject(owner.id, prefix, {
      description: preservedDescription,
      tracker,
    })

    await authenticateContext(context, page, owner)
    await page.goto(buildProjectUrl(project.id, project.name), { waitUntil: 'domcontentloaded' })
    await expect(page.locator('div[data-testid="column-container"]').first()).toBeVisible()

    await page.locator('button[aria-label="แก้ไขชื่อโปรเจกต์"]').click()
    const renameInput = page.locator('input[aria-label="ชื่อโปรเจกต์"]')
    await expect(renameInput).toBeVisible()

    const newProjectName = `${prefix}_RenamedBoard`
    await renameInput.fill('')
    await renameInput.fill(newProjectName)
    await expect(renameInput).toHaveValue(newProjectName)

    const renameResPromise = page.waitForResponse(
      (resp) => resp.url().includes('/api/projects/update') && resp.request().method() === 'PUT'
    )
    await page.locator('header button:has-text("บันทึก")').click()
    const renameRes = await renameResPromise
    expect(renameRes.status()).toBe(200)
    const renameJson = await renameRes.json()
    expect(renameJson.project.name).toBe(newProjectName)
    expect(renameJson.project.description).toBe(preservedDescription)

    const dbProject = await prisma.project.findUnique({ where: { id: project.id } })
    expect(dbProject?.description).toBe(preservedDescription)

    const emptyNameRes = await page.request.put('/api/projects/update', {
      data: { id: project.id, name: '' },
    })
    expect(emptyNameRes.status()).toBe(400)

    const longNameRes = await page.request.put('/api/projects/update', {
      data: { id: project.id, name: 'x'.repeat(51) },
    })
    expect(longNameRes.status()).toBe(400)

    const clearDescRes = await page.request.put('/api/projects/update', {
      data: { id: project.id, description: '' },
    })
    expect(clearDescRes.status()).toBe(200)
    const clearDescJson = await clearDescRes.json()
    expect(clearDescJson.project.description).toBeNull()

    await page.goto(`${buildProjectUrl(project.id, newProjectName)}?taskId=99999999`, {
      waitUntil: 'domcontentloaded',
    })
    await expect(page.locator('div[data-testid="column-container"]').first()).toBeVisible()
    await expect(page.locator('[data-testid="task-modal"]')).toHaveCount(0)
  })
})
