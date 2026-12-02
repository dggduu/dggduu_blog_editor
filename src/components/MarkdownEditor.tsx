import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import Box from '@mui/material/Box'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import CircularProgress from '@mui/material/CircularProgress'
import FormatBoldIcon from '@mui/icons-material/FormatBold'
import FormatItalicIcon from '@mui/icons-material/FormatItalic'
import CodeIcon from '@mui/icons-material/Code'
import DataObjectIcon from '@mui/icons-material/DataObject'
import LinkIcon from '@mui/icons-material/Link'
import ImageIcon from '@mui/icons-material/Image'
import FunctionsIcon from '@mui/icons-material/Functions'
import TableChartIcon from '@mui/icons-material/TableChart'
import FormatQuoteIcon from '@mui/icons-material/FormatQuote'
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted'
import TitleIcon from '@mui/icons-material/Title'

export interface MarkdownEditorHandle {
  insert: (text: string) => void
  focus: () => void
}

interface Props {
  value: string
  onChange: (v: string) => void
  onSave: () => void
  onUploadImage?: (file: File) => Promise<string>
  onError?: (msg: string) => void
  placeholder?: string
}

export const MarkdownEditor = forwardRef<MarkdownEditorHandle, Props>(function MarkdownEditor(
  { value, onChange, onSave, onUploadImage, onError, placeholder },
  ref,
) {
  const taRef = useRef<HTMLTextAreaElement | null>(null)
  const valueRef = useRef(value)
  valueRef.current = value
  const [uploading, setUploading] = useState(0)
  const fileRef = useRef<HTMLInputElement | null>(null)

  const focus = () => taRef.current?.focus()

  const insertAt = (pos: number, text: string) => {
    const cur = valueRef.current
    const next = cur.slice(0, pos) + text + cur.slice(pos)
    valueRef.current = next
    onChange(next)
    requestAnimationFrame(() => {
      const ta = taRef.current
      if (!ta) return
      ta.focus()
      const p = pos + text.length
      ta.setSelectionRange(p, p)
    })
  }

  const insertBlock = (text: string) => {
    const ta = taRef.current
    if (!ta) return
    const pos = ta.selectionStart
    const cur = valueRef.current
    const needsLeading = pos > 0 && !cur.slice(0, pos).endsWith('\n\n')
    const needsTrailing = !cur.slice(pos).startsWith('\n')
    insertAt(pos, `${needsLeading ? '\n\n' : ''}${text}${needsTrailing ? '\n' : ''}`)
  }

  useImperativeHandle(ref, () => ({
    insert: (text: string) => {
      const ta = taRef.current
      if (!ta) return
      insertAt(ta.selectionStart, text)
    },
    focus,
  }))

  const surround = (before: string, after = before, placeholderText = '') => {
    const ta = taRef.current
    if (!ta) return
    const s = ta.selectionStart
    const e = ta.selectionEnd
    const cur = valueRef.current
    const selected = cur.slice(s, e) || placeholderText
    const next = cur.slice(0, s) + before + selected + after + cur.slice(e)
    valueRef.current = next
    onChange(next)
    requestAnimationFrame(() => {
      ta.focus()
      ta.setSelectionRange(s + before.length, s + before.length + selected.length)
    })
  }

  const prefixLine = (prefix: string) => {
    const ta = taRef.current
    if (!ta) return
    const s = ta.selectionStart
    const cur = valueRef.current
    const lineStart = cur.lastIndexOf('\n', s - 1) + 1
    const next = cur.slice(0, lineStart) + prefix + cur.slice(lineStart)
    valueRef.current = next
    onChange(next)
    requestAnimationFrame(() => {
      ta.focus()
      const p = s + prefix.length
      ta.setSelectionRange(p, p)
    })
  }

  const uploadFiles = async (files: File[], at: number) => {
    if (!onUploadImage || !files.length) return
    setUploading((n) => n + files.length)
    let pos = at
    for (const file of files) {
      try {
        const name = await onUploadImage(file)
        const md = `![](${name})\n`
        insertAt(pos, md)
        pos += md.length
      } catch (err: any) {
        onError?.(err?.message ?? '图片上传失败')
      } finally {
        setUploading((n) => n - 1)
      }
    }
  }

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(e.clipboardData?.files ?? []).filter((f) => f.type.startsWith('image/'))
    if (!files.length) return
    e.preventDefault()
    const pos = taRef.current?.selectionStart ?? valueRef.current.length
    void uploadFiles(files, pos)
  }

  const handleDrop = (e: React.DragEvent<HTMLTextAreaElement>) => {
    const files = Array.from(e.dataTransfer?.files ?? []).filter((f) => f.type.startsWith('image/'))
    if (!files.length) return
    e.preventDefault()
    const pos = taRef.current?.selectionStart ?? valueRef.current.length
    void uploadFiles(files, pos)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
      e.preventDefault()
      onSave()
      return
    }
    if (e.key === 'Tab') {
      e.preventDefault()
      const ta = e.currentTarget
      const s = ta.selectionStart
      const cur = valueRef.current
      const next = `${cur.slice(0, s)}  ${cur.slice(ta.selectionEnd)}`
      valueRef.current = next
      onChange(next)
      requestAnimationFrame(() => ta.setSelectionRange(s + 2, s + 2))
    }
  }

  const lines = value ? value.split('\n').length : 0

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 0.25,
          px: 1,
          py: 0.5,
          borderBottom: 1,
          borderColor: 'divider',
          flexWrap: 'wrap',
          flexShrink: 0,
        }}
      >
        <Tooltip title="二级标题">
          <IconButton size="small" onClick={() => prefixLine('## ')}>
            <TitleIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="加粗 (选中文本)">
          <IconButton size="small" onClick={() => surround('**', '**', '加粗文字')}>
            <FormatBoldIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="斜体">
          <IconButton size="small" onClick={() => surround('*', '*', '斜体文字')}>
            <FormatItalicIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Divider orientation="vertical" flexItem sx={{ mx: 0.5, my: 0.75 }} />
        <Tooltip title="行内代码">
          <IconButton size="small" onClick={() => surround('`', '`', 'code')}>
            <CodeIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="代码块">
          <IconButton size="small" onClick={() => insertBlock('```c\n\n```')}>
            <DataObjectIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="链接">
          <IconButton size="small" onClick={() => surround('[', '](https://)', '链接文字')}>
            <LinkIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="插入图片（也可直接 Ctrl+V 粘贴）">
          <IconButton size="small" onClick={() => fileRef.current?.click()}>
            <ImageIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="公式块">
          <IconButton size="small" onClick={() => insertBlock('$$\n\n$$')}>
            <FunctionsIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Divider orientation="vertical" flexItem sx={{ mx: 0.5, my: 0.75 }} />
        <Tooltip title="表格">
          <IconButton
            size="small"
            onClick={() => insertBlock('| 列 1 | 列 2 |\n| --- | --- |\n| 内容 | 内容 |')}
          >
            <TableChartIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="引用">
          <IconButton size="small" onClick={() => prefixLine('> ')}>
            <FormatQuoteIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="无序列表">
          <IconButton size="small" onClick={() => prefixLine('- ')}>
            <FormatListBulletedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Box sx={{ flex: 1 }} />
        {uploading > 0 && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, pr: 1 }}>
            <CircularProgress size={14} />
            <Typography variant="caption" color="text.secondary">
              上传图片…
            </Typography>
          </Box>
        )}
      </Box>

      <Box sx={{ flex: 1, minHeight: 0, position: 'relative' }}>
        <textarea
          ref={taRef}
          className="md-textarea"
          value={value}
          spellCheck={false}
          placeholder={placeholder ?? '在这里写 Markdown…  支持直接粘贴 / 拖入图片'}
          onChange={(e) => onChange(e.target.value)}
          onPaste={handlePaste}
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          onKeyDown={handleKeyDown}
        />
      </Box>

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          px: 2,
          py: 0.5,
          borderTop: 1,
          borderColor: 'divider',
          flexShrink: 0,
        }}
      >
        <Typography variant="caption" color="text.secondary">
          {lines} 行 · {value.length} 字符
        </Typography>
        <Box sx={{ flex: 1 }} />
        <Typography variant="caption" color="text.secondary">
          Ctrl/⌘ + S 保存 · 粘贴图片自动上传
        </Typography>
      </Box>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? [])
          e.target.value = ''
          const ta = taRef.current
          void uploadFiles(files, ta?.selectionStart ?? valueRef.current.length)
        }}
      />
    </Box>
  )
})
