import fs from 'fs'
import path from 'path'

const ALLOWED_EXTENSION_MIME = new Map<string, string>([
  ['pdf', 'application/pdf'],
  ['png', 'image/png'],
  ['jpg', 'image/jpeg'],
  ['jpeg', 'image/jpeg'],
  ['gif', 'image/gif'],
  ['doc', 'application/msword'],
  ['docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  ['xls', 'application/vnd.ms-excel'],
  ['xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  ['ppt', 'application/vnd.ms-powerpoint'],
  ['pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  ['zip', 'application/zip'],
  ['txt', 'text/plain'],
  ['csv', 'text/csv']
])

/**
 * ตรวจสอบ Magic Bytes ของเนื้อไฟล์จริง (SEC-03) ป้องกันการปลอมแปลงนามสกุลไฟล์
 */
function hasValidFileSignature(extension: string, buf: Buffer): boolean {
  if (!buf || buf.length === 0) return false
  switch (extension) {
    case 'png':
      return buf.length >= 8 &&
        buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
        buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
    case 'jpg':
    case 'jpeg':
      return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff
    case 'gif':
      return buf.length >= 4 && buf.subarray(0, 4).toString('ascii') === 'GIF8'
    case 'pdf':
      return buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-'
    case 'zip':
    case 'docx':
    case 'xlsx':
    case 'pptx':
      // PK header (ZIP / OOXML)
      return buf.length >= 2 && buf[0] === 0x50 && buf[1] === 0x4b
    case 'doc':
    case 'xls':
    case 'ppt': {
      // OLE2 Compound Document หรือ ZIP/OOXML
      const isOle2 = buf.length >= 4 && buf[0] === 0xd0 && buf[1] === 0xcf && buf[2] === 0x11 && buf[3] === 0xe0
      const isZip = buf.length >= 2 && buf[0] === 0x50 && buf[1] === 0x4b
      return isOle2 || isZip
    }
    case 'txt':
    case 'csv':
      // ป้องกันไฟล์ไบนารี/executable ที่ปลอมเป็น .txt หรือ .csv (ตรวจไม่ให้มี null byte ในช่วงต้นไฟล์)
      return !buf.subarray(0, Math.min(buf.length, 8192)).includes(0x00)
    default:
      return false
  }
}

export default defineEventHandler(async (event) => {
  if (!event.context.auth?.user) {
    throw createError({ statusCode: 401, message: 'กรุณาเข้าสู่ระบบ' })
  }
  const userId = event.context.auth.user.id

  const parts = await readMultipartFormData(event)
  if (!parts || parts.length === 0) {
    throw createError({ statusCode: 400, message: 'ไม่พบไฟล์อัปโหลด' })
  }

  let taskId: number | null = null
  let fileData: any = null

  // อ่านฟิลด์ข้อมูลจาก multipart/form-data
  for (const part of parts) {
    if (part.name === 'taskId') {
      taskId = Number(part.data.toString())
    } else if (part.name === 'file') {
      fileData = part
    }
  }

  if (!taskId || !Number.isInteger(taskId) || taskId <= 0 || !fileData) {
    throw createError({ statusCode: 400, message: 'พารามิเตอร์ไม่ครบถ้วน (กรุณาระบุ taskId และไฟล์)' })
  }

  const task = await prisma.task.findUnique({ where: { id: taskId } })
  if (!task) {
    throw createError({ statusCode: 404, message: 'ไม่พบงานหลักที่ต้องการแนบไฟล์' })
  }

  // ตรวจสอบสิทธิ์ (ต้องมีสิทธิ์ CREATE_TASK, MANAGE_PROJECT, เป็นเจ้าของบอร์ด หรือเป็น Super Admin)
  const canUpload = await checkPermission(userId, task.projectId, 'CREATE_TASK')
  if (!canUpload) {
    throw createError({ statusCode: 403, message: 'คุณไม่มีสิทธิ์อัปโหลดไฟล์ในโปรเจกต์นี้ ❌' })
  }

  // ตรวจสอบขนาดไฟล์และประเภทไฟล์ป้องกัน RCE, DoS และ Path Traversal
  const maxSizeBytes = 30 * 1024 * 1024 // 30MB
  if (fileData.data.length > maxSizeBytes) {
    throw createError({ statusCode: 400, message: 'ขนาดไฟล์ต้องไม่เกิน 30MB ❌' })
  }

  // ตรวจสอบพื้นที่รวมของระบบ (Hard Safety Cap 8GB) ป้องกันค่าบริการส่วนเกิน 100%
  const quota = await checkStorageQuota(fileData.data.length)
  if (!quota.allowed) {
    throw createError({
      statusCode: 413,
      message: `พื้นที่จัดเก็บไฟล์ส่วนกลางเต็มโควต้าปลอดภัยแล้ว (ใช้งานไปแล้ว ${quota.currentGb} GB / 8.00 GB) กรุณาลบไฟล์เก่าออกก่อน ❌`
    })
  }

  const rawFilename = String(fileData.filename || 'unnamed').replace(/\\/g, '/')
  // ป้องกัน Path Traversal ดึงเฉพาะ basename
  const baseName = path.basename(rawFilename).replace(/\s+/g, '_')
  const extension = path.extname(baseName).toLowerCase().substring(1)
  if (!extension || !ALLOWED_EXTENSION_MIME.has(extension)) {
    throw createError({ statusCode: 400, message: 'ประเภทไฟล์ไม่ได้รับอนุญาต (ห้ามอัปโหลดโค้ดรันระบบ) ❌' })
  }

  if (!hasValidFileSignature(extension, fileData.data)) {
    throw createError({ statusCode: 400, message: 'เนื้อหาไฟล์ไม่ตรงกับนามสกุลที่ระบุ หรือไฟล์เสียหาย ❌' })
  }

  const safeMimeType = ALLOWED_EXTENSION_MIME.get(extension) || 'application/octet-stream'
  const safeName = `${Date.now()}-${baseName}`
  let storedFilePath = ''

  // 1. ลองอัปโหลดขึ้น Cloudflare R2 ก่อนหากมีการตั้งค่า (ฟรีแบนด์วิดท์ ไม่กินพื้นที่ Neon DB)
  if (isR2Configured()) {
    try {
      storedFilePath = await uploadToR2(safeName, fileData.data, safeMimeType)
    } catch (r2Err) {
      console.warn('[Upload] Cloudflare R2 upload failed, falling back to local storage:', r2Err)
    }
  }

  // 2. หากไม่ได้ตั้งค่า R2 หรือส่งไม่สำเร็จ ให้ Fallback เก็บในเครื่อง/Base64 ตามเดิม
  if (!storedFilePath) {
    storedFilePath = `/uploads/${safeName}`
    try {
      const uploadsDir = path.join(process.cwd(), 'public', 'uploads')
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true })
      }

      const fileFullPath = path.join(uploadsDir, safeName)
      fs.writeFileSync(fileFullPath, fileData.data)
    } catch {
      // shortcut: store <=4.5MB files as Data URL in Attachment.filePath TEXT column on read-only serverless disks, upgrade to S3/Blob for >4.5MB
      const maxServerlessBytes = 4.5 * 1024 * 1024
      if (fileData.data.length > maxServerlessBytes) {
        throw createError({
          statusCode: 400,
          message: 'บนระบบคลาวด์ขนาดไฟล์แนบต้องไม่เกิน 4.5MB (หรือเชื่อมต่อ Cloudflare R2 เพื่อรองรับไฟล์ขนาดใหญ่) ❌'
        })
      }
      storedFilePath = `data:${safeMimeType};base64,${fileData.data.toString('base64')}`
    }
  }

  const attachment = await prisma.attachment.create({
    data: {
      taskId,
      fileName: baseName,
      filePath: storedFilePath,
      fileSize: fileData.data.length
    }
  })

  // บันทึก Log ประวัติ
  await prisma.taskLog.create({
    data: {
      taskId,
      userId,
      action: 'UPDATED_TASK',
      details: `อัปโหลดไฟล์แนบ: "${baseName}"`
    }
  })

  broadcastProjectUpdate(task.projectId, 'TASKS_UPDATED')

  return { success: true, data: attachment }
})
