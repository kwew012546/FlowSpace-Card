<!-- app/components/TemplateCenterModal.vue -->
<template>
  <Teleport to="body">
    <div
      v-if="isTemplateCenterOpen"
      @click.self="closeModal"
      class="fixed inset-0 z-[185] bg-stone-950/65 sm:backdrop-blur-xs flex items-center justify-center p-0 sm:p-4 overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label="ศูนย์รวมเทมเพลต FlowSpace"
    >
      <div
        data-testid="template-center-modal"
        class="w-full max-w-5xl h-[100dvh] sm:h-[86dvh] bg-[#fdfaf5] dark:bg-[#0b1120] sm:border border-amber-200/90 dark:border-slate-700/90 rounded-none sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col text-stone-800 dark:text-slate-100"
      >
        <!-- Top Modal Header -->
        <div class="px-4 sm:px-5 py-3.5 border-b border-amber-200/70 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 flex items-center justify-between gap-3 shrink-0">
          <div class="flex items-center gap-2.5 min-w-0">
            <button
              v-if="selectedTemplate"
              type="button"
              data-testid="template-back-btn"
              @click="clearSelection"
              class="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-stone-700 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-[background-color,transform] duration-150 ease-out active:scale-[0.98] shrink-0"
            >
              <span aria-hidden="true">←</span>
              <span>คลังเทมเพลต</span>
            </button>
            <div v-else class="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z" />
              </svg>
            </div>
            <div class="min-w-0">
              <h2 class="text-sm sm:text-base font-black text-stone-900 dark:text-white truncate [text-wrap:balance]">
                {{ selectedTemplate ? selectedTemplate.name : 'Template Center — ศูนย์รวมเทมเพลต' }}
              </h2>
              <p class="text-[11px] text-stone-500 dark:text-slate-400 truncate">
                {{ selectedTemplate ? selectedTemplate.tagline : 'เลือกโครงสร้าง Space (4 มุมมอง) หรือ Task Checklist สำเร็จรูปพร้อมใช้ทันที' }}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="template-close-btn"
            @click="closeModal"
            class="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-stone-400 hover:text-stone-700 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            aria-label="ปิดศูนย์รวมเทมเพลต"
          >
            ✕
          </button>
        </div>

        <!-- ================================================================
             MODE 1: GALLERY VIEW (2-Column Filter Rail + Visual Card Grid)
             ================================================================ -->
        <div v-if="!selectedTemplate" class="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          <!-- Left Filter Sidebar (Desktop) -->
          <aside class="hidden md:flex w-[236px] shrink-0 border-r border-amber-200/70 dark:border-slate-800 bg-[#faf5ec]/80 dark:bg-slate-950/50 p-3.5 flex-col gap-4 overflow-y-auto">
            <!-- Scope / Type -->
            <div class="space-y-1">
              <p class="px-2 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-stone-400 dark:text-slate-500">
                ประเภทเทมเพลต
              </p>
              <button
                v-for="tab in scopeTabs"
                :key="tab.id"
                type="button"
                :data-testid="`template-scope-${tab.id}`"
                @click="activeScope = tab.id"
                class="w-full min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-[background-color,color] duration-150 ease-out"
                :class="activeScope === tab.id
                  ? 'bg-amber-100/90 dark:bg-amber-500/15 text-amber-950 dark:text-amber-300'
                  : 'text-stone-600 dark:text-slate-300 hover:bg-amber-50/70 dark:hover:bg-slate-800/70'"
              >
                <span class="truncate">{{ tab.label }}</span>
                <span class="text-[10px] font-extrabold tabular-nums opacity-75">{{ tab.count }}</span>
              </button>
            </div>

            <!-- Categories (Use Cases) -->
            <div class="space-y-1 border-t border-amber-200/60 dark:border-slate-800 pt-3">
              <p class="px-2 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-stone-400 dark:text-slate-500">
                สายงาน (Use Cases)
              </p>
              <button
                type="button"
                @click="activeCategory = 'all'"
                class="w-full min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold flex items-center justify-between cursor-pointer transition-colors"
                :class="activeCategory === 'all'
                  ? 'bg-stone-200/80 dark:bg-slate-800 text-stone-900 dark:text-white'
                  : 'text-stone-600 dark:text-slate-400 hover:bg-stone-100 dark:hover:bg-slate-800/50'"
              >
                <span>ทุกสายงาน</span>
                <span class="text-[10px] tabular-nums">{{ ALL_TEMPLATES.length }}</span>
              </button>
              <button
                v-for="cat in TEMPLATE_CATEGORIES"
                :key="cat.id"
                type="button"
                :data-testid="`template-cat-${cat.id}`"
                @click="activeCategory = activeCategory === cat.id ? 'all' : cat.id"
                class="w-full min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-colors"
                :class="activeCategory === cat.id
                  ? 'bg-stone-200/80 dark:bg-slate-800 text-stone-900 dark:text-white'
                  : 'text-stone-600 dark:text-slate-400 hover:bg-stone-100 dark:hover:bg-slate-800/50'"
              >
                <span class="flex items-center gap-2 min-w-0">
                  <span class="w-2 h-2 rounded-full shrink-0" :style="{ backgroundColor: cat.accentHex }"></span>
                  <span class="truncate">{{ cat.label }}</span>
                </span>
                <span class="text-[10px] tabular-nums opacity-70">{{ countByCategory(cat.id) }}</span>
              </button>
            </div>

            <!-- Default View Filter -->
            <div v-if="activeScope !== 'task'" class="space-y-1.5 border-t border-amber-200/60 dark:border-slate-800 pt-3">
              <p class="px-2 text-[10px] font-extrabold uppercase tracking-wider text-stone-400 dark:text-slate-500">
                มุมมองเริ่มต้น (View)
              </p>
              <div class="grid grid-cols-2 gap-1.5 px-1">
                <button
                  v-for="v in viewOptions"
                  :key="v.id"
                  type="button"
                  :data-testid="`template-view-${v.id}`"
                  @click="activeViewFilter = activeViewFilter === v.id ? 'all' : v.id"
                  class="min-h-[34px] px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer"
                  :class="activeViewFilter === v.id
                    ? 'bg-amber-500 border-amber-500 text-white'
                    : 'bg-white dark:bg-slate-900 border-stone-200 dark:border-slate-700 text-stone-600 dark:text-slate-300 hover:border-amber-300'"
                >
                  {{ v.label }}
                </button>
              </div>
            </div>

            <!-- Complexity Filter -->
            <div class="space-y-1.5 border-t border-amber-200/60 dark:border-slate-800 pt-3">
              <p class="px-2 text-[10px] font-extrabold uppercase tracking-wider text-stone-400 dark:text-slate-500">
                ระดับความซับซ้อน
              </p>
              <div class="flex flex-wrap gap-1.5 px-1">
                <button
                  v-for="lvl in complexityOptions"
                  :key="lvl.id"
                  type="button"
                  @click="activeComplexity = activeComplexity === lvl.id ? 'all' : lvl.id"
                  class="min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer"
                  :class="activeComplexity === lvl.id
                    ? 'bg-stone-900 dark:bg-white text-white dark:text-slate-900 border-stone-900 dark:border-white'
                    : 'bg-white dark:bg-slate-900 border-stone-200 dark:border-slate-700 text-stone-600 dark:text-slate-300'"
                >
                  {{ lvl.label }}
                </button>
              </div>
            </div>
          </aside>

          <!-- Right Main Catalog Area -->
          <div class="flex-1 min-w-0 flex flex-col overflow-hidden">
            <!-- Search & Mobile Filter Chips -->
            <div class="p-3.5 sm:p-4 border-b border-amber-200/60 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 space-y-2.5 shrink-0">
              <div class="relative">
                <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                </svg>
                <input
                  v-model="searchQuery"
                  data-testid="template-search-input"
                  type="text"
                  placeholder="ค้นหาเทมเพลต เช่น Sprint, Content, CRM, Event, Bug, อ่านหนังสือ..."
                  class="w-full min-h-[42px] pl-10 pr-9 py-2 rounded-xl bg-white dark:bg-slate-950 border border-stone-200 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:outline-none focus:border-amber-500"
                />
                <button
                  v-if="searchQuery"
                  type="button"
                  @click="searchQuery = ''"
                  class="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg text-stone-400 hover:text-stone-700 flex items-center justify-center cursor-pointer"
                  aria-label="ล้างคำค้นหา"
                >
                  ✕
                </button>
              </div>

              <!-- Mobile Compact Scope & Category Tabs (Zero horizontal page overflow) -->
              <div class="flex md:hidden items-center gap-1.5 overflow-x-auto pb-0.5 overscroll-x-contain">
                <button
                  v-for="tab in scopeTabs"
                  :key="tab.id"
                  type="button"
                  @click="activeScope = tab.id"
                  class="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  :class="activeScope === tab.id
                    ? 'bg-amber-500 text-white'
                    : 'bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-stone-600 dark:text-slate-300'"
                >
                  {{ tab.label }} ({{ tab.count }})
                </button>
              </div>
              <div class="flex md:hidden items-center gap-1.5 overflow-x-auto pb-0.5 overscroll-x-contain">
                <button
                  type="button"
                  @click="activeCategory = 'all'"
                  class="min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  :class="activeCategory === 'all'
                    ? 'bg-stone-900 dark:bg-white text-white dark:text-slate-900'
                    : 'bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-stone-600 dark:text-slate-300'"
                >
                  ทุกสายงาน
                </button>
                <button
                  v-for="cat in TEMPLATE_CATEGORIES"
                  :key="cat.id"
                  type="button"
                  @click="activeCategory = activeCategory === cat.id ? 'all' : cat.id"
                  class="min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
                  :class="activeCategory === cat.id
                    ? 'bg-stone-900 dark:bg-white text-white dark:text-slate-900'
                    : 'bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-stone-600 dark:text-slate-300'"
                >
                  <span class="w-2 h-2 rounded-full shrink-0" :style="{ backgroundColor: cat.accentHex }"></span>
                  <span>{{ cat.shortLabel }}</span>
                </button>
              </div>
            </div>

            <!-- Cards Grid -->
            <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 sm:p-5">
              <div class="flex items-center justify-between gap-2 mb-3">
                <p class="text-xs font-extrabold text-stone-500 dark:text-slate-400 tabular-nums">
                  พบ {{ filteredTemplates.length }} เทมเพลต
                </p>
                <button
                  v-if="hasActiveFilters"
                  type="button"
                  @click="resetFilters"
                  class="text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                >
                  ล้างตัวกรองทั้งหมด
                </button>
              </div>

              <!-- Empty Search State -->
              <div
                v-if="filteredTemplates.length === 0"
                class="rounded-2xl border border-dashed border-amber-300/80 dark:border-slate-700 bg-white/80 dark:bg-slate-900/60 p-10 text-center space-y-3"
              >
                <p class="text-sm font-extrabold text-stone-800 dark:text-white">ไม่พบเทมเพลตที่ตรงกับเงื่อนไข</p>
                <p class="text-xs text-stone-500 dark:text-slate-400">ลองเปลี่ยนคำค้นหาหรือล้างตัวกรองเพื่อดูเทมเพลตทั้งหมด 24 แบบ</p>
                <button
                  type="button"
                  @click="resetFilters"
                  class="min-h-[40px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold cursor-pointer"
                >
                  ล้างตัวกรองทั้งหมด
                </button>
              </div>

              <!-- Template Cards -->
              <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <button
                  v-for="tpl in filteredTemplates"
                  :key="tpl.id"
                  type="button"
                  :data-testid="`template-card-${tpl.id}`"
                  @click="selectTemplate(tpl)"
                  class="group text-left rounded-2xl bg-white dark:bg-slate-900/95 border border-stone-200/90 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-500/70 shadow-2xs hover:shadow-md overflow-hidden flex flex-col cursor-pointer transition-[transform,border-color,box-shadow] duration-150 ease-out hover:-translate-y-0.5 active:scale-[0.99]"
                >
                  <!-- Visual Mini-Wireframe Header (5 Distinct Styles: Board / List / Calendar / Overview / Task) -->
                  <div class="h-28 w-full p-2.5 bg-stone-50/90 dark:bg-slate-950/80 border-b border-stone-100 dark:border-slate-800/90 relative overflow-hidden">
                    <!-- Top Accent Bar -->
                    <div class="absolute top-0 inset-x-0 h-1" :style="{ backgroundColor: tpl.accentHex }"></div>

                    <!-- Badge: Kind / View -->
                    <span class="absolute top-2 right-2 px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-white/95 dark:bg-slate-900/95 border border-stone-200/80 dark:border-slate-700 text-stone-600 dark:text-slate-300 shadow-2xs">
                      {{ tpl.kind === 'task' ? 'Task Checklist' : VIEW_LABELS[tpl.defaultView] }}
                    </span>

                    <!-- STYLE 1: BOARD WIREFRAME -->
                    <div v-if="tpl.kind === 'space' && tpl.defaultView === 'board'" class="h-full pt-2 flex gap-1.5 items-stretch">
                      <div
                        v-for="(col, cIdx) in tpl.columns.slice(0, 4)"
                        :key="cIdx"
                        class="flex-1 rounded-lg bg-white dark:bg-slate-900 border border-stone-200/70 dark:border-slate-800 p-1.5 flex flex-col gap-1"
                      >
                        <div class="h-1.5 rounded-full w-3/4" :style="{ backgroundColor: cIdx === 0 ? tpl.accentHex : 'rgba(148,163,184,0.45)' }"></div>
                        <div class="h-3.5 rounded bg-stone-100 dark:bg-slate-800/90"></div>
                        <div v-if="cIdx < 3" class="h-3 rounded bg-stone-100/70 dark:bg-slate-800/60"></div>
                      </div>
                    </div>

                    <!-- STYLE 2: LIST WIREFRAME -->
                    <div v-else-if="tpl.kind === 'space' && tpl.defaultView === 'list'" class="h-full pt-2 flex flex-col justify-center gap-1.5">
                      <div
                        v-for="row in 3"
                        :key="row"
                        class="h-5 rounded-lg bg-white dark:bg-slate-900 border border-stone-200/70 dark:border-slate-800 px-2 flex items-center justify-between gap-2"
                      >
                        <span class="flex items-center gap-1.5 min-w-0 flex-1">
                          <span class="w-2 h-2 rounded-full shrink-0" :style="{ backgroundColor: row === 1 ? tpl.accentHex : 'rgba(148,163,184,0.6)' }"></span>
                          <span class="h-1.5 rounded-full bg-stone-300/80 dark:bg-slate-700" :class="row === 1 ? 'w-3/4' : row === 2 ? 'w-1/2' : 'w-2/3'"></span>
                        </span>
                        <span class="h-2.5 w-8 rounded-full bg-stone-100 dark:bg-slate-800 shrink-0"></span>
                      </div>
                    </div>

                    <!-- STYLE 3: CALENDAR WIREFRAME -->
                    <div v-else-if="tpl.kind === 'space' && tpl.defaultView === 'calendar'" class="h-full pt-2 flex flex-col gap-1">
                      <div class="grid grid-cols-7 gap-1 flex-1">
                        <div
                          v-for="day in 14"
                          :key="day"
                          class="rounded bg-white dark:bg-slate-900 border border-stone-200/60 dark:border-slate-800 p-0.5 flex flex-col justify-end"
                        >
                          <span
                            v-if="day === 3 || day === 6 || day === 10 || day === 12"
                            class="h-1.5 rounded-full w-full"
                            :style="{ backgroundColor: day === 3 || day === 10 ? tpl.accentHex : 'rgba(148,163,184,0.55)' }"
                          ></span>
                        </div>
                      </div>
                    </div>

                    <!-- STYLE 4: OVERVIEW / KPI WIREFRAME -->
                    <div v-else-if="tpl.kind === 'space' && tpl.defaultView === 'overview'" class="h-full pt-2 flex flex-col justify-between gap-1.5">
                      <div class="grid grid-cols-3 gap-1.5">
                        <div v-for="k in 3" :key="k" class="h-9 rounded-lg bg-white dark:bg-slate-900 border border-stone-200/70 dark:border-slate-800 p-1.5 flex flex-col justify-between">
                          <span class="h-1.5 w-1/2 rounded-full bg-stone-200 dark:bg-slate-700"></span>
                          <span class="h-2.5 w-2/3 rounded-full" :style="{ backgroundColor: k === 1 ? tpl.accentHex : 'rgba(148,163,184,0.45)' }"></span>
                        </div>
                      </div>
                      <div class="h-5 rounded-lg bg-white dark:bg-slate-900 border border-stone-200/70 dark:border-slate-800 px-2 flex items-center">
                        <div class="w-full h-2 rounded-full bg-stone-100 dark:bg-slate-800 overflow-hidden">
                          <div class="h-full w-2/3 rounded-full" :style="{ backgroundColor: tpl.accentHex }"></div>
                        </div>
                      </div>
                    </div>

                    <!-- STYLE 5: TASK CHECKLIST WIREFRAME -->
                    <div v-else class="h-full pt-2 rounded-lg bg-white dark:bg-slate-900 border border-stone-200/70 dark:border-slate-800 p-2 flex flex-col justify-between">
                      <div class="flex items-center gap-1.5">
                        <span class="w-3 h-3 rounded flex items-center justify-center text-[8px] text-white font-black" :style="{ backgroundColor: tpl.accentHex }">✓</span>
                        <span class="h-2 w-2/3 rounded-full bg-stone-300 dark:bg-slate-600"></span>
                      </div>
                      <div class="space-y-1">
                        <div v-for="c in 3" :key="c" class="flex items-center gap-1.5">
                          <span class="w-2.5 h-2.5 rounded-xs border border-stone-300 dark:border-slate-600 shrink-0"></span>
                          <span class="h-1.5 rounded-full bg-stone-200 dark:bg-slate-700" :class="c === 1 ? 'w-4/5' : c === 2 ? 'w-3/5' : 'w-2/3'"></span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- Card Body -->
                  <div class="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                    <div>
                      <div class="flex items-center justify-between gap-1.5 mb-1">
                        <h3 class="text-xs sm:text-sm font-extrabold text-stone-900 dark:text-white group-hover:text-amber-700 dark:group-hover:text-amber-300 transition-colors line-clamp-1">
                          {{ tpl.name }}
                        </h3>
                        <span v-if="tpl.featured" class="text-[10px] shrink-0" title="แนะนำ">⭐</span>
                      </div>
                      <p class="text-[11px] text-stone-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                        {{ tpl.tagline }}
                      </p>
                    </div>

                    <div class="flex items-center justify-between gap-2 pt-2 border-t border-stone-100 dark:border-slate-800/80 text-[10px] font-bold text-stone-500 dark:text-slate-400 tabular-nums">
                      <span v-if="tpl.kind === 'space'">
                        {{ tpl.columns.length }} คอลัมน์ • {{ tpl.labels.length }} ป้ายสี
                      </span>
                      <span v-else>
                        {{ tpl.subtasks.length }} ข้อย่อย (Checklist)
                      </span>
                      <span class="px-1.5 py-0.5 rounded bg-stone-100 dark:bg-slate-800 text-stone-600 dark:text-slate-300">
                        {{ COMPLEXITY_LABELS[tpl.complexity] }}
                      </span>
                    </div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- ================================================================
             MODE 2: TEMPLATE DETAIL PREVIEW & CREATE FORM
             ================================================================ -->
        <div v-else class="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto overscroll-contain lg:overflow-hidden">
          <!-- Left: What's Included Preview -->
          <div class="lg:col-span-7 p-4 sm:p-6 lg:overflow-y-auto space-y-5 border-b lg:border-b-0 lg:border-r border-amber-200/70 dark:border-slate-800">
            <!-- Meta Badges -->
            <div class="flex flex-wrap items-center gap-2">
              <span
                class="px-2.5 py-1 rounded-lg text-[11px] font-extrabold text-white"
                :style="{ backgroundColor: selectedTemplate.accentHex }"
              >
                {{ selectedTemplate.kind === 'task' ? 'Task Template' : `Space • ${VIEW_LABELS[selectedTemplate.defaultView]} View` }}
              </span>
              <span class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-stone-100 dark:bg-slate-800 text-stone-700 dark:text-slate-200">
                {{ getCategoryLabel(selectedTemplate.category) }}
              </span>
              <span class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-stone-100 dark:bg-slate-800 text-stone-600 dark:text-slate-300">
                ระดับ: {{ COMPLEXITY_LABELS[selectedTemplate.complexity] }}
              </span>
            </div>

            <p class="text-xs sm:text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
              {{ selectedTemplate.description }}
            </p>

            <!-- Space Template Details -->
            <template v-if="selectedTemplate.kind === 'space'">
              <div class="space-y-2">
                <h3 class="text-[11px] font-extrabold uppercase tracking-wider text-stone-400 dark:text-slate-500">
                  ลำดับคอลัมน์ที่จะสร้าง ({{ selectedTemplate.columns.length }} คอลัมน์)
                </h3>
                <div class="flex flex-wrap items-center gap-1.5">
                  <template v-for="(col, idx) in selectedTemplate.columns" :key="col">
                    <span class="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-700 text-xs font-bold text-stone-800 dark:text-slate-100">
                      {{ col }}
                    </span>
                    <span v-if="idx < selectedTemplate.columns.length - 1" class="text-stone-400 text-xs" aria-hidden="true">→</span>
                  </template>
                </div>
              </div>

              <div class="space-y-2">
                <h3 class="text-[11px] font-extrabold uppercase tracking-wider text-stone-400 dark:text-slate-500">
                  ป้ายสีกำกับงาน ({{ selectedTemplate.labels.length }} ป้าย)
                </h3>
                <div class="flex flex-wrap gap-1.5">
                  <span
                    v-for="lbl in selectedTemplate.labels"
                    :key="lbl.name"
                    class="px-2.5 py-1 rounded-full text-[11px] font-extrabold text-white shadow-2xs"
                    :style="{ backgroundColor: lbl.color }"
                  >
                    {{ lbl.name }}
                  </span>
                </div>
              </div>

              <div class="space-y-2">
                <h3 class="text-[11px] font-extrabold uppercase tracking-wider text-stone-400 dark:text-slate-500">
                  การ์ดตัวอย่างเริ่มต้น ({{ selectedTemplate.starterTasks.length }} การ์ด)
                </h3>
                <div class="space-y-2">
                  <div
                    v-for="(st, idx) in selectedTemplate.starterTasks"
                    :key="idx"
                    class="p-3 rounded-xl bg-white dark:bg-slate-900 border border-stone-200/80 dark:border-slate-800 space-y-1"
                  >
                    <div class="flex items-center justify-between gap-2">
                      <p class="text-xs font-extrabold text-stone-800 dark:text-white">{{ st.title }}</p>
                      <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-stone-100 dark:bg-slate-800 text-stone-500 dark:text-slate-400 shrink-0">
                        {{ selectedTemplate.columns[st.columnIndex] || selectedTemplate.columns[0] }}
                      </span>
                    </div>
                    <p class="text-[11px] text-stone-500 dark:text-slate-400">{{ st.description }}</p>
                    <p v-if="st.subtasks?.length" class="text-[10px] font-bold text-amber-700 dark:text-amber-400 pt-0.5 tabular-nums">
                      ☑️ มาพร้อม {{ st.subtasks.length }} เช็คลิสต์ย่อย
                    </p>
                  </div>
                </div>
              </div>
            </template>

            <!-- Task Template Details -->
            <template v-else>
              <div class="space-y-2">
                <h3 class="text-[11px] font-extrabold uppercase tracking-wider text-stone-400 dark:text-slate-500">
                  โครงสร้างรายละเอียดการ์ด
                </h3>
                <pre class="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-stone-200/80 dark:border-slate-800 text-xs text-stone-700 dark:text-slate-200 font-sans whitespace-pre-wrap leading-relaxed">{{ selectedTemplate.taskDescription }}</pre>
              </div>

              <div class="space-y-2">
                <h3 class="text-[11px] font-extrabold uppercase tracking-wider text-stone-400 dark:text-slate-500 tabular-nums">
                  รายการ Checklist ย่อยที่จะสร้างให้ ({{ selectedTemplate.subtasks.length }} ข้อ)
                </h3>
                <ul class="space-y-1.5">
                  <li
                    v-for="(item, idx) in selectedTemplate.subtasks"
                    :key="idx"
                    class="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-stone-200/80 dark:border-slate-800 text-xs font-semibold text-stone-700 dark:text-slate-200 flex items-center gap-2.5"
                  >
                    <span class="w-4 h-4 rounded border border-stone-300 dark:border-slate-600 shrink-0"></span>
                    <span>{{ item }}</span>
                  </li>
                </ul>
              </div>
            </template>
          </div>

          <!-- Right: Configuration & Single Primary CTA -->
          <div class="lg:col-span-5 p-4 sm:p-6 bg-white/85 dark:bg-slate-900/70 lg:overflow-y-auto flex flex-col justify-between gap-4">
            <!-- FORM A: CREATE SPACE FROM TEMPLATE -->
            <form v-if="selectedTemplate.kind === 'space'" @submit.prevent="submitCreateSpace" class="space-y-4">
              <div>
                <h3 class="text-sm font-black text-stone-900 dark:text-white mb-0.5">ตั้งค่า Space ใหม่</h3>
                <p class="text-[11px] text-stone-500 dark:text-slate-400">ปรับชื่อและคำอธิบายได้ก่อนสร้าง</p>
              </div>

              <div>
                <label for="tpl-space-name" class="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1.5">
                  ชื่อ Space / โปรเจกต์ *
                </label>
                <input
                  id="tpl-space-name"
                  v-model="spaceName"
                  data-testid="template-space-name-input"
                  type="text"
                  maxlength="50"
                  required
                  class="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-slate-700 text-sm font-semibold focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label for="tpl-space-desc" class="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1.5">
                  คำอธิบายสั้นๆ (ไม่บังคับ)
                </label>
                <textarea
                  id="tpl-space-desc"
                  v-model="spaceDescription"
                  rows="3"
                  maxlength="500"
                  class="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-slate-700 text-xs sm:text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <label class="flex items-start gap-2.5 min-h-[44px] p-3 rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/30 cursor-pointer select-none">
                <input
                  v-model="includeStarterTasks"
                  data-testid="template-include-starter-tasks"
                  type="checkbox"
                  class="mt-0.5 w-4 h-4 rounded accent-amber-500 cursor-pointer shrink-0"
                />
                <span class="text-xs leading-snug">
                  <span class="font-extrabold text-stone-800 dark:text-white block">สร้างการ์ดงานตัวอย่างและ Checklist เริ่มต้นด้วย</span>
                  <span class="text-[11px] text-stone-500 dark:text-slate-400">ช่วยให้เห็นแนวทางการใช้งานบอร์ดทันที (ลบออกภายหลังได้)</span>
                </span>
              </label>

              <p v-if="submitError" class="text-xs font-bold text-rose-600 bg-rose-50 dark:bg-rose-500/15 px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-500/30">
                {{ submitError }}
              </p>

              <button
                type="submit"
                data-testid="template-use-space-btn"
                :disabled="isSubmitting || !spaceName.trim()"
                class="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 disabled:opacity-50 text-white text-sm font-extrabold shadow-md flex items-center justify-center gap-2 cursor-pointer transition-[transform,opacity] duration-150 ease-out active:scale-[0.98]"
              >
                <span v-if="isSubmitting" class="inline-block animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" aria-hidden="true"></span>
                <span>{{ isSubmitting ? 'กำลังสร้าง Space จากเทมเพลต...' : 'สร้าง Space จากเทมเพลตนี้ →' }}</span>
              </button>
            </form>

            <!-- FORM B: CREATE TASK FROM TEMPLATE INTO EXISTING SPACE -->
            <form v-else @submit.prevent="submitCreateTask" class="space-y-4">
              <div>
                <h3 class="text-sm font-black text-stone-900 dark:text-white mb-0.5">เพิ่มการ์ดงานลงใน Space</h3>
                <p class="text-[11px] text-stone-500 dark:text-slate-400">เลือกโปรเจกต์และคอลัมน์ปลายทางที่ต้องการ</p>
              </div>

              <div v-if="projects.length === 0" class="p-4 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 space-y-2.5">
                <p class="text-xs font-bold text-amber-900 dark:text-amber-300">
                  คุณยังไม่มี Space สำหรับใส่การ์ดงานนี้
                </p>
                <button
                  type="button"
                  @click="switchToSpaceTemplates"
                  class="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold cursor-pointer"
                >
                  ไปเลือกสร้าง Space Template ก่อน →
                </button>
              </div>

              <template v-else>
                <div>
                  <label for="tpl-target-project" class="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1.5">
                    เลือก Space ปลายทาง *
                  </label>
                  <select
                    id="tpl-target-project"
                    v-model="targetProjectId"
                    data-testid="template-target-project-select"
                    class="w-full min-h-[44px] px-3 py-2 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:outline-none focus:border-amber-500"
                  >
                    <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.name }}</option>
                  </select>
                </div>

                <div>
                  <label for="tpl-target-column" class="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1.5">
                    คอลัมน์ปลายทาง *
                  </label>
                  <div
                    v-if="columnsLoadError"
                    class="min-h-[44px] px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 flex items-center justify-between gap-2"
                  >
                    <span class="text-xs font-semibold text-rose-700 dark:text-rose-300">{{ columnsLoadError }}</span>
                    <button
                      type="button"
                      @click="loadColumnsForProject(targetProjectId)"
                      class="text-xs font-extrabold text-rose-700 dark:text-rose-200 underline shrink-0 cursor-pointer"
                    >
                      ลองใหม่
                    </button>
                  </div>
                  <div
                    v-else-if="!isLoadingColumns && columnsLoaded && targetColumns.length === 0"
                    data-testid="template-target-column-auto"
                    class="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-amber-50/80 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/30 text-xs font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-2 leading-snug"
                  >
                    <span class="shrink-0" aria-hidden="true">✨</span>
                    <span>Space นี้ยังไม่มีคอลัมน์ — ระบบจะสร้างคอลัมน์ <strong>"To Do"</strong> ให้อัตโนมัติ</span>
                  </div>
                  <select
                    v-else
                    id="tpl-target-column"
                    v-model="targetColumnId"
                    data-testid="template-target-column-select"
                    :disabled="isLoadingColumns || targetColumns.length === 0"
                    class="w-full min-h-[44px] px-3 py-2 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-slate-700 text-xs sm:text-sm font-semibold focus:outline-none focus:border-amber-500 disabled:opacity-60"
                  >
                    <option v-if="showColumnsLoading" :value="null">กำลังโหลดคอลัมน์...</option>
                    <option v-for="c in targetColumns" :key="c.id" :value="c.id">{{ c.title }}</option>
                  </select>
                </div>

                <div>
                  <label for="tpl-task-title" class="block text-xs font-bold text-stone-700 dark:text-slate-300 mb-1.5">
                    หัวข้อการ์ดงาน *
                  </label>
                  <input
                    id="tpl-task-title"
                    v-model="taskTitle"
                    data-testid="template-task-title-input"
                    type="text"
                    maxlength="150"
                    required
                    class="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-stone-50 dark:bg-slate-950 border border-stone-200 dark:border-slate-700 text-sm font-semibold focus:outline-none focus:border-amber-500"
                  />
                </div>

                <p v-if="submitError" class="text-xs font-bold text-rose-600 bg-rose-50 dark:bg-rose-500/15 px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-500/30">
                  {{ submitError }}
                </p>

                <button
                  type="submit"
                  data-testid="template-use-task-btn"
                  :disabled="!canSubmitTask"
                  class="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 disabled:opacity-50 text-white text-sm font-extrabold shadow-md flex items-center justify-center gap-2 cursor-pointer transition-[transform,opacity] duration-150 ease-out active:scale-[0.98]"
                >
                  <span v-if="isSubmitting" class="inline-block animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" aria-hidden="true"></span>
                  <span>{{ isSubmitting ? 'กำลังสร้างการ์ดงาน...' : 'สร้างการ์ดงานพร้อม Checklist →' }}</span>
                </button>
              </template>
            </form>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import {
  ALL_TEMPLATES,
  SPACE_TEMPLATES,
  TASK_TEMPLATES,
  TEMPLATE_CATEGORIES,
  COMPLEXITY_LABELS,
  VIEW_LABELS,
  type FlowSpaceTemplate,
  type TemplateCategory,
  type TemplateComplexity,
  type TemplateDefaultView
} from '~~/shared/templates/catalog'

