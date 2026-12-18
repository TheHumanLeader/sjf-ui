<template>
  <div class="page grid-page">
    <p class="page-kicker">DATA DISPLAY</p>
    <h1 class="page-title">Table 超级表格</h1>
    <p class="page-subtitle">{{ entry.description }}</p>
    <section class="workspace-grid">
      <div class="grid-toolbar">
        <SJFList class="mode-switch" horizontal indicator="segmented" aria-label="示例模式"
          :model-value="mode" @update:model-value="mode = Number($event)">
          <SJFItem v-for="(label, i) in modes" :key="label" :value="i" :title="label" />
        </SJFList>
        <SJFForm native v-if="mode === 0" @submit.prevent="jump">
          <div class="jump-target"><SJFInputNumber aria-label="目标行号" :min="1" :max="total" :controls="false" :allow-empty="false" v-model="target" /></div>
          <SJFButton type="submit" variant="tonal" icon="my_location">跳转</SJFButton>
          <SJFButton variant="text" @click="jumpTo(1)">首行</SJFButton>
          <SJFButton variant="text" @click="jumpTo(total)">末行</SJFButton>
        </SJFForm>
        <SJFButton variant="text" icon="width" @click="grid?.resetWidths()">重置列宽</SJFButton>
      </div>
      <SJFTable ref="grid" :key="mode" :columns="columns" :datasource="source" :rows="mode === 2 ? tree : undefined"
        :tree-field="mode === 2 ? 'children' : undefined" row-key="id" label="订单明细" editable
        name="订单清单" :height="540" :estimated-row-height="40" :block-size="80" @change="changed">
        <template #summary-progress="{ value }">{{ value == null ? '—' : '平均 ' + Number(value).toFixed(1) + '%' }}</template>
        <template #cell-code="{ value }"><span class="order-code">{{ value }}</span></template>
        <template #edit-status="{ value, update, commit }">
          <SJFSelect aria-label="状态" :model-value="value" :options="statuses" @change="update($event); commit()" />
        </template>
        <template #cell-status="{ value }">
          <SJFChip size="sm" class="order-status" :class="{ done: value === '已交付', pending: value === '待确认' }">{{ value }}</SJFChip>
        </template>
        <template #cell-progress="{ value }">
          <span class="order-progress"><SJFProgress size="sm" :model-value="Number(value)" />{{ value }}%</span>
        </template>
        <template #expand="{ row }">
          <div class="order-details">
            <strong>{{ row.code }} · 订单详情</strong>
            <span>收货地点　{{ row.city }} · {{ row.name }}</span>
            <span>跟进人　{{ row.owner }}</span>
            <span>{{ row.note }}</span>
          </div>
        </template>
      </SJFTable>
      <div class="grid-help">
        <span>{{ mode === 0 ? '模拟远程数据，按需生成 1,000 万行 × 100 列' : mode === 1 ? '未提供总行数，每次加载 80 行，滚动到底部自动续载' : '点箭头展开子节点，点加号查看详情' }}</span>
        <span v-if="lastChange" role="status">{{ lastChange }}</span>
      </div>
    </section>

    <section class="section">
      <QueryExample />
    </section>
    <section class="section">
      <div class="section-head"><h2>表头与汇总</h2></div>
      <div class="grid-tips">
        <p>拖动列名或组名调整顺序。打开「配置 → 列与分组」，用手柄拖入其他分组，点击「…」新建、重命名或解散分组。</p>
        <p>金额求和、进度取平均、状态计数。远程模式只统计当前可见且已加载的行，树形模式统计全部根订单。</p>
      </div>
      <p class="grid-note">在「表格」中设置分页、预渲染行列数和侧边栏位置。搜索列名可只显示匹配的列。要筛选数据行，悬停表头并点击漏斗。</p>
      <div class="section-head"><h2>编辑与选区</h2></div>
      <div class="grid-tips">
        <p><kbd>双击</kbd> 或 <kbd>F2</kbd> 编辑，也可直接键入。Enter 提交并下移，Esc 取消。拖动表头右侧调整宽度。</p>
        <p><kbd>Shift</kbd> + 方向键或鼠标拖选。支持复制、粘贴制表符分隔的数据，Ctrl + Z 撤销，Ctrl + Y 重做。</p>
      </div>
      <p class="grid-note">双击「交付备注」可原位编辑多行文字，Shift + Enter 换行。「状态」通过编辑插槽使用下拉框。</p>
      <div class="code-card"><pre><code>&lt;template #edit-status="{ value, update, commit }"&gt;
  &lt;SJFSelect aria-label="状态" :model-value="value" :options="statuses"
    @change="update($event); commit()" /&gt;
