export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const projectId = Number(query.projectId)

  if (!projectId) {
    throw createError({ statusCode: 400, message: 'กรุณาระบุไอดีโปรเจกต์ (projectId)' })
  }

  if (!event.context.auth?.user) {
    throw createError({ statusCode: 401, message: 'กรุณาเข้าสู่ระบบ' })
  }
  const userId = event.context.auth.user.id

  const project = await prisma.project.findUnique({ where: { id: projectId } })
  if (!project) {
    throw createError({ statusCode: 404, message: 'ไม่พบโปรเจกต์ที่ระบุ' })
  }

  // ป้องกันเจ้าของบอร์ดกดออกจากบอร์ดตนเอง
  if (project.ownerId === userId) {
    throw createError({
      statusCode: 400,
      message: 'คุณเป็นเจ้าของโปรเจกต์นี้ ไม่สามารถกดออกจากโครงการได้ ❌ (หากต้องการปิดโครงการ กรุณากดปุ่ม "ลบโครงการ" แทน)'
    })
  }

  const memberRecord = await prisma.projectMember.findFirst({
    where: { projectId, userId }
  })
  if (!memberRecord) {
    throw createError({ statusCode: 400, message: 'คุณไม่ได้เป็นสมาชิกของโปรเจกต์นี้อยู่แล้ว' })
  }

  await prisma.$transaction([
    prisma.task.updateMany({
      where: { projectId, assigneeId: userId },
      data: { assigneeId: null }
    }),
    prisma.projectMember.delete({
      where: { id: memberRecord.id }
    })
  ])

  // ส่งการแจ้งเตือนหาสมาชิกที่เหลือในโปรเจกต์และเจ้าของบอร์ด
  const remainingMembers = await prisma.projectMember.findMany({
    where: { projectId },
    select: { userId: true }
  })
  const recipientIds = new Set(remainingMembers.map(m => m.userId))
  recipientIds.add(project.ownerId)
  recipientIds.delete(userId) // ไม่ส่งหาคนที่เพิ่งกดออกเอง

  if (recipientIds.size > 0) {
    const leaverUsername = event.context.auth.user.username || 'สมาชิก'
    await prisma.notification.createMany({
      data: Array.from(recipientIds).map(rId => ({
        userId: rId,
        type: 'TEAM',
        projectId,
        taskId: null,
        link: buildProjectPath(projectId),
        title: 'สมาชิกออกจากโปรเจกต์ 🚪',
        message: `${leaverUsername} ได้ออกจากโปรเจกต์ "${project.name}"`
      }))
    }).catch(() => {})
  }

  // ส่งสัญญาณให้บอร์ดอัปเดตแบบเรียลไทม์ทั้งสมาชิกและการ์ดงาน
  broadcastProjectUpdate(projectId, 'TEAM_UPDATED')
  broadcastProjectUpdate(projectId, 'TASKS_UPDATED')

  return { success: true, message: 'ออกจากโปรเจกต์เรียบร้อยแล้ว' }
})