const route = useRoute()
const {
  isTemplateCenterOpen,
  projects,
  refreshProjects,
  refreshMyTaskCount
} = useWorkspaceNav()

type ScopeTab = 'featured' | 'all' | 'space' | 'task'

const activeScope = ref<ScopeTab>('all')
const activeCategory = ref<TemplateCategory | 'all'>('all')
const activeViewFilter = ref<TemplateDefaultView | 'all'>('all')
const activeComplexity = ref<TemplateComplexity | 'all'>('all')
const searchQuery = ref('')

const selectedTemplate = ref<FlowSpaceTemplate | null>(null)
const isSubmitting = ref(false)
const submitError = ref('')

// Space form state
const spaceName = ref('')
const spaceDescription = ref('')
const includeStarterTasks = ref(true)

// Task form state
const targetProjectId = ref<number | null>(null)
const targetColumnId = ref<number | null>(null)
const targetColumns = ref<Array<{ id: number; title: string }>>([])
const isLoadingColumns = ref(false)
const showColumnsLoading = ref(false)
const columnsLoaded = ref(false)
const columnsLoadError = ref('')
const taskTitle = ref('')
let columnsLoadTimer: ReturnType<typeof setTimeout> | null = null
let columnsLoadSeq = 0

const canSubmitTask = computed(() => {
  if (isSubmitting.value || !taskTitle.value.trim() || !targetProjectId.value) return false
  if (isLoadingColumns.value || columnsLoadError.value) return false
  return Boolean(targetColumnId.value) || (columnsLoaded.value && targetColumns.value.length === 0)
})

