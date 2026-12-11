# Collapse · v0.1

- 默认插槽或 `trigger` 放触发器，`content` 放展开内容。触发器可以使用 Button 或 List Item，并通过插槽提供的 `attrs` 关联展开区域。
- `v-model` 是布尔值。多个 Collapse 可以嵌套，也可以共享外层状态来组合手风琴。
- 折叠时保留内容 DOM，以局部 grid 行高过渡呈现，并将关闭区域设为 inert。

## 视觉与集成

沿用 Material 3 语义色，不固化主题颜色。所有尺寸从 Ordered Size 解析，并跟随全局或 Form 的尺寸上下文；表单控件通过 Label 统一布局和状态。

动效使用统一 duration/easing；库默认遵循系统减少动态效果，文档可以显式切换完整预览。交互示例与最简 API 见文档站对应组件页。
