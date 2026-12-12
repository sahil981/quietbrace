export const THEME_STORAGE_KEY = 'devkit.theme.v2'
export const DEFAULT_PRESET_ID = 'teal-coral'

export const DENSITY_MODES = {
  normal: { label: 'Normal', lineHeight: '25px', fontSize: '0.8rem' },
  compact: { label: 'Compact', lineHeight: '20px', fontSize: '0.76rem' },
  tight: { label: 'Tight', lineHeight: '16px', fontSize: '0.72rem' },
}

export const PALETTE_PRESETS = [
  { id: 'teal-coral', name: 'Teal & Coral', light: { bgCanvas: '#f8f5f2', bgSurface: '#fffffe', primary: '#078080', secondary: '#f45d48' }, dark: { bgCanvas: '#131516', bgSurface: '#1c1f21', primary: '#14b8a6', secondary: '#fb7185' } },
  { id: 'cobalt-violet', name: 'Cobalt & Violet', light: { bgCanvas: '#f4f6fb', bgSurface: '#ffffff', primary: '#2563eb', secondary: '#7c3aed' }, dark: { bgCanvas: '#0f172a', bgSurface: '#1e293b', primary: '#3b82f6', secondary: '#a78bfa' } },
  { id: 'emerald-amber', name: 'Emerald & Amber', light: { bgCanvas: '#f3f7f5', bgSurface: '#ffffff', primary: '#059669', secondary: '#d97706' }, dark: { bgCanvas: '#0f1715', bgSurface: '#182320', primary: '#10b981', secondary: '#f59e0b' } },
  { id: 'slate-rose', name: 'Slate & Rose', light: { bgCanvas: '#f8fafc', bgSurface: '#ffffff', primary: '#1e293b', secondary: '#e11d48' }, dark: { bgCanvas: '#111214', bgSurface: '#1b1d21', primary: '#e2e8f0', secondary: '#fb7185' } },
  { id: 'ocean-sky', name: 'Ocean & Sky', light: { bgCanvas: '#f2f7fa', bgSurface: '#ffffff', primary: '#0369a1', secondary: '#0ea5e9' }, dark: { bgCanvas: '#0c1620', bgSurface: '#142230', primary: '#38bdf8', secondary: '#7dd3fc' } },
  { id: 'indigo-cyan', name: 'Indigo & Cyan', light: { bgCanvas: '#f5f6fc', bgSurface: '#ffffff', primary: '#4338ca', secondary: '#06b6d4' }, dark: { bgCanvas: '#111324', bgSurface: '#1b1e36', primary: '#818cf8', secondary: '#22d3ee' } },
  { id: 'crimson-gold', name: 'Crimson & Gold', light: { bgCanvas: '#fbf6f5', bgSurface: '#ffffff', primary: '#be123c', secondary: '#ca8a04' }, dark: { bgCanvas: '#1a1114', bgSurface: '#26191e', primary: '#f43f5e', secondary: '#facc15' } },
  { id: 'forest-sage', name: 'Forest & Sage', light: { bgCanvas: '#f4f7f4', bgSurface: '#ffffff', primary: '#166534', secondary: '#65a30d' }, dark: { bgCanvas: '#101812', bgSurface: '#18241b', primary: '#4ade80', secondary: '#a3e635' } },
  { id: 'terracotta-olive', name: 'Terracotta & Olive', light: { bgCanvas: '#f9f5f0', bgSurface: '#fffffe', primary: '#c2410c', secondary: '#4d7c0f' }, dark: { bgCanvas: '#1a1412', bgSurface: '#261e1a', primary: '#fb923c', secondary: '#a3e635' } },
  { id: 'plum-blush', name: 'Plum & Blush', light: { bgCanvas: '#faf5f9', bgSurface: '#ffffff', primary: '#7e22ce', secondary: '#ec4899' }, dark: { bgCanvas: '#18111e', bgSurface: '#23192b', primary: '#c084fc', secondary: '#f472b6' } },
  { id: 'nordic-frost', name: 'Nordic Frost', light: { bgCanvas: '#f1f5f8', bgSurface: '#ffffff', primary: '#3b6e8c', secondary: '#bf616a' }, dark: { bgCanvas: '#2e3440', bgSurface: '#3b4252', primary: '#88c0d0', secondary: '#bf616a' } },
  { id: 'espresso-crema', name: 'Espresso & Crema', light: { bgCanvas: '#f7f3ee', bgSurface: '#fffdf9', primary: '#6f4e37', secondary: '#d97706' }, dark: { bgCanvas: '#171311', bgSurface: '#221c19', primary: '#d6a57c', secondary: '#f59e0b' } },
  { id: 'mint-graphite', name: 'Mint & Graphite', light: { bgCanvas: '#f4f8f7', bgSurface: '#ffffff', primary: '#0d9488', secondary: '#475569' }, dark: { bgCanvas: '#111616', bgSurface: '#1a2222', primary: '#2dd4bf', secondary: '#94a3b8' } },
  { id: 'sunset-peach', name: 'Sunset & Peach', light: { bgCanvas: '#fdf6f2', bgSurface: '#ffffff', primary: '#ea580c', secondary: '#db2777' }, dark: { bgCanvas: '#1c1210', bgSurface: '#291b18', primary: '#fb923c', secondary: '#f472b6' } },
  { id: 'royal-navy', name: 'Royal Navy', light: { bgCanvas: '#f3f5fa', bgSurface: '#ffffff', primary: '#1d4ed8', secondary: '#dc2626' }, dark: { bgCanvas: '#0b1222', bgSurface: '#152038', primary: '#60a5fa', secondary: '#f87171' } },
  { id: 'jade-citrus', name: 'Jade & Citrus', light: { bgCanvas: '#f3f8f6', bgSurface: '#ffffff', primary: '#047857', secondary: '#eab308' }, dark: { bgCanvas: '#0d1916', bgSurface: '#152722', primary: '#34d399', secondary: '#fde047' } },
  { id: 'lavender-slate', name: 'Lavender & Slate', light: { bgCanvas: '#f6f5fb', bgSurface: '#ffffff', primary: '#6d28d9', secondary: '#0284c7' }, dark: { bgCanvas: '#141320', bgSurface: '#1e1c30', primary: '#a78bfa', secondary: '#38bdf8' } },
  { id: 'ruby-slate', name: 'Ruby & Slate', light: { bgCanvas: '#faf5f6', bgSurface: '#ffffff', primary: '#b91c1c', secondary: '#334155' }, dark: { bgCanvas: '#191214', bgSurface: '#251a1d', primary: '#f87171', secondary: '#94a3b8' } },
  { id: 'copper-pine', name: 'Copper & Pine', light: { bgCanvas: '#f7f5f2', bgSurface: '#fffffe', primary: '#b45309', secondary: '#15803d' }, dark: { bgCanvas: '#171411', bgSurface: '#231e19', primary: '#fbbf24', secondary: '#4ade80' } },
  { id: 'sky-coral', name: 'Sky & Coral', light: { bgCanvas: '#f4f8fb', bgSurface: '#ffffff', primary: '#0284c7', secondary: '#f43f5e' }, dark: { bgCanvas: '#0e1720', bgSurface: '#162432', primary: '#38bdf8', secondary: '#fb7185' } },
  { id: 'botanical-linen', name: 'Botanical Linen', light: { bgCanvas: '#f6f6f1', bgSurface: '#fffffd', primary: '#3f6212', secondary: '#b45309' }, dark: { bgCanvas: '#141611', bgSurface: '#1f2219', primary: '#84cc16', secondary: '#f59e0b' } },
  { id: 'berry-indigo', name: 'Berry & Indigo', light: { bgCanvas: '#faf5f8', bgSurface: '#ffffff', primary: '#be185d', secondary: '#4f46e5' }, dark: { bgCanvas: '#1a1118', bgSurface: '#271924', primary: '#f472b6', secondary: '#818cf8' } },
  { id: 'sand-lagoon', name: 'Sand & Lagoon', light: { bgCanvas: '#f9f6f0', bgSurface: '#ffffff', primary: '#0e7490', secondary: '#d97706' }, dark: { bgCanvas: '#161512', bgSurface: '#211f1b', primary: '#22d3ee', secondary: '#fbbf24' } },
  { id: 'charcoal-mint', name: 'Charcoal & Mint', light: { bgCanvas: '#f6f7f8', bgSurface: '#ffffff', primary: '#27272a', secondary: '#10b981' }, dark: { bgCanvas: '#121316', bgSurface: '#1c1e22', primary: '#f4f4f5', secondary: '#34d399' } },
  { id: 'orchid-teal', name: 'Orchid & Teal', light: { bgCanvas: '#f8f5fa', bgSurface: '#ffffff', primary: '#9333ea', secondary: '#0d9488' }, dark: { bgCanvas: '#17111e', bgSurface: '#231a2e', primary: '#c084fc', secondary: '#2dd4bf' } },
  { id: 'vermilion-ink', name: 'Vermilion & Ink', light: { bgCanvas: '#faf6f5', bgSurface: '#ffffff', primary: '#dc2626', secondary: '#0f172a' }, dark: { bgCanvas: '#171212', bgSurface: '#241b1b', primary: '#f87171', secondary: '#cbd5e1' } },
  { id: 'marine-amber', name: 'Marine & Amber', light: { bgCanvas: '#f3f7fa', bgSurface: '#ffffff', primary: '#1e40af', secondary: '#d97706' }, dark: { bgCanvas: '#0d1424', bgSurface: '#162038', primary: '#60a5fa', secondary: '#fbbf24' } },
  { id: 'matcha-stone', name: 'Matcha & Stone', light: { bgCanvas: '#f6f7f3', bgSurface: '#ffffff', primary: '#4d7c0f', secondary: '#57534e' }, dark: { bgCanvas: '#141712', bgSurface: '#1f231b', primary: '#a3e635', secondary: '#a8a29e' } },
  { id: 'magenta-cyan', name: 'Magenta & Cyan', light: { bgCanvas: '#faf5f9', bgSurface: '#ffffff', primary: '#a21caf', secondary: '#0891b2' }, dark: { bgCanvas: '#19111d', bgSurface: '#261a2c', primary: '#e879f9', secondary: '#22d3ee' } },
  { id: 'ochre-teal', name: 'Ochre & Teal', light: { bgCanvas: '#faf6ef', bgSurface: '#fffffe', primary: '#b45309', secondary: '#078080' }, dark: { bgCanvas: '#18140f', bgSurface: '#241e16', primary: '#f59e0b', secondary: '#2dd4bf' } },
  { id: 'steel-blue', name: 'Steel Blue', light: { bgCanvas: '#f4f6f9', bgSurface: '#ffffff', primary: '#334155', secondary: '#2563eb' }, dark: { bgCanvas: '#11151c', bgSurface: '#1a202b', primary: '#cbd5e1', secondary: '#60a5fa' } },
  { id: 'rosewood-cream', name: 'Rosewood & Cream', light: { bgCanvas: '#f9f4f3', bgSurface: '#fffffe', primary: '#9f1239', secondary: '#0d9488' }, dark: { bgCanvas: '#1a1114', bgSurface: '#26191e', primary: '#fb7185', secondary: '#2dd4bf' } },
  { id: 'alpine-meadow', name: 'Alpine Meadow', light: { bgCanvas: '#f3f7f4', bgSurface: '#ffffff', primary: '#15803d', secondary: '#0284c7' }, dark: { bgCanvas: '#0f1713', bgSurface: '#17241e', primary: '#4ade80', secondary: '#38bdf8' } },
  { id: 'amethyst-gold', name: 'Amethyst & Gold', light: { bgCanvas: '#f7f5fb', bgSurface: '#ffffff', primary: '#6b21a8', secondary: '#ca8a04' }, dark: { bgCanvas: '#15111e', bgSurface: '#211a2e', primary: '#c084fc', secondary: '#facc15' } },
  { id: 'pacific-drift', name: 'Pacific Drift', light: { bgCanvas: '#f3f8f9', bgSurface: '#ffffff', primary: '#0f766e', secondary: '#2563eb' }, dark: { bgCanvas: '#0d1719', bgSurface: '#152528', primary: '#2dd4bf', secondary: '#60a5fa' } },
  { id: 'cinnabar-moss', name: 'Cinnabar & Moss', light: { bgCanvas: '#faf5f2', bgSurface: '#ffffff', primary: '#c2410c', secondary: '#15803d' }, dark: { bgCanvas: '#1a1310', bgSurface: '#271c17', primary: '#fb923c', secondary: '#4ade80' } },
  { id: 'periwinkle-ink', name: 'Periwinkle & Ink', light: { bgCanvas: '#f5f6fc', bgSurface: '#ffffff', primary: '#4f46e5', secondary: '#e11d48' }, dark: { bgCanvas: '#111222', bgSurface: '#1b1d34', primary: '#818cf8', secondary: '#fb7185' } },
  { id: 'ivory-bronze', name: 'Ivory & Bronze', light: { bgCanvas: '#f8f5ef', bgSurface: '#fffffe', primary: '#92400e', secondary: '#0e7490' }, dark: { bgCanvas: '#171410', bgSurface: '#231e18', primary: '#f59e0b', secondary: '#22d3ee' } },
  { id: 'cerulean-lime', name: 'Cerulean & Lime', light: { bgCanvas: '#f2f7fa', bgSurface: '#ffffff', primary: '#0369a1', secondary: '#65a30d' }, dark: { bgCanvas: '#0c161e', bgSurface: '#14232e', primary: '#38bdf8', secondary: '#a3e635' } },
  { id: 'burgundy-slate', name: 'Burgundy & Slate', light: { bgCanvas: '#f9f4f6', bgSurface: '#ffffff', primary: '#881337', secondary: '#475569' }, dark: { bgCanvas: '#181014', bgSurface: '#24181e', primary: '#fb7185', secondary: '#94a3b8' } },
  { id: 'glacier-teal', name: 'Glacier & Teal', light: { bgCanvas: '#f2f8f8', bgSurface: '#ffffff', primary: '#0e7490', secondary: '#059669' }, dark: { bgCanvas: '#0c181a', bgSurface: '#142629', primary: '#22d3ee', secondary: '#34d399' } },
  { id: 'saffron-indigo', name: 'Saffron & Indigo', light: { bgCanvas: '#faf7f0', bgSurface: '#ffffff', primary: '#d97706', secondary: '#3730a3' }, dark: { bgCanvas: '#18150f', bgSurface: '#241f16', primary: '#fbbf24', secondary: '#818cf8' } },
  { id: 'pebble-coral', name: 'Pebble & Coral', light: { bgCanvas: '#f6f5f4', bgSurface: '#ffffff', primary: '#52525b', secondary: '#f45d48' }, dark: { bgCanvas: '#151517', bgSurface: '#202024', primary: '#d4d4d8', secondary: '#fb7185' } },
  { id: 'fig-sage', name: 'Fig & Sage', light: { bgCanvas: '#f8f5f8', bgSurface: '#ffffff', primary: '#6d28d9', secondary: '#059669' }, dark: { bgCanvas: '#15111a', bgSurface: '#211a29', primary: '#a78bfa', secondary: '#34d399' } },
  { id: 'marigold-navy', name: 'Marigold & Navy', light: { bgCanvas: '#faf7f2', bgSurface: '#ffffff', primary: '#b45309', secondary: '#1d4ed8' }, dark: { bgCanvas: '#181510', bgSurface: '#241f17', primary: '#fbbf24', secondary: '#60a5fa' } },
  { id: 'clover-plum', name: 'Clover & Plum', light: { bgCanvas: '#f4f8f5', bgSurface: '#ffffff', primary: '#16a34a', secondary: '#9333ea' }, dark: { bgCanvas: '#0f1712', bgSurface: '#17241c', primary: '#4ade80', secondary: '#c084fc' } },
  { id: 'denim-rust', name: 'Denim & Rust', light: { bgCanvas: '#f4f6f9', bgSurface: '#ffffff', primary: '#1e3a8a', secondary: '#c2410c' }, dark: { bgCanvas: '#0e1320', bgSurface: '#172033', primary: '#60a5fa', secondary: '#fb923c' } },
  { id: 'melon-jade', name: 'Melon & Jade', light: { bgCanvas: '#fbf5f3', bgSurface: '#ffffff', primary: '#e11d48', secondary: '#0d9488' }, dark: { bgCanvas: '#1a1114', bgSurface: '#26191d', primary: '#fb7185', secondary: '#2dd4bf' } },
  { id: 'obsidian-gold', name: 'Obsidian & Gold', light: { bgCanvas: '#f7f6f3', bgSurface: '#ffffff', primary: '#18181b', secondary: '#ca8a04' }, dark: { bgCanvas: '#111113', bgSurface: '#1b1b1f', primary: '#f4f4f5', secondary: '#facc15' } },
  { id: 'aqua-berry', name: 'Aqua & Berry', light: { bgCanvas: '#f2f9f8', bgSurface: '#ffffff', primary: '#0891b2', secondary: '#be185d' }, dark: { bgCanvas: '#0d181b', bgSurface: '#14262b', primary: '#22d3ee', secondary: '#f472b6' } },
]

