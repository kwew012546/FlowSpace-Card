import { z } from 'zod'

const updateTaskSchema = z.object({
  id: z.union([z.number(), z.string()]).transform((val) => Number(val)),
  columnId: z.union([z.number(), z.string()]).transform((val) => Number(val)).optional(),
  position: z.number().int().min(0).optional(),
  orderedTaskIds: z.array(z.number().int()).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  title: z.string().min(1, 'หัวข้องานต้องไม่ว่างเปล่า').max(150, 'หัวข้องานต้องยาวไม่เกิน 150 ตัวอักษร').optional(),
  description: z.string().max(5000, 'รายละเอียดงานต้องยาวไม่เกิน 5,000 ตัวอักษร').nullable().optional(),
  assigneeId: z.union([z.number(), z.string()]).nullable().optional().transform((val) => (val === undefined ? undefined : (val ? Number(val) : null))),
  dueDate: z.string().nullable().optional(),
  labelIds: z.array(z.number()).optional()
})

export default defineEventHandler(async (event) => {
  const body = await readBody(event)

  // ตรวจสอบความถูกต้องของพารามิเตอร์โดยใช้ Zod
  const parseResult = updateTaskSchema.safeParse(body)
  if (!parseResult.success) {
    throw createError({
      statusCode: 400,
      message: parseResult.error.issues?.[0]?.message || parseResult.error.message
    })
  }

  const { id, columnId, position, orderedTaskIds, priority, title, description, assigneeId, dueDate, labelIds } = parseResult.data

  if (!event.context.auth?.user) {
    throw createError({ statusCode: 401, message: 'กรุณาเข้าสู่ระบบ' })
  }
  const userId = event.context.auth.user.id

  try {
    await ensureDbSchema()

    // 3. ตรวจสอบว่ามีงาน ID นี้อยู่ในตารางจริงไหมก่อนจะสั่งอัปเดต
    const existingTask = await prisma.task.findUnique({
      where: { id: Number(id) },
      include: {
        labels: { select: { id: true } },
        project: { select: { ownerId: true } }
      }
    })

    if (!existingTask) {
      throw createError({
        statusCode: 404,
        message: `ไม่พบงานรหัส ID: ${id} ในระบบฐานข้อมูล`
      })
    }

    const isContentUpdate =
      title !== undefined ||
      description !== undefined ||
      priority !== undefined ||
      assigneeId !== undefined ||
      dueDate !== undefined ||
      labelIds !== undefined

    // ตรวจสอบสิทธิ์แก้ไขงาน/ย้ายงาน คอลัมน์ปลายทาง และผู้รับผิดชอบพร้อมกันในรอบเดียว
    const [canCreateOrEdit, canMoveTask, isAssigneeMember, targetColumn, validLabels] = await Promise.all([
      checkPermission(userId, existingTask.projectId, 'CREATE_TASK'),
      checkPermission(userId, existingTask.projectId, 'MOVE_TASK'),
      assigneeId
        ? prisma.projectMember.findFirst({
            where: { projectId: existingTask.projectId, userId: Number(assigneeId) },
            select: { id: true }
          })
        : Promise.resolve(true),
      columnId !== undefined
        ? prisma.column.findFirst({
            where: { id: Number(columnId), projectId: existingTask.projectId },
            select: { id: true }
          })
        : Promise.resolve(true),
      labelIds !== undefined
        ? prisma.label.findMany({
            where: { id: { in: labelIds }, projectId: existingTask.projectId },
            select: { id: true }
          })
        : Promise.resolve([])
    ])

    if (isContentUpdate ? !canCreateOrEdit : (!canMoveTask && !canCreateOrEdit)) {
      throw createError({
        statusCode: 403,
        message: isContentUpdate
          ? 'คุณไม่มีสิทธิ์ในการแก้ไขรายละเอียดการ์ดงานในโปรเจกต์นี้ ❌'
          : 'คุณไม่มีสิทธิ์ในการย้ายหรือจัดลำดับการ์ดงานในโปรเจกต์นี้ ❌'
      })
    }

    if (columnId !== undefined && !targetColumn) {
      throw createError({
        statusCode: 400,
        message: 'ไม่พบคอลัมน์ปลายทาง หรือคอลัมน์นี้อาจถูกลบไปแล้ว ❌'
      })
    }

    if (assigneeId && !isAssigneeMember && existingTask.project.ownerId !== Number(assigneeId)) {
      throw createError({ statusCode: 400, message: 'ผู้รับผิดชอบที่เลือกไม่จัดอยู่ในสมาชิกของโปรเจกต์นี้ ❌' })
    }

    const validLabelIds = validLabels.map((l) => l.id)

    // 4. สั่งอัปเดตข้อมูลจริง
    const updatedTask = await prisma.task.update({
      where: { id: Number(id) },
      data: {
        ...(columnId !== undefined && { columnId }),
        ...(position !== undefined && { position }),
        ...(priority !== undefined && { priority }),
        ...(title !== undefined && { title: title.trim() }),
        ...(description !== undefined && { description: description ? description.trim() : null }),
        ...(assigneeId !== undefined && { assigneeId: assigneeId ? Number(assigneeId) : null }),
        ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
        ...(labelIds !== undefined && {
          labels: {
            set: validLabelIds.map((lid) => ({ id: lid }))
          }
        })
      }
    })

    // หากส่งลำดับการ์ดในคอลัมน์มาด้วย ให้อัปเดต position ของการ์ดทุกใบในคอลัมน์นั้นแบบ Transaction
    if (orderedTaskIds && orderedTaskIds.length > 0) {
      await prisma.$transaction(
        orderedTaskIds.map((taskId, idx) =>
          prisma.task.updateMany({
            where: { id: Number(taskId), projectId: existingTask.projectId },
            data: { position: idx }
          })
        )
      )
    }

    // 5. บันทึกกิจกรรมการเปลี่ยนแปลงและการแจ้งเตือนแบบขนาน (Parallel)
    const sideEffects: Promise<any>[] = []

    if (columnId && columnId !== existingTask.columnId) {
      sideEffects.push(
        Promise.all([
          prisma.column.findUnique({ where: { id: existingTask.columnId || 0 }, select: { title: true } }),
          prisma.column.findUnique({ where: { id: columnId }, select: { title: true } })
        ]).then(([oldCol, newCol]) => {
          const oldName = oldCol ? oldCol.title : 'ไม่มี'
          const newName = newCol ? newCol.title : 'ไม่มี'
          return prisma.taskLog.create({
            data: {
              taskId: Number(id),
              userId: userId,
              action: 'MOVED_STATUS',
              details: `ย้ายงานจาก "${oldName}" ไปยัง "${newName}"`
            }
          })
        })
      )
    }

    const prevLabelKey = existingTask.labels.map(l => l.id).sort((a, b) => a - b).join(',')
    const nextLabelKey = [...validLabelIds].sort((a, b) => a - b).join(',')

    const hasTitleChanged = title !== undefined && title.trim() !== existingTask.title
    const hasDescChanged = description !== undefined && (description ? description.trim() : null) !== existingTask.description
    const hasAssigneeChanged = assigneeId !== undefined && (assigneeId ? Number(assigneeId) : null) !== existingTask.assigneeId
    const hasDueDateChanged = dueDate !== undefined && (dueDate ? new Date(dueDate).toISOString() : null) !== (existingTask.dueDate ? new Date(existingTask.dueDate).toISOString() : null)
    const hasPriorityChanged = priority !== undefined && priority !== existingTask.priority
    const hasLabelsChanged = labelIds !== undefined && prevLabelKey !== nextLabelKey

    if (hasTitleChanged || hasDescChanged || hasAssigneeChanged || hasDueDateChanged || hasPriorityChanged || hasLabelsChanged) {
      let logDetails = 'แก้ไขข้อมูล:'
      if (hasTitleChanged) logDetails += ' ชื่อการ์ด,'
      if (hasDescChanged) logDetails += ' รายละเอียด,'
      if (hasAssigneeChanged) logDetails += ' ผู้รับผิดชอบ,'
      if (hasDueDateChanged) logDetails += ' กำหนดส่งงาน,'
      if (hasPriorityChanged) logDetails += ' ระดับความสำคัญ,'
      if (hasLabelsChanged) logDetails += ' ป้ายกำกับสี'
      logDetails = logDetails.replace(/,$/, '') // ลบลูกน้ำตัวสุดท้าย

      sideEffects.push(
        prisma.taskLog.create({
          data: {
            taskId: Number(id),
            userId: userId,
            action: 'UPDATED_TASK',
            details: logDetails
          }
        })
      )
    }

    // ส่งการแจ้งเตือนเมื่อมีการมอบหมายผู้รับผิดชอบงานคนใหม่
    if (hasAssigneeChanged && assigneeId && assigneeId !== userId) {
      sideEffects.push(
        prisma.notification.create({
          data: {
            userId: assigneeId,
            type: 'ASSIGNED',
            projectId: existingTask.projectId,
            taskId: updatedTask.id,
            link: buildProjectPath(existingTask.projectId, updatedTask.id),
            title: 'ได้รับมอบหมายงานใหม่ 👤',
            message: `คุณได้รับมอบหมายงาน "${title || existingTask.title}"`
          }
        }).catch(() => {})
      )
    }

    if (sideEffects.length > 0) {
      await Promise.all(sideEffects)
    }

    broadcastProjectUpdate(updatedTask.projectId, 'TASKS_UPDATED')

    return { success: true, data: updatedTask }
  } catch (error: any) {
    if (error.statusCode) throw error
    console.error(error)
    throw createError({
      statusCode: 500,
      message: 'ไม่สามารถอัปเดตข้อมูลได้ เนื่องจากระบบฐานข้อมูลขัดข้อง'
    })
  }
})