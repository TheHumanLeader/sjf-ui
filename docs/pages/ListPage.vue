<template>
  <div class="page page-narrow">
    <p class="page-kicker">GENERAL · COMPONENT 002</p>
    <h1 class="page-title">List 列表</h1>
    <p class="page-subtitle">
      SJFList / SJFItem 统一提供菜单、树与页签的排列、尺寸、active 动画和键盘操作。数据映射适合快速使用，层级与内容面板可以按业务需要组合。
    </p>

    <nav class="list-recipes" aria-label="List 组合用法">
      <SJFButton variant="outlined" @click="goToRecipe('list-menu')">Menu · 菜单</SJFButton>
      <SJFButton variant="outlined" @click="goToRecipe('list-tabs')">Tabs · 内容切换</SJFButton>
      <SJFButton variant="outlined" @click="goToRecipe('list-tree')">Tree · 嵌套列表</SJFButton>
    </nav>

    <section id="list-menu" class="section list-recipe">
      <div class="section-head">
        <h2>Menu · 最简单使用</h2>
        <p>字段 prop 指向数据 key；item-value 决定 active 值。type="menu" 增加菜单语义，↑ / ↓ 移动焦点，Enter 选择；业务导航由外层联动。</p>
      </div>

      <article class="demo-card">
        <div class="demo-titlebar">
          <strong>Data driven</strong>
          <code>active: {{ menuActive ?? '(empty)' }}</code>
          <SJFButton variant="text" size="sm" :disabled="menuActive === null" @click="menuActive = null">清除选中</SJFButton>
        </div>
        <div class="demo-stage list-stage">
          <SJFList
            v-model="menuActive"
            :list="menuItems"
            item-title="title"
            item-subtitle="subtitle"
            item-icon="icon"
            item-value="id"
            type="menu"
            aria-label="工作区菜单"
          />
        </div>
      </article>
      <p class="list-recipe-note">首次选择从中心展开，切换项时高亮块滑动，清除选中时向中心收回。</p>

      <div class="code-card">
        <pre><code>&lt;SJFList
  v-model="active"
  :list="list"
  item-title="title"
  item-subtitle="subtitle"
  item-icon="icon"
  item-value="id"
  type="menu"
  size="nm"
  :horizontal="false"
/&gt;</code></pre>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <h2>List + Dropdown 多级菜单</h2>
        <p>菜单栏用 ← / → 移动，按 ↓ 打开下拉。进入菜单后用 ↑ / ↓ 移动，→ 打开子菜单，← 或 Esc 返回上一级。</p>
      </div>
      <article class="demo-card">
        <div class="demo-stage menu-demo-stage">
          <SJFList type="menu" horizontal aria-label="项目菜单栏">
            <SJFDropdown menu>
              <template #default="{ attrs, open }">
                <SJFItem v-bind="attrs" :active="open" title="项目操作" icon="more_horiz">
                  <template #append><SJFIcon name="expand_more" size="sm" /></template>
                </SJFItem>
              </template>
              <template #content="{ closeAll }">
                <SJFList type="menu" aria-label="项目操作">
                  <SJFDropdown menu>
                    <template #default="{ attrs, open }">
                      <SJFItem v-bind="attrs" :active="open" title="分享" icon="share">
                        <template #append><SJFIcon name="chevron_right" size="sm" /></template>
                      </SJFItem>
                    </template>
                    <template #content="{ closeAll: closeShare }">
                      <SJFList type="menu" aria-label="分享">
                        <SJFItem title="复制链接" icon="link" @click="chooseMenuAction('复制链接', closeShare)" />
                        <SJFDropdown menu>
                          <template #default="{ attrs, open }">
                            <SJFItem v-bind="attrs" :active="open" title="导出" icon="download">
                              <template #append><SJFIcon name="chevron_right" size="sm" /></template>
                            </SJFItem>
                          </template>
                          <template #content="{ closeAll: closeExport }">
                            <SJFList type="menu" aria-label="导出">
                              <SJFItem title="导出 PDF" icon="picture_as_pdf" @click="chooseMenuAction('导出 PDF', closeExport)" />
                              <SJFItem title="导出 CSV" icon="table_view" @click="chooseMenuAction('导出 CSV', closeExport)" />
                            </SJFList>
                          </template>
                        </SJFDropdown>
                      </SJFList>
                    </template>
                  </SJFDropdown>
                  <SJFItem title="归档" icon="archive" @click="chooseMenuAction('归档', closeAll)" />
                  <SJFItem title="暂不可用" icon="lock" disabled />
                </SJFList>
              </template>
            </SJFDropdown>
            <SJFItem :active="false" title="编辑项目" icon="edit" @click="lastMenuAction = '编辑项目'" />
          </SJFList>
          <output class="demo-result">最近操作：{{ lastMenuAction || '尚未选择' }}</output>
        </div>
      </article>
      <div class="code-card">
        <pre><code>&lt;SJFList type="menu" horizontal aria-label="项目菜单栏"&gt;
  &lt;SJFDropdown menu&gt;
    &lt;template #default="{ attrs, open }"&gt;
      &lt;SJFItem v-bind="attrs" :active="open" title="项目操作" /&gt;
    &lt;/template&gt;
    &lt;template #content&gt;
      &lt;SJFList type="menu" aria-label="项目操作"&gt;
        &lt;SJFDropdown menu&gt;
          &lt;template #default="{ attrs, open }"&gt;
            &lt;SJFItem v-bind="attrs" :active="open" title="分享" /&gt;
          &lt;/template&gt;
          &lt;template #content="{ closeAll }"&gt;
            &lt;SJFList type="menu" aria-label="分享"&gt;
              &lt;SJFItem title="复制链接" @click="closeAll" /&gt;
            &lt;/SJFList&gt;
          &lt;/template&gt;
        &lt;/SJFDropdown&gt;
      &lt;/SJFList&gt;
    &lt;/template&gt;
  &lt;/SJFDropdown&gt;
  &lt;SJFItem :active="false" title="编辑项目" @click="lastMenuAction = '编辑项目'" /&gt;
