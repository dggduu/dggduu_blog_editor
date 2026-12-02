import { useEffect, useState } from 'react'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import MenuItem from '@mui/material/MenuItem'
import FormControlLabel from '@mui/material/FormControlLabel'
import Switch from '@mui/material/Switch'
import { TagInput } from './TagInput'

export interface NewPostInput {
  title: string
  slug: string
  section: string
  date: string
  categories: string[]
  tags: string[]
  draft: boolean
  withSubFile: boolean
}

interface Props {
  open: boolean
  onClose: () => void
  onSubmit: (input: NewPostInput) => void
  sections: string[]
  defaultSection: string
  busy?: boolean
}

const slugify = (s: string) =>
  s
    .trim()
    .replace(/[\\/:*?"<>|#%{}^[\]`]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()

const today = () => new Date().toISOString().slice(0, 10)

export function NewPostDialog({ open, onClose, onSubmit, sections, defaultSection, busy }: Props) {
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [section, setSection] = useState(defaultSection)
  const [date, setDate] = useState(today())
  const [categories, setCategories] = useState<string[]>([])
  const [tags, setTags] = useState<string[]>([])
  const [draft, setDraft] = useState(false)
  const [withSubFile, setWithSubFile] = useState(true)

  useEffect(() => {
    if (!open) return
    setTitle('')
    setSlug('')
    setSlugTouched(false)
    setSection(defaultSection === 'all' ? 'post' : defaultSection)
    setDate(today())
    setCategories([])
    setTags([])
    setDraft(false)
    setWithSubFile(true)
  }, [open, defaultSection])

  const effectiveSlug = slugTouched ? slug : slugify(title)
  const valid = title.trim().length > 0 && effectiveSlug.length > 0

  const submit = () => {
    if (!valid) return
    onSubmit({
      title: title.trim(),
      slug: effectiveSlug,
      section,
      date,
      categories,
      tags,
      draft,
      withSubFile,
    })
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>新建文章</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '8px !important' }}>
        <TextField
          autoFocus
          label="标题"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          fullWidth
          size="small"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit()
          }}
        />
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <TextField
            label="目录 / slug"
            value={effectiveSlug}
            onChange={(e) => {
              setSlugTouched(true)
              setSlug(e.target.value)
            }}
            size="small"
            fullWidth
            helperText={`content/${section}/${effectiveSlug || '…'}/index.md`}
          />
          <TextField
            select
            label="分区"
            value={section}
            onChange={(e) => setSection(e.target.value)}
            size="small"
            sx={{ width: 130, flexShrink: 0 }}
          >
            {sections.map((s) => (
              <MenuItem key={s} value={s}>
                {s}
              </MenuItem>
            ))}
          </TextField>
        </Box>
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <TextField
            label="日期"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            size="small"
            slotProps={{ inputLabel: { shrink: true } }}
            sx={{ width: 170, flexShrink: 0 }}
          />
          <Box sx={{ flex: 1 }}>
            <TagInput label="分类" value={categories} onChange={setCategories} placeholder="回车添加" />
          </Box>
        </Box>
        <TagInput label="标签" value={tags} onChange={setTags} placeholder="回车添加" />
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
          <FormControlLabel
            control={<Switch checked={draft} onChange={(e) => setDraft(e.target.checked)} />}
            label={<Typography variant="body2">草稿</Typography>}
            sx={{ mx: 0 }}
          />
          <FormControlLabel
            control={<Switch checked={withSubFile} onChange={(e) => setWithSubFile(e.target.checked)} />}
            label={<Typography variant="body2">使用子叶结构（chap1.md）</Typography>}
            sx={{ mx: 0 }}
          />
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose}>取消</Button>
        <Button variant="contained" disabled={!valid || busy} onClick={submit}>
          创建
        </Button>
      </DialogActions>
    </Dialog>
  )
}
