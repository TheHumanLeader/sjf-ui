export interface ComponentEntry {
  name: string
  label: string
  group: string
  description: string
  code: string
  path: string
  api: { prop: string; type: string; description: string }[]
}

/** Keep old bookmarks while the three navigation patterns share List. */
export function resolveDocsRoute(hash: string): { path: string; section: string } {
  const [rawPath, section = ''] = hash.replace(/^#/, '').split('#')
  const path = rawPath || '/'
  const recipes: Record<string, string> = {
    '/components/menu': 'list-menu',
    '/components/tree': 'list-tree',
    '/components/tabs': 'list-tabs',
  }
  if (Object.hasOwn(recipes, path)) return { path: '/components/list', section: recipes[path] }
  return { path: path === '/components/data-grid' ? '/components/table' : path, section }
}

export function matchesComponentSearch(entry: ComponentEntry, query: string): boolean {
  const keyword = query.trim().toLowerCase()
  return [
    `${entry.name} ${entry.label} ${entry.path} ${entry.description}`,
    entry.name + entry.label + entry.description,
  ].some(text => text.toLowerCase().includes(keyword))
}

export const componentCatalog: ComponentEntry[] = [
  {
    name: 'Button',
    label: '按钮',
    group: '通用组件',
    description: '四种按钮层级、图标、加载与禁用状态。',
    code: '<SJFButton icon="add" @click="create">新建项目</SJFButton>',
    path: '/components/button',
    api: [
      {
        prop: 'variant',
        type: 'filled / tonal / outlined / text / plain',
        description: '视觉层级',
      },
      {
        prop: 'loading',
        type: 'boolean',
        description: '加载时阻止重复点击',
      },
      {
        prop: 'icon',
        type: 'string',
        description: 'Material Symbols 名称',
      },
    ],
  },
  {
    name: 'Icon',
    label: '图标',
    group: '通用组件',
    description: 'Material Symbols 图标与严格方形尺寸。',
    code: '<SJFIcon name="10k" type="material-symbols" />',
    path: '/components/icon',
    api: [
      {
        prop: 'name',
        type: 'string',
        description: '图标名称',
      },
    ],
  },
  {
    name: 'Avatar',
    label: '头像',
    group: '通用组件',
    description: '图片头像、名称缩写与加载失败回退。',
    code: '<SJFAvatar name="林 沐" size="md" />',
    path: '/components/avatar',
    api: [
      {
        prop: 'src',
        type: 'string',
        description: '图片地址',
      },
      {
        prop: 'name',
        type: 'string',
        description: '回退名称',
      },
      {
        prop: 'square',
        type: 'boolean',
        description: '方形头像',
      },
    ],
  },
  {
    name: 'Badge',
    label: '徽标',
    group: '通用组件',
    description: '数量、封顶计数与小圆点提示。',
    code: '<SJFBadge :value="12"><SJFButton>收件箱</SJFButton></SJFBadge>',
    path: '/components/badge',
    api: [
      {
        prop: 'value',
        type: 'string / number',
        description: '计数',
      },
      {
        prop: 'max',
        type: 'number',
        description: '显示上限，默认 99',
      },
      {
        prop: 'dot',
        type: 'boolean',
        description: '显示圆点',
      },
    ],
  },
  {
    name: 'Chip',
    label: '标签',
    group: '通用组件',
    description: '可切换、可移除的信息标签。',
    code: '<SJFChip v-model="active" selectable closable label="设计" />',
    path: '/components/chip',
    api: [
      {
        prop: 'modelValue',
        type: 'boolean',
        description: '选中状态',
      },
      {
        prop: 'selectable',
        type: 'boolean',
        description: '允许切换',
      },
      {
        prop: 'close',
        type: 'event',
        description: '请求移除',
      },
    ],
  },
  {
    name: 'Card',
    label: '卡片',
    group: '通用组件',
    description: '组合标题、内容和操作区的内容容器。',
    code: '<SJFCard title="项目概况" variant="outlined">内容</SJFCard>',
    path: '/components/card',
    api: [
      {
        prop: 'title',
        type: 'string',
        description: '标题',
      },
      {
        prop: 'variant',
        type: 'outlined / filled / elevated',
        description: '层级',
      },
      {
        prop: 'header / footer',
        type: 'slots',
        description: '自定义头尾',
      },
    ],
  },
  {
    name: 'Divider',
    label: '分隔线',
    group: '通用组件',
    description: '水平、垂直以及带文字的内容分隔。',
    code: '<SJFDivider label="更多内容" />',
    path: '/components/divider',
    api: [
      {
        prop: 'label',
        type: 'string',
        description: '分隔文本',
      },
      {
        prop: 'vertical',
        type: 'boolean',
        description: '垂直方向',
      },
    ],
  },
  {
    name: 'Space',
    label: '间距',
    group: '通用组件',
    description: '跟随尺寸体系的横向、纵向布局。',
    code: '<SJFSpace wrap><SJFButton>保存</SJFButton></SJFSpace>',
    path: '/components/space',
    api: [
      {
        prop: 'vertical',
        type: 'boolean',
        description: '纵向布局',
      },
      {
        prop: 'wrap',
        type: 'boolean',
        description: '自动换行，默认 true',
      },
      {
        prop: 'align',
        type: 'start / center / end / stretch',
        description: '交叉轴对齐',
      },
    ],
  },
  {
    name: 'Scrollbar',
    label: '滚动条',
    group: '通用组件',
    description: '支持横纵滚动、悬停显示和动态占位。滑块跟随主题，长列表可以只渲染可视区域。',
    path: '/components/scrollbar',
    code: `const tableDiv = useTemplateRef<HTMLDivElement>('tableDiv')
const toBottom = () => tableDiv.value?.$sjf?.scrollbar?.scrollToBottom()

<div ref="tableDiv" v-sjf-scrollbar style="height: 260px"
  thickness="8" visibility="hover" reserve>
  <div v-for="row in rows" :key="row.id">{{ row.name }}</div>
</div>

// 如需提前订阅事件，可传入自己创建的实例
const TableScrollbar = new SJFScrollbar({ thickness: 8 })
const off = TableScrollbar.onReachBottom(loadMore)

<div v-sjf-scrollbar="TableScrollbar" style="height: 260px">…</div>`,
    api: [
      { prop: 'v-sjf-scrollbar', type: '指令', description: '直接绑定当前元素。可传入实例或配置对象。用 CSS 设置宿主高度，使用 aria-label 标注滚动区域。' },
      { prop: 'target', type: 'HTMLElement', description: '组件模式默认绑定父元素，也可以显式指定目标。每个实例同时只绑定一个元素。' },
      { prop: 'axis', type: 'both | x | y', description: '默认 both，支持横向、纵向或双向滚动。' },
      { prop: 'visibility', type: 'auto | hover | always | hidden', description: '默认 hover，溢出后在悬停、键盘聚焦或触摸时显示。auto 在溢出时持续显示。hidden 隐藏轨道，仍可滚动。' },
      { prop: 'reserve', type: 'boolean', description: '默认开启，显示时按轨道宽度平滑预留空间，含两侧各 2px 留白。' },
      { prop: 'thickness / radius / min-thumb-size', type: 'number', description: '滑块粗细、圆角和最小长度，单位 px。默认分别为 10px、3px 和 20px。' },
      { prop: 'color / hover-color / track-color', type: 'CSS 颜色', description: '滑块、悬停或拖动中的滑块、轨道。接受主题变量，默认跟随主题。' },
      { prop: 'virtual', type: 'SjfScrollbarVirtual', description: '纵向固定行高列表。传入 count、itemHeight 和可选的 overscan，默认上下各缓冲 3 行。搭配 useVirtualScroll(instance) 获取 indices、range 和布局样式。' },
      { prop: 'animation', type: 'boolean', description: '默认跟随全局动效设置。传入 false 关闭显隐和占位过渡。' },
      { prop: 'onScroll / onReachTop / onReachBottom', type: '订阅', description: '回调接收逻辑位置 { top, left }，返回取消订阅函数。宿主也支持原生 @scroll 和自定义 @reach-top、@reach-bottom。' },
      { prop: 'scrollBy / scrollToTop / scrollToBottom', type: '方法', description: '按 { top, left } 相对滚动，或直接到达顶部、底部。' },
      { prop: 'scrollTo / scrollToIndex', type: '方法', description: '传入 { top, left } 或从 0 开始的行索引。refresh() 重新测量，viewport 访问原生视口。' },
    ],
  },
  {
    name: 'Splitter',
    label: '分栏',
    group: '通用组件',
    description: '把内容横排或竖排成多个面板，拖动分隔条调整相邻面板的宽度或高度。',
    code: `<SJFSplitter v-model="sizes" :panels="['files', 'editor', 'info']" :min-size="12" style="height: 320px">
  <template #files>项目文档</template>
  <template #editor>正文</template>
  <template #info>文档信息</template>
</SJFSplitter>`,
    path: '/components/splitter',
    api: [
      { prop: 'panels', type: 'number | string[]', description: '面板数量或按顺序排列的插槽名。默认取 v-model 的长度，未指定时分成两块。' },
      { prop: 'v-model', type: 'number[]', description: '各面板的相对权重，默认均分。拖动时回传百分比，计算时扣除分隔条。' },
      { prop: 'vertical', type: 'boolean', description: '默认左右排列。开启后上下排列，需为容器指定高度。' },
      { prop: 'min-size', type: 'number', description: '单个面板最小占比，单位为 %。默认 5，超过 10 块时取均分比例的一半。' },
      { prop: 'disabled', type: 'boolean', description: '锁定分隔条，面板内容仍可操作。' },
      { prop: 'size', type: 'SjfSize', description: '分隔条的操作区域跟随组件尺寸。' },
      { prop: 'default / 具名插槽', type: '{ index, size }', description: '每个面板的序号从 0 开始，size 为当前占比。指定数量时也可使用 #panel-1、#panel-2 等。' },
    ],
  },
  {
    name: 'Form',
    label: '表单布局',
    group: '表单组件',
    description: '统一字段布局、尺寸和 Label 默认值。',
    code: '<SJFForm :columns="2"><SJFInput label="姓名" /></SJFForm>',
    path: '/components/form',
    api: [
      { prop: 'native', type: 'boolean', description: '渲染可直接监听 submit 的表单，适合查询和跳转工具栏。' },
      { prop: 'cell', type: 'boolean', description: '由 Table 编辑器自动开启，表单控件贴合单元格并继承尺寸与列对齐。' },
      {
        prop: 'columns',
        type: 'number',
        description: 'Grid 原始列数',
      },
    ],
  },
  {
    name: 'Label',
    label: '标签布局',
    group: '表单组件',
    description: '五种字段布局，内置辅助信息和错误展示。',
    code: '<SJFLabel label="名称">内容</SJFLabel>',
    path: '/components/label',
    api: [
      { prop: 'labelOption.bare', type: 'boolean', description: '直接显示控件，适合嵌入已有标签和边框的容器。' },
      {
        prop: 'mode',
        type: 'string',
        description: '标签模式',
      },
    ],
  },
  {
    name: 'Input',
    label: '输入框',
    group: '表单组件',
    description: '文本、密码、清空与计数。',
    code: '<SJFInput v-model="text" label="姓名" clearable />',
    path: '/components/input',
    api: [
      {
        prop: 'modelValue',
        type: 'string',
        description: '输入值',
      },
    ],
  },
  {
    name: 'Textarea',
    label: '多行输入',
    group: '表单组件',
    description: '支持字数统计和垂直拉伸的多行文本。',
    code: '<SJFTextarea v-model="text" label="备注" :maxlength="200" show-count />',
    path: '/components/textarea',
    api: [
      {
        prop: 'rows',
        type: 'number',
        description: '行数，默认 4',
      },
      {
        prop: 'maxlength',
        type: 'number',
        description: '最大长度',
      },
      {
        prop: 'showCount',
        type: 'boolean',
        description: '字数统计',
      },
    ],
  },
  {
    name: 'InputNumber',
    label: '数字输入',
    group: '表单组件',
    description: '支持精确步进、范围限制和空值。',
    code: '<SJFInputNumber v-model="count" label="数量" :min="0" :max="100" :step="0.1" />',
    path: '/components/input-number',
    api: [
      { prop: 'draft', type: '(text: string) => void', description: '输入时通知当前草稿，用于 Tab 键提交。' },
      { prop: 'controls / allowEmpty', type: 'boolean', description: '是否显示步进按钮、允许清空。单元格默认隐藏步进按钮。' },
      {
        prop: 'modelValue',
        type: 'number / null',
        description: '数值',
      },
      {
        prop: 'min / max',
        type: 'number',
        description: '范围',
      },
      {
        prop: 'step',
        type: 'number',
        description: '正步长',
      },
    ],
  },
  {
    name: 'Select',
    label: '选择器',
    group: '表单组件',
    description: '搜索、单选多选及完整键盘选择。',
    code: '<SJFSelect v-model="value" :options="options" label="负责人" searchable clearable />',
    path: '/components/select',
    api: [
      {
        prop: 'options',
        type: 'SjfSelectOption[]',
        description: 'label、value、disabled、icon 和可选的搜索关键词 keywords',
      },
      {
        prop: 'multiple',
        type: 'boolean',
        description: '多选时值为数组',
      },
      {
        prop: 'searchable',
        type: 'boolean',
        description: '按 label 和 keywords 搜索，不区分大小写',
      },
      {
        prop: 'clearable',
        type: 'boolean',
        description: '清空选择',
      },
    ],
  },
  {
    name: 'Checkbox',
    label: '复选框',
    group: '表单组件',
    description: '布尔选中和部分选中状态。',
    code: '<SJFCheckbox v-model="checked" label="订阅" text="接收项目更新" />',
    path: '/components/checkbox',
    api: [
      {
        prop: 'modelValue',
        type: 'boolean',
        description: '选中状态',
      },
      {
        prop: 'indeterminate',
        type: 'boolean',
        description: '部分选中',
      },
      {
        prop: 'text',
        type: 'string',
        description: '选项文本',
      },
    ],
  },
  {
    name: 'Radio',
    label: '单选框',
    group: '表单组件',
    description: '共享 name 与 v-model 组成原生单选组。',
    code: '<SJFRadio v-model="plan" name="plan" value="team" text="团队版" />',
    path: '/components/radio',
    api: [
      {
        prop: 'modelValue',
        type: 'string / number',
        description: '选中值',
      },
      {
        prop: 'value',
        type: 'string / number',
        description: '本项值',
      },
      {
        prop: 'name',
        type: 'string',
        description: '同组名称',
      },
    ],
  },
  {
    name: 'Switch',
    label: '开关',
    group: '表单组件',
    description: '即时布尔状态，支持滑动反馈与键盘操作。',
    code: '<SJFSwitch v-model="enabled" label="自动保存" />',
    path: '/components/switch',
    api: [
      {
        prop: 'modelValue',
        type: 'boolean',
        description: '开关状态',
      },
      {
        prop: 'onText / offText',
        type: 'string',
        description: '状态文字',
      },
    ],
  },
  {
    name: 'Slider',
    label: '滑块',
    group: '表单组件',
    description: '连续数值调节，支持方向键和范围限制。',
    code: '<SJFSlider v-model="volume" label="音量" :max="100" show-value />',
    path: '/components/slider',
    api: [
      {
        prop: 'modelValue',
        type: 'number',
        description: '数值',
      },
      {
        prop: 'min / max / step',
        type: 'number',
        description: '原生滑块范围',
      },
      {
        prop: 'showValue',
        type: 'boolean',
        description: '显示数值',
      },
    ],
  },
  {
    name: 'DatePicker',
    label: '日期选择',
    group: '表单组件',
    description: '使用原生日期控件，保留浏览器的键盘和本地化能力。',
    code: '<SJFDatePicker v-model="date" label="截止日期" />',
    path: '/components/date-picker',
    api: [
      {
        prop: 'modelValue',
        type: 'string',
        description: 'YYYY-MM-DD',
      },
      {
        prop: 'min / max',
        type: 'string',
        description: '日期边界',
      },
      {
        prop: 'step',
        type: 'number',
        description: '日期间隔（天）',
      },
    ],
  },
  {
    name: 'TimePicker',
    label: '时间选择',
    group: '表单组件',
    description: '原生时间选择，支持分钟或秒级步长。',
    code: '<SJFTimePicker v-model="time" label="提醒时间" :step="60" />',
    path: '/components/time-picker',
    api: [
      {
        prop: 'modelValue',
        type: 'string',
        description: 'HH:mm 或 HH:mm:ss',
      },
      {
        prop: 'min / max',
        type: 'string',
        description: '时间边界',
      },
      {
        prop: 'step',
        type: 'number',
        description: '间隔（秒）',
      },
    ],
  },
  {
    name: 'Upload',
    label: '文件选择',
    group: '表单组件',
    description: '拖放、多文件及类型/大小校验；不自动上传。',
    code: '<SJFUpload v-model="files" label="附件" multiple accept=".pdf,.png" :max-size="5242880" />',
    path: '/components/upload',
    api: [
      {
        prop: 'modelValue',
        type: 'File[]',
        description: '选中的本地文件',
      },
      {
        prop: 'accept',
        type: 'string',
        description: '扩展名或 MIME',
      },
      {
        prop: 'maxSize',
        type: 'number',
        description: '每个文件最大字节数',
      },
      {
        prop: 'reject',
        type: 'event',
        description: '包含文件与原因的拒绝列表',
      },
    ],
  },
  {
    name: 'List',
    label: '列表',
    group: '导航组件',
    description: 'Menu 菜单、Tree 树形列表和 Tabs 标签页（页签）统一由 List / Item 组合，复用排列、尺寸与 active 动画。',
    code: '<SJFList :list="items" v-model="active" />',
    path: '/components/list',
    api: [
      {
        prop: 'list',
        type: 'unknown[]',
        description: '列表数据',
      },
      {
        prop: 'type',
        type: 'list | menu | tree | tabs',
        description: '列表语义与键盘导航模式',
      },
    ],
  },
  {
    name: 'Item',
    label: '列表项',
    group: '导航组件',
    description: '独立选中项及 prepend/content/append 插槽。',
    code: '<SJFItem v-model:active="active" title="收件箱" icon="inbox" />',
    path: '/components/item',
    api: [
      {
        prop: 'active',
        type: 'boolean',
        description: '选中状态',
      },
      {
        prop: 'toggle',
        type: 'event',
        description: '树分支的键盘展开请求，参数为目标展开状态',
      },
      {
        prop: 'title / subtitle / icon',
        type: 'string',
        description: '内容',
      },
      {
        prop: 'prepend / content / append',
        type: 'slots',
        description: '自定义布局',
      },
    ],
  },
  {
    name: 'Breadcrumbs',
    label: '面包屑',
    group: '导航组件',
    description: '当前位置与上级页面导航。',
    code: "<SJFBreadcrumbs :items=\"[{label:'首页',href:'#/'},{label:'项目'}]\" />",
    path: '/components/breadcrumbs',
    api: [
      {
        prop: 'items',
        type: 'SjfBreadcrumb[]',
        description: 'label 与可选 href',
      },
    ],
  },
  {
    name: 'Pagination',
    label: '分页',
    group: '导航组件',
    description: '折叠页码、首尾限制和原生按钮导航。',
    code: '<SJFPagination v-model="page" :total="128" :page-size="10" />',
    path: '/components/pagination',
    api: [
      {
        prop: 'modelValue',
        type: 'number',
        description: '当前页，从 1 开始',
      },
      {
        prop: 'total',
        type: 'number',
        description: '总条数',
      },
      {
        prop: 'pageSize',
        type: 'number',
        description: '每页条数',
      },
    ],
  },
  {
    name: 'Steps',
    label: '步骤条',
    group: '导航组件',
    description: '水平或纵向的流程进度。',
    code: '<SJFSteps v-model="step" :items="steps" clickable />',
    path: '/components/steps',
    api: [
      {
        prop: 'modelValue',
        type: 'number',
        description: '当前索引，从 0 开始',
      },
      {
        prop: 'items',
        type: 'SjfStep[]',
        description: '步骤标题和描述',
      },
      {
        prop: 'clickable',
        type: 'boolean',
        description: '启用导航',
      },
    ],
  },
  {
    name: 'Router',
    label: '路由器',
    group: '导航组件',
    description: '在组件内切换页面，支持内存历史、页面缓存与过渡动画。',
    code: 'const RouterView = new Router(routes)\nRouterView.push("/details")\n// template: <RouterView />',
    path: '/components/router',
    api: [
      { prop: 'component / path / cache', type: 'RouteRegistry', description: '页面组件、精确匹配的路径及缓存开关。' },
      { prop: 'push(path) / back() / forward()', type: '方法', description: '切换页面并返回对应的 Route。' },
      { prop: 'current / history / historyIndex', type: '只读状态', description: '当前路由、内存历史及当前位置。' },
      { prop: 'clearCache() / refresh()', type: 'Route 方法', description: '清除缓存或重建指定路由的页面。' },
      { prop: 'onEnter() / onError()', type: 'Route 方法', description: '订阅页面进入或 Vue 捕获的错误，返回取消订阅函数。' },
      { prop: 'initialPath / transition', type: 'RouterOptions', description: '指定起始路径，启用、关闭或命名 CSS 过渡。' },
    ],
  },
  {
    name: 'Table',
    label: '超级表格',
    group: '数据展示',
    description: '按窗口加载数据，支持多层表头、拖拽调序、列汇总、树形展开和区域编辑。',
    code: `<SJFTable
  ref="grid"
  name="订单清单"
  :columns="columns"
  :datasource="source"
  row-key="id"
  row-height="auto"
  :estimated-row-height="40"
  editable
  @change="saveChanges"
>
  <template #cell-name="{ value }">
    <strong>{{ value }}</strong>
  </template>
</SJFTable>`,
    path: '/components/table',
    api: [
      { prop: 'columns[].editor', type: 'auto / text / number / checkbox', description: '默认按值推断。空值或带 parse 的列默认使用文本框。可指定编辑器处理空值。' },
      { prop: '#edit-字段名', type: 'slot', description: '插槽接收 row、column、value、update、commit、cancel。用 update 更新字符串草稿，commit 提交，cancel 取消。' },
      { prop: 'rows / datasource', type: 'SjfTableRow[] / SjfTableSource', description: '本地数组或分块数据源。getRows 的 start 从 0 开始，end 不含。未知总数以不足一块表示结束。' },
      { prop: 'rowKey', type: 'string', description: '默认 id。编辑和树形数据需要全局唯一、稳定的行键。' },
      { prop: 'columns', type: 'SjfTableColumn[]', description: '用 title 和 children 嵌套表头组。叶列使用唯一 field，支持 title、width、minWidth、maxWidth、pinned、align、wrap、editable、editor、parse、summary。' },
      { prop: 'reorderable / column-order-change', type: 'boolean / string[]', description: '默认允许在同一固定区拖动列或整组。事件返回完整字段顺序，包含隐藏列。' },
      { prop: '列 summary', type: 'sum | avg | min | max | count', description: '底部显示汇总行。本地统计所有根行，分块数据只统计已加载的可见行。用 #summary-字段名 自定义显示，插槽接收 value、column。' },
      { prop: 'summary-row', type: 'SjfTableRow', description: '按字段传入整行汇总结果，优先于自动计算。适合后端全量统计。' },
      { prop: 'sidebar / sidebarSide / name', type: 'boolean / left | right / string', description: '默认右侧显示清单、高级查询和配置。抽屉可更改侧边栏位置、列序、分组、固定位置、列宽与显隐。' },
      { prop: 'pagination / pageSize / page-change', type: 'boolean / number / (page, pageSize)', description: '默认连续滚动。分页默认每页 50 个根行，页码从 1 开始。未知总数时使用上一页和下一页。' },
      { prop: 'overscanRows / overscanColumns', type: 'number', description: '默认上下各预渲染 4 行，左右各预渲染 1 列。固定列与换行列单独保留。' },
      { prop: 'striped', type: 'boolean', description: '显示隔行底色，默认关闭。' },
      { prop: 'filterable / filter-change', type: 'boolean / SjfTableFilter[]', description: '悬停表头，点击漏斗按列值筛选。每列一个条件，条件同时满足。可在表格或单列上设置 filterable 为 false 关闭。' },
      { prop: 'new SJFTable(options)', type: 'SjfTableOptions<T>', description: '返回可直接渲染的组件。datasource 接受数组或 SJFTableData，pagination 可传 { page, pageSize }。列可写成 label、column，支持点分路径。' },
      { prop: 'new SJFTableData(load)', type: 'SjfPageLoader<T>', description: 'load 接收 page、pageSize、condition、signal。页码从 1 开始，返回 { rows, total } 或数组。' },
      { prop: 'condition / condition-change', type: 'string', description: 'SJF-Query 表达式。条件和分组可逐行选择「且」或「或」，表头筛选默认以「且」连接。条件变化会回到第一页，清空后传空字符串。' },
      { prop: 'supports / defsQuerySymbol', type: 'SjfQueryOperator[] / SjfQueryOperator', description: '列允许的查询运算符及默认值。未指定默认值时使用列表首项。空列表关闭该列查询。' },
      { prop: 'datasource.query / datasource.filter', type: '函数', description: '分块数据源实现 query(condition) 可启用高级查询，返回筛选后的数据源。仅实现旧版 filter(filters) 时保留表头筛选。' },
      { prop: 'rowHeight / estimatedRowHeight', type: 'number | auto / number', description: '默认自动测高，预估 36px。wrap 列在可见行中常驻，宽度 auto 按已测内容增长。' },
      { prop: 'height / size', type: 'number | string / SjfSize', description: '表头、表体和汇总行总高默认 440px，不含底部状态栏。size 继承全局字号。' },
      { prop: 'blockSize / cacheBlocks', type: 'number', description: '默认每块 100 行，保留 12 块，始终保留当前窗口。' },
      { prop: 'editable / change', type: 'boolean / SjfTableChange[]', description: '开启编辑，列设置可覆盖。改动暂存在表格内，业务端监听 change 批量保存。' },
      { prop: 'treeField / #expand', type: 'string / slot', description: '子节点数组字段与详情行插槽，可以同时使用。' },
      { prop: '#cell-字段名', type: '{ row, value, column, index }', description: '直接放入的表单控件自动铺满。value 包含本地编辑，row 为原数据，index 为根行索引。' },
      { prop: 'scrollToRow / resetWidths / resetColumns / refresh', type: '实例方法', description: '跳到从 0 开始的可见行索引、重置列宽、恢复默认列布局、重新加载并清空本地编辑与展开状态。' },
    ],
  },
  {
    name: 'Descriptions',
    label: '描述列表',
    group: '数据展示',
    description: '多列字段展示，支持边框与跨列。',
    code: '<SJFDescriptions :items="details" :columns="2" bordered />',
    path: '/components/descriptions',
    api: [
      {
        prop: 'items',
        type: 'SjfDescriptionItem[]',
        description: 'label/value/key/span',
      },
      {
        prop: 'columns',
        type: 'number',
        description: '列数 1–6',
      },
      {
        prop: '[key]',
        type: 'slot',
        description: '自定义值',
      },
    ],
  },
  {
    name: 'Collapse',
    label: '折叠面板',
    group: '数据展示',
    description: '可嵌套的折叠容器，支持自定义触发器和内容。',
    code: '<SJFCollapse v-model="open">\n  <template #default="{ attrs }">\n    <SJFButton v-bind="attrs">展开详情</SJFButton>\n  </template>\n  <template #content>详情内容</template>\n</SJFCollapse>',
    path: '/components/collapse',
    api: [
      {
        prop: 'modelValue',
        type: 'boolean',
        description: '控制折叠内容是否展开',
      },
      {
        prop: 'default / trigger',
        type: 'slot',
        description: '触发器，提供 open、toggle 与关联属性 attrs',
      },
      {
        prop: 'content',
        type: 'slot',
        description: '自定义展开内容，提供 close',
      },
    ],
  },
  {
    name: 'Empty',
    label: '空状态',
    group: '数据展示',
    description: '数据为空时的说明与恢复操作。',
    code: '<SJFEmpty title="暂无项目" description="创建第一个项目开始协作。" />',
    path: '/components/empty',
    api: [
      {
        prop: 'title / description',
        type: 'string',
        description: '文案',
      },
      {
        prop: 'icon',
        type: 'string',
        description: '图标',
      },
      {
        prop: 'default',
        type: 'slot',
        description: '恢复操作',
      },
    ],
  },
  {
    name: 'Skeleton',
    label: '骨架屏',
    group: '数据展示',
    description: '保留内容空间的加载占位。',
    code: '<SJFSkeleton :rows="3" avatar />',
    path: '/components/skeleton',
    api: [
      {
        prop: 'rows',
        type: 'number',
        description: '占位行数，1–20',
      },
      {
        prop: 'avatar',
        type: 'boolean',
        description: '头像占位',
      },
      {
        prop: 'animated',
        type: 'boolean',
        description: '脉冲，默认 true',
      },
    ],
  },
  {
    name: 'Progress',
    label: '进度条',
    group: '数据展示',
    description: '确定进度和不确定进度。',
    code: '<SJFProgress :model-value="65" label="同步进度" show-value />',
    path: '/components/progress',
    api: [
      {
        prop: 'modelValue',
        type: 'number',
        description: '当前值',
      },
      {
        prop: 'max',
        type: 'number',
        description: '最大值，默认 100',
      },
      {
        prop: 'indeterminate',
        type: 'boolean',
        description: '不确定进度',
      },
    ],
  },
  {
    name: 'Alert',
    label: '提示',
    group: '反馈组件',
    description: '内联状态、错误和可关闭提示。',
    code: '<SJFAlert title="保存成功" tone="success" closable>所有更改已保存在本地。</SJFAlert>',
    path: '/components/alert',
    api: [
      {
        prop: 'tone',
        type: 'primary / neutral / success / warning / error',
        description: '状态',
      },
      {
        prop: 'title',
        type: 'string',
        description: '标题',
      },
      {
        prop: 'close',
        type: 'event',
        description: '关闭通知',
      },
    ],
  },
  {
    name: 'Popover',
    label: '浮层',
    group: '反馈组件',
    description: '锚点定位、自动避让与点击外部/Escape 关闭。',
    code: '<SJFPopover title="项目设置" label="打开设置">浮层内容</SJFPopover>',
    path: '/components/popover',
    api: [
      { prop: 'anchor', type: 'HTMLElement', description: '复用外部锚点，配合 manual 触发模式和 v-model 控制显示。' },
      {
        prop: 'modelValue',
        type: 'boolean',
        description: '显隐',
      },
      {
        prop: 'placement',
        type: 'string',
        description: '12 种定位',
      },
      {
        prop: 'trigger',
        type: 'click / hover / manual',
        description: '触发',
      },
      {
        prop: 'trigger',
        type: 'slot',
        description: '提供 attrs/open/toggle',
      },
    ],
  },
  {
    name: 'Tooltip',
    label: '文字提示',
    group: '反馈组件',
    description: '悬停和键盘焦点触发的简短说明。',
    code: '<SJFTooltip text="保存当前项目" label="查看提示" />',
    path: '/components/tooltip',
    api: [
      {
        prop: 'text',
        type: 'string',
        description: '提示内容',
      },
      {
        prop: 'placement',
        type: 'string',
        description: '默认 top',
      },
      {
        prop: 'default',
        type: 'slot',
        description: '触发元素，绑定 attrs',
      },
    ],
  },
  {
    name: 'Dropdown',
    label: '下拉菜单',
    group: '反馈组件',
    description: '可嵌套的浮层容器，支持自定义触发器和内容。',
    code: '<SJFDropdown>\n  <template #default="{ attrs }">\n    <SJFButton v-bind="attrs">查看详情</SJFButton>\n  </template>\n  <template #content>详情内容</template>\n</SJFDropdown>',
    path: '/components/dropdown',
    api: [
      {
        prop: 'modelValue',
        type: 'boolean',
        description: '控制浮层开关',
      },
      {
        prop: 'menu',
        type: 'boolean',
        description: '搭配 SJFList type="menu" 时启用菜单语义和方向键开关',
      },
      {
        prop: 'default / trigger',
        type: 'slot',
        description: '触发器，提供 open、toggle 与关联属性 attrs',
      },
      {
        prop: 'content',
        type: 'slot',
        description: '浮层内容，提供 close 和 closeAll',
      },
    ],
  },
  {
    name: 'Dialog',
    label: '对话框',
    group: '反馈组件',
    description: '模态对话、焦点隔离和确认/取消流程。',
    code: '<SJFDialog v-model="open" title="确认归档" @confirm="archive">归档后仍可恢复。</SJFDialog>',
    path: '/components/dialog',
    api: [
      {
        prop: 'modelValue',
        type: 'boolean',
        description: '显隐',
      },
      {
        prop: 'persistent',
        type: 'boolean',
        description: '阻止 Escape/背景/关闭按钮',
      },
      {
        prop: 'closeOnConfirm',
        type: 'boolean',
        description: '确认后关闭，默认 true',
      },
      {
        prop: 'footer',
        type: 'slot',
        description: '自定义操作',
      },
    ],
  },
  {
    name: 'Drawer',
    label: '抽屉',
    group: '反馈组件',
    description: '侧边模态内容，支持左右方向。',
    code: '<SJFDrawer v-model="open" title="项目详情" side="right">详情内容</SJFDrawer>',
    path: '/components/drawer',
    api: [
      { prop: 'contained', type: 'boolean', description: '在最近的定位容器内显示抽屉和遮罩，可通过 actions 插槽添加标题栏操作。' },
      {
        prop: 'modelValue',
        type: 'boolean',
        description: '显隐',
      },
      {
        prop: 'side',
        type: 'left / right',
        description: '方向',
      },
      {
        prop: 'width',
        type: 'string / number',
        description: '宽度',
      },
      {
        prop: 'footer',
        type: 'slot',
        description: '操作区',
      },
    ],
  },
  {
    name: 'Snackbar',
    label: '消息条',
    group: '反馈组件',
    description: '短暂反馈、操作按钮与悬停/焦点暂停计时。',
    code: '<SJFSnackbar v-model="visible" message="项目已保存" action="撤销" @action="undo" />',
    path: '/components/snackbar',
    api: [
      {
        prop: 'modelValue',
        type: 'boolean',
        description: '显隐',
      },
      {
        prop: 'duration',
        type: 'number',
        description: '毫秒，0 不自动关闭',
      },
      {
        prop: 'action',
        type: 'string',
        description: '操作文字',
      },
      {
        prop: 'action',
        type: 'event',
        description: '点击操作',
      },
    ],
  },
]
export const componentGroups = Array.from(
  new Set(componentCatalog.map((c) => c.group)),
).map((title) => ({
  title,
  items: componentCatalog
    .filter((c) => c.group === title)
    .map((c) => ({ label: c.name + ' ' + c.label, path: c.path })),
}))
