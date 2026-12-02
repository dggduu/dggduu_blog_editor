import { useMemo, useRef } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Chip from '@mui/material/Chip'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import CloseIcon from '@mui/icons-material/Close'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import SplitscreenOutlinedIcon from '@mui/icons-material/SplitscreenOutlined'
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined'
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined'
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined'
import TuneIcon from '@mui/icons-material/Tune'
import { MarkdownEditor, type MarkdownEditorHandle } from './MarkdownEditor'
import { MarkdownPreview } from './MarkdownPreview'
import { MetaPanel } from './MetaPanel'
import { SubFilesPanel } from './SubFilesPanel'
import { ImagesPanel } from './ImagesPanel'
import type { Doc, OptimizeOptions, PostDetail } from '../types'

export type ViewMode = 'edit' | 'split' | 'preview'
export type RailTab = 'meta' | 'subs' | 'images'

interface Props {
  detail: PostDetail
  docs: Record<string, Doc>
  activeKey: string
  editorValue: string
  onChangeEditor: (v: string) => void
  onSelectDoc: (key: string) => void
  onCloseDoc: (key: string) => void
  meta: Record<string, any>
  onMetaChange: (patch: Record<string, any>) => void
  rawMode: boolean
  onRawMode: (v: boolean) => void
  view: ViewMode
  onView: (v: ViewMode) => void
  rail: RailTab
  onRail: (v: RailTab) => void
  onSave: () => void
  onUploadImage: (file: File) => Promise<string>
  onUploadCover?: (file: File) => Promise<string>
  onCreateSub: () => void
  onRegisterSub: (name: string) => void
  onDeleteSub: (name: string) => void
  onReorderSubs: (order: string[]) => void
  onDeleteImage: (name: string) => void
  onUploadImages: (files: File[]) => void
  onOptimizeImages: (options: OptimizeOptions, names?: string[]) => Promise<void>
  autoWebp: boolean
  onAutoWebp: (v: boolean) => void
  onDeletePost: () => void
  onError: (msg: string) => void
  categoryOptions: string[]
  tagOptions: string[]
  saving: boolean
}

const fmt = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n))

