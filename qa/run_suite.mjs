// qa/run_suite.mjs
import assert from 'node:assert'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'
import {
  cleanupQaEntities,
  CookieJar,
  getBaseUrl,
  loadEnv,
  request,
} from './_qa_helpers.mjs'

loadEnv()
const prisma = new PrismaClient()
const results = []

async function runTest(id, name, fn) {
  const start = Date.now()
  try {
    const outcome = await fn()
    const duration = Date.now() - start
    if (outcome && outcome.skipped) {
      results.push({ id, name, status: 'SKIP', duration, error: outcome.reason || null })
      console.log(`⏭️ [SKIP] ${id}: ${name} (${duration}ms) -> ${outcome.reason}`)
      return
    }
    results.push({ id, name, status: 'PASS', duration, error: null })
    console.log(`✅ [PASS] ${id}: ${name} (${duration}ms)`)
  } catch (err) {
    const duration = Date.now() - start
    results.push({ id, name, status: 'FAIL', duration, error: err.message })
    console.error(`❌ [FAIL] ${id}: ${name} (${duration}ms) -> ${err.message}`)
  }
}

async function main() {
  console.log('🚀 Starting FlowSpace Automated Test Execution Suite...\n')

  const ownerJar = new CookieJar()
  const memberJar = new CookieJar()
  const outsiderJar = new CookieJar()

  const timestamp = Date.now()
  const ownerEmail = `__fs_e2e_qa_owner_${timestamp}@flowspace.test`
  const memberEmail = `__fs_e2e_qa_member_${timestamp}@flowspace.test`
  const outsiderEmail = `__fs_e2e_qa_outsider_${timestamp}@flowspace.test`
  const password = 'Password123!'

  const projectIds = []
  const emails = [ownerEmail, memberEmail, outsiderEmail]

  let createdProjectId = null
  let defaultColumnId = null
  let secondColumnId = null
  let inviteCode = null
  let createdTaskId = null
  let createdRoleId = null

  try {
    // --- Module 1: Auth & Verification ---
    await runTest('TC-01-01', 'สมัครสมาชิกใหม่และป้องกัน Deadlock Re-entry', async () => {
      const r1 = await request('/api/auth/register', {
        method: 'POST',
        body: {
          username: `__fs_e2e_qa_own_${timestamp}`.slice(0, 30),
          email: ownerEmail,
          password,
        },
      })
      assert.strictEqual(r1.status, 200, `Expected 200, got ${r1.status}`)
      assert(r1.data.success, 'Registration must succeed')

      const r2 = await request('/api/auth/register', {
        method: 'POST',
        body: {
          username: `__fs_e2e_qa_own2_${timestamp}`.slice(0, 30),
          email: ownerEmail,
          password,
        },
      })
      assert.strictEqual(
        r2.status,
        200,
        'Re-registration of unverified email must succeed without unique collision'
      )
    })

    await runTest('TC-01-03', 'สกัดกั้นบัญชีที่ยังไม่ยืนยันอีเมล (403 Forbidden)', async () => {
      const r = await request('/api/auth/login', {
        method: 'POST',
        body: { email: ownerEmail, password },
      })
      assert.strictEqual(r.status, 403, `Expected 403 for unverified user, got ${r.status}`)
      assert(r.data.message.includes('ยืนยันอีเมล'), 'Should prompt for email verification')
    })

    await runTest('TC-01-02', 'ตรวจสอบความถูกต้องและวันหมดอายุของลิงก์ยืนยันตัวตน', async () => {
      const r = await request('/api/auth/verify-email?token=invalid_or_expired_token', {
        method: 'GET',
        redirect: 'manual',
      })
      assert(r.status === 302 || r.status === 200, `Expected redirect or response, got ${r.status}`)
      if (r.status === 302) {
        const loc = r.headers.get('location') || ''
        assert(!loc.includes('user='), `verify-email error redirect must not include user=: ${loc}`)
      }
    })

    // ยืนยันอีเมลและเตรียมบัญชี member + outsider ใน DB
    await prisma.user.updateMany({
      where: { email: { in: [ownerEmail] } },
      data: { isVerified: true },
    })

    const hashed = await bcrypt.hash(password, 10)
    await prisma.user.createMany({
      data: [
        {
          username: `__fs_e2e_qa_mem_${timestamp}`.slice(0, 30),
          email: memberEmail,
          password: hashed,
          isVerified: true,
        },
        {
          username: `__fs_e2e_qa_out_${timestamp}`.slice(0, 30),
          email: outsiderEmail,
          password: hashed,
          isVerified: true,
        },
      ],
    })

    await runTest('TC-01-04', 'ล็อกอินด้วยข้อมูลที่ถูกต้องและรับ HttpOnly Cookie', async () => {
      const r = await request(
        '/api/auth/login',
        {
          method: 'POST',
          body: { email: ownerEmail, password },
        },
        ownerJar
      )
      assert.strictEqual(r.status, 200, 'Login must succeed')
      assert(ownerJar.cookies['auth_token'], 'auth_token cookie must be set')

      const mRes = await request(
        '/api/auth/login',
        { method: 'POST', body: { email: memberEmail, password } },
        memberJar
      )
      assert.strictEqual(mRes.status, 200, 'Member login must succeed')

      const oRes = await request(
        '/api/auth/login',
        { method: 'POST', body: { email: outsiderEmail, password } },
        outsiderJar
      )
      assert.strictEqual(oRes.status, 200, 'Outsider login must succeed')
    })

    // --- Module 2: Projects & IDOR Protection ---
    await runTest('TC-02-01', 'สร้างโปรเจกต์ใหม่พร้อมสร้างคอลัมน์เริ่มต้น', async () => {
      const r = await request(
        '/api/projects/create',
        {
          method: 'POST',
          body: { name: `__fs_e2e_qa_Board_${timestamp}`.slice(0, 50), description: 'Core Platform' },
        },
        ownerJar
      )
      assert.strictEqual(r.status, 200, `Project creation must succeed, got ${r.status}`)
      assert(r.data.project && r.data.project.id, 'Project ID must be returned')
      createdProjectId = r.data.project.id
      projectIds.push(createdProjectId)
      inviteCode = r.data.project.inviteCode
      assert(inviteCode && inviteCode.length === 6, '6-char invite code must be generated')

      const colRes = await request(`/api/columns?projectId=${createdProjectId}`, { method: 'GET' }, ownerJar)
      assert.strictEqual(colRes.status, 200)
      assert.strictEqual(colRes.data.data.length, 3, 'Must create 3 default columns')
      defaultColumnId = colRes.data.data[0].id
      secondColumnId = colRes.data.data[1].id
    })

    await runTest('TC-02-02', 'ป้องกันการเข้าถึงข้อมูลข้ามโปรเจกต์ (IDOR)', async () => {
      const r = await request(`/api/tasks?projectId=${createdProjectId}`, { method: 'GET' }, outsiderJar)
      assert.strictEqual(r.status, 403, `Expected 403 Forbidden for outsider, got ${r.status}`)
    })

    await runTest('TC-02-03', 'เข้าร่วมโปรเจกต์ด้วยรหัสเชิญ 6 หลัก', async () => {
      const r = await request(
        '/api/projects/join',
        {
          method: 'POST',
          body: { inviteCode },
        },
        memberJar
      )
      assert.strictEqual(r.status, 200, 'Joining via valid invite code must succeed')

      const r2 = await request(
        '/api/projects/join',
        {
          method: 'POST',
          body: { inviteCode },
        },
        memberJar
      )
      assert.strictEqual(r2.status, 200)
      assert(r2.data.alreadyMember, 'Should gracefully recognize existing membership without 400 crash')
    })

    await runTest('TC-02-04', 'สกัดกั้นเมื่อปิดรับรหัสเชิญ', async () => {
      const closeRes = await request(
        '/api/projects/invite-settings',
        {
          method: 'PUT',
          body: { projectId: createdProjectId, isInviteActive: false },
        },
        ownerJar
      )
      assert.strictEqual(closeRes.status, 200)

      const joinRes = await request(
        '/api/projects/join',
        {
          method: 'POST',
          body: { inviteCode },
        },
        outsiderJar
      )
      assert.strictEqual(joinRes.status, 403, 'Should reject joining when invite is deactivated')

      await request(
        '/api/projects/invite-settings',
        {
          method: 'PUT',
          body: { projectId: createdProjectId, isInviteActive: true },
        },
        ownerJar
      )
    })

    // --- Module 3: Kanban Columns ---
    await runTest('TC-03-01', 'เพิ่มและเปลี่ยนชื่อคอลัมน์คานบัน', async () => {
      const r = await request(
        '/api/columns/create',
        {
          method: 'POST',
          body: { projectId: createdProjectId, title: 'QA Testing' },
        },
        ownerJar
      )
      assert.strictEqual(r.status, 200)
      const newColId = r.data.data.id

      const renameRes = await request(
        '/api/columns/update',
        {
          method: 'PUT',
          body: { id: newColId, title: 'QA Verified' },
        },
        ownerJar
      )
      assert.strictEqual(renameRes.status, 200)
      assert.strictEqual(renameRes.data.data.title, 'QA Verified')
    })

    await runTest('TC-03-02', 'ลบคอลัมน์ได้จนเหลือ 0 คอลัมน์และสร้างคอลัมน์ใหม่ต่อได้', async () => {
      const tempProjRes = await request(
        '/api/projects/create',
        {
          method: 'POST',
          body: { name: `__fs_e2e_qa_ZeroCol_${timestamp}`.slice(0, 50) },
        },
        ownerJar
      )
      assert.strictEqual(tempProjRes.status, 200, 'Temp project creation must succeed')
      const tempProjId = tempProjRes.data.project.id
      projectIds.push(tempProjId)

      const colRes = await request(`/api/columns?projectId=${tempProjId}`, { method: 'GET' }, ownerJar)
      assert.strictEqual(colRes.status, 200)
      const cols = colRes.data.data
      assert(cols.length >= 1, 'Temp project must have at least 1 column')

      for (let i = 0; i < cols.length; i++) {
        const dRes = await request(`/api/columns/delete?id=${cols[i].id}`, { method: 'DELETE' }, ownerJar)
        assert.strictEqual(dRes.status, 200, `Expected 200 deleting column ${i}, got ${dRes.status}`)
      }

      const afterRes = await request(`/api/columns?projectId=${tempProjId}`, { method: 'GET' }, ownerJar)
      assert.strictEqual(afterRes.status, 200)
      assert.strictEqual(afterRes.data.data.length, 0, 'Project should now have 0 columns')

      const recreateRes = await request(
        '/api/columns/create',
        {
          method: 'POST',
          body: { projectId: tempProjId, title: 'Fresh Column' },
        },
        ownerJar
      )
      assert.strictEqual(recreateRes.status, 200, 'Creating a new column from 0 columns must succeed')
    })

    // --- Module 4: Tasks & Lifecycle ---
    await runTest('TC-04-01', 'สร้างการ์ดงานและตรวจสอบฟิลด์บังคับ', async () => {
      const errRes = await request(
        '/api/tasks',
        {
          method: 'POST',
          body: { projectId: createdProjectId, columnId: defaultColumnId, title: '' },
        },
        ownerJar
      )
      assert.strictEqual(errRes.status, 400, 'Empty title must be rejected')

      const r = await request(
        '/api/tasks',
        {
          method: 'POST',
          body: {
            projectId: createdProjectId,
            columnId: defaultColumnId,
            title: 'Cart Checkout Flow',
            description: 'Implement stripe integration',
            priority: 'HIGH',
          },
        },
        ownerJar
      )
      assert.strictEqual(r.status, 200, 'Task creation must succeed')
      createdTaskId = r.data.data.id
    })

    await runTest('TC-04-02', 'ลากย้ายการ์ดข้ามคอลัมน์และบันทึก TaskLog', async () => {
      const r = await request(
        '/api/tasks',
        {
          method: 'PUT',
          body: { id: createdTaskId, columnId: secondColumnId },
        },
        ownerJar
      )
      assert.strictEqual(r.status, 200)
      assert.strictEqual(r.data.data.columnId, secondColumnId)

      const logsRes = await request(`/api/tasks/logs?taskId=${createdTaskId}`, { method: 'GET' }, ownerJar)
      assert.strictEqual(logsRes.status, 200)
      assert(logsRes.data.data.some(l => l.action === 'MOVED_STATUS'), 'TaskLog must record MOVED_STATUS')
    })

    await runTest('TC-04-03', 'จัดการงานย่อย Checklist และความคืบหน้า', async () => {
      const r1 = await request(
        '/api/tasks/subtasks',
        {
          method: 'POST',
          body: { taskId: createdTaskId, title: 'Write Tests' },
        },
        ownerJar
      )
      assert.strictEqual(r1.status, 200)
      const subtaskId = r1.data.data.id

      const r2 = await request(
        '/api/tasks/subtasks',
        {
          method: 'PUT',
          body: { id: subtaskId, isCompleted: true },
        },
        ownerJar
      )
      assert.strictEqual(r2.status, 200)
      assert.strictEqual(r2.data.data.isCompleted, true)
    })

    await runTest('TC-04-04', 'แสดงความคิดเห็นและการติดตาม Activity Log', async () => {
      const r = await request(
        '/api/tasks/comments',
        {
          method: 'POST',
          body: { taskId: createdTaskId, content: 'PR ready for review' },
        },
        ownerJar
      )
      assert.strictEqual(r.status, 200)

      const listRes = await request(`/api/tasks/comments?taskId=${createdTaskId}`, { method: 'GET' }, ownerJar)
      assert.strictEqual(listRes.status, 200)
      assert(listRes.data.data.some(c => c.content === 'PR ready for review'))
    })

    await runTest('TC-03-03', 'สกัดกั้นการลบคอลัมน์ที่มีการ์ดค้างอยู่', async () => {
      const r = await request(`/api/columns/delete?id=${secondColumnId}`, { method: 'DELETE' }, ownerJar)
      assert.strictEqual(r.status, 400, 'Deleting a column with active tasks must return 400')
      assert(r.data.message.includes('งานค้างอยู่'), 'Must alert user about remaining tasks')
    })

    // --- Module 5: Permissions & Roles ---
    await runTest('TC-05-01', 'สร้างบทบาทกำหนดเองและมอบหมายสิทธิ์', async () => {
      const r = await request(
        '/api/roles/create',
        {
          method: 'POST',
          body: { projectId: createdProjectId, name: 'Developer', permissions: ['CREATE_TASK'] },
        },
        ownerJar
      )
      assert.strictEqual(r.status, 200)
      createdRoleId = r.data.data.id

      const memberObj = await prisma.user.findUnique({ where: { email: memberEmail } })
      const memberRecord = await prisma.projectMember.findFirst({
        where: { projectId: createdProjectId, userId: memberObj.id },
      })
      const roleAssignRes = await request(
        '/api/members/update-role',
        {
          method: 'PUT',
          body: { memberId: memberRecord.id, roleId: createdRoleId },
        },
        ownerJar
      )
      assert.strictEqual(roleAssignRes.status, 200)
    })

    await runTest('TC-04-05', 'สกัดกั้นการลบงานของสมาชิกที่ไม่มีสิทธิ์ (403)', async () => {
      const r = await request(`/api/tasks?id=${createdTaskId}`, { method: 'DELETE' }, memberJar)
      assert.strictEqual(r.status, 403, 'User without DELETE_TASK permission must receive 403')
    })

    await runTest('TC-05-02', 'การเตะสมาชิกและการคุ้มครอง Owner', async () => {
      const memberObj = await prisma.user.findUnique({ where: { email: memberEmail } })
      await request(
        '/api/tasks',
        {
          method: 'PUT',
          body: { id: createdTaskId, assigneeId: memberObj.id },
        },
        ownerJar
      )

      const ownerObj = await prisma.user.findUnique({ where: { email: ownerEmail } })
      const ownerRecord = await prisma.projectMember.findFirst({
        where: { projectId: createdProjectId, userId: ownerObj.id },
      })
      const kickOwnerRes = await request(
        `/api/members/kick?projectId=${createdProjectId}&memberId=${ownerRecord.id}`,
        { method: 'DELETE' },
        memberJar
      )
      assert.strictEqual(kickOwnerRes.status, 403, 'Non-admin/owner cannot kick owner')

      const memberRecord = await prisma.projectMember.findFirst({
        where: { projectId: createdProjectId, userId: memberObj.id },
      })
      const kickRes = await request(
        `/api/members/kick?projectId=${createdProjectId}&memberId=${memberRecord.id}`,
        { method: 'DELETE' },
        ownerJar
      )
      assert.strictEqual(kickRes.status, 200, 'Owner kicking member must succeed')

      const taskAfter = await prisma.task.findUnique({ where: { id: createdTaskId } })
      assert.strictEqual(
        taskAfter.assigneeId,
        null,
        'Task assigned to kicked member must have assignee set to null (No Orphan Assignment)'
      )
    })

    await runTest('TC-02-05', 'สมาชิกออกจากโปรเจกต์เองพร้อมปลดงานออก', async () => {
      await request('/api/projects/join', { method: 'POST', body: { inviteCode } }, outsiderJar)
      const outsiderObj = await prisma.user.findUnique({ where: { email: outsiderEmail } })

      await request(
        '/api/tasks',
        {
          method: 'PUT',
          body: { id: createdTaskId, assigneeId: outsiderObj.id },
        },
        ownerJar
      )

      const leaveRes = await request(
        `/api/projects/leave?projectId=${createdProjectId}`,
        { method: 'DELETE' },
        outsiderJar
      )
      assert.strictEqual(leaveRes.status, 200, 'Member voluntarily leaving project must succeed')

      const taskAfterLeave = await prisma.task.findUnique({ where: { id: createdTaskId } })
      assert.strictEqual(
        taskAfterLeave.assigneeId,
        null,
        'Leaving member tasks must be automatically unassigned'
      )
    })

    // --- Module 6: Real-time SSE ---
    await runTest('TC-06-01', 'การซิงค์การเปลี่ยนแปลงของการ์ดผ่าน SSE', async () => {
      const controller = new AbortController()
      const ssePromise = new Promise(async (resolve, reject) => {
        try {
          const res = await fetch(`${getBaseUrl()}/api/projects/events?projectId=${createdProjectId}`, {
            headers: { Cookie: ownerJar.toHeader() },
            signal: controller.signal,
          })
          assert.strictEqual(res.status, 200)
          assert.strictEqual(res.headers.get('content-type'), 'text/event-stream')
          const reader = res.body.getReader()
          const decoder = new TextDecoder()
          const { value } = await reader.read()
          const chunk = decoder.decode(value)
          assert(chunk.includes('data: connected'), 'Must receive connected handshake')
          controller.abort()
          resolve()
        } catch (err) {
          if (err.name === 'AbortError') resolve()
          else reject(err)
        }
      })
      await ssePromise
    })

    await runTest('TC-06-02', 'สกัดกั้นผู้ที่ยังไม่ล็อกอินไม่ให้ฟังสตรีม SSE (401/403)', async () => {
      const res = await fetch(`${getBaseUrl()}/api/projects/events?projectId=${createdProjectId}`, {
        headers: { Cookie: outsiderJar.toHeader() },
      })
      assert.strictEqual(res.status, 403, 'Non-member accessing SSE events must be rejected with 403')
    })

    // --- Isolated Auth Rate Limit Check (Always last so it never exhausts shared IP quota) ---
    await runTest('TC-01-05', 'ตรวจสอบ Rate Limit เอนด์พอยต์ยืนยันตัวตน (20 rpm)', async () => {
      const syntheticIp = `198.51.100.${(timestamp % 200) + 1}`
      let triggered429 = false

      for (let i = 0; i < 25; i++) {
        const r = await request('/api/auth/login', {
          method: 'POST',
          headers: { 'X-Forwarded-For': syntheticIp },
          body: {
            email: `__fs_e2e_rl_${timestamp}_${i}@flowspace.test`,
            password: 'wrong',
          },
        })

        if (i === 0 && !r.headers.get('x-ratelimit-limit')) {
          return {
            skipped: true,
            reason: 'Server bypassed rateLimit middleware (PLAYWRIGHT_TEST=1 or NODE_ENV=test)',
          }
        }

        if (r.status === 429) {
          triggered429 = true
          break
        }
      }

      assert(triggered429, 'Rate limiting must trigger HTTP 429 when threshold exceeded')
    })

    console.log('\n========================================')
    console.log('📊 TEST EXECUTION SUMMARY')
    console.log('========================================')
    const total = results.length
    const passed = results.filter(r => r.status === 'PASS').length
    const skipped = results.filter(r => r.status === 'SKIP').length
    const failed = results.filter(r => r.status === 'FAIL').length
    const executed = total - skipped
    const rate = executed > 0 ? ((passed / executed) * 100).toFixed(1) : '100.0'
    console.log(`Total: ${total} | Passed: ${passed} | Skipped: ${skipped} | Failed: ${failed}`)
    console.log(`Success Rate (executed): ${rate}%\n`)

    process.exitCode = failed > 0 ? 1 : 0
  } catch (err) {
    console.error('Fatal Test Runner Error:', err)
    process.exitCode = 1
  } finally {
    await cleanupQaEntities(prisma, { projectIds, emails })
    await prisma.$disconnect()
  }
}

main()
