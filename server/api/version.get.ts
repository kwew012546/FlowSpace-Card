// server/api/version.get.ts
import { APP_VERSION } from '~~/shared/changelog'

const SERVER_BOOT_ID =
  process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ||
  process.env.VERCEL_DEPLOYMENT_ID ||
  `local-${Date.now().toString(36)}`

export default defineEventHandler((event) => {
  setResponseHeader(event, 'Cache-Control', 'no-cache, no-store, must-revalidate')
  return {
    version: APP_VERSION,
    buildId: SERVER_BOOT_ID
  }
})
