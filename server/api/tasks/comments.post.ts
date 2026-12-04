import { z } from 'zod'

const createCommentSchema = z.object({
  taskId: z.union([z.number(), z.string()])
    .transform(Number)
    .refine(n => Number.isInteger(n) && n > 0, 'รหัสการ์ดงานไม่ถูกต้อง'),
  content: z.string({ message: 'กรุณากรอกข้อความความคิดเห็น' })
    .trim()
    .min(1, 'กรุณากรอกข้อความความคิดเห็น')
    .max(500, 'คอมเมนต์ยาวเกินไป')
})

export default defineEventHandler(async (event) => {
  if (!event.context.auth?.user) {
    throw createError({ statusCode: 401, message: 'กรุณาเข้าสู่ระบบ' })
  }
  const userId = event.context.auth.user.id

  const body = await readBody(event)
  const parseResult = createCommentSchema.safeParse(body)

  if (!parseResult.success) {
    throw createError({ statusCode: 400, message: parseResult.error.issues?.[0]?.message || parseResult.error.message })
  }
  const { taskId, content } = parseResult.data

  const task = await prisma.task.findUnique({ where: { id: taskId } })
  if (!task) {
    throw createError({ statusCode: 404, message: 'ไม่พบการ์ดงานที่ระบุ' })
  }

  // ตรวจสอบสิทธิ์การเข้าใช้โปรเจกต์ (รวมถึง Super Admin)
  const canAccess = await isProjectMember(userId, task.projectId)
  if (!canAccess) {
    throw createError({ statusCode: 403, message: 'คุณไม่มีสิทธิ์แสดงความคิดเห็นในโปรเจกต์นี้ ❌' })
  }

  const comment = await prisma.comment.create({
    data: {
      taskId,
      userId,
      content: content.trim()
    },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          role: true
        }
      }
    }
  })

  // บันทึก Log งานหลัก
  await prisma.taskLog.create({
    data: {
      taskId,
      userId,
      action: 'UPDATED_TASK',
      details: `แสดงความเห็น: "${content.substring(0, 30)}${content.length > 30 ? '...' : ''}"`
    }
  })

  // แจ้งเตือนผู้ที่ถูก @mention ในคอมเมนต์ (จำกัดเฉพาะสมาชิกในโปรเจกต์)
  const mentionedUsernames = extractMentionUsernames(comment.content)
  if (mentionedUsernames.length > 0) {
    const recipients = await resolveMentionRecipients(task.projectId, userId, mentionedUsernames)
    if (recipients.length > 0) {
      const actorUsername = event.context.auth.user.username || comment.user?.username || 'สมาชิก'
      const preview = comment.content.length > 80
        ? `${comment.content.slice(0, 80)}...`
        : comment.content
      await prisma.notification.createMany({
        data: recipients.map(r => ({
          userId: r.id,
          type: 'MENTION',
          projectId: task.projectId,
          taskId: task.id,
          link: buildProjectPath(task.projectId, task.id),
          title: 'มีคนกล่าวถึงคุณในความคิดเห็น 💬',
          message: `${actorUsername} กล่าวถึงคุณในงาน "${task.title}": "${preview}"`
        }))
      }).catch(() => {})
    }
  }

  broadcastProjectUpdate(task.projectId, 'TASKS_UPDATED')

  return { success: true, data: comment }
})
