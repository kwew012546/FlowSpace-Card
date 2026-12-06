import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { z } from 'zod'

const registerSchema = z.object({
  username: z.string().trim().min(2, 'ชื่อผู้ใช้งานต้องมีความยาวอย่างน้อย 2 ตัวอักษร').max(50, 'ชื่อผู้ใช้งานต้องยาวไม่เกิน 50 ตัวอักษร'),
  email: z.string().trim().toLowerCase().email('ไม่พบอีเมลนี้ กรุณาตรวจสอบ'),
  password: z.string().min(6, 'รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร').max(128, 'รหัสผ่านยาวเกินกำหนด'),
  replaceCheckToken: z.string().max(1000).optional()
})

export default defineEventHandler(async (event) => {
  const body = await readBody(event)

  // 1. ตรวจจับ Honeypot สกัดบอทอัตโนมัติ
  verifyHoneypot(body)

  // 2. ป้องกัน Multi-IP Mass Bot Registration (จำกัดสูงสุด 20 บัญชี/นาที รวมทั้งระบบ)
  await checkGlobalRegisterLimit()

  // 3. Strict Validation: ตรวจรูปแบบอีเมล ชื่อผู้ใช้ และรหัสผ่านด้วย Zod
  const parseResult = registerSchema.safeParse(body)
  if (!parseResult.success) {
    throw createError({
      statusCode: 400,
      message: parseResult.error.issues?.[0]?.message || 'กรุณากรอกข้อมูลให้ครบถ้วนและถูกต้อง'
    })
  }

  const { username, email, password, replaceCheckToken } = parseResult.data

  // 3.5 ตรวจสอบว่าโดเมนอีเมลมีอยู่จริง (DNS MX Fail-Open) ป้องกันเคสพิมพ์โดเมนผิด เช่น @gmial.com
  const domainExists = await verifyEmailDomainExists(email)
  if (!domainExists) {
    throw createError({
      statusCode: 400,
      message: 'ไม่พบอีเมลนี้ กรุณาตรวจสอบ'
    })
  }

  try {
    // 2. ตรวจสอบว่าอีเมลนี้เคยสมัครไปหรือยัง
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    // ตรวจสอบว่าผู้ใช้กำลังกลับมาจากหน้ารอยืนยันเพื่อแก้ไขอีเมลที่พิมพ์ผิดหรือไม่
    let replaceableUnverifiedUserId: number | null = null
    if (replaceCheckToken) {
      try {
        const decoded = jwt.verify(replaceCheckToken, JWT_SECRET) as { id?: number; email?: string; type?: string }
        if (decoded?.type === 'email_verification_poll' && decoded.id && decoded.email && decoded.email !== email) {
          const prevUser = await prisma.user.findUnique({
            where: { id: decoded.id },
            select: { id: true, email: true, isVerified: true }
          })
          if (prevUser && !prevUser.isVerified && prevUser.email === decoded.email) {
            replaceableUnverifiedUserId = prevUser.id
          }
        }
      } catch {
        // โทเคนหมดอายุหรือไม่ถูกต้อง -> ข้ามไปสมัครตามปกติ (Fail-Safe)
      }
    }

    // 3. แฮชรหัสผ่านด้วย bcrypt (ความแรงระดับ 10) ก่อนบันทึก
    const hashedPassword = await bcrypt.hash(password, 10)
    let newUser: { id: number; email: string; username: string }

    if (existingUser) {
      if (existingUser.isVerified) {
        throw createError({
          statusCode: 400,
          message: 'อีเมลนี้ถูกใช้งานไปแล้วในระบบ'
        })
      }
      // หากมีบัญชีเดิมที่พิมพ์เมลผิดค้างอยู่และยังไม่ยืนยัน ให้ลบทิ้งเพื่อไม่ให้เป็นข้อมูลขยะ
      if (replaceableUnverifiedUserId && replaceableUnverifiedUserId !== existingUser.id) {
        await prisma.user.delete({ where: { id: replaceableUnverifiedUserId } }).catch(() => {})
      }
      // หากบัญชีเดิมยังไม่ได้รับการยืนยัน อนุญาตให้อัปเดตข้อมูลและส่งลิงก์ยืนยันตัวตนรอบใหม่
      newUser = await prisma.user.update({
        where: { id: existingUser.id },
        data: {
          username,
          password: hashedPassword
        },
        select: {
          id: true,
          email: true,
          username: true
        }
      })
    } else if (replaceableUnverifiedUserId) {
      // อัปเดตอีเมลที่พิมพ์ผิดทับบัญชีที่ยังไม่ยืนยันเดิมทันที (ไม่ทิ้งบัญชีขยะค้างใน DB)
      newUser = await prisma.user.update({
        where: { id: replaceableUnverifiedUserId },
        data: {
          email,
          username,
          password: hashedPassword
        },
        select: {
          id: true,
          email: true,
          username: true
        }
      })
    } else {
      // 4. บันทึกลงฐานข้อมูล PostgreSQL สำหรับผู้ใช้ใหม่
      newUser = await prisma.user.create({
        data: {
          email,
          username,
          password: hashedPassword
        },
        select: {
          id: true,
          email: true,
          username: true
        }
      })
    }

    // 5. สร้าง JWT Verification Token (อายุ 15 นาที)
    const verificationToken = jwt.sign(
      { email: newUser.email, type: 'email_verification' },
      JWT_SECRET,
      { expiresIn: '15m' }
    )

    // Token สำหรับให้หน้าบ้านใช้ Polling ตรวจสอบสถานะการยืนยันแบบ Real-time
    const checkToken = jwt.sign(
      { id: newUser.id, email: newUser.email, type: 'email_verification_poll' },
      JWT_SECRET,
      { expiresIn: '30m' }
    )

    const host = getRequestHost(event)
    const protocol = host.includes('localhost') || host.includes('127.0.0.1') ? getRequestProtocol(event) : 'https'
    const baseUrl = process.env.APP_URL ? process.env.APP_URL.replace(/\/$/, '') : `${protocol}://${host}`
    const verifyUrl = `${baseUrl}/api/auth/verify-email?token=${verificationToken}`

    const isLocalDev = process.env.NODE_ENV !== 'production' && (host.includes('localhost') || host.includes('127.0.0.1'))

    // แสดงลิงก์บน Console เฉพาะโหมดพัฒนาในเครื่องเท่านั้น เพื่อป้องกันการรั่วไหลใน Production Logs
    if (isLocalDev) {
      console.log('\n--- 🌌 [FLOWSPACE EMAIL VERIFICATION] 🌌 ---')
      console.log('Username:', newUser.username)
      console.log('Verification URL:', verifyUrl)
      console.log('---------------------------------------------\n')
    }

    const safeUsernameHtml = escapeHtml(newUser.username)
    const safeEmailHtml = escapeHtml(newUser.email)

    const emailSent = await sendTransactionalEmail({
      to: newUser.email,
      subject: '[FlowSpace] ยืนยันที่อยู่อีเมลสำหรับบัญชีของคุณ',
      text: `สวัสดีคุณ ${newUser.username},\n\nขอบคุณที่สมัครใช้งาน FlowSpace กรุณาคลิกลิงก์ด้านล่างเพื่อยืนยันอีเมลและเปิดใช้งานบัญชีของคุณ (ลิงก์มีอายุใช้งาน 15 นาที):\n\n${verifyUrl}\n\nหากคุณไม่ได้เป็นผู้ดำเนินการสมัครสมาชิกนี้ คุณสามารถเพิกเฉยต่ออีเมลฉบับนี้ได้ทันที\n\nทีมงาน FlowSpace`,
      html: `<!DOCTYPE html>
<html lang="th">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:24px;background-color:#f7f0e4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1c1917;">
  <div style="max-width:560px;margin:0 auto;padding:28px;border:1px solid #e7e5e4;border-radius:14px;background-color:#fdfaf5;">
    <h2 style="color:#b45309;margin-top:0;text-align:center;">ยินดีต้อนรับสู่ FlowSpace</h2>
    <p style="font-size:15px;line-height:1.6;">สวัสดีคุณ <strong>${safeUsernameHtml}</strong>,</p>
    <p style="font-size:15px;line-height:1.6;">ขอบคุณที่ลงทะเบียนเข้าใช้งาน FlowSpace กรุณาคลิกปุ่มด้านล่างเพื่อยืนยันที่อยู่อีเมลและเปิดใช้งานบัญชีของคุณ (ลิงก์นี้มีอายุใช้งาน 15 นาที):</p>
    <div style="text-align:center;margin:28px 0;">
      <a href="${verifyUrl}" style="background-color:#d97706;color:#ffffff;padding:12px 28px;text-decoration:none;border-radius:10px;font-weight:bold;display:inline-block;font-size:15px;">ยืนยันที่อยู่อีเมล</a>
    </div>
    <p style="color:#57534e;font-size:13px;line-height:1.5;">หากปุ่มด้านบนไม่สามารถคลิกได้ คุณสามารถคัดลอกลิงก์ด้านล่างไปวางในแถบที่อยู่ของเบราว์เซอร์ได้โดยตรง:<br><a href="${verifyUrl}" style="color:#b45309;word-break:break-all;">${verifyUrl}</a></p>
    <hr style="border:none;border-top:1px solid #e7e5e4;margin:24px 0;" />
    <p style="color:#78716c;font-size:12px;margin-bottom:0;">อีเมลฉบับนี้เป็นการแจ้งเตือนอัตโนมัติตามคำขอลงทะเบียนที่ ${safeEmailHtml} บนระบบจัดการงาน FlowSpace หากคุณไม่ได้เป็นผู้ดำเนินการ คุณสามารถเพิกเฉยต่ออีเมลนี้ได้อย่างปลอดภัย</p>
  </div>
</body>
</html>`
    })

    // SECURITY GUARD: ห้ามส่ง verifyUrl กลับไปให้หน้าบ้านบน Production เด็ดขาด แม้การส่งอีเมลจะล้มเหลว
    if (!emailSent && !isLocalDev) {
      return {
        success: true,
        emailDeliveryFailed: true,
        message: 'สร้างบัญชีแล้ว แต่ระบบส่งอีเมลยืนยันขัดข้องชั่วคราว กรุณาตรวจสอบอีเมลและกด "ส่งลิงก์ยืนยันใหม่อีกครั้ง"',
        checkToken
      }
    }

    return {
      success: true,
      message: emailSent
        ? 'สมัครสมาชิกสำเร็จ! กรุณาตรวจสอบอีเมลของคุณเพื่อยืนยันการใช้งานบอร์ด 📧'
        : 'สมัครสมาชิกสำเร็จ! (โหมดพัฒนาในเครื่อง) ลิงก์ยืนยันตัวตนแสดงใน Console เรียบร้อยแล้วครับ 💻',
      verifyUrl: (!emailSent && isLocalDev) ? verifyUrl : undefined,
      checkToken
    }

  } catch (error: any) {
    if (error.statusCode) throw error
    throw createError({
      statusCode: 500,
      message: 'เกิดข้อผิดพลาดหลังบ้าน ไม่สามารถสมัครสมาชิกได้'
    })
  }
})