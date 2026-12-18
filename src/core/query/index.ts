/** SJF-Query v1. This module is independent of Vue and the table renderer. */
export const SJFQuery = {
  EQ: '=', NE: '!=', GT: '>', GTE: '>=', LT: '<', LTE: '<=',
  IN: 'in', NOT_IN: 'not in',
  Include: 'include', PrefixMatch: 'prefix-match', SuffixMatch: 'suffix-match', Between: 'between',
  parse: parseSjfQuery, stringify: stringifySjfQuery, test: matchesSjfQuery,
} as const

export type SjfQueryOperator = Extract<(typeof SJFQuery)[keyof typeof SJFQuery], string>
export type SjfQueryValue = string | number | boolean | null
type MembershipOperator = typeof SJFQuery.IN | typeof SJFQuery.NOT_IN
export type SjfQueryRule = {
  type: 'rule'
  field: string
} & (
  | { operator: MembershipOperator; value: readonly SjfQueryValue[]; upper?: never }
  | { operator: Exclude<SjfQueryOperator, MembershipOperator>; value: SjfQueryValue; upper?: SjfQueryValue }
)
export type SjfQueryNode = SjfQueryRule | { type: 'and'; children: SjfQueryNode[] } | { type: 'or'; children: SjfQueryNode[] }
export interface SjfQueryColumn {
  field: string
  supports?: readonly SjfQueryOperator[]
  defsQuerySymbol?: SjfQueryOperator
  filterable?: boolean
}
export type SjfQueryDefinition = SjfQueryColumn
  | (Omit<SjfQueryColumn, 'field'> & { column: string; label?: string })
  | { children: readonly SjfQueryDefinition[]; title?: string; label?: string }

export const queryLabels: Record<SjfQueryOperator, string> = {
  include: '包含', '=': '等于', '!=': '不等于', 'prefix-match': '前缀匹配', 'suffix-match': '后缀匹配',
  '>': '大于', '>=': '大于等于', '<': '小于', '<=': '小于等于', between: '介于',
  in: '属于 (IN)', 'not in': '不属于 (NOT IN)',
}
const operators = Object.keys(queryLabels) as SjfQueryOperator[]
const unsafe = new Set(['__proto__', 'prototype', 'constructor'])
const identifier = /^[\p{L}_$][\p{L}\p{N}_$]*(?:\.[\p{L}_$][\p{L}\p{N}_$]*)*$/u
export function queryOperators(column: SjfQueryColumn) {
  if (column.filterable === false || !identifier.test(column.field) || column.field.split('.').some(key => unsafe.has(key))) return []
  return column.supports ?? operators
}

export function readField(row: object, path: string): unknown {
  if (Object.hasOwn(row, path)) return (row as Record<string, unknown>)[path]
  if (!path.includes('.')) return undefined
  let current: unknown = row
  for (const part of path.split('.')) {
    if (!current || typeof current !== 'object' || unsafe.has(part) || !Object.hasOwn(current, part)) return undefined
    current = (current as Record<string, unknown>)[part]
  }
  return current
}

/** Pass a set to distinguish explicit parentheses from groups implied by operator precedence. */
export function parseSjfQuery(text: string, columns?: readonly SjfQueryDefinition[], groups?: Set<SjfQueryNode>): SjfQueryNode {
  const fields = columns && new Map<string, SjfQueryColumn>()
  function register(items: readonly SjfQueryDefinition[]) {
    for (const item of items) {
      if ('children' in item) register(item.children)
      else {
        const col = 'column' in item ? { ...item, field: item.column } : item
        if (fields!.has(col.field)) throw new TypeError('列字段重复 ' + col.field)
        fields!.set(col.field, col)
      }
    }
  }
  if (columns) register(columns)
  let pos = 0, count = 0
  function fail(message: string, offset = pos): never {
    throw new SyntaxError(message + '（第 ' + (offset + 1) + ' 个字符）')
  }
  if (text.length > 32768) fail('查询文本过长')
  function take(pattern: RegExp) {
    while (pos < text.length && /\s/.test(text[pos])) pos++
    pattern.lastIndex = pos
    const token = pattern.exec(text)?.[0]
    if (token) pos += token.length
    return token
  }
  function literal(): SjfQueryValue {
    const quoted = take(/"(?:[^"\\\r\n]|\\.)*"/y)
    if (quoted) {
      try { return JSON.parse(quoted) } catch { fail('字符串转义无效', pos - quoted.length) }
    }
    const num = take(/-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y)
    if (num) {
      if (!Number.isFinite(Number(num))) fail('数值超出范围', pos - num.length)
      return Number(num)
    }
    const word = take(/(?:true|false|null)\b/iy)
    if (word) return JSON.parse(word.toLowerCase())
    fail('需要数字、双引号字符串、布尔值或 null')
  }
  function atom(depth: number): SjfQueryNode {
    if (depth > 32) fail('括号嵌套超过 32 层')
    if (take(/\(/y)) {
      const child = expression(depth + 1)
      if (!take(/\)/y)) fail('缺少右括号')
      groups?.add(child)
      return child
    }
    if (++count > 256) fail('条件超过 256 条')
    const field = take(/[\p{L}_$][\p{L}\p{N}_$]*(?:\.[\p{L}_$][\p{L}\p{N}_$]*)*/uy)
    if (!field) fail('需要字段名')
    if (field.split('.').some(key => unsafe.has(key)) || fields && !fields.has(field)) {
      fail('未知或不可用的字段 ' + field, pos - field.length)
    }
    const symbol = take(/!=|>=|<=|=|>|<|between(?=\b|\d)|(?:include|prefix-match|suffix-match|in|not\s+in)\b/iy)
    if (!symbol) fail('需要有效的查询运算符')
    const operator = symbol.toLowerCase().replace(/\s+/g, ' ') as SjfQueryOperator
    if (fields && !queryOperators(fields.get(field)!).includes(operator)) {
      fail(field + ' 不支持 ' + operator, pos - symbol.length)
    }
    if (operator === 'in' || operator === 'not in') {
      if (!take(/\(/y)) fail(operator + ' 需要括号包裹的值列表')
      const values = [literal()]
      while (take(/,/y)) values.push(literal())
      if (!take(/\)/y)) fail('值列表需要逗号或右括号')
      return { type: 'rule', field, operator, value: Object.freeze(values) }
    }
    const value = literal()
    const rule: SjfQueryRule = { type: 'rule', field, operator, value }
    if (operator === 'between') {
      if (!take(/and\b/iy)) fail('between 需要 and 和上限')
      rule.upper = literal()
      if (typeof rule.upper !== typeof value || (typeof value !== 'string' && typeof value !== 'number')) {
        fail('范围两端必须同为数字或字符串')
      }
    } else if (['include', 'prefix-match', 'suffix-match'].includes(operator)) {
      if (typeof value !== 'string') fail('匹配值需要双引号字符串')
    } else if (operator !== '=' && operator !== '!=' && typeof value !== 'string' && typeof value !== 'number') {
      fail('比较值需要数字或字符串')
    }
    return rule
  }
  function conjunction(depth: number): SjfQueryNode {
    const children = [atom(depth)]
    while (take(/and\b/iy)) children.push(atom(depth))
    return children.length === 1 ? children[0] : { type: 'and', children }
  }
  function expression(depth: number): SjfQueryNode {
    const children = [conjunction(depth)]
    while (take(/or\b/iy)) children.push(conjunction(depth))
    return children.length === 1 ? children[0] : { type: 'or', children }
  }
  const wrapped = take(/sjf-query\b/iy)
  if (wrapped && !take(/\{/y)) fail('SJF-Query 后需要左花括号')
  const root = expression(0)
  if (wrapped && !take(/\}/y)) fail('缺少右花括号')
  if (take(/\S/y)) fail('条件后有多余内容', pos - 1)
  return root
}

