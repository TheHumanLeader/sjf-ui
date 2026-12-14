# Router 路由器

`new Router(routes, options?)` 返回一个可直接渲染的 Vue Vapor 组件，以及该实例的导航方法和状态。在 `<script setup>` 中声明 `const RouterView = new Router(routes)`，模板用 `<RouterView />`。变量名可以由调用方决定，每个实例建议挂载一个出口。普通 Vue 组件可在应用启用 `vaporInteropPlugin` 后作为页面使用。

- `RouteRegistry` 包含页面 `component`、精确匹配的 `path` 和可选 `cache`。默认从 `/` 或第一条注册项进入，可传 `initialPath` 覆盖。空注册表可渲染空出口。
- `push(path)` 返回 `Route`。无参 `push()` 返回当前路由。未知路径抛出 `RangeError`。浏览器地址与路由历史独立，应用可自行通过 `push()` 和对 `current` 的监听绑定地址。
- `history` 是只读访问记录，`historyIndex` 指向当前条目。`back()` 和 `forward()` 返回目标路由，抵达边界时返回 `undefined`。后退后推入新路径会移除前方记录。
- `cache` 默认关闭。缓存按路径维护，多个路径可指向同一组件。`clearCache()` 使缓存页重建，非缓存页调用时无操作。`refresh()` 对两种页面都有效，当前页重建，其他页下次进入时重建。两个方法都保留历史和路由订阅。
- `onEnter()` 在页面挂载或恢复缓存时执行。`onError()` 接收路由及 Vue 捕获的页面错误。未注册 `onError()` 时，错误沿 Vue 的常规错误链传播。两个订阅方法均返回取消订阅函数。
- `transition` 默认使用 `sjf-route` 淡入淡出并遵循 SJF 动效设置，也可设为 `false` 或自定义 CSS 过渡名。
