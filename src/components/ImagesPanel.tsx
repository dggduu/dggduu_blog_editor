import { useRef, useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Divider from '@mui/material/Divider'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import FormControlLabel from '@mui/material/FormControlLabel'
import Switch from '@mui/material/Switch'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import Slider from '@mui/material/Slider'
import CircularProgress from '@mui/material/CircularProgress'
import AddPhotoAlternateOutlinedIcon from '@mui/icons-material/AddPhotoAlternateOutlined'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined'
import CompressIcon from '@mui/icons-material/Compress'
import type { ImageInfo, OptimizeOptions } from '../types'

interface Props {
  images: ImageInfo[]
  onInsert: (name: string) => void
  onDelete: (name: string) => void
  onUpload: (files: File[]) => void
  onOptimize: (options: OptimizeOptions, names?: string[]) => Promise<void>
  autoWebp: boolean
  onAutoWebp: (v: boolean) => void
  uploading?: boolean
}

const fmtSize = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`)

const DEFAULTS: OptimizeOptions = { maxWidth: 1600, quality: 88, toWebp: true }

export function ImagesPanel({ images, onInsert, onDelete, onUpload, onOptimize, autoWebp, onAutoWebp, uploading }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [open, setOpen] = useState(false)
  const [opts, setOpts] = useState<OptimizeOptions>(DEFAULTS)
  const [busy, setBusy] = useState<string | null>(null)

  const totalSize = images.reduce((n, i) => n + i.size, 0)

  const run = async (options: OptimizeOptions, names?: string[]) => {
    setBusy(names?.[0] ?? '__all__')
    try {
      await onOptimize(options, names)
    } finally {
      setBusy(null)
      setOpen(false)
    }
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      <Box sx={{ px: 2, pt: 1.5, pb: 1, display: 'flex', alignItems: 'center', gap: 0.75 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="subtitle2">图片</Typography>
          <Typography variant="caption" color="text.secondary">
            {images.length} 个文件 · {fmtSize(totalSize)}
          </Typography>
        </Box>
        <Tooltip title="压缩 / 转 WebP">
          <span>
            <IconButton size="small" aria-label="压缩 / 转 WebP" onClick={() => setOpen(true)} disabled={!images.length || !!busy}>
              {busy === '__all__' ? <CircularProgress size={16} /> : <CompressIcon fontSize="small" />}
            </IconButton>
          </span>
        </Tooltip>
        <Button
          size="small"
          variant="outlined"
          startIcon={<AddPhotoAlternateOutlinedIcon />}
          onClick={() => inputRef.current?.click()}
          sx={{ minHeight: 32 }}
        >
          上传
        </Button>
      </Box>

      <Divider />

      <Box
        sx={{
          flex: 1,
          overflowY: 'auto',
          p: 1.5,
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: 1.25,
          alignContent: 'start',
        }}
      >
        {images.map((img) => (
          <Box key={img.name}>
            <Box className="image-tile" onClick={() => onInsert(img.name)} title={`插入 ![](${img.name})`}>
              <img src={img.url} alt={img.name} loading="lazy" />
              <Box className="tile-actions">
                <Tooltip title="优化这张">
                  <IconButton
                    size="small"
                    aria-label="优化这张"
                    sx={{ color: '#fff' }}
                    onClick={(e) => {
                      e.stopPropagation()
                      void run(DEFAULTS, [img.name])
                    }}
                  >
                    {busy === img.name ? (
                      <CircularProgress size={13} sx={{ color: '#fff' }} />
                    ) : (
                      <CompressIcon sx={{ fontSize: 15 }} />
                    )}
                  </IconButton>
                </Tooltip>
                <Tooltip title="复制 Markdown">
                  <IconButton
                    size="small"
                    aria-label="复制 Markdown"
                    sx={{ color: '#fff' }}
                    onClick={(e) => {
                      e.stopPropagation()
                      void navigator.clipboard.writeText(`![](${img.name})`)
                    }}
                  >
                    <ContentCopyIcon sx={{ fontSize: 15 }} />
                  </IconButton>
                </Tooltip>
                <Tooltip title="删除">
                  <IconButton
                    size="small"
                    aria-label="删除图片"
                    sx={{ color: '#fff' }}
                    onClick={(e) => {
                      e.stopPropagation()
                      onDelete(img.name)
                    }}
                  >
                    <DeleteOutlineIcon sx={{ fontSize: 15 }} />
                  </IconButton>
                </Tooltip>
              </Box>
            </Box>
            <Typography
              variant="caption"
              sx={{
                display: 'block',
                mt: 0.5,
                fontFamily: 'var(--md-sys-typescale-mono-font)',
                fontSize: '0.66rem',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {img.name}
            </Typography>
            <Typography
              variant="caption"
              sx={{ fontSize: '0.64rem', color: img.size > 300 * 1024 ? 'warning.main' : 'text.secondary' }}
            >
              {fmtSize(img.size)}
              {img.size > 300 * 1024 ? ' · 偏大' : ''}
            </Typography>
          </Box>
        ))}
        {!images.length && (
          <Box sx={{ gridColumn: '1 / -1', textAlign: 'center', py: 5 }}>
            <ImageOutlinedIcon sx={{ fontSize: 30, color: 'text.disabled', mb: 1 }} />
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
              文章目录里还没有图片
            </Typography>
            <Typography variant="caption" color="text.secondary">
              在编辑器里直接 Ctrl+V 粘贴截图即可自动保存
            </Typography>
          </Box>
        )}
      </Box>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? [])
          e.target.value = ''
          if (files.length) onUpload(files)
        }}
      />
      {uploading && (
        <Box sx={{ px: 2, py: 1, borderTop: 1, borderColor: 'divider' }}>
          <Typography variant="caption" color="text.secondary">
            正在上传…
          </Typography>
        </Box>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>优化图片</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '8px !important' }}>
          <Typography variant="body2" color="text.secondary">
            对本文 {images.length} 张图片重新编码，Markdown 里的引用会自动改名。
          </Typography>

          <FormControlLabel
            control={<Switch checked={opts.toWebp} onChange={(e) => setOpts({ ...opts, toWebp: e.target.checked })} />}
            label={
              <Box>
                <Typography variant="body2">转换为 WebP</Typography>
                <Typography variant="caption" color="text.secondary">
                  Hugo 与现代浏览器均支持，通常再小 30%~60%
                </Typography>
              </Box>
            }
            sx={{ mx: 0 }}
          />

          <TextField
            select
            size="small"
            label="最大宽度"
            value={opts.maxWidth}
            onChange={(e) => setOpts({ ...opts, maxWidth: Number(e.target.value) })}
          >
            <MenuItem value={0}>保持原始尺寸</MenuItem>
            <MenuItem value={1280}>1280 px</MenuItem>
            <MenuItem value={1600}>1600 px</MenuItem>
            <MenuItem value={1920}>1920 px</MenuItem>
            <MenuItem value={2560}>2560 px</MenuItem>
          </TextField>

          <Box>
            <Typography variant="caption" color="text.secondary">
              质量 {opts.quality}
            </Typography>
            <Slider
              size="small"
              min={50}
              max={100}
              value={opts.quality}
              onChange={(_, v) => setOpts({ ...opts, quality: v as number })}
              marks={[
                { value: 70, label: '小' },
                { value: 88, label: '推荐' },
                { value: 100, label: '高' },
              ]}
            />
          </Box>

          <Divider />

          <FormControlLabel
            control={<Switch checked={autoWebp} onChange={(e) => onAutoWebp(e.target.checked)} />}
            label={
              <Box>
                <Typography variant="body2">上传新图片时自动转 WebP</Typography>
                <Typography variant="caption" color="text.secondary">
                  粘贴截图 / 拖入图片时直接压缩
                </Typography>
              </Box>
            }
            sx={{ mx: 0 }}
          />

          <Typography variant="caption" color="text.secondary">
            原图会移到 <code>content/.editor-trash/images</code>，可手动恢复。
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setOpen(false)}>取消</Button>
          <Button variant="contained" onClick={() => void run(opts)} disabled={!!busy}>
            开始优化
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
