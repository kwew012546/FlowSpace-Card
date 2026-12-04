// server/api/members/update-role.put.ts
import { z } from 'zod'

const updateMemberRoleSchema = z.object({
  memberId: z.union([z.number(), z.string()])
    .transform(Number)
    .refine(n => Number.isInteger(n) && n > 0, 'รหัสสมาชิกไม่ถูกต้อง'),
  roleId: z.union([
    z.null(),
    z.literal(''),
    z.union([z.number(), z.string()])
      .transform(Number)
      .refine(n => Number.isInteger(n) && n > 0, 'รหัสยศไม่ถูกต้อง')
  ]).optional().transform(val => (val === undefined || val === '' || val === null ? null : val))
})

export default defineEventHandler(async (event) => {
  if (!event.context.auth?.user) {
    throw createError({ statusCode: 401, message: 'กรุณาเข้าสู่ระบบ' })
  }
  const userId = event.context.auth.user.id

  const body = await readBody(event)
  const parseResult = updateMemberRoleSchema.safeParse(body)
  if (!parseResult.success) {
    throw createError({
      statusCode: 400,
      message: parseResult.error.issues?.[0]?.message || parseResult.error.message
    })
  }
  const { memberId, roleId } = parseResult.data // roleId เป็น null ได้ถ้าต้องการถอดยศออกเป็นสมาชิกทั่วไป

  try {
    const targetMember = await prisma.projectMember.findUnique({
      where: { id: memberId },
      include: { project: true }
    })

    if (!targetMember) {
      throw createError({ statusCode: 404, message: 'ไม่พบสมาชิกที่ต้องการเปลี่ยนยศ' })
    }

    // 1. ตรวจสอบสิทธิ์ผู้ดำเนินการ (ต้องเป็น Owner, มียศ MANAGE_PROJECT หรือเป็น Super Admin)
    const hasPerm = await checkPermission(userId, targetMember.projectId, 'MANAGE_PROJECT')
    if (!hasPerm) {
      throw createError({
        statusCode: 403,
        message: 'คุณไม่มีสิทธิ์ในการจัดการยศของสมาชิกในโปรเจกต์นี้ ❌'
      })
    }

    // 2. ป้องกันการเปลี่ยนยศของเจ้าของโครงการ
    if (targetMember.userId === targetMember.project.ownerId) {
      throw createError({
        statusCode: 400,
        message: 'เจ้าของโปรเจกต์มีสิทธิ์สูงสุดเสมอ ไม่สามารถเปลี่ยนยศได้ ❌'
      })
    }

    // 3. ตรวจสอบว่า roleId (ถ้ามี) สังกัดอยู่ในโปรเจกต์เดียวกันจริงหรือไม่ (ป้องกัน Cross-Project Role Injection)
    if (roleId !== null) {
      const roleExists = await prisma.role.findFirst({
        where: { id: roleId, projectId: targetMember.projectId }
      })
      if (!roleExists) {
        throw createError({
          statusCode: 400,
          message: 'ไม่พบตำแหน่งยศที่ระบุ หรือยศนี้ไม่ได้อยู่ในโปรเจกต์เดียวกัน ❌'
        })
      }
    }

    const updatedMember = await prisma.projectMember.update({
      where: {
        id: memberId
      },
      data: {
        roleId
      },
      include: {
        role: true,
        user: { select: { id: true, username: true } }
      }
    })

    const project = await prisma.project.findUnique({
      where: { id: updatedMember.projectId },
      select: { name: true }
    })

    // แจ้งเตือนไปยังสมาชิกที่ได้รับการมอบหมายหรือปรับเปลี่ยนยศ
    if (updatedMember.role) {
      await prisma.notification.create({
        data: {
          userId: updatedMember.userId,
          type: 'TEAM',
          projectId: updatedMember.projectId,
          taskId: null,
          link: buildProjectPath(updatedMember.projectId),
          title: 'คุณได้รับมอบหมายยศใหม่ 🎖️',
          message: `คุณได้รับยศ "${updatedMember.role.name}" ในโปรเจกต์ "${project?.name || ''}"`
        }
      }).catch(() => {})
    } else {
      await prisma.notification.create({
        data: {
          userId: updatedMember.userId,
          type: 'TEAM',
          projectId: updatedMember.projectId,
          taskId: null,
          link: buildProjectPath(updatedMember.projectId),
          title: 'ยศของคุณถูกเปลี่ยนแปลง 🎖️',
          message: `ยศของคุณในโปรเจกต์ "${project?.name || ''}" ถูกปรับเป็นสมาชิกทั่วไป`
        }
      }).catch(() => {})
    }

    broadcastProjectUpdate(updatedMember.projectId, 'TEAM_UPDATED')

    return {
      success: true,
      message: 'อัปเดตยศให้สมาชิกเรียบร้อยแล้ว! ⚔️',
      data: updatedMember
    }
  } catch (error: any) {
    if (error.statusCode) throw error
    console.error(error)
    throw createError({
      statusCode: 500,
      message: 'ไม่สามารถเปลี่ยนยศให้สมาชิกได้'
    })
  }
})