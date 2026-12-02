import { useRef, useState } from 'react'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import FormControlLabel from '@mui/material/FormControlLabel'
import Switch from '@mui/material/Switch'
import Divider from '@mui/material/Divider'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import CircularProgress from '@mui/material/CircularProgress'
import UploadFileIcon from '@mui/icons-material/UploadFile'
import { TagInput } from './TagInput'
import type { ImageInfo } from '../types'

interface Props {
  meta: Record<string, any>
  onChange: (patch: Record<string, any>) => void
  images: ImageInfo[]
  format: string
  relPath: string
  words: number
  onUploadCover?: (file: File) => Promise<string>
}

const KNOWN = new Set(['title', 'date', 'author', 'description', 'categories', 'tags', 'image', 'draft', 'slug', 'lastmod'])

export function MetaPanel({ meta, onChange, images, format, relPath, words, onUploadCover }: Props) {
  const extraKeys = Object.keys(meta).filter((k) => !KNOWN.has(k))
  const coverRef = useRef<HTMLInputElement | null>(null)
  const [uploading, setUploading] = useState(false)

  const uploadCover = async (file?: File | null) => {
    if (!file || !onUploadCover) return
    setUploading(true)
    try {
      const name = await onUploadCover(file)
      onChange({ image: name })
    } finally {
      setUploading(false)
    }
  }

  return (
    <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.75, overflowY: 'auto', height: '100%' }}>
      <TextField
        label="标题"
        value={meta.title ?? ''}
        onChange={(e) => onChange({ title: e.target.value })}
        size="small"
        fullWidth
      />
      <Box sx={{ display: 'flex', gap: 1 }}>
        <TextField
          label="日期"
          type="date"
          value={String(meta.date ?? '').slice(0, 10)}
          onChange={(e) => onChange({ date: e.target.value })}
          size="small"
          fullWidth
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          label="作者"
          value={meta.author ?? ''}
          onChange={(e) => onChange({ author: e.target.value })}
          size="small"
          fullWidth
        />
      </Box>

      <TagInput
        label="分类"
        value={Array.isArray(meta.categories) ? meta.categories.map(String) : []}
        onChange={(v) => onChange({ categories: v })}
        placeholder="回车添加"
      />

      <TagInput
        label="标签"
        value={Array.isArray(meta.tags) ? meta.tags.map(String) : []}
        onChange={(v) => onChange({ tags: v })}
        placeholder="回车添加"
      />

      <Box>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
          <TextField
            label="封面图（image）"
            value={meta.image ?? ''}
            onChange={(e) => onChange({ image: e.target.value })}
            size="small"
            fullWidth
            helperText="填图片文件名，或点右侧上传"
          />
          <Tooltip title="上传封面图到文章目录">
            <span>
              <IconButton
                onClick={() => coverRef.current?.click()}
                disabled={!onUploadCover || uploading}
                sx={{
                  mt: 0.25,
                  width: 40,
                  height: 40,
                  border: '1px solid var(--md-sys-color-outline-variant)',
                  borderRadius: '12px',
                  flexShrink: 0,
                }}
              >
                {uploading ? <CircularProgress size={18} /> : <UploadFileIcon fontSize="small" />}
              </IconButton>
            </span>
          </Tooltip>
        </Box>
        <input
          ref={coverRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            void uploadCover(file)
          }}
        />
        {images.length > 0 && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.75 }}>
            {images.slice(0, 8).map((img) => (
              <Chip
                key={img.name}
                label={img.name}
                size="small"
                variant={meta.image === img.name ? 'filled' : 'outlined'}
                color={meta.image === img.name ? 'primary' : 'default'}
                onClick={() => onChange({ image: meta.image === img.name ? '' : img.name })}
                sx={{ fontSize: '0.66rem', maxWidth: 140 }}
              />
            ))}
          </Box>
        )}
        {(() => {
          const coverImg = images.find((i) => i.name === String(meta.image ?? ''))
          if (!coverImg) return null
          return (
            <Box
              sx={{
                mt: 1,
                borderRadius: '12px',
                overflow: 'hidden',
                border: '1px solid var(--md-sys-color-outline-variant)',
                bgcolor: 'var(--md-sys-color-surface-container)',
              }}
            >
              <Box
                component="img"
                src={coverImg.url}
                alt={coverImg.name}
                sx={{ display: 'block', width: '100%', maxHeight: 130, objectFit: 'cover' }}
              />
            </Box>
          )
        })()}
      </Box>

      <TextField
        label="摘要（description）"
        value={meta.description ?? ''}
        onChange={(e) => onChange({ description: e.target.value })}
        size="small"
        fullWidth
        multiline
        minRows={2}
      />

      <TextField
        label="自定义 slug"
        value={meta.slug ?? ''}
        onChange={(e) => onChange({ slug: e.target.value })}
        size="small"
        fullWidth
        helperText="留空则使用目录名"
      />

      <FormControlLabel
        control={<Switch checked={meta.draft === true} onChange={(e) => onChange({ draft: e.target.checked })} />}
        label={<Typography variant="body2">草稿（draft）</Typography>}
        sx={{ mx: 0 }}
      />

      <Divider sx={{ my: 0.5 }} />

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        <Typography variant="caption" color="text.secondary">
          文件
        </Typography>
        <Typography variant="caption" sx={{ fontFamily: 'var(--md-sys-typescale-mono-font)', wordBreak: 'break-all' }}>
          content/{relPath}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          格式 {format.toUpperCase()} · {words} 字
        </Typography>
        {extraKeys.length > 0 && (
          <Typography variant="caption" color="text.secondary">
            其他字段：{extraKeys.join(', ')}
          </Typography>
        )}
      </Box>
    </Box>
  )
}