export function stringifySjfRule(rule: SjfQueryRule): string {
  const { field, operator } = rule
  if (operator === 'in' || operator === 'not in') {
    if (!rule.value.length) throw new SyntaxError('值列表不能为空')
    return field + ' ' + operator + ' (' + rule.value.map(v => JSON.stringify(v)).join(', ') + ')'
  }
  const right = JSON.stringify(rule.value) + (operator === 'between' ? ' and ' + JSON.stringify(rule.upper) : '')
  return field + ' ' + operator + ' ' + right
}

export function stringifySjfQuery(node: SjfQueryNode, pretty = false): string {
  function print(n: SjfQueryNode, indent: string): string {
    if (n.type !== 'rule') {
      const inner = pretty ? indent + '  ' : ''
      const start = pretty ? '\n' + inner : ''
      const join = (pretty ? start : ' ') + n.type + ' '
      const body = n.children.map(child => print(child, inner)).join(join)
      return '(' + start + body + (pretty ? '\n' + indent : '') + ')'
    }
    return stringifySjfRule(n)
  }
  return pretty ? 'SJF-Query {\n  ' + print(node, '  ') + '\n}' : 'SJF-Query { ' + print(node, '') + ' }'
}

function normalize<T>(value: T) {
  return typeof value === 'string' ? value.toLowerCase() : value
}

// Index immutable lists once when scanning many rows. Mutable caller-built rules stay live.
const membership = new WeakMap<readonly SjfQueryValue[], Set<unknown>>()
function containsValue(values: readonly SjfQueryValue[], actual: unknown) {
  if (!Object.isFrozen(values)) return values.some(v => normalize(v) === actual)
  let index = membership.get(values)
  if (!index) {
    index = new Set(values.map(normalize))
    membership.set(values, index)
  }
  return index.has(actual)
}

export function evaluateSjfQuery(node: SjfQueryNode, read: (field: string) => unknown): boolean {
  if (node.type === 'and') return node.children.every(n => evaluateSjfQuery(n, read))
  if (node.type === 'or') return node.children.some(n => evaluateSjfQuery(n, read))
  const { field, operator, value, upper } = node
  const actual = normalize(read(field))
  if (operator === 'in' || operator === 'not in') return containsValue(value, actual) === (operator === 'in')
  const expected = normalize(value)
  if (operator === '=' || operator === '!=') return (actual === expected) === (operator === '=')
  if (actual == null || expected == null) return false
  if (operator === 'include') return String(actual).includes(String(expected))
  if (operator === 'prefix-match') return String(actual).startsWith(String(expected))
  if (operator === 'suffix-match') return String(actual).endsWith(String(expected))
  if (typeof actual !== typeof expected || (typeof actual !== 'number' && typeof actual !== 'string')) return false
  switch (operator) {
    case '>': return actual > expected
    case '>=': return actual >= expected
    case '<': return actual < expected
    case '<=': return actual <= expected
    case 'between': return upper != null && actual >= expected && actual <= (typeof upper === 'string' ? upper.toLowerCase() : upper)
  }
}

export function matchesSjfQuery(row: object, node: SjfQueryNode) {
  return evaluateSjfQuery(node, field => readField(row, field))
}
