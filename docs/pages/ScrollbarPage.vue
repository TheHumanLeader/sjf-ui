<template>
  <div class="page page-narrow">
    <p class="page-kicker">GENERAL</p>
    <h1 class="page-title">Scrollbar 滚动条</h1>
    <p class="page-subtitle">{{ entry.description }}</p>
    <section class="section">
      <div class="section-head">
        <h2>显隐与占位</h2>
        <p>将 v-sjf-scrollbar 直接挂到已有的滚动元素上。通过 ref 访问元素的 $sjf.scrollbar 实例。默认悬停时显示。关闭「悬停显示」后切换内容范围，观察右侧时间列。关闭占位后，滑块会浮在内容上方。</p>
      </div>
      <article class="demo-card">
        <div class="demo-titlebar tools">
          <SJFList horizontal indicator="segmented" aria-label="内容范围" :model-value="mode"
            @update:model-value="mode = String($event)">
            <SJFItem value="fit" title="刚好填满" />
            <SJFItem value="long" title="纵向溢出" />
            <SJFItem value="both" title="双向溢出" />
          </SJFList>
          <div class="buttons">
            <SJFButton variant="text" @click="fileHost?.$sjf?.scrollbar?.scrollToTop()">回到顶部</SJFButton>
            <SJFButton variant="text" icon="restart_alt" @click="reset">重置</SJFButton>
          </div>
        </div>
        <div class="play">
          <div ref="fileHost" v-sjf-scrollbar aria-label="最近文件" role="region" style="height: 240px" :reserve="reserve" :thickness="thickness"
            :visibility="hover ? 'hover' : 'auto'" :color="custom ? '#0c9684' : undefined"
            :track-color="tint ? 'color-mix(in srgb, var(--md-sys-color-primary) 9%, transparent)' : undefined">
            <div :class="{ wide: mode === 'both' }">
              <div v-for="n in mode === 'fit' ? 5 : 32" :key="n" class="file">
                <span class="file-icon"><SJFIcon :name="files[(n - 1) % files.length].icon" /></span>
                <strong>{{ files[(n - 1) % files.length].name }}{{ n > files.length ? ' · ' + n : '' }}</strong>
                <span v-if="mode === 'both'" class="path">工作空间 / 项目资料 / 交付文档</span>
                <span class="muted">{{ n * 3 }} 分钟前</span>
              </div>
            </div>
          </div>
          <div class="settings">
            <div class="caption"><strong>滑块粗细</strong><code>{{ thickness }} px</code></div>
            <SJFSlider v-model="thickness" label="滑块粗细" :label-option="{ bare: true }" :min="2" :max="20" />
            <div v-for="flag in flags" :key="flag.key" class="caption">
              <span>{{ flag.name }}</span>
              <SJFSwitch v-model="settings[flag.key]" size="sm" :label-option="{ bare: true }"
                :aria-label="flag.name" on-text="" off-text="" />
            </div>
          </div>
        </div>
      </article>
      <div class="code-card"><pre><code>{{ entry.code }}</code></pre></div>
    </section>
    <section class="section">
      <div class="section-head">
        <h2>千万行虚拟滚动</h2>
        <p>每行 40px，窗口外上下各保留 3 行。拖动滑块或直接跳转，查看实际渲染范围。</p>
      </div>
      <article class="demo-card">
        <div class="demo-titlebar tools">
          <div class="buttons">
            <SJFButton variant="text" @click="LogScrollbar.scrollToIndex(0)">首行</SJFButton>
            <SJFButton variant="tonal" @click="LogScrollbar.scrollToIndex(4_999_999)">第 500 万行</SJFButton>
            <SJFButton variant="text" @click="LogScrollbar.scrollToIndex(count - 1)">末行</SJFButton>
          </div>
          <code>渲染 {{ range.end - range.start }} 行</code>
        </div>
        <div class="log-host" aria-label="操作记录" role="region" style="height: 280px">
          <LogScrollbar />
          <div class="sjf-scrollbar__plane" :style="planeStyle">
            <div class="sjf-scrollbar__window" :style="windowStyle">
              <div v-for="index in indices" :key="index" class="log-row" :data-index="index" :style="rowStyle">
                <code>{{ String(index + 1).padStart(8, '0') }}</code>
                <span>{{ actions[index % actions.length] }}</span>
                <span class="muted">项目 {{ 100 + index % 900 }}</span>
              </div>
            </div>
          </div>
        </div>
      </article>
      <div class="code-card"><pre><code>{{ example }}</code></pre></div>
    </section>
    <section class="section">
      <div class="section-head"><h2>全局样式与局部覆盖</h2>
        <p>安装时传入 scrollbar，或运行时调用 SJFUI.configure 更新已挂载的实例。宿主属性优先于实例配置，实例配置优先于全局默认值。试试顶部换主题，默认滑块会跟着变色。</p>
      </div>
      <div class="code-card"><pre><code>{{ config }}</code></pre></div>
    </section>
    <section class="section">
      <div class="section-head"><h2>API</h2></div>
      <div class="api-card"><table class="api-table">
        <thead><tr><th>属性或方法</th><th>类型</th><th>说明</th></tr></thead>
        <tbody><tr v-for="row in entry.api" :key="row.prop">
          <td><code>{{ row.prop }}</code></td><td>{{ row.type }}</td><td>{{ row.description }}</td>
        </tr></tbody>
      </table></div>
    </section>
  </div>
