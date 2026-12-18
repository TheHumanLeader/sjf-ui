export type SjfThemeName = 'blue' | 'jade' | 'violet' | 'clay' | 'pink' | 'starry'

export const SJF_M3_COLOR_ROLES = [
  'primary',
  'on-primary',
  'primary-container',
  'on-primary-container',
  'secondary',
  'on-secondary',
  'secondary-container',
  'on-secondary-container',
  'tertiary',
  'on-tertiary',
  'tertiary-container',
  'on-tertiary-container',
  'error',
  'on-error',
  'error-container',
  'on-error-container',
  'surface',
  'surface-dim',
  'surface-bright',
  'surface-container-lowest',
  'surface-container-low',
  'surface-container',
  'surface-container-high',
  'surface-container-highest',
  'on-surface',
  'on-surface-variant',
  'outline',
  'outline-variant',
  'inverse-surface',
  'inverse-on-surface',
  'inverse-primary',
  'shadow',
  'scrim',
] as const

export type SjfM3ColorRole = (typeof SJF_M3_COLOR_ROLES)[number]

export interface SjfThemePreset {
  name: SjfThemeName
  label: string
  colorScheme: 'light' | 'dark'
  colors: Record<SjfM3ColorRole, string>
}

const neutral = {
  'on-primary': '#FFFFFF',
  secondary: '#51617A',
  'on-secondary': '#FFFFFF',
  'secondary-container': '#E4EAF4',
  'on-secondary-container': '#25354B',
  'on-tertiary': '#FFFFFF',
  'on-tertiary-container': '#183135',
  error: '#B42336',
  'on-error': '#FFFFFF',
  'error-container': '#FFE2E5',
  'on-error-container': '#650E1F',
  surface: '#F7F9FC',
  'surface-dim': '#DFE4EC',
  'surface-bright': '#FFFFFF',
  'surface-container-lowest': '#FFFFFF',
  'surface-container-low': '#F4F6FA',
  'surface-container': '#EDF1F7',
  'surface-container-high': '#E6EBF3',
  'surface-container-highest': '#DDE4EE',
  'on-surface': '#192337',
  'on-surface-variant': '#506079',
  outline: '#738198',
  'outline-variant': '#CFD8E5',
  'inverse-surface': '#212C40',
  'inverse-on-surface': '#EFF3FA',
  shadow: '#000000',
  scrim: '#000000',
}

function light(name: SjfThemeName, label: string, accents: Pick<SjfThemePreset['colors'],
  'primary' | 'primary-container' | 'on-primary-container' | 'inverse-primary' |
  'tertiary' | 'tertiary-container'
> & Partial<SjfThemePreset['colors']>): SjfThemePreset {
  return { name, label, colorScheme: 'light', colors: { ...neutral, ...accents } }
}

const blue = light('blue', '澄蓝', {
  primary: '#2558CA', 'primary-container': '#E2EBFF',
  'on-primary-container': '#153F99', 'inverse-primary': '#A9C5FF',
  tertiary: '#08726D', 'tertiary-container': '#CDF3EC',
})
const jade = light('jade', '松青', {
  primary: '#006D5B', 'primary-container': '#D3F2E9',
  'on-primary-container': '#064B40', 'inverse-primary': '#86DDC5',
  tertiary: '#396697', 'tertiary-container': '#DBEAFE',
  surface: '#F6FAF9', 'surface-container-low': '#F1F7F5',
  'surface-container-high': '#DEEBE6', 'surface-container-highest': '#D5E4DE',
  'surface-dim': '#D6E3DD', secondary: '#47635A', 'secondary-container': '#DDEDE6',
  'surface-container': '#E8F1EE', 'outline-variant': '#CADDD6',
  'on-surface': '#172E2A', 'on-surface-variant': '#49625C',
})
const violet = light('violet', '紫藤', {
  primary: '#6741BD', 'primary-container': '#EDE6FF',
  'on-primary-container': '#43238E', 'inverse-primary': '#CEB9FF',
  tertiary: '#336A90', 'tertiary-container': '#D9EFFB',
  surface: '#F9F9FD', 'surface-container-low': '#F6F5FC',
  'surface-container-high': '#E9E7F3', 'surface-container-highest': '#E2DFEF',
  'surface-dim': '#E1DFE9', secondary: '#5D5876', 'secondary-container': '#E7E4F5',
  'surface-container': '#EFEDF8', 'outline-variant': '#DAD6E8',
  'on-surface': '#252238', 'on-surface-variant': '#56516D',
})
const clay = light('clay', '陶橙', {
  primary: '#AF4719', 'primary-container': '#FFE7D9',
  'on-primary-container': '#7C2C09', 'inverse-primary': '#FFBD98',
  tertiary: '#446642', 'tertiary-container': '#DEF1D9',
  surface: '#FAF9F6', 'surface-container-low': '#F7F5F0',
  'surface-container-high': '#EBE7DF', 'surface-container-highest': '#E5E1D8',
  'surface-dim': '#E5DFD4', secondary: '#695948', 'secondary-container': '#F1E7DA',
  'surface-container': '#F0EEE7', 'outline-variant': '#DED8CD',
  'on-surface': '#302820', 'on-surface-variant': '#625648',
})
const pink = light('pink', '蔷薇', {
  primary: '#A63D68', 'primary-container': '#FBE5EE',
  'on-primary-container': '#772344', 'inverse-primary': '#FFB0C9',
  tertiary: '#745584', 'tertiary-container': '#F1E5F8',
  surface: '#FAF9FB', 'surface-container-low': '#F7F5F7',
  'surface-container-high': '#EBE6EB', 'surface-container-highest': '#E4DFE4',
  'surface-dim': '#E6DFE5', secondary: '#695461', 'secondary-container': '#F0E5EB',
  'surface-container': '#F1EDF1', 'outline-variant': '#DDD6DF',
  'on-surface': '#302733', 'on-surface-variant': '#645363',
})

