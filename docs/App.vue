<template>
  <div class="docs-shell">
    <header class="docs-topbar">
      <a class="brand" href="#/" aria-label="SJF-UI 首页">
        <span class="brand-mark">S</span>
        <span class="brand-copy">
          <strong>SJF-UI</strong>
          <small>Vapor UI</small>
        </span>
      </a>

      <nav class="top-nav" aria-label="顶部导航">
        <a :class="{ active: route === '/' }" href="#/">文档</a>
        <a :class="{ active: route.startsWith('/components') }" href="#/components">组件</a>
        <a :class="{ active: route.startsWith('/foundations') }" href="#/foundations">设计规范</a>
      </nav>

      <div class="top-actions">
        <label class="docs-search">
          <SJFIcon name="search" size="sm" />
          <SJFInput size="nm" :label-option="{ bare: true }"
            v-model="query"
            type="search"
            placeholder="搜索 SJF-UI..."
            aria-label="搜索文档"
            @keydown.enter="goFirstSearchResult"
          />
          <kbd>/</kbd>
        </label>

        <SJFDropdown menu placement="bottom-end">
          <template #default="{ attrs }">
            <SJFButton variant="plain" v-bind="attrs" class="theme-toggle theme-picker" type="button" title="切换主题">
              <span class="theme-toggle__dot" aria-hidden="true"></span>
              {{ SJF_THEME_PRESETS[currentTheme].label }}
              <SJFIcon name="expand_more" size="mn" />
            </SJFButton>
          </template>
          <template #content="{ closeAll }">
            <SJFList type="menu" aria-label="选择主题" class="theme-options">
              <SJFItem
                v-for="preset in presets"
                :key="preset.name"
                :title="preset.label"
                :active="currentTheme === preset.name"
                @click="chooseTheme(preset.name, closeAll)"
              >
                <template #prepend>
                  <span class="theme-sample" :style="{ background: preset.colors.primary }"></span>
                </template>
                <template #append>
                  <SJFIcon v-if="currentTheme === preset.name" name="check" size="sm" />
                  <small v-else>{{ preset.name }}</small>
                </template>
              </SJFItem>
            </SJFList>
          </template>
        </SJFDropdown>

        <SJFButton variant="plain" class="theme-toggle docs-motion-toggle" type="button" aria-label="切换动画预览" @click="togglePreviewMotion">动画：{{ previewMotion === 'full' ? '完整' : previewMotion === 'system' ? '系统' : '减少' }}</SJFButton>
        <a class="icon-link" href="#/components" aria-label="组件总览">{{ componentCatalog.length }}</a>
        <SJFChip class="version-chip" size="sm">v{{ version }}</SJFChip>
        <a
          class="icon-link"
          href="https://github.com/TheHumanLeader/sjf-ui"
          target="_blank"
          rel="noreferrer"
          aria-label="GitHub"
        >
          GH
        </a>
        <SJFButton variant="plain" class="theme-toggle docs-settings" icon="settings" size="nm"
          aria-label="SJFUI 全局设置" title="SJFUI 全局设置" aria-haspopup="dialog"
          :aria-expanded="settingsOpen" @click="settingsOpen = true" />
      </div>
    </header>

    <GlobalSettings v-model="settingsOpen" />

    <aside class="docs-sidebar">
      <div class="sidebar-scroll">
        <section v-for="group in filteredNavigation" :key="group.title" class="nav-group">
          <h2>{{ group.title }}</h2>
          <a
            v-for="item in group.items"
            :key="item.path"
            :href="`#${item.path}`"
            :class="{ active: route === item.path }"
          >
            <span>{{ item.label }}</span>
            <small v-if="item.badge">{{ item.badge }}</small>
          </a>
        </section>
      </div>
    </aside>

    <main class="docs-main">
      <HomePage v-if="route === '/'" />
      <ComponentsPage v-else-if="route === '/components'" />
      <FoundationsPage v-else-if="route === '/foundations'" :theme="currentTheme" @choose="chooseTheme" />
      <IconPage v-else-if="route === '/components/icon'" />
      <ListPage v-else-if="route === '/components/list'" />
      <RouterPage v-else-if="route === '/components/router'" />
      <TablePage v-else-if="componentEntry?.name === 'Table'" :entry="componentEntry" />
      <ScrollbarPage v-else-if="componentEntry?.name === 'Scrollbar'" :entry="componentEntry" />
      <SplitterPage v-else-if="componentEntry?.name === 'Splitter'" :entry="componentEntry" />
      <LabelPage v-else-if="route === '/components/label'" />
      <FormPage v-else-if="route === '/components/form'" />
      <InputPage v-else-if="route === '/components/input'" />
      <ComponentPage v-else-if="componentEntry" :key="route" :entry="componentEntry" />
      <NotFoundPage v-else />
    </main>
  </div>
