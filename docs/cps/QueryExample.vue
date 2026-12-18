<template>
  <div class="section-head">
    <h2>构造表格与高级查询</h2>
    <p>同一组列切换本地数组和模拟分页接口。先在表头筛选，再打开「高级查询」添加查询或分组。展开底部的「SJF-Query 请求预览」可查看合并后的条件。</p>
  </div>
  <div class="query-example">
    <div class="source-switch">
      <button type="button" :aria-pressed="!remote" @click="remote = false">静态数组</button>
      <button type="button" :aria-pressed="remote" @click="remote = true">动态分页</button>
    </div>
    <OrderTable v-if="remote" />
    <StudentTable v-else />
    <p v-if="remote" class="request">第 {{ request.page }} 页 · 每页 {{ request.pageSize }} 条 · {{ request.condition || '未设置查询条件' }}</p>
    <p v-else>姓名列只允许包含、等于和前缀匹配。年龄列支持大小比较、区间和集合筛选。</p>
  </div>
  <div class="code-card"><pre><code>{{ example }}</code></pre></div>
  <div class="section-head"><h2>SJF-Query 语法</h2></div>
  <p>字段可以写成 student.name。字符串用双引号，数字、true、false、null 不加引号。and 优先于 or，括号可改变组合顺序。</p>
  <div class="api-card"><table class="api-table">
    <thead><tr><th>运算符</th><th>语义</th><th>示例</th></tr></thead>
    <tbody>
      <tr><td>=、!=</td><td>相等、不等</td><td>student.name = "小明"</td></tr>
      <tr><td>&gt;、&gt;=、&lt;、&lt;=</td><td>大小比较</td><td>age &gt; 16</td></tr>
      <tr><td>between … and …</td><td>包含两端</td><td>age between 14 and 16</td></tr>
      <tr><td>in</td><td>匹配任一值</td><td>age in (14, 16, 18)</td></tr>
      <tr><td>not in</td><td>排除列表中的值</td><td>className not in ("1 班", "3 班")</td></tr>
      <tr><td>include</td><td>包含</td><td>student.name include "明"</td></tr>
      <tr><td>prefix-match、suffix-match</td><td>前缀、后缀</td><td>student.name prefix-match "小"</td></tr>
    </tbody>
  </table></div>
  <p>可单独从 sjf-ui/query 导入解析器。下方展示示例条件的解析结果。</p>
  <details><summary>查看条件树</summary><div class="code-card"><pre><code>{{ tree }}</code></pre></div></details>
</template>
<script setup vapor lang="ts">
import { ref } from 'vue'
import { SJFTable, SJFTableData, SJFQuery, type SjfColumnDefinition } from '@/index'

const remote = ref(false)
const request = ref({ page: 1, pageSize: 3, condition: '' })
const columns: SjfColumnDefinition[] = [
  { label: '学生姓名', column: 'student.name', width: 200,
    supports: [SJFQuery.Include, SJFQuery.EQ, SJFQuery.PrefixMatch], defsQuerySymbol: SJFQuery.Include },
  { label: '年龄', column: 'age', width: 140,
    supports: [SJFQuery.GT, SJFQuery.GTE, SJFQuery.LT, SJFQuery.LTE, SJFQuery.EQ, SJFQuery.Between, SJFQuery.IN, SJFQuery.NOT_IN] },
  { label: '班级', column: 'className', width: 200 },
]
const rows = ['小明', '李明', '小雨', '明月', '陈一', '明朗', '高明', '黎明', '周文'].map((name, i) => ({
  id: i + 1, student: { name }, age: 13 + (i + 3) % 7, className: (i % 3 + 1) + ' 班',
}))
const condition = 'SJF-Query { (student.name = "小明" or student.name include "明") and (age > 16 or age between 14 and 16) }'
const tree = JSON.stringify(SJFQuery.parse(condition), null, 2)
const source = new SJFTableData(async ({ page, pageSize, condition, signal }) => {
  request.value = { page, pageSize, condition }
  signal.throwIfAborted()
  const node = condition ? SJFQuery.parse(condition) : undefined
  const matched = node ? rows.filter(row => SJFQuery.test(row, node)) : rows
  return { rows: matched.slice((page - 1) * pageSize, page * pageSize), total: matched.length }
})
const StudentTable = new SJFTable({ name: '学生', columns, datasource: rows, condition })
const OrderTable = new SJFTable({ name: '学生', columns, datasource: source, condition,
  pagination: { page: 1, pageSize: 3 } })

const example = `import { SJFTable, SJFTableData, SJFQuery } from 'sjf-ui'

const rows = new SJFTableData(async ({ page, pageSize, condition, signal }) => {
  const response = await fetch('/api/students', {
    method: 'POST', signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ page, pageSize, condition }),
  })
  if (!response.ok) throw new Error('查询失败')
  return response.json() // { rows, total }
})

const OrderTable = new SJFTable({
  columns: [
    { label: '学生姓名', column: 'student.name',
      supports: [SJFQuery.Include, SJFQuery.EQ, SJFQuery.PrefixMatch],
      defsQuerySymbol: SJFQuery.Include },
    { label: '年龄', column: 'age',
      supports: [SJFQuery.GT, SJFQuery.GTE, SJFQuery.LT, SJFQuery.LTE,
        SJFQuery.EQ, SJFQuery.Between, SJFQuery.IN, SJFQuery.NOT_IN] },
  ],
  datasource: rows, // 本地可直接传数组
  pagination: { page: 1, pageSize: 20 },
  condition: '${condition}',
})

// 在模板中使用
<OrderTable />`
</script>
<style scoped>
.query-example { margin-block: 15px; }
.source-switch { display: flex; gap: 6px; margin-bottom: 10px; }
.source-switch button { padding: 7px 12px; border-radius: 6px; font-weight: 600; }
.source-switch button[aria-pressed=true] { background: var(--md-sys-color-primary-container); color: var(--md-sys-color-on-primary-container); }
.query-example p, .request { margin-top: 8px; color: var(--md-sys-color-on-surface-variant); font-size: 13px; overflow-wrap: anywhere; }
summary { cursor: pointer; color: var(--md-sys-color-primary); }
</style>