&lt;/template&gt;</code></pre></div>
      <p class="grid-note">示例只在当前模式内保留编辑。切换数据源会清空改动。粘贴前请先加载目标区域。</p>
    </section>
    <section class="section">
      <div class="section-head"><h2>插槽里的表单控件</h2>
        <p>直接点击下表编辑，或拖动列宽。控件自动铺满单元格，行高由表格控制。</p>
      </div>
      <SJFTable class="slot-fields" :rows="slotRows" :columns="slotColumns" :row-height="56" :height="154"
        :sidebar="false" :filterable="false" label="订单录入">
        <template #cell-owner="{ index }"><SJFInput label="负责人" v-model="slotRows[index].owner" /></template>
        <template #cell-amount="{ index }"><SJFInputNumber label="金额" v-model="slotRows[index].amount" /></template>
        <template #cell-note="{ index }"><SJFTextarea label="交付备注" v-model="slotRows[index].note" /></template>
        <template #cell-status="{ index }"><SJFSelect label="状态" v-model="slotRows[index].status" :options="statuses" /></template>
      </SJFTable>
      <div class="code-card"><pre><code>&lt;template #cell-note="{ index }"&gt;
  &lt;SJFTextarea label="交付备注" v-model="slotRows[index].note" /&gt;
&lt;/template&gt;</code></pre></div>
      <p class="grid-note">这里的 v-model 直接更新响应式行数据。需要由表格管理提交和撤销时，使用上面的编辑插槽。</p>
    </section>
    <section class="section">
      <div class="section-head"><h2>分块数据源</h2><p>列宽可设为像素或 auto。左右固定列空间不足时自动随内容滚动。</p></div>
      <div class="code-card"><pre><code>{{ sample + entry.code }}</code></pre></div>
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
import SJFItem from '@/components/Item/index.vue'
import SJFList from '@/components/List/index.vue'
import SJFInput from '@/components/Input/index.vue'
import SJFTextarea from '@/components/Textarea/index.vue'
import SJFChip from '@/components/Chip/index.vue'
import SJFProgress from '@/components/Progress/index.vue'
import SJFInputNumber from '@/components/InputNumber/index.vue'
import SJFSelect from '@/components/Select/index.vue'
import SJFForm from '@/components/Form/index.vue'
import { computed, ref, useTemplateRef, watch } from 'vue'
import { SJFTable } from '@/components/Table/factory'
import QueryExample from '../cps/QueryExample.vue'
import SJFButton from '@/components/Button/index.vue'
import { evaluateSjfQuery, parseSjfQuery } from '@/core/query'
import type { SjfTableChange, SjfTableColumn, SjfTableRequest, SjfTableSource } from '@/components/Table'
import type { ComponentEntry } from '../catalog'

defineProps<{ entry: ComponentEntry }>()
const total = 10_000_000
const modes = ['千万行', '无限加载', '树形明细']
const mode = ref(0)
const target = ref(5_000_000)
const lastChange = ref('')
const grid = useTemplateRef<{ scrollToRow: (index: number) => void; resetWidths: () => void }>('grid')
function jumpTo(row: number) {
  target.value = row
  grid.value?.scrollToRow(row - 1)
}
function jump() { jumpTo(Math.round(Number(target.value))) }
function changed(changes: SjfTableChange[]) { lastChange.value = '本地修改 ' + changes.length + ' 个单元格' }
watch(mode, () => { lastChange.value = '' })

