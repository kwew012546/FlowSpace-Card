// app/composables/useWorkspaceNav.ts
// ศูนย์กลาง State ของ Workspace Layout & Single Unified Sidebar
// แชร์ข้อมูล User, Spaces (Projects), Inbox Notifications และสถานะ Sidebar ข้ามทุกหน้าแบบ Reactive
import { getStoredUserRaw, setStoredUser, clearStoredUser } from '~/utils/authStorage'

export interface WorkspaceUser {
  id: number
  email: string
  username: string
  role: string
}

export interface WorkspaceProjectItem {
  id: number
  name: string
  description: string | null
  ownerName: string
  isOwner: boolean
  taskCount?: number
  memberCount?: number
}

export interface WorkspaceNotificationItem {
  id: number
  type?: string
  projectId?: number | null
  taskId?: number | null
  link?: string | null
  title: string
  message: string
  isRead: boolean
  createdAt: string
}

export const useWorkspaceNav = () => {
  // เก็บสถานะย่อ/ขยาย Sidebar ใน Cookie เพื่อให้ SSR กับ Client ตรงกัน 100% (ไม่มี Layout Shift)
  const collapsedCookie = useCookie<boolean>('fs_sidebar_collapsed', {
    default: () => false,
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    path: '/'
  })

  const isSidebarCollapsed = useState<boolean>('fs-sidebar-collapsed', () => Boolean(collapsedCookie.value))
  const isMobileDrawerOpen = useState<boolean>('fs-mobile-drawer-open', () => false)
  const isCommandSearchOpen = useState<boolean>('fs-command-search-open', () => false)

  // Global Quick Modals (เรียกจาก Sidebar หรือ Ctrl+K ได้จากทุกหน้า)
  const isQuickCreateModalOpen = useState<boolean>('fs-quick-create-project-open', () => false)
  const isQuickJoinModalOpen = useState<boolean>('fs-quick-join-project-open', () => false)
  const isTemplateCenterOpen = useState<boolean>('fs-template-center-open', () => false)
  const isLogoutModalOpen = useState<boolean>('fs-logout-modal-open', () => false)

  // Shared Domain Data
  const currentUser = useState<WorkspaceUser | null>('fs-current-user', () => null)
  const projects = useState<WorkspaceProjectItem[]>('fs-workspace-projects', () => [])
  const isLoadingProjects = useState<boolean>('fs-workspace-projects-loading', () => false)
  const hasLoadedProjects = useState<boolean>('fs-workspace-projects-loaded', () => false)

  const notifications = useState<WorkspaceNotificationItem[]>('fs-workspace-notifications', () => [])
  const myTaskCount = useState<number>('fs-workspace-my-task-count', () => 0)

  const unreadNotificationCount = computed(() =>
    notifications.value.filter(n => !n.isRead).length
  )

  const toggleSidebarCollapsed = () => {
    const next = !isSidebarCollapsed.value
    isSidebarCollapsed.value = next
    collapsedCookie.value = next
  }

  const setSidebarCollapsed = (val: boolean) => {
    isSidebarCollapsed.value = val
    collapsedCookie.value = val
  }

  const refreshProjects = async () => {
    isLoadingProjects.value = true
    try {
      const res: any = await $fetch('/api/projects/list')
      if (res?.success && Array.isArray(res.projects)) {
        projects.value = res.projects
        hasLoadedProjects.value = true
      }
    } catch (err) {
      console.error('Failed to refresh workspace projects:', err)
    } finally {
      isLoadingProjects.value = false
    }
  }

  const refreshNotifications = async () => {
    try {
      const res: any = await $fetch('/api/notifications')
      if (res?.success && Array.isArray(res.data)) {
        notifications.value = res.data
      }
    } catch (err) {
      console.error('Failed to refresh notifications:', err)
    }
  }

  const refreshMyTaskCount = async () => {
    try {
      const res: any = await $fetch('/api/tasks/my?scope=mine')
      if (res?.success && res.summary) {
        myTaskCount.value = res.summary.total || 0
      }
    } catch (err) {
      // เงียบไว้หากโหลดนับไม่สำเร็จ (Fail-Safe)
    }
  }

  const initWorkspaceNav = async (forceRefresh = false) => {
    if (import.meta.server) return

    // Hydrate cached user instantly for snappy UI
    if (!currentUser.value) {
      try {
        const cached = getStoredUserRaw()
        if (cached) currentUser.value = JSON.parse(cached)
      } catch {}
    }

    try {
      const meRes: any = await $fetch('/api/auth/me')
      if (meRes?.success && meRes.user) {
        const changedUser = !currentUser.value || currentUser.value.id !== meRes.user.id
        currentUser.value = meRes.user
        setStoredUser(meRes.user)

        if (forceRefresh || changedUser || !hasLoadedProjects.value) {
          await Promise.all([
            refreshProjects(),
            refreshNotifications(),
            refreshMyTaskCount()
          ])
        } else {
          refreshNotifications()
        }
      }
    } catch (err: any) {
      if (err?.statusCode === 401 || err?.response?.status === 401) {
        clearStoredUser()
        currentUser.value = null
        projects.value = []
        notifications.value = []
        hasLoadedProjects.value = false
        navigateTo('/login')
      }
    }
  }

  const resetWorkspaceNav = () => {
    currentUser.value = null
    projects.value = []
    notifications.value = []
    myTaskCount.value = 0
    hasLoadedProjects.value = false
    isMobileDrawerOpen.value = false
    isCommandSearchOpen.value = false
    isTemplateCenterOpen.value = false
  }

  // สีไอคอนประจำโปรเจกต์แบบ Deterministic (สม่ำเสมอทุกหน้า)
  const getSpaceBadgeClass = (id: number) => {
    const palette = [
      'bg-amber-500 text-white',
      'bg-indigo-500 text-white',
      'bg-emerald-500 text-white',
      'bg-rose-500 text-white',
      'bg-sky-500 text-white',
      'bg-violet-500 text-white',
      'bg-teal-500 text-white',
      'bg-orange-500 text-white'
    ]
    return palette[Math.abs(Number(id) || 0) % palette.length]
  }

  return {
    isSidebarCollapsed,
    isMobileDrawerOpen,
    isCommandSearchOpen,
    isQuickCreateModalOpen,
    isQuickJoinModalOpen,
    isTemplateCenterOpen,
    isLogoutModalOpen,
    currentUser,
    projects,
    isLoadingProjects,
    hasLoadedProjects,
    notifications,
    unreadNotificationCount,
    myTaskCount,
    toggleSidebarCollapsed,
    setSidebarCollapsed,
    refreshProjects,
    refreshNotifications,
    refreshMyTaskCount,
    initWorkspaceNav,
    resetWorkspaceNav,
    getSpaceBadgeClass
  }
}