&lt;/SJFList&gt;</code></pre>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <h2>List + Collapse 折叠菜单</h2>
      </div>
      <article class="demo-card">
        <div class="demo-stage list-stage">
          <SJFList aria-label="可折叠的项目列表">
            <SJFCollapse>
              <template #default="{ attrs, open }">
                <SJFItem v-bind="attrs" :active="open" title="项目资料" icon="folder">
                  <template #append><SJFIcon :name="open ? 'expand_less' : 'expand_more'" size="sm" /></template>
                </SJFItem>
              </template>
              <template #content>
                <SJFList class="collapse-demo-children" aria-label="项目资料">
                  <SJFItem title="项目说明" icon="description" />
                  <SJFCollapse>
                    <template #default="{ attrs, open }">
                      <SJFItem v-bind="attrs" :active="open" title="交付文件" icon="folder">
                        <template #append><SJFIcon :name="open ? 'expand_less' : 'expand_more'" size="sm" /></template>
                      </SJFItem>
                    </template>
                    <template #content>
                      <SJFList class="collapse-demo-children" aria-label="交付文件">
                        <SJFItem title="交付清单" icon="checklist" />
                      </SJFList>
                    </template>
                  </SJFCollapse>
                </SJFList>
              </template>
            </SJFCollapse>
          </SJFList>
        </div>
      </article>
    </section>

    <section class="section">
      <div class="section-head">
        <h2>尺寸与行高</h2>
        <p>List 的 size 会传递给内部 SJFItem。auto 允许内容撑高行，fixed 使用对应档位的控件高度。</p>
      </div>

      <div class="hero-actions list-size-actions">
        <SJFButton variant="plain"
          v-for="size in sizes"
          :key="size"
          class="secondary-action list-size-button"
          :class="{ selected: listSize === size }"
          type="button"
          @click="listSize = size"
        >
          {{ size }}
        </SJFButton>
      </div>

      <div class="hero-actions list-size-actions" role="group" aria-label="行高模式">
        <SJFButton variant="plain"
          v-for="mode in itemHeightModes"
          :key="mode"
          class="secondary-action list-size-button"
          :class="{ selected: itemHeightMode === mode }"
          :aria-pressed="itemHeightMode === mode"
          type="button"
          @click="itemHeightMode = mode"
        >
          {{ mode }}
        </SJFButton>
      </div>

      <article class="demo-card">
        <div class="demo-titlebar">
          <strong>Size inheritance</strong>
          <code>size="{{ listSize }}" item-height-mode="{{ itemHeightMode }}"</code>
        </div>
        <div class="demo-stage list-stage">
          <SJFList
            v-model="sizeActive"
            :list="sizeItems"
            item-title="title"
            item-subtitle="subtitle"
            item-icon="icon"
            item-value="id"
            :size="listSize"
            :item-height-mode="itemHeightMode"
            aria-label="尺寸演示"
          />
        </div>
      </article>
    </section>

    <section class="section">
      <div class="section-head">
        <h2>Multiple Active</h2>
        <p>增加 multiple 后，v-model 使用数组；再次点击已激活项即可移除。</p>
      </div>

      <article class="demo-card">
        <div class="demo-titlebar">
          <strong>Multi select</strong>
          <code>{{ multiActive.join(', ') || '(empty)' }}</code>
        </div>
        <div class="demo-stage list-stage">
          <SJFList
            v-model="multiActive"
            :list="filterItems"
            item-title="title"
            item-icon="icon"
            item-value="id"
            multiple
            aria-label="筛选条件"
          />
        </div>
      </article>
    </section>

    <section class="section">
      <div class="section-head">
        <h2>Height · Page Scroll</h2>
        <p>设置 height 后限制总高度；按钮逐页切换、滚轮连续缓动，反向操作和触摸可随时接管。</p>
      </div>

      <div class="height-demo-grid">
        <article class="demo-card">
          <div class="demo-titlebar">
            <strong>Vertical</strong>
            <code>height="220px"</code>
          </div>
          <div class="demo-stage">
            <SJFList
              v-model="verticalPageActive"
              :list="pageItems"
              item-title="title"
              item-icon="icon"
              item-value="id"
              height="220px"
              aria-label="竖向分页列表"
            />
          </div>
        </article>

        <article class="demo-card">
          <div class="demo-titlebar">
            <strong>Horizontal</strong>
            <code>height="64px"</code>
          </div>
          <div class="demo-stage">
            <SJFList
              v-model="horizontalPageActive"
              :list="pageItems"
              item-title="title"
              item-icon="icon"
              item-value="id"
              height="64px"
              horizontal
              aria-label="横向分页列表"
            />
          </div>
        </article>
      </div>

      <div class="code-card">
        <pre><code>&lt;SJFList :list="items" height="220px" /&gt;

