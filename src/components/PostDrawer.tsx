import { useMemo, useState } from 'react'
import Box from '@mui/material/Box'
import InputBase from '@mui/material/InputBase'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import SearchIcon from '@mui/icons-material/Search'
import RefreshIcon from '@mui/icons-material/Refresh'
import AddIcon from '@mui/icons-material/Add'
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined'
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined'
import type { PostSummary } from '../types'

interface Props {
  posts: PostSummary[]
  sections: string[]
  loading: boolean
  query: string
  onQuery: (v: string) => void
  section: string
  onSection: (v: string) => void
  category: string | null
  onCategory: (v: string | null) => void
  selectedId: string | null
  onSelect: (p: PostSummary) => void
  onRefresh: () => void
  onNew: () => void
}

export function PostDrawer({
  posts,
  sections,
  loading,
  query,
  onQuery,
  section,
  onSection,
  category,
  onCategory,
  selectedId,
  onSelect,
  onRefresh,
  onNew,
}: Props) {
  const [showAllCats, setShowAllCats] = useState(false)

  const categories = useMemo(() => {
    const map = new Map<string, number>()
    for (const p of posts) {
      if (section !== 'all' && p.section !== section) continue
      for (const c of p.categories) map.set(c, (map.get(c) ?? 0) + 1)
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1])
  }, [posts, section])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return posts.filter((p) => {
      if (section !== 'all' && p.section !== section) return false
      if (category && !p.categories.includes(category)) return false
      if (!q) return true
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)) ||
        p.categories.some((c) => c.toLowerCase().includes(q))
      )
    })
  }, [posts, query, section, category])

  const visibleCats = showAllCats ? categories : categories.slice(0, 8)

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      <Box sx={{ px: 2, pt: 1.5, pb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography variant="subtitle2" sx={{ flex: 1, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
          文章
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {filtered.length}
          {filtered.length !== posts.length ? ` / ${posts.length}` : ''}
        </Typography>
        <Tooltip title="重新扫描">
          <IconButton size="small" onClick={onRefresh}>
            <RefreshIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="新建文章">
          <IconButton size="small" onClick={onNew}>
            <AddIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      <Box sx={{ px: 2, pb: 1 }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            px: 1.5,
            height: 40,
            borderRadius: 999,
            bgcolor: 'var(--md-sys-color-surface-container-high)',
            border: '1px solid transparent',
            transition: 'border-color .15s',
            '&:focus-within': { borderColor: 'var(--md-sys-color-primary)' },
          }}
        >
          <SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} />
          <InputBase
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder="搜索标题 / 标签 / 摘要"
            sx={{ flex: 1, fontSize: '0.82rem' }}
          />
          {loading && <CircularProgress size={14} />}
        </Box>
      </Box>

      {sections.length > 1 && (
        <Box sx={{ px: 2, pb: 0.75, display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
          <Chip
            label="全部"
            size="small"
            onClick={() => {
              onSection('all')
              onCategory(null)
            }}
            variant={section === 'all' ? 'filled' : 'outlined'}
            color={section === 'all' ? 'secondary' : 'default'}
          />
          {sections.map((s) => (
            <Chip
              key={s}
              label={s}
              size="small"
              onClick={() => {
                onSection(s)
                onCategory(null)
              }}
              variant={section === s ? 'filled' : 'outlined'}
              color={section === s ? 'secondary' : 'default'}
            />
          ))}
        </Box>
      )}

      {categories.length > 0 && (
        <Box sx={{ px: 2, pb: 1, display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
          {visibleCats.map(([name, count]) => (
            <Chip
              key={name}
              label={`${name} ${count}`}
              size="small"
              variant={category === name ? 'filled' : 'outlined'}
              color={category === name ? 'primary' : 'default'}
              onClick={() => onCategory(category === name ? null : name)}
              sx={{ fontSize: '0.7rem' }}
            />
          ))}
          {categories.length > 8 && (
            <Chip
              label={showAllCats ? '收起' : `+${categories.length - 8}`}
              size="small"
              variant="outlined"
              onClick={() => setShowAllCats((v) => !v)}
              sx={{ fontSize: '0.7rem' }}
            />
          )}
        </Box>
      )}

      <Box sx={{ flex: 1, overflowY: 'auto', px: 1, pb: 2 }}>
        {filtered.map((p) => {
          const selected = p.id === selectedId
          return (
            <Box
              key={p.id}
              className="post-row"
              data-selected={selected}
              onClick={() => onSelect(p)}
              sx={{
                px: 1.5,
                py: 1.25,
                mb: 0.5,
                borderRadius: '14px',
                cursor: 'pointer',
                position: 'relative',
              }}
            >
              <Typography
                sx={{
                  fontSize: '0.84rem',
                  fontWeight: 500,
                  lineHeight: 1.45,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                {p.title || p.slug}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.6, flexWrap: 'wrap' }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                  {p.date || '—'}
                </Typography>
                {p.categories.slice(0, 2).map((c) => (
                  <Typography key={c} variant="caption" color="text.secondary" sx={{ opacity: 0.9 }}>
                    #{c}
                  </Typography>
                ))}
                {p.subFiles.length > 0 && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25, color: 'text.secondary' }}>
                    <AccountTreeOutlinedIcon sx={{ fontSize: 13 }} />
                    <Typography variant="caption">{p.subFiles.length}</Typography>
                  </Box>
                )}
                {p.draft && (
                  <Typography variant="caption" sx={{ color: 'warning.main', fontWeight: 600 }}>
                    草稿
                  </Typography>
                )}
              </Box>
            </Box>
          )
        })}
        {!filtered.length && !loading && (
          <Box sx={{ textAlign: 'center', py: 6, px: 2 }}>
            <DescriptionOutlinedIcon sx={{ fontSize: 32, color: 'text.disabled', mb: 1 }} />
            <Typography variant="body2" color="text.secondary">
              没有匹配的文章
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  )
}
