<!-- app/components/AppSidebar.vue -->
<template>
  <!-- Mobile Drawer Backdrop -->
  <Transition name="fs-fade">
    <div
      v-if="isMobileDrawerOpen"
      @click="isMobileDrawerOpen = false"
      class="fixed inset-0 bg-stone-950/50 backdrop-blur-xs z-[110] lg:hidden"
      aria-hidden="true"
    />
  </Transition>

  <!-- Unified Sidebar: Desktop Full (260px) <-> Mini Icon Rail (68px) + Mobile Slide-Over Drawer (272px) -->
  <aside
    aria-label="แถบนำทางหลัก FlowSpace"
    class="fs-sidebar fixed lg:static inset-y-0 left-0 z-[120] lg:z-30 h-[100dvh] lg:h-full bg-[#fdfaf5] dark:bg-[#0b1120] border-r border-amber-200/80 dark:border-slate-800/90 flex flex-col select-none transition-[width,transform] duration-200 ease-out shrink-0 overflow-hidden"
    :class="[
      isMobileDrawerOpen ? 'translate-x-0 w-[272px] shadow-2xl' : '-translate-x-full lg:translate-x-0',
      isSidebarCollapsed ? 'lg:w-[68px]' : 'lg:w-[260px]'
    ]"
  >
    <!-- ==========================================
         ZONE 1: Sticky Top (Brand + Toggle + Search)
         ========================================== -->
    <div
      class="pt-3 pb-2.5 border-b border-amber-200/60 dark:border-slate-800/80 shrink-0 space-y-2.5"
      :class="isSidebarCollapsed ? 'px-3 lg:px-2' : 'px-3'"
    >
      <div
        class="flex items-center gap-2"
        :class="isSidebarCollapsed ? 'justify-between lg:flex-col lg:justify-center lg:gap-2' : 'justify-between'"
      >
        <NuxtLink
          to="/dashboard"
          @click="isMobileDrawerOpen = false"
          class="flex items-center gap-2.5 min-w-0 group focus:outline-none rounded-xl p-1"
          :class="isSidebarCollapsed ? '-ml-1 lg:ml-0 lg:p-0' : '-ml-1'"
          title="FlowSpace — หน้าภาพรวม"
        >
          <div class="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-sm shadow-amber-500/25 shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4" aria-hidden="true">
              <rect width="7" height="9" x="3" y="3" rx="1" />
              <rect width="7" height="5" x="14" y="3" rx="1" />
              <rect width="7" height="9" x="14" y="12" rx="1" />
              <rect width="7" height="5" x="3" y="16" rx="1" />
            </svg>
          </div>
          <div class="min-w-0" :class="isSidebarCollapsed ? 'lg:hidden' : ''">
            <span class="text-sm font-black tracking-tight text-stone-900 dark:text-white block leading-none truncate">
              FlowSpace
            </span>
            <span class="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider block mt-0.5">
              Workspace OS
            </span>
          </div>
        </NuxtLink>

        <!-- Desktop Collapse / Expand Toggle Button (stays at top for muscle memory) -->
        <button
          type="button"
          @click="toggleSidebarCollapsed"
          class="hidden lg:flex items-center justify-center rounded-xl text-stone-400 hover:text-amber-700 dark:hover:text-amber-300 hover:bg-amber-100/80 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          :class="isSidebarCollapsed ? 'w-10 h-9 border border-amber-200/70 dark:border-slate-700/80 bg-white/80 dark:bg-slate-900/80' : 'w-8 h-8'"
          :title="isSidebarCollapsed ? 'ขยายแถบข้าง (Ctrl+\\)' : 'ย่อเป็นแถบไอคอน (Ctrl+\\)'"
          :aria-label="isSidebarCollapsed ? 'ขยายแถบนำทางด้านข้าง' : 'ย่อแถบนำทางด้านข้าง'"
        >
          <svg
            v-if="!isSidebarCollapsed"
            xmlns="http://www.w3.org/2000/svg"
            class="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2.2"
            aria-hidden="true"
          >
            <path stroke-linecap="round" stroke-linejoin="round" d="m18.75 4.5-7.5 7.5 7.5 7.5m-6-15L5.25 12l7.5 7.5" />
          </svg>
          <svg
            v-else
            xmlns="http://www.w3.org/2000/svg"
            class="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2.2"
            aria-hidden="true"
          >
            <path stroke-linecap="round" stroke-linejoin="round" d="m5.25 4.5 7.5 7.5-7.5 7.5m6-15 7.5 7.5-7.5 7.5" />
          </svg>
        </button>

        <!-- Mobile Close Drawer Button (44x44 touch target) -->
        <button
          type="button"
          @click="isMobileDrawerOpen = false"
          class="lg:hidden flex items-center justify-center min-w-[44px] min-h-[44px] -mr-1 rounded-xl text-stone-500 hover:text-stone-800 dark:hover:text-white hover:bg-amber-100/60 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          aria-label="ปิดเมนู"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <!-- Quick Command Search Button (Ctrl+K) -->
      <button
        type="button"
        @click="openSearch"
        title="ค้นหาด่วน (Ctrl+K)"
        aria-label="ค้นหาด่วน (Ctrl+K)"
        class="min-h-[38px] rounded-xl bg-white/90 dark:bg-slate-900/90 hover:bg-white dark:hover:bg-slate-800/90 border border-amber-200/80 dark:border-slate-700/80 text-stone-500 dark:text-slate-400 hover:text-stone-800 dark:hover:text-slate-200 text-xs font-semibold flex items-center transition-all shadow-2xs cursor-pointer"
        :class="isSidebarCollapsed ? 'w-full px-2.5 py-1.5 justify-between gap-2 lg:w-10 lg:h-10 lg:mx-auto lg:px-0 lg:justify-center' : 'w-full px-2.5 py-1.5 justify-between gap-2'"
      >
        <span class="flex items-center gap-2 min-w-0">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-stone-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
          </svg>
          <span class="truncate" :class="isSidebarCollapsed ? 'lg:hidden' : ''">ค้นหาด่วน...</span>
        </span>
        <kbd
          class="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-bold text-stone-400 dark:text-slate-400 bg-stone-100 dark:bg-slate-800 border border-stone-200/80 dark:border-slate-700 rounded-md shrink-0"
          :class="isSidebarCollapsed ? 'lg:hidden' : ''"
        >
          Ctrl K
        </kbd>
      </button>
    </div>

    <!-- ==========================================
         ZONE 2: Personal Hub (Home Section)
         ========================================== -->
    <nav
      class="pt-2.5 pb-2 space-y-1 shrink-0"
      :class="isSidebarCollapsed ? 'px-2.5 lg:px-2' : 'px-2.5'"
      aria-label="เมนูส่วนตัว"
    >
      <p
        class="px-2.5 pb-0.5 text-[10px] font-extrabold uppercase tracking-wider text-stone-400 dark:text-slate-500"
        :class="isSidebarCollapsed ? 'lg:hidden' : ''"
      >
        Home
      </p>

      <!-- Dashboard -->
      <NuxtLink
        to="/dashboard"
        @click="isMobileDrawerOpen = false"
        title="ภาพรวม (Dashboard)"
        class="min-h-[40px] rounded-xl text-xs font-bold flex items-center transition-all relative"
        :class="[
          isSidebarCollapsed ? 'px-2.5 py-2 justify-between gap-2 lg:w-10 lg:h-10 lg:mx-auto lg:px-0 lg:justify-center' : 'px-2.5 py-2 justify-between gap-2',
          isRouteActive('/dashboard')
            ? 'bg-amber-100/90 dark:bg-amber-500/15 text-amber-950 dark:text-amber-300 shadow-2xs'
            : 'text-stone-600 dark:text-slate-300 hover:bg-amber-50/80 dark:hover:bg-slate-800/80 hover:text-stone-900 dark:hover:text-white'
        ]"
      >
        <span class="flex items-center gap-2.5 min-w-0">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 shrink-0" :class="isRouteActive('/dashboard') ? 'text-amber-600 dark:text-amber-400' : 'text-stone-400'" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
          </svg>
          <span class="truncate" :class="isSidebarCollapsed ? 'lg:hidden' : ''">ภาพรวม (Dashboard)</span>
        </span>
      </NuxtLink>

      <!-- Inbox -->
      <NuxtLink
        v-if="prefs.showInbox"
        to="/inbox"
        @click="isMobileDrawerOpen = false"
        :title="unreadNotificationCount > 0 ? `กล่องแจ้งเตือน (ยังไม่อ่าน ${unreadNotificationCount})` : 'กล่องแจ้งเตือน (Inbox)'"
        class="rounded-xl text-xs font-bold flex items-center transition-all relative"
        :class="[
          prefs.compactMode ? 'min-h-[34px] py-1.5' : 'min-h-[40px] py-2',
          isSidebarCollapsed ? 'px-2.5 justify-between gap-2 lg:w-10 lg:h-10 lg:mx-auto lg:px-0 lg:justify-center' : 'px-2.5 justify-between gap-2',
          isRouteActive('/inbox')
            ? 'bg-amber-100/90 dark:bg-amber-500/15 text-amber-950 dark:text-amber-300 shadow-2xs'
            : 'text-stone-600 dark:text-slate-300 hover:bg-amber-50/80 dark:hover:bg-slate-800/80 hover:text-stone-900 dark:hover:text-white'
        ]"
      >
        <span class="flex items-center gap-2.5 min-w-0">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 shrink-0" :class="isRouteActive('/inbox') ? 'text-amber-600 dark:text-amber-400' : 'text-stone-400'" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 13.5h3.86a2.25 2.25 0 0 1 2.012 1.244l.256.512a2.25 2.25 0 0 0 2.013 1.244h3.218a2.25 2.25 0 0 0 2.013-1.244l.256-.512a2.25 2.25 0 0 1 2.013-1.244h3.859m-19.5.338V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18v-4.162c0-.224-.034-.447-.1-.661L19.24 5.338a2.25 2.25 0 0 0-2.15-1.588H6.911a2.25 2.25 0 0 0-2.15 1.588L2.35 13.177a2.25 2.25 0 0 0-.1.661Z" />
          </svg>
          <span class="truncate" :class="isSidebarCollapsed ? 'lg:hidden' : ''">กล่องแจ้งเตือน (Inbox)</span>
        </span>
        <!-- Full Badge (Expanded & Mobile) -->
        <span
          v-if="unreadNotificationCount > 0"
          class="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center tabular-nums shrink-0"
          :class="isSidebarCollapsed ? 'lg:hidden' : ''"
        >
          {{ unreadNotificationCount > 99 ? '99+' : unreadNotificationCount }}
        </span>
        <!-- Mini Dot Badge (Collapsed Rail Only) -->
        <span
          v-if="unreadNotificationCount > 0 && isSidebarCollapsed"
          class="hidden lg:flex absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black items-center justify-center tabular-nums ring-2 ring-[#fdfaf5] dark:ring-[#0b1120]"
        >
          {{ unreadNotificationCount > 9 ? '9+' : unreadNotificationCount }}
        </span>
      </NuxtLink>

      <!-- My Tasks -->
      <NuxtLink
        v-if="prefs.showMyTasks"
        to="/my-tasks"
        @click="isMobileDrawerOpen = false"
        :title="myTaskCount > 0 ? `งานของฉัน (${myTaskCount} งาน)` : 'งานของฉัน (My Tasks)'"
        class="rounded-xl text-xs font-bold flex items-center transition-all relative"
        :class="[
          prefs.compactMode ? 'min-h-[34px] py-1.5' : 'min-h-[40px] py-2',
          isSidebarCollapsed ? 'px-2.5 justify-between gap-2 lg:w-10 lg:h-10 lg:mx-auto lg:px-0 lg:justify-center' : 'px-2.5 justify-between gap-2',
          isRouteActive('/my-tasks')
            ? 'bg-amber-100/90 dark:bg-amber-500/15 text-amber-950 dark:text-amber-300 shadow-2xs'
            : 'text-stone-600 dark:text-slate-300 hover:bg-amber-50/80 dark:hover:bg-slate-800/80 hover:text-stone-900 dark:hover:text-white'
        ]"
      >
        <span class="flex items-center gap-2.5 min-w-0">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 shrink-0" :class="isRouteActive('/my-tasks') ? 'text-amber-600 dark:text-amber-400' : 'text-stone-400'" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
          </svg>
          <span class="truncate" :class="isSidebarCollapsed ? 'lg:hidden' : ''">งานของฉัน (My Tasks)</span>
        </span>
        <span
          v-if="myTaskCount > 0"
          class="px-1.5 py-0.5 rounded-md bg-stone-200/70 dark:bg-slate-800 text-stone-600 dark:text-slate-300 text-[10px] font-extrabold tabular-nums shrink-0"
          :class="isSidebarCollapsed ? 'lg:hidden' : ''"
        >
          {{ myTaskCount }}
        </span>
      </NuxtLink>
    </nav>

    <!-- Divider -->
    <div class="mx-3 border-t border-amber-200/60 dark:border-slate-800/80 shrink-0"></div>

    <!-- ==========================================
         ZONE 3: Spaces / Projects (Scrollable)
         ========================================== -->
    <div
      class="flex-1 min-h-0 flex flex-col pt-2.5 pb-2 overflow-hidden"
      :class="isSidebarCollapsed ? 'px-2.5 lg:px-2' : 'px-2.5'"
    >
      <template v-if="prefs.showSpaces">
      <div
        class="flex items-center gap-1 pb-1.5 shrink-0"
        :class="isSidebarCollapsed ? 'justify-between px-2.5 lg:justify-center lg:px-0' : 'justify-between px-2.5'"
      >
        <button
          type="button"
          @click="isSpacesExpanded = !isSpacesExpanded"
          class="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-stone-400 dark:text-slate-500 hover:text-stone-700 dark:hover:text-slate-300 transition-colors cursor-pointer"
          :class="isSidebarCollapsed ? 'lg:hidden' : ''"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="w-3 h-3 transition-transform duration-150"
            :class="isSpacesExpanded ? 'rotate-90' : ''"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2.5"
            aria-hidden="true"
          >
            <path stroke-linecap="round" stroke-linejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
          </svg>
          <span>Spaces</span>
          <span v-if="projects.length > 0" class="text-[9px] font-bold text-stone-400/90 tabular-nums">({{ projects.length }})</span>
        </button>

        <!-- Quick + Trigger (Teleported Popover so it never clips in Mini Rail!) -->
        <button
          ref="addBtnRef"
          type="button"
          @click.stop="toggleAddMenu"
          class="rounded-lg flex items-center justify-center text-stone-400 hover:text-amber-700 dark:hover:text-amber-400 hover:bg-amber-100/80 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          :class="isSidebarCollapsed ? 'w-7 h-7 lg:w-10 lg:h-9 lg:rounded-xl lg:border lg:border-dashed lg:border-amber-300/80 dark:lg:border-slate-700' : 'w-7 h-7'"
          title="สร้างหรือเข้าร่วมโปรเจกต์"
          aria-label="สร้างหรือเข้าร่วมโปรเจกต์"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
        </button>
      </div>

      <!-- Scrollable Spaces List -->
      <div v-if="isSpacesExpanded || isSidebarCollapsed" class="flex-1 min-h-0 overflow-y-auto space-y-1 pr-0.5">
        <!-- Skeleton Loader -->
        <div v-if="isLoadingProjects && !hasLoadedProjects" class="space-y-1.5 px-1 py-1 animate-pulse">
          <div
            v-for="n in 4"
            :key="n"
            class="h-8 rounded-xl bg-stone-200/70 dark:bg-slate-800/80"
            :class="isSidebarCollapsed ? 'lg:w-9 lg:h-9 lg:mx-auto' : ''"
          ></div>
        </div>

        <!-- Quiet Empty State (Hidden in collapsed rail to avoid cramped text) -->
        <div
          v-else-if="projects.length === 0"
          class="px-3 py-4 text-center"
          :class="isSidebarCollapsed ? 'lg:hidden' : ''"
        >
          <p class="text-[11px] font-medium text-stone-400 dark:text-slate-500">
            ยังไม่มีโปรเจกต์ในพื้นที่ทำงาน
          </p>
        </div>

        <!-- Spaces List -->
        <NuxtLink
          v-for="project in projects"
          :key="project.id"
          :to="buildProjectUrl(project.id, project.name)"
          @click="isMobileDrawerOpen = false"
          class="min-h-[38px] rounded-xl text-xs font-bold flex items-center transition-all group"
          :class="[
            isSidebarCollapsed ? 'px-2.5 py-1.5 justify-between gap-2 lg:w-10 lg:h-10 lg:mx-auto lg:px-0 lg:justify-center' : 'px-2.5 py-1.5 justify-between gap-2',
            activeProjectId === project.id
              ? 'bg-amber-100/90 dark:bg-amber-500/15 text-amber-950 dark:text-amber-300 shadow-2xs ring-1 ring-amber-300/70 dark:ring-amber-500/30'
              : 'text-stone-600 dark:text-slate-300 hover:bg-amber-50/80 dark:hover:bg-slate-800/80 hover:text-stone-900 dark:hover:text-white'
          ]"
          :title="typeof project.taskCount === 'number' ? `${project.name} (${project.taskCount} งาน)` : project.name"
        >
          <span class="flex items-center gap-2.5 min-w-0">
            <span
              class="rounded-lg text-[11px] font-black flex items-center justify-center uppercase shrink-0 shadow-2xs transition-transform group-hover:scale-105"
              :class="[
                getSpaceBadgeClass(project.id),
                isSidebarCollapsed ? 'w-5 h-5 lg:w-7 lg:h-7' : 'w-5 h-5'
              ]"
            >
              {{ (project.name || 'P').charAt(0) }}
            </span>
            <span class="truncate" :class="isSidebarCollapsed ? 'lg:hidden' : ''">{{ project.name }}</span>
          </span>
          <span
            v-if="typeof project.taskCount === 'number' && project.taskCount > 0"
            class="text-[10px] font-bold px-1.5 py-0.5 rounded-md tabular-nums shrink-0"
            :class="[
              isSidebarCollapsed ? 'lg:hidden' : '',
              activeProjectId === project.id
                ? 'bg-amber-200/80 dark:bg-amber-500/25 text-amber-900 dark:text-amber-200'
                : 'text-stone-400 dark:text-slate-500 group-hover:text-stone-600 dark:group-hover:text-slate-300'
            ]"
          >
            {{ project.taskCount }}
          </span>
        </NuxtLink>
      </div>
      </template>
    </div>

    <!-- ==========================================
         ZONE 4: Sticky Bottom (Admin + Utility + Profile)
         ========================================== -->
    <div
      class="py-2.5 border-t border-amber-200/70 dark:border-slate-800/80 space-y-1.5 shrink-0 bg-[#faf5ec]/70 dark:bg-slate-950/40"
      :class="isSidebarCollapsed ? 'px-2.5 lg:px-2' : 'px-2.5'"
    >
      <!-- Super Admin Shortcut (Admin Only) -->
      <NuxtLink
        v-if="currentUser?.role === 'ADMIN'"
        to="/admin"
        @click="isMobileDrawerOpen = false"
        title="แผงควบคุม Admin"
        class="min-h-[38px] rounded-xl text-xs font-extrabold flex items-center transition-all"
        :class="[
          isSidebarCollapsed ? 'px-2.5 py-1.5 gap-2.5 lg:w-10 lg:h-10 lg:mx-auto lg:px-0 lg:justify-center' : 'px-2.5 py-1.5 gap-2.5',
          isRouteActive('/admin')
            ? 'bg-amber-500 text-white shadow-sm shadow-amber-500/20'
            : 'bg-amber-100/70 dark:bg-amber-500/10 text-amber-900 dark:text-amber-300 hover:bg-amber-200/70 dark:hover:bg-amber-500/20 border border-amber-200/80 dark:border-amber-500/25'
        ]"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
        </svg>
        <span class="truncate" :class="isSidebarCollapsed ? 'lg:hidden' : ''">แผงควบคุม Admin</span>
      </NuxtLink>

      <!-- Utility Row: Manual + Customize Sidebar + ThemeToggle -->
      <div
        class="flex items-center gap-1.5"
        :class="isSidebarCollapsed ? 'lg:flex-col lg:gap-1.5' : ''"
      >
        <a
          href="/manual.html"
          target="_blank"
          class="min-h-[38px] rounded-xl bg-white/80 dark:bg-slate-900/80 hover:bg-white dark:hover:bg-slate-800 border border-amber-200/70 dark:border-slate-700/80 text-stone-600 dark:text-slate-300 hover:text-amber-800 dark:hover:text-amber-300 text-xs font-bold flex items-center transition-all min-w-0"
          :class="isSidebarCollapsed ? 'flex-1 px-2.5 py-1.5 gap-2 lg:flex-none lg:w-10 lg:h-10 lg:px-0 lg:justify-center' : 'flex-1 px-2.5 py-1.5 gap-2'"
          title="เปิดคู่มือการใช้งานระบบ FlowSpace"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25" />
          </svg>
          <span class="truncate" :class="isSidebarCollapsed ? 'lg:hidden' : ''">คู่มือระบบ</span>
        </a>
        <button
          type="button"
          data-testid="customize-sidebar-btn"
          @click="openCustomizeSidebar"
          class="min-h-[38px] min-w-[38px] rounded-xl bg-white/80 dark:bg-slate-900/80 hover:bg-white dark:hover:bg-slate-800 border border-amber-200/70 dark:border-slate-700/80 text-stone-600 dark:text-slate-300 hover:text-amber-700 dark:hover:text-amber-300 flex items-center justify-center transition-all cursor-pointer shrink-0"
          :class="isSidebarCollapsed ? 'lg:w-10 lg:h-10' : ''"
          title="ปรับแต่งแถบข้างและธีม"
          aria-label="ปรับแต่งแถบข้างและธีม"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75" />
          </svg>
        </button>
        <ThemeToggle
          :class="isSidebarCollapsed ? '!min-h-[38px] !min-w-[38px] lg:!w-10 lg:!h-10 !px-2 !py-1.5' : '!min-h-[38px] !min-w-[38px] !px-2 !py-1.5'"
        />
      </div>

      <!-- Quiet Version / What's New Button -->
      <button
        type="button"
        data-testid="sidebar-whats-new-btn"
        @click="openWhatsNewFromSidebar"
        :title="`มีอะไรใหม่ (FlowSpace v${appVersion})`"
        class="w-full min-h-[32px] rounded-xl text-[11px] font-bold text-stone-500 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-300 hover:bg-amber-50/80 dark:hover:bg-slate-800/70 flex items-center transition-colors cursor-pointer"
        :class="isSidebarCollapsed ? 'px-2.5 justify-between lg:justify-center lg:px-0' : 'px-2.5 justify-between'"
      >
        <span class="inline-flex items-center gap-1.5 truncate">
          <span class="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" aria-hidden="true"></span>
          <span :class="isSidebarCollapsed ? 'lg:hidden' : ''">มีอะไรใหม่</span>
        </span>
        <span class="font-mono text-[10px] font-extrabold text-amber-700/90 dark:text-amber-400/90 tabular-nums" :class="isSidebarCollapsed ? 'lg:hidden' : ''">
          v{{ appVersion }}
        </span>
      </button>

      <!-- User Profile + Logout Strip -->
      <div
        class="flex items-center rounded-xl bg-white/85 dark:bg-slate-900/85 border border-amber-200/70 dark:border-slate-800"
        :class="isSidebarCollapsed ? 'justify-between gap-2 px-2 py-1.5 lg:flex-col lg:gap-1.5 lg:p-1.5' : 'justify-between gap-2 px-2 py-1.5'"
      >
        <div
          class="flex items-center gap-2 min-w-0"
          :title="`${currentUser?.username || 'User'} (${currentUser?.email || ''})`"
        >
          <div class="w-7 h-7 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 text-white text-xs font-black flex items-center justify-center uppercase shrink-0 shadow-xs">
            {{ (currentUser?.username || 'U').charAt(0) }}
          </div>
          <div class="min-w-0" :class="isSidebarCollapsed ? 'lg:hidden' : ''">
            <p class="text-xs font-extrabold text-stone-800 dark:text-slate-100 truncate leading-tight">
              {{ currentUser?.username || 'กำลังโหลด...' }}
            </p>
            <p class="text-[10px] font-medium text-stone-400 dark:text-slate-500 truncate leading-tight">
              {{ currentUser?.role === 'ADMIN' ? 'Super Admin' : (currentUser?.email || 'Member') }}
            </p>
          </div>
        </div>
        <button
          type="button"
          @click="isLogoutModalOpen = true"
          class="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-stone-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer shrink-0"
          title="ออกจากระบบ"
          aria-label="ออกจากระบบ"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" />
          </svg>
        </button>
      </div>
    </div>
  </aside>

  <!-- Teleported Quick + Popover (Never clipped by Sidebar overflow-hidden!) -->
  <Teleport to="body">
    <div
      v-if="isAddMenuOpen"
      @click="isAddMenuOpen = false"
      class="fixed inset-0 z-[150]"
    />
    <div
      v-if="isAddMenuOpen"
      :style="addMenuStyle"
      class="fixed w-52 bg-white dark:bg-slate-900 border border-amber-200/90 dark:border-slate-700 rounded-xl shadow-2xl p-1.5 z-[160] space-y-0.5"
    >
      <button
        type="button"
        @click="triggerQuickCreate"
        class="w-full min-h-[40px] px-2.5 py-2 rounded-lg text-xs font-bold text-stone-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-800 flex items-center gap-2 transition-colors cursor-pointer text-left"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-amber-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
        </svg>
        <span>สร้าง Space ใหม่</span>
      </button>
      <button
        type="button"
        data-testid="sidebar-open-templates"
        @click="triggerTemplateCenter"
        class="w-full min-h-[40px] px-2.5 py-2 rounded-lg text-xs font-bold text-stone-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-800 flex items-center gap-2 transition-colors cursor-pointer text-left"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-emerald-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z" />
        </svg>
        <span>เลือกจาก Template Center</span>
      </button>
      <button
        type="button"
        @click="triggerQuickJoin"
        class="w-full min-h-[40px] px-2.5 py-2 rounded-lg text-xs font-bold text-stone-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-slate-800 flex items-center gap-2 transition-colors cursor-pointer text-left"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-indigo-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1 1 21.75 8.25Z" />
        </svg>
        <span>เข้าร่วมด้วยรหัส 6 หลัก</span>
      </button>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const {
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
  unreadNotificationCount,
  myTaskCount,
  toggleSidebarCollapsed,
  getSpaceBadgeClass
} = useWorkspaceNav()