&lt;SJFList :list="items" height="64px" horizontal /&gt;</code></pre>
      </div>
    </section>

    <section id="list-tabs" class="section list-recipe">
      <div class="section-head">
        <h2>Horizontal · Tabs</h2>
        <p>horizontal 排列 + type="tabs" 语义 + v-model 联动面板。← / → 自动切换并跳过禁用项；面板使用 v-show 保留输入状态。</p>
      </div>

      <div class="hero-actions list-size-actions" role="group" aria-label="页签指示层样式">
        <SJFButton
          v-for="indicator in tabIndicators"
          :key="indicator"
          :variant="tabIndicator === indicator ? 'tonal' : 'outlined'"
          :aria-pressed="tabIndicator === indicator"
          @click="tabIndicator = indicator"
        >{{ indicator }}</SJFButton>
      </div>

      <article class="demo-card">
        <div class="demo-stage tabs-stage">
          <SJFList
            v-model="tabActive"
            horizontal
            type="tabs"
            :indicator="tabIndicator"
            aria-label="内容分类"
          >
            <SJFItem
              v-for="tab in tabItems"
              :id="`list-tab-${tab.id}`"
              :key="tab.id"
              :value="tab.id"
              :title="tab.title"
              :icon="tab.icon"
              :disabled="tab.disabled"
              :aria-controls="`list-panel-${tab.id}`"
            />
          </SJFList>

          <section
            id="list-panel-overview"
            v-show="tabActive === 'overview'"
            class="list-tab-panel"
            role="tabpanel"
            aria-labelledby="list-tab-overview"
            tabindex="0"
          >
            <strong>一套 List，三种组合</strong>
            <p>选中指示层仍由 List 管理，面板只消费同一个 active 值。</p>
            <p class="list-recipe-note">试试去「设置」修改项目名称，再切回来：{{ tabProjectName }}</p>
          </section>
          <section
            id="list-panel-activity"
            v-show="tabActive === 'activity'"
            class="list-tab-panel"
            role="tabpanel"
            aria-labelledby="list-tab-activity"
            tabindex="0"
          >
            <strong>最近动态</strong>
            <p>菜单、树节点与页签复用 List 的 active 视觉和基础键盘行为。</p>
          </section>
          <section
            id="list-panel-settings"
            v-show="tabActive === 'settings'"
            class="list-tab-panel"
            role="tabpanel"
            aria-labelledby="list-tab-settings"
            tabindex="0"
          >
            <SJFInput
              v-model="tabProjectName"
              label="项目名称"
              :label-option="{ mode: 'vertical' }"
            />
            <p class="list-recipe-note">切换其他页签再回来，未提交的输入也会保留。</p>
          </section>
          <section
            id="list-panel-locked"
            v-show="tabActive === 'locked'"
            class="list-tab-panel"
            role="tabpanel"
            aria-labelledby="list-tab-locked"
            tabindex="0"
          >高级设置暂未开放。</section>
        </div>
      </article>

      <div class="code-card">
        <pre><code>&lt;SJFList v-model="active" type="tabs" horizontal indicator="underline"&gt;
  &lt;SJFItem id="overview-tab" value="overview" title="概览"
    aria-controls="overview-panel" /&gt;
  &lt;SJFItem id="settings-tab" value="settings" title="设置"
    aria-controls="settings-panel" /&gt;
&lt;/SJFList&gt;

&lt;section id="overview-panel" v-show="active === 'overview'"
  role="tabpanel" aria-labelledby="overview-tab" tabindex="0"&gt;
  概览内容
&lt;/section&gt;
&lt;section id="settings-panel" v-show="active === 'settings'"
  role="tabpanel" aria-labelledby="settings-tab" tabindex="0"&gt;
  &lt;SJFInput v-model="projectName" label="项目名称" /&gt;
