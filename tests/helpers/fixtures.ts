import fs from 'node:fs'
import path from 'node:path'
import bcrypt from 'bcrypt'
import { PrismaClient } from '@prisma/client'
import { loadProjectEnv } from './env'

loadProjectEnv()

let prismaInstance: PrismaClient | null = null

export function getPrisma(): PrismaClient {
  if (!prismaInstance) {
    prismaInstance = new PrismaClient()
  }
  return prismaInstance
}

export async function disconnectPrisma(): Promise<void> {
  if (prismaInstance) {
    await prismaInstance.$disconnect()
    prismaInstance = null
  }
}

export interface FixtureTracker {
  projectIds: number[]
  userIds: number[]
  attachmentPaths: string[]
}

export function createFixtureTracker(): FixtureTracker {
  return {
    projectIds: [],
    userIds: [],
    attachmentPaths: [],
  }
}

export function makeRunPrefix(tag: string): string {
  const cleanTag = tag.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 8) || 'run'
  const rand = Math.random().toString(36).slice(2, 6)
  return `__fs_e2e_${cleanTag}_${Date.now().toString(36)}_${rand}`
}

function buildSafeUsername(tag: string, suffix: string): string {
  const cleanTag = tag.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 6) || 'e2e'
  const cleanSuffix = suffix.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 6) || 'u'
  const rand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 5)
  const raw = `__fs_e2e_${cleanTag}_${cleanSuffix}_${rand}`
  return raw.slice(0, 30)
}

export interface CreateTestUserOptions {
  role?: 'USER' | 'ADMIN'
  isVerified?: boolean
  password?: string
  suffix?: string
  tracker?: FixtureTracker
}

export async function createTestUser(prefix: string, opts: CreateTestUserOptions = {}) {
  const prisma = getPrisma()
  const suffix = opts.suffix || 'u'
  const rand = Math.random().toString(36).slice(2, 7)
  const tagPart = prefix.replace(/^__fs_e2e_/, '').split('_')[0] || 't'
  const username = buildSafeUsername(tagPart, suffix)
  const email = `${prefix}_${suffix}_${rand}@e2e.flowspace.test`.toLowerCase()
  const plainPassword = opts.password || 'E2ePassword123!'
  const hashedPassword = await bcrypt.hash(plainPassword, 10)

  const user = await prisma.user.create({
    data: {
      username,
      email,
      password: hashedPassword,
      role: opts.role ?? 'USER',
      isVerified: opts.isVerified ?? true,
    },
  })

  if (opts.tracker) {
    opts.tracker.userIds.push(user.id)
  }

  return {
    ...user,
    plainPassword,
  }
}

export interface CreateTestProjectOptions {
  name?: string
  description?: string | null
  columns?: string[]
  tracker?: FixtureTracker
}

export async function createTestProject(
  ownerId: number,
  prefix: string,
  opts: CreateTestProjectOptions = {}
) {
  const prisma = getPrisma()
  const columnTitles = opts.columns ?? ['To Do', 'Doing', 'Done']
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
  const inviteCode = `E2E${rand}${Date.now().toString(36).slice(-3).toUpperCase()}`.slice(0, 10)
  const projectName = opts.name || `${prefix}_Board`

  const result = await prisma.$transaction(async (tx) => {
    const project = await tx.project.create({
      data: {
        name: projectName,
        description: opts.description === undefined ? null : opts.description,
        ownerId,
        inviteCode,
        isInviteActive: true,
      },
    })

    const columns = []
    for (let i = 0; i < columnTitles.length; i++) {
      const col = await tx.column.create({
        data: {
          projectId: project.id,
          title: columnTitles[i]!,
          position: i,
        },
      })
      columns.push(col)
    }

    const ownerMember = await tx.projectMember.create({
      data: {
        projectId: project.id,
        userId: ownerId,
      },
    })

    return { project, columns, ownerMember }
  })

  if (opts.tracker) {
    opts.tracker.projectIds.push(result.project.id)
  }

  return result
}

export async function addProjectMember(
  projectId: number,
  userId: number,
  permissions?: string[],
  roleName?: string
) {
  const prisma = getPrisma()
  let role = null

  if (permissions !== undefined) {
    role = await prisma.role.create({
      data: {
        projectId,
        name: roleName || `__fs_e2e_role_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        permissions,
      },
    })
  }

  const member = await prisma.projectMember.create({
    data: {
      projectId,
      userId,
      roleId: role ? role.id : null,
    },
  })

  return { member, role }
}

export async function cleanupRunFixtures(tracker: FixtureTracker): Promise<void> {
  const prisma = getPrisma()
  const projectIds = [...new Set(tracker.projectIds)]
  const userIds = [...new Set(tracker.userIds)]
  const attachmentPaths = [...new Set(tracker.attachmentPaths)]

  for (const relPath of attachmentPaths) {
    if (relPath.startsWith('/uploads/')) {
      const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads')
      const target = path.resolve(process.cwd(), 'public', relPath.replace(/^\/+/, ''))
      if (target.startsWith(uploadsDir + path.sep) && fs.existsSync(target)) {
        try {
          fs.unlinkSync(target)
        } catch {
          // Best-effort local file cleanup
        }
      }
    }
  }

  if (projectIds.length > 0) {
    await prisma.project
      .deleteMany({
        where: { id: { in: projectIds } },
      })
      .catch(() => {})
  }

  if (userIds.length > 0) {
    await prisma.notification
      .deleteMany({
        where: { userId: { in: userIds } },
      })
      .catch(() => {})
    await prisma.user
      .deleteMany({
        where: { id: { in: userIds } },
      })
      .catch(() => {})
  }

  tracker.projectIds.length = 0
  tracker.userIds.length = 0
  tracker.attachmentPaths.length = 0
}
