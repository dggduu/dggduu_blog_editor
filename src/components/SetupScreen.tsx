import { useState } from 'react'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import InputAdornment from '@mui/material/InputAdornment'
import FolderOpenIcon from '@mui/icons-material/FolderOpen'
import AutoStoriesIcon from '@mui/icons-material/AutoStories'
import { DirectoryPicker } from './DirectoryPicker'

interface Props {
  onApply: (path: string) => Promise<void>
  busy?: boolean
}

export function SetupScreen({ onApply, busy }: Props) {
  const [path, setPath] = useState('')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submit = async () => {
    if (!path.trim()) return
    setError('')
    setSubmitting(true)
    try {
      await onApply(path.trim())
    } catch (e: any) {
      setError(e?.message ?? '打开失败')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 3,
        bgcolor: 'background.default',
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: 520,
          maxWidth: '100%',
          p: { xs: 3, sm: 4 },
          borderRadius: '28px',
          bgcolor: 'var(--md-sys-color-surface-container-low)',
          border: '1px solid var(--md-sys-color-outline-variant)',
        }}
      >
        <Box
          sx={{
            width: 64,
            height: 64,
            borderRadius: '20px',
            display: 'grid',
            placeItems: 'center',
            bgcolor: 'var(--md-sys-color-primary-container)',
            color: 'var(--md-sys-color-on-primary-container)',
            mb: 2.5,
          }}
        >
          <AutoStoriesIcon sx={{ fontSize: 32 }} />
        </Box>

        <Typography variant="h4" sx={{ mb: 1 }}>
          选择 Hugo 站点
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3, lineHeight: 1.7 }}>
          选中包含 <code>content</code> 的 Hugo 站点根目录（例如 <code>D:/hugo/blog</code>），
          也可以直接选 <code>content</code> 目录。之后会自动记住，下次直接进入。
        </Typography>

        <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
          <TextField
            autoFocus
            fullWidth
            size="small"
            label="站点目录"
            value={path}
            onChange={(e) => setPath(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void submit()
            }}
            error={!!error}
            helperText={error || ' '}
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
          <Button
            variant="outlined"
            onClick={() => setPickerOpen(true)}
            sx={{ mt: 0.25, flexShrink: 0, minHeight: 40 }}
          >
            浏览…
          </Button>
        </Box>

        <Button
          fullWidth
          variant="contained"
          disabled={!path.trim() || submitting || busy}
          onClick={() => void submit()}
          sx={{ mt: 1.5, minHeight: 44 }}
        >
          {submitting || busy ? '正在打开…' : '打开站点'}
        </Button>

        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2.5, lineHeight: 1.7 }}>
          也可以在启动时指定：<code>bun run dev --root "D:/hugo/blog"</code>
        </Typography>
      </Paper>

      <DirectoryPicker
        open={pickerOpen}
        initialPath={path || undefined}
        onClose={() => setPickerOpen(false)}
        onPick={(p) => {
          setPath(p)
          setPickerOpen(false)
          setError('')
        }}
      />
    </Box>
  )
}
