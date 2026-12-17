<template>
  <div class="page page-narrow">
    <h1 class="page-title">Splitter 分栏</h1>
    <p class="page-subtitle">{{ entry.description }}</p>
    <section class="section">
      <div class="section-head">
        <h2>三栏工作区</h2>
        <p>拖动两条分隔线，或用 Tab 聚焦后按方向键调整。按住 Shift 加快调整，Home 和 End 可移到边界。</p>
      </div>
      <article class="demo-card">
        <div class="demo-titlebar split-toolbar">
          <div class="split-controls">
            <SJFButton icon="view_column" :variant="vertical ? 'text' : 'tonal'" :aria-pressed="!vertical" @click="vertical = false">横排</SJFButton>
            <SJFButton icon="view_agenda" :variant="vertical ? 'tonal' : 'text'" :aria-pressed="vertical" @click="vertical = true">竖排</SJFButton>
          </div>
          <code>{{ sizes.map(size => Math.round(size) + '%').join(' / ') }}</code>
          <SJFButton variant="text" icon="restart_alt" @click="sizes = [...initial]">重置比例</SJFButton>
        </div>
        <SJFSplitter
          v-model="sizes"
          :panels="['files', 'editor', 'info']"
          :vertical="vertical"
          :min-size="12"
          class="workspace"
          :class="{ stacked: vertical }"
        >
          <template #files>
            <div class="pane">
              <h3>项目文档</h3>
              <SJFList v-model="selected" aria-label="项目文档">
                <SJFItem v-for="doc in documents" :key="doc.title" :value="doc.title" :title="doc.title" icon="description" />
              </SJFList>
            </div>
          </template>
          <template #editor>
            <div class="pane document">
              <h3>{{ active.title }}</h3>
              <p>{{ active.summary }}</p>
              <ul>
                <li v-for="task in active.tasks" :key="task">{{ task }}</li>
              </ul>
            </div>
          </template>
          <template #info>
            <div class="pane">
              <h3>文档信息</h3>
              <dl>
                <div><dt>负责人</dt><dd>{{ active.owner }}</dd></div>
                <div><dt>状态</dt><dd>{{ active.status }}</dd></div>
              </dl>
            </div>
          </template>
        </SJFSplitter>
      </article>
      <div class="code-card"><pre><code>{{ example }}</code></pre></div>
    </section>
    <section class="section">
      <div class="section-head">
        <h2>按数量分块</h2>
        <p>传入面板数量，用默认插槽渲染每一块。每个面板都可以再放入一个分栏组件。</p>
      </div>
      <article class="demo-card">
        <div class="demo-titlebar split-toolbar">
          <div class="split-controls">
            <SJFButton variant="text" icon="remove" aria-label="减少面板" :disabled="count <= 1" @click="count--" />
            <strong>{{ count }} 块</strong>
            <SJFButton variant="text" icon="add" aria-label="增加面板" :disabled="count >= 8" @click="count++" />
          </div>
          <SJFButton
            :variant="locked ? 'tonal' : 'text'"
            :icon="locked ? 'lock' : 'lock_open'"
            :aria-pressed="locked"
            @click="locked = !locked"
          >锁定比例</SJFButton>
        </div>
        <SJFSplitter :panels="count" :disabled="locked" class="blocks">
          <template #default="{ index, size }">
            <div class="block">
              <strong>{{ index + 1 }}</strong>
              <span>{{ Math.round(size) }}%</span>
            </div>
          </template>
        </SJFSplitter>
      </article>
      <div class="code-card"><pre><code>{{ blocksExample }}</code></pre></div>
    </section>
    <section class="section">
      <div class="section-head"><h2>API</h2></div>
      <div class="api-card">
        <table class="api-table">
          <thead><tr><th>属性 / 插槽</th><th>类型</th><th>说明</th></tr></thead>
          <tbody>
            <tr v-for="row in entry.api" :key="row.prop">
              <td><code>{{ row.prop }}</code></td>
              <td>{{ row.type }}</td>
              <td>{{ row.description }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup vapor lang="ts">
import { computed, ref } from 'vue'
import SJFSplitter from '@/components/Splitter/index.vue'
import SJFButton from '@/components/Button/index.vue'
import SJFList from '@/components/List/index.vue'
import SJFItem from '@/components/Item/index.vue'
import type { ComponentEntry } from '../catalog'

const props = defineProps<{ entry: ComponentEntry }>()
const initial = [24, 52, 24]
const sizes = ref([...initial])
const vertical = ref(window.matchMedia('(max-width: 600px)').matches)
const count = ref(4)
const locked = ref(false)
const documents = [
  { title: '迭代计划', owner: '林沐', status: '进行中', summary: '本周优先完善文档工作区，让团队能在同一页浏览目录、阅读正文和查看文档信息。', tasks: ['支持拖动调整面板宽度', '为窄屏提供上下布局', '保留上次使用的分栏比例'] },
  { title: '设计评审', owner: '陈雨', status: '待评审', summary: '评审工作区在不同窗口尺寸下的表现。', tasks: ['检查长标题的显示', '验证键盘焦点顺序'] },
  { title: '发布清单', owner: '周宁', status: '已完成', summary: '发布前完成组件和文档的验收。', tasks: ['运行交互测试', '核对公开类型声明'] },
]
const selected = ref(documents[0].title)
const active = computed(() => documents.find(doc => doc.title === selected.value) ?? documents[0])
const markup = computed(() => vertical.value
  ? props.entry.code.replace('<SJFSplitter ', '<SJFSplitter vertical ')
  : props.entry.code)
const example = computed(() => `<script setup lang="ts" vapor>
import { ref } from 'vue'
import { SJFSplitter } from 'sjf-ui'

const sizes = ref([24, 52, 24])
<\/script>

<template>
  ${markup.value.replaceAll('\n', '\n  ')}
</template>`)
const blocksExample = `<SJFSplitter :panels="count" style="height: 140px">
  <template #default="{ index, size }">
    第 {{ index + 1 }} 块 · {{ Math.round(size) }}%
  </template>
</SJFSplitter>`
</script>

<style scoped>
.split-toolbar, .split-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.split-toolbar {
  padding: 8px 12px;
  font-size: 13px;
}
.workspace {
  height: 270px;
}
.workspace.stacked {
  height: 650px;
}
.stacked .pane {
  padding-block: 8px;
}
.stacked .pane h3 {
  margin-bottom: 4px;
}
.pane {
  padding: 16px;
  font-size: 13px;
  line-height: 1.8;
  overflow-wrap: anywhere;
}
.pane h3 {
  margin: 0 0 10px;
  font-size: 14px;
}
.document h3 {
  font-size: 20px;
}
.document ul {
  padding-inline-start: 1.4em;
}
.document li::marker, .block strong {
  color: var(--md-sys-color-primary);
}
.pane dl > div {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 4px;
  padding-block: 6px;
  border-bottom: 1px solid var(--docs-border);
}
.pane dd {
  margin: 0;
}
.pane dt, .block span {
  color: var(--md-sys-color-on-surface-variant);
}
.blocks {
  height: 140px;
}
.block {
  display: grid;
  height: 100%;
  justify-items: center;
  align-content: center;
  gap: 6px;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.block strong {
  font-size: 22px;
}
.api-table {
  overflow-wrap: anywhere;
}
@media (max-width: 600px) {
  .pane {
    padding: 8px;
  }
  .split-toolbar code {
    order: 1;
    width: 100%;
    text-align: center;
  }
}
</style>
