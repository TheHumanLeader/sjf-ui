import { computed, createComponent, defineVaporComponent, shallowRef } from 'vue'
import type { Component, DefineVaporComponent, VaporComponent } from 'vue'
import RouterOutlet from './index.vue'
import RouterPage from './page.vue'

export interface RouteRegistry {
  component: Component | VaporComponent
  path: string
  cache?: boolean
}

export interface Route {
  readonly component: RouteRegistry['component']
  readonly path: string
  readonly cache: boolean
  clearCache(): void
  refresh(): void
  onError(callback: (route: Route, error: unknown) => void): () => void
  onEnter(callback: (route: Route) => void): () => void
}

export interface RouterOptions {
  initialPath?: string
  transition?: boolean | string
}

export type Router = DefineVaporComponent & {
  readonly current: Route | undefined
  readonly history: readonly Route[]
  readonly historyIndex: number
  push(): Route | undefined
  push(path: string): Route
  back(): Route | undefined
  forward(): Route | undefined
}

interface HistoryState {
  entries: readonly Route[]
  index: number
}

function subscribe<T>(listeners: Set<T>, callback: T): () => void {
  listeners.add(callback)
  return () => { listeners.delete(callback) }
}

function createRoute(entry: RouteRegistry, id: number) {
  const { component, path, cache = false } = entry
  let revision = 0
  const enterListeners = new Set<(route: Route) => void>()
  const errorListeners = new Set<(route: Route, error: unknown) => void>()
  const route: Route = Object.freeze({
    component,
    path,
    cache,
    clearCache() {
      if (cache) route.refresh()
    },
    refresh() {
      page.value = createPage()
    },
    onEnter: (callback) => subscribe(enterListeners, callback),
    onError: (callback) => subscribe(errorListeners, callback),
  } satisfies Route)

  function enter() {
    for (const callback of [...enterListeners]) callback(route)
  }

  function report(error: unknown): false | undefined {
    if (!errorListeners.size) return
    for (const callback of [...errorListeners]) callback(route, error)
    return false
  }

  // KeepAlive keys by component identity. Only explicit invalidation creates a new type.
  function createPage() {
    const name = `SjfRoute${id}Page${revision++}`
    return defineVaporComponent({
      name,
      setup: () => createComponent(RouterPage, {
        component: () => component,
        enter: () => enter,
        report: () => report,
      }, null, true),
    })
  }
  const page = shallowRef(createPage())

  return { route, page }
}

function createRouter(routes: readonly RouteRegistry[], options: RouterOptions): Router {
  const records = new Map<string, ReturnType<typeof createRoute>>()
  for (const [id, entry] of routes.entries()) {
    if (!entry.path.trim() || records.has(entry.path)) {
      throw new TypeError(`Invalid or duplicate route path: ${JSON.stringify(entry.path)}`)
    }
    records.set(entry.path, createRoute(entry, id))
  }

  function resolve(path: string) {
    const record = records.get(path)
    if (!record) throw new RangeError(`Unknown route path: ${JSON.stringify(path)}`)
    return record.route
  }

  const initialPath = options.initialPath ?? (records.has('/') ? '/' : routes[0]?.path)
  const initial = initialPath === undefined ? [] : [resolve(initialPath)]
  const state = shallowRef<HistoryState>({
    entries: Object.freeze(initial),
    index: initial.length - 1,
  })
  const current = computed(() => state.value.entries[state.value.index])

  function push(): Route | undefined
  function push(path: string): Route
  function push(path?: string): Route | undefined {
    if (path === undefined) return current.value
    const route = resolve(path)
    if (route === current.value) return route
    const { entries, index } = state.value
    state.value = {
      entries: Object.freeze([...entries.slice(0, index + 1), route]),
      index: index + 1,
    }
    return route
  }

  function move(offset: number): Route | undefined {
    const { entries, index } = state.value
    const target = index + offset
    const route = entries[target]
    if (route) state.value = { entries, index: target }
    return route
  }

  const page = computed(() => current.value && records.get(current.value.path)?.page.value)
  const cached = [...records.values()].filter(({ route }) => route.cache)
  const cachedNames = computed(() => cached.map(({ page }) => page.value.name!))
  const transition = options.transition ?? true
  const view = defineVaporComponent(() => createComponent(RouterOutlet, {
    page: () => page.value,
    cachedNames: () => cachedNames.value,
    transition: () => transition,
  }, null, true))

  return Object.defineProperties(Object.assign(view, {
    push,
    back: () => move(-1),
    forward: () => move(1),
  }), {
    current: { get: () => current.value },
    history: { get: () => state.value.entries },
    historyIndex: { get: () => state.value.index },
  }) as Router
}

// A constructor returns a Vue component so a local binding can be used directly in a template.
export const Router = function Router(routes: readonly RouteRegistry[], options: RouterOptions = {}) {
  return createRouter(routes, options)
} as unknown as new (routes: readonly RouteRegistry[], options?: RouterOptions) => Router