const scopeTabs = computed(() => [
  { id: 'featured' as const, label: '⭐ แนะนำ (Featured)', count: ALL_TEMPLATES.filter(t => t.featured).length },
  { id: 'all' as const, label: 'ทั้งหมด (All)', count: ALL_TEMPLATES.length },
  { id: 'space' as const, label: 'Space Templates', count: SPACE_TEMPLATES.length },
  { id: 'task' as const, label: 'Task Templates', count: TASK_TEMPLATES.length }
])

const viewOptions: Array<{ id: TemplateDefaultView; label: string }> = [
  { id: 'board', label: 'Board' },
  { id: 'list', label: 'List' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'overview', label: 'Overview' }
]

const complexityOptions: Array<{ id: TemplateComplexity; label: string }> = [
  { id: 'beginner', label: 'เริ่มต้น' },
  { id: 'intermediate', label: 'มาตรฐาน' },
  { id: 'advanced', label: 'ขั้นสูง' }
]

const countByCategory = (cat: TemplateCategory) =>
  ALL_TEMPLATES.filter(t => t.category === cat).length

const getCategoryLabel = (cat: TemplateCategory) =>
  TEMPLATE_CATEGORIES.find(c => c.id === cat)?.label || cat

const hasActiveFilters = computed(() =>
  activeScope.value !== 'all' ||
  activeCategory.value !== 'all' ||
  activeViewFilter.value !== 'all' ||
  activeComplexity.value !== 'all' ||
  searchQuery.value.trim().length > 0
)

