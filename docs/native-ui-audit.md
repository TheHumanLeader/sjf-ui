# SJF 组件复用审查

首轮扫描记录了 148 个候选节点。迁移后剩余 23 个，其中 Table 为 0 个。每个模板节点计一次，循环生成的每一行不会重复计数。候选数包含组件实现自身所需的浏览器元素。

## 已迁移的界面

- [Table](../src/components/Table/index.vue) 统一使用 SJFForm 承载编辑器，按值选择 SJFInput、SJFInputNumber、SJFCheckbox。自定义插槽也继承单元格样式。表头筛选使用 SJFPopover，空状态和已知总数的分页使用 SJFEmpty、SJFPagination。
- [表格侧栏](../src/components/Table/Tools.vue) 使用 SJFList、SJFItem 和局部 SJFDrawer。列设置、查询条件和表格配置复用本库的输入、选择、勾选、开关、折叠和按钮。
- 文档站搜索、演示操作、主题切换、标签示例、状态、进度、跳转和可复制的示例代码已改用对应的 SJF 组件。
- 关闭、清空、展开、步进、移除等操作复用 SJFButton。需要由父组件控制紧凑布局时使用 plain 变体。
- 树形列表和标签页统一复用 SJFList、SJFItem，删除了旧 TreeNode 的行点击代理。

## 保留的节点

| 文件或组件 | 数量 | 浏览器职责 |
| --- | ---: | --- |
| Button | 1 | 原生按钮的焦点、禁用与键盘激活 |
| Item | 1 | 行根节点按 List 类型提供角色和焦点，支持独立的行内操作，回归键盘选择与树展开 |
| Input、InputNumber、Textarea、DatePicker、TimePicker、Checkbox、Radio、Switch、Slider、Upload | 10 | 控件自身的输入、选择和文件访问 |
| Select | 4 | 组合框输入、表单隐藏值、列表框和选项角色 |
| Form、Progress、shared/ModalShell | 3 | 原生提交、进度语义、模态焦点和顶层弹窗 |
| Popover、Collapse、Drawer | 3 | 触发器事件代理和局部抽屉的背景点击 |
| [Overlay 基础示例](cps/OverlayFoundationDemo.vue) | 1 | 为定位指令提供实际面板，验证滚动跟随和边缘翻转。右键菜单内容由 SJFList 和 SJFItem 渲染 |

## 复查

运行 npm run audit:ui 查看文件、行号和节点类型。npm test 对照 [基线](../tests/fixtures/native-ui.json) 检查各文件的增量。仍需人工核对同类型替换、运行时生成的控件、示例字符串和样式仿制。按 [项目规则](../AGENTS.md) 逐项审查后调整计数。

用 npx vite tests/fixtures --config vite.docs.config.ts 启动浏览器回归页。打开 /table-layout.html 检查表格几何、抽屉范围、单元格尺寸、键盘和提交行为。打开 /item-spacing.html 检查列表项间距。
