// server/api/roles/create.post.ts
import { z } from 'zod'

const ALLOWED_PERMISSIONS = [
  'CREATE_TASK',
  'MOVE_TASK',
  'DELETE_TASK',
  'MANAGE_PROJECT',
  'INVITE_MEMBERS'
] as const

const createRoleSchema = z.object({
  projectId: z.union([z.number(), z.string()])
    .transform(Number)
    .refine(n => Number.isInteger(n) && n > 0, 'รหัสโปรเจกต์ไม่ถูกต้อง'),
  name: z.string({ message: 'กรุณาระบุชื่อยศ' })
    .trim()
    .min(1, 'กรุณาระบุชื่อยศ')
    .max(50, 'ชื่อยศต้องมีความยาวไม่เกิน 50 ตัวอักษร'),
  permissions: z.array(z.enum(ALLOWED_PERMISSIONS))
    .default([])
    .transform(arr => [...new Set(arr)])
})

export default defineEventHandler(async (event) => {
  if (!event.context.auth?.user) {
    throw createError({ statusCode: 401, message: 'กรุณาเข้าสู่ระบบ' })
  }
  const userId = event.context.auth.user.id

  const body = await readBody(event)
  const parseResult = createRoleSchema.safeParse(body)
  if (!parseResult.success) {
    throw createError({
      statusCode: 400,
      message: parseResult.error.issues?.[0]?.message || parseResult.error.message
    })
  }
  const { projectId, name, permissions } = parseResult.data

  try {
    const project = await prisma.project.findUnique({ where: { id: projectId } })
    if (!project) {
      throw createError({ statusCode: 404, message: 'ไม่พบโปรเจกต์ที่ระบุ' })
    }

    const hasPerm = await checkPermission(userId, projectId, 'MANAGE_PROJECT')
    if (!hasPerm) {
      throw createError({ statusCode: 403, message: 'คุณไม่มีอำนาจในการสร้างยศใหม่ในโปรเจกต์นี้ ❌' })
    }

    // ผ่านฉลุย... ทำการสร้างยศใหม่
    const newRole = await prisma.role.create({
      data: {
        name,
        projectId,
        permissions
      }
    })

    // ส่งการแจ้งเตือนไปยังสมาชิกในโปรเจกต์
    const members = await prisma.projectMember.findMany({
      where: { projectId },
      select: { userId: true }
    })
    const recipientIds = new Set(members.map(m => m.userId))
    if (project?.ownerId) recipientIds.add(project.ownerId)
    recipientIds.delete(userId)

    if (recipientIds.size > 0) {
      await prisma.notification.createMany({
        data: Array.from(recipientIds).map(rId => ({
          userId: rId,
          type: 'TEAM',
          projectId,
          taskId: null,
          link: buildProjectPath(projectId),
          title: 'มีการเพิ่มยศใหม่ในโปรเจกต์ 🎖️',
          message: `ยศ "${newRole.name}" ถูกสร้างขึ้นในโปรเจกต์ "${project?.name || ''}"`
        }))
      }).catch(() => {})
    }

    broadcastProjectUpdate(projectId, 'TEAM_UPDATED')

    return { success: true, message: 'สร้างยศใหม่สำเร็จแล้ว! ⚔️', data: newRole }
  } catch (error: any) {
    throw createError({ statusCode: error.statusCode || 500, message: error.message })
  }
})