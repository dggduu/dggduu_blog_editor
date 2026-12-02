import AppBar from '@mui/material/AppBar'
import Toolbar from '@mui/material/Toolbar'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import Button from '@mui/material/Button'
import Tooltip from '@mui/material/Tooltip'
import Chip from '@mui/material/Chip'
import MenuIcon from '@mui/icons-material/Menu'
import SaveIcon from '@mui/icons-material/Save'
import SettingsIcon from '@mui/icons-material/Settings'
import LightModeIcon from '@mui/icons-material/LightMode'
import DarkModeIcon from '@mui/icons-material/DarkMode'
import AutoStoriesIcon from '@mui/icons-material/AutoStories'
import CircularProgress from '@mui/material/CircularProgress'
import CloudSyncIcon from '@mui/icons-material/CloudSync'
import { ThemeMenu } from './ThemeMenu'
import type { ThemeMode } from '../theme'

interface Props {
  siteTitle?: string
  mode: ThemeMode
  seed: string
  onSeed: (hex: string) => void
  coverUrl?: string
  onThemeError?: (msg: string) => void
  onToggleTheme: () => void
  onMenu?: () => void
  onSettings: () => void
  onSave: () => void
  dirty: boolean
  saving: boolean
  disabled: boolean
  autoSave: boolean
  onToggleAutoSave: () => void
}

export function TopBar({
  siteTitle,
  mode,
  seed,
  onSeed,
  coverUrl,
  onThemeError,
  onToggleTheme,
  onMenu,
  onSettings,
  onSave,
  dirty,
  saving,
  disabled,
  autoSave,
  onToggleAutoSave,
}: Props) {
  return (
    <AppBar
      position="relative"
      sx={{
        borderBottom: 1,
        borderColor: 'divider',
        bgcolor: 'var(--md-sys-color-surface)',
        color: 'var(--md-sys-color-on-surface)',
        flexShrink: 0,
      }}
    >
      <Toolbar sx={{ gap: 1.5, minHeight: '64px !important', px: { xs: 1.5, md: 2.5 } }}>
        {onMenu && (
          <IconButton edge="start" onClick={onMenu} sx={{ display: { md: 'none' } }}>
            <MenuIcon />
          </IconButton>
        )}

        <Box
          sx={{
            width: 38,
            height: 38,
            borderRadius: '12px',
            display: 'grid',
            placeItems: 'center',
            bgcolor: 'var(--md-sys-color-primary-container)',
            color: 'var(--md-sys-color-on-primary-container)',
            flexShrink: 0,
          }}
        >
          <AutoStoriesIcon sx={{ fontSize: 22 }} />
        </Box>

        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: '0.95rem', fontWeight: 600, lineHeight: 1.25 }} noWrap>
            Hugo Editor
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap component="div">
            {siteTitle || '博客内容管理'}
          </Typography>
        </Box>

        <Box sx={{ flex: 1 }} />

        {dirty && (
          <Chip
            label="未保存"
            size="small"
            sx={{
              bgcolor: 'var(--md-sys-color-tertiary-container)',
              color: 'var(--md-sys-color-on-tertiary-container)',
              display: { xs: 'none', sm: 'inline-flex' },
            }}
          />
        )}

        <Tooltip title={autoSave ? '自动保存：开' : '自动保存：关'}>
          <IconButton aria-label={autoSave ? '自动保存：开' : '自动保存：关'} onClick={onToggleAutoSave} sx={{ color: autoSave ? 'primary.main' : 'inherit' }}>
            <CloudSyncIcon />
          </IconButton>
        </Tooltip>
        <ThemeMenu seed={seed} mode={mode} onSeed={onSeed} coverUrl={coverUrl} onError={onThemeError} />
        <Tooltip title={mode === 'dark' ? '切换到浅色' : '切换到深色'}>
          <IconButton aria-label="切换主题" onClick={onToggleTheme}>{mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}</IconButton>
        </Tooltip>
        <Tooltip title="站点设置">
          <IconButton aria-label="站点设置" onClick={onSettings}>
            <SettingsIcon />
          </IconButton>
        </Tooltip>

        <Button
          variant="contained"
          onClick={onSave}
          disabled={disabled || saving || !dirty}
          startIcon={saving ? <CircularProgress size={15} color="inherit" /> : <SaveIcon />}
          sx={{ ml: 0.5 }}
        >
          保存
        </Button>
      </Toolbar>
    </AppBar>
  )
}
