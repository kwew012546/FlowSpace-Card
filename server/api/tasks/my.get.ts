// server/api/tasks/my.get.ts
// ดึงรายการงานข้ามทุกโปรเจกต์ที่ผู้ใช้มีสิทธิ์เข้าถึง (รองรับทั้งโหมด "งานของฉัน" และ "งานทั้งหมด")
// เช็ก Per-Project RBAC ใน Query เดียวเพื่อป้องกัน N+1 และสิทธิ์รั่วข้ามโปรเจกต์
export default defineEventHandler(async (event) => {
  const authUser = event.context.auth?.user
  if (!authUser) {
    throw createError({
      statusCode: 401,
      message: 'กรุณาเข้าสู่ระบบ'
    })
  }

  const userId = Number(authUser.id)
  const isAdmin = authUser.role === 'ADMIN'
  const query = getQuery(event)
  const scope = query.scope === 'all' ? 'all' : 'mine'

  let filterProjectId: number | null = null
  if (query.projectId !== undefined && String(query.projectId).trim() !== '') {
    const parsedProjectId = Number(query.projectId)
    if (!Number.isInteger(parsedProjectId) || parsedProjectId <= 0) {
      throw createError({
        statusCode: 400,
        message: 'รหัสโปรเจกต์ไม่ถูกต้อง'
      })
    }
    filterProjectId = parsedProjectId
  }

  try {
    // 1. ดึงโปรเจกต์ทั้งหมดที่ผู้ใช้เป็น Owner หรือ Member พร้อม Role.permissions ใน 1 Query
    const accessibleProjects = await prisma.project.findMany({
      where: {
        OR: [
          { ownerId: userId },
          { members: { some: { userId } } }
        ]
      },
      select: {
        id: true,
        name: true,
        ownerId: true,
        members: {
          where: { userId },
          select: {
            role: {
              select: {
                permissions: true
              }
            }
          }
        }
      }
    })

    if (accessibleProjects.length === 0) {
      return { success: true, tasks: [], summary: { total: 0, overdue: 0, dueToday: 0, upcoming: 0 } }
    }

    // สร้างแผนที่สิทธิ์รายโปรเจกต์ (Per-Project RBAC Map)
    const projectPermMap = new Map<number, { name: string; canEdit: boolean; canMove: boolean; isOwner: boolean }>()
    for (const p of accessibleProjects) {
      const isOwner = p.ownerId === userId
      const perms = p.members[0]?.role?.permissions || []
      projectPermMap.set(p.id, {
        name: p.name,
        isOwner,
        canEdit: isAdmin || isOwner || perms.includes('CREATE_TASK') || perms.includes('MANAGE_PROJECT'),
        canMove: isAdmin || isOwner || perms.includes('MOVE_TASK') || perms.includes('CREATE_TASK') || perms.includes('MANAGE_PROJECT')
      })
    }

    const allowedProjectIds = accessibleProjects.map(p => p.id)

    // หากผู้ใช้กรองเฉพาะโปรเจกต์ใดโปรเจกต์หนึ่ง ต้องตรวจว่าอยู่ในรายการที่มีสิทธิ์จริงๆ (IDOR Protection)
    if (filterProjectId && !projectPermMap.has(filterProjectId)) {
      throw createError({
        statusCode: 403,
        message: 'คุณไม่มีสิทธิ์เข้าถึงโปรเจกต์นี้'
      })
    }

    const targetProjectIds = filterProjectId ? [filterProjectId] : allowedProjectIds

    const tasks = await prisma.task.findMany({
      where: {
        projectId: { in: targetProjectIds },
        ...(scope === 'mine' ? { assigneeId: userId } : {})
      },
      include: {
        column: {
          select: { id: true, title: true, position: true }
        },
        assignee: {
          select: { id: true, username: true }
        },
        labels: {
          select: { id: true, name: true, color: true }
        },
        subtasks: {
          select: { id: true, isCompleted: true }
        }
      },
      orderBy: [
        { dueDate: 'asc' },
        { updatedAt: 'desc' }
      ],
      take: 200
    })

    const now = new Date()
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)

    let overdue = 0
    let dueToday = 0
    let upcoming = 0

    const formatted = tasks.map(t => {
      const pInfo = projectPermMap.get(t.projectId)
      const due = t.dueDate ? new Date(t.dueDate) : null
      let dueBucket: 'overdue' | 'today' | 'upcoming' | 'none' = 'none'

      if (due) {
        if (due < startOfToday) {
          dueBucket = 'overdue'
          overdue++
        } else if (due <= endOfToday) {
          dueBucket = 'today'
          dueToday++
        } else {
          dueBucket = 'upcoming'
          upcoming++
        }
      }

      const subtaskTotal = t.subtasks.length
      const subtaskDone = t.subtasks.filter(s => s.isCompleted).length

      return {
        id: t.id,
        projectId: t.projectId,
        projectName: pInfo?.name || 'Workspace',
        title: t.title,
        description: t.description,
        priority: t.priority,
        dueDate: t.dueDate,
        dueBucket,
        column: t.column,
        assignee: t.assignee,
        labels: t.labels,
        subtaskTotal,
        subtaskDone,
        canEdit: pInfo?.canEdit || false,
        canMove: pInfo?.canMove || false,
        updatedAt: t.updatedAt
      }
    })

    return {
      success: true,
      tasks: formatted,
      summary: {
        total: formatted.length,
        overdue,
        dueToday,
        upcoming
      }
    }
  } catch (err: any) {
    if (err?.statusCode) throw err
    throw createError({
      statusCode: 500,
      message: 'ไม่สามารถโหลดรายการงานได้ในขณะนี้'
    })
  }
})
