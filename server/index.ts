import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  createPost,
  createSubFile,
  deleteImage,
  deletePost,
  deleteSubFile,
  findMainPath,
  listSections,
  readPost,
  registerInclude,
  resolveMediaPath,
  saveImage,
  savePost,
  saveSubFile,
  scanPosts,
  setIncludeOrder,
} from './content'
import { parseDoc, serializeDoc } from './frontmatter'
import { optimizeImages } from './images'
import TOML from '@iarna/toml'
import * as yaml from 'js-yaml'

const args = process.argv.slice(2)
const flags = new Set<string>()
const options: Record<string, string> = {}
const positional: string[] = []
for (let i = 0; i < args.length; i++) {
  const a = args[i]
  if (!a.startsWith('--')) {
    positional.push(a)
    continue
  }
  const body = a.slice(2)
  const eq = body.indexOf('=')
  if (eq >= 0) {
    options[body.slice(0, eq)] = body.slice(eq + 1)
  } else if (args[i + 1] && !args[i + 1].startsWith('--')) {
    options[body] = args[++i]
  } else {
    flags.add(body)
  }
}
const flag = (name: string) => flags.has(name)
const option = (name: string) => options[name]

const CONFIG_FILE = path.join(import.meta.dir, '..', '.editor-config.json')

interface RuntimeConfig {
  root: string
  contentDir: string
}

function readSiteTitle(root: string): string {
  const candidates = ['hugo.yaml', 'hugo.yml', 'hugo.toml', 'config.yaml', 'config.yml', 'config.toml']
  for (const name of candidates) {
    const file = path.join(root, name)
    if (!fs.existsSync(file)) continue
    try {
      const text = fs.readFileSync(file, 'utf8')
      const data: any = name.endsWith('.toml') ? TOML.parse(text) : yaml.load(text, { schema: yaml.JSON_SCHEMA })
      if (!data || typeof data !== 'object') continue
      const lang = data.defaultContentLanguage ?? data.DefaultContentLanguage
      const localized = lang && data.languages?.[lang]?.title
      const title = localized || data.title || ''
      if (title) return String(title)
    } catch {
      /* ignore */
    }
  }
  return ''
}

function isHugoSite(dir: string) {
  return ['hugo.toml', 'hugo.yaml', 'hugo.yml', 'config.toml', 'config.yaml', 'config.yml'].some((f) =>
    fs.existsSync(path.join(dir, f)),
  )
}

function detectRoot(start: string): string | null {
  let cur = path.resolve(start)
  for (let i = 0; i < 8; i++) {
    if (isHugoSite(cur) && fs.existsSync(path.join(cur, 'content'))) return cur
    const parent = path.dirname(cur)
    if (parent === cur) break
    cur = parent
  }
  return null
}

function normalizeRoot(input: string): RuntimeConfig {
  const p = path.resolve(input)
  if (!fs.existsSync(p)) throw new Error(`目录不存在：${p}`)
  const looksLikeContent =
    path.basename(p).toLowerCase() === 'content' ||
    (!fs.existsSync(path.join(p, 'content')) && fs.existsSync(path.join(p, 'post')))
  if (looksLikeContent) return { root: path.dirname(p), contentDir: p }
  const content = path.join(p, 'content')
  if (fs.existsSync(content)) return { root: p, contentDir: content }
  return { root: p, contentDir: p }
}

function loadConfig(): RuntimeConfig | null {
  const fromArg = option('root') ?? positional[0]
  if (fromArg) return normalizeRoot(fromArg)
  if (process.env.HUGO_ROOT) return normalizeRoot(process.env.HUGO_ROOT)
  try {
    const saved = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'))
    if (saved?.root && fs.existsSync(saved.root)) return normalizeRoot(saved.root)
  } catch {
    /* ignore */
  }
  const detected = detectRoot(path.join(import.meta.dir, '..', '..')) ?? detectRoot(process.cwd())
  if (detected) return normalizeRoot(detected)
  return null
}

const EMPTY_CONFIG: RuntimeConfig = { root: '', contentDir: '' }
let config = loadConfig() ?? EMPTY_CONFIG
const hasSite = () => !!config.contentDir && fs.existsSync(config.contentDir)

function persistConfig() {
  if (!config.root) return
  try {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify({ root: config.root }, null, 2), 'utf8')
  } catch {
    /* ignore */
  }
}

/** 目录是否是可用的 Hugo 站点（或 content 目录） */
function isUsableSite(dir: string) {
  if (!fs.existsSync(dir)) return false
  try {
    if (!fs.statSync(dir).isDirectory()) return false
  } catch {
    return false
  }
  return path.basename(dir).toLowerCase() === 'content' || fs.existsSync(path.join(dir, 'content'))
}

const IGNORED_DIRS = new Set(['node_modules', 'System Volume Information', '$RECYCLE.BIN', 'Windows', 'Program Files', 'Program Files (x86)'])

