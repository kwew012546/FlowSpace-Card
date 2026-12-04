// app/composables/useWorkspacePrefs.ts
// จัดการการตั้งค่า Workspace Sidebar, Compact Mode และ Accent Color แบบ SSR-Safe ผ่าน Cookie
// รองรับการกู้คืนค่าเริ่มต้นอัตโนมัติหาก Cookie เสียหาย (Malformed Cookie Recovery)

export type WorkspaceAccent = 'amber' | 'indigo' | 'emerald' | 'rose'

export interface WorkspacePrefs {
  showInbox: boolean
  showMyTasks: boolean
  showSpaces: boolean
  compactMode: boolean
  accent: WorkspaceAccent
}

const VALID_ACCENTS: readonly WorkspaceAccent[] = ['amber', 'indigo', 'emerald', 'rose']

export const DEFAULT_WORKSPACE_PREFS: WorkspacePrefs = {
  showInbox: true,
  showMyTasks: true,
  showSpaces: true,
  compactMode: false,
  accent: 'amber'
}

function normalizePrefs(raw: unknown): WorkspacePrefs {
  let obj: Record<string, unknown> | null = null

  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    obj = raw as Record<string, unknown>
  } else if (typeof raw === 'string' && raw.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        obj = parsed as Record<string, unknown>
      }
    } catch {
      return { ...DEFAULT_WORKSPACE_PREFS }
    }
  }

  if (!obj) {
    return { ...DEFAULT_WORKSPACE_PREFS }
  }

  const accent = typeof obj.accent === 'string' && VALID_ACCENTS.includes(obj.accent as WorkspaceAccent)
    ? (obj.accent as WorkspaceAccent)
    : DEFAULT_WORKSPACE_PREFS.accent

  return {
    showInbox: typeof obj.showInbox === 'boolean' ? obj.showInbox : DEFAULT_WORKSPACE_PREFS.showInbox,
    showMyTasks: typeof obj.showMyTasks === 'boolean' ? obj.showMyTasks : DEFAULT_WORKSPACE_PREFS.showMyTasks,
    showSpaces: typeof obj.showSpaces === 'boolean' ? obj.showSpaces : DEFAULT_WORKSPACE_PREFS.showSpaces,
    compactMode: typeof obj.compactMode === 'boolean' ? obj.compactMode : DEFAULT_WORKSPACE_PREFS.compactMode,
    accent
  }
}

export const useWorkspacePrefs = () => {
  const prefsCookie = useCookie<string | null>('fs_workspace_prefs', {
    default: () => null,
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    path: '/',
    decode: (val: string) => val,
    encode: (val: string | null) => (val == null ? '' : String(val))
  })

  const prefs = useState<WorkspacePrefs>('fs-workspace-prefs', () =>
    normalizePrefs(prefsCookie.value)
  )

  const isCustomizeSidebarOpen = useState<boolean>('fs-customize-sidebar-open', () => false)

  const persistPrefs = (next: WorkspacePrefs) => {
    prefs.value = next
    prefsCookie.value = JSON.stringify(next)
  }

  const updatePrefs = (partial: Partial<WorkspacePrefs>) => {
    const next = normalizePrefs({ ...prefs.value, ...partial })
    persistPrefs(next)
  }

  const togglePref = (key: 'showInbox' | 'showMyTasks' | 'showSpaces' | 'compactMode') => {
    updatePrefs({ [key]: !prefs.value[key] })
  }

  const setAccent = (accent: WorkspaceAccent) => {
    if (!VALID_ACCENTS.includes(accent)) return
    updatePrefs({ accent })
  }

  const resetPrefs = () => {
    const defaults = { ...DEFAULT_WORKSPACE_PREFS }
    persistPrefs(defaults)
  }

  return {
    prefs,
    isCustomizeSidebarOpen,
    updatePrefs,
    togglePref,
    setAccent,
    resetPrefs
  }
}