&lt;/section&gt;</code></pre>
      </div>
    </section>

    <section id="list-tree" class="section list-recipe">
      <div class="section-head">
        <h2>Tree · Composition</h2>
        <p>一层 SJFList 共享 active，SJFItem 和 role="group" 表达嵌套。↑ / ↓ 遍历可见节点，→ 展开 / 进入，← 收起 / 返回父节点。行负责选择，箭头与 @toggle 只展开收起。</p>
      </div>

      <div class="hero-actions list-size-actions">
        <SJFCheckbox
          v-model="treeMultiple"
          text="多 active（单选与多选各自保留选择）"
          :label-option="{ bare: true }"
        />
        <SJFButton variant="plain"
          class="secondary-action list-size-button"
          :class="{ selected: showTreeLines }"
          :aria-pressed="showTreeLines"
          type="button"
          @click="showTreeLines = !showTreeLines"
        >
          层级连线
        </SJFButton>
      </div>

      <article class="demo-card">
        <div class="demo-titlebar">
          <strong>Project tree</strong>
          <code>active: {{ treeActive }}</code>
        </div>
        <div class="demo-stage list-stage">
          <SJFList
            v-model="treeActive"
            type="tree"
            :multiple="treeMultiple"
            :show-tree-lines="showTreeLines"
            aria-label="项目文件树"
          >
            <div class="tree-row" role="none">
              <SJFItem
                id="list-tree-src-node"
                class="tree-parent-item"
                value="src"
                title="src"
                icon="folder"
                aria-level="1"
                aria-posinset="1"
                aria-setsize="2"
                aria-controls="list-tree-src"
                aria-owns="list-tree-src"
                :aria-expanded="treeOpen"
                @toggle="treeOpen = $event"
              />
              <SJFButton
                class="tree-toggle"
                variant="plain"
                size="sm"
                tabindex="-1"
                :aria-label="treeOpen ? '收起 src' : '展开 src'"
                aria-controls="list-tree-src"
                :aria-expanded="treeOpen"
                @click="toggleTreeBranch('src')"
              >
                <span class="tree-chevron" :class="{ 'is-open': treeOpen }">
                  <SJFIcon name="chevron_right" size="sm" />
                </span>
              </SJFButton>
            </div>

            <div
              id="list-tree-src"
              class="tree-branch"
              :class="{ 'is-open': treeOpen }"
              :aria-hidden="treeOpen ? undefined : 'true'"
              :inert="!treeOpen"
              role="group"
            >
              <div class="tree-children sjf-list-tree-group">
                <div class="sjf-list-tree-node">
                  <div class="tree-row" role="none">
                    <SJFItem
                      id="list-tree-components-node"
                      class="tree-parent-item"
                      value="components"
                      title="components"
                      icon="folder_open"
                      aria-level="2"
                      aria-posinset="1"
                      aria-setsize="2"
                      aria-controls="list-tree-components"
                      aria-owns="list-tree-components"
                      :aria-expanded="treeComponentsOpen"
                      @toggle="treeComponentsOpen = $event"
                    />
                    <SJFButton
                      class="tree-toggle"
                      variant="plain"
                      size="sm"
                      tabindex="-1"
                      :aria-label="treeComponentsOpen ? '收起 components' : '展开 components'"
                      aria-controls="list-tree-components"
                      :aria-expanded="treeComponentsOpen"
                      @click="toggleTreeBranch('components')"
                    >
                      <span class="tree-chevron" :class="{ 'is-open': treeComponentsOpen }">
                        <SJFIcon name="chevron_right" size="sm" />
                      </span>
                    </SJFButton>
                  </div>
                  <div
                    id="list-tree-components"
                    class="tree-branch"
                    :class="{ 'is-open': treeComponentsOpen }"
                    :aria-hidden="treeComponentsOpen ? undefined : 'true'"
                    :inert="!treeComponentsOpen"
                    role="group"
                  >
                    <div class="tree-children sjf-list-tree-group">
                      <div class="sjf-list-tree-node">
                        <SJFItem value="list" title="List" subtitle="index.vue" icon="description" aria-level="3" aria-posinset="1" aria-setsize="3" />
                      </div>
                      <div class="sjf-list-tree-node">
                        <SJFItem value="item" title="Item" subtitle="index.vue" icon="description" aria-level="3" aria-posinset="2" aria-setsize="3" />
                      </div>
                      <div class="sjf-list-tree-node">
                        <SJFItem value="private" title="Private" subtitle="无访问权限" icon="lock" disabled aria-level="3" aria-posinset="3" aria-setsize="3" />
                      </div>
                    </div>
                  </div>
                </div>
                <div class="sjf-list-tree-node">
                  <SJFItem value="index" title="index.ts" icon="description" aria-level="2" aria-posinset="2" aria-setsize="2" />
                </div>
              </div>
            </div>

            <SJFItem value="docs" title="docs" icon="folder" aria-level="1" aria-posinset="2" aria-setsize="2" />
          </SJFList>
        </div>
      </article>

      <div class="code-card">
        <pre><code>&lt;!-- multiple 时 active 使用数组；展开状态独立管理。 --&gt;