function listDrives() {
  if (process.platform !== 'win32') return []
  const out: string[] = []
  for (let c = 65; c <= 90; c++) {
    const d = `${String.fromCharCode(c)}:\\`
    if (fs.existsSync(d)) out.push(d)
  }
  return out
}

function browseDir(raw?: string) {
  let target = raw ? path.resolve(raw) : config.root || os.homedir() || process.cwd()
  if (!fs.existsSync(target) || !fs.statSync(target).isDirectory()) {
    target = path.dirname(target)
    if (!fs.existsSync(target)) target = os.homedir()
  }

  let entries: { name: string; path: string; isHugo: boolean; hasContent: boolean }[] = []
  try {
    entries = fs
      .readdirSync(target, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith('.') && !IGNORED_DIRS.has(d.name))
      .map((d) => {
        const full = path.join(target, d.name)
        const hasContent = fs.existsSync(path.join(full, 'content'))
        return { name: d.name, path: full, isHugo: isHugoSite(full) && hasContent, hasContent }
      })
      .sort((a, b) => Number(b.isHugo) - Number(a.isHugo) || a.name.localeCompare(b.name, 'zh'))
  } catch {
    /* 无权限等 */
  }

  const parent = path.dirname(target)
  return {
    path: target,
    parent: parent === target ? null : parent,
    isHugo: isHugoSite(target) && fs.existsSync(path.join(target, 'content')),
    hasContent: fs.existsSync(path.join(target, 'content')),
    entries,
    drives: listDrives(),
    isContentDir: path.basename(target).toLowerCase() === 'content',
  }
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })

const CORS: Record<string, string> = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'access-control-allow-headers': 'content-type',
}

type Handler = (req: Request, url: URL, params: string[]) => Promise<Response> | Response
interface Route {
  method: string
  pattern: RegExp
  handler: Handler
}
const routes: Route[] = []
const route = (method: string, pattern: RegExp, handler: Handler) => routes.push({ method, pattern, handler })

const post = (req: Request) => req.json() as Promise<any>

route('GET', /^\/api\/health$/, () => {
  const sections = listSections(config.contentDir)
  const total = scanPosts(config.contentDir).length
  return json({ ok: true, root: config.root, contentDir: config.contentDir, sections, total })
})

route('GET', /^\/api\/browse$/, (_req, url) => json(browseDir(url.searchParams.get('path') ?? undefined)))

route('GET', /^\/api\/config$/, () =>
  json({
    root: config.root,
    contentDir: config.contentDir,
    siteTitle: config.root ? readSiteTitle(config.root) : '',
    sections: listSections(config.contentDir),
    exists: hasSite(),
    needsSetup: !hasSite(),
  }),
)

route('POST', /^\/api\/config$/, async (req) => {
  const body = await post(req)
  const input = String(body?.root ?? '').trim()
  if (!input) throw new Error('请填写站点目录')
  if (!isUsableSite(input)) throw new Error('该目录不是 Hugo 站点（没有 content 目录）')
  const next = normalizeRoot(input)
  if (!fs.existsSync(next.contentDir)) throw new Error(`content 目录不存在：${next.contentDir}`)
  config = next
  persistConfig()
  return json({
    root: config.root,
    contentDir: config.contentDir,
    siteTitle: readSiteTitle(config.root),
    sections: listSections(config.contentDir),
  })
})

route('GET', /^\/api\/posts$/, (req, url) => {
  const section = url.searchParams.get('section')
  const all = scanPosts(config.contentDir)
  const posts = section ? all.filter((p) => p.section === section) : all
  return json({ posts, total: posts.length, sections: listSections(config.contentDir) })
})

route('GET', /^\/api\/post$/, (req, url) => {
  const section = url.searchParams.get('section') ?? ''
  const slug = url.searchParams.get('slug') ?? ''
  return json(readPost(config.contentDir, section, slug))
})

route('PUT', /^\/api\/post$/, async (req, url) => {
  const section = url.searchParams.get('section') ?? ''
  const slug = url.searchParams.get('slug') ?? ''
  const body = await post(req)
  return json(savePost(config.contentDir, section, slug, body))
})

route('POST', /^\/api\/post$/, async (req) => {
  const body = await post(req)
  if (!body?.title) throw new Error('缺少标题')
  return json(createPost(config.contentDir, body), 201)
})

route('DELETE', /^\/api\/post$/, async (req, url) => {
  const section = url.searchParams.get('section') ?? ''
  const slug = url.searchParams.get('slug') ?? ''
  return json(deletePost(config.contentDir, section, slug))
})

route('POST', /^\/api\/subfile$/, async (req) => {
  const body = await post(req)
  return json(
    createSubFile(config.contentDir, body.section, body.slug, {
      name: body.name,
      title: body.title,
      content: body.content,
      register: body.register,
      mainBody: body.mainBody,
    }),
  )
})

route('PUT', /^\/api\/subfile$/, async (req) => {
  const body = await post(req)
  return json(saveSubFile(config.contentDir, body.section, body.slug, body.name, body.content ?? ''))
})