function parseRgb(hex) {
  const clean = hex.slice(1)
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  }
}

function getRelativeLuminance(hex) {
  const { r, g, b } = parseRgb(hex)
  const toLinear = (c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
}

function getContrastRatio(hexA, hexB) {
  const lumA = getRelativeLuminance(hexA)
  const lumB = getRelativeLuminance(hexB)
  const lighter = Math.max(lumA, lumB)
  const darker = Math.min(lumA, lumB)
  return (lighter + 0.05) / (darker + 0.05)
}

function pickBestTextColor(bgHex) {
  const lightText = '#fffffe'
  const darkText = '#232323'
  return getContrastRatio(bgHex, darkText) >= getContrastRatio(bgHex, lightText)
    ? darkText
    : lightText
}

function isLightColor(hex) {
  return pickBestTextColor(hex) === '#232323'
}

function ensureReadableOnSurface(colorHex, surfaceHex, minRatio = 4.5) {
  if (getContrastRatio(colorHex, surfaceHex) >= minRatio) {
    return colorHex
  }
  const target = isLightColor(surfaceHex) ? '#111827' : '#ffffff'
  let candidate = colorHex
  for (let step = 1; step <= 10; step += 1) {
    candidate = mixHex(colorHex, target, step * 0.08)
    if (getContrastRatio(candidate, surfaceHex) >= minRatio) {
      return candidate
    }
  }
  return candidate
}

function hexToRgba(hex, alpha) {
  const { r, g, b } = parseRgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function mixHex(hexA, hexB, weightB) {
  const a = parseRgb(hexA)
  const b = parseRgb(hexB)
  const mix = (x, y) => Math.round(x * (1 - weightB) + y * weightB)
  const toHex = (n) => n.toString(16).padStart(2, '0')
  return `#${toHex(mix(a.r, b.r))}${toHex(mix(a.g, b.g))}${toHex(mix(a.b, b.b))}`
}

export function getPresetById(id) {
  return PALETTE_PRESETS.find((p) => p.id === id) || PALETTE_PRESETS[0]
}

/**
 * Loads persisted theme mode and selected palette preset ID from localStorage.
 */
export function loadThemeState() {
  const fallback = { mode: 'light', presetId: DEFAULT_PRESET_ID, density: 'normal' }
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    const mode = parsed?.mode === 'dark' ? 'dark' : 'light'
    const exists = PALETTE_PRESETS.some((p) => p.id === parsed?.presetId)
    const density = Object.hasOwn(DENSITY_MODES, parsed?.density)
      ? parsed.density
      : 'normal'
    return {
      mode,
      presetId: exists ? parsed.presetId : DEFAULT_PRESET_ID,
      density,
    }
  } catch {
    return fallback
  }
}

export function saveThemeState(state) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage quota or restricted context errors.
  }
}

