// server/api/projects/update.put.ts
import { z } from 'zod'

const updateProjectSchema = z.object({
  id: z.union([z.number(), z.string()])
    .transform(Number)
    .refine(n => Number.isInteger(n) && n > 0, 'รหัสโปรเจกต์ไม่ถูกต้อง'),
  name: z.string()
    .trim()
    .min(1, 'กรุณาระบุชื่อโปรเจกต์')
    .max(50, 'ชื่อโปรเจกต์ต้องมีความยาวไม่เกิน 50 ตัวอักษร')
    .optional(),
  description: z.string()
    .trim()
    .max(500, 'รายละเอียดโปรเจกต์ต้องมีความยาวไม่เกิน 500 ตัวอักษร')
    .nullable()
    .optional()
}).refine(data => data.name !== undefined || data.description !== undefined, {
  message: 'กรุณาระบุข้อมูลที่ต้องการแก้ไข'
})

export default defineEventHandler(async (event) => {
  if (!event.context.auth?.user) {
    throw createError({ statusCode: 401, message: 'กรุณาเข้าสู่ระบบ' })
  }
  const userIdToUse = event.context.auth.user.id

  const body = await readBody(event)
  const parseResult = updateProjectSchema.safeParse(body)
  if (!parseResult.success) {
    throw createError({
      statusCode: 400,
      message: parseResult.error.issues?.[0]?.message || parseResult.error.message
    })
  }

  const { id, name, description } = parseResult.data

  try {
    // 1. ตรวจสอบว่าโปรเจกต์มีอยู่จริง
    const project = await prisma.project.findUnique({
      where: { id }
    })

    if (!project) {
      throw createError({
        statusCode: 404,
        message: 'ไม่พบโปรเจกต์นี้ในระบบ'
      })
    }

    // ตรวจสอบสิทธิ์โดยใช้ระบบยศร่วมกับความเจ้าของโปรเจกต์
    const hasPerm = await checkPermission(userIdToUse, id, 'MANAGE_PROJECT')
    if (!hasPerm) {
      throw createError({
        statusCode: 403,
        message: 'คุณไม่มีสิทธิ์แก้ไขรายละเอียดโปรเจกต์นี้ ❌'
      })
    }

    // 2. อัปเดตข้อมูลโปรเจกต์ (คง description เดิมไว้เมื่อไม่ได้ส่งมาใน payload)
    const updateData: { name?: string; description?: string | null } = {}
    if (name !== undefined) {
      updateData.name = name
    }
    if (description !== undefined) {
      updateData.description = description && description.length > 0 ? description : null
    }

    const updatedProject = await prisma.project.update({
      where: { id },
      data: updateData
    })

    // บรอดแคสต์สัญญาณ Real-time เพื่อให้ทุกคนในโปรเจกต์เห็นชื่อโปรเจกต์ที่อัปเดตทันที
    broadcastProjectUpdate(id, 'TEAM_UPDATED')

    return {
      success: true,
      message: 'แก้ไขโปรเจกต์สำเร็จ!',
      project: updatedProject
    }
  } catch (error: any) {
    if (error.statusCode) throw error
    console.error('Update Project Error:', error)
    throw createError({
      statusCode: error.statusCode || 500,
      message: error.message || 'เกิดข้อผิดพลาดในการแก้ไขข้อมูลโปรเจกต์'
    })
  }
})