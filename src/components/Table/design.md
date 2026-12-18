# Table 超级表格

SJFTable 适用于按窗口取数、频繁编辑的工作区。核心 VirtualAxis 和 virtualScrollRange 从包入口独立导出，无 Vue 依赖。

## 构造组件

```vue
<script setup vapor lang="ts">
import { SJFTable, SJFTableData, SJFQuery } from 'sjf-ui'

const rows = new SJFTableData(async ({ page, pageSize, condition, signal }) => {
  const response = await fetch('/api/students', {
    method: 'POST', signal, headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ page, pageSize, condition }),
  })
  if (!response.ok) throw new Error('请求失败')
  return response.json()
})

const OrderTable = new SJFTable({
  datasource: rows,
  columns: [
    { label: '学生姓名', column: 'student.name',
      supports: [SJFQuery.Include, SJFQuery.EQ, SJFQuery.PrefixMatch],
      defsQuerySymbol: SJFQuery.Include },
    { label: '年龄', column: 'age' },
  ],
  pagination: { page: 1, pageSize: 20 },
  condition: 'SJF-Query { student.name include "明" and age between 14 and 16 }',
})
</script>
<template><OrderTable /></template>
```

构造函数返回 Vue Vapor 组件，模板使用本地变量名。datasource 可以直接传数组。后续有本地增删时，用 reactive 创建数组并操作该响应式数组。分页从 1 开始，回调可以返回 `{ rows, total }` 或数组。只有数组时，短页标志加载结束。未启用分页时，回调按 blockSize 取数。原有 SJFTable 标签仍可直接使用。

## 数据契约

- 用 rows 传本地数组，或用 datasource.getRows({ start, end, signal }) 提供分块数据。两者同时提供时使用 datasource。start 从 0 开始，end 不包含在范围内。
- 已知 rowCount 时，数据源需要支持按索引跳读且返回完整请求区间。未知总数时滚动到末尾会继续请求下一块，返回短块表示结束。已淘汰的区间在回滚时会重新请求，数据源需支持重读。
- 可见窗口之外的在途请求会收到 abort。缓存按最近使用顺序淘汰，默认 12 块，每块 100 行。可见区所需块优先保留。失败时可在行内重试。
- rowKey 默认为 id。请提供稳定且全局唯一的字符串或数字键，包括所有子节点。使用 treeField 指向已在行内提供的 children 数组，详情通过 #expand 渲染。打开的分支会额外持有对应的行。
- 编辑和粘贴生成 change 批次，包含 rowKey、field、previous、value。不会直接修改传入对象。草稿独立于区块缓存，编辑过的单元格会占用额外内存。更换数据源、替换 rows 或调用 refresh 将清空草稿和历史。业务端负责保存。
- 单元格插槽 #cell-字段名 提供 row、value、column、index。value 是当前值，row 是原始记录，index 是根数据索引。列 parse 可将输入文本转换为业务值，抛错拒绝本次编辑或整批粘贴。
- scrollToRow 使用从零开始的当前可见序列索引，含展开项。resetWidths 清空自动与手动宽度。refresh 重新读取数据并回到起点。

## 表头和工具栏

- columns 中的组使用 title 和 children，允许任意层级。叶列需要唯一 field，自动跨满剩余的表头行。组的 pinned 会传给子列，子列可以覆盖。跨固定区或被其他组隔开的同组列分别显示组名。
- 默认支持拖动列名或组名，在同一固定区内移动。靠近左右边缘时自动横向滚动。拖动叶列保留原有分组，拖动组名移动该段可见子列。设置 reorderable 为 false 可关闭。列宽仍可通过列名右缘的手柄调整。
- 列序变化后 column-order-change 返回包含隐藏列的全部字段顺序。顺序和显隐保存在当前表格实例中。变更列布局会清空坐标选区，已提交的编辑按行键和字段保留。
- 工具栏标签依次为 name（默认「清单」）、高级查询和配置。sidebarSide 默认为 right，可切换到 left。设置 sidebar 为 false 可隐藏工具栏。
- 「列与分组」默认显示层级连线，可搜索字段、列名和组名，按显隐或固定位置筛选。选择「仅显示匹配列」才会批量改变表格显示，至少保留一列。拖到组名中间加入分组，上下边缘用于调序。跨固定区时继承目标位置。点击「…」可新建、重命名或解散分组。
- resetColumns() 恢复默认列序、层级、固定位置、宽度和显隐。抽屉的「恢复默认」还会恢复表格配置。设置保存在当前实例内。