/**
 * Applies the selected predefined palette and light/dark mode to `:root` CSS variables.
 */
export function applyThemeToRoot(state) {
  const root = document.documentElement
  const preset = getPresetById(state.presetId)
  const palette = preset[state.mode] || preset.light
  const densitySpec = DENSITY_MODES[state.density] || DENSITY_MODES.normal
  const surfaceIsLight = isLightColor(palette.bgSurface)
  const buttonText = pickBestTextColor(palette.primary)
  const readablePrimary = ensureReadableOnSurface(palette.primary, palette.bgSurface)
  const readableSecondary = ensureReadableOnSurface(palette.secondary, palette.bgSurface)
  const readableChanged = ensureReadableOnSurface(
    surfaceIsLight ? '#b45309' : '#fbbf24',
    palette.bgSurface,
  )
  const readableJsKeyword = ensureReadableOnSurface(
    surfaceIsLight ? '#9333ea' : '#c792ea',
    palette.bgSurface,
  )
  const readableJsFunction = ensureReadableOnSurface(
    surfaceIsLight ? '#1d4ed8' : '#82aaff',
    palette.bgSurface,
  )
  const readableJsClass = ensureReadableOnSurface(
    surfaceIsLight ? '#b45309' : '#ffcb6b',
    palette.bgSurface,
  )
  const readableJsBuiltin = ensureReadableOnSurface(
    surfaceIsLight ? '#0f766e' : '#4ec9b0',
    palette.bgSurface,
  )

  root.setAttribute('data-theme', state.mode)

  const vars = {
    '--bg-canvas': palette.bgCanvas,
    '--bg-surface': palette.bgSurface,
    '--bg-subtle': mixHex(palette.bgSurface, palette.bgCanvas, 0.72),
    '--bg-muted': surfaceIsLight
      ? mixHex(palette.bgSurface, '#111827', 0.06)
      : mixHex(palette.bgSurface, '#ffffff', 0.08),

    '--text-primary': surfaceIsLight ? '#232323' : '#f3f4f6',
    '--text-secondary': surfaceIsLight ? '#374151' : '#cbd5e1',
    '--text-muted': surfaceIsLight ? '#5f6363' : '#94a3b8',

    '--border-hairline': surfaceIsLight
      ? mixHex(palette.bgSurface, '#111827', 0.12)
      : mixHex(palette.bgSurface, '#ffffff', 0.14),
    '--border-strong': surfaceIsLight
      ? mixHex(palette.bgSurface, '#111827', 0.24)
      : mixHex(palette.bgSurface, '#ffffff', 0.25),

    '--btn-bg': palette.primary,
    '--btn-text': buttonText,

    '--highlight': palette.primary,
    '--highlight-soft': hexToRgba(palette.primary, surfaceIsLight ? 0.11 : 0.18),
    '--secondary': palette.secondary,
    '--secondary-soft': hexToRgba(palette.secondary, surfaceIsLight ? 0.12 : 0.18),

    '--added-bg': hexToRgba(palette.primary, surfaceIsLight ? 0.1 : 0.16),
    '--added-text': readablePrimary,

    '--removed-bg': hexToRgba(palette.secondary, surfaceIsLight ? 0.11 : 0.16),
    '--removed-text': readableSecondary,

    '--changed-bg': surfaceIsLight
      ? 'rgba(217, 119, 6, 0.11)'
      : 'rgba(245, 158, 11, 0.16)',
    '--changed-text': readableChanged,

    '--tok-key': surfaceIsLight ? '#232323' : '#e2e8f0',
    '--tok-string': readablePrimary,
    '--tok-number': readableSecondary,
    '--tok-boolean': readableChanged,
    '--tok-null': surfaceIsLight ? '#5f6363' : '#94a3b8',
    '--tok-punct': surfaceIsLight ? '#6e7272' : '#94a3b8',

    '--bracket-0': surfaceIsLight ? '#b45309' : '#ffd700',
    '--bracket-1': surfaceIsLight ? '#9333ea' : '#da70d6',
    '--bracket-2': surfaceIsLight ? '#0284c7' : '#38bdf8',
    '--bracket-3': surfaceIsLight ? '#059669' : '#34d399',
    '--indent-guide': surfaceIsLight
      ? 'rgba(35, 35, 35, 0.12)'
      : 'rgba(255, 255, 255, 0.12)',

    '--js-keyword': readableJsKeyword,
    '--js-function': readableJsFunction,
    '--js-class': readableJsClass,
    '--js-builtin': readableJsBuiltin,
    '--js-comment': surfaceIsLight ? '#6b7280' : '#7f8c98',

    '--code-line-height': densitySpec.lineHeight,
    '--code-font-size': densitySpec.fontSize,
  }

  for (const [prop, value] of Object.entries(vars)) {
    root.style.setProperty(prop, value)
  }

  updateMascotFavicon({
    surface: palette.bgSurface,
    stroke: vars['--text-primary'],
    primary: palette.primary,
    secondary: palette.secondary,
  })
}

function updateMascotFavicon({ surface, stroke, primary, secondary }) {
  if (typeof document.querySelector !== 'function') return
  const link = document.querySelector("link[rel='icon']")
  if (!link) return

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><style>.e{transform-origin:32px 29px;animation:b 4s ease-in-out infinite}@keyframes b{0%,92%,100%{transform:scaleY(1)}96%{transform:scaleY(.12)}}</style><path d="M12 16C7 16 6 20 6 25v3c0 2-2 4-4 4 2 0 4 2 4 4v3c0 5 1 9 6 9" stroke="${primary}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M52 16c5 0 6 4 6 9v3c0 2 2 4 4 4-2 0-4 2-4 4v3c0 5-1 9-6 9" stroke="${secondary}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="14" y="12" width="36" height="40" rx="11" fill="${surface}" stroke="${stroke}" stroke-width="3.5"/><g class="e"><circle cx="25" cy="29" r="3" fill="${stroke}"/><circle cx="39" cy="29" r="3" fill="${stroke}"/></g><path d="M25 39c3 4 11 4 14 0" stroke="${primary}" stroke-width="3.2" stroke-linecap="round"/></svg>`

  link.setAttribute('href', `data:image/svg+xml,${encodeURIComponent(svg)}`)
}