route('DELETE', /^\/api\/subfile$/, async (req) => {
  const body = await post(req)
  return json(deleteSubFile(config.contentDir, body.section, body.slug, body.name, body.mainBody))
})

route('POST', /^\/api\/include$/, async (req) => {
  const body = await post(req)
  return json(registerInclude(config.contentDir, body.section, body.slug, body.name, body.mainBody))
})

route('POST', /^\/api\/include\/order$/, async (req) => {
  const body = await post(req)
  return json(setIncludeOrder(config.contentDir, body.section, body.slug, body.order ?? [], body.mainBody))
})

route('POST', /^\/api\/render$/, async (req) => {
  const body = await post(req)
  const { path: mainPath } = findMainPath(config.contentDir, body.section, body.slug)
  const parsed = parseDoc(fs.readFileSync(mainPath, 'utf8'))
  const data = { ...parsed.data, ...(body.frontmatter ?? {}) }
  const raw = serializeDoc(parsed.format, data, typeof body.body === 'string' ? body.body : parsed.body)
  return json({ raw })
})

route('POST', /^\/api\/upload$/, async (req) => {
  const body = await post(req)
  if (!body?.data) throw new Error('缺少图片数据')
  const saved = await saveImage(config.contentDir, body.section, body.slug, body.filename, body.data, {
    convert: body.convert === true,
    quality: typeof body.quality === 'number' ? body.quality : undefined,
    maxWidth: typeof body.maxWidth === 'number' ? body.maxWidth : undefined,
  })
  return json({ ...saved, markdown: `![](${saved.name})` })
})

route('POST', /^\/api\/image\/optimize$/, async (req) => {
  const body = await post(req)
  if (!body?.section || !body?.slug) throw new Error('缺少文章信息')
  return json(
    await optimizeImages(config.contentDir, body.section, body.slug, body.names ?? null, body.options ?? {}),
  )
})

route('DELETE', /^\/api\/image$/, async (req) => {
  const body = await post(req)
  deleteImage(config.contentDir, body.section, body.slug, body.name)
  return json({ ok: true })
})

const MAX_UPLOAD = 64 * 1024 * 1024
const distDir = path.join(import.meta.dir, '..', 'dist')
const serveStatic = flag('static') || process.env.EDITOR_STATIC === '1'

const server = Bun.serve({
  port: Number(option('port') ?? process.env.EDITOR_PORT ?? 4321),
  hostname: '127.0.0.1',
  maxRequestBodySize: MAX_UPLOAD,
  async fetch(req) {
    const url = new URL(req.url)

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })

    try {
      if (url.pathname.startsWith('/api/')) {
        const openRoutes = ['/api/config', '/api/browse', '/api/health']
        if (!hasSite() && !openRoutes.includes(url.pathname)) {
          return json({ error: '尚未选择 Hugo 站点目录', needsSetup: true }, 409)
        }
        for (const r of routes) {
          if (r.method !== req.method) continue
          const m = url.pathname.match(r.pattern)
          if (!m) continue
          const res = await r.handler(req, url, m.slice(1))
          for (const [k, v] of Object.entries(CORS)) res.headers.set(k, v)
          return res
        }
        return json({ error: `未知接口：${req.method} ${url.pathname}` }, 404)
      }

      if (url.pathname.startsWith('/media/')) {
        const rel = decodeURIComponent(url.pathname.slice('/media/'.length))
        const file = resolveMediaPath(config.contentDir, rel)
        if (!file) return new Response('Not Found', { status: 404 })
        return new Response(Bun.file(file), {
          headers: { 'cache-control': 'no-cache' },
        })
      }

      if (serveStatic && fs.existsSync(distDir)) {
        const rel = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname)
        const file = path.join(distDir, rel)
        if (file.startsWith(distDir) && fs.existsSync(file) && fs.statSync(file).isFile()) {
          return new Response(Bun.file(file))
        }
        return new Response(Bun.file(path.join(distDir, 'index.html')))
      }

      return json({
        ok: true,
        message: 'Hugo Editor API 运行中',
        hint: '开发模式请访问 Vite 地址（默认 http://127.0.0.1:5173）',
        contentDir: config.contentDir,
      })
    } catch (e: any) {
      const message = e?.message ?? String(e)
      const status = /不存在|已存在|缺少|非法|不支持|为空|越界|不是 Hugo|请填写|请选择/.test(message) ? 400 : 500
      if (status === 500) console.error('[api]', message)
      const res = json({ error: message }, status)
      for (const [k, v] of Object.entries(CORS)) res.headers.set(k, v)
      return res
    }
  },
})

console.log(`\n  Hugo Editor API  →  http://127.0.0.1:${server.port}`)
if (hasSite()) {
  console.log(`  站点目录         →  ${config.root}`)
  console.log(`  内容目录         →  ${config.contentDir}`)
  console.log(`  文章数量         →  ${scanPosts(config.contentDir).length}\n`)
} else {
  console.log(`  站点目录         →  未设置（请在浏览器界面中选择）\n`)
}
