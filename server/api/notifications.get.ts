export default defineEventHandler(async (event) => {
  if (!event.context.auth?.user) {
    throw createError({ statusCode: 401, message: 'กรุณาเข้าสู่ระบบ' })
  }
  const userId = event.context.auth.user.id

  const notifications = await prisma.notification.findMany({
    where: { userId },
    select: {
      id: true,
      userId: true,
      type: true,
      projectId: true,
      taskId: true,
      link: true,
      title: true,
      message: true,
      isRead: true,
      createdAt: true
    },
    orderBy: { createdAt: 'desc' },
    take: 50
  })

  return { success: true, data: notifications, notifications }
})
