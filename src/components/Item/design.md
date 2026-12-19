# SjfItem

`SjfItem` 是 `SjfList` 的交互行。它可以由 List 数据模式自动创建，也可以通过插槽自由组合。

## Slots

- `prepend`: 前置图标、头像或状态。
- `content`: 主内容区域；未提供时渲染 `title` 与 `subtitle`。
- `append`: 后置描述、计数或状态图标。
- `children` 在树模式中放置子项。

`value` 存在时，Item 会接入最近的 `SjfList` active 模型；直接传入 `active` 时则通过 `update:active` 支持独立控制。

`size` 默认继承最近的 `SjfList`，也可在单个 Item 上覆盖。行高、内边距、间距、文字与图标都通过同一个 Size Recipe 解析。

单标题使用当前档字号。有 `subtitle` 时，标题字号降一档，副标题再降一档。超出尺寸轴下限时，使用最小档字号。

## 行语义和展开

在 SJFList 中，行按列表类型使用 option、menuitem、tab 或 treeitem，列表负责管理 Tab 入口。独立展示的静态行不进入 Tab 顺序。交互行支持点击、Enter 和空格，插槽内的输入和操作控件单独处理事件。

在树中用 `#children` 声明下级。每个父项自动在行尾放置由 SJFButton 和 SJFIcon 组成的箭头，保留 `#append`。动态生成子项时，可在 `<template #children>` 上用 `v-if` 控制分支是否存在。

分支默认收起，`default-expanded` 设置初值，`v-model:expanded` 双向绑定。点击箭头或按左右键切换时触发 `@toggle(expanded)`，不改变选中值。已展开时按 → 进入子级，叶节点或已收起时按 ← 返回父级。
