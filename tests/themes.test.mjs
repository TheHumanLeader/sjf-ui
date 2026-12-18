import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  SJF_DEFAULT_THEME, SJF_M3_COLOR_ROLES, SJF_THEME_PRESETS, SJF_THEME_STORAGE_KEY,
  applySjfTheme, getSjfContrastRatio, getSjfContrastText, readStoredSjfTheme,
} from '../src/core/theme/index.ts'

test('CSS-only usage matches the default blue theme', () => {
  const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8')
  const vars = new Map(Array.from(css.matchAll(/(--[\w-]+): (#[0-9a-f]+);/gi),
    ([, key, value]) => [key, value.toUpperCase()]))
  assert.equal(SJF_DEFAULT_THEME, 'blue')
  const { colors } = SJF_THEME_PRESETS[SJF_DEFAULT_THEME]
  for (const role of SJF_M3_COLOR_ROLES) {
    assert.equal(vars.get('--md-sys-color-' + role), colors[role], role)
    const auto = vars.get('--sjf-auto-on-' + role)
    if (auto) assert.equal(auto, getSjfContrastText(colors[role]), role)
  }
})

test('all presets replace every color role and keep legible text pairs', () => {
  const vars = new Map()
  const root = { dataset: {}, style: { setProperty: (k, v) => vars.set(k, v) } }
  for (const [name, preset] of Object.entries(SJF_THEME_PRESETS)) {
    applySjfTheme(name, root)
    assert.equal(root.dataset.sjfTheme, name)
    assert.equal(root.style.colorScheme, preset.colorScheme)
    for (const role of SJF_M3_COLOR_ROLES) {
      const color = preset.colors[role]
      assert.equal(vars.get('--md-sys-color-' + role), color)
      assert.equal(vars.get('--sjf-auto-on-' + role), getSjfContrastText(color))
      if (preset.colors['on-' + role]) {
        assert.ok(getSjfContrastRatio(color, preset.colors['on-' + role]) >= 4.5, name + ' ' + role)
      }
    }
    assert.ok(getSjfContrastRatio(preset.colors.primary, preset.colors.surface) >= 4.5, name)
  }
})

test('stored themes survive reload and unknown names fall back to the default', t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  })
  let stored = null
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => key === SJF_THEME_STORAGE_KEY ? stored : null,
  } })
  for (stored of [null, 'unknown', '__proto__', 'constructor']) {
    assert.equal(readStoredSjfTheme(), SJF_DEFAULT_THEME)
  }
  for (stored of Object.keys(SJF_THEME_PRESETS)) assert.equal(readStoredSjfTheme(), stored)
})
