<template>
  <div class="page page-narrow">
    <h1 class="page-title">Router 路由器</h1>
    <p class="page-subtitle">用 <code>new Router(routes)</code> 创建独立视图。变量取名 <code>RouterView</code> 时，模板就写 <code>&lt;RouterView /&gt;</code>。浏览器地址由应用自行绑定。</p>

    <section class="section">
      <div class="section-head">
        <h2>切页与缓存</h2>
        <p>在草稿页输入内容，再切到预览并返回。草稿页保留输入，预览页重新打开时会清空输入。</p>
      </div>
      <article class="demo-card">
        <div class="demo-titlebar">
          <strong>当前路径</strong>
          <code>{{ RouterView.current?.path }}</code>
        </div>
        <div class="demo-stage router-stage">
          <div class="router-actions">
            <SJFButton :variant="variant('/draft')" @click="RouterView.push('/draft')">草稿</SJFButton>
            <SJFButton :variant="variant('/preview')" @click="openPreview">预览</SJFButton>
            <SJFButton variant="text" :disabled="RouterView.historyIndex <= 0" @click="RouterView.back()">后退</SJFButton>
            <SJFButton variant="text" :disabled="RouterView.historyIndex >= RouterView.history.length - 1" @click="RouterView.forward()">前进</SJFButton>
            <SJFButton variant="text" @click="RouterView.current?.refresh()">刷新当前页</SJFButton>
            <SJFButton variant="text" @click="draft.clearCache()">清除草稿缓存</SJFButton>
          </div>
          <RouterView />
          <p class="router-history">历史 {{ RouterView.history.map((route) => route.path).join(' → ') }}</p>
          <p aria-live="polite">{{ entered }}</p>
        </div>
      </article>
      <div class="code-card"><pre><code>{{ example }}</code></pre></div>
    </section>

    <section class="section">
      <div class="section-head"><h2>导航和页面生命周期</h2></div>
      <ul>
        <li>路径按原字符串匹配。初始路径优先取 <code>initialPath</code>，其次是 <code>/</code> 或第一条注册项。无参 <code>push()</code> 返回当前路由。</li>
        <li><code>history</code> 按访问顺序保留记录。后退后推入新路径会丢弃前方记录。重复推入当前路径只返回已有路由，未知路径抛出 <code>RangeError</code>。</li>
        <li><code>cache</code> 默认关闭。开启后，返回同一路径会复用页面实例。<code>clearCache()</code> 清除该路径的缓存，<code>refresh()</code> 可重建任意路由。</li>
        <li><code>route.onEnter(callback)</code> 在挂载或恢复缓存时执行。<code>route.onError((route, error) =&gt; ...)</code> 接收路由与 Vue 捕获的错误。两个方法都返回取消订阅函数。</li>
        <li>默认使用淡入淡出，并遵循全局减少动态效果设置。构造选项 <code>transition: false</code> 关闭过渡，也可传自定义的 Vue CSS 过渡名。</li>
      </ul>
    </section>
  </div>
</template>

<script setup vapor lang="ts">
import { ref } from 'vue'
import { Router, type Route } from '@/components/Router'
import SJFButton from '@/components/Button/index.vue'
import RouterDemoPage from './RouterDemoPage.vue'

const entered = ref('')
const RouterView = new Router([
  { path: '/draft', component: RouterDemoPage, cache: true },
  { path: '/preview', component: RouterDemoPage },
])

function describeEntry(route: Route) {
  entered.value = `已进入 ${route.path}`
}

const draft = RouterView.push('/draft')
draft.onEnter(describeEntry)

function openPreview() {
  RouterView.push('/preview').onEnter(describeEntry)
}

function variant(path: string) {
  return RouterView.current?.path === path ? 'filled' : 'outlined'
}

const example = `<script setup vapor lang="ts">
import { Router, SJFButton } from 'sjf-ui'
import RouterDemoPage from './RouterDemoPage.vue'

const RouterView = new Router([
  { path: '/draft', component: RouterDemoPage, cache: true },
  { path: '/preview', component: RouterDemoPage },
])

const draft = RouterView.push('/draft')
draft.onEnter((route) => console.log('已进入', route.path))
draft.onError((route, error) => console.error(route.path, error))
<\/script>

<template>
  <SJFButton variant="text" @click="RouterView.back()">后退</SJFButton>
  <SJFButton variant="text" @click="RouterView.push('/preview')">预览</SJFButton>
  <RouterView />
</template>`
</script>

<style scoped>
.router-stage {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: start;
  gap: 12px;
}

.router-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.router-stage p {
  margin: 0;
}

.router-history {
  max-height: 5em;
  overflow: auto;
  overflow-wrap: anywhere;
}
</style>
