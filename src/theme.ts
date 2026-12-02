import { alpha, createTheme, type Theme } from '@mui/material/styles'
import {
  Hct,
  MaterialDynamicColors,
  SchemeTonalSpot,
  argbFromHex,
  hexFromArgb,
} from '@material/material-color-utilities'

export type ThemeMode = 'light' | 'dark'

export const DEFAULT_SEED = '#6750A4'

/** 常用种子色（Material Theme Builder 预设） */
export const SEED_PRESETS: { name: string; hex: string }[] = [
  { name: '紫罗兰', hex: '#6750A4' },
  { name: '海蓝', hex: '#0B57D0' },
  { name: '青碧', hex: '#006A6A' },
  { name: '森林', hex: '#386A20' },
  { name: '琥珀', hex: '#8B5000' },
  { name: '玫红', hex: '#984061' },
  { name: '靛青', hex: '#4355B9' },
  { name: '石墨', hex: '#5C5F62' },
]

interface Scheme {
  primary: string
  onPrimary: string
  primaryContainer: string
  onPrimaryContainer: string
  secondary: string
  onSecondary: string
  secondaryContainer: string
  onSecondaryContainer: string
  tertiary: string
  onTertiary: string
  tertiaryContainer: string
  onTertiaryContainer: string
  error: string
  onError: string
  errorContainer: string
  onErrorContainer: string
  surface: string
  onSurface: string
  surfaceVariant: string
  onSurfaceVariant: string
  surfaceDim: string
  surfaceBright: string
  surfaceContainerLowest: string
  surfaceContainerLow: string
  surfaceContainer: string
  surfaceContainerHigh: string
  surfaceContainerHighest: string
  outline: string
  outlineVariant: string
  inverseSurface: string
  inverseOnSurface: string
  inversePrimary: string
}

const mdc = new MaterialDynamicColors()
const cache = new Map<string, Scheme>()

