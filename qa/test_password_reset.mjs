// qa/test_password_reset.mjs
import assert from 'node:assert'
import { PrismaClient } from '@prisma/client'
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
  console.log('🧪 Starting Password Reset Flow Automated QA Test...')

  const ts = Date.now()
  const testEmail = `__fs_e2e_pw_reset_${ts}@flowspace.test`
  const ghostEmail = `__fs_e2e_ghost_${ts}@flowspace.test`
  const username = `__fs_e2e_pw_${ts}`.slice(0, 30)
  const initialPassword = 'initialPass123'
  const newPassword = 'newSecretPass456'
  const jar = new CookieJar()

  try {
    // Step 1: Register test user
    console.log(`\n1. Registering test user: ${testEmail}`)
    const regRes = await request('/api/auth/register', {
      method: 'POST',
      body: {
        email: testEmail,
        username,
        password: initialPassword,
      },
    })
    assert.strictEqual(regRes.status, 200, `Registration failed: ${JSON.stringify(regRes.data)}`)
    assert.strictEqual(regRes.data?.success, true, 'Registration success must be true')
    console.log('✅ User registered successfully')

    // Step 2: Verify email + assert PII-free redirect (Dual-Mode SMTP / Local Fallback)
    console.log('\n2. Verifying email and checking PII-free redirect...')
    let verifyPath = ''
    if (regRes.data.verifyUrl) {
      const parsed = new URL(regRes.data.verifyUrl)
      verifyPath = `${parsed.pathname}${parsed.search}`
    } else {
      assert.strictEqual(
        regRes.data.verifyUrl,
        undefined,
        'verifyUrl must be undefined when SMTP is active'
      )
      const createdUser = await prisma.user.findUnique({ where: { email: testEmail } })
      assert(createdUser, 'Registered user must exist in DB')
      const verifyToken = jwt.sign({ email: testEmail }, resolveJwtSecret(), { expiresIn: '15m' })
      verifyPath = `/api/auth/verify-email?token=${encodeURIComponent(verifyToken)}`
    }

    const verifyEmailRes = await request(
      verifyPath,
      { method: 'GET', redirect: 'manual' },
      jar
    )
    assert.strictEqual(
      verifyEmailRes.status,
      302,
      `Expected 302 redirect from verify-email, got ${verifyEmailRes.status}`
    )
    const location = verifyEmailRes.headers.get('location') || ''
    assert(
      location.startsWith('/verify-email?status=success'),
      `Expected /verify-email?status=success location, got: ${location}`
    )
    assert(!location.includes('user='), `PII leak detected in verify-email redirect: ${location}`)

    const setCookies = getSetCookieValues(verifyEmailRes.headers).join('; ')
    assert(setCookies.includes('auth_token='), 'auth_token cookie must be set on verification')
    assert(/httponly/i.test(setCookies), 'auth_token cookie must be HttpOnly')
    console.log('✅ Email verified with clean 302 redirect (no user= PII) & HttpOnly auth_token')

    // Step 2b: Negative Zod check for invalid email on forgot-password
    console.log('\n2b. Negative check: Zod invalid email on forgot-password...')
    const invalidEmailRes = await request('/api/auth/forgot-password', {
      method: 'POST',
      body: { email: 'not-an-email' },
    })
    assert.strictEqual(
      invalidEmailRes.status,
      400,
      `Expected 400 for invalid email, got ${invalidEmailRes.status}`
    )
    console.log('✅ Invalid email rejected with HTTP 400')

    // Step 2c: Anti-enumeration check on non-existent email
    console.log('\n2c. Testing anti-enumeration on non-existent email...')
    const anonRes = await request('/api/auth/forgot-password', {
      method: 'POST',
      body: { email: ghostEmail },
    })
    assert.strictEqual(anonRes.status, 200, `Expected 200 for anti-enumeration, got ${anonRes.status}`)
    assert.strictEqual(anonRes.data?.success, true, 'Anti-enumeration response must return success: true')
    console.log('✅ Anti-enumeration check passed (returns 200 success without leaking existence)')

    // Step 3: Request forgot-password (Dual-Mode SMTP / Local Fallback)
    console.log('\n3. Requesting forgot password for test user...')
    const forgotRes = await request('/api/auth/forgot-password', {
      method: 'POST',
      body: { email: testEmail },
    })
    assert.strictEqual(
      forgotRes.status,
      200,
      `Forgot password failed: ${JSON.stringify(forgotRes.data)}`
    )
    assert.strictEqual(forgotRes.data?.success, true, 'Forgot password must return success: true')

    let token = ''
    if (forgotRes.data.resetUrl) {
      token = new URL(forgotRes.data.resetUrl).searchParams.get('token') || ''
      console.log('✅ Forgot password link returned (no-SMTP local fallback):', forgotRes.data.resetUrl)
    } else {
      assert.strictEqual(
        forgotRes.data.resetUrl,
        undefined,
        'resetUrl must be undefined when SMTP is active (1e33666 security guard)'
      )
      const dbUser = await prisma.user.findUnique({ where: { email: testEmail } })
      assert(dbUser, 'User must exist in DB for reset token minting')
      token = jwt.sign(
        {
          id: dbUser.id,
          email: dbUser.email,
          type: 'password_reset',
          pv: dbUser.password.slice(0, 10),
        },
        resolveJwtSecret(),
        { expiresIn: '15m' }
      )
      console.log('✅ SMTP active mode verified (resetUrl omitted) & reset token minted via Prisma')
    }
    assert(token, 'Reset token must be non-empty')

    // Step 4: Verify reset token
    console.log('\n4. Verifying reset token via GET /api/auth/verify-reset-token...')
    const verifyRes = await request(`/api/auth/verify-reset-token?token=${encodeURIComponent(token)}`)
    assert.strictEqual(verifyRes.status, 200, `Verify reset token failed: ${JSON.stringify(verifyRes.data)}`)
    assert.strictEqual(verifyRes.data?.valid, true, 'Reset token must be valid')
    assert.strictEqual(verifyRes.data?.email, testEmail, 'Verified email must match testEmail')
    console.log('✅ Token validated successfully for email:', verifyRes.data.email)

    // Step 5: Boundary check - password too short (< 6 chars)
    console.log('\n5. Boundary test: reset password with < 6 chars...')
    const shortRes = await request('/api/auth/reset-password', {
      method: 'POST',
      body: { token, newPassword: '123' },
    })
    assert.strictEqual(shortRes.status, 400, `Expected 400 for short password, got ${shortRes.status}`)
    console.log('✅ Boundary check passed: short password rejected with 400')

    // Step 6: Reset password with valid new password
    console.log('\n6. Resetting password with valid new password...')
    const resetSuccessRes = await request('/api/auth/reset-password', {
      method: 'POST',
      body: { token, newPassword },
    })
    assert.strictEqual(
      resetSuccessRes.status,
      200,
      `Reset password failed: ${JSON.stringify(resetSuccessRes.data)}`
    )
    assert.strictEqual(resetSuccessRes.data?.success, true, 'Reset password must succeed')
    console.log('✅ Password successfully reset:', resetSuccessRes.data.message)

    // Step 7: Anti-Replay test
    console.log('\n7. Anti-Replay check: trying to reuse the spent token...')
    const replayRes = await request('/api/auth/reset-password', {
      method: 'POST',
      body: { token, newPassword: 'anotherPass789' },
    })
    assert.strictEqual(replayRes.status, 400, `Anti-replay failed: expected 400, got ${replayRes.status}`)
    console.log('✅ Anti-replay check passed: spent token rejected with 400')

    // Step 8: Verify old password fails login
    console.log('\n8. Verifying login with OLD password fails...')
    const oldLoginRes = await request('/api/auth/login', {
      method: 'POST',
      body: { email: testEmail, password: initialPassword },
    })
    assert.strictEqual(
      oldLoginRes.status,
      401,
      `Old password login should fail with 401, got ${oldLoginRes.status}`
    )
    console.log('✅ Old password rejected with 401 Unauthorized')

    // Step 9: Verify NEW password succeeds login
    console.log('\n9. Verifying login with NEW password succeeds...')
    const newLoginRes = await request('/api/auth/login', {
      method: 'POST',
      body: { email: testEmail, password: newPassword },
    })
    assert.strictEqual(
      newLoginRes.status,
      200,
      `New password login failed: ${JSON.stringify(newLoginRes.data)}`
    )
    assert(newLoginRes.data?.user, 'New password login must return user object')
    console.log('✅ New password login SUCCEEDED! User:', newLoginRes.data.user.username)

    console.log('\n🎉 ALL PASSWORD RESET & VERIFY-EMAIL CHECKS PASSED 100%! 🎉\n')
  } catch (err) {
    console.error('❌ Test failed:', err)
    process.exitCode = 1
  } finally {
    await cleanupQaEntities(prisma, { emails: [testEmail] })
    await prisma.$disconnect()
  }
}

run()
