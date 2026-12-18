# Scrollbar 滚动条

滚动元素继续负责内容、尺寸、焦点、原生滚动和键盘操作。设置 CSS 高度或最大高度并提供 aria-label。轨道挂在宿主旁边，内容结构不变。

- 已安装 SJFUI 时，直接在宿主上使用 `v-sjf-scrollbar`。按需使用时，从 sjf-ui 导入 `vSjfScrollbar`。通过 `tableDiv.value?.$sjf?.scrollbar` 读取当前实例。
- 需要在挂载前订阅事件时，创建 `const TableScrollbar = new SJFScrollbar(options)`。将 `<TableScrollbar />` 放在宿主里面，或在宿主上使用 `v-sjf-scrollbar="TableScrollbar"`。组件默认绑定父元素，也可传入 target。两种写法都将同一个实例挂到宿主上，每个实例同时只绑定一个元素。
- 实例提供 `onScroll(fn)`、`onReachTop(fn)`、`onReachBottom(fn)`，返回取消订阅函数。回调接收逻辑像素 { top, left }。DOM 上可直接监听原生 @scroll，自定义 @reach-top 和 @reach-bottom 的 detail 包含逻辑位置。卸载后 viewport 变为 null，移除相应的 DOM 属性、事件和轨道。
- 宿主属性优先于实例配置，实例配置优先于全局默认值。axis 默认为 both，x 和 y 限制滚动方向。
- visibility 默认为 hover，在溢出且悬停、键盘聚焦、拖动或触摸滚动时显示。auto 在溢出时持续显示。always 始终显示指定轴。hidden 隐藏轨道并保留滚动。
- 滑块默认粗细 10px、圆角 3px、最小长度 20px。reserve 默认开启，每个可见轨道留出 thickness 加 4px，滑块两侧各保留 2px。animation 默认开启，显隐和空间过渡遵循 SJF 动效偏好。滑块位置跟随滚动，不添加延迟。
- 使用 app.use(SJFUI, { scrollbar: { thickness: 8 } }) 设置全局默认值。运行时 SJFUI.configure({ scrollbar: ... }) 和 SJFUI.setScrollbar(...) 增量更新。单个实例属性优先。传入 undefined 可清除对应全局覆盖。默认颜色来自当前主题，color、hoverColor、trackColor 接受 CSS 颜色和变量。
- 固定行高列表在构造时传入 virtual 的 count、itemHeight 和可选的 overscan。调用 `useVirtualScroll(TableScrollbar)` 获取 indices、range、planeStyle、windowStyle 和 rowStyle，模板只循环 indices。range 为含缓冲行的左闭右开区间。示例见 [ScrollbarPage](../../../docs/pages/ScrollbarPage.vue)。
- Table 自行计算虚拟行列、动态高度和逻辑距离，滚动条只绑定表体，跳行使用 Table 的 scrollToRow。
- scrollTo({ top, left }) 和 scrollToIndex(index) 负责定位。viewport 为原生视口，refresh() 可在外部布局变更后主动测量。