## 分页和筛选

- pagination 默认关闭。打开时每页按 pageSize 个根行展示（默认 50），调用 scrollToRow 按全部结果的根行索引切页。已知总数时使用分页器，未知总数时逐页加载。翻页清除选区、折叠展开行，保留按行键记录的编辑。page-change 传递从 1 开始的页码和每页行数。
- 连续滚动时每次请求 blockSize 行，分页时每次请求一页。overscanRows 和 overscanColumns 分别指定上下、左右每侧的预渲染数量，默认 4 和 1。实际渲染还包括可见窗口、换行列和固定列。
- 高级查询抽屉显示表头筛选，支持添加查询和嵌套分组。每组首行省略连接词，后续行可独立选择「且」或「或」。表头筛选接在高级查询整体之后，默认使用「且」。底部的 SJF-Query 请求预览默认收起。应用时一次提交表头与高级条件，关闭时丢弃草稿。
- 表头筛选与高级查询组合为 [SJF-Query](../../../docs/spec/sjf-query.md) 表达式。condition 为初始条件，condition-change 返回合并后的条件。分组、点分字段、列运算符限制同时用于本地和远程模式。配置页搜索只改变列的显示。
- 本地数据按原始根行筛选，保留编辑草稿。SJFTableData 将 condition 交给分页回调。普通分块数据源可实现 query(condition) 返回新数据源。旧版 filter(filters) 继续支持表头筛选。全量汇总由业务随筛选条件更新。

## 底部汇总

- 在叶列上设置 summary。sum、avg、min、max 统计有效数字和数字字符串，count 统计非空值。数字默认最多显示两位小数。可用 #summary-字段名 插槽读取原始 value 和 column 定制显示。
- rows 模式对全部根行计算，展开子节点不会重复计入。datasource 模式统计视口内已经加载的数据行，不包含详情、占位行和预渲染的缓冲行。两种模式都使用提交后的本地编辑值。
- summary-row 可按字段传入外部计算的整行结果，跳过自动统计。大规模数据的全量合计建议由后端计算，编辑后由业务同步更新。

## 布局

- height 包含表头、表体和汇总行，不含状态栏。滚动条只占表体区域。表头和汇总行按表体可用宽度同步横向滚动，右上角用表头底色填充。
- 当全局滚动条配置为 hover 且开启 reserve 时，Table 为溢出的方向固定预留滑块粗细加 4px 的空间。悬停仅改变滑块可见性。关闭 reserve 后，滑块覆盖在表体上。
- 行列共享稀疏树状数组，记录实测尺寸与预估值的差。索引查找和累计尺寸查询均为对数复杂度。额外的根节点索引维护已展开分支的长度，展开或折叠时重新测量受影响位置以后的可见行。
- 纵向滚动条映射到最多 800 万物理像素，普通滚轮按逻辑像素增量滚动。行高通过 ResizeObserver 批量测量并保持首个可见行的位置。滚动条拖动的精度受原生滚动条分辨率限制。
- 默认纵向缓冲四行，横向缓冲一列。pinned 为 left 或 right 时列固定，若两侧挤占到中间不足 64px，固定列降级为普通列。wrap 列在可见行中常驻，避免横向滚动时丢失换行高度。
- 自动列宽以已渲染内容为依据，只增长到 maxWidth。手动拖动后以指定宽度为准。自定义渲染器的异步高度也可被测量。固定高度时超高内容被裁切。
- 支持方向键、Shift 扩选、鼠标拖选、F2、Enter、Tab、Esc、纯文本 TSV 复制粘贴及 Ctrl/Cmd+Z、Ctrl/Cmd+Y。操作限已加载的区域，撤销记录最多 100 批。

## 单元格编辑

cell-字段名 和 edit-字段名 两种插槽都提供 SJFForm cell 上下文。直接放入的表单控件铺满单元格，继承表格 size 和列 align，焦点框由单元格绘制。普通文本、进度条和标签仍使用原有内容布局。默认渲染的纯文本单元格无需挂载表单。

wrap 文本列编辑时使用 SJFTextarea，保留换行和当前行高，Shift + Enter 插入换行。默认根据值选择文本框、数字框或复选框。空值和自定义 parse 默认使用文本框，列 editor 可固定为 text、number 或 checkbox。

edit-字段名 插槽接收 row、column、value、update、commit、cancel。value 是编辑草稿字符串。调用 update 更新草稿，commit 校验并提交，cancel 放弃修改。自定义选择器也继承单元格布局。用 parse 将草稿转换为业务类型。