const { prefs, isCustomizeSidebarOpen } = useWorkspacePrefs()
const { appVersion, openWhatsNewManually } = useAppVersion()

const openWhatsNewFromSidebar = () => {
  isMobileDrawerOpen.value = false
  openWhatsNewManually()
}

const isSpacesExpanded = ref(true)
const isAddMenuOpen = ref(false)
const addBtnRef = ref<HTMLElement | null>(null)
const addMenuStyle = ref<{ top: string; left: string }>({ top: '180px', left: '76px' })

const activeProjectId = computed(() => {
  if (!route.path.startsWith('/project/')) return null
  const parsed = parseProjectId(route.params.id as string)
  return Number.isFinite(parsed) ? parsed : null
})

const isRouteActive = (path: string) => route.path === path

const toggleAddMenu = () => {
  if (isAddMenuOpen.value) {
    isAddMenuOpen.value = false
    return
  }
  if (addBtnRef.value && typeof window !== 'undefined') {
    const rect = addBtnRef.value.getBoundingClientRect()
    const popWidth = 208
    const openToRight = rect.right + popWidth + 12 < window.innerWidth
    const left = openToRight ? rect.right + 8 : Math.max(12, rect.left - popWidth + rect.width)
    const top = Math.min(rect.top, window.innerHeight - 120)
    addMenuStyle.value = { top: `${Math.max(12, top)}px`, left: `${left}px` }
  }
  isAddMenuOpen.value = true
}

