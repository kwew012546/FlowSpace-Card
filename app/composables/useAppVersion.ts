// app/composables/useAppVersion.ts
import { APP_VERSION, CHANGELOG_ENTRIES, type ChangelogEntry } from '~~/shared/changelog'

const SEEN_VERSION_STORAGE_KEY = 'flowspace_seen_version'

function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map(n => Number.parseInt(n, 10) || 0)
  const pb = b.replace(/^v/i, '').split('.').map(n => Number.parseInt(n, 10) || 0)
  const len = Math.max(pa.length, pb.length)
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (diff !== 0) return diff
  }
  return 0
}

export function useAppVersion() {
  const isWhatsNewOpen = useState<boolean>('fs_whats_new_open', () => false)
  const previousSeenVersion = useState<string | null>('fs_prev_seen_version', () => null)
  const showAllHistory = useState<boolean>('fs_whats_new_show_all', () => false)
  const isUpdateAvailable = useState<boolean>('fs_pwa_update_available', () => false)

  const visibleEntries = computed<ChangelogEntry[]>(() => {
    if (showAllHistory.value || !previousSeenVersion.value) {
      return CHANGELOG_ENTRIES
    }
    const newer = CHANGELOG_ENTRIES.filter(
      entry => compareSemver(entry.version, previousSeenVersion.value!) > 0
    )
    return newer.length > 0 ? newer : CHANGELOG_ENTRIES
  })

  const hasHiddenOlderEntries = computed(() =>
    !showAllHistory.value && visibleEntries.value.length < CHANGELOG_ENTRIES.length
  )

  const checkWhatsNewOnWorkspace = () => {
    if (typeof window === 'undefined') return
    try {
      const seen = localStorage.getItem(SEEN_VERSION_STORAGE_KEY)
      if (!seen) {
        // ผู้ใช้ใหม่แกะกล่อง: บันทึกเวอร์ชันปัจจุบันเงียบๆ ไม่เด้งขวางการใช้งานครั้งแรก
        localStorage.setItem(SEEN_VERSION_STORAGE_KEY, APP_VERSION)
        return
      }
      if (compareSemver(APP_VERSION, seen) > 0) {
        previousSeenVersion.value = seen
        showAllHistory.value = false
        isWhatsNewOpen.value = true
      }
    } catch {
      // Ignore storage restrictions
    }
  }

  const openWhatsNewManually = () => {
    previousSeenVersion.value = null
    showAllHistory.value = true
    isWhatsNewOpen.value = true
  }

  const dismissWhatsNew = () => {
    isWhatsNewOpen.value = false
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(SEEN_VERSION_STORAGE_KEY, APP_VERSION)
      } catch {
        // Ignore storage restrictions
      }
    }
  }

  const markUpdateAvailable = () => {
    isUpdateAvailable.value = true
  }

  const applyAppUpdate = () => {
    if (typeof window !== 'undefined') {
      window.location.reload()
    }
  }

  return {
    appVersion: APP_VERSION,
    isWhatsNewOpen,
    previousSeenVersion,
    showAllHistory,
    isUpdateAvailable,
    visibleEntries,
    hasHiddenOlderEntries,
    checkWhatsNewOnWorkspace,
    openWhatsNewManually,
    dismissWhatsNew,
    markUpdateAvailable,
    applyAppUpdate
  }
}