const filteredTemplates = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return ALL_TEMPLATES.filter((tpl) => {
    if (activeScope.value === 'featured' && !tpl.featured) return false
    if (activeScope.value === 'space' && tpl.kind !== 'space') return false
    if (activeScope.value === 'task' && tpl.kind !== 'task') return false
    if (activeCategory.value !== 'all' && tpl.category !== activeCategory.value) return false
    if (activeComplexity.value !== 'all' && tpl.complexity !== activeComplexity.value) return false
    if (activeViewFilter.value !== 'all') {
      if (tpl.kind !== 'space' || tpl.defaultView !== activeViewFilter.value) return false
    }
    if (q) {
      const hay = `${tpl.name} ${tpl.tagline} ${tpl.description} ${getCategoryLabel(tpl.category)}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
})

const resetFilters = () => {
  activeScope.value = 'all'
  activeCategory.value = 'all'
  activeViewFilter.value = 'all'
  activeComplexity.value = 'all'
  searchQuery.value = ''
}

const clearColumnsLoadTimer = () => {
  if (columnsLoadTimer) {
    clearTimeout(columnsLoadTimer)
    columnsLoadTimer = null
  }
}

const loadColumnsForProject = async (projectId: number | null) => {
  const seq = ++columnsLoadSeq
  clearColumnsLoadTimer()
  targetColumns.value = []
  targetColumnId.value = null
  columnsLoaded.value = false
  columnsLoadError.value = ''
  showColumnsLoading.value = false
  if (!projectId) {
    isLoadingColumns.value = false
    return
  }
  isLoadingColumns.value = true
  // หน่วงแสดงข้อความกำลังโหลด 150ms เพื่อลดอาการกระพริบเมื่อ API ตอบกลับเร็ว
  columnsLoadTimer = setTimeout(() => {
    if (seq === columnsLoadSeq && isLoadingColumns.value) {
      showColumnsLoading.value = true
    }
  }, 150)
  try {
    const res: any = await $fetch(`/api/columns?projectId=${projectId}`)
    if (seq !== columnsLoadSeq) return
    const cols = Array.isArray(res?.data) ? res.data : (Array.isArray(res?.columns) ? res.columns : [])
    targetColumns.value = cols.map((c: any) => ({ id: c.id, title: c.title }))
    if (targetColumns.value.length > 0) {
      targetColumnId.value = targetColumns.value[0]!.id
    }
    columnsLoaded.value = true
  } catch {
    if (seq !== columnsLoadSeq) return
    targetColumns.value = []
    columnsLoadError.value = 'โหลดรายชื่อคอลัมน์ไม่สำเร็จ'
  } finally {
    if (seq === columnsLoadSeq) {
      clearColumnsLoadTimer()
      isLoadingColumns.value = false
      showColumnsLoading.value = false
    }
  }
}

onBeforeUnmount(() => {
  clearColumnsLoadTimer()
})

const selectTemplate = (tpl: FlowSpaceTemplate) => {
  selectedTemplate.value = tpl
  submitError.value = ''
  if (tpl.kind === 'space') {
    spaceName.value = tpl.defaultProjectName
    spaceDescription.value = tpl.tagline
    includeStarterTasks.value = true
  } else {
    taskTitle.value = tpl.taskTitle
    let initialProjId: number | null = null
    if (route.path.startsWith('/project/')) {
      const parsed = parseProjectId(route.params.id as string)
      if (Number.isFinite(parsed) && projects.value.some(p => p.id === parsed)) {
        initialProjId = parsed
      }
    }
    if (!initialProjId && projects.value.length > 0) {
      initialProjId = projects.value[0]!.id
    }
    targetProjectId.value = initialProjId
    loadColumnsForProject(initialProjId)
  }
}

const clearSelection = () => {
  selectedTemplate.value = null
  submitError.value = ''
}

const switchToSpaceTemplates = () => {
  selectedTemplate.value = null
  activeScope.value = 'space'
}

const closeModal = () => {
  if (isSubmitting.value) return
  isTemplateCenterOpen.value = false
  selectedTemplate.value = null
  submitError.value = ''
}

const submitCreateSpace = async () => {
  const tpl = selectedTemplate.value
  if (!tpl || tpl.kind !== 'space' || !spaceName.value.trim() || isSubmitting.value) return
  isSubmitting.value = true
  submitError.value = ''
  try {
    const res: any = await $fetch('/api/projects/create', {
      method: 'POST',
      body: {
        name: spaceName.value.trim(),
        description: spaceDescription.value.trim(),
        templateId: tpl.id,
        includeStarterTasks: includeStarterTasks.value
      }
    })
    if (res?.success && res.project) {
      isTemplateCenterOpen.value = false
      selectedTemplate.value = null
      await Promise.all([refreshProjects(), refreshMyTaskCount()])
      const viewQuery = res.defaultView && res.defaultView !== 'board' ? `?view=${res.defaultView}` : ''
      await navigateTo(`${buildProjectUrl(res.project.id, res.project.name)}${viewQuery}`)
    }
  } catch (err: any) {
    submitError.value = err?.data?.message || 'ไม่สามารถสร้าง Space จากเทมเพลตได้ กรุณาลองใหม่'
  } finally {
    isSubmitting.value = false
  }
}

const submitCreateTask = async () => {
  const tpl = selectedTemplate.value
  if (!tpl || tpl.kind !== 'task' || !canSubmitTask.value || !targetProjectId.value) return
  isSubmitting.value = true
  submitError.value = ''
  try {
    let columnIdToUse = targetColumnId.value
    if (!columnIdToUse && columnsLoaded.value && targetColumns.value.length === 0) {
      const colRes: any = await $fetch('/api/columns/create', {
        method: 'POST',
        body: {
          projectId: targetProjectId.value,
          title: 'To Do'
        }
      })
      const createdId = colRes?.data?.id
      if (!createdId) {
        throw new Error('ไม่สามารถสร้างคอลัมน์เริ่มต้นได้')
      }
      columnIdToUse = createdId
      targetColumns.value = [{ id: createdId, title: colRes.data.title || 'To Do' }]
      targetColumnId.value = createdId
    }
    if (!columnIdToUse) return

    const res: any = await $fetch('/api/tasks', {
      method: 'POST',
      body: {
        projectId: targetProjectId.value,
        columnId: columnIdToUse,
        title: taskTitle.value.trim(),
        description: tpl.taskDescription,
        priority: tpl.defaultPriority,
        subtasks: tpl.subtasks
      }
    })
    if (res?.success && res.data) {
      const destProj = projects.value.find(p => p.id === targetProjectId.value)
      const destUrl = buildProjectUrl(targetProjectId.value, destProj?.name)
      isTemplateCenterOpen.value = false
      selectedTemplate.value = null
      refreshMyTaskCount()
      await navigateTo(`${destUrl}?taskId=${res.data.id}`)
    }
  } catch (err: any) {
    submitError.value = err?.data?.message || err?.message || 'ไม่สามารถสร้างการ์ดงานได้ กรุณาตรวจสอบสิทธิ์ในโปรเจกต์นี้'
  } finally {
    isSubmitting.value = false
  }
}

watch(targetProjectId, (nextId) => {
  if (selectedTemplate.value?.kind === 'task') {
    loadColumnsForProject(nextId)
  }
})

watch(isTemplateCenterOpen, (open) => {
  if (!open) {
    selectedTemplate.value = null
    submitError.value = ''
  }
})
</script>
