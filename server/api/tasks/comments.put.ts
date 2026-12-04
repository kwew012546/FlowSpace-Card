// server/api/tasks/comments.put.ts
import { z } from 'zod'

const updateCommentSchema = z.object({
  id: z.union([z.number(), z.string()])
    .transform(Number)
    .refine(n => Number.isInteger(n) && n > 0, 'รหัสความคิดเห็นไม่ถูกต้อง'),
  content: z.string({ message: 'กรุณากรอกข้อความความคิดเห็น' })
    .trim()
    .min(1, 'กรุณากรอกข้อความความคิดเห็น')
    .max(500, 'คอมเมนต์ยาวเกินไป (สูงสุด 500 ตัวอักษร)')
})

export default defineEventHandler(async (event) => {
  if (!event.context.auth?.user) {
    throw createError({ statusCode: 401, message: 'กรุณาเข้าสู่ระบบ' })
  }
  const userId = event.context.auth.user.id

  const body = await readBody(event)
  const parseResult = updateCommentSchema.safeParse(body)

  if (!parseResult.success) {
    throw createError({
      statusCode: 400,
      message: parseResult.error.issues?.[0]?.message || parseResult.error.message
    })
  }

  const { id, content } = parseResult.data
  const trimmedContent = content.trim()
  if (!trimmedContent) {
    throw createError({ statusCode: 400, message: 'กรุณากรอกข้อความความคิดเห็น' })
  }

  const existingComment = await prisma.comment.findUnique({
    where: { id },
    include: {
      task: {
        select: { id: true, projectId: true, title: true }
      },
      user: {
        select: {
          id: true,
          username: true,
          role: true
        }
      }
    }
  })

  if (!existingComment || !existingComment.task) {
    throw createError({ statusCode: 404, message: 'ไม่พบความคิดเห็นที่ต้องการแก้ไข' })
  }

  const projectId = existingComment.task.projectId
  const canAccess = await isProjectMember(userId, projectId)
  const isAuthor = existingComment.userId === userId
  const isAdmin = event.context.auth.user.role === 'ADMIN'

  if (!canAccess || (!isAuthor && !isAdmin)) {
    throw createError({
      statusCode: 403,
      message: 'คุณสามารถแก้ไขได้เฉพาะความคิดเห็นของตนเองเท่านั้น ❌'
    })
  }

  if (trimmedContent === existingComment.content) {
    return { success: true, data: existingComment }
  }

  const updatedComment = await prisma.comment.update({
    where: { id },
    data: {
      content: trimmedContent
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

  await prisma.taskLog.create({
    data: {
      taskId: existingComment.taskId,
      userId,
      action: 'UPDATED_TASK',
      details: `แก้ไขความคิดเห็นเป็น: "${trimmedContent.substring(0, 30)}${trimmedContent.length > 30 ? '...' : ''}"`
    }
  })

  // แจ้งเตือนเฉพาะผู้ที่ถูก @mention เพิ่มใหม่หลังแก้ไข (ไม่แจ้งเตือนซ้ำคนเดิม)
  const oldMentionSet = new Set(
    extractMentionUsernames(existingComment.content).map(u => u.toLowerCase())
  )
  const addedMentions = extractMentionUsernames(trimmedContent)
    .filter(u => !oldMentionSet.has(u.toLowerCase()))

  if (addedMentions.length > 0) {
    const recipients = await resolveMentionRecipients(projectId, userId, addedMentions)
    if (recipients.length > 0) {
      const actorUsername = event.context.auth.user.username || updatedComment.user?.username || 'สมาชิก'
      const preview = trimmedContent.length > 80
        ? `${trimmedContent.slice(0, 80)}...`
        : trimmedContent
      await prisma.notification.createMany({
        data: recipients.map(r => ({
          userId: r.id,
          type: 'MENTION',
          projectId,
          taskId: existingComment.taskId,
          link: buildProjectPath(projectId, existingComment.taskId),
          title: 'มีคนกล่าวถึงคุณในความคิดเห็น 💬',
          message: `${actorUsername} กล่าวถึงคุณในงาน "${existingComment.task.title}": "${preview}"`
        }))
      }).catch(() => {})
    }
  }

  broadcastProjectUpdate(projectId, 'TASKS_UPDATED')

  return {
    success: true,
    data: updatedComment
  }
})
