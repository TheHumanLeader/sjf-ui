# SJF-UI

表格支持通过 `new SJFTable({ columns, datasource, pagination, condition })` 创建可直接渲染的组件。查看 [Table 用法](./src/components/Table/design.md) 和 [SJF-Query v1 语法规范](./docs/spec/sjf-query.md)。前后端可从 `sjf-ui/query` 单独导入查询解析器。

基于 Vue 3.6 Vapor 的办公组件库。组件共享 Material 3 语义色、有序尺寸、Form / Label 布局和 Overlay 浮层。

## 本地运行

要求 Node >= 22.12，当前 Vue 为 3.6.0-rc.6。

```sh
npm install
npm run docs:dev -- --host 127.0.0.1
```

打开 http://127.0.0.1:5173/#/components。每个组件都有真实交互示例、尺寸切换、最简代码和核心 API。

## 安装与使用

```sh
npm install sjf-ui vue@3.6.0-rc.6
```

在浏览器端 Vue Vapor 应用入口导入样式。使用 Vite 编译自己的 Vapor 组件时，可参考仓库的 [Vite 配置](https://github.com/TheHumanLeader/sjf-ui/blob/main/vite.docs.config.ts)。如果 Vite 插件的 peer 版本范围拒绝 Vue 预发行版，可为该项目使用 `npm install --legacy-peer-deps`。

```ts
import { createVaporApp } from 'vue'
import App from './App.vue'
import SJFUI from 'sjf-ui'
import 'sjf-ui/style.css'

createVaporApp(App).use(SJFUI, {
  defaultSize: 'nm',
  theme: 'blue',         // blue | jade | violet | clay | pink | starry
  motion: 'system',      // system | full | reduced
}).mount('#app')
```

也可按需导入 `SJFButton`、`SJFSelect` 等组件及对应 `Sjf*Props` 类型。

```vue
<script setup vapor lang="ts">
import { ref } from 'vue'
import { SJFButton, SJFSelect } from 'sjf-ui'
const owner = ref<string | number | null>(null)
const people = [{ label: '林沐', value: 'lin' }]
</script>

<template>
  <SJFSelect v-model="owner" :options="people" label="负责人" clearable />
  <SJFButton icon="save">保存</SJFButton>
</template>
```

## 内置路由器

```vue
<script setup vapor lang="ts">
import { Router } from 'sjf-ui'
import Home from './Home.vue'
import Details from './Details.vue'

const RouterView = new Router([
  { path: '/', component: Home, cache: true },
  { path: '/details', component: Details },
])
</script>

<template>
  <button type="button" @click="RouterView.push('/details')">详情</button>
  <RouterView />
</template>
```

`RouterView` 是本地变量名，可按需命名。路由在内存中维护 `history`，浏览器地址由应用自行绑定。默认启用淡入淡出，可用构造选项 `{ transition: false }` 关闭。更多用法见 [Router 设计说明](https://github.com/TheHumanLeader/sjf-ui/blob/main/src/components/Router/design.md)。

## 从 0.1 升级到 0.2

- `SJFMenu` 已移除。使用 `SJFList type="menu"` 和 `SJFItem` 组合菜单，外层可加 `horizontal` 做横向菜单栏。
- `SJFDropdown` 用默认插槽或 `#trigger` 放触发器，`#content` 放浮层内容。用 `SJFDropdown menu` 和 List 组合多级菜单，叶子项可以调用插槽提供的 `closeAll()`。
- `SJFCollapse` 用默认插槽或 `#trigger` 放触发器，`#content` 放展开内容，`v-model` 改为控制单个面板的布尔值。手风琴由外层状态组合。

## 约定

- `size`：`mn → sm → nm → md → lg`，支持插入自定义尺寸；优先使用组件值，其次 Form，最后全局。
- 输入类组件内建 Label，支持 required / disabled / error 和 labelOption，不需要 FormItem。
- 选择项和树节点使用稳定且唯一的 string / number 值；Table 需要稳定、唯一的业务行键 row-key。
- Dialog / Drawer 使用原生模态语义；嵌套 Select 保持在对话框的焦点和可访问范围内。
- 库默认跟随系统减少动态效果。文档站为了展示动画默认完整模式，可在顶部切换；不会修改系统设置。

## 验证

```sh
npm run typecheck
npm test
npm run build
npm run docs:build
```

测试覆盖数值边界与精度、分页、文件类型和 List 平滑滚动。浏览器手工回归记录见 [验收记录](https://github.com/TheHumanLeader/sjf-ui/blob/main/docs/verification.md)。

## 范围与边界

完整名单见 [COMPONENTS.md](./COMPONENTS.md)。日期和时间选择使用浏览器原生控件。Upload 只选择、校验并返回本地文件，不自动上传。[Table](./src/components/Table/design.md) 支持行列虚拟化、按需加载、树形展开、区域编辑、多层表头、拖拽调序、列汇总和配置抽屉。后端校验、持久化和网络请求由业务负责。

## 设计规范

- [Size](https://github.com/TheHumanLeader/sjf-ui/blob/main/docs/spec/size.md)
- [Motion](https://github.com/TheHumanLeader/sjf-ui/blob/main/docs/spec/motion.md)
- 各组件的 `src/components/{Name}/design.md` 记录行为和视觉约定。

组件目录包含 `index.vue`、公开类型 `index.ts` 与设计说明 `design.md`；复杂组件的内部子组件放在 `cps/`。截图/矢量设计资产按需保留，不是运行依赖。
