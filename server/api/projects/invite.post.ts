// server/api/projects/invite.post.ts
import { z } from 'zod'

const inviteProjectSchema = z.object({
  projectId: z.union([z.number(), z.string()])
    .transform(Number)
    .refine(n => Number.isInteger(n) && n > 0, 'รหัสโปรเจกต์ไม่ถูกต้อง'),
  usernameOrEmail: z.string().trim().max(254, 'ชื่อผู้ใช้หรืออีเมลยาวเกินกำหนด').nullable().optional(),
  email: z.string().trim().max(254, 'ชื่อผู้ใช้หรืออีเมลยาวเกินกำหนด').nullable().optional()
}).refine(
  data => Boolean((data.usernameOrEmail && data.usernameOrEmail.length > 0) || (data.email && data.email.length > 0)),
  { message: 'กรุณาระบุไอดีโปรเจกต์และชื่อผู้ใช้หรืออีเมลที่ต้องการเชิญ' }
)

export default defineEventHandler(async (event) => {
  if (!event.context.auth?.user) {
    throw createError({ statusCode: 401, message: 'กรุณาเข้าสู่ระบบ' })
  }
  const currentUserId = event.context.auth.user.id

  const body = await readBody(event)
  const parseResult = inviteProjectSchema.safeParse(body)
  if (!parseResult.success) {
    throw createError({
      statusCode: 400,
      message: parseResult.error.issues?.[0]?.message || parseResult.error.message
    })
  }

  const { projectId, usernameOrEmail, email } = parseResult.data
  const rawInput = (usernameOrEmail && usernameOrEmail.length > 0 ? usernameOrEmail : email)!
  const cleanInput = rawInput.toLowerCase()

  try {
    // 1. ตรวจสอบโปรเจกต์และสิทธิ์ของผู้กดเชิญ
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, name: true, ownerId: true }
    })

    if (!project) {
      throw createError({
        statusCode: 404,
        message: 'ไม่พบโปรเจกต์ที่ระบุ'
      })
    }

    const hasInvitePermission = await checkPermission(currentUserId, projectId, 'INVITE_MEMBERS')
    if (!hasInvitePermission) {
      throw createError({
        statusCode: 403,
        message: 'คุณไม่มีสิทธิ์ในการเชิญสมาชิกเข้าโปรเจกต์นี้ ❌'
      })
    }

    // 2. ค้นหาผู้ใช้จากอีเมลหรือชื่อผู้ใช้ (Case-Insensitive)
    const targetUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: cleanInput },
          { username: { equals: rawInput, mode: 'insensitive' } }
        ]
      }
    })

    if (!targetUser) {
      throw createError({
        statusCode: 404,
        message: `ไม่พบบัญชีผู้ใช้ "${rawInput}" ในระบบ ❌ (กรุณาให้ผู้รับสมัครสมาชิกก่อน หรือแชร์รหัสเชิญให้เข้าด้วยตนเอง)`
      })
    }

    // 3. เช็คว่าผู้ใช้คนนี้เป็นสมาชิกในโปรเจกต์นี้อยู่แล้วหรือยัง
    const isAlreadyMember = await prisma.projectMember.findFirst({
      where: {
        projectId,
        userId: targetUser.id
      }
    })

    if (isAlreadyMember || project.ownerId === targetUser.id) {
      throw createError({
        statusCode: 400,
        message: `ผู้ใช้ ${targetUser.username} เป็นสมาชิกของโปรเจกต์นี้อยู่แล้ว`
      })
    }

    // 3. เพิ่มบันทึกลงตาราง ProjectMember
    await prisma.projectMember.create({
      data: {
        projectId,
        userId: targetUser.id
        // roleId สามารถเพิ่มเพื่อแบ่งสิทธิ์ Admin/Member ได้ในอนาคต
      }
    })

    // แจ้งเตือนผู้ใช้ที่ได้รับเชิญ
    await prisma.notification.create({
      data: {
        userId: targetUser.id,
        type: 'TEAM',
        projectId: project.id,
        taskId: null,
        link: buildProjectPath(project.id),
        title: 'คุณได้รับเชิญเข้าร่วมโปรเจกต์ 🎉',
        message: `คุณได้ถูกเพิ่มเข้าสู่โปรเจกต์ "${project?.name || ''}"`
      }
    }).catch(() => {})

    // แจ้งเตือนสมาชิกคนอื่นในโปรเจกต์
    const members = await prisma.projectMember.findMany({
      where: { projectId },
      select: { userId: true }
    })
    const recipientIds = new Set(members.map(m => m.userId))
    if (project?.ownerId) recipientIds.add(project.ownerId)
    recipientIds.delete(targetUser.id)

    if (recipientIds.size > 0) {
      await prisma.notification.createMany({
        data: Array.from(recipientIds).map(rId => ({
          userId: rId,
          type: 'TEAM',
          projectId: project.id,
          taskId: null,
          link: buildProjectPath(project.id),
          title: 'มีสมาชิกใหม่เข้าร่วมโปรเจกต์ 👥',
          message: `${targetUser.username} ได้เข้าร่วมโปรเจกต์ "${project?.name || ''}"`
        }))
      }).catch(() => {})
    }

    broadcastProjectUpdate(projectId, 'TEAM_UPDATED')

    return { success: true, message: `เชิญ ${targetUser.username} เข้าสู่โปรเจกต์เรียบร้อยแล้ว!` }

  } catch (error: any) {
    throw createError({
      statusCode: error.statusCode || 500,
      message: error.message || 'เกิดข้อผิดพลาดหลังบ้านในการเชิญสมาชิก'
    })
  }
})