const openSearch = () => {
  isMobileDrawerOpen.value = false
  isCommandSearchOpen.value = true
}

const openCustomizeSidebar = () => {
  isMobileDrawerOpen.value = false
  isCustomizeSidebarOpen.value = true
}

const triggerQuickCreate = () => {
  isAddMenuOpen.value = false
  isMobileDrawerOpen.value = false
  isQuickCreateModalOpen.value = true
}

const triggerQuickJoin = () => {
  isAddMenuOpen.value = false
  isMobileDrawerOpen.value = false
  isQuickJoinModalOpen.value = true
}

const triggerTemplateCenter = () => {
  isAddMenuOpen.value = false
  isMobileDrawerOpen.value = false
  isTemplateCenterOpen.value = true
}

// ปิด Mobile Drawer และ Popover อัตโนมัติเมื่อเปลี่ยนหน้าหรือพับ/กาง Sidebar
watch(() => route.fullPath, () => {
  isMobileDrawerOpen.value = false
  isAddMenuOpen.value = false
})

watch(isSidebarCollapsed, () => {
  isAddMenuOpen.value = false
})
</script>

<style scoped>
.fs-fade-enter-active,
.fs-fade-leave-active {
  transition: opacity 0.18s ease;
}
.fs-fade-enter-from,
.fs-fade-leave-to {
  opacity: 0;
}
</style>