const statuses = ['已交付', '进行中', '待确认'].map(value => ({ label: value, value }))
const clients = ['云杉科技', '松石数字', '山海设计', '拾光文化', '星澜智造', '远航物流', '青藤医疗', '桥川科技']
const cities = ['杭州', '苏州', '北京', '深圳', '上海', '成都', '南京']
const names = ['许一宁', '周晨', '林知夏', '陈言', '徐若航']
const notes = ['按计划发货', '到货前与收货人确认时间，分两批交付，随箱附验收清单。', '已复核', '需开具专票', '优先配送']
const slotRows = ref([
  { owner: '陈言', amount: 4160, note: notes[1], status: '进行中' },
  { owner: '许一宁', amount: 7341, note: notes[0], status: '待确认' },
])
const slotColumns: SjfTableColumn[] = [
  { field: 'owner', title: '负责人', width: 140 },
  { field: 'amount', title: '金额 (元)', width: 130, align: 'right' },
  { field: 'note', title: '交付备注', width: 270 },
  { field: 'status', title: '状态', width: 140 },
]
const extras = Array.from({ length: 92 }, (_, i) => ({ field: 'm' + i, title: '指标 ' + (i + 1), width: 100, align: 'right' as const }))
const columns = computed<SjfTableColumn[]>(() => [
  { field: 'code', title: '订单编号', pinned: 'left', width: mode.value === 2 ? 210 : 148 },
  { title: '客户信息', children: [
    { field: 'name', title: '客户名称', width: 'auto', minWidth: 112, maxWidth: 250 },
    { field: 'city', title: '城市', width: 80 },
  ] },
  { title: '订单执行', children: [
    { title: '结算与进度', children: [
      { field: 'amount', title: '金额 (元)', width: 114, align: 'right', summary: 'sum' },
      { field: 'progress', title: '完成进度', width: 138, summary: 'avg' },
    ] },
    { title: '交付安排', children: [
      { field: 'owner', title: '负责人', width: 90 },
      { field: 'note', title: '交付备注', width: 210, wrap: true },
    ] },
  ] },
  ...Array.from({ length: 23 }, (_, i) => ({
    title: '指标组 ' + (i + 1), children: extras.slice(i * 4, i * 4 + 4),
  })),
  { field: 'status', title: '状态', pinned: 'right', width: 94, summary: 'count' },
])

const progressValues = [100, 65, 30, 100, 85, 50, 100]
function sampleValue(field: string, i: number): string | number {
  const progress = progressValues[i % 7]
  switch (field) {
    case 'code': return 'SO-' + String(i + 1).padStart(8, '0')
    case 'name': return clients[i % clients.length]
    case 'city': return cities[i % cities.length]
    case 'amount': return 900 + (i * 3181 + 3260) % 98200
    case 'owner': return names[(i * 3) % names.length]
    case 'note': return notes[i % notes.length]
    case 'progress': return progress
    case 'status': return progress === 100 ? '已交付' : progress < 40 ? '待确认' : '进行中'
    default: return (i * 27 + Number(field.slice(1)) * 7) % 1000
  }
}
const fields = ['code', 'name', 'city', 'amount', 'owner', 'note', 'progress', 'status', ...extras.map(col => col.field)]
function order(i: number) {
  return { id: i + 1, ...Object.fromEntries(fields.map(field => [field, sampleValue(field, i)])) }
}