</template>
<script setup vapor lang="ts">
import { reactive, ref, toRefs, useTemplateRef } from 'vue'
import SJFButton from '@/components/Button/index.vue'
import SJFIcon from '@/components/Icon/index.vue'
import SJFItem from '@/components/Item/index.vue'
import SJFList from '@/components/List/index.vue'
import { SJFScrollbar, SJF_SCROLLBAR_DEFAULTS, useVirtualScroll, vSjfScrollbar } from '@/index'
import SJFSlider from '@/components/Slider/index.vue'
import SJFSwitch from '@/components/Switch/index.vue'
import type { ComponentEntry } from '../catalog'

defineProps<{ entry: ComponentEntry }>()
const mode = ref('long')
const thickness = ref(SJF_SCROLLBAR_DEFAULTS.thickness)
const initial = {
  reserve: SJF_SCROLLBAR_DEFAULTS.reserve,
  hover: SJF_SCROLLBAR_DEFAULTS.visibility === 'hover',
  tint: true, custom: false,
}
const settings = reactive({ ...initial })
const { reserve, hover, tint, custom } = toRefs(settings)
const flags = [
  { key: 'reserve', name: '占用空间' }, { key: 'hover', name: '悬停显示' },
  { key: 'tint', name: '轨道底色' }, { key: 'custom', name: '局部青绿色' },
] as const
function reset() {
  mode.value = 'long'
  thickness.value = SJF_SCROLLBAR_DEFAULTS.thickness
  Object.assign(settings, initial)
}
const files = [
  { name: '项目交付清单', icon: 'fact_check' }, { name: '客户访谈记录', icon: 'description' },
  { name: '产品原型', icon: 'dashboard' }, { name: '季度预算明细', icon: 'table_chart' },
  { name: '团队周报', icon: 'article' }, { name: '品牌素材', icon: 'folder' },
]
const actions = ['更新项目进度', '添加交付附件', '归档会议纪要', '提交审核', '同步成员信息']
const count = 10_000_000
const fileHost = useTemplateRef<HTMLDivElement>('fileHost')
const LogScrollbar = new SJFScrollbar({
  axis: 'y', reserve: true, virtual: { count, itemHeight: 40, overscan: 3 },
})
const { indices, range, planeStyle, windowStyle, rowStyle } = useVirtualScroll(LogScrollbar)
const example = `const LogScrollbar = new SJFScrollbar({
  axis: 'y', reserve: true, virtual: { count: 10_000_000, itemHeight: 40 }
})
const { indices, planeStyle, windowStyle, rowStyle } = useVirtualScroll(LogScrollbar)

<div style="height: 280px">
  <LogScrollbar />
  <div class="sjf-scrollbar__plane" :style="planeStyle">
    <div class="sjf-scrollbar__window" :style="windowStyle">
      <div v-for="i in indices" :key="i" :style="rowStyle">第 {{ i + 1 }} 行</div>
    </div>
  </div>
</div>`
const config = `app.use(SJFUI, {
  scrollbar: { thickness: 8, radius: 4, visibility: 'auto', reserve: true }
})

SJFUI.configure({ scrollbar: { color: 'var(--md-sys-color-primary)' } })`
</script>
<style scoped>
.tools, .buttons, .caption, .file, .log-row { display: flex; align-items: center; gap: 12px; }
.tools, .caption { justify-content: space-between; }
.tools, .buttons { flex-wrap: wrap; }
.buttons { gap: 4px; }
.play, .demo-card { position: relative; }
.play { display: grid; grid-template-columns: minmax(0, 1fr) 224px; }
.settings {
  display: grid;
  align-content: center;
  gap: 10px;
  padding: 18px 22px;
  border-left: 1px solid var(--docs-border);
  font-size: 13px;
}
.wide { min-width: 1060px; }
.file, .log-row { box-sizing: border-box; height: 48px; padding: 0 18px; border-bottom: 1px solid var(--docs-border); font-size: 13px; }
.file strong, .log-row > span:first-of-type { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.file-icon { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 8px; }
.file-icon, .log-row:nth-child(even) { background: var(--md-sys-color-surface-container-low); }
.file-icon, .log-row code, .caption code { color: var(--md-sys-color-primary); }
.muted, .path { color: var(--md-sys-color-on-surface-variant); font-size: 12px; white-space: nowrap; }
.path { margin-right: auto; width: 45%; }
.log-row { height: 40px; font-variant-numeric: tabular-nums; }
@media (max-width: 760px) {
  .play { grid-template-columns: minmax(0, 1fr); }
  .settings { border-left: 0; border-top: 1px solid var(--docs-border); }
}
</style>