export function EditorWorkspace(props: Props) {
  const {
    detail,
    docs,
    activeKey,
    editorValue,
    onChangeEditor,
    onSelectDoc,
    onCloseDoc,
    meta,
    onMetaChange,
    rawMode,
    onRawMode,
    view,
    onView,
    rail,
    onRail,
    onSave,
    onUploadImage,
    onUploadCover,
    onCreateSub,
    onRegisterSub,
    onDeleteSub,
    onReorderSubs,
    onDeleteImage,
    onUploadImages,
    onOptimizeImages,
    autoWebp,
    onAutoWebp,
    onDeletePost,
    onError,
    categoryOptions,
    tagOptions,
    saving,
  } = props

  const editorRef = useRef<MarkdownEditorHandle | null>(null)

  const tabs = useMemo(() => {
    const list: { key: string; label: string; dirty: boolean; closable: boolean }[] = [
      {
        key: 'main',
        label: detail.mainFile,
        dirty: docs.main ? docs.main.text !== docs.main.saved : false,
        closable: false,
      },
    ]
    for (const doc of Object.values(docs)) {
      if (doc.kind !== 'sub') continue
      list.push({ key: doc.name, label: doc.name, dirty: doc.text !== doc.saved, closable: true })
    }
    return list
  }, [docs, detail.mainFile])

  const activeDoc = rawMode && activeKey === 'main' ? docs.__raw__ : docs[activeKey]
  const previewContent = activeKey === 'main' ? (rawMode ? '' : docs.main?.text ?? '') : docs[activeKey]?.text ?? ''
  const isMain = activeKey === 'main'

  const insertImage = (name: string) => {
    editorRef.current?.insert(`![](${name})\n`)
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      {/* 标题区 */}
      <Box sx={{ px: { xs: 2, md: 3 }, pt: 2, pb: 1.25, borderBottom: 1, borderColor: 'divider', flexShrink: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              variant="h5"
              sx={{
                fontWeight: 600,
                lineHeight: 1.35,
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {String(meta.title ?? detail.slug)}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.75, flexWrap: 'wrap' }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'var(--md-sys-typescale-mono-font)' }}>
                {detail.section}/{detail.slug}
              </Typography>
              {detail.date && <Typography variant="caption" color="text.secondary">· {detail.date}</Typography>}
              {detail.categories.slice(0, 3).map((c) => (
                <Chip key={c} label={c} size="small" variant="outlined" sx={{ height: 20 }} />
              ))}
              <Chip
                icon={<AccountTreeOutlinedIcon sx={{ fontSize: 13 }} />}
                label={`${detail.includeOrder.length} 子叶`}
                size="small"
                variant="outlined"
                sx={{ height: 20 }}
              />
              <Chip label={`${fmt(detail.words)} 字`} size="small" variant="outlined" sx={{ height: 20 }} />
              {detail.draft && (
                <Chip label="草稿" size="small" sx={{ height: 20, bgcolor: 'warning.main', color: 'background.default' }} />
              )}
            </Box>
          </Box>
          <Tooltip title="删除文章（移动到回收目录）">
            <IconButton onClick={onDeletePost} sx={{ color: 'text.secondary' }}>
              <DeleteOutlineIcon />
            </IconButton>
          </Tooltip>
        </Box>

        {/* 文档标签 + 视图切换 */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1.5 }}>
          <Box className="tab-strip" sx={{ display: 'flex', gap: 0.5, overflowX: 'auto', flex: 1, minWidth: 0, pb: 0.25 }}>
            {tabs.map((t) => (
              <Box
                key={t.key}
                onClick={() => onSelectDoc(t.key)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.5,
                  pl: 1.25,
                  pr: t.closable ? 0.5 : 1.25,
                  py: 0.6,
                  borderRadius: '10px',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  bgcolor: activeKey === t.key ? 'var(--md-sys-color-secondary-container)' : 'transparent',
                  color: activeKey === t.key ? 'var(--md-sys-color-on-secondary-container)' : 'text.secondary',
                  '&:hover': {
                    bgcolor:
                      activeKey === t.key
                        ? 'var(--md-sys-color-secondary-container)'
                        : 'var(--md-sys-color-surface-container-high)',
                  },
                }}
              >
                <Typography sx={{ fontSize: '0.74rem', fontFamily: 'var(--md-sys-typescale-mono-font)' }}>
                  {t.label}
                </Typography>
                {t.dirty && (
                  <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'var(--md-sys-color-primary)' }} />
                )}
                {t.closable && (
                  <IconButton
                    size="small"
                    sx={{ p: 0.25 }}
                    onClick={(e) => {
                      e.stopPropagation()
                      onCloseDoc(t.key)
                    }}
                  >
                    <CloseIcon sx={{ fontSize: 13 }} />
                  </IconButton>
                )}
              </Box>
            ))}
            {isMain && (
              <Tooltip title={rawMode ? '返回可视化编辑' : '编辑完整源码（含 Frontmatter）'}>
                <Chip
                  label={rawMode ? '源码模式' : '源码'}
                  size="small"
                  variant={rawMode ? 'filled' : 'outlined'}
                  color={rawMode ? 'primary' : 'default'}
                  onClick={() => onRawMode(!rawMode)}
                  sx={{ ml: 0.5, height: 26, alignSelf: 'center' }}
                />
              </Tooltip>
            )}
          </Box>

          <ToggleButtonGroup
            size="small"
            exclusive
            value={view}
            onChange={(_, v) => v && onView(v)}
            sx={{ display: { xs: 'none', sm: 'flex' } }}
          >
            <ToggleButton value="edit" sx={{ px: 1.25 }}>
              <Tooltip title="仅编辑">
                <EditOutlinedIcon sx={{ fontSize: 17 }} />
              </Tooltip>
            </ToggleButton>
            <ToggleButton value="split" sx={{ px: 1.25 }}>
              <Tooltip title="分栏预览">
                <SplitscreenOutlinedIcon sx={{ fontSize: 17 }} />
              </Tooltip>
            </ToggleButton>
            <ToggleButton value="preview" sx={{ px: 1.25 }}>
              <Tooltip title="仅预览">
                <VisibilityOutlinedIcon sx={{ fontSize: 17 }} />
              </Tooltip>
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>
      </Box>

      {/* 主体 */}
      <Box sx={{ flex: 1, display: 'flex', minHeight: 0 }}>
        <Box sx={{ flex: 1, display: 'flex', minWidth: 0, minHeight: 0 }}>
          {view !== 'preview' && (
            <Box
              sx={{
                flex: view === 'split' ? '1 1 50%' : '1 1 100%',
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                bgcolor: 'var(--md-sys-color-surface-container-lowest)',
              }}
            >
              <MarkdownEditor
                ref={editorRef}
                value={editorValue}
                onChange={onChangeEditor}
                onSave={onSave}
                onUploadImage={onUploadImage}
                onError={onError}
                placeholder={
                  rawMode
                    ? '完整 Markdown 源码（含 Frontmatter）…'
                    : '开始写 Markdown…  可直接粘贴或拖入图片'
                }
              />
            </Box>
          )}
          {view !== 'edit' && !rawMode && (
            <Box
              sx={{
                flex: view === 'split' ? '1 1 50%' : '1 1 100%',
                minWidth: 0,
                overflowY: 'auto',
                borderLeft: view === 'split' ? 1 : 0,
                borderColor: 'divider',
                bgcolor: 'var(--md-sys-color-surface)',
              }}
            >
              <MarkdownPreview
                content={previewContent}
                section={detail.section}
                slug={detail.slug}
                subs={detail.subs}
              />
            </Box>
          )}
        </Box>

        {/* 右侧面板 */}
        <Box
          sx={{
            width: 330,
            flexShrink: 0,
            borderLeft: 1,
            borderColor: 'divider',
            display: { xs: 'none', lg: 'flex' },
            flexDirection: 'column',
            bgcolor: 'var(--md-sys-color-surface-container-low)',
            minHeight: 0,
          }}
        >
          <Tabs
            value={rail}
            onChange={(_, v) => onRail(v)}
            variant="fullWidth"
            sx={{ minHeight: 42, borderBottom: 1, borderColor: 'divider', flexShrink: 0 }}
          >
            <Tab value="subs" icon={<AccountTreeOutlinedIcon sx={{ fontSize: 16 }} />} iconPosition="start" label="子叶" />
            <Tab value="images" icon={<ImageOutlinedIcon sx={{ fontSize: 16 }} />} iconPosition="start" label="图片" />
            <Tab value="meta" icon={<TuneIcon sx={{ fontSize: 16 }} />} iconPosition="start" label="属性" />
          </Tabs>
          <Box sx={{ flex: 1, minHeight: 0 }}>
            {rail === 'subs' && (
              <SubFilesPanel
                subs={detail.subFiles}
                includeOrder={detail.includeOrder}
                activeName={activeKey}
                onOpen={(name) => onSelectDoc(name)}
                onCreate={onCreateSub}
                onRegister={onRegisterSub}
                onDelete={onDeleteSub}
                onReorder={onReorderSubs}
              />
            )}
            {rail === 'images' && (
              <ImagesPanel
                images={detail.images}
                onInsert={insertImage}
                onDelete={onDeleteImage}
                onUpload={onUploadImages}
                onOptimize={onOptimizeImages}
                autoWebp={autoWebp}
                onAutoWebp={onAutoWebp}
                uploading={saving}
              />
            )}
            {rail === 'meta' && (
              <MetaPanel
                meta={meta}
                onChange={onMetaChange}
                images={detail.images}
                format={detail.format}
                relPath={detail.relPath}
                words={detail.words}
                onUploadCover={onUploadCover}
              />
            )}
          </Box>
        </Box>
      </Box>
    </Box>
  )
}