const starry: SjfThemePreset = {
  name: 'starry',
  label: '星空',
  colorScheme: 'dark',
  colors: {
    primary: '#AEC6FF',
    'on-primary': '#17315F',
    'primary-container': '#304979',
    'on-primary-container': '#DAE2FF',
    secondary: '#C4C6DD',
    'on-secondary': '#2D3042',
    'secondary-container': '#44475A',
    'on-secondary-container': '#E0E2F9',
    tertiary: '#7DDCE7',
    'on-tertiary': '#00363C',
    'tertiary-container': '#00505A',
    'on-tertiary-container': '#A2EEF5',
    error: '#FFB4AB',
    'on-error': '#690005',
    'error-container': '#93000A',
    'on-error-container': '#FFDAD6',
    surface: '#0B1020',
    'surface-dim': '#0B1020',
    'surface-bright': '#31394D',
    'surface-container-lowest': '#070B16',
    'surface-container-low': '#101629',
    'surface-container': '#151C31',
    'surface-container-high': '#1B233A',
    'surface-container-highest': '#252E46',
    'on-surface': '#E3E7F4',
    'on-surface-variant': '#C5C9DA',
    outline: '#8E92A5',
    'outline-variant': '#44495D',
    'inverse-surface': '#E3E7F4',
    'inverse-on-surface': '#2A3042',
    'inverse-primary': '#3D5F96',
    shadow: '#000000',
    scrim: '#000000',
  },
}

export const SJF_THEME_PRESETS: Record<SjfThemeName, SjfThemePreset> = {
  blue, jade, violet, clay, pink, starry,
}

export const SJF_DEFAULT_THEME: SjfThemeName = 'blue'
export const SJF_THEME_STORAGE_KEY = 'sjf-ui-theme'

export function getSjfContrastText(
  background: string,
  dark = '#000000',
  light = '#FFFFFF',
): string {
  return getSjfContrastRatio(background, dark) >= getSjfContrastRatio(background, light)
    ? dark
    : light
}

export function getSjfContrastRatio(a: string, b: string): number {
  const l1 = getRelativeLuminance(a)
  const l2 = getRelativeLuminance(b)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

export function getSjfThemeRoleColor(name: SjfThemeName, role: SjfM3ColorRole): string {
  return SJF_THEME_PRESETS[name].colors[role]
}

export function getSjfAutoTextForRole(name: SjfThemeName, role: SjfM3ColorRole): string {
  return getSjfContrastText(getSjfThemeRoleColor(name, role))
}

export function applySjfTheme(name: SjfThemeName, root: HTMLElement = document.documentElement): void {
  const theme = SJF_THEME_PRESETS[name]
  root.dataset.sjfTheme = theme.name
  root.style.colorScheme = theme.colorScheme

  for (const [role, value] of Object.entries(theme.colors) as [SjfM3ColorRole, string][]) {
    root.style.setProperty(`--md-sys-color-${role}`, value)
    root.style.setProperty(`--sjf-auto-on-${role}`, getSjfContrastText(value))
  }
}

export function readStoredSjfTheme(): SjfThemeName {
  if (typeof localStorage === 'undefined') return SJF_DEFAULT_THEME
  const value = localStorage.getItem(SJF_THEME_STORAGE_KEY)
  return value && Object.hasOwn(SJF_THEME_PRESETS, value) ? value as SjfThemeName : SJF_DEFAULT_THEME
}

export function setSjfTheme(name: SjfThemeName): void {
  applySjfTheme(name)
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(SJF_THEME_STORAGE_KEY, name)
  }
}

function getRelativeLuminance(color: string): number {
  const [r, g, b] = parseHexColor(color).map((value) => {
    const channel = value / 255
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4
  })

  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function parseHexColor(color: string): [number, number, number] {
  const value = color.trim().replace(/^#/, '')
  const normalized = value.length === 3
    ? value.split('').map((char) => char + char).join('')
    : value

  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    throw new Error(`[SJF-UI] contrast color must be #RGB or #RRGGBB, got "${color}".`)
  }

  return [
    Number.parseInt(normalized.slice(0, 2), 16),
    Number.parseInt(normalized.slice(2, 4), 16),
    Number.parseInt(normalized.slice(4, 6), 16),
  ]
}
