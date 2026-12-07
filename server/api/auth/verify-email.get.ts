import jwt from 'jsonwebtoken'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const token = query.token as string

  if (!token) {
    return sendRedirect(event, '/verify-email?status=error&message=token_missing')
  }

  try {
    // 1. ตรวจสอบความถูกต้องของ JWT Token และป้องกัน Token Type Confusion
    const decoded = jwt.verify(token, JWT_SECRET) as { email?: string; type?: string }
    if (decoded.type && decoded.type !== 'email_verification') {
      return sendRedirect(event, '/verify-email?status=error&message=invalid_payload')
    }

    const email = decoded.email ? String(decoded.email).trim().toLowerCase() : ''

    if (!email) {
      return sendRedirect(event, '/verify-email?status=error&message=invalid_payload')
    }

    // 2. ตรวจสอบว่าผู้ใช้งานมีอยู่จริงและไม่ถูกระงับบัญชี
    const user = await prisma.user.findUnique({
      where: { email }
    })

    if (!user) {
      return sendRedirect(event, '/verify-email?status=error&message=user_not_found')
    }

    if (user.isBanned) {
      return sendRedirect(event, '/verify-email?status=error&message=account_banned')
    }

    // 3. ปรับปรุงฐานข้อมูลสถานะการยืนยัน
    await prisma.user.update({
      where: { email },
      data: { isVerified: true }
    })

    // ออก JWT Session Cookie ให้กับเบราว์เซอร์ที่คลิกยืนยันตัวตน
    const sessionToken = jwt.sign(
      { id: user.id, email: user.email, username: user.username, role: user.role, type: 'session' },
      JWT_SECRET,
      { expiresIn: '7d' }
    )

    setCookie(event, 'auth_token', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7 // 7 วัน
    })

    // 4. เปลี่ยนเส้นทางไปยังหน้ายืนยันความสำเร็จฝั่งหน้าบ้าน (ไม่แนบ PII ผ่าน URL)
    return sendRedirect(event, '/verify-email?status=success')

  } catch (error: any) {
    console.error('Verify Email Error:', error)
    const errMessage = error.name === 'TokenExpiredError' ? 'expired' : 'invalid'
    let emailParam = ''
    try {
      const decodedPayload = jwt.decode(token) as { email?: string }
      if (decodedPayload?.email) {
        emailParam = `&email=${encodeURIComponent(decodedPayload.email)}`
      }
    } catch (e) {}
    return sendRedirect(event, `/verify-email?status=error&message=${errMessage}${emailParam}`)
  }
})
