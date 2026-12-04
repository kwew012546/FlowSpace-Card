// server/utils/mentions.ts
import { prisma } from './prisma'

export const MAX_MENTION_RECIPIENTS = 10

const MENTION_PATTERN = /(?:^|[^a-zA-Z0-9_.+\-%@])@([a-zA-Z0-9_.\-\u0E00-\u0E7F]+)/g

export function extractMentionUsernames(content: string): string[] {
  if (!content) return []

  const regex = new RegExp(MENTION_PATTERN.source, 'g')
  const seen = new Set<string>()
  const usernames: string[] = []

  let match: RegExpExecArray | null
  while ((match = regex.exec(content)) !== null) {
    const raw = match[1] || ''
    const cleaned = raw.replace(/\.+$/, '')
    if (!cleaned) continue

    const normalized = cleaned.toLowerCase()
    if (seen.has(normalized)) continue

    seen.add(normalized)
    usernames.push(cleaned)
  }

  return usernames
}

export async function resolveMentionRecipients(
  projectId: number,
  authorId: number,
  usernames: string[]
): Promise<Array<{ id: number; username: string }>> {
  if (!usernames.length) return []

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: {
      owner: {
        select: { id: true, username: true, isBanned: true }
      },
      members: {
        select: {
          user: {
            select: { id: true, username: true, isBanned: true }
          }
        },
        orderBy: [{ joinedAt: 'asc' }, { userId: 'asc' }]
      }
    }
  })

  if (!project) return []

  // Deterministic resolution: Project owner first, then earliest joined member
  const candidateMap = new Map<string, { id: number; username: string }>()

  if (project.owner && !project.owner.isBanned) {
    const ownerKey = project.owner.username.trim().toLowerCase()
    if (ownerKey) {
      candidateMap.set(ownerKey, { id: project.owner.id, username: project.owner.username })
    }
  }

  for (const member of project.members) {
    if (!member.user || member.user.isBanned) continue
    const memberKey = member.user.username.trim().toLowerCase()
    if (memberKey && !candidateMap.has(memberKey)) {
      candidateMap.set(memberKey, { id: member.user.id, username: member.user.username })
    }
  }

  const recipients: Array<{ id: number; username: string }> = []
  const seenUserIds = new Set<number>()

  for (const rawUsername of usernames) {
    const key = rawUsername.trim().toLowerCase()
    if (!key) continue

    const candidate = candidateMap.get(key)
    if (!candidate) continue
    if (candidate.id === authorId) continue
    if (seenUserIds.has(candidate.id)) continue

    seenUserIds.add(candidate.id)
    recipients.push(candidate)

    if (recipients.length >= MAX_MENTION_RECIPIENTS) {
      break
    }
  }

  return recipients
}
