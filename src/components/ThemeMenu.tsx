import { useState } from 'react'
import Box from '@mui/material/Box'
import Popover from '@mui/material/Popover'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import Button from '@mui/material/Button'
import Tooltip from '@mui/material/Tooltip'
import Divider from '@mui/material/Divider'
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined'
import CheckIcon from '@mui/icons-material/Check'
import RestartAltIcon from '@mui/icons-material/RestartAlt'
import ColorizeIcon from '@mui/icons-material/Colorize'
import { hexFromArgb, sourceColorFromImage } from '@material/material-color-utilities'
import { DEFAULT_SEED, SEED_PRESETS, normalizeSeed, schemeFromSeed, type ThemeMode } from '../theme'

interface Props {
  seed: string
  mode: ThemeMode
  onSeed: (hex: string) => void
  coverUrl?: string
  onError?: (msg: string) => void
}

export function ThemeMenu({ seed, mode, onSeed, coverUrl, onError }: Props) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [picking, setPicking] = useState(false)
  const current = normalizeSeed(seed)
  const open = Boolean(anchor)

  const pickFromCover = async () => {
    if (!coverUrl) return
    setPicking(true)
    try {
      const img = new Image()
      img.src = coverUrl
      await img.decode()
      const argb = await sourceColorFromImage(img)
      onSeed(hexFromArgb(argb))
    } catch {
      onError?.('封面取色失败（图片可能不存在）')
    } finally {
      setPicking(false)
    }
  }

  return (
    <>
      <Tooltip title="动态取色">
        <IconButton aria-label="动态取色" onClick={(e) => setAnchor(e.currentTarget)}>
          <PaletteOutlinedIcon />
        </IconButton>
      </Tooltip>

      <Popover
        open={open}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: {
              mt: 1,
              width: 300,
              p: 2,
              borderRadius: '20px',
              bgcolor: 'var(--md-sys-color-surface-container-high)',
              border: '1px solid var(--md-sys-color-outline-variant)',
            },
          },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.25 }}>
          <Typography variant="subtitle2" sx={{ flex: 1 }}>
            动态取色
          </Typography>
          <Tooltip title="恢复默认">
            <IconButton size="small" onClick={() => onSeed(DEFAULT_SEED)}>
              <RestartAltIcon sx={{ fontSize: 17 }} />
            </IconButton>
          </Tooltip>
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
          由种子色生成整套 Material You 配色
        </Typography>

        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1 }}>
          {SEED_PRESETS.map((p) => {
            const primary = schemeFromSeed(p.hex, mode).primary
            const active = normalizeSeed(p.hex) === current
            return (
              <Tooltip key={p.hex} title={p.name}>
                <Box
                  onClick={() => onSeed(p.hex)}
                  data-seed={p.hex}
                  sx={{
                    position: 'relative',
                    height: 46,
                    borderRadius: '14px',
                    bgcolor: primary,
                    cursor: 'pointer',
                    display: 'grid',
                    placeItems: 'center',
                    border: active ? '2px solid var(--md-sys-color-on-surface)' : '1px solid transparent',
                    transition: 'transform .12s',
                    '&:hover': { transform: 'scale(1.05)' },
                  }}
                >
                  {active && <CheckIcon sx={{ fontSize: 18, color: 'var(--md-sys-color-surface)' }} />}
                </Box>
              </Tooltip>
            )
          })}
        </Box>

        <Divider sx={{ my: 1.75 }} />

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <Box
            component="input"
            type="color"
            value={current}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => onSeed(e.target.value)}
            sx={{
              width: 42,
              height: 42,
              p: 0,
              border: 'none',
              borderRadius: '12px',
              bgcolor: 'transparent',
              cursor: 'pointer',
              '&::-webkit-color-swatch-wrapper': { p: 0 },
              '&::-webkit-color-swatch': { border: 'none', borderRadius: '12px' },
            }}
          />
          <Box sx={{ flex: 1 }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
              自定义种子色
            </Typography>
            <Typography variant="caption" sx={{ fontFamily: 'var(--md-sys-typescale-mono-font)' }}>
              {current.toUpperCase()}
            </Typography>
          </Box>
        </Box>

        <Button
          fullWidth
          size="small"
          variant="outlined"
          startIcon={<ColorizeIcon />}
          disabled={!coverUrl || picking}
          onClick={() => void pickFromCover()}
          sx={{ mt: 1.5 }}
        >
          {picking ? '正在取色…' : coverUrl ? '从封面图取色' : '当前文章无封面'}
        </Button>
      </Popover>
    </>
  )
}
