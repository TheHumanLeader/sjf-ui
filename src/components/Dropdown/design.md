# Dropdown · v0.1

- Dropdown 负责触发、定位和浮层开关。默认插槽或 `trigger` 放触发器，`content` 放浮层内容。自定义触发器可以绑定插槽提供的 `attrs` 来关联浮层。
- 嵌套 Dropdown 默认向右打开。点击父层内容可关闭其子层，点击整条分支外部可关闭该分支。`close` 关闭当前层，`closeAll` 关闭当前层及其上级，并归还焦点到最外层触发器。
- 与 `SJFList type="menu"` 组合时启用 `menu`。方向键移动焦点，右键打开子菜单，左键或 Escape 返回上一级。

## 视觉与集成

沿用 Material 3 语义色，不固化主题颜色。所有尺寸从 Ordered Size 解析，并跟随全局或 Form 的尺寸上下文；表单控件通过 Label 统一布局和状态。

动效使用统一 duration/easing；库默认遵循系统减少动态效果，文档可以显式切换完整预览。交互示例与最简 API 见文档站对应组件页。