export function normalizeSeed(seed: string): string {
  const s = (seed || '').trim()
  if (/^#[0-9a-f]{6}$/i.test(s)) return s.toLowerCase()
  if (/^#[0-9a-f]{3}$/i.test(s)) return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`.toLowerCase()
  return DEFAULT_SEED
}

/** 由种子色生成完整的 MD3 色板（Material You 动态取色） */
export function schemeFromSeed(seed: string, mode: ThemeMode, contrast = 0): Scheme {
  const key = `${normalizeSeed(seed)}-${mode}-${contrast}`
  const hit = cache.get(key)
  if (hit) return hit

  let s: Scheme
  try {
    const dynamic = new SchemeTonalSpot(Hct.fromInt(argbFromHex(normalizeSeed(seed))), mode === 'dark', contrast)
    const h = (c: { getArgb: (scheme: any) => number }) => hexFromArgb(c.getArgb(dynamic))
    s = {
      primary: h(mdc.primary()),
      onPrimary: h(mdc.onPrimary()),
      primaryContainer: h(mdc.primaryContainer()),
      onPrimaryContainer: h(mdc.onPrimaryContainer()),
      secondary: h(mdc.secondary()),
      onSecondary: h(mdc.onSecondary()),
      secondaryContainer: h(mdc.secondaryContainer()),
      onSecondaryContainer: h(mdc.onSecondaryContainer()),
      tertiary: h(mdc.tertiary()),
      onTertiary: h(mdc.onTertiary()),
      tertiaryContainer: h(mdc.tertiaryContainer()),
      onTertiaryContainer: h(mdc.onTertiaryContainer()),
      error: h(mdc.error()),
      onError: h(mdc.onError()),
      errorContainer: h(mdc.errorContainer()),
      onErrorContainer: h(mdc.onErrorContainer()),
      surface: h(mdc.surface()),
      onSurface: h(mdc.onSurface()),
      surfaceVariant: h(mdc.surfaceVariant()),
      onSurfaceVariant: h(mdc.onSurfaceVariant()),
      surfaceDim: h(mdc.surfaceDim()),
      surfaceBright: h(mdc.surfaceBright()),
      surfaceContainerLowest: h(mdc.surfaceContainerLowest()),
      surfaceContainerLow: h(mdc.surfaceContainerLow()),
      surfaceContainer: h(mdc.surfaceContainer()),
      surfaceContainerHigh: h(mdc.surfaceContainerHigh()),
      surfaceContainerHighest: h(mdc.surfaceContainerHighest()),
      outline: h(mdc.outline()),
      outlineVariant: h(mdc.outlineVariant()),
      inverseSurface: h(mdc.inverseSurface()),
      inverseOnSurface: h(mdc.inverseOnSurface()),
      inversePrimary: h(mdc.inversePrimary()),
    }
  } catch {
    s = normalizeSeed(seed) === DEFAULT_SEED ? fallbackScheme(mode) : schemeFromSeed(DEFAULT_SEED, mode, contrast)
  }

  cache.set(key, s)
  return s
}

function fallbackScheme(mode: ThemeMode): Scheme {
  return mode === 'dark'
    ? {
        primary: '#D0BCFF',
        onPrimary: '#381E72',
        primaryContainer: '#4F378B',
        onPrimaryContainer: '#EADDFF',
        secondary: '#CCC2DC',
        onSecondary: '#332D41',
        secondaryContainer: '#4A4458',
        onSecondaryContainer: '#E8DEF8',
        tertiary: '#EFB8C8',
        onTertiary: '#492532',
        tertiaryContainer: '#633B48',
        onTertiaryContainer: '#FFD8E4',
        error: '#F2B8B5',
        onError: '#601410',
        errorContainer: '#8C1D18',
        onErrorContainer: '#F9DEDC',
        surface: '#141218',
        onSurface: '#E6E0E9',
        surfaceVariant: '#49454F',
        onSurfaceVariant: '#CAC4D0',
        surfaceDim: '#141218',
        surfaceBright: '#3B383E',
        surfaceContainerLowest: '#0F0D13',
        surfaceContainerLow: '#1D1B20',
        surfaceContainer: '#211F26',
        surfaceContainerHigh: '#2B2930',
        surfaceContainerHighest: '#36343B',
        outline: '#938F99',
        outlineVariant: '#49454F',
        inverseSurface: '#E6E0E9',
        inverseOnSurface: '#313033',
        inversePrimary: '#6750A4',
      }
    : {
        primary: '#6750A4',
        onPrimary: '#FFFFFF',
        primaryContainer: '#EADDFF',
        onPrimaryContainer: '#21005D',
        secondary: '#625B71',
        onSecondary: '#FFFFFF',
        secondaryContainer: '#E8DEF8',
        onSecondaryContainer: '#1D192B',
        tertiary: '#7D5260',
        onTertiary: '#FFFFFF',
        tertiaryContainer: '#FFD8E4',
        onTertiaryContainer: '#31111D',
        error: '#B3261E',
        onError: '#FFFFFF',
        errorContainer: '#F9DEDC',
        onErrorContainer: '#410E0B',
        surface: '#FEF7FF',
        onSurface: '#1D1B20',
        surfaceVariant: '#E7E0EC',
        onSurfaceVariant: '#49454F',
        surfaceDim: '#DED8E1',
        surfaceBright: '#FEF7FF',
        surfaceContainerLowest: '#FFFFFF',
        surfaceContainerLow: '#F7F2FA',
        surfaceContainer: '#F3EDF7',
        surfaceContainerHigh: '#ECE6F0',
        surfaceContainerHighest: '#E6E0E9',
        outline: '#79747E',
        outlineVariant: '#CAC4D0',
        inverseSurface: '#322F35',
        inverseOnSurface: '#F5EFF7',
        inversePrimary: '#D0BCFF',
      }
}

const FONT =
  '"Roboto Flex", Roboto, "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, -apple-system, sans-serif'
const MONO = '"JetBrains Mono", "Cascadia Code", "Fira Code", Consolas, "Courier New", monospace'

export const FONT_STACK = FONT
export const MONO_STACK = MONO

export function cssVars(mode: ThemeMode, seed = DEFAULT_SEED) {
  const c = schemeFromSeed(seed, mode)
  const vars: Record<string, string> = {}
  for (const [k, v] of Object.entries(c)) {
    vars[`--md-sys-color-${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)}`] = v
  }
  vars['--md-sys-typescale-body-font'] = FONT
  vars['--md-sys-typescale-mono-font'] = MONO
  vars['--md-sys-shape-corner-xs'] = '4px'
  vars['--md-sys-shape-corner-sm'] = '8px'
  vars['--md-sys-shape-corner-md'] = '12px'
  vars['--md-sys-shape-corner-lg'] = '16px'
  vars['--md-sys-shape-corner-xl'] = '28px'
  return vars
}

export function buildTheme(mode: ThemeMode, seed = DEFAULT_SEED): Theme {
  const c = schemeFromSeed(seed, mode)
  return createTheme({
    cssVariables: false,
    palette: {
      mode,
      primary: {
        main: c.primary,
        contrastText: c.onPrimary,
        light: alpha(c.primary, 0.8),
        dark: c.primaryContainer,
      },
      secondary: { main: c.secondary, contrastText: c.onSecondary },
      error: { main: c.error, contrastText: c.onError },
      warning: { main: mode === 'dark' ? '#F2CC60' : '#8A6D00' },
      info: { main: c.tertiary },
      success: { main: mode === 'dark' ? '#8FD5A6' : '#2E6B45' },
      background: { default: c.surface, paper: c.surfaceContainerLow },
      text: { primary: c.onSurface, secondary: c.onSurfaceVariant, disabled: alpha(c.onSurface, 0.38) },
      divider: c.outlineVariant,
      action: {
        hover: alpha(c.onSurface, 0.08),
        selected: alpha(c.primary, 0.12),
        focus: alpha(c.onSurface, 0.12),
      },
    },
    shape: { borderRadius: 12 },
    typography: {
      fontFamily: FONT,
      h1: { fontSize: '2rem', fontWeight: 500, letterSpacing: 0 },
      h2: { fontSize: '1.6rem', fontWeight: 500 },
      h3: { fontSize: '1.3rem', fontWeight: 500 },
      h4: { fontSize: '1.15rem', fontWeight: 600 },
      h5: { fontSize: '1.02rem', fontWeight: 600 },
      h6: { fontSize: '0.95rem', fontWeight: 600 },
      subtitle1: { fontWeight: 500 },
      body1: { fontSize: '0.9rem', lineHeight: 1.65 },
      body2: { fontSize: '0.82rem', lineHeight: 1.6 },
      button: { textTransform: 'none', fontWeight: 500, letterSpacing: 0 },
      caption: { fontSize: '0.72rem', letterSpacing: '0.02em' },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: { backgroundColor: c.surface, color: c.onSurface },
          '::selection': { backgroundColor: alpha(c.primary, 0.32) },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            borderRadius: 999,
            minHeight: 38,
            paddingInline: 18,
            fontSize: '0.84rem',
          },
          contained: { boxShadow: 'none' },
        },
      },
      MuiIconButton: {
        styleOverrides: { root: { borderRadius: 999 } },
      },
      MuiToggleButton: {
        styleOverrides: {
          root: {
            borderRadius: 999,
            border: `1px solid ${c.outlineVariant}`,
            textTransform: 'none',
            paddingInline: 14,
            '&.Mui-selected': {
              backgroundColor: c.secondaryContainer,
              color: c.onSecondaryContainer,
              borderColor: 'transparent',
            },
            '&.Mui-selected:hover': { backgroundColor: c.secondaryContainer },
          },
        },
      },
      MuiPaper: {
        styleOverrides: { root: { backgroundImage: 'none' } },
      },
      MuiAppBar: {
        defaultProps: { elevation: 0, color: 'transparent' },
        styleOverrides: { root: { backgroundImage: 'none', boxShadow: 'none' } },
      },
      MuiChip: {
        styleOverrides: {
          root: { borderRadius: 8, fontWeight: 500, fontSize: '0.74rem' },
          sizeSmall: { height: 22 },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: { textTransform: 'none', minHeight: 42, fontSize: '0.82rem', fontWeight: 500, letterSpacing: 0 },
        },
      },
      MuiTabs: {
        styleOverrides: { indicator: { height: 3, borderRadius: 3 } },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            backgroundColor: mode === 'dark' ? alpha(c.onSurface, 0.03) : alpha(c.surfaceContainerHighest, 0.35),
          },
          notchedOutline: { borderColor: c.outlineVariant },
        },
      },
      MuiInputLabel: { styleOverrides: { root: { fontSize: '0.84rem' } } },
      MuiMenuItem: { styleOverrides: { root: { borderRadius: 8, margin: '2px 8px', fontSize: '0.84rem' } } },
      MuiMenu: {
        styleOverrides: {
          paper: {
            borderRadius: 12,
            backgroundColor: c.surfaceContainer,
            border: `1px solid ${c.outlineVariant}`,
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: { borderRadius: 28, backgroundColor: c.surfaceContainerHigh, backgroundImage: 'none' },
        },
      },
      MuiDialogTitle: { styleOverrides: { root: { fontSize: '1.1rem', fontWeight: 500 } } },
      MuiTooltip: {
        styleOverrides: {
          tooltip: {
            backgroundColor: c.inverseSurface,
            color: c.inverseOnSurface,
            borderRadius: 6,
            fontSize: '0.72rem',
            padding: '6px 10px',
          },
        },
      },
      MuiDivider: { styleOverrides: { root: { borderColor: c.outlineVariant } } },
      MuiListItemButton: { styleOverrides: { root: { borderRadius: 14 } } },
      MuiSwitch: { defaultProps: { size: 'small' } },
      MuiAutocomplete: {
        styleOverrides: {
          paper: {
            borderRadius: 12,
            backgroundColor: c.surfaceContainer,
            border: `1px solid ${c.outlineVariant}`,
          },
          option: { fontSize: '0.82rem' },
        },
      },
      MuiSnackbarContent: {
        styleOverrides: {
          root: { borderRadius: 12, fontSize: '0.82rem', backgroundColor: c.inverseSurface, color: c.inverseOnSurface },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: { borderRadius: 12, fontSize: '0.82rem' },
        },
      },
    },
  })
}
