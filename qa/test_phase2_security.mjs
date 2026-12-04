// qa/test_phase2_security.mjs
import assert from 'node:assert'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import {
  assertNoEmailFieldDeep,
  buildProjectPath,
  buildSafeUsername,
  cleanupQaEntities,
  CookieJar,
  getSetCookieValues,
  loadEnv,
  request,
  resolveJwtSecret,
} from './_qa_helpers.mjs'

loadEnv()
const prisma = new PrismaClient()
const results = []

async function runCase(id, name, fn) {
  const start = Date.now()
  try {
    await fn()
    const duration = Date.now() - start
    results.push({ id, name, status: 'PASS', duration, error: null })
    console.log(`✅ [PASS] ${id}: ${name} (${duration}ms)`)
  } catch (err) {
    const duration = Date.now() - start
    results.push({ id, name, status: 'FAIL', duration, error: err.message })
    console.error(`❌ [FAIL] ${id}: ${name} (${duration}ms) -> ${err.message}`)
  }
}

async function loginJar(email, password, xffIp) {
  const jar = new CookieJar()
  const res = await request(
    '/api/auth/login',
    {
      method: 'POST',
      headers: { 'X-Forwarded-For': xffIp },
      body: { email, password },
    },
    jar
  )
  assert.strictEqual(res.status, 200, `Login failed for ${email}: ${JSON.stringify(res.data)}`)
  return jar
}

