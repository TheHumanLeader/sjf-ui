# SjfItem

`SjfItem` 是 `SjfList` 的交互行。它可以由 List 数据模式自动创建，也可以通过插槽自由组合。

## Slots

- `prepend`: 前置图标、头像或状态。
- `content`: 主内容区域；未提供时渲染 `title` 与 `subtitle`。
- `append`: 后置描述、计数或状态图标。

`value` 存在时，Item 会接入最近的 `SjfList` active 模型；直接传入 `active` 时则通过 `update:active` 支持独立控制。

`size` 默认继承最近的 `SjfList`，也可在单个 Item 上覆盖。行高、内边距、间距、文字与图标都通过同一个 Size Recipe 解析。

单标题使用当前档字号。有 `subtitle` 时，标题字号降一档，副标题再降一档。超出尺寸轴下限时，使用最小档字号。

在 `SJFList type="tree"` 中，父项通过 `aria-expanded` 描述展开状态，用 `@toggle="open = $event"` 接收右方向键展开和左方向键收起请求。展开不改变选中值。已展开时按 → 进入子级，叶节点或已收起时按 ← 返回父级。

按 Enter、空格或点击 Item 会选择该项。鼠标展开操作使用同级的 SJFButton，避免展开时触发选中。
