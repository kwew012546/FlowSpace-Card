// server/api/projects/create.post.ts
import { randomBytes } from 'crypto'
import { z } from 'zod'
import { findSpaceTemplateById } from '~~/shared/templates/catalog'

const createProjectSchema = z.object({
  name: z.string({ message: 'กรุณากรอกชื่อโปรเจกต์ให้ครบถ้วน' })
    .trim()
    .min(1, 'กรุณากรอกชื่อโปรเจกต์ให้ครบถ้วน')
    .max(50, 'ชื่อโปรเจกต์ต้องมีความยาวไม่เกิน 50 ตัวอักษร'),
  description: z.string()
    .trim()
    .max(500, 'รายละเอียดโปรเจกต์ต้องมีความยาวไม่เกิน 500 ตัวอักษร')
    .nullable()
    .optional(),
  templateId: z.string().trim().max(64).nullable().optional(),
  includeStarterTasks: z.boolean().optional().default(true)
})

function generateInviteCode(): string {
  return randomBytes(3).toString('hex').toUpperCase()
}

export default defineEventHandler(async (event) => {
  if (!event.context.auth?.user) {
    throw createError({ statusCode: 401, message: 'กรุณาเข้าสู่ระบบก่อนสร้างโปรเจกต์' })
  }
  const userId = event.context.auth.user.id

  const body = await readBody(event)
  const parseResult = createProjectSchema.safeParse(body)
  if (!parseResult.success) {
    throw createError({
      statusCode: 400,
      message: parseResult.error.issues?.[0]?.message || parseResult.error.message
    })
  }
  const { name, description, templateId, includeStarterTasks } = parseResult.data
  const normalizedDescription = description && description.length > 0 ? description : null
  const template = findSpaceTemplateById(templateId)

  try {
    let result: any = null
    let attempts = 0
    const maxAttempts = 5

    // ลูปสุ่มรหัสเชิญใหม่แบบอัตโนมัติหากเกิดกรณีชนกัน (P2002 Unique Constraint Collision)
    while (attempts < maxAttempts) {
      attempts++
      try {
        const inviteCode = generateInviteCode()

        result = await prisma.$transaction(async (tx) => {
          const newProject = await tx.project.create({
            data: {
              name,
              description: normalizedDescription,
              ownerId: userId,
              inviteCode: inviteCode
            }
          })

          // สร้างคอลัมน์ตามเทมเพลต (หากไม่ระบุให้ใช้มาตรฐาน To Do, Doing, Done)
          const columnTitles = template?.columns?.length
            ? template.columns
            : ['To Do', 'Doing', 'Done']

          const createdColumns: Array<{ id: number; title: string; position: number }> = []
          for (let i = 0; i < columnTitles.length; i++) {
            const col = await tx.column.create({
              data: {
                projectId: newProject.id,
                title: columnTitles[i]!,
                position: i
              }
            })
            createdColumns.push(col)
          }

          // สร้างป้ายสี (Labels) ตามเทมเพลต
          const labelIdByName = new Map<string, number>()
          if (template?.labels?.length) {
            for (const lbl of template.labels) {
              const createdLabel = await tx.label.create({
                data: {
                  projectId: newProject.id,
                  name: lbl.name,
                  color: lbl.color
                }
              })
              labelIdByName.set(lbl.name, createdLabel.id)
            }
          }

          // สร้างการ์ดงานตัวอย่างและ Checklist เริ่มต้น (ถ้าผู้ใช้เปิดไว้)
          if (template && includeStarterTasks && template.starterTasks.length > 0 && createdColumns.length > 0) {
            const positionByCol = new Map<number, number>()
            for (const starter of template.starterTasks) {
              const targetCol = createdColumns[starter.columnIndex] ?? createdColumns[0]!
              const pos = positionByCol.get(targetCol.id) ?? 0
              positionByCol.set(targetCol.id, pos + 1)

              const matchedLabelIds = (starter.labelNames || [])
                .map(n => labelIdByName.get(n))
                .filter((id): id is number => typeof id === 'number')

              const dueDate = typeof starter.dueOffsetDays === 'number'
                ? new Date(Date.now() + starter.dueOffsetDays * 24 * 60 * 60 * 1000)
                : null

              await tx.task.create({
                data: {
                  projectId: newProject.id,
                  columnId: targetCol.id,
                  title: starter.title,
                  description: starter.description || null,
                  priority: starter.priority || 'MEDIUM',
                  position: pos,
                  dueDate,
                  ...(matchedLabelIds.length > 0 && {
                    labels: {
                      connect: matchedLabelIds.map(id => ({ id }))
                    }
                  }),
                  ...(starter.subtasks?.length && {
                    subtasks: {
                      create: starter.subtasks.map(st => ({
                        title: st,
                        isCompleted: false
                      }))
                    }
                  })
                }
              })
            }
          }

          await tx.projectMember.create({
            data: {
              userId: userId,
              projectId: newProject.id
            }
          })

          return newProject
        })
        break
      } catch (txErr: any) {
        // หากโค้ดซ้ำ ให้วนลูปสุ่มใหม่แบบเงียบๆ ป้องกัน Error 500 หลุดสู่หน้าจอ
        if (txErr.code === 'P2002' && attempts < maxAttempts) {
          console.warn(`[InviteCode Collision] Retrying code generation (attempt ${attempts}/${maxAttempts})...`)
          continue
        }
        throw txErr
      }
    }

    return {
      success: true,
      message: 'สร้างโปรเจกต์สำเร็จ!',
      project: result,
      defaultView: template?.defaultView || 'board'
    }
  } catch (error: any) {
    if (error.statusCode) throw error
    console.error('Create Project Error:', error)
    throw createError({
      statusCode: 500,
      message: error.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูลโปรเจกต์ลงฐานข้อมูล'
    })
  }
})
