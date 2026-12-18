# SJF 组件复用审查

本次审查基于 `e261f4b`，覆盖组件库、文档站、演示、测试页面和 README。扫描了 74 个 Vue 文件，并检查了渲染代码和说明中的示例。43 个文件中共有 148 处候选位置。每个模板节点计一次，循环创建的多行也只计一次。下列数量用于安排迁移，包含必要的原生实现。

| 范围 | 候选位置 | 优先迁移 | 保留或专项核对 |
| --- | ---: | ---: | ---: |
| Table | 65 | 58 | 7 |
| 文档站和示例 | 41 | 28 | 13 |
| 其他组件 | 42 | 见下方逐项检查 | 包含控件自身的实现 |

运行 `npm run audit:ui` 可查看最新的文件、行号和元素类型。输出中的 template 表示原生模板节点，review 表示需要判断用途的事件或角色，literal 表示代码示例或渲染代码。`npm test` 对比每个文件中各类控件的数量。同文件同类型的一删一增、运行时生成的组件和纯样式仿制需要代码审查。

## 最先处理 Table

| 文件及原始行号 | 数量 | 建议 |
| --- | ---: | --- |
| [Tools.vue](../src/components/Table/Tools.vue#L2) 2–74 | 23 | 13 个按钮按用途换 SJFTabs、SJFList 或 SJFButton。6 个数字框换 SJFInputNumber，2 个开关换 SJFSwitch。另核对纵向页签容器和抽屉遮罩的键盘与焦点行为。 |
| [ColumnEditor.vue](../src/components/Table/ColumnEditor.vue#L3) 3–55 | 15 | 替换 10 个操作与切换按钮、2 个文本框、列宽数字框和勾选框。验证半选、拖拽手柄、折叠和批量变更。保留提交语义。 |
| [QueryGroup.vue](../src/components/Table/QueryGroup.vue#L5) 5–36 | 6 | 4 个增删操作换 SJFButton，值和上限换 SJFInput。保留数字文本、带引号的列表值和空字符串语义。 |
| [QueryEditor.vue](../src/components/Table/QueryEditor.vue#L2) 2–17 | 4 | 清空、应用换 SJFButton，预览换 SJFCollapse，保留回车提交和默认收起。 |
| [index.vue](../src/components/Table/index.vue#L24) 24–144 | 17 | 替换 12 个操作、筛选标签、翻页等按钮和 2 个筛选输入框。筛选浮层另核对锚点。第 80 行的单元格编辑器单独验证虚拟滚动、输入法、焦点与键盘提交。 |

Table 的查询字段、运算符、行间关系、表头筛选下拉和列固定位置已使用 SJFSelect。原生 select 命中数为零。上述 7 处保留或专项核对项为 3 个 form、2 个遮罩、1 个 tablist 和 1 个单元格编辑器。SJFForm 当前提供布局和上下文，根节点是 div，直接替换 form 会丢失浏览器提交语义。

## 文档站和可复制示例

| 位置 | 优先迁移 | 单独核对 |
| --- | --- | --- |
| [App.vue](App.vue#L21)、[ComponentsPage.vue](pages/ComponentsPage.vue#L10) | 2 个搜索框、主题与动效触发按钮 | 保留搜索快捷键、主题菜单传入的 attrs 和焦点归还 |
| [ComponentPage](pages/ComponentPage.vue#L15)、[FormPage](pages/FormPage.vue#L16)、[FoundationsPage](pages/FoundationsPage.vue#L15)、[InputPage](pages/InputPage.vue#L219)、[LabelPage](pages/LabelPage.vue#L191)、[ListPage](pages/ListPage.vue#L167) | 11 个尺寸、状态和布局按钮，1 个禁用勾选框 | LabelPage 的 10 个输入用于演示裸插槽。SJFInput 已含 Label，要避免重复标签和边框 |
| [QueryExample](cps/QueryExample.vue#L8)、[TablePage](pages/TablePage.vue#L9) | 3 个模式按钮、1 个折叠区和 1 个跳转数字框 | 保留跳转 form 的提交行为 |
| [OverlayFoundationDemo](cps/OverlayFoundationDemo.vue#L9) | 触发按钮和 3 个菜单动作 | 2 个面板用于演示定位基础能力，迁移前确认仍可验证滚动跟随和边缘翻转 |
| [RouterPage](pages/RouterPage.vue#L88)、[README](../README.md#L70) | 3 个示例按钮应导入并使用 SJFButton | 同时验证用户复制后的可运行性 |

## 其他组件与人工复核

- 其他组件中有 23 个 button。SJFButton 和 SJFItem 的根按钮承担自身语义。其余 21 个分布在 Alert、Chip、Input、InputNumber、List、Pagination、Select、Snackbar、Steps、Tooltip、Tree、Upload 和 shared/ModalShell。优先检查提示关闭、消息操作、弹窗关闭、默认触发器和上传移除等通用按钮。清空、步进和展开等内部操作要验证按下时保留输入焦点、键盘顺序、禁用和事件冒泡。
- 其余 19 处包括原生输入、隐藏值、文件选择、进度条、dialog、选项角色以及 Collapse、Popover、Tree 的事件容器。底层职责逐节点判断，避免组件递归、自身嵌套和重复键盘处理。
- 标签扫描之外，人工发现 [Table 的空状态](../src/components/Table/index.vue#L44)、[示例中的状态与进度条](pages/TablePage.vue#L26)、[文档版本标签](App.vue#L62) 可分别评估 SJFEmpty、SJFChip、SJFProgress。另需检查 [表格局部抽屉](../src/components/Table/Tools.vue#L17) 和 [筛选浮层](../src/components/Table/index.vue#L111) 能否复用 SJFDrawer、SJFPopover，同时保持表格内遮罩范围。此项不重复计数。

本清单记录审查结果。迁移时按 [项目规则](../AGENTS.md) 缩减检查基线并补交互回归。
