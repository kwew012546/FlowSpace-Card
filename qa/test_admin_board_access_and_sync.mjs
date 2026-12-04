// qa/test_admin_board_access_and_sync.mjs
import assert from 'node:assert'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import {
  cleanupQaEntities,
  CookieJar,
  getSetCookieValues,
  loadEnv,
  request,
  resolveJwtSecret,
} from './_qa_helpers.mjs'

loadEnv()
const prisma = new PrismaClient()

async function run() {
  console.log('🧪 Starting Board Access & Real-Time Sync QA Test...\n')

  const timestamp = Date.now()
  const ownerEmail = `__fs_e2e_adm_owner_${timestamp}@flowspace.test`
  const adminEmail = `__fs_e2e_adm_super_${timestamp}@flowspace.test`
  const password = 'Password123!'
  const hashedPassword = await bcrypt.hash(password, 10)

  const ownerJar = new CookieJar()
  const adminJar = new CookieJar()
  const projectIds = []

  try {
    // 1. Create owner and admin directly in DB (bypass rate limit)
    console.log('1. Creating board owner and admin in DB...')
    await prisma.user.create({
      data: {
        username: `__fs_e2e_own_${timestamp}`.slice(0, 30),
        email: ownerEmail,
        password: hashedPassword,
        isVerified: true,
      },
    })
    await prisma.user.create({
      data: {
        username: `__fs_e2e_adm_${timestamp}`.slice(0, 30),
        email: adminEmail,
        password: hashedPassword,
        isVerified: true,
        role: 'ADMIN',
      },
    })

    // 2. Login owner and create project
    console.log('2. Owner logs in and creates a project...')
    const ownerLogin = await request(
      '/api/auth/login',
      {
        method: 'POST',
        body: { email: ownerEmail, password },
      },
      ownerJar
    )
    assert.strictEqual(ownerLogin.status, 200, 'Owner login failed')

    const createProjRes = await request(
      '/api/projects/create',
      {
        method: 'POST',
        body: {
          name: `__fs_e2e_Board_${timestamp}`.slice(0, 50),
          description: 'Original Description',
        },
      },
      ownerJar
    )
    assert(createProjRes.data?.project, `Failed to create project: ${JSON.stringify(createProjRes.data)}`)
    const projectId = createProjRes.data.project.id
    projectIds.push(projectId)
    console.log(`✅ Project created with ID ${projectId}: "${createProjRes.data.project.name}"`)

    // 3. Admin logs in
    console.log('3. Super Admin logs in...')
    const adminLogin = await request(
      '/api/auth/login',
      {
        method: 'POST',
        body: { email: adminEmail, password },
      },
      adminJar
    )
    assert.strictEqual(adminLogin.status, 200, 'Admin login failed')
    assert.strictEqual(adminLogin.data.user?.role, 'ADMIN', 'Admin user does not have ADMIN role')
    console.log('✅ Admin logged in successfully with role ADMIN')

    // 3.5 Test Stale Token Auto-Repair & Live DB Fallback
    console.log('3.5 Testing Stale Cookie Auto-Repair (User promoted to ADMIN after cookie was issued)...')
    const staleToken = jwt.sign(
      {
        id: adminLogin.data.user.id,
        email: adminEmail,
        username: adminLogin.data.user.username,
        role: 'USER',
      },
      resolveJwtSecret(),
      { expiresIn: '1h' }
    )
    const staleJar = new CookieJar()
    staleJar.set(`auth_token=${staleToken}`)

    const staleTasksRes = await request(`/api/tasks?projectId=${projectId}`, { method: 'GET' }, staleJar)
    assert.strictEqual(staleTasksRes.status, 200, `Stale token failed on tasks access: ${staleTasksRes.status}`)
    assert.strictEqual(staleTasksRes.data?.success, true)
    console.log('✅ Stale token was dynamically recognized as ADMIN via DB check without 403!')

    const meRes = await request('/api/auth/me', { method: 'GET' }, staleJar)
    assert.strictEqual(meRes.status, 200)
    assert.strictEqual(meRes.data?.user?.role, 'ADMIN', 'me endpoint failed to return ADMIN role with stale token')
    const refreshedCookies = getSetCookieValues(meRes.headers)
    assert(refreshedCookies.length > 0, 'me endpoint did not auto-refresh stale cookie')
    console.log('✅ /api/auth/me successfully auto-refreshed stale cookie with ADMIN role!')

    // 4. Admin accesses the owner's board (must NOT return 403)
    console.log("4. Admin opens owner's board directly (Inspecting without membership)...")
    const tasksRes = await request(`/api/tasks?projectId=${projectId}`, { method: 'GET' }, adminJar)
    assert.strictEqual(
      tasksRes.status,
      200,
      `Admin failed to open board tasks: Status ${tasksRes.status}, data: ${JSON.stringify(tasksRes.data)}`
    )
    assert.strictEqual(tasksRes.data.success, true)
    console.log(`✅ Tasks API returned 200! Project Name: "${tasksRes.data.projectName}"`)

    const colsRes = await request(`/api/columns?projectId=${projectId}`, { method: 'GET' }, adminJar)
    assert.strictEqual(colsRes.status, 200, `Admin failed to fetch columns: Status ${colsRes.status}`)
    assert.strictEqual(colsRes.data.success, true)
    console.log(`✅ Columns API returned 200! (${colsRes.data.data.length} columns)`)

    const labelsRes = await request(`/api/projects/labels?projectId=${projectId}`, { method: 'GET' }, adminJar)
    assert.strictEqual(labelsRes.status, 200, `Admin failed to fetch labels: Status ${labelsRes.status}`)
    assert.strictEqual(labelsRes.data.success, true)
    console.log('✅ Labels API returned 200!')

    // 5. Admin updates project name (without description) and preserves Original Description
    console.log('5. Admin renames the project without sending description...')
    const renamedName = `__fs_e2e_Renamed_${timestamp}`.slice(0, 50)
    const renameRes = await request(
      '/api/projects/update',
      {
        method: 'PUT',
        body: {
          id: projectId,
          name: renamedName,
        },
      },
      adminJar
    )
    assert.strictEqual(
      renameRes.status,
      200,
      `Failed to rename project: ${JSON.stringify(renameRes.data)}`
    )
    assert.strictEqual(renameRes.data.success, true)
    assert.strictEqual(
      renameRes.data.project.description,
      'Original Description',
      'Project description must be preserved when omitted from PUT /api/projects/update'
    )
    console.log(`✅ Project successfully renamed to "${renameRes.data.project.name}" with description preserved!`)

    // 6. Verify name update in Admin projects API
    console.log('6. Verifying project name in Admin Workspaces API...')
    const adminProjectsRes = await request(
      `/api/admin/projects?q=${encodeURIComponent(renameRes.data.project.name)}`,
      { method: 'GET' },
      adminJar
    )
    assert(
      adminProjectsRes.data.projects.some(
        p => p.id === projectId && p.name === renamedName
      ),
      'Project name not updated in admin projects list'
    )
    console.log('✅ Project name updated in Admin Workspaces list!')

    // 7. Admin deletes the project
    console.log('7. Admin deletes the project...')
    const deleteRes = await request(
      `/api/projects/delete?projectId=${projectId}`,
      { method: 'DELETE' },
      adminJar
    )
    assert.strictEqual(deleteRes.status, 200, `Failed to delete project: ${JSON.stringify(deleteRes.data)}`)
    assert.strictEqual(deleteRes.data.success, true)
    console.log(`✅ Project deleted: ${deleteRes.data.message}`)

    // 8. Verify fetching tasks on deleted board returns 404
    console.log('8. Verifying deleted board returns 404 on access...')
    const deletedTasksRes = await request(`/api/tasks?projectId=${projectId}`, { method: 'GET' }, adminJar)
    assert.strictEqual(
      deletedTasksRes.status,
      404,
      `Expected 404 for deleted board, got ${deletedTasksRes.status}`
    )
    console.log('✅ Deleted project correctly returned 404 (triggers graceful frontend redirect)')

    // 9. Verify project is removed from Admin workspaces list
    console.log('9. Verifying project is absent in Admin Workspaces list...')
    const adminProjectsAfterDelete = await request(
      `/api/admin/projects?q=${encodeURIComponent(renameRes.data.project.name)}`,
      { method: 'GET' },
      adminJar
    )
    assert(
      !adminProjectsAfterDelete.data.projects.some(p => p.id === projectId),
      'Project still present in admin projects list after deletion'
    )
    console.log('✅ Project is completely removed from Workspaces list!')

    console.log('\n🎉 ALL BOARD ACCESS & SYNC QA CHECKS PASSED 100%! 🎉\n')
  } catch (err) {
    console.error('\n❌ QA Test Failed:', err)
    process.exitCode = 1
  } finally {
    await cleanupQaEntities(prisma, { projectIds, emails: [ownerEmail, adminEmail] })
    await prisma.$disconnect()
  }
}

run()