&lt;SJFList v-model="active" type="tree" :multiple="multiple" show-tree-lines&gt;
  &lt;div class="tree-row" role="none"&gt;
    &lt;SJFItem id="src-node" value="src" title="src" aria-level="1"
      class="tree-parent-item" :aria-expanded="open"
      aria-controls="src-children" aria-owns="src-children"
      @toggle="open = $event" /&gt;
    &lt;!-- 同级按钮避免 button 嵌套；树行的左右键提供同等操作。 --&gt;
    &lt;SJFButton class="tree-toggle" variant="plain" size="sm" tabindex="-1"
      :aria-label="open ? '收起 src' : '展开 src'"
      :aria-expanded="open" aria-controls="src-children"
      @click="toggleSrc"&gt;
      &lt;SJFIcon :name="open ? 'expand_more' : 'chevron_right'" size="sm" /&gt;
    &lt;/SJFButton&gt;
  &lt;/div&gt;

  &lt;div
    id="src-children"
    class="tree-branch"
    :class="{ 'is-open': open }"
    :inert="!open"
    :aria-hidden="open ? undefined : 'true'"
    role="group"
  &gt;
    &lt;div class="tree-children sjf-list-tree-group"&gt;
      &lt;div class="sjf-list-tree-node"&gt;
        &lt;SJFItem value="components" title="components" aria-level="2" /&gt;
      &lt;/div&gt;
    &lt;/div&gt;
  &lt;/div&gt;
&lt;/SJFList&gt;

// 鼠标只切换展开，完成后把焦点交还给对应树行。
function toggleSrc() {
  open.value = !open.value
  nextTick(() =&gt; document.getElementById('src-node')?.focus({ preventScroll: true }))
}</code></pre>
      </div>
      <p class="list-recipe-note">分组与父节点通过 aria-controls / aria-owns 关联。收起时保留节点和选择，用 inert 阻止隐藏节点聚焦；SJFButton 展开按钮与 SJFItem 同级，点击不会改变 active。</p>
      <div class="code-card">
        <pre><code>/* 组合层只负责布局和展开；基础控件的状态仍由 SJF 组件处理。 */
.tree-row {
  display: flex;
  align-items: center;
  gap: var(--sjf-gap-sm);
}
.tree-parent-item { flex: 1 1 auto; min-width: 0; }
.tree-toggle {
  flex: none;
  display: grid;
  place-items: center;
  inline-size: var(--sjf-control-h-sm);
  block-size: var(--sjf-control-h-sm);
}
.tree-branch {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows var(--sjf-motion-slow) var(--sjf-motion-ease-standard);
}
.tree-branch.is-open { grid-template-rows: 1fr; }
.tree-children { min-height: 0; overflow: hidden; }</code></pre>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <h2>Horizontal Tree · Drill Path</h2>
        <p>父节点保持在左侧，子节点组向右展开；适合工具栏、分类钻取和横向流程导航。</p>
      </div>

      <article class="demo-card">
        <div class="demo-titlebar">
          <strong>Component path</strong>
          <code>active: {{ horizontalTreeActive }}</code>
        </div>
        <div class="demo-stage horizontal-tree-stage">
          <SJFList
            v-model="horizontalTreeActive"
            class="horizontal-tree"
            type="tree"
            horizontal
            :show-tree-lines="showTreeLines"
            aria-label="横向组件树"
          >
            <div class="tree-row" role="none">
              <SJFItem
                id="list-horizontal-tree-components-node"
                class="tree-parent-item"
                value="components"
                title="components"
                icon="account_tree"
                aria-level="1"
                aria-controls="list-horizontal-tree-components"
                aria-owns="list-horizontal-tree-components"
                :aria-expanded="horizontalTreeOpen"
                @toggle="horizontalTreeOpen = $event"
              />
              <SJFButton
                class="tree-toggle"
                variant="plain"
                size="sm"
                tabindex="-1"
                :aria-label="horizontalTreeOpen ? '收起横向 components' : '展开横向 components'"
                aria-controls="list-horizontal-tree-components"
                :aria-expanded="horizontalTreeOpen"
                @click="toggleTreeBranch('horizontal')"
              >
                <span class="tree-chevron" :class="{ 'is-open': horizontalTreeOpen }">
                  <SJFIcon name="chevron_right" size="sm" />
                </span>
              </SJFButton>
            </div>

            <div
              id="list-horizontal-tree-components"
              class="horizontal-tree-branch"
              :class="{ 'is-open': horizontalTreeOpen }"
              :aria-hidden="horizontalTreeOpen ? undefined : 'true'"
              :inert="!horizontalTreeOpen"
              role="group"
            >
              <div class="horizontal-tree-children">
                <span class="sjf-list-tree-connector" aria-hidden="true" />
                <SJFItem value="icon" title="Icon" icon="category" aria-level="2" aria-posinset="1" aria-setsize="3" />
                <SJFItem value="list" title="List" icon="view_list" aria-level="2" aria-posinset="2" aria-setsize="3" />
                <SJFItem value="item" title="Item" icon="view_agenda" aria-level="2" aria-posinset="3" aria-setsize="3" />
              </div>
            </div>
          </SJFList>
        </div>
      </article>

      <div class="code-card">
        <pre><code>&lt;SJFList v-model="active" type="tree" horizontal show-tree-lines&gt;
  &lt;!-- 父行和同级展开按钮沿用上方组合，键盘通过 @toggle 控制。 --&gt;
  &lt;SJFItem value="components" title="components" :aria-expanded="open"
    aria-level="1" aria-controls="horizontal-children" aria-owns="horizontal-children"
    @toggle="open = $event" /&gt;
  &lt;div id="horizontal-children" role="group" class="horizontal-tree-branch"
    :class="{ 'is-open': open }" :inert="!open" :aria-hidden="open ? undefined : 'true'"&gt;
    &lt;div class="horizontal-tree-children"&gt;
      &lt;span class="sjf-list-tree-connector" aria-hidden="true" /&gt;
      &lt;SJFItem value="icon" title="Icon" aria-level="2" /&gt;
      &lt;SJFItem value="list" title="List" aria-level="2" /&gt;
    &lt;/div&gt;
  &lt;/div&gt;
