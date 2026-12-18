# 内置主题

默认使用 blue（澄蓝）。jade（松青）、violet（紫藤）、clay（陶橙）、pink（蔷薇）为浅色主题，starry（星空）为深色主题。各主题的完整语义色定义见 src/core/theme/index.ts。

## Runtime API

```ts
import { setSjfTheme } from 'sjf-ui'

setSjfTheme('pink')
setSjfTheme('starry')
```

默认：

```ts
SJF_DEFAULT_THEME = 'blue'
```

主题选择可持久化到：

```text
localStorage['sjf-ui-theme']
```

组件禁止判断：

```ts
if (theme === 'pink')
```

组件只允许引用语义角色：

```css
color: var(--md-sys-color-on-surface);
background: var(--md-sys-color-surface);
border-color: var(--md-sys-color-outline-variant);
```

这样新增其他主题时，组件代码无需修改。
