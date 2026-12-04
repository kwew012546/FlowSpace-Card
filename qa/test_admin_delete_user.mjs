// qa/test_admin_delete_user.mjs
import assert from 'node:assert'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'
import {
  cleanupQaEntities,
  CookieJar,
  getBaseUrl,
  getSetCookieValues,
  loadEnv,
  request,
} from './_qa_helpers.mjs'

loadEnv()
const prisma = new PrismaClient()

async function run() {
  console.log('🧪 Starting Admin Delete User & Edge-Cases QA Suite...\n')

  const timestamp = Date.now()
  const password = 'Password123!'
  const hashedPassword = await bcrypt.hash(password, 10)

  const adminEmail = `__fs_e2e_del_adm_${timestamp}@flowspace.test`
  const userAEmail = `__fs_e2e_del_a_${timestamp}@flowspace.test`
  const userBEmail = `__fs_e2e_del_b_${timestamp}@flowspace.test`
  const userCEmail = `__fs_e2e_del_c_${timestamp}@flowspace.test`
  const userDEmail = `__fs_e2e_del_d_${timestamp}@flowspace.test`
  const userEEmail = `__fs_e2e_del_e_${timestamp}@flowspace.test`

  const projectIds = []
  const emails = [adminEmail, userAEmail, userBEmail, userCEmail, userDEmail, userEEmail]

  try {
    // 1. Setup Admin, User A (Member + Assignee), User B (Project Owner), User C (Team Member of B)
    console.log('1. Setting up test users and projects in DB...')
    const admin = await prisma.user.create({
      data: {
        username: `__fs_e2e_adm_${timestamp}`.slice(0, 30),
        email: adminEmail,
        password: hashedPassword,
        isVerified: true,
        role: 'ADMIN',
      },
    })

    const userA = await prisma.user.create({
      data: {
        username: `__fs_e2e_usra_${timestamp}`.slice(0, 30),
        email: userAEmail,
        password: hashedPassword,
        isVerified: true,
        role: 'USER',
      },
    })

    const userB = await prisma.user.create({
      data: {
        username: `__fs_e2e_usrb_${timestamp}`.slice(0, 30),
        email: userBEmail,
        password: hashedPassword,
        isVerified: true,
        role: 'USER',
      },
    })

    const userC = await prisma.user.create({
      data: {
        username: `__fs_e2e_usrc_${timestamp}`.slice(0, 30),
        email: userCEmail,
        password: hashedPassword,
        isVerified: true,
        role: 'USER',
      },
    })

    const genCode = () =>
      `E2E${Math.random().toString(36).substring(2, 7).toUpperCase()}`.slice(0, 10)

    const project1 = await prisma.project.create({
      data: {
        name: `__fs_e2e_AdmBoard_${timestamp}`.slice(0, 50),
        ownerId: admin.id,
        inviteCode: genCode(),
        members: {
          create: [{ userId: admin.id }, { userId: userA.id }],
        },
        columns: {
          create: [{ title: 'To Do', position: 0 }],
        },
      },
      include: { columns: true },
    })
    projectIds.push(project1.id)

    const task1 = await prisma.task.create({
      data: {
        title: 'Task Assigned to User A',
        projectId: project1.id,
        columnId: project1.columns[0].id,
        assigneeId: userA.id,
      },
    })

    const project2 = await prisma.project.create({
      data: {
        name: `__fs_e2e_TeamB_${timestamp}`.slice(0, 50),
        ownerId: userB.id,
        inviteCode: genCode(),
        members: {
          create: [
            { userId: userB.id, joinedAt: new Date(Date.now() - 10000) },
            { userId: userC.id, joinedAt: new Date(Date.now() - 5000) },
          ],
        },
        columns: {
          create: [{ title: 'In Progress', position: 0 }],
        },
      },
      include: { columns: true },
    })
    projectIds.push(project2.id)

    const project3 = await prisma.project.create({
      data: {
        name: `__fs_e2e_SoloB_${timestamp}`.slice(0, 50),
        ownerId: userB.id,
        inviteCode: genCode(),
        members: {
          create: [{ userId: userB.id }],
        },
      },
    })
    projectIds.push(project3.id)

    console.log('✅ Test fixture created successfully.\n')

    // Login as Super Admin
    const adminJar = new CookieJar()
    const adminLogin = await request(
      '/api/auth/login',
      {
        method: 'POST',
        body: { email: adminEmail, password },
      },
      adminJar
    )
    assert.strictEqual(adminLogin.status, 200, 'Admin login failed')
    console.log('2. Logged in as Admin:', admin.username)

    // 2. Test Anti-Self-Delete Guard
    console.log('3. Testing Anti-Self-Delete Guard (Admin trying to delete own account)...')
    const selfDelRes = await request(
      `/api/admin/users/delete?userId=${admin.id}`,
      { method: 'DELETE' },
      adminJar
    )
    assert.strictEqual(
      selfDelRes.status,
      400,
      `Expected 400 for self-delete, got ${selfDelRes.status}: ${JSON.stringify(selfDelRes.data)}`
    )
    console.log('✅ Anti-Self-Delete Guard passed! (Blocked with 400: ' + selfDelRes.data.message + ')')

    // 3. Test Deleting User A (Member & Assignee)
    console.log('4. Testing Deletion of User A (Member of Board 1 with assigned task)...')
    const delUserARes = await request(
      `/api/admin/users/delete?userId=${userA.id}`,
      { method: 'DELETE' },
      adminJar
    )
    assert.strictEqual(delUserARes.status, 200)
    assert.strictEqual(delUserARes.data?.success, true, `Failed to delete User A: ${JSON.stringify(delUserARes.data)}`)
    console.log('✅ User A deleted successfully:', delUserARes.data.message)

    const checkUserA = await prisma.user.findUnique({ where: { id: userA.id } })
    assert(!checkUserA, 'User A still exists in DB')

    const checkTask1 = await prisma.task.findUnique({ where: { id: task1.id } })
    assert(checkTask1 && checkTask1.assigneeId === null, `Task 1 assigneeId expected null, got ${checkTask1?.assigneeId}`)
    console.log('✅ Task 1 was gracefully unassigned (assigneeId: null, task preserved)')

    const checkMemberA = await prisma.projectMember.findFirst({
      where: { projectId: project1.id, userId: userA.id },
    })
    assert(!checkMemberA, 'User A still in ProjectMember table')
    console.log('✅ User A removed from project members')

    // 4. Test Email Re-registration (Clean Slate)
    console.log("5. Testing Email Re-registration with User A's deleted email...")
    const reRegisterRes = await request('/api/auth/register', {
      method: 'POST',
      body: {
        username: `__fs_e2e_newa_${timestamp}`.slice(0, 30),
        email: userAEmail,
        password: 'NewPassword456!',
      },
    })
    assert(
      reRegisterRes.status === 201 || reRegisterRes.status === 200,
      `Failed to re-register deleted email: Status ${reRegisterRes.status}, data: ${JSON.stringify(reRegisterRes.data)}`
    )
    console.log('✅ Successfully re-registered new account with previously deleted email! (Zero collision)')

    // 5. Test Deleting User B (Project Owner with Team Project & Solo Project)
    console.log('6. Testing Deletion of User B (Owner of Team Board 2 & Solo Board 3) with projectHandling: "transfer"...')
    const delUserBRes = await request(
      `/api/admin/users/delete?userId=${userB.id}&projectHandling=transfer`,
      { method: 'DELETE' },
      adminJar
    )
    assert.strictEqual(delUserBRes.status, 200)
    assert.strictEqual(delUserBRes.data?.success, true, `Failed to delete User B: ${JSON.stringify(delUserBRes.data)}`)
    console.log('✅ User B deleted successfully:', delUserBRes.data.message)

    const checkProj2 = await prisma.project.findUnique({ where: { id: project2.id } })
    assert(checkProj2 && checkProj2.ownerId === userC.id, `Project 2 owner expected ${userC.id}, got ${checkProj2?.ownerId}`)
    console.log(`✅ Project 2 ownership successfully transferred to User C (ID: ${userC.id})!`)

    const notifC = await prisma.notification.findFirst({
      where: { userId: userC.id, title: { contains: 'เจ้าของโปรเจกต์' } },
    })
    assert(notifC, 'User C did not receive ownership notification')
    console.log('✅ User C received notification: "' + notifC.title + '"')

    // 6. Test Bulk Deletion (Multiple Users at once)
    console.log('7. Testing Bulk Deletion (Multiple Users at once with userIds array)...')
    const userD = await prisma.user.create({
      data: {
        username: `__fs_e2e_usrd_${timestamp}`.slice(0, 30),
        email: userDEmail,
        password: hashedPassword,
        isVerified: true,
        role: 'USER',
      },
    })
    const userE = await prisma.user.create({
      data: {
        username: `__fs_e2e_usre_${timestamp}`.slice(0, 30),
        email: userEEmail,
        password: hashedPassword,
        isVerified: true,
        role: 'USER',
      },
    })

    const userDJar = new CookieJar()
    const userDLogin = await request(
      '/api/auth/login',
      {
        method: 'POST',
        body: { email: userDEmail, password },
      },
      userDJar
    )
    assert.strictEqual(userDLogin.status, 200, 'User D login failed')

    const bulkDelRes = await request(
      '/api/admin/users/delete',
      {
        method: 'DELETE',
        body: {
          userIds: [userD.id, userE.id, admin.id],
          projectHandling: 'transfer',
        },
      },
      adminJar
    )
    assert.strictEqual(bulkDelRes.status, 200)
    assert.strictEqual(bulkDelRes.data?.success, true, `Bulk deletion failed: ${JSON.stringify(bulkDelRes.data)}`)
    console.log(`✅ Bulk deletion succeeded: ${bulkDelRes.data.message} (Deleted count: ${bulkDelRes.data.deletedCount})`)

    // Verify SSR /login with User D's stale auth_token cookie renders login.vue cleanly and clears auth_token
    const ssrLoginRes = await fetch(`${getBaseUrl()}/login`, {
      headers: { Cookie: userDJar.toHeader() },
      redirect: 'manual',
    })
    const ssrLoginHtml = await ssrLoginRes.text()
    assert.strictEqual(
      ssrLoginRes.status,
      200,
      `Expected /login SSR status 200 for deleted user cookie, got ${ssrLoginRes.status}`
    )
    assert(
      ssrLoginHtml.includes('เข้าสู่ระบบ') && ssrLoginHtml.includes('FlowSpace'),
      'Expected /login SSR HTML to contain "เข้าสู่ระบบ" and "FlowSpace"'
    )
    const clearedCookies = getSetCookieValues(ssrLoginRes.headers).join('; ')
    assert(
      /auth_token=;/i.test(clearedCookies) || /max-age=0/i.test(clearedCookies),
      `Expected /login SSR to clear stale auth_token cookie, got: ${clearedCookies}`
    )
    console.log('✅ SSR /login with deleted user cookie rendered cleanly and cleared stale auth_token!')

    const checkD = await prisma.user.findUnique({ where: { id: userD.id } })
    const checkE = await prisma.user.findUnique({ where: { id: userE.id } })
    assert(!checkD && !checkE, 'User D or User E still exists in DB after bulk delete')

    const checkAdmin = await prisma.user.findUnique({ where: { id: admin.id } })
    assert(checkAdmin, 'Admin was erroneously deleted during bulk delete!')
    console.log('✅ Admin remained safe and untouched during bulk deletion!')

    const reRegisterD = await request('/api/auth/register', {
      method: 'POST',
      body: {
        username: `__fs_e2e_newd_${timestamp}`.slice(0, 30),
        email: userDEmail,
        password: 'NewPassword789!',
      },
    })
    assert(
      reRegisterD.status === 201 || reRegisterD.status === 200,
      `Failed to re-register bulk deleted user D email: ${JSON.stringify(reRegisterD.data)}`
    )
    console.log('✅ Bulk deleted email re-registered successfully with zero conflict!')

    console.log('\n🎉 ALL ADMIN DELETE USER & EDGE-CASE QA TESTS PASSED 100%! 🎉\n')
  } catch (err) {
    console.error('\n❌ QA Test Failed:', err)
    process.exitCode = 1
  } finally {
    await cleanupQaEntities(prisma, { projectIds, emails })
    await prisma.$disconnect()
  }
}

run()
