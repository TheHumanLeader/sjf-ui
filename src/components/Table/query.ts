import { parseSjfQuery, queryLabels, queryOperators, stringifySjfQuery, stringifySjfRule } from '../../core/query'
import type { SjfQueryNode, SjfQueryOperator, SjfQueryRule, SjfQueryValue } from '../../core/query'
import type { SjfTableFilter, SjfTableLeaf } from './index'

const aliases = { contains: 'include', equals: '=', gte: '>=', lte: '<=' } as const
export const operators = { ...queryLabels, contains: '包含', equals: '=', gte: '≥', lte: '≤' }

export function filterOperators(column: SjfTableLeaf, legacy: boolean): SjfTableFilter['operator'][] {
  const allowed = queryOperators(column)
  if (!legacy) return [...allowed]
  return (Object.keys(aliases) as (keyof typeof aliases)[]).filter(k => allowed.includes(aliases[k]))
}

export function valuePlaceholder(op: SjfTableFilter['operator'], fallback: string) {
  if (op === 'in' || op === 'not in') return '多个值用逗号分隔'
  return op === 'between' ? '下限' : fallback
}

// Accept unquoted names in the form, but preserve commas and escaped quotes inside JSON strings.
function listInput(text: string, literal: (token: string) => SjfQueryValue) {
  const item = /\s*("(?:[^"\\\r\n]|\\.)*"\s*|[^\s",，][^",，]*)([,，]|$)/y
  const values: SjfQueryValue[] = []
  for (;;) {
    const match = item.exec(text)
    const token = match?.[1].trim()
    if (!match || !token) throw new SyntaxError('请用逗号分隔各值，含逗号的文本请加双引号')
    if (token.startsWith('"')) {
      try { values.push(JSON.parse(token)) }
      catch { throw new SyntaxError('字符串转义无效') }
    } else values.push(literal(token))
    if (!match[2]) return Object.freeze(values)
  }
}

export function filterRule(filter: SjfTableFilter, fromEditor = false): SjfQueryRule {
  const op = filter.operator
  const operator: SjfQueryOperator = op in aliases ? aliases[op as keyof typeof aliases] : op as SjfQueryOperator
  function literal(text: string) {
    if (fromEditor && text.startsWith('"') && text.endsWith('"') && text.length > 1) {
      try { return JSON.parse(text) as string }
      catch { throw new SyntaxError('带双引号的文本需要使用 JSON 转义') }
    }
    if (['include', 'prefix-match', 'suffix-match'].includes(operator)) return text
    if (text.startsWith('"') && text.endsWith('"')) return text.slice(1, -1)
    if (text === 'true' || text === 'false') return text === 'true'
    if (text === 'null') return null
    return /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(text) && Number.isFinite(Number(text)) ? Number(text) : text
  }
  if (operator === 'in' || operator === 'not in') {
    return { type: 'rule', field: filter.field, operator, value: listInput(filter.value, literal) }
  }
  const rule: SjfQueryRule = { type: 'rule', field: filter.field, operator, value: literal(filter.value) }
  if (operator === 'between') rule.upper = literal(filter.upper ?? '')
  return rule
}

export interface DraftGroup {
  join?: 'and' | 'or'
  items: (DraftGroup | SjfTableFilter)[]
}

function inputValue(value: SjfQueryValue): string {
  // Keep strings like "16", "null" and empty strings distinct from other literals.
  if (typeof value === 'string' && value && value.trim() === value && !/["\r\n]/.test(value)
    && !['true', 'false', 'null'].includes(value) && !Number.isFinite(Number(value))) return value
  return JSON.stringify(value)
}

function draftRule(node: SjfQueryRule): SjfTableFilter {
  const { field, operator, value, upper } = node
  if (value !== null && typeof value === 'object') {
    return { field, operator, value: value.map(v => JSON.stringify(v)).join(', ') }
  }
  return { field, operator, value: inputValue(value), upper: upper === undefined ? undefined : inputValue(upper) }
}

export function queryDraft(condition: string, filters: SjfTableFilter[], columns: SjfTableLeaf[]) {
  const explicit = new Set<SjfQueryNode>()
  const group: DraftGroup = { items: [] }
  function append(target: DraftGroup, node: SjfQueryNode, join: 'and' | 'or') {
    // Only parentheses create a visible group. An implicit AND inside OR stays flat.
    if (explicit.has(node)) {
      const nested: DraftGroup = { join, items: [] }
      target.items.push(nested)
      target = nested
      join = 'and'
    }
    if (node.type === 'rule') target.items.push({ ...draftRule(node), join })
    else node.children.forEach((child, i) => append(target, child, i ? node.type : join))
  }
  if (condition.trim()) append(group, parseSjfQuery(condition, columns, explicit), 'and')
  return { group, headers: filters.map(filter => ({ ...filter, join: filter.join ?? 'and' })) }
}

function cleanFilter(filter: SjfTableFilter): SjfTableFilter {
  const { field, operator } = filter
  const value = filter.value.trim()
  if (!value) throw new SyntaxError('请填写查询值')
  if (operator !== 'between') return { field, operator, value }
  const upper = filter.upper?.trim()
  if (!upper) throw new SyntaxError('请填写范围上限')
  return { field, operator, value, upper }
}

function groupExpression(group: DraftGroup): string {
  if (!group.items.length) throw new SyntaxError('请在分组中添加查询，或删除空分组')
  return group.items.map((item, i) => {
    const prefix = i === 0 ? '' : (item.join === 'or' ? ' or ' : ' and ')
    const value = 'items' in item ? '(' + groupExpression(item) + ')' : stringifySjfRule(filterRule(cleanFilter(item), true))
    return prefix + value
  }).join('')
}

export function prepareQuery(draft: ReturnType<typeof queryDraft>, columns: SjfTableLeaf[]) {
  const condition = draft.group.items.length ? 'SJF-Query { ' + groupExpression(draft.group) + ' }' : ''
  const filters = draft.headers.map((item, i) => {
    const filter = cleanFilter(item)
    if ((i || condition) && item.join === 'or') filter.join = 'or'
    return filter
  })
  const combined = combineConditions(condition, filters, columns)
  // Validate limits and operator constraints on the entire outgoing condition.
  if (combined) parseSjfQuery(combined.text, columns)
  return { condition, filters, preview: combined ? stringifySjfQuery(combined.node, true) : '' }
}

export function combineConditions(text: string, filters: SjfTableFilter[], columns: SjfTableLeaf[]) {
  // The advanced section is one expression, followed by the individual header filters.
  const alternatives: SjfQueryNode[] = []
  let terms: SjfQueryNode[] = text.trim() ? [parseSjfQuery(text, columns)] : []
  function finishTerms() {
    if (terms.length) alternatives.push(terms.length === 1 ? terms[0] : { type: 'and', children: terms })
    terms = []
  }
  for (const filter of filters) {
    if (filter.join === 'or') finishTerms()
    terms.push(filterRule(filter))
  }
  finishTerms()
  if (!alternatives.length) return undefined
  const node: SjfQueryNode = alternatives.length === 1 ? alternatives[0] : { type: 'or', children: alternatives }
  return { node, text: stringifySjfQuery(node) }
}
