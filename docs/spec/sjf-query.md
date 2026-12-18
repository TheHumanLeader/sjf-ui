# SJF-Query v1

SJF-Query 是表格与数据服务之间的条件表达式。请求中使用字符串字段 `condition`。分页、排序和列配置独立传输。没有查询条件时传空字符串，接收方跳过解析。

## 请求

```json
{
  "page": 1,
  "pageSize": 20,
  "condition": "SJF-Query { (student.name = \"小明\" or student.name include \"明\") and (age > 16 or age between 14 and 16) }"
}
```

页码从 1 开始。服务端先筛选，再分页。返回 `{ "rows": [...], "total": 42 }` 时，total 为筛选后的总行数。也可以只返回数组，最后一页以短页表示。请求信号 signal 交给 fetch 取消过期请求，不放进 JSON。

## 语法

```ebnf
query      = "SJF-Query", "{", expression, "}" ;
expression = andExpr, { "or", andExpr } ;
andExpr    = atom, { "and", atom } ;
atom       = "(", expression, ")" | predicate ;
predicate  = field, ("=" | "!="), literal
           | field, (">" | ">=" | "<" | "<="), comparable
           | field, ("include" | "prefix-match" | "suffix-match"), string
           | field, ("in" | "not in"), "(", literal, { ",", literal }, ")"
           | field, "between", comparable, "and", comparable ;
field      = identifier, { ".", identifier } ;
literal    = comparable | "true" | "false" | "null" ;
comparable = number | string ;
```

- 关键字不区分大小写，字段名区分大小写。标识符以 Unicode 字母、下划线或美元符号开头，后续可带数字。路径段禁止使用 `__proto__`、`prototype`、`constructor`。对象存在完整同名键时先读该键，否则逐层读取自有属性。
- 字符串使用 JSON 双引号和转义。数字采用 JSON 数字语法，必须为有限数。空格和换行可以分隔符号。生成查询时在运算符两侧留空格。解析器同时接受省略外层包装的表达式。
- 括号优先，其次为单个比较、and、or。between 的第一个 and 属于区间，区间包含两端。上下界必须同为数字或同为字符串。
- 参考实现对文本做小写转换再比较，匹配运算符按字面量处理，不解释通配符或正则。相等和大小比较不将数字字符串转成数字。缺失属性和 null 不相等。字符串比较采用 JavaScript 字典序。
- `in` 对列表中的每个值使用 `=` 的比较规则，命中任一值即成立。`not in` 取反。列表至少包含一个值，允许重复和混合类型。数字 16 与字符串 "16" 不相等。显式 null 能匹配 `in (null)`，缺失字段满足 `not in (null)`。服务端使用 SQL 时请单独处理空值，保持这一语义。
- 表头和高级查询表单接受中英文逗号，例如 `北京，上海,"A,B"`。加双引号可保留数字文本或值内的逗号。表达式与请求统一写成 `city in ("北京", "上海", "A,B")`，条件树的 `value` 为数组。
- 参考实现限制 32 层括号、256 条条件和 32768 个 UTF-16 代码单元。语法错误抛出 SyntaxError，并标出从 1 开始的字符位置。空字符串在调用解析器前处理。

| 常量 | 文本 | 示例 |
| --- | --- | --- |
| EQ / NE | = / != | `age != 18` |
| GT / GTE | > / >= | `age >= 16` |
| LT / LTE | < / <= | `age < 30` |
| Include | include | `student.name include "明"` |
| PrefixMatch | prefix-match | `student.name prefix-match "小"` |
| SuffixMatch | suffix-match | `student.name suffix-match "明"` |
| Between | between | `age between 14 and 16` |
| IN | in | `age in (14, 16, 18)` |
| NOT_IN | not in | `student.name not in ("小明", "小雨")` |

## 列约束与参考解析器

```ts
import { SJFQuery } from 'sjf-ui/query'

const columns = [
  {
    label: '学生姓名',
    column: 'student.name',
    supports: [SJFQuery.Include, SJFQuery.EQ, SJFQuery.PrefixMatch],
    defsQuerySymbol: SJFQuery.Include,
  },
  { label: '年龄', column: 'age',
    supports: [SJFQuery.Between, SJFQuery.IN, SJFQuery.NOT_IN], defsQuerySymbol: SJFQuery.IN },
]

const text = 'SJF-Query { student.name include "明" and age between 14 and 16 }'
const tree = SJFQuery.parse(text, columns)
const ok = SJFQuery.test({ student: { name: '小明' }, age: 16 }, tree)
const condition = SJFQuery.stringify(tree)
```

传入列定义时，解析器检查字段、filterable 和 supports。省略 supports 表示支持全部运算符，空数组表示禁用。defsQuerySymbol 决定表头和高级查询添加条件时的默认运算符，省略时使用首项。列组可用 children 嵌套。高级查询整体作为一个表达式，表头筛选依次接在其后，默认使用「且」。

打开「高级查询」时，已有的表头筛选会单独列出。可以修改其运算符和值、移除筛选，也可以添加查询或嵌套分组。每组首行不显示连接词，后续每行可单独选择「且」或「或」，分组本身也算一行。「且」优先于「或」，例如「甲 或 乙 且 丙」等价于「甲 或（乙 且 丙）」。底部的「SJF-Query 请求预览」默认收起，展开后显示合并结果。点击「应用查询」才会提交更改，关闭抽屉会放弃草稿。

`SJFQuery.stringify(tree, true)` 生成带换行和缩进的预览。请求使用 `SJFQuery.stringify(tree)` 输出的紧凑格式。

示例中的条件树如下。

```json
{
  "type": "and",
  "children": [
    { "type": "rule", "field": "student.name", "operator": "include", "value": "明" },
    { "type": "rule", "field": "age", "operator": "between", "value": 14, "upper": 16 }
  ]
}
```

服务端应使用自己的字段与运算符许可列表。递归处理 and、or 节点，将 rule 字段映射到已知的数据列，值交给查询参数绑定。不要将输入文本直接拼接成 SQL，也不要作为脚本执行。

[TypeScript 参考实现](../../src/core/query/index.ts) 可独立使用，不依赖 Vue。主包和 `sjf-ui/query` 均导出 SJFQuery、parseSjfQuery、stringifySjfQuery、matchesSjfQuery。
