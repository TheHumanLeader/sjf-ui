# SjfList

`SJFList` 和 `SJFItem` 统一处理菜单、树和标签页的排列、数据映射、选中状态、动画和键盘焦点。

## Data driven

```vue
<SJFList
  v-model="active"
  :list="items"
  item-title="title"
  item-subtitle="subtitle"
  item-icon="icon"
  item-value="id"
  active-color="#b73e6f"
  size="nm"
  :horizontal="false"
/>
```

- `horizontal` 默认 `false`。
- `horizontal` 与 `type="tree"` 组合时，根节点和子节点组沿横向展开，并输出 `aria-orientation="horizontal"`。
- `height` 接受数字（按 px）或 CSS 长度，并定义 **List 可视窗口** 的高度。
- 设置 `height` 后，分页按钮悬浮在窗口边缘，不再额外占一整行 / 一整列；不可继续翻页的一侧自动隐藏。
- 竖向 List 使用上 / 下悬浮按钮，横向 List 使用左 / 右悬浮按钮；横向内容会为边缘按钮预留少量空间。
- 分页按钮每次平滑移动一个当前可视区域；滚轮仍可连续缓动，到达边界后允许外层页面继续滚动。
- 翻页和滚轮使用同一逐帧缓动控制器：重复输入累加目标、反向输入立即转向，触摸 / 指针 / 键盘操作可打断。横向 List 也支持用纵向滚轮翻动。
- 普通模式翻页 320ms、滚轮 160ms；减少动态效果时保留更短的 180ms / 120ms 纯滚动过渡，不添加位移或缩放效果。
- `size` 使用 SJF Ordered Size，并传递给内部 `SjfItem`。
- `item-height-mode` 默认 `auto`，每项以当前 `size` 对应的控件高度为下限，随内容增高。设为 `fixed` 时，每项固定为其 `size` 对应的控件高度，超出的内容会被裁切。数据映射和插槽中的 `SjfItem` 都遵循此设置。
- 单选时 `v-model` 为一个值；`multiple` 时为值数组。
- 字段映射接受 key、点路径或 resolver function。
- `type` 支持 `list`、`menu`、`tree`、`tabs`，并自动生成正确的 ARIA role。
- `horizontal type="tabs"` 下，单行纯标题的左右留白与标题行框上下的实际留白相等。数据映射和手写 `SJFItem` 共用该规则。带图标、副标题或自定义插槽的项保留原有排版。
- `show-tree-lines` 在 `type="tree"` 时显示层级连线，默认关闭。切换连线不影响缩进、展开和选择。

## Active Motion

单选与 Multiple Active 保持各自的状态模型，但共享同一种“出现 / 消失”动效语言。

### Single select

单选时 List 内部只有一个共享的 active indicator：

```text
0 active
   ↓ center-out enter
Item A [ active ]
       ↓
       ↓  indicator slide
       ↓
Item B [ active ]
   ↓ center-in leave
0 active
```

- `0 → 1`：共享 indicator 在目标 Item 原地从中心向外扩充满。
- `A → B`：indicator 保持完整高亮块，在旧 Item 与新 Item 之间平滑滑动。
- `1 → 0`：indicator 在最后位置向中心收回。
- active 背景属于 List，不属于单个 Item。
- 滑动时同时插值宽、高和圆角，用于 title / subtitle 高度不同的 Item。
- 竖向 List 与横向 Tabs 使用同一套滑动逻辑。
- indicator 位于滚动内容内部，因此列表滚动时自然跟随内容，不需要逐帧重新测量。

### Multiple Active

Multiple Active 保持原来的 Item 级独立填充逻辑，不由 active 数量选择器或共享 indicator 接管。

每个 Item 被选中时，从中心向外填充：

```text
       ·
      ╱ ╲
     ╱   ╲
┌────────────┐
│   active   │
└────────────┘
```

- `transform-origin: center`。
- 选中：中心小块向四周扩展到完整 Item。
- 取消：反向向中心收回。
- 进入使用 Motion `enter`，退出使用 Motion `leave`。
- 每个 active Item 独立运行，不使用单选的共享 indicator。
- 文本 / icon 始终位于填充层上方。

系统启用 `prefers-reduced-motion: reduce` 时，两类 active 动画都会自动缩短到近乎即时。

## Composition

每个 List 的可用项共享一个 Tab 入口。方向键、Home 和 End 在当前层的可见项间移动，跳过禁用项。嵌套的 List 独立维护自己的焦点，输入框保留自己的按键处理。

- 菜单使用 `type="menu"`。方向键只移动焦点，Enter 或空格确认。用 `SJFDropdown menu` 包裹菜单，并把子级 Dropdown 的触发器设为 `SJFItem`，即可组合多级菜单。用 `SJFCollapse` 配合 `SJFItem` 可在列表内部展开子级。
- 标签页使用 `type="tabs" horizontal`。方向键、Home 和 End 同时切换单选值。Item 的 `aria-controls` 指向内容面板，面板以 `role="tabpanel"`、`aria-labelledby` 关联 Item。用 `v-show` 在切换期间保留输入状态。
- 树用 `#children` 组合下级。父项自动生成行内箭头、关联的子组和层级连线。点击行、Enter 或空格选择，点击箭头独立切换展开。↑ / ↓ 遍历可见节点，→ 展开或进入子级，← 收起或返回父级。

```vue
<SJFList v-model="active" type="tree" show-tree-lines>
  <SJFItem value="src" title="src" default-expanded>
    <template #children>
      <SJFItem value="index" title="index.ts" />
    </template>
  </SJFItem>
</SJFList>
```

数据模式自动递归读取非空的 `children` 数组。可用 `item-children` 指定字段路径或取值函数，`item-value` 应在整棵树中唯一。选择事件中的 index 为节点在同级中的位置。自定义 `#item` 时由插槽提供整行和下级结构。

```vue
<SJFList type="tree" item-value="id"
  :list="[{ id: 1, title: 'src', children: [{ id: 2, title: 'index.ts' }] }]" />
```

```vue
<SJFList>
  <SJFItem :active="active">
    <template #prepend>...</template>
    <template #content>...</template>
    <template #append>...</template>
  </SJFItem>
</SJFList>
```

横向单选列表可用 indicator="segmented" 显示分段选择，或用 indicator="underline" 显示等宽下划线页签。两种样式复用单选滑动指示条，跟随全局动效设置。左右键、Home、End 切换选项。
