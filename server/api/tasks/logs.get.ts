export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const taskId = Number(query.taskId)

  if (!Number.isInteger(taskId) || taskId <= 0) {
    throw createError({
      statusCode: 400,
      message: 'กรุณาระบุไอดีของการ์ดงานให้ถูกต้อง (taskId)'
    })
  }

  if (!event.context.auth?.user) {
    throw createError({ statusCode: 401, message: 'กรุณาเข้าสู่ระบบ' })
  }
  const userId = event.context.auth.user.id

  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: { projectId: true }
  })

  if (!task) {
    throw createError({ statusCode: 404, message: 'ไม่พบการ์ดงานที่ระบุ' })
  }

  const isMember = await isProjectMember(userId, task.projectId)
  if (!isMember) {
    throw createError({ statusCode: 403, message: 'คุณไม่มีสิทธิ์เข้าถึงประวัติกิจกรรมในโปรเจกต์นี้ ❌' })
  }

  try {
    const logs = await prisma.taskLog.findMany({
      where: {
        taskId
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            role: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc' // โชว์ประวัติล่าสุดก่อน
      }
    })

    return {
      success: true,
      data: logs
    }
  } catch (error) {
    console.error(error)
    throw createError({
      statusCode: 500,
      message: 'ไม่สามารถดึงข้อมูลประวัติกิจกรรมการ์ดได้'
    })
  }
})
