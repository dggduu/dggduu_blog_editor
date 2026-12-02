import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Box from '@mui/material/Box'
import { ThemeProvider } from '@mui/material/styles'
import CssBaseline from '@mui/material/CssBaseline'
import GlobalStyles from '@mui/material/GlobalStyles'
import Drawer from '@mui/material/Drawer'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogActions from '@mui/material/DialogActions'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Snackbar from '@mui/material/Snackbar'
import Alert from '@mui/material/Alert'
import Typography from '@mui/material/Typography'
import LinearProgress from '@mui/material/LinearProgress'

import { api } from './api'
import type { Config, Doc, OptimizeOptions, PostDetail, PostSummary } from './types'
import { buildTheme, cssVars, DEFAULT_SEED, normalizeSeed, type ThemeMode } from './theme'
import { TopBar } from './components/TopBar'
import { PostDrawer } from './components/PostDrawer'
import { EditorWorkspace, type RailTab, type ViewMode } from './components/EditorWorkspace'
import { EmptyState } from './components/EmptyState'
import { NewPostDialog, type NewPostInput } from './components/NewPostDialog'
import { SettingsDialog } from './components/SettingsDialog'
import { SetupScreen } from './components/SetupScreen'
import './styles.css'

const MODE_KEY = 'hugo-editor-mode'
const SEED_KEY = 'hugo-editor-seed'
const AUTOSAVE_KEY = 'hugo-editor-autosave'
const WEBP_KEY = 'hugo-editor-auto-webp'

const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e))

