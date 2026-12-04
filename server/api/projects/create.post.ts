// server/api/projects/create.post.ts
import { randomBytes } from 'crypto'
import { z } from 'zod'

const createProjectSchema = z.object({
  name: z.string({ message: 'กรุณากรอกชื่อโปรเจกต์ให้ครบถ้วน' })
    .trim()
    .min(1, 'กรุณากรอกชื่อโปรเจกต์ให้ครบถ้วน')
    .max(50, 'ชื่อโปรเจกต์ต้องมีความยาวไม่เกิน 50 ตัวอักษร'),
  description: z.string()
    .trim()
    .max(500, 'รายละเอียดโปรเจกต์ต้องมีความยาวไม่เกิน 500 ตัวอักษร')
    .nullable()
    .optional()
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
  const { name, description } = parseResult.data
  const normalizedDescription = description && description.length > 0 ? description : null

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

          // Seed default columns (To Do, Doing, Done)
          const defaults = [
            { title: 'To Do', position: 0 },
            { title: 'Doing', position: 1 },
            { title: 'Done', position: 2 }
          ]
          for (const item of defaults) {
            await tx.column.create({
              data: {
                projectId: newProject.id,
                title: item.title,
                position: item.position
              }
            })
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

    return { success: true, message: 'สร้างโปรเจกต์สำเร็จ!', project: result }
  } catch (error: any) {
    if (error.statusCode) throw error
    console.error('Create Project Error:', error)
    throw createError({
      statusCode: 500,
      message: error.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูลโปรเจกต์ลงฐานข้อมูล'
    })
  }
})
