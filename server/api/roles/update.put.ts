// server/api/roles/update.put.ts
import { z } from 'zod'

const ALLOWED_PERMISSIONS = [
  'CREATE_TASK',
  'MOVE_TASK',
  'DELETE_TASK',
  'MANAGE_PROJECT',
  'INVITE_MEMBERS'
] as const

const updateRoleSchema = z.object({
  roleId: z.union([z.number(), z.string()])
    .transform(Number)
    .refine(n => Number.isInteger(n) && n > 0, 'รหัสยศไม่ถูกต้อง'),
  name: z.string({ message: 'กรุณาระบุชื่อยศ' })
    .trim()
    .min(1, 'กรุณาระบุชื่อยศ')
    .max(50, 'ชื่อยศต้องมีความยาวไม่เกิน 50 ตัวอักษร'),
  permissions: z.array(z.enum(ALLOWED_PERMISSIONS))
    .optional()
    .transform(arr => (arr !== undefined ? [...new Set(arr)] : undefined))
})

export default defineEventHandler(async (event) => {
  if (!event.context.auth?.user) {
    throw createError({ statusCode: 401, message: 'กรุณาเข้าสู่ระบบ' })
  }
  const userId = event.context.auth.user.id

  const body = await readBody(event)
  const parseResult = updateRoleSchema.safeParse(body)
  if (!parseResult.success) {
    throw createError({
      statusCode: 400,
      message: parseResult.error.issues?.[0]?.message || parseResult.error.message
    })
  }
  const { roleId, name, permissions } = parseResult.data

  try {
    // หาข้อมูลยศเดิมเพื่อหาไอดีโปรเจกต์
    const targetRole = await prisma.role.findUnique({ where: { id: roleId } })
    if (!targetRole) throw createError({ statusCode: 404, message: 'ไม่พบข้อมูลยศที่ต้องการแก้ไข' })

    const hasPerm = await checkPermission(userId, targetRole.projectId, 'MANAGE_PROJECT')
    if (!hasPerm) {
      throw createError({ statusCode: 403, message: 'คุณไม่มีอำนาจแก้ไขข้อมูลยศตำแหน่งนี้ ❌' })
    }

    // อัปเดตข้อมูลยศ (คง permissions เดิมหากไม่ได้ส่งมา)
    const updateData: { name: string; permissions?: string[] } = { name }
    if (permissions !== undefined) {
      updateData.permissions = permissions
    }

    const updatedRole = await prisma.role.update({
      where: { id: roleId },
      data: updateData
    })

    broadcastProjectUpdate(updatedRole.projectId, 'TEAM_UPDATED')

    return { success: true, message: 'อัปเดตยศเรียบร้อย!', data: updatedRole }
  } catch (error: any) {
    throw createError({ statusCode: error.statusCode || 500, message: error.message })
  }
})