async function run() {
  console.log('🛡️ Starting FlowSpace v2.0.1 Hardening + Phase 2 Security & API QA Suite (P2-01..P2-10)...\n')

  const ts = Date.now()
  const password = 'P2Password123!'
  const hashedPassword = await bcrypt.hash(password, 10)
  const syntheticIp = `198.51.100.${(ts % 190) + 10}`

  const tracker = {
    projectIds: [],
    userIds: [],
    emails: [],
    attachmentPaths: [],
  }

  try {
    // Seed users via Prisma (avoids registration rate limits & SMTP calls)
    const ownerEmail = `__fs_e2e_p2_owner_${ts}@flowspace.test`
    const editorEmail = `__fs_e2e_p2_editor_${ts}@flowspace.test`
    const viewerEmail = `__fs_e2e_p2_viewer_${ts}@flowspace.test`
    const adminEmail = `__fs_e2e_p2_admin_${ts}@flowspace.test`
    const outsiderEmail = `__fs_e2e_p2_outsider_${ts}@flowspace.test`
    const unverifiedEmail = `__fs_e2e_p2_unver_${ts}@flowspace.test`

    tracker.emails.push(
      ownerEmail,
      editorEmail,
      viewerEmail,
      adminEmail,
      outsiderEmail,
      unverifiedEmail
    )

    const [owner, editor, viewer, admin, outsiderB, unverifiedUser] = await Promise.all([
      prisma.user.create({
        data: {
          username: buildSafeUsername('__fs_e2e_p2', 'own'),
          email: ownerEmail,
          password: hashedPassword,
          role: 'USER',
          isVerified: true,
        },
      }),
      prisma.user.create({
        data: {
          username: buildSafeUsername('__fs_e2e_p2', 'edt'),
          email: editorEmail,
          password: hashedPassword,
          role: 'USER',
          isVerified: true,
        },
      }),
      prisma.user.create({
        data: {
          username: buildSafeUsername('__fs_e2e_p2', 'vwr'),
          email: viewerEmail,
          password: hashedPassword,
          role: 'USER',
          isVerified: true,
        },
      }),
      prisma.user.create({
        data: {
          username: buildSafeUsername('__fs_e2e_p2', 'adm'),
          email: adminEmail,
          password: hashedPassword,
          role: 'ADMIN',
          isVerified: true,
        },
      }),
      prisma.user.create({
        data: {
          username: buildSafeUsername('__fs_e2e_p2', 'out'),
          email: outsiderEmail,
          password: hashedPassword,
          role: 'USER',
          isVerified: true,
        },
      }),
      prisma.user.create({
        data: {
          username: buildSafeUsername('__fs_e2e_p2', 'unv'),
          email: unverifiedEmail,
          password: hashedPassword,
          role: 'USER',
          isVerified: false,
        },
      }),
    ])

    tracker.userIds.push(owner.id, editor.id, viewer.id, admin.id, outsiderB.id, unverifiedUser.id)

    const initialDescription = 'Preserved P2 Project Description'
    const projectA = await prisma.project.create({
      data: {
        name: `__fs_e2e_p2_ProjA_${ts}`.slice(0, 50),
        description: initialDescription,
        ownerId: owner.id,
        inviteCode: `P2A${Math.random().toString(36).slice(2, 7).toUpperCase()}`.slice(0, 10),
        columns: {
          create: [
            { title: 'To Do', position: 0 },
            { title: 'Done', position: 1 },
          ],
        },
      },
      include: { columns: true },
    })
    tracker.projectIds.push(projectA.id)

    const projectB = await prisma.project.create({
      data: {
        name: `__fs_e2e_p2_ProjB_${ts}`.slice(0, 50),
        ownerId: outsiderB.id,
        inviteCode: `P2B${Math.random().toString(36).slice(2, 7).toUpperCase()}`.slice(0, 10),
        columns: { create: [{ title: 'To Do', position: 0 }] },
        members: { create: [{ userId: outsiderB.id }] },
      },
    })
    tracker.projectIds.push(projectB.id)

    const [editorRole, viewerRole] = await Promise.all([
      prisma.role.create({
        data: {
          projectId: projectA.id,
          name: 'P2 Editor',
          permissions: ['CREATE_TASK'],
        },
      }),
      prisma.role.create({
        data: {
          projectId: projectA.id,
          name: 'P2 Viewer',
          permissions: [],
        },
      }),
    ])

    const [ownerMember, editorMember, viewerMember, adminMember] = await Promise.all([
      prisma.projectMember.create({ data: { projectId: projectA.id, userId: owner.id } }),
      prisma.projectMember.create({
        data: { projectId: projectA.id, userId: editor.id, roleId: editorRole.id },
      }),
      prisma.projectMember.create({
        data: { projectId: projectA.id, userId: viewer.id, roleId: viewerRole.id },
      }),
      // Add ADMIN as Viewer member so GET /api/tasks/my includes Project A in accessibleProjects
      prisma.projectMember.create({
        data: { projectId: projectA.id, userId: admin.id, roleId: viewerRole.id },
      }),
    ])
    assert(ownerMember && editorMember && viewerMember && adminMember)

    const [taskEditor, taskViewer] = await Promise.all([
      prisma.task.create({
        data: {
          projectId: projectA.id,
          columnId: projectA.columns[0].id,
          title: `__fs_e2e_p2_TaskEditor_${ts}`,
          assigneeId: editor.id,
        },
      }),
      prisma.task.create({
        data: {
          projectId: projectA.id,
          columnId: projectA.columns[0].id,
          title: `__fs_e2e_p2_TaskViewer_${ts}`,
          assigneeId: viewer.id,
        },
      }),
    ])

    const [ownerJar, editorJar, viewerJar, adminJar, outsiderJar] = await Promise.all([
      loginJar(ownerEmail, password, syntheticIp),
      loginJar(editorEmail, password, syntheticIp),
      loginJar(viewerEmail, password, syntheticIp),
      loginJar(adminEmail, password, syntheticIp),
      loginJar(outsiderEmail, password, syntheticIp),
    ])

    let sharedCommentId = null

    await runCase('P2-01', 'HTTP Security Headers on SSR routes (/ and /login)', async () => {
      for (const route of ['/', '/login']) {
        const res = await request(route, { method: 'GET', redirect: 'manual' })
        assert(
          res.status === 200 || res.status === 302,
          `Expected 200/302 on ${route}, got ${res.status}`
        )
        assert.strictEqual(
          res.headers.get('x-content-type-options'),
          'nosniff',
          `${route}: missing x-content-type-options: nosniff`
        )
        const xfo = res.headers.get('x-frame-options') || ''
        assert(/^(DENY|SAMEORIGIN)$/i.test(xfo), `${route}: invalid x-frame-options: ${xfo}`)
        assert(res.headers.get('referrer-policy'), `${route}: missing referrer-policy`)
        assert(res.headers.get('content-security-policy'), `${route}: missing content-security-policy`)
      }
    })

    await runCase('P2-02', 'GET /api/tasks/my RBAC (CREATE_TASK, Viewer, ADMIN) & IDOR Guard', async () => {
      const editorRes = await request('/api/tasks/my?scope=mine', { method: 'GET' }, editorJar)
      assert.strictEqual(editorRes.status, 200)
      assert(Array.isArray(editorRes.data?.tasks), 'Response must contain tasks array')
      const editorTask = editorRes.data.tasks.find(t => t.id === taskEditor.id)
      assert(editorTask, 'Editor task must appear in /api/tasks/my?scope=mine')
      assert.strictEqual(editorTask.canEdit, true, 'Editor with CREATE_TASK must have canEdit: true')
      assert.strictEqual(editorTask.canMove, true, 'Editor with CREATE_TASK must have canMove: true')

      const viewerRes = await request('/api/tasks/my?scope=mine', { method: 'GET' }, viewerJar)
      assert.strictEqual(viewerRes.status, 200)
      const viewerTask = viewerRes.data.tasks.find(t => t.id === taskViewer.id)
      assert(viewerTask, 'Viewer task must appear in /api/tasks/my?scope=mine')
      assert.strictEqual(viewerTask.canEdit, false, 'Viewer must have canEdit: false')
      assert.strictEqual(viewerTask.canMove, false, 'Viewer must have canMove: false')

      const adminRes = await request(
        `/api/tasks/my?scope=all&projectId=${projectA.id}`,
        { method: 'GET' },
        adminJar
      )
      assert.strictEqual(adminRes.status, 200)
      const adminTask = adminRes.data.tasks.find(t => t.id === taskEditor.id)
      assert(adminTask, 'ADMIN member must see Project A tasks via /api/tasks/my')
      assert.strictEqual(adminTask.canEdit, true, 'ADMIN must have canEdit: true')
      assert.strictEqual(adminTask.canMove, true, 'ADMIN must have canMove: true')

      const idorRes = await request(
        `/api/tasks/my?scope=all&projectId=${projectA.id}`,
        { method: 'GET' },
        outsiderJar
      )
      assert.strictEqual(idorRes.status, 403, `Expected 403 IDOR rejection, got ${idorRes.status}`)

      const badPidRes = await request('/api/tasks/my?projectId=abc', { method: 'GET' }, ownerJar)
      assert.strictEqual(badPidRes.status, 400, `Expected 400 for invalid projectId, got ${badPidRes.status}`)
    })

    await runCase('P2-03', 'PUT /api/projects/update Description Preservation, Clearing & Auth/Zod', async () => {
      const newName = `__fs_e2e_p2_RenamedA_${ts}`.slice(0, 50)
      const renameRes = await request(
        '/api/projects/update',
        {
          method: 'PUT',
          body: { id: projectA.id, name: newName },
        },
        ownerJar
      )
      assert.strictEqual(renameRes.status, 200)
      assert.strictEqual(renameRes.data.project.name, newName)
      assert.strictEqual(
        renameRes.data.project.description,
        initialDescription,
        'Omitted description must preserve existing value'
      )

      const viewerDenied = await request(
        '/api/projects/update',
        {
          method: 'PUT',
          body: { id: projectA.id, name: 'Unauthorized' },
        },
        viewerJar
      )
      assert.strictEqual(viewerDenied.status, 403)

      const emptyPayload = await request(
        '/api/projects/update',
        {
          method: 'PUT',
          body: { id: projectA.id },
        },
        ownerJar
      )
      assert.strictEqual(emptyPayload.status, 400)

      const emptyName = await request(
        '/api/projects/update',
        {
          method: 'PUT',
          body: { id: projectA.id, name: '' },
        },
        ownerJar
      )
      assert.strictEqual(emptyName.status, 400)

      const clearDescRes = await request(
        '/api/projects/update',
        {
          method: 'PUT',
          body: { id: projectA.id, description: '' },
        },
        ownerJar
      )
      assert.strictEqual(clearDescRes.status, 200)
      assert.strictEqual(clearDescRes.data.project.description, null, 'Empty description must clear to null')
    })

    await runCase('P2-04', 'Zod 4 Input Hardening on roles/*, projects/* & members/update-role (400, never 500)', async () => {
      const checks = [
        ['POST /api/roles/create non-string name', '/api/roles/create', 'POST', { projectId: projectA.id, name: 123, permissions: ['CREATE_TASK'] }],
        ['POST /api/roles/create invalid perm enum', '/api/roles/create', 'POST', { projectId: projectA.id, name: 'BadPerm', permissions: ['INVALID_PERM'] }],
        ['PUT /api/roles/update invalid perm & empty name', '/api/roles/update', 'PUT', { roleId: editorRole.id, name: '', permissions: ['INVALID_PERM'] }],
        ['POST /api/projects/create empty name', '/api/projects/create', 'POST', { name: '' }],
        ['POST /api/projects/create non-string name', '/api/projects/create', 'POST', { name: 123 }],
        ['POST /api/projects/join non-string code', '/api/projects/join', 'POST', { inviteCode: 123 }],
        ['POST /api/projects/join empty code', '/api/projects/join', 'POST', { inviteCode: '' }],
        ['POST /api/projects/invite empty target', '/api/projects/invite', 'POST', { projectId: projectA.id, usernameOrEmail: '' }],
        ['PUT /api/members/update-role invalid memberId', '/api/members/update-role', 'PUT', { memberId: 'abc', roleId: editorRole.id }],
      ]

      for (const [label, path, method, body] of checks) {
        const res = await request(path, { method, body }, ownerJar)
        assert.strictEqual(
          res.status,
          400,
          `${label}: expected HTTP 400, got ${res.status} (${JSON.stringify(res.data)})`
        )
      }
    })

    await runCase('P2-05', 'POST /api/tasks/comments @mention -> Inbox Link & Self-Mention Exclusion', async () => {
      const res = await request(
        '/api/tasks/comments',
        {
          method: 'POST',
          body: {
            taskId: taskEditor.id,
            content: `@${editor.username} โปรดตรวจสอบ @${owner.username}`,
          },
        },
        ownerJar
      )
      assert.strictEqual(res.status, 200, `Create comment failed: ${JSON.stringify(res.data)}`)
      sharedCommentId = res.data.data.id
      assert.strictEqual(res.data.data?.user?.email, undefined, 'comment.user.email must be undefined')

      const editorNotifRes = await request('/api/notifications', { method: 'GET' }, editorJar)
      assert.strictEqual(editorNotifRes.status, 200)
      const editorNotifs = editorNotifRes.data?.data ?? editorNotifRes.data?.notifications ?? []
      const expectedLink = buildProjectPath(projectA.id, taskEditor.id)
      const mentionNotif = editorNotifs.find(
        n => n.type === 'MENTION' && n.projectId === projectA.id && n.taskId === taskEditor.id
      )
      assert(mentionNotif, 'Editor must receive MENTION notification')
      assert.strictEqual(mentionNotif.link, expectedLink, `Expected link ${expectedLink}, got ${mentionNotif.link}`)

      const ownerNotifRes = await request('/api/notifications', { method: 'GET' }, ownerJar)
      const ownerNotifs = ownerNotifRes.data?.data ?? ownerNotifRes.data?.notifications ?? []
      assert.strictEqual(
        ownerNotifs.filter(n => n.type === 'MENTION' && n.taskId === taskEditor.id).length,
        0,
        'Author must NOT receive self-mention notification'
      )
    })

    await runCase('P2-06', 'Cross-Project @mention Isolation & Recipient Deduplication', async () => {
      const beforeRes = await request('/api/notifications', { method: 'GET' }, editorJar)
      const beforeList = beforeRes.data?.data ?? beforeRes.data?.notifications ?? []
      const editorMentionsBefore = beforeList.filter(n => n.type === 'MENTION').length

      const res = await request(
        '/api/tasks/comments',
        {
          method: 'POST',
          body: {
            taskId: taskEditor.id,
            content: `@${outsiderB.username} @${editor.username} @${editor.username}`,
          },
        },
        ownerJar
      )
      assert.strictEqual(res.status, 200)

      const outsiderNotifRes = await request('/api/notifications', { method: 'GET' }, outsiderJar)
      const outsiderNotifs = outsiderNotifRes.data?.data ?? outsiderNotifRes.data?.notifications ?? []
      assert.strictEqual(outsiderNotifs.length, 0, 'Cross-project outsider must receive 0 notifications')

      const afterRes = await request('/api/notifications', { method: 'GET' }, editorJar)
      const afterList = afterRes.data?.data ?? afterRes.data?.notifications ?? []
      const editorMentionsAfter = afterList.filter(n => n.type === 'MENTION').length
      assert.strictEqual(
        editorMentionsAfter,
        editorMentionsBefore + 1,
        'Duplicate @mention in same comment must create only 1 notification'
      )
    })

    await runCase('P2-07', 'PUT /api/tasks/comments Edit Diff Non-Spam & No-Op PII-Free Check', async () => {
      const editorBeforeRes = await request('/api/notifications', { method: 'GET' }, editorJar)
      const editorBeforeCount = (editorBeforeRes.data?.data ?? editorBeforeRes.data?.notifications ?? []).filter(
        n => n.type === 'MENTION'
      ).length

      const updatedContent = `@${editor.username} อัปเดตเพิ่ม @${viewer.username}`
      const editRes = await request(
        '/api/tasks/comments',
        {
          method: 'PUT',
          body: { id: sharedCommentId, content: updatedContent },
        },
        ownerJar
      )
      assert.strictEqual(editRes.status, 200)
      assert.strictEqual(editRes.data.data?.user?.email, undefined, 'PUT comment must omit user.email')
      assertNoEmailFieldDeep(editRes.data, 'PUT /api/tasks/comments (edit)')

      const editorAfterRes = await request('/api/notifications', { method: 'GET' }, editorJar)
      const editorAfterCount = (editorAfterRes.data?.data ?? editorAfterRes.data?.notifications ?? []).filter(
        n => n.type === 'MENTION'
      ).length
      assert.strictEqual(
        editorAfterCount,
        editorBeforeCount,
        'Editing comment must NOT re-notify previously mentioned editor'
      )

      const viewerNotifRes = await request('/api/notifications', { method: 'GET' }, viewerJar)
      const viewerNotifs = viewerNotifRes.data?.data ?? viewerNotifRes.data?.notifications ?? []
      assert.strictEqual(
        viewerNotifs.filter(n => n.type === 'MENTION' && n.taskId === taskEditor.id).length,
        1,
        'Newly mentioned viewer on edit must receive exactly 1 notification'
      )

      // No-op edit (identical content) must also omit user.email and not spam
      const noopRes = await request(
        '/api/tasks/comments',
        {
          method: 'PUT',
          body: { id: sharedCommentId, content: updatedContent },
        },
        ownerJar
      )
      assert.strictEqual(noopRes.status, 200)
      assert.strictEqual(noopRes.data.data?.user?.email, undefined, 'No-op PUT comment must omit user.email')
      assertNoEmailFieldDeep(noopRes.data, 'PUT /api/tasks/comments (no-op)')
    })

    await runCase('P2-08', 'GET /api/tasks/logs & /api/tasks/comments Zero Email PII + Bad Param 400', async () => {
      const logsRes = await request(`/api/tasks/logs?taskId=${taskEditor.id}`, { method: 'GET' }, ownerJar)
      assert.strictEqual(logsRes.status, 200)
      assertNoEmailFieldDeep(logsRes.data, 'GET /api/tasks/logs')

      const commentsRes = await request(
        `/api/tasks/comments?taskId=${taskEditor.id}`,
        { method: 'GET' },
        ownerJar
      )
      assert.strictEqual(commentsRes.status, 200)
      assertNoEmailFieldDeep(commentsRes.data, 'GET /api/tasks/comments')

      const badLogsRes = await request('/api/tasks/logs?taskId=bad', { method: 'GET' }, ownerJar)
      assert.strictEqual(badLogsRes.status, 400)
    })

    await runCase('P2-09', 'GET /api/auth/verify-email PII-Free Redirect & HttpOnly Cookie', async () => {
      const verifyToken = jwt.sign({ email: unverifiedEmail }, resolveJwtSecret(), { expiresIn: '15m' })
      const okRes = await request(
        `/api/auth/verify-email?token=${encodeURIComponent(verifyToken)}`,
        { method: 'GET', redirect: 'manual' }
      )
      assert.strictEqual(okRes.status, 302)
      const okLoc = okRes.headers.get('location') || ''
      assert(okLoc.startsWith('/verify-email?status=success'), `Unexpected location: ${okLoc}`)
      assert(!okLoc.includes('user='), `PII user= leaked in redirect: ${okLoc}`)
      const setCookies = getSetCookieValues(okRes.headers).join('; ')
      assert(setCookies.includes('auth_token=') && /httponly/i.test(setCookies), 'Expected HttpOnly auth_token cookie')

      const badRes = await request(
        '/api/auth/verify-email?token=forged_invalid_jwt',
        { method: 'GET', redirect: 'manual' }
      )
      assert.strictEqual(badRes.status, 302)
      const badLoc = badRes.headers.get('location') || ''
      assert(badLoc.includes('status=error'), `Expected error redirect, got ${badLoc}`)
      assert(!badLoc.includes('user='), `PII user= leaked in error redirect: ${badLoc}`)
    })

    await runCase('P2-10', 'POST /api/tasks/attachments MIME Sanitization, RBAC & Cleanup', async () => {
      const badFiles = [
        ['evil.html', 'text/html', '<script>alert(1)</script>'],
        ['xss.svg', 'image/svg+xml', '<svg onload="alert(1)"/>'],
        ['run.exe', 'application/octet-stream', 'MZ'],
      ]
      for (const [filename, mime, content] of badFiles) {
        const form = new FormData()
        form.append('taskId', String(taskEditor.id))
        form.append('file', new Blob([content], { type: mime }), filename)
        const res = await request('/api/tasks/attachments', { method: 'POST', body: form }, editorJar)
        assert.strictEqual(res.status, 400, `${filename}: expected 400, got ${res.status}`)
      }

      const viewerForm = new FormData()
      viewerForm.append('taskId', String(taskEditor.id))
      viewerForm.append('file', new Blob(['viewer attempt'], { type: 'text/plain' }), 'ok.txt')
      const viewerRes = await request(
        '/api/tasks/attachments',
        { method: 'POST', body: viewerForm },
        viewerJar
      )
      assert.strictEqual(viewerRes.status, 403, `Viewer upload expected 403, got ${viewerRes.status}`)

      const spoofForm = new FormData()
      spoofForm.append('taskId', String(taskEditor.id))
      spoofForm.append('file', new Blob(['safe text body'], { type: 'text/html' }), 'ok.txt')
      const spoofRes = await request(
        '/api/tasks/attachments',
        { method: 'POST', body: spoofForm },
        editorJar
      )
      assert.strictEqual(spoofRes.status, 200, `Allowed .txt upload failed: ${JSON.stringify(spoofRes.data)}`)
      const createdAtt = spoofRes.data.data
      assert(createdAtt?.filePath, 'Attachment filePath must be returned')
      assert(!/^data:text\/html/i.test(createdAtt.filePath), 'Spoofed text/html data URL must be blocked')
      assert(!/^data:image\/svg\+xml/i.test(createdAtt.filePath), 'SVG data URL must be blocked')
      tracker.attachmentPaths.push(createdAtt.filePath)

      const delRes = await request(
        `/api/tasks/attachments?id=${createdAtt.id}`,
        { method: 'DELETE' },
        editorJar
      )
      assert.strictEqual(delRes.status, 200, `Attachment cleanup delete failed: ${delRes.status}`)
    })

    console.log('\n========================================')
    console.log('📊 PHASE 2 & HARDENING QA SUMMARY')
    console.log('========================================')
    const passed = results.filter(r => r.status === 'PASS').length
    const failed = results.filter(r => r.status === 'FAIL').length
    console.log(`Total: ${results.length} | Passed: ${passed} | Failed: ${failed}\n`)

    process.exitCode = failed > 0 ? 1 : 0
  } catch (err) {
    console.error('❌ Fatal Phase 2 QA Runner Error:', err)
    process.exitCode = 1
  } finally {
    await cleanupQaEntities(prisma, tracker)
    await prisma.$disconnect()
  }
}

run()