&lt;/SJFList&gt;</code></pre>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <h2>SJFItem · Slots</h2>
        <p>复杂行可直接组合 prepend、content 与 append；这种方式也可嵌套为 Tree。</p>
      </div>

      <article class="demo-card">
        <div class="demo-stage list-stage">
          <SJFList aria-label="自定义列表">
            <SJFItem
              :active="customActive"
              @update:active="customActive = $event"
            >
              <template #prepend>
                <span class="custom-avatar">S</span>
              </template>
              <template #content>
                <strong class="custom-title">SJF Design System</strong>
                <small class="custom-subtitle">完全自定义 content</small>
              </template>
              <template #append>
                <span class="custom-meta">12 项</span>
              </template>
            </SJFItem>
          </SJFList>
        </div>
      </article>

      <div class="code-card">
        <pre><code>&lt;SJFList&gt;
  &lt;SJFItem :active="active" @update:active="active = $event"&gt;
    &lt;template #prepend&gt;...&lt;/template&gt;
    &lt;template #content&gt;...&lt;/template&gt;
    &lt;template #append&gt;...&lt;/template&gt;
  &lt;/SJFItem&gt;
&lt;/SJFList&gt;</code></pre>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <h2>API</h2>
      </div>
      <div class="api-card">
        <table class="api-table">
          <thead>
            <tr><th>Prop</th><th>Type</th><th>说明</th></tr>
          </thead>
          <tbody>
            <tr><td><code>list</code></td><td>unknown[]</td><td>简单数据列表</td></tr>
            <tr><td><code>itemTitle / itemSubtitle / itemIcon</code></td><td>key | resolver</td><td>字段映射</td></tr>
            <tr><td><code>itemValue</code></td><td>key | resolver</td><td>active 唯一值，默认 value</td></tr>
            <tr><td><code>modelValue</code></td><td>unknown | unknown[]</td><td>单选或多选 active 值</td></tr>
            <tr><td><code>multiple</code></td><td>boolean</td><td>启用多 active</td></tr>
            <tr><td><code>horizontal</code></td><td>boolean</td><td>横向 List，默认 false</td></tr>
            <tr><td><code>height</code></td><td>string | number</td><td>限制总高度，溢出时启用两端分页滚动</td></tr>
            <tr><td><code>indicator</code></td><td>fill | segmented | underline</td><td>横向单选的高亮样式。分段和下划线模式支持方向键、Home 和 End 切换。</td></tr>
            <tr><td><code>item-height-mode</code></td><td>auto | fixed</td><td>默认 auto，随内容增高。fixed 使用每项 size 对应的控件高度</td></tr>
            <tr><td><code>size</code></td><td>SjfSize</td><td>mn | sm | nm | md | lg，内部 Item 自动继承</td></tr>
            <tr><td><code>activeColor</code></td><td>CSS color</td><td>active 前景色及状态底色</td></tr>
            <tr><td><code>type</code></td><td>list | menu | tree | tabs</td><td>语义与键盘模式；Tree 的层级、展开及 Tabs 面板由外层组合</td></tr>
            <tr><td><code>SJFItem @toggle</code></td><td>(expanded: boolean)</td><td>Tree 左右键请求展开或收起，不改变选中状态。配合 aria-expanded、aria-controls 和 role="group" 使用。</td></tr>
            <tr><td><code>show-tree-lines</code></td><td>boolean</td><td>在 tree 模式下显示层级连线，默认 false</td></tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup vapor lang="ts">
