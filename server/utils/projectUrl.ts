// server/utils/projectUrl.ts

const FEISTEL_KEYS = [0x5A3, 0x9E7, 0x3C9, 0x7F1] as const

const feistelRound = (x: number, k: number): number => {
  return (((Math.imul(x, 2999) + k) ^ (x >>> 3)) & 0xFFF)
}

export function encodeProjectId(id: number | string): string {
  const n = Number(id)
  if (!Number.isInteger(n) || n <= 0 || n >= 0xFFFFFF) {
    return String(id)
  }
  let L = (n >>> 12) & 0xFFF
  let R = n & 0xFFF
  for (const k of FEISTEL_KEYS) {
    const nextL = R
    const nextR = (L ^ feistelRound(R, k)) & 0xFFF
    L = nextL
    R = nextR
  }
  const encoded = ((L << 12) | R) >>> 0
  return `fs${encoded.toString(36).padStart(5, '0')}`
}

export function toProjectSlug(name?: string | null): string {
  const raw = String(name || '').trim().toLowerCase()
  if (!raw) return ''
  return raw
    .replace(/[^a-z0-9\u0E00-\u0E7F]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function buildProjectPath(projectId: number | string, taskId?: number | null): string {
  const base = `/project/${encodeProjectId(projectId)}`
  const numericTaskId = taskId !== null && taskId !== undefined ? Number(taskId) : NaN
  if (Number.isInteger(numericTaskId) && numericTaskId > 0) {
    return `${base}?taskId=${numericTaskId}`
  }
  return base
}

export function buildProjectUrl(id: number | string, name?: string | null): string {
  const shortHash = encodeProjectId(id)
  const slug = toProjectSlug(name)
  return slug ? `/project/${shortHash}-${slug}` : `/project/${shortHash}`
}