</template>

<script setup vapor lang="ts">
import SJFChip from '@/components/Chip/index.vue'
import SJFInput from '@/components/Input/index.vue'
import SJFButton from '@/components/Button/index.vue'
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { version } from '../package.json'
import { SJF_THEME_PRESETS, type SjfThemeName } from '@/core/theme'
import SJFDropdown from '@/components/Dropdown/index.vue'
import SJFList from '@/components/List/index.vue'
import SJFItem from '@/components/Item/index.vue'
import SJFIcon from '@/components/Icon/index.vue'
import HomePage from './pages/HomePage.vue'
import FoundationsPage from './pages/FoundationsPage.vue'
import IconPage from './pages/IconPage.vue'
import ListPage from './pages/ListPage.vue'
import RouterPage from './pages/RouterPage.vue'
import TablePage from './pages/TablePage.vue'
import ScrollbarPage from './pages/ScrollbarPage.vue'
import SplitterPage from './pages/SplitterPage.vue'
import LabelPage from './pages/LabelPage.vue'
import FormPage from './pages/FormPage.vue'
import InputPage from './pages/InputPage.vue'
import NotFoundPage from './pages/NotFoundPage.vue'
import ComponentPage from './pages/ComponentPage.vue'
import ComponentsPage from './pages/ComponentsPage.vue'
import { componentCatalog, componentGroups, matchesComponentSearch, resolveDocsRoute } from './catalog'
import { currentTheme, previewMotion } from './preview'
import GlobalSettings from './cps/GlobalSettings.vue'

interface NavigationItem {
  label: string
  path: string
  badge?: string
}

interface NavigationGroup {
  title: string
  items: NavigationItem[]
}

const navigation: NavigationGroup[] = [
  { title: '开始', items: [{label:'SJF-UI',path:'/'},{label:`组件总览 · ${componentCatalog.length}`,path:'/components'},{label:'设计基础',path:'/foundations'}] },
  ...componentGroups,
]

const route = ref(readRoute())
const query = ref('')
const componentEntry = computed(() => componentCatalog.find(c => c.path === route.value))
const settingsOpen = ref(false)
function togglePreviewMotion() {
  previewMotion.value = previewMotion.value === 'full' ? 'system' : previewMotion.value === 'system' ? 'reduced' : 'full'
}
const presets = Object.values(SJF_THEME_PRESETS)

const filteredNavigation = computed(() => {
  const keyword = query.value.trim().toLowerCase()
  if (!keyword) return navigation

  return navigation
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        const entry = componentCatalog.find(c => c.path === item.path)
        return `${item.label} ${item.path}`.toLowerCase().includes(keyword)
          || Boolean(entry && matchesComponentSearch(entry, keyword))
      }),
    }))
    .filter((group) => group.items.length > 0)
})

function readRoute(): string {
  const { path, section } = resolveDocsRoute(window.location.hash)
  const hash = `#${path}${section ? '#' + section : ''}`
  if (window.location.hash && window.location.hash !== hash)
    window.history.replaceState(window.history.state, '', hash)
  return path
}

async function syncRoute(): Promise<void> {
  route.value = readRoute()
  await nextTick()
  const { section } = resolveDocsRoute(window.location.hash)
  const target = section && document.getElementById(section)
  if (target) target.scrollIntoView({ block: 'start', behavior: 'instant' })
  else window.scrollTo({ top: 0, behavior: 'instant' })
}

function goFirstSearchResult(): void {
  const firstGroup = filteredNavigation.value[0]
  const first = firstGroup?.items[0]
  if (!first) return
  window.location.hash = first.path
  query.value = ''
}

function chooseTheme(next: SjfThemeName, close?: () => void): void {
  currentTheme.value = next
  close?.()
}

function focusSearch(event: KeyboardEvent): void {
  if (settingsOpen.value || event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return
  const target = event.target as HTMLElement | null
  if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return
  event.preventDefault()
  document.querySelector<HTMLInputElement>('.docs-search input')?.focus()
}

onMounted(() => {
  void syncRoute()
  window.addEventListener('hashchange', syncRoute)
  window.addEventListener('keydown', focusSearch)
})

onUnmounted(() => {
  window.removeEventListener('hashchange', syncRoute)
  window.removeEventListener('keydown', focusSearch)
})
</script>
