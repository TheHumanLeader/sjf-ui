# SJF-UI 项目开发规则

## 必须使用本库组件

本规则适用于整个仓库，包括组件内部的组合界面、Table 工具栏与抽屉、文档站、演示、示例代码和测试中的业务界面。新增或修改交互控件时，**已有 SJF 组件能承担该职责，就必须使用它**。修到已有的原生控件时一并迁移，禁止沿用历史写法新增同类实现。

1. 写代码前先查 `COMPONENTS.md`、`src/index.ts` 和对应组件的 `index.ts`、`index.vue`、`design.md`，确认属性、插槽、事件和键盘行为。组件库内部直接导入相邻组件，避免从库入口反向导入产生循环依赖。
2. 先组合已有组件。能力不足时在对应基础组件中补通用能力并验证原有使用场景。库中确实没有对应组件时，先设计可复用的 SJF 组件，再用于上层界面。
3. 禁止用原生控件、带点击事件的普通元素、手写弹层、第三方控件或复制样式来替代本库组件。原型、临时实现、文档演示、窄空间、性能猜测都不能作为绕过理由。
4. 沿用主题语义色、尺寸体系、图标、表单上下文和 Overlay 机制。保留可访问名称、禁用与焦点状态、键盘操作、输入法、受控值及事件语义。

| 界面职责 | 必须复用 |
| --- | --- |
| 操作按钮、图标按钮 | SJFButton、SJFIcon |
| 文本、搜索、多行、数字 | SJFInput、SJFTextarea、SJFInputNumber |
| 下拉选值、长列表搜索 | SJFSelect，字段多时启用 searchable |
| 多选、单选、开关、滑块 | SJFCheckbox、SJFRadio、SJFSwitch、SJFSlider |
| 表单、标签、日期、时间、上传 | SJFForm、SJFLabel、SJFDatePicker、SJFTimePicker、SJFUpload |
| 菜单、列表、树、页签、分页 | SJFDropdown 配合 SJFList 和 SJFItem、SJFTree、SJFTabs、SJFPagination |
| 对话框、抽屉、浮层、提示 | SJFDialog、SJFDrawer、SJFPopover、SJFTooltip、SJFSnackbar |
| 数据展示与布局 | 按职责复用 SJFTable、SJFProgress、SJFEmpty、SJFCollapse、SJFDivider、SJFSplitter、SJFScrollbar 等 |

## 原生实现的边界

- 基础组件实现自身语义必须使用的底层元素可以保留，例如 SJFButton 的 button、SJFInput 的 input、SJFSelect 的 combobox 输入和 listbox 选项、SJFUpload 的文件输入。该例外只覆盖必要节点，不能扩大到整个文件或整个组件目录。
- 允许普通文档结构、真实导航链接、排版容器、无交互的语义表格、SVG 和内部隐藏表单值。任何模拟已有控件的可交互元素均须遵守复用规则。
- 遇到原生焦点、浏览器能力或依赖环等确实无法组合的情况，须在具体节点旁写明所需行为、无法复用的原因及验证方法。不得整页豁免或为了通过检查而放宽规则。

## 交付前检查

- 运行 `npm run audit:ui` 查看控件所在文件和行号，对照 [历史审查清单](docs/native-ui-audit.md) 区分底层实现和待迁移项。`npm test` 会按文件、控件类型检查增量。迁移后同步缩减 `tests/fixtures/native-ui.json` 中的对应计数。禁止将历史数量当作新增配额或未经审查批量刷新清单。
- 检查本次涉及的模板、渲染函数、文档字符串和事件处理器。核对原生标签、动态组件、ARIA 角色、自制控件以及 SJF 组件是否实际接入。发现漏用时直接修复并补回归验证。
- 运行 `npm test`、`npm run typecheck`、`npm run build`、`npm run docs:build`。界面改动还要在真实页面验证主题、尺寸、鼠标、键盘、焦点和浮层边界。
- 交付时说明复用了哪些组件、完成了哪些验证。保留必要原生节点时说明具体位置和原因。
