import { useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import AddIcon from '@mui/icons-material/Add'
import DragIndicatorIcon from '@mui/icons-material/DragIndicator'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined'
import PlaylistAddIcon from '@mui/icons-material/PlaylistAdd'
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined'
import type { SubFileInfo } from '../types'

interface Props {
  subs: SubFileInfo[]
  includeOrder: string[]
  activeName: string
  onOpen: (name: string) => void
  onCreate: () => void
  onRegister: (name: string) => void
  onDelete: (name: string) => void
  onReorder: (order: string[]) => void
}

const fmtSize = (n: number) => (n > 1024 ? `${(n / 1024).toFixed(1)} KB` : `${n} B`)

export function SubFilesPanel({ subs, includeOrder, activeName, onOpen, onCreate, onRegister, onDelete, onReorder }: Props) {
  const [dragName, setDragName] = useState<string | null>(null)
  const [overName, setOverName] = useState<string | null>(null)

  const registered = includeOrder.filter((n) => subs.some((s) => s.name === n))
  const unregistered = subs.filter((s) => !s.registered).map((s) => s.name)

  const handleDrop = (target: string) => {
    if (!dragName || dragName === target) {
      setDragName(null)
      setOverName(null)
      return
    }
    const next = [...registered]
    const from = next.indexOf(dragName)
    const to = next.indexOf(target)
    if (from < 0 || to < 0) return
    next.splice(from, 1)
    next.splice(to, 0, dragName)
    onReorder(next)
    setDragName(null)
    setOverName(null)
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      <Box sx={{ px: 2, pt: 1.5, pb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box sx={{ flex: 1 }}>
          <Typography variant="subtitle2">子叶</Typography>
          <Typography variant="caption" color="text.secondary">
            {registered.length} 个已注册 · {unregistered.length} 个未注册
          </Typography>
        </Box>
        <Button
          size="small"
          variant="contained"
          startIcon={<AddIcon />}
          onClick={onCreate}
          sx={{
            minHeight: 32,
            bgcolor: 'var(--md-sys-color-secondary-container)',
            color: 'var(--md-sys-color-on-secondary-container)',
            '&:hover': { bgcolor: 'var(--md-sys-color-secondary-container)', filter: 'brightness(0.96)' },
          }}
        >
          新建
        </Button>
      </Box>

      <Divider />

      <Box sx={{ flex: 1, overflowY: 'auto', px: 1, py: 1 }}>
        {registered.map((name, idx) => {
          const info = subs.find((s) => s.name === name)!
          return (
            <Box
              key={name}
              className="sub-row"
              data-dragging={dragName === name}
              data-over={overName === name && dragName !== name}
              draggable
              onDragStart={() => setDragName(name)}
              onDragEnd={() => {
                setDragName(null)
                setOverName(null)
              }}
              onDragOver={(e) => {
                e.preventDefault()
                setOverName(name)
              }}
              onDrop={(e) => {
                e.preventDefault()
                handleDrop(name)
              }}
              onClick={() => onOpen(name)}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.75,
                px: 1,
                py: 0.85,
                borderRadius: '12px',
                cursor: 'pointer',
                bgcolor: activeName === name ? 'var(--md-sys-color-secondary-container)' : 'transparent',
                color: activeName === name ? 'var(--md-sys-color-on-secondary-container)' : 'inherit',
              }}
            >
              <DragIndicatorIcon sx={{ fontSize: 16, color: 'text.disabled', cursor: 'grab' }} />
              <Typography
                variant="caption"
                sx={{ color: 'text.secondary', width: 16, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}
              >
                {idx + 1}
              </Typography>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography
                  sx={{
                    fontSize: '0.78rem',
                    fontFamily: 'var(--md-sys-typescale-mono-font)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {fmtSize(info.size)}
                </Typography>
              </Box>
              <Tooltip title="删除子文件">
                <IconButton
                  size="small"
                  onClick={(e) => {
                    e.stopPropagation()
                    onDelete(name)
                  }}
                >
                  <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Tooltip>
            </Box>
          )
        })}

        {unregistered.length > 0 && (
          <Box sx={{ mt: 1.5 }}>
            <Typography variant="caption" color="text.secondary" sx={{ px: 1.5, display: 'block', mb: 0.5 }}>
              未注册到主文件
            </Typography>
            {unregistered.map((name) => {
              const info = subs.find((s) => s.name === name)!
              return (
                <Box
                  key={name}
                  className="sub-row"
                  sx={{ display: 'flex', alignItems: 'center', gap: 0.75, px: 1, py: 0.75, borderRadius: '12px' }}
                >
                  <AccountTreeOutlinedIcon sx={{ fontSize: 16, color: 'text.disabled' }} />
                  <Typography
                    variant="caption"
                    sx={{
                      flex: 1,
                      fontFamily: 'var(--md-sys-typescale-mono-font)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {name}
                  </Typography>
                  <Chip label="未注册" size="small" variant="outlined" sx={{ height: 18, fontSize: '0.65rem' }} />
                  <Tooltip title="写入 include 短代码">
                    <IconButton size="small" onClick={() => onRegister(name)}>
                      <PlaylistAddIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="打开">
                    <IconButton size="small" onClick={() => onOpen(name)}>
                      <OpenInNewIcon sx={{ fontSize: 15 }} />
                    </IconButton>
                  </Tooltip>
                  <Typography variant="caption" color="text.secondary">
                    {fmtSize(info.size)}
                  </Typography>
                </Box>
              )
            })}
          </Box>
        )}

        {!subs.length && (
          <Box sx={{ textAlign: 'center', py: 5, px: 2 }}>
            <AccountTreeOutlinedIcon sx={{ fontSize: 30, color: 'text.disabled', mb: 1 }} />
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
              还没有子叶文件
            </Typography>
            <Button size="small" variant="outlined" startIcon={<AddIcon />} onClick={onCreate}>
              创建第一个子叶
            </Button>
          </Box>
        )}
      </Box>

      <Divider />
      <Box sx={{ p: 1.5 }}>
        <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.6, display: 'block' }}>
          子文件会以 <code>{'{{% include "x.md" %}}'}</code> 的形式自动写入主文件；拖动可调整顺序。
        </Typography>
      </Box>
    </Box>
  )
}
