import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DEFAULT_ROOT_DIR = path.resolve(__dirname, '..', '..')

let envLoaded = false

function parseEnvFileFallback(envPath: string): void {
  if (!fs.existsSync(envPath)) return
  const raw = fs.readFileSync(envPath, 'utf8')
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIndex = trimmed.indexOf('=')
    if (eqIndex <= 0) continue

    const key = trimmed.slice(0, eqIndex).trim()
    if (!key || process.env[key] !== undefined) continue

    let value = trimmed.slice(eqIndex + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
      (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
    ) {
      value = value.slice(1, -1)
    }
    process.env[key] = value
  }
}

export function loadProjectEnv(rootDir: string = DEFAULT_ROOT_DIR): void {
  if (envLoaded) return
  const envPath = path.join(rootDir, '.env')
  if (fs.existsSync(envPath)) {
    try {
      if (typeof process.loadEnvFile === 'function') {
        process.loadEnvFile(envPath)
      } else {
        parseEnvFileFallback(envPath)
      }
    } catch {
      parseEnvFileFallback(envPath)
    }
  }
  envLoaded = true
}

/**
 * Exact replica of server/utils/jwt.ts secret resolution.
 */
export function getJwtSecret(): string {
  loadProjectEnv()
  return (
    process.env.JWT_SECRET ||
    (process.env.DATABASE_URL
      ? crypto
          .createHash('sha256')
          .update(`flowspace-jwt:${process.env.DATABASE_URL}`)
          .digest('hex')
      : 'super-secret-fallback-key')
  )
}

export function getBaseUrl(): string {
  loadProjectEnv()
  return process.env.BASE_URL || 'http://localhost:3000'
}