const fmtBytes = (n: number) =>
  n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`

const fileToDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('读取图片失败'))
    reader.readAsDataURL(file)
  })

const stamp = () => {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
}

export default function App() {
  const [mode, setMode] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(MODE_KEY)
    if (saved === 'light' || saved === 'dark') return saved
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  })
  const [seed, setSeed] = useState(() => normalizeSeed(localStorage.getItem(SEED_KEY) ?? DEFAULT_SEED))
  const theme = useMemo(() => buildTheme(mode, seed), [mode, seed])

  const [config, setConfig] = useState<Config | null>(null)
  const [posts, setPosts] = useState<PostSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [section, setSection] = useState('post')
  const [category, setCategory] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const [detail, setDetail] = useState<PostDetail | null>(null)
  const [docs, setDocs] = useState<Record<string, Doc>>({})
  const [activeKey, setActiveKey] = useState('main')
  const [meta, setMeta] = useState<Record<string, any>>({})
  const [metaSaved, setMetaSaved] = useState('{}')
  const [rawMode, setRawMode] = useState(false)
  const [view, setView] = useState<ViewMode>('split')
  const [rail, setRail] = useState<RailTab>('subs')

  const [saving, setSaving] = useState(false)
  const [busy, setBusy] = useState(false)
  const [snack, setSnack] = useState<{ msg: string; sev: 'success' | 'error' | 'info' } | null>(null)
  const [newOpen, setNewOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [subOpen, setSubOpen] = useState(false)
  const [subName, setSubName] = useState('')
  const [autoSave, setAutoSave] = useState(() => localStorage.getItem(AUTOSAVE_KEY) === '1')
  const [autoWebp, setAutoWebp] = useState(() => localStorage.getItem(WEBP_KEY) !== '0')

  const toast = useCallback((msg: string, sev: 'success' | 'error' | 'info' = 'success') => {
    setSnack({ msg, sev })
  }, [])

  const dirty = useMemo(() => {
    if (!detail) return false
    const docDirty = Object.values(docs).some((d) => d && d.text !== d.saved)
    return docDirty || JSON.stringify(meta) !== metaSaved
  }, [docs, meta, metaSaved, detail])

  const categoryOptions = useMemo(
    () => [...new Set(posts.flatMap((p) => p.categories))].sort((a, b) => a.localeCompare(b, 'zh')),
    [posts],
  )
  const tagOptions = useMemo(
    () => [...new Set(posts.flatMap((p) => p.tags))].sort((a, b) => a.localeCompare(b, 'zh')),
    [posts],
  )

  const refreshQuiet = useCallback(async () => {
    try {
      const r = await api.posts()
      setPosts(r.posts)
    } catch (e) {
      toast(errMsg(e), 'error')
    }
  }, [toast])

  const bootstrap = useCallback(async () => {
    setLoading(true)
    try {
      const c = await api.config()
      setConfig(c)
      if (c.needsSetup) {
        setPosts([])
        return
      }
      if (c.sections.length && !c.sections.includes('post')) setSection(c.sections[0])
      const r = await api.posts()
      setPosts(r.posts)
    } catch (e) {
      toast(errMsg(e), 'error')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void bootstrap()
  }, [bootstrap])

  useEffect(() => {
    localStorage.setItem(MODE_KEY, mode)
    document.documentElement.style.background = buildTheme(mode, seed).palette.background.default
  }, [mode, seed])

  useEffect(() => {
    localStorage.setItem(SEED_KEY, seed)
  }, [seed])

  useEffect(() => {
    localStorage.setItem(AUTOSAVE_KEY, autoSave ? '1' : '0')
  }, [autoSave])

  useEffect(() => {
    localStorage.setItem(WEBP_KEY, autoWebp ? '1' : '0')
  }, [autoWebp])

  const applyDetail = useCallback((d: PostDetail) => {
    setDetail(d)
    setDocs({ main: { kind: 'main', name: d.mainFile, text: d.body, saved: d.body } })
    setActiveKey('main')
    setMeta(d.frontmatter ?? {})
    setMetaSaved(JSON.stringify(d.frontmatter ?? {}))
    setRawMode(false)
  }, [])

  const applyDetailPreserve = useCallback((d: PostDetail) => {
    setDetail(d)
    setDocs((prev) => {
      const next: Record<string, Doc> = { ...prev }
      next.main = { kind: 'main', name: d.mainFile, text: d.body, saved: d.body }
      for (const s of d.subs) {
        const cur = next[s.name]
        if (cur && cur.text === cur.saved) {
          next[s.name] = { kind: 'sub', name: s.name, text: s.content, saved: s.content }
        }
      }
      for (const key of Object.keys(next)) {
        if (key === 'main') continue
        if (!d.subs.some((s) => s.name === key)) delete next[key]
      }
      delete next.__raw__
      return next
    })
    setMeta(d.frontmatter ?? {})
    setMetaSaved(JSON.stringify(d.frontmatter ?? {}))
    setRawMode(false)
  }, [])

  /** 图片优化后：刷新正文引用，未改动的子文档同步为磁盘内容 */
  const applyDetailAfterImageOp = useCallback((d: PostDetail) => {
    setDetail(d)
    setDocs((prev) => {
      const next: Record<string, Doc> = { ...prev }
      next.main = { kind: 'main', name: d.mainFile, text: d.body, saved: d.body }
      for (const s of d.subs) {
        const cur = next[s.name]
        if (cur && cur.text === cur.saved) {
          next[s.name] = { kind: 'sub', name: s.name, text: s.content, saved: s.content }
        }
      }
      for (const key of Object.keys(next)) {
        if (key === 'main') continue
        if (!d.subs.some((s) => s.name === key)) delete next[key]
      }
      delete next.__raw__
      return next
    })
    setMeta(d.frontmatter ?? {})
    setMetaSaved(JSON.stringify(d.frontmatter ?? {}))
    setRawMode(false)
  }, [])

  const openPost = useCallback(
    async (p: PostSummary) => {
      if (dirty && !window.confirm('当前文章有未保存的修改，确定放弃并切换？')) return
      try {
        const d = await api.post(p.section, p.slug)
        applyDetail(d)
        setSelectedId(d.id)
        setDrawerOpen(false)
      } catch (e) {
        toast(errMsg(e), 'error')
      }
    },
    [applyDetail, dirty, toast],
  )

  const editorValue = rawMode && activeKey === 'main' ? docs.__raw__?.text ?? '' : docs[activeKey]?.text ?? ''

  /** 打开文档标签；子叶首次打开时从详情里懒加载内容 */
  const openDoc = useCallback(
    (key: string) => {
      if (key !== 'main') setRawMode(false)
      setActiveKey(key)
      if (key === 'main') return
      setDocs((prev) => {
        if (prev[key]) return prev
        const sub = detail?.subs.find((s) => s.name === key)
        if (!sub) return prev
        return { ...prev, [key]: { kind: 'sub', name: key, text: sub.content, saved: sub.content } }
      })
    },
    [detail],
  )

  const changeEditor = (v: string) => {
    if (rawMode && activeKey === 'main') {
      setDocs((prev) => ({
        ...prev,
        __raw__: { kind: 'main', name: '__raw__', text: v, saved: prev.__raw__?.saved ?? '' },
      }))
    } else {
      setDocs((prev) => (prev[activeKey] ? { ...prev, [activeKey]: { ...prev[activeKey], text: v } } : prev))
    }
  }

  const toggleRaw = async (on: boolean) => {
    if (!detail) return
    if (!on) {
      setRawMode(false)
      return
    }
    try {
      const r = await api.render({
        section: detail.section,
        slug: detail.slug,
        frontmatter: meta,
        body: docs.main?.text ?? '',
      })
      setDocs((prev) => ({ ...prev, __raw__: { kind: 'main', name: '__raw__', text: r.raw, saved: r.raw } }))
      setRawMode(true)
    } catch (e) {
      toast(errMsg(e), 'error')
    }
  }

  const save = useCallback(
    async (opts: { silent?: boolean } = {}) => {
      if (!detail || saving) return
      setSaving(true)
      try {
        if (rawMode && activeKey === 'main') {
          const rawDoc = docs.__raw__
          if (!rawDoc) return
          const d = await api.savePost(detail.section, detail.slug, { raw: rawDoc.text })
          setDetail(d)
          setDocs((prev) => {
            const next: Record<string, Doc> = {
              ...prev,
              __raw__: { kind: 'main', name: '__raw__', text: rawDoc.text, saved: rawDoc.text },
              main: { kind: 'main', name: d.mainFile, text: d.body, saved: d.body },
            }
            return next
          })
          setMeta(d.frontmatter ?? {})
          setMetaSaved(JSON.stringify(d.frontmatter ?? {}))
        } else if (activeKey !== 'main') {
          const doc = docs[activeKey]
          if (!doc) return
          await api.saveSub({ section: detail.section, slug: detail.slug, name: doc.name, content: doc.text })
          setDocs((prev) => ({ ...prev, [activeKey]: { ...prev[activeKey], saved: doc.text } }))
          setDetail((prev) =>
            prev ? { ...prev, subs: prev.subs.map((s) => (s.name === doc.name ? { ...s, content: doc.text } : s)) } : prev,
          )
        } else {
          const doc = docs.main
          if (!doc) return
          const d = await api.savePost(detail.section, detail.slug, { frontmatter: meta, body: doc.text })
          setDocs((prev) => {
            const next: Record<string, Doc> = { ...prev, main: { ...prev.main, saved: prev.main.text } }
            delete next.__raw__
            return next
          })
          setDetail(d)
          setMeta(d.frontmatter ?? {})
          setMetaSaved(JSON.stringify(d.frontmatter ?? {}))
        }
        if (!opts.silent) toast('已保存')
        void refreshQuiet()
      } catch (e) {
        toast(errMsg(e), 'error')
      } finally {
        setSaving(false)
      }
    },
    [activeKey, detail, docs, meta, rawMode, refreshQuiet, saving, toast],
  )

  const saveRef = useRef(save)
  saveRef.current = save

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        void saveRef.current()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const onUnload = (e: BeforeUnloadEvent) => {
      if (!dirty) return
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onUnload)
    return () => window.removeEventListener('beforeunload', onUnload)
  }, [dirty])

  useEffect(() => {
    if (!autoSave || !dirty || !detail) return
    const t = setTimeout(() => {
      void saveRef.current({ silent: true })
    }, 1800)
    return () => clearTimeout(t)
  }, [autoSave, dirty, docs, meta, detail])

  const uploadImage = useCallback(
    async (file: File): Promise<string> => {
      if (!detail) throw new Error('请先选择文章')
      const dataUrl = await fileToDataUrl(file)
      const ext = (file.type.split('/')[1] || 'png').replace('jpeg', 'jpg')
      const generic = !file.name || /^image\.(png|jpe?g|webp)$/i.test(file.name)
      const filename = generic ? `pasted-${stamp()}.${ext}` : file.name
      const r = await api.upload({
        section: detail.section,
        slug: detail.slug,
        filename,
        data: dataUrl,
        convert: autoWebp,
        quality: 88,
        maxWidth: 1600,
      })
      setDetail((prev) =>
        prev
          ? {
              ...prev,
              images: [...prev.images.filter((i) => i.name !== r.image.name), r.image].sort((a, b) =>
                a.name.localeCompare(b.name),
              ),
            }
          : prev,
      )
      return r.name
    },
    [detail, autoWebp],
  )

  const uploadImages = async (files: File[]) => {
    let ok = 0
    for (const f of files) {
      try {
        await uploadImage(f)
        ok++
      } catch (e) {
        toast(errMsg(e), 'error')
      }
    }
    if (ok) toast(`已上传 ${ok} 张图片`)
  }

  const deleteImage = async (name: string) => {
    if (!detail) return
    if (!window.confirm(`删除图片 ${name}？`)) return
    try {
      await api.deleteImage({ section: detail.section, slug: detail.slug, name })
      setDetail((prev) => (prev ? { ...prev, images: prev.images.filter((i) => i.name !== name) } : prev))
      toast('已删除图片')
    } catch (e) {
      toast(errMsg(e), 'error')
    }
  }

  const optimizeImages = async (options: OptimizeOptions, names?: string[]) => {
    if (!detail) return
    if (dirty) await saveRef.current({ silent: true })
    try {
      const r = await api.optimizeImages({
        section: detail.section,
        slug: detail.slug,
        names: names ?? null,
        options,
      })
      applyDetailAfterImageOp(r.detail)
      if (r.optimized) toast(`已优化 ${r.optimized} 张，节省 ${fmtBytes(r.saved)}`)
      else if (r.failed) toast(`有 ${r.failed} 张处理失败`, 'error')
      else toast('这些图片已是较优体积', 'info')
      void refreshQuiet()
    } catch (e) {
      toast(errMsg(e), 'error')
    }
  }

  const createSub = async () => {
    if (!detail) return
    const name = subName.trim() || `chap${detail.subFiles.length + 1}.md`
    try {
      const d = await api.createSub({
        section: detail.section,
        slug: detail.slug,
        name,
        mainBody: docs.main?.text ?? '',
      })
      const finalName = name.endsWith('.md') ? name : `${name}.md`
      applyDetailPreserve(d)
      const created = d.subs.find((s) => s.name === finalName)
      if (created) {
        setDocs((prev) => ({
          ...prev,
          [finalName]: { kind: 'sub', name: finalName, text: created.content, saved: created.content },
        }))
      }
      setActiveKey(finalName)
      setSubOpen(false)
      setSubName('')
      toast('已创建子文件并写入 include')
      void refreshQuiet()
    } catch (e) {
      toast(errMsg(e), 'error')
    }
  }

  const deleteSub = async (name: string) => {
    if (!detail) return
    if (!window.confirm(`删除子文件 ${name}？主文件中的 include 也会被移除（文件会移到回收目录）。`)) return
    try {
      const d = await api.deleteSub({
        section: detail.section,
        slug: detail.slug,
        name,
        mainBody: docs.main?.text ?? '',
      })
      applyDetailPreserve(d)
      if (activeKey === name) setActiveKey('main')
      toast('已删除子文件')
      void refreshQuiet()
    } catch (e) {
      toast(errMsg(e), 'error')
    }
  }

  const registerSub = async (name: string) => {
    if (!detail) return
    try {
      const d = await api.registerInclude({
        section: detail.section,
        slug: detail.slug,
        name,
        mainBody: docs.main?.text ?? '',
      })
      applyDetailPreserve(d)
      toast(`已注册 ${name}`)
    } catch (e) {
      toast(errMsg(e), 'error')
    }
  }

  const reorderSubs = async (order: string[]) => {
    if (!detail) return
    try {
      const d = await api.reorderIncludes({
        section: detail.section,
        slug: detail.slug,
        order,
        mainBody: docs.main?.text ?? '',
      })
      applyDetailPreserve(d)
    } catch (e) {
      toast(errMsg(e), 'error')
    }
  }

  const createPost = async (input: NewPostInput) => {
    setBusy(true)
    try {
      const d = await api.createPost(input)
      setNewOpen(false)
      await refreshQuiet()
      applyDetail(d)
      setSelectedId(d.id)
      toast('文章已创建')
    } catch (e) {
      toast(errMsg(e), 'error')
    } finally {
      setBusy(false)
    }
  }

  const deletePost = async () => {
    if (!detail) return
    if (!window.confirm(`删除《${detail.title}》？\n整个目录会移动到 content/.editor-trash，可从那里恢复。`)) return
    try {
      await api.deletePost(detail.section, detail.slug)
      setDetail(null)
      setSelectedId(null)
      setDocs({})
      await refreshQuiet()
      toast('已移动到回收目录')
    } catch (e) {
      toast(errMsg(e), 'error')
    }
  }

  const applyRoot = async (root: string) => {
    setBusy(true)
    try {
      const c = await api.setRoot(root)
      setConfig(c)
      setSettingsOpen(false)
      setDetail(null)
      setSelectedId(null)
      setDocs({})
      setPosts([])
      const r = await api.posts()
      setPosts(r.posts)
      toast('站点目录已切换')
    } finally {
      setBusy(false)
    }
  }

  const closeDoc = (key: string) => {
    const doc = docs[key]
    if (!doc) return
    if (doc.text !== doc.saved && !window.confirm(`${key} 有未保存的修改，确定关闭？`)) return
    setDocs((prev) => {
      const next = { ...prev }
      delete next[key]
      return next
    })
    if (activeKey === key) setActiveKey('main')
  }

  const drawerContent = (
    <PostDrawer
      posts={posts}
      sections={config?.sections ?? []}
      loading={loading}
      query={query}
      onQuery={setQuery}
      section={section}
      onSection={setSection}
      category={category}
      onCategory={setCategory}
      selectedId={selectedId}
      onSelect={(p) => void openPost(p)}
      onRefresh={() => void refreshQuiet()}
      onNew={() => setNewOpen(true)}
    />
  )

  const snackbar = (
    <Snackbar
      open={!!snack}
      autoHideDuration={3200}
      onClose={() => setSnack(null)}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      <Alert onClose={() => setSnack(null)} severity={snack?.sev ?? 'info'} variant="standard" sx={{ minWidth: 240 }}>
        <Typography variant="body2" component="span">
          {snack?.msg}
        </Typography>
      </Alert>
    </Snackbar>
  )

  if (config?.needsSetup) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <GlobalStyles styles={{ ':root': cssVars(mode, seed) }} />
        <SetupScreen onApply={applyRoot} busy={busy} />
        {snackbar}
      </ThemeProvider>
    )
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <GlobalStyles styles={{ ':root': cssVars(mode, seed) }} />
      <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
        <TopBar
          siteTitle={config?.siteTitle || config?.root}
          mode={mode}
          seed={seed}
          onSeed={setSeed}
          coverUrl={detail?.cover || undefined}
          onThemeError={(m) => toast(m, 'error')}
          onToggleTheme={() => setMode(mode === 'dark' ? 'light' : 'dark')}
          onMenu={() => setDrawerOpen(true)}
          onSettings={() => setSettingsOpen(true)}
          onSave={() => void save()}
          dirty={dirty}
          saving={saving}
          disabled={!detail}
          autoSave={autoSave}
          onToggleAutoSave={() => setAutoSave((v) => !v)}
        />

        {loading && <LinearProgress sx={{ height: 2 }} />}

        <Box sx={{ flex: 1, display: 'flex', minHeight: 0 }}>
          <Box
            sx={{
              width: 340,
              flexShrink: 0,
              borderRight: 1,
              borderColor: 'divider',
              bgcolor: 'var(--md-sys-color-surface-container-low)',
              display: { xs: 'none', md: 'block' },
            }}
          >
            {drawerContent}
          </Box>

          <Box sx={{ flex: 1, minWidth: 0, minHeight: 0 }}>
            {detail ? (
              <EditorWorkspace
                detail={detail}
                docs={docs}
                activeKey={activeKey}
                editorValue={editorValue}
                onChangeEditor={changeEditor}
                onSelectDoc={openDoc}
                onCloseDoc={closeDoc}
                meta={meta}
                onMetaChange={(patch) => setMeta((prev) => ({ ...prev, ...patch }))}
                rawMode={rawMode}
                onRawMode={(v) => void toggleRaw(v)}
                view={view}
                onView={setView}
                rail={rail}
                onRail={setRail}
                onSave={() => void save()}
                onUploadImage={uploadImage}
                onUploadCover={uploadImage}
                onCreateSub={() => {
                  setSubName(`chap${detail.subFiles.length + 1}.md`)
                  setSubOpen(true)
                }}
                onRegisterSub={(n) => void registerSub(n)}
                onDeleteSub={(n) => void deleteSub(n)}
                onReorderSubs={(o) => void reorderSubs(o)}
                onDeleteImage={(n) => void deleteImage(n)}
                onUploadImages={(files) => void uploadImages(files)}
                onOptimizeImages={optimizeImages}
                autoWebp={autoWebp}
                onAutoWebp={setAutoWebp}
                onDeletePost={() => void deletePost()}
                onError={(m) => toast(m, 'error')}
                categoryOptions={categoryOptions}
                tagOptions={tagOptions}
                saving={saving}
              />
            ) : (
              <EmptyState onNew={() => setNewOpen(true)} onSettings={() => setSettingsOpen(true)} siteRoot={config?.contentDir} />
            )}
          </Box>
        </Box>

        <Drawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          slotProps={{ paper: { sx: { width: 320, bgcolor: 'var(--md-sys-color-surface-container-low)' } } }}
        >
          {drawerContent}
        </Drawer>

        <NewPostDialog
          open={newOpen}
          onClose={() => setNewOpen(false)}
          onSubmit={(input) => void createPost(input)}
          sections={config?.sections ?? ['post']}
          defaultSection={section}
          busy={busy}
        />

        <SettingsDialog
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          config={config}
          onApply={applyRoot}
          busy={busy}
        />

        <Dialog open={subOpen} onClose={() => setSubOpen(false)} maxWidth="xs" fullWidth>
          <DialogTitle>新建子叶文件</DialogTitle>
          <DialogContent>
            <DialogContentText sx={{ fontSize: '0.82rem', mb: 2 }}>
              会在文章目录下创建该 Markdown，并自动把 <code>{'{{% include "文件名" %}}'}</code> 写入主文件末尾。
            </DialogContentText>
            <TextField
              autoFocus
              fullWidth
              size="small"
              label="文件名"
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              helperText={`content/${detail?.relPath.replace(/\/[^/]+$/, '') ?? ''}/${subName || 'chap1.md'}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void createSub()
              }}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setSubOpen(false)}>取消</Button>
            <Button variant="contained" onClick={() => void createSub()}>
              创建
            </Button>
          </DialogActions>
        </Dialog>

        {snackbar}
      </Box>
    </ThemeProvider>
  )
}
