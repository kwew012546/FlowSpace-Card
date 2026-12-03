// app/composables/useTheme.ts
import { onMounted, computed } from 'vue'

export const useTheme = () => {
  // ใช้ Cookie เพื่อให้ Nuxt SSR อ่านค่าธีมได้ตรงกับ Client ลดอาการกระพริบ (FOUC / Hydration Mismatch)
  const themeCookie = useCookie<'light' | 'dark'>('flowspace_theme', {
    default: () => 'light',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    path: '/'
  })

  const theme = useState<'light' | 'dark'>('flowspace-theme', () =>
    themeCookie.value === 'dark' ? 'dark' : 'light'
  )

  const applyThemeToDom = (mode: 'light' | 'dark') => {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    if (mode === 'dark') {
      root.classList.add('dark')
      root.style.colorScheme = 'dark'
    } else {
      root.classList.remove('dark')
      root.style.colorScheme = 'light'
    }
  }

  const setTheme = (mode: 'light' | 'dark') => {
    theme.value = mode
    themeCookie.value = mode
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('flowspace_theme', mode)
      } catch (e) {}
    }
    applyThemeToDom(mode)
  }

  const toggleTheme = () => {
    const next = theme.value === 'dark' ? 'light' : 'dark'
    setTheme(next)
  }

  const initTheme = () => {
    if (typeof window === 'undefined') return
    try {
      const cookieVal = themeCookie.value
      const saved = localStorage.getItem('flowspace_theme') as 'light' | 'dark' | null
      if (cookieVal === 'dark' || cookieVal === 'light') {
        theme.value = cookieVal
      } else if (saved === 'dark' || saved === 'light') {
        theme.value = saved
        themeCookie.value = saved
      } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        theme.value = 'dark'
        themeCookie.value = 'dark'
      } else {
        theme.value = 'light'
      }
    } catch (e) {
      theme.value = 'light'
    }
    applyThemeToDom(theme.value)
  }

  onMounted(() => {
    initTheme()
  })

  return {
    theme,
    isDark: computed(() => theme.value === 'dark'),
    setTheme,
    toggleTheme,
    initTheme
  }
}