import SJFButton from '@/components/Button/index.vue'
import { computed, nextTick, ref } from 'vue'
import SJFCheckbox from '@/components/Checkbox/index.vue'
import SJFCollapse from '@/components/Collapse/index.vue'
import SJFDropdown from '@/components/Dropdown/index.vue'
import SJFIcon from '@/components/Icon/index.vue'
import SJFInput from '@/components/Input/index.vue'
import SJFItem from '@/components/Item/index.vue'
import SJFList from '@/components/List/index.vue'
import type { SjfListItemHeightMode, SjfListProps } from '@/components/List'
import type { SjfBuiltinSize } from '@/core/size'

const menuItems = [
  { id: 'inbox', title: '收件箱', subtitle: '12 条未读消息', icon: 'inbox' },
  { id: 'starred', title: '已加星标', subtitle: '重要内容', icon: 'star' },
  { id: 'drafts', title: '草稿', subtitle: '3 个未完成项目', icon: 'draft' },
  { id: 'archive', title: '归档', subtitle: '历史内容', icon: 'archive' },
]

const filterItems = [
  { id: 'design', title: '设计', icon: 'palette' },
  { id: 'code', title: '开发', icon: 'code' },
  { id: 'review', title: '评审', icon: 'rate_review' },
]

const tabItems = [
  { id: 'overview', title: '概览', icon: 'dashboard' },
  { id: 'activity', title: '动态', icon: 'timeline' },
  { id: 'locked', title: '高级', icon: 'lock', disabled: true },
  { id: 'settings', title: '设置', icon: 'settings' },
]

const sizeItems = [
  { id: 'compact', title: '列表尺寸跟随 Size', subtitle: '行高、文字与图标使用同一等级', icon: 'format_size' },
  { id: 'inherit', title: 'Item 自动继承', subtitle: '也可以在单个 Item 上覆盖 size', icon: 'account_tree' },
]

const pageItems = [
  { id: 'overview', title: '概览', icon: 'dashboard' },
  { id: 'projects', title: '项目', icon: 'folder' },
  { id: 'team', title: '团队', icon: 'group' },
  { id: 'calendar', title: '日历', icon: 'calendar_month' },
  { id: 'files', title: '文件', icon: 'description' },
  { id: 'analytics', title: '分析', icon: 'monitoring' },
  { id: 'settings', title: '设置', icon: 'settings' },
  { id: 'archive', title: '归档', icon: 'archive' },
]

const menuActive = ref<string | null>('inbox')
const lastMenuAction = ref('')
function chooseMenuAction(label: string, closeAll: () => void): void {
  lastMenuAction.value = label
  closeAll()
}
const multiActive = ref<string[]>(['design', 'code'])
const tabActive = ref('overview')
const tabProjectName = ref('SJF Design System')
const tabIndicators = ['fill', 'segmented', 'underline'] as const
const tabIndicator = ref<NonNullable<SjfListProps['indicator']>>('fill')
const customActive = ref(true)
const listSize = ref<SjfBuiltinSize>('nm')
const itemHeightMode = ref<SjfListItemHeightMode>('auto')
const sizeActive = ref('compact')
const verticalPageActive = ref('overview')
const horizontalPageActive = ref('overview')
const treeMultiple = ref(false)
const treeSingleActive = ref<unknown>('components')
const treeMultiActive = ref<unknown[]>(['list', 'item'])
const treeActive = computed({
  get: () => treeMultiple.value ? treeMultiActive.value : treeSingleActive.value,
  set: (value: unknown) => {
    if (treeMultiple.value) treeMultiActive.value = Array.isArray(value) ? value : []
    else treeSingleActive.value = value
  },
})
const treeOpen = ref(true)
const treeComponentsOpen = ref(true)
const showTreeLines = ref(true)
const horizontalTreeActive = ref('list')
const horizontalTreeOpen = ref(true)
const sizes: SjfBuiltinSize[] = ['mn', 'sm', 'nm', 'md', 'lg']
const itemHeightModes: SjfListItemHeightMode[] = ['auto', 'fixed']

function goToRecipe(id: string): void {
  document.getElementById(id)?.scrollIntoView({ block: 'start' })
}

function toggleTreeBranch(branch: 'src' | 'components' | 'horizontal'): void {
  const targets = {
    src: { open: treeOpen, id: 'list-tree-src-node' },
    components: { open: treeComponentsOpen, id: 'list-tree-components-node' },
    horizontal: { open: horizontalTreeOpen, id: 'list-horizontal-tree-components-node' },
  }
  const target = targets[branch]
  target.open.value = !target.open.value
  void nextTick(() => document.getElementById(target.id)?.focus({ preventScroll: true }))
}
</script>

<style scoped>
.list-recipes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sjf-gap-nm);
  margin-block: var(--sjf-pd-lg);
}

.list-recipe {
  scroll-margin-top: calc(var(--docs-topbar-height) + var(--sjf-pd-lg));
}

