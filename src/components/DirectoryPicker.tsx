import { useEffect, useState } from 'react'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import CircularProgress from '@mui/material/CircularProgress'
import Chip from '@mui/material/Chip'
import Tooltip from '@mui/material/Tooltip'
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined'
import FolderSpecialOutlinedIcon from '@mui/icons-material/FolderSpecialOutlined'
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward'
import CheckIcon from '@mui/icons-material/Check'
import { api } from '../api'
import type { BrowseResult } from '../types'

interface Props {
  open: boolean
  initialPath?: string
  onClose: () => void
  onPick: (path: string) => void
}

export function DirectoryPicker({ open, initialPath, onClose, onPick }: Props) {
  const [data, setData] = useState<BrowseResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [input, setInput] = useState('')
  const [selected, setSelected] = useState<string>('')

  const load = async (p?: string) => {
    setLoading(true)
    setError('')
    try {
      const r = await api.browse(p)
      setData(r)
      setInput(r.path)
      setSelected(r.path)
    } catch (e: any) {
      setError(e?.message ?? '读取目录失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!open) return
    setData(null)
    void load(initialPath)
  }, [open, initialPath])

  const usable = (path: string) => {
    if (!data) return false
    if (path === data.path) return data.isHugo || data.hasContent || data.isContentDir
    const e = data.entries.find((x) => x.path === path)
    return !!e && (e.isHugo || e.hasContent)
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <FolderOutlinedIcon fontSize="small" />
        选择 Hugo 站点目录
      </DialogTitle>
      <DialogContent sx={{ pt: '4px !important', display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <TextField
            size="small"
            fullWidth
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void load(input)
            }}
            placeholder="D:/hugo/blog"
          />
          <Button variant="outlined" onClick={() => void load(input)} sx={{ flexShrink: 0 }}>
            转到
          </Button>
          <Tooltip title="上一级">
            <span>
              <IconButton
                disabled={!data?.parent || loading}
                onClick={() => data?.parent && void load(data.parent)}
                sx={{ border: '1px solid var(--md-sys-color-outline-variant)', borderRadius: '12px' }}
              >
                <ArrowUpwardIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        </Box>

        {data && data.drives.length > 0 && (
          <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
            {data.drives.map((d) => (
              <Chip
                key={d}
                label={d.replace(/\\$/, '')}
                size="small"
                variant={data.path.startsWith(d) ? 'filled' : 'outlined'}
                color={data.path.startsWith(d) ? 'secondary' : 'default'}
                onClick={() => void load(d)}
              />
            ))}
          </Box>
        )}

        <Box
          sx={{
            height: 300,
            overflowY: 'auto',
            border: '1px solid var(--md-sys-color-outline-variant)',
            borderRadius: '14px',
            bgcolor: 'var(--md-sys-color-surface-container-lowest)',
            p: 0.75,
            position: 'relative',
          }}
        >
          {loading && (
            <Box sx={{ display: 'grid', placeItems: 'center', height: '100%' }}>
              <CircularProgress size={22} />
            </Box>
          )}
          {!loading &&
            data?.entries.map((e) => {
              const active = selected === e.path
              const ok = e.isHugo || e.hasContent
              return (
                <Box
                  key={e.path}
                  onClick={() => setSelected(e.path)}
                  onDoubleClick={() => void load(e.path)}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    px: 1.25,
                    py: 0.75,
                    borderRadius: '10px',
                    cursor: 'pointer',
                    bgcolor: active ? 'var(--md-sys-color-secondary-container)' : 'transparent',
                    color: active ? 'var(--md-sys-color-on-secondary-container)' : 'inherit',
                    '&:hover': {
                      bgcolor: active
                        ? 'var(--md-sys-color-secondary-container)'
                        : 'var(--md-sys-color-surface-container-high)',
                    },
                  }}
                >
                  {ok ? (
                    <FolderSpecialOutlinedIcon sx={{ fontSize: 19, color: 'var(--md-sys-color-primary)' }} />
                  ) : (
                    <FolderOutlinedIcon sx={{ fontSize: 19, color: 'text.secondary' }} />
                  )}
                  <Typography sx={{ fontSize: '0.82rem', flex: 1, minWidth: 0 }} noWrap>
                    {e.name}
                  </Typography>
                  {e.isHugo && <Chip label="Hugo" size="small" color="primary" sx={{ height: 18, fontSize: '0.62rem' }} />}
                  {!e.isHugo && e.hasContent && (
                    <Chip label="含 content" size="small" variant="outlined" sx={{ height: 18, fontSize: '0.62rem' }} />
                  )}
                </Box>
              )
            })}
          {!loading && data && !data.entries.length && (
            <Box sx={{ textAlign: 'center', py: 6 }}>
              <Typography variant="caption" color="text.secondary">
                这个目录下没有子文件夹
              </Typography>
            </Box>
          )}
          {!loading && !data && (
            <Box sx={{ textAlign: 'center', py: 6 }}>
              <Typography variant="caption" color="error">
                {error || '无法读取目录'}
              </Typography>
            </Box>
          )}
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minHeight: 28 }}>
          <Typography variant="caption" color="text.secondary" sx={{ flex: 1, wordBreak: 'break-all' }}>
            {selected || '未选择'}
          </Typography>
          {selected && usable(selected) && (
            <Chip
              icon={<CheckIcon sx={{ fontSize: 13 }} />}
              label="可用"
              size="small"
              color="primary"
              sx={{ height: 20 }}
            />
          )}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose}>取消</Button>
        <Button variant="contained" disabled={!selected || !usable(selected)} onClick={() => onPick(selected)}>
          使用此目录
        </Button>
      </DialogActions>
    </Dialog>
  )
}
