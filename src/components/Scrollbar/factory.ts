import { createComponent, defineVaporComponent, type VaporComponentInstance } from 'vue'
import Marker from './index.vue'
import { createController } from './controller'
import type { SjfScrollbarComponent, SjfScrollbarConfig, SjfScrollbarInstance } from './index'

function mount(instance: VaporComponentInstance, controller: SjfScrollbarInstance, options: SjfScrollbarConfig) {
  instance.expose(controller)
  return createComponent(Marker, {
    target: () => options.target,
    ...instance.rawProps,
    controller: () => controller,
  })
}

export function createScrollbar(options: SjfScrollbarConfig = {}): SjfScrollbarComponent {
  const view = defineVaporComponent<SjfScrollbarConfig>((_props, instance) =>
    mount(instance as VaporComponentInstance, controller, options))
  const controller: SjfScrollbarComponent = createController(view, options)
  return controller
}

function Scrollbar(options: SjfScrollbarConfig, instance: VaporComponentInstance) {
  if (new.target) return createScrollbar(options)
  return mount(instance, createScrollbar(), {})
}

type Constructor = new (options?: SjfScrollbarConfig) => SjfScrollbarComponent
export const SJFScrollbar = Object.assign(Scrollbar, { __vapor: true, inheritAttrs: false }) as unknown as
  Constructor & ReturnType<typeof defineVaporComponent<SjfScrollbarConfig>>