// Simulate server-side filtering. Keep one cursor per fetched block, never
// materialize all matching rows, and yield periodically for sparse matches.
function filteredSource(text: string): SjfTableSource {
  const condition = parseSjfQuery(text)
  const cursors = new Map([[0, 0]])
  return {
    async getRows({ start, end, signal }) {
      const rows = []
      let i = cursors.get(start) ?? 0
      let skip = cursors.has(start) ? 0 : start
      while (i < total && rows.length < end - start) {
        if (i && i % 50000 === 0) await new Promise(resolve => setTimeout(resolve, 0))
        signal.throwIfAborted()
        if (evaluateSjfQuery(condition, field => sampleValue(field, i))) {
          if (skip) skip--
          else rows.push(order(i))
        }
        i++
      }
      cursors.set(end, i)
      return rows
    },
  }
}
async function getRows({ start, end, signal }: SjfTableRequest) {
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, 90)
    signal.addEventListener('abort', () => { clearTimeout(timer); reject(signal.reason) }, { once: true })
  })
  return Array.from({ length: end - start }, (_, i) => order(start + i))
}
const source = computed<SjfTableSource | undefined>(() => mode.value === 2
  ? undefined : { rowCount: mode.value === 0 ? total : undefined, getRows, query: filteredSource })
const tree = Array.from({ length: 24 }, (_, i) => ({
  ...order(i),
  children: [
    { ...order(100 + i * 2), children: [order(400 + i)] },
    order(101 + i * 2),
  ],
}))
const sample = `const columns = [
  { field: 'id', title: 'ID', pinned: 'left', width: 112 },
  { title: '订单', children: [
    { field: 'name', title: '名称', width: 'auto' },
    { field: 'amount', title: '金额', summary: 'sum', align: 'right' },
  ] },
]
const source = {
  rowCount: 10_000_000,
  getRows({ start, end, signal }) {
    return fetch(\`/api/rows?start=\${start}&end=\${end}\`, { signal })
      .then(response => response.json())
  },
}

`
</script>

<style scoped>
.grid-page { width: min(1440px, calc(100vw - var(--docs-sidebar-width) - 56px)); padding-top: 32px; }
.grid-page .page-title { font-size: clamp(28px, 3vw, 42px); }
.workspace-grid { margin-top: 24px; }
.grid-toolbar, .grid-toolbar form, .grid-help, .order-details {
  display: flex; gap: 8px; align-items: center; flex-wrap: wrap;
}
.grid-toolbar { justify-content: space-between; margin-bottom: 14px; }
.grid-toolbar form { margin-left: auto; }
.jump-target { width: 106px; }
.grid-help, .grid-note { font-size: 12px; color: var(--md-sys-color-on-surface-variant); line-height: 1.7; }
.grid-help { margin-top: 10px; justify-content: space-between; }
.slot-fields { max-width: 682px; }
.order-code { font-family: ui-monospace, Consolas, monospace; color: var(--md-sys-color-primary); }
.order-status {
  --tone: var(--md-sys-color-primary);
  display: inline-flex; align-items: center; gap: 5px; border-radius: 5px; padding: 2px 7px;
  color: var(--tone); background: color-mix(in srgb, var(--tone) 10%, transparent); font-size: 11px;
}
.order-status::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.order-status.done { --tone: light-dark(#087459, #76dcc4); }
.order-status.pending { --tone: light-dark(#995208, #ffbe78); }
.order-progress { display: flex; align-items: center; justify-content: space-between; }
.order-progress > :deep(.sjf-progress) { width: 56%; }
.order-details { gap: 12px 28px; padding: 8px; line-height: 1.8; }
.grid-tips { display: grid; gap: 20px; grid-template-columns: 1fr 1fr; font-size: 14px; line-height: 2; }
.grid-tips p { margin: 0; }
.grid-page .api-table { overflow-wrap: anywhere; }
@media(max-width: 720px) {
  .grid-page { width: calc(100vw - 28px); }
  .grid-tips { grid-template-columns: 1fr; }
  .grid-toolbar form { margin-left: 0; }
}
</style>
