// qa/test_admin_portal.mjs
import assert from 'node:assert'
import { execSync } from 'node:child_process'
import { PrismaClient } from '@prisma/client'
import {
  buildSafeUsername,
  cleanupQaEntities,
  CookieJar,
  loadEnv,
  request,
} from './_qa_helpers.mjs'

loadEnv()
const prisma = new PrismaClient()

async function run() {
  console.log('🛡️ Starting FlowSpace Admin Portal Automated QA Test...')

  const ts = Date.now()
  const adminEmail = `__fs_e2e_adm_portal_${ts}@flowspace.test`
  const targetEmail = `__fs_e2e_adm_target_${ts}@flowspace.test`
  const adminUsername = buildSafeUsername('__fs_e2e_ap', 'adm')
  const targetUsername = buildSafeUsername('__fs_e2e_ap', 'tgt')
  const password = 'TestPassword123'

  const nonAdminJar = new CookieJar()
  const adminJar = new CookieJar()

  try {
    // Step 1: Register admin candidate and target user
    console.log('\n1. Registering admin candidate and target user...')
    const regAdmin = await request('/api/auth/register', {
      method: 'POST',
      body: { email: adminEmail, username: adminUsername, password },
    })
    assert.strictEqual(regAdmin.status, 200, `Registration failed for ${adminEmail}: ${JSON.stringify(regAdmin.data)}`)

    const regTarget = await request('/api/auth/register', {
      method: 'POST',
      body: { email: targetEmail, username: targetUsername, password },
    })
    assert.strictEqual(regTarget.status, 200, `Registration failed for ${targetEmail}: ${JSON.stringify(regTarget.data)}`)

    // ยืนยันอีเมลของ adminEmail ใน DB เพื่อให้ล็อกอินทดสอบ Normal User ได้
    await prisma.user.update({
      where: { email: adminEmail },
      data: { isVerified: true },
    })
    // ปล่อย targetEmail ให้ isVerified: false ไว้ เพื่อทดสอบ Manual Admin Verify
    console.log('✅ Users registered (adminCandidate isVerified: true, targetUser isVerified: false)')

    // Step 2: Login as normal user and attempt to access /api/admin/stats (Expect 403)
    console.log('\n2. Testing Access Control Guard: Non-admin accessing /api/admin/stats...')
    const nonAdminLoginRes = await request(
      '/api/auth/login',
      {
        method: 'POST',
        body: { email: adminEmail, password },
      },
      nonAdminJar
    )
    assert.strictEqual(nonAdminLoginRes.status, 200, 'Non-admin login failed')

    const forbiddenRes = await request('/api/admin/stats', { method: 'GET' }, nonAdminJar)
    assert.strictEqual(
      forbiddenRes.status,
      403,
      `Expected 403 Forbidden for non-admin, got: ${forbiddenRes.status}`
    )
    console.log('✅ Access Control Guard passed: Non-admin blocked with 403')

    // Step 3: Promote candidate to ADMIN via CLI script
    console.log('\n3. Promoting candidate to ADMIN via CLI script...')
    const promoteOut = execSync(`node scripts/promote-admin.mjs ${adminEmail}`).toString()
    console.log('Script output:\n' + promoteOut.trim())
    assert(promoteOut.includes('ADMIN'), 'Promote script did not succeed')
    console.log('✅ CLI promotion script executed successfully')

    // Step 4: Login as newly promoted ADMIN
    console.log('\n4. Logging in as newly promoted ADMIN...')
    const adminLoginRes = await request(
      '/api/auth/login',
      {
        method: 'POST',
        body: { email: adminEmail, password },
      },
      adminJar
    )
    assert.strictEqual(adminLoginRes.status, 200, 'Admin login failed')
    assert.strictEqual(
      adminLoginRes.data?.user?.role,
      'ADMIN',
      `Expected role ADMIN in login response, got: ${adminLoginRes.data?.user?.role}`
    )
    const adminId = adminLoginRes.data.user.id
    console.log('✅ Logged in as ADMIN, user ID:', adminId)

    // Step 5: Test GET /api/admin/stats
    console.log('\n5. Testing GET /api/admin/stats...')
    const statsRes = await request('/api/admin/stats', { method: 'GET' }, adminJar)
    assert.strictEqual(statsRes.status, 200, `Stats API failed: ${JSON.stringify(statsRes.data)}`)
    assert(
      statsRes.data?.success && typeof statsRes.data?.stats?.totalUsers === 'number',
      `Stats API payload invalid: ${JSON.stringify(statsRes.data)}`
    )
    console.log(
      `✅ Stats fetched: ${statsRes.data.stats.totalUsers} users, ${statsRes.data.stats.totalProjects} projects, ${statsRes.data.stats.verificationRate}% verified`
    )

    // Step 6: Test GET /api/admin/users
    console.log('\n6. Testing GET /api/admin/users...')
    const usersRes = await request(
      `/api/admin/users?q=${encodeURIComponent(targetEmail)}`,
      { method: 'GET' },
      adminJar
    )
    assert.strictEqual(usersRes.status, 200)
    assert(
      usersRes.data?.success && Array.isArray(usersRes.data.users) && usersRes.data.users.length > 0,
      `Users API search failed: ${JSON.stringify(usersRes.data)}`
    )
    const targetUser = usersRes.data.users[0]
    console.log(`✅ Target user found: ID ${targetUser.id}, email: ${targetUser.email}, isVerified: ${targetUser.isVerified}`)

    // Step 7: Test manual email verify override
    console.log('\n7. Testing manual email verify override on target user...')
    const verifyRes = await request(
      '/api/admin/users/verify',
      {
        method: 'POST',
        body: { userId: targetUser.id },
      },
      adminJar
    )
    assert.strictEqual(verifyRes.status, 200)
    assert.strictEqual(
      verifyRes.data?.user?.isVerified,
      true,
      `Manual verify failed: ${JSON.stringify(verifyRes.data)}`
    )
    console.log('✅ Manual verify passed:', verifyRes.data.message)

    // Step 8: Test Anti-Self-Ban Guard
    console.log('\n8. Testing Anti-Self-Ban Guard (Admin banning oneself)...')
    const selfBanRes = await request(
      '/api/admin/users/ban',
      {
        method: 'POST',
        body: { userId: adminId, isBanned: true, banReason: 'self-ban' },
      },
      adminJar
    )
    assert.strictEqual(selfBanRes.status, 400, `Expected 400 for self-ban, got: ${selfBanRes.status}`)
    console.log('✅ Anti-Self-Ban Guard passed: Admin cannot ban oneself (400 rejected)')

    // Step 9: Test Anti-Self-Demote Guard
    console.log('\n9. Testing Anti-Self-Demote Guard (Admin demoting oneself)...')
    const selfDemoteRes = await request(
      '/api/admin/users/role',
      {
        method: 'PUT',
        body: { userId: adminId, role: 'USER' },
      },
      adminJar
    )
    assert.strictEqual(
      selfDemoteRes.status,
      400,
      `Expected 400 for self-demote, got: ${selfDemoteRes.status}`
    )
    console.log('✅ Anti-Self-Demote Guard passed: Admin cannot demote oneself (400 rejected)')

    // Step 10: Test banning target user
    console.log('\n10. Testing banning target user...')
    const banRes = await request(
      '/api/admin/users/ban',
      {
        method: 'POST',
        body: { userId: targetUser.id, isBanned: true, banReason: 'สแปมข้อความในระบบ' },
      },
      adminJar
    )
    assert.strictEqual(banRes.status, 200)
    assert.strictEqual(banRes.data?.user?.isBanned, true, `Ban failed: ${JSON.stringify(banRes.data)}`)
    console.log('✅ Target user banned successfully')

    // Step 11: Verify banned user cannot login
    console.log('\n11. Verifying banned user login is blocked (403)...')
    const bannedLoginRes = await request('/api/auth/login', {
      method: 'POST',
      body: { email: targetEmail, password },
    })
    assert.strictEqual(bannedLoginRes.status, 403, `Expected 403 for banned user, got ${bannedLoginRes.status}`)
    assert(
      bannedLoginRes.data?.message?.includes('ถูกระงับการใช้งาน'),
      `Banned login was not blocked properly: ${JSON.stringify(bannedLoginRes.data)}`
    )
    console.log('✅ Banned user login blocked with 403 Forbidden and reason displayed')

    // Step 12: Unban target user
    console.log('\n12. Unbanning target user...')
    const unbanRes = await request(
      '/api/admin/users/ban',
      {
        method: 'POST',
        body: { userId: targetUser.id, isBanned: false },
      },
      adminJar
    )
    assert.strictEqual(unbanRes.status, 200)
    assert.strictEqual(unbanRes.data?.user?.isBanned, false, `Unban failed: ${JSON.stringify(unbanRes.data)}`)
    console.log('✅ Target user unbanned successfully')

    // Step 13: Admin resets target user password
    console.log('\n13. Admin resetting target user password...')
    const resetRes = await request(
      '/api/admin/users/reset-password',
      {
        method: 'POST',
        body: { userId: targetUser.id },
      },
      adminJar
    )
    assert.strictEqual(resetRes.status, 200)
    assert(
      resetRes.data?.temporaryPassword,
      `Admin reset password failed: ${JSON.stringify(resetRes.data)}`
    )
    const tempPassword = resetRes.data.temporaryPassword
    console.log('✅ Temporary password generated by Admin:', tempPassword)

    // Step 14: Target user logs in with temporary password
    console.log('\n14. Target user logging in with temporary password...')
    const tempLoginRes = await request('/api/auth/login', {
      method: 'POST',
      body: { email: targetEmail, password: tempPassword },
    })
    assert.strictEqual(tempLoginRes.status, 200)
    assert(tempLoginRes.data?.user, `Login with temporary password failed: ${JSON.stringify(tempLoginRes.data)}`)
    console.log('✅ Target user successfully logged in with temporary password!')

    // Step 15: Admin lists workspaces/projects
    console.log('\n15. Testing GET /api/admin/projects...')
    const projectsRes = await request('/api/admin/projects', { method: 'GET' }, adminJar)
    assert.strictEqual(projectsRes.status, 200)
    assert(
      projectsRes.data?.success && typeof projectsRes.data?.pagination?.total === 'number',
      `Admin projects list failed: ${JSON.stringify(projectsRes.data)}`
    )
    console.log(`✅ Admin projects list verified: ${projectsRes.data.pagination.total} total workspaces found`)

    console.log('\n🎉 ALL 15 ADMIN PORTAL CHECKS PASSED 100%! 🎉\n')
  } catch (err) {
    console.error('❌ Admin Portal QA Test failed:', err)
    process.exitCode = 1
  } finally {
    await cleanupQaEntities(prisma, { emails: [adminEmail, targetEmail] })
    await prisma.$disconnect()
  }
}

run()