.tabs-stage {
  display: grid;
  gap: var(--sjf-gap-lg);
}

.list-tab-panel {
  min-width: 0;
  min-height: 160px;
  padding: var(--sjf-pd-lg);
  border: 1px solid var(--docs-border);
  border-radius: var(--sjf-rd-nm);
  background: var(--md-sys-color-surface-container-low);
}

.list-tab-panel p {
  margin: var(--sjf-gap-nm) 0 0;
  line-height: 1.65;
}

.list-recipe-note {
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--sjf-font-sm);
  line-height: 1.7;
}

.tree-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--sjf-gap-sm);
  min-width: 0;
  flex: none;
}

.tree-row :deep(.tree-parent-item) {
  flex: 1 1 auto;
  min-width: 0;
}

.tree-toggle {
  position: relative;
  z-index: 2;
  flex: none;
  inline-size: var(--sjf-control-h-sm);
  block-size: var(--sjf-control-h-sm);
  display: grid;
  place-items: center;
  border-radius: var(--sjf-rd-sm);
  color: var(--md-sys-color-on-surface-variant);
}

.tree-toggle:focus-visible {
  outline: 2px solid var(--md-sys-color-primary);
  outline-offset: 1px;
}

.list-stage {
  max-width: 440px;
}

.menu-demo-stage {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sjf-gap-nm);
}

.collapse-demo-children {
  margin-inline-start: calc(var(--sjf-pd-nm) + var(--sjf-icon-nm));
}

.list-size-actions {
  margin: 0 0 14px;
}

.list-size-button {
  border: 1px solid var(--docs-border);
}

.list-size-button.selected {
  border-color: var(--md-sys-color-primary);
  color: var(--md-sys-color-primary);
  background: var(--md-sys-color-primary-container);
}

.height-demo-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  align-items: start;
  gap: 16px;
}

.height-demo-grid .demo-card {
  min-width: 0;
}

.custom-avatar {
  width: 32px;
  height: 32px;
  display: inline-grid;
  place-items: center;
  border-radius: 10px;
  background: var(--md-sys-color-primary-container);
  color: var(--md-sys-color-on-primary-container);
  font-weight: 800;
}

.tree-chevron {
  display: inline-grid;
  place-items: center;
  transition: transform var(--sjf-motion-slow, 260ms)
    var(--sjf-motion-ease-standard, cubic-bezier(0.2, 0, 0, 1));
}

.tree-chevron.is-open {
  transform: rotate(90deg);
}

.tree-branch {
  min-width: 0;
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transform: translateY(-4px);
  transform-origin: top;
  visibility: hidden;
  transition:
    grid-template-rows var(--sjf-motion-slow, 260ms)
      var(--sjf-motion-ease-standard, cubic-bezier(0.2, 0, 0, 1)),
    opacity var(--sjf-motion-normal, 180ms)
      var(--sjf-motion-ease-standard, cubic-bezier(0.2, 0, 0, 1)),
    transform var(--sjf-motion-slow, 260ms)
      var(--sjf-motion-ease-standard, cubic-bezier(0.2, 0, 0, 1)),
    visibility 0s linear var(--sjf-motion-slow, 260ms);
}

.tree-branch.is-open {
  grid-template-rows: 1fr;
  opacity: 1;
  transform: translateY(0);
  visibility: visible;
  transition-delay: 0s;
}

.tree-children {
  min-height: 0;
  overflow: hidden;
}

.horizontal-tree-stage {
  overflow-x: auto;
}

.horizontal-tree {
  min-width: max-content;
  align-items: center;
  gap: 0;
  padding: 4px;
}

.horizontal-tree :deep(.sjf-item) {
  border: 1px solid color-mix(in srgb, var(--md-sys-color-outline) 36%, transparent);
}

.horizontal-tree-branch {
  min-width: 0;
  display: grid;
  grid-template-columns: 0fr;
  opacity: 0;
  visibility: hidden;
  transition:
    grid-template-columns var(--sjf-motion-slow, 260ms)
      var(--sjf-motion-ease-standard, cubic-bezier(0.2, 0, 0, 1)),
    opacity var(--sjf-motion-normal, 180ms)
      var(--sjf-motion-ease-standard, cubic-bezier(0.2, 0, 0, 1)),
    visibility 0s linear var(--sjf-motion-slow, 260ms);
}

.horizontal-tree-branch.is-open {
  grid-template-columns: 1fr;
  opacity: 1;
  visibility: visible;
  transition-delay: 0s;
}

.horizontal-tree-children {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  overflow: hidden;
  white-space: nowrap;
}

.custom-title,
.custom-subtitle {
  display: block;
}

.custom-title {
  font-size: 14px;
}

.custom-subtitle,
.custom-meta {
  color: var(--md-sys-color-on-surface-variant);
  font-size: 12px;
}

@media (max-width: 760px) {
  .height-demo-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
