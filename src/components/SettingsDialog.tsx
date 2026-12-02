import { useEffect, useState } from 'react'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Alert from '@mui/material/Alert'
import InputAdornment from '@mui/material/InputAdornment'
import FolderOpenIcon from '@mui/icons-material/FolderOpen'
import { DirectoryPicker } from './DirectoryPicker'
import type { Config } from '../types'

interface Props {
  open: boolean
  onClose: () => void
  config: Config | null
  onApply: (root: string) => Promise<void>
  busy?: boolean
}

export function SettingsDialog({ open, onClose, config, onApply, busy }: Props) {
  const [root, setRoot] = useState('')
  const [error, setError] = useState('')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [applying, setApplying] = useState(false)

  useEffect(() => {
    if (!open) return
    setRoot(config?.root ?? '')
    setError('')
  }, [open, config])

  const apply = async () => {
    if (!root.trim()) return
    setError('')
    setApplying(true)
    try {
      await onApply(root.trim())
      onClose()
    } catch (e: any) {
      setError(e?.message ?? '切换失败')
    } finally {
      setApplying(false)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>站点设置</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '8px !important' }}>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
          <TextField
            label="Hugo 站点根目录"
            value={root}
            onChange={(e) => setRoot(e.target.value)}
            fullWidth
            size="small"
            placeholder="D:/hugo/blog"
            error={!!error}
            helperText={error || '站点目录或 content 目录都可以'}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <FolderOpenIcon sx={{ fontSize: 18 }} />
                  </InputAdornment>
                ),
              },
            }}
          />
          <Button variant="outlined" onClick={() => setPickerOpen(true)} sx={{ mt: 0.25, flexShrink: 0, minHeight: 40 }}>
            浏览…
          </Button>
        </Box>
        <Alert severity="info" icon={false} sx={{ py: 0.5 }}>
          <Typography variant="caption" component="div">
            当前内容目录：<code>{config?.contentDir || '未设置'}</code>
          </Typography>
          <Typography variant="caption" component="div">
            分区：{config?.sections?.join(' / ') || '—'}
          </Typography>
        </Alert>
        <Box>
          <Typography variant="caption" color="text.secondary" component="div" sx={{ lineHeight: 1.7 }}>
            也可以在启动时指定：
            <br />
            <code>bun run dev --root "D:/hugo/blog"</code>
            <br />
            <code>bun run server/index.ts --root "D:/hugo/blog"</code>
          </Typography>
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose}>取消</Button>
        <Button variant="contained" disabled={!root.trim() || busy || applying} onClick={() => void apply()}>
          {applying ? '切换中…' : '应用并重新扫描'}
        </Button>
      </DialogActions>

      <DirectoryPicker
        open={pickerOpen}
        initialPath={root || undefined}
        onClose={() => setPickerOpen(false)}
        onPick={(p) => {
          setRoot(p)
          setPickerOpen(false)
          setError('')
        }}
      />
    </Dialog>
  )
}
