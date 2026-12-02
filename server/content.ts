import fs from 'node:fs'
import path from 'node:path'
import { normalizeDate, parseDoc, serializeDoc, type FrontmatterFormat } from './frontmatter'
import { transformImage, UNOPTIMIZABLE } from './imaging'

export const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.avif', '.bmp', '.ico'])
const INCLUDE_LINE = /^\s*\{\{[%<]\s*include\s+["']([^"']+)["']\s*[%>]\}\}\s*$/
const INCLUDE_ANY = /\{\{[%<]\s*include\s+["']([^"']+)["']\s*[%>]\}\}/g

export interface SubFileInfo {
  name: string
  size: number
  mtime: number
  registered: boolean
}

export interface ImageInfo {
  name: string
  size: number
  url: string
}

export interface PostSummary {
  id: string
  section: string
  slug: string
  relPath: string
  mainFile: string
  isBundle: boolean
  format: FrontmatterFormat
  title: string
  date: string
  draft: boolean
  categories: string[]
  tags: string[]
  description: string
  cover: string
  author: string
  summary: string
  words: number
  mtime: number
  subFiles: SubFileInfo[]
  images: ImageInfo[]
  includeOrder: string[]
  error?: string
}

export interface SubFileDetail {
  name: string
  content: string
  size: number
  mtime: number
  registered: boolean
}

export interface PostDetail extends PostSummary {
  raw: string
  frontmatter: Record<string, any>
  body: string
  subs: SubFileDetail[]
}

const isDir = (p: string) => {
  try {
    return fs.statSync(p).isDirectory()
  } catch {
    return false
  }
}

const isFile = (p: string) => {
  try {
    return fs.statSync(p).isFile()
  } catch {
    return false
  }
}

function safeRead(p: string): string {
  try {
    return fs.readFileSync(p, 'utf8')
  } catch {
    return ''
  }
}

function safeStat(p: string): fs.Stats | null {
  try {
    return fs.statSync(p)
  } catch {
    return null
  }
}

/** 防止路径越界 */
export function safeJoin(base: string, ...parts: string[]) {
  const target = path.resolve(base, ...parts)
  const root = path.resolve(base)
  if (target !== root && !target.startsWith(root + path.sep)) {
    throw new Error('非法路径：超出内容目录范围')
  }
  return target
}

export function listSections(contentDir: string): string[] {
  if (!isDir(contentDir)) return []
  return fs
    .readdirSync(contentDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('.') && !d.name.startsWith('_'))
    .map((d) => d.name)
    .sort()
}

export function extractIncludes(body: string): string[] {
  const out: string[] = []
  for (const line of body.split(/\r?\n/)) {
    const m = line.match(INCLUDE_LINE)
    if (m) out.push(m[1])
  }
  if (out.length === 0) {
    for (const m of body.matchAll(INCLUDE_ANY)) out.push(m[1])
  }
  return out
}

function plainText(body: string): string {
  return body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\{\{[%<][\s\S]*?[%>]\}\}/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*`_~\-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function countWords(body: string): number {
  const cjk = (body.match(/[\u3400-\u9fff\uf900-\ufaff]/g) || []).length
  const latin = (body.replace(/[\u3400-\u9fff\uf900-\ufaff]/g, ' ').match(/[A-Za-z0-9_'-]+/g) || []).length
  return cjk + latin
}

function mediaUrl(section: string, slug: string, name: string) {
  const seg = [section, slug, name].map((s) => encodeURIComponent(s)).join('/')
  return `/media/${seg}`
}

function pickMainFile(dir: string): string | null {
  const files = fs.readdirSync(dir).filter((f) => isFile(path.join(dir, f)))
  const indexes = files.filter((f) => /^index(\.[a-z]{2}(-[a-z]+)?)?\.md$/i.test(f))
  if (indexes.length) {
    indexes.sort((a, b) => a.length - b.length)
    const plain = indexes.find((f) => f.toLowerCase() === 'index.md')
    return plain ?? indexes[0]
  }
  return null
}

function readBundle(contentDir: string, section: string, slug: string): PostDetail | null {
  const dir = path.join(contentDir, section, slug)
  if (!isDir(dir)) return null
  const mainFile = pickMainFile(dir)
  if (!mainFile) return null
  return readBundleWithMain(contentDir, section, slug, mainFile)
}

function readBundleWithMain(contentDir: string, section: string, slug: string, mainFile: string): PostDetail {
  const dir = path.join(contentDir, section, slug)
  const mainPath = path.join(dir, mainFile)
  const raw = safeRead(mainPath)
  let parsed = { format: 'none' as FrontmatterFormat, data: {} as Record<string, any>, body: raw }
  let error: string | undefined
  try {
    parsed = parseDoc(raw)
  } catch (e: any) {
    error = `Frontmatter 解析失败：${e?.message ?? e}`
  }

  const includeOrder = extractIncludes(parsed.body)
  const allFiles = fs.readdirSync(dir)
  const subFiles: SubFileInfo[] = allFiles
    .filter((f) => f.toLowerCase().endsWith('.md') && !/^index(\.[a-z]{2}(-[a-z]+)?)?\.md$/i.test(f))
    .map((f) => {
      const st = safeStat(path.join(dir, f))
      return {
        name: f,
        size: st?.size ?? 0,
        mtime: st?.mtimeMs ?? 0,
        registered: includeOrder.includes(f),
      }
    })
    .sort((a, b) => {
      const ia = includeOrder.indexOf(a.name)
      const ib = includeOrder.indexOf(b.name)
      if (ia >= 0 && ib >= 0) return ia - ib
      if (ia >= 0) return -1
      if (ib >= 0) return 1
      return a.name.localeCompare(b.name)
    })

  const images: ImageInfo[] = allFiles
    .filter((f) => IMAGE_EXT.has(path.extname(f).toLowerCase()))
    .map((f) => ({
      name: f,
      size: safeStat(path.join(dir, f))?.size ?? 0,
      url: mediaUrl(section, slug, f),
    }))
    .sort((a, b) => a.name.localeCompare(b.name))

  const st = safeStat(mainPath)
  const fm = parsed.data
  const coverRaw = typeof fm.image === 'string' ? fm.image : ''
  let cover = coverRaw
  if (coverRaw && !/^(https?:)?\/\//.test(coverRaw) && !coverRaw.startsWith('/')) {
    const base = path.basename(coverRaw)
    if (allFiles.includes(base)) cover = mediaUrl(section, slug, base)
  }

  const firstHeading = parsed.body.match(/^#{1,3}\s+(.+)$/m)?.[1]?.trim() ?? ''
  const title = String(fm.title ?? firstHeading ?? slug)
  const text = plainText(parsed.body)

  return {
    id: `${section}/${slug}`,
    section,
    slug,
    relPath: `${section}/${slug}/${mainFile}`,
    mainFile,
    isBundle: true,
    format: parsed.format,
    title,
    date: normalizeDate(fm.date),
    draft: fm.draft === true || fm.draft === 'true',
    categories: toStringArray(fm.categories),
    tags: toStringArray(fm.tags),
    description: typeof fm.description === 'string' ? fm.description : '',
    cover,
    author: typeof fm.author === 'string' ? fm.author : '',
    summary: text.slice(0, 160),
    words: countWords(parsed.body),
    mtime: st?.mtimeMs ?? 0,
    subFiles,
    images,
    includeOrder,
    error,
    raw,
    frontmatter: fm,
    body: parsed.body,
    subs: subFiles.map((s) => ({
      name: s.name,
      content: safeRead(path.join(dir, s.name)),
      size: s.size,
      mtime: s.mtime,
      registered: s.registered,
    })),
  }
}

function toStringArray(v: unknown): string[] {
  if (Array.isArray(v)) return v.map((x) => String(x))
  if (typeof v === 'string' && v.trim()) return [v]
  return []
}

function readSingleFile(contentDir: string, section: string, file: string): PostDetail {
  const rel = `${section}/${file}`
  const full = path.join(contentDir, rel)
  const raw = safeRead(full)
  let parsed = { format: 'none' as FrontmatterFormat, data: {} as Record<string, any>, body: raw }
  let error: string | undefined
  try {
    parsed = parseDoc(raw)
  } catch (e: any) {
    error = `Frontmatter 解析失败：${e?.message ?? e}`
  }
  const slug = file.replace(/\.md$/i, '')
  const fm = parsed.data
  const st = safeStat(full)
  const firstHeading = parsed.body.match(/^#{1,3}\s+(.+)$/m)?.[1]?.trim() ?? ''
  return {
    id: `${section}/${slug}`,
    section,
    slug,
    relPath: rel,
    mainFile: file,
    isBundle: false,
    format: parsed.format,
    title: String(fm.title ?? firstHeading ?? slug),
    date: normalizeDate(fm.date),
    draft: fm.draft === true || fm.draft === 'true',
    categories: toStringArray(fm.categories),
    tags: toStringArray(fm.tags),
    description: typeof fm.description === 'string' ? fm.description : '',
    cover: typeof fm.image === 'string' ? fm.image : '',
    author: typeof fm.author === 'string' ? fm.author : '',
    summary: plainText(parsed.body).slice(0, 160),
    words: countWords(parsed.body),
    mtime: st?.mtimeMs ?? 0,
    subFiles: [],
    images: [],
    includeOrder: [],
    error,
    raw,
    frontmatter: fm,
    body: parsed.body,
    subs: [],
  }
}

export function scanPosts(contentDir: string): PostSummary[] {
  const out: PostSummary[] = []
  for (const section of listSections(contentDir)) {
    const sectionDir = path.join(contentDir, section)
    for (const entry of fs.readdirSync(sectionDir, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue
      if (entry.isDirectory()) {
        const detail = readBundle(contentDir, section, entry.name)
        if (detail) out.push(stripDetail(detail))
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md') && !entry.name.startsWith('_')) {
        out.push(stripDetail(readSingleFile(contentDir, section, entry.name)))
      }
    }
  }
  out.sort((a, b) => {
    if (a.date && b.date && a.date !== b.date) return a.date < b.date ? 1 : -1
    return b.mtime - a.mtime
  })
  return out
}

function stripDetail(d: PostDetail): PostSummary {
  const { raw, frontmatter, body, subs, ...rest } = d
  return rest
}

export function readPost(contentDir: string, section: string, slug: string): PostDetail {
  const bundle = readBundle(contentDir, section, slug)
  if (bundle) return bundle
  const file = `${slug}.md`
  const p = safeJoin(contentDir, section, file)
  if (isFile(p)) return readSingleFile(contentDir, section, file)
  throw new Error(`文章不存在：${section}/${slug}`)
}

export function findMainPath(contentDir: string, section: string, slug: string) {
  const dir = safeJoin(contentDir, section, slug)
  if (isDir(dir)) {
    const main = pickMainFile(dir)
    if (!main) throw new Error(`目录中没有 index.md：${section}/${slug}`)
    return { path: path.join(dir, main), dir, mainFile: main, isBundle: true }
  }
  const file = safeJoin(contentDir, section, `${slug}.md`)
  if (!isFile(file)) throw new Error(`文章不存在：${section}/${slug}`)
  return { path: file, dir: path.dirname(file), mainFile: `${slug}.md`, isBundle: false }
}

export interface SavePayload {
  raw?: string
  frontmatter?: Record<string, any>
  body?: string
}

export function savePost(contentDir: string, section: string, slug: string, payload: SavePayload): PostDetail {
  const { path: mainPath } = findMainPath(contentDir, section, slug)
  const current = safeRead(mainPath)
  let next: string

  if (typeof payload.raw === 'string') {
    next = payload.raw
  } else {
    const parsed = parseDoc(current)
    const data = { ...parsed.data, ...(payload.frontmatter ?? {}) }
    const body = typeof payload.body === 'string' ? payload.body : parsed.body
    const fmChanged = JSON.stringify(parsed.data) !== JSON.stringify(data)
    const bodyChanged = body !== parsed.body

    if (!fmChanged && !bodyChanged) {
      next = current
    } else if (!fmChanged && bodyChanged) {
      // 只改正文：保留 frontmatter 原始字节，避免无谓的格式变动
      const head = parsed.body
        ? current.slice(0, current.length - parsed.body.length)
        : current.endsWith('\n')
          ? current
          : `${current}\n`
      next = head + body
    } else {
      next = serializeDoc(parsed.format, data, body, parsed.bodyPrefix || '\n')
    }
  }

  if (next !== current) fs.writeFileSync(mainPath, next, 'utf8')
  return readPost(contentDir, section, slug)
}

export function slugify(title: string): string {
  return (
    title
      .trim()
      .replace(/[\\/:*?"<>|#%{}^[\]`]/g, '')
      .replace(/[\s_]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase() || `post-${Date.now()}`
  )
}

export interface CreatePostInput {
  title: string
  section?: string
  slug?: string
  date?: string
  categories?: string[]
  tags?: string[]
  draft?: boolean
  description?: string
  author?: string
  withSubFile?: boolean
  format?: FrontmatterFormat
}

export function createPost(contentDir: string, input: CreatePostInput): PostDetail {
  const section = input.section || 'post'
  const slug = slugify(input.slug || input.title)
  const dir = safeJoin(contentDir, section, slug)
  if (fs.existsSync(dir) || fs.existsSync(path.join(contentDir, section, `${slug}.md`))) {
    throw new Error(`同名文章已存在：${section}/${slug}`)
  }
  fs.mkdirSync(dir, { recursive: true })

  const format: FrontmatterFormat = input.format === 'yaml' ? 'yaml' : 'toml'
  const data: Record<string, any> = {
    author: input.author || 'aobara',
    title: input.title,
    date: input.date || new Date().toISOString().slice(0, 10),
  }
  if (input.description) data.description = input.description
  const categories = (input.categories ?? []).filter(Boolean)
  if (categories.length) data.categories = categories
  const tags = (input.tags ?? []).filter(Boolean)
  if (tags.length) data.tags = tags
  if (input.draft) data.draft = true

  let body = ''
  if (input.withSubFile) {
    const subName = 'chap1.md'
    fs.writeFileSync(path.join(dir, subName), '## 第一节\n\n', 'utf8')
    body = `{{% include "${subName}" %}}\n`
  }

  fs.writeFileSync(path.join(dir, 'index.md'), serializeDoc(format, data, body, '\n'), 'utf8')
  return readPost(contentDir, section, slug)
}

const TRASH_DIR = '.editor-trash'

export function deletePost(contentDir: string, section: string, slug: string) {
  const src = safeJoin(contentDir, section, slug)
  const srcFile = safeJoin(contentDir, section, `${slug}.md`)
  const exists = fs.existsSync(src) ? src : fs.existsSync(srcFile) ? srcFile : null
  if (!exists) throw new Error(`文章不存在：${section}/${slug}`)
  const trash = path.join(contentDir, TRASH_DIR)
  fs.mkdirSync(trash, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const target = path.join(trash, `${stamp}__${section}__${slug}`)
  fs.renameSync(exists, target)
  return { movedTo: path.relative(contentDir, target) }
}

/* ---------------- 子叶（子 markdown） ---------------- */

export function rewriteIncludes(body: string, names: string[]): string {
  const lines = body.split(/\r?\n/)
  const positions: number[] = []
  lines.forEach((l, i) => {
    if (INCLUDE_LINE.test(l)) positions.push(i)
  })
  const block = names.map((n) => `{{% include "${n}" %}}`)

  if (positions.length === 0) {
    if (!block.length) return body
    const trimmed = body.replace(/\s+$/, '')
    return `${trimmed ? `${trimmed}\n\n` : ''}${block.join('\n')}\n`
  }

  const out: string[] = []
  for (let i = 0; i < lines.length; i++) {
    if (i === positions[0]) out.push(...block)
    else if (!positions.includes(i)) out.push(lines[i])
  }
  return out.join('\n')
}

function writeMainBody(contentDir: string, section: string, slug: string, body: string) {
  const { path: mainPath } = findMainPath(contentDir, section, slug)
  const current = safeRead(mainPath)
  const parsed = parseDoc(current)
  const next = serializeDoc(parsed.format, parsed.data, body, parsed.bodyPrefix || '\n')
  fs.writeFileSync(mainPath, next, 'utf8')
}

function sanitizeSubName(name: string) {
  const base = path.basename(String(name).trim()).replace(/[\\/:*?"<>|]/g, '-')
  if (!base) throw new Error('子文件名不能为空')
  return base.toLowerCase().endsWith('.md') ? base : `${base}.md`
}

export function createSubFile(
  contentDir: string,
  section: string,
  slug: string,
  opts: { name: string; title?: string; content?: string; register?: boolean; mainBody?: string },
): PostDetail {
  const { dir } = findMainPath(contentDir, section, slug)
  const name = sanitizeSubName(opts.name)
  const full = path.join(dir, name)
  if (fs.existsSync(full)) throw new Error(`子文件已存在：${name}`)
  const initial = opts.content ?? `## ${opts.title || name.replace(/\.md$/i, '')}\n\n`
  fs.writeFileSync(full, initial, 'utf8')

  if (opts.register !== false) {
    const { path: mainPath } = findMainPath(contentDir, section, slug)
    const current = safeRead(mainPath)
    const parsed = parseDoc(current)
    const body = typeof opts.mainBody === 'string' ? opts.mainBody : parsed.body
    const order = extractIncludes(body)
    if (!order.includes(name)) order.push(name)
    writeMainBody(contentDir, section, slug, rewriteIncludes(body, order))
  } else if (typeof opts.mainBody === 'string') {
    writeMainBody(contentDir, section, slug, opts.mainBody)
  }

  return readPost(contentDir, section, slug)
}

export function saveSubFile(contentDir: string, section: string, slug: string, name: string, content: string) {
  const { dir } = findMainPath(contentDir, section, slug)
  const full = safeJoin(dir, sanitizeSubName(name))
  if (!isFile(full)) throw new Error(`子文件不存在：${name}`)
  fs.writeFileSync(full, content, 'utf8')
  return { name, size: fs.statSync(full).size }
}

export function deleteSubFile(contentDir: string, section: string, slug: string, name: string, mainBody?: string) {
  const { dir } = findMainPath(contentDir, section, slug)
  const full = safeJoin(dir, sanitizeSubName(name))
  if (!isFile(full)) throw new Error(`子文件不存在：${name}`)

  const { path: mainPath } = findMainPath(contentDir, section, slug)
  const current = safeRead(mainPath)
  const parsed = parseDoc(current)
  const body = typeof mainBody === 'string' ? mainBody : parsed.body
  const order = extractIncludes(body).filter((n) => n !== name)
  writeMainBody(contentDir, section, slug, rewriteIncludes(body, order))

  const trash = path.join(contentDir, TRASH_DIR)
  fs.mkdirSync(trash, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  fs.renameSync(full, path.join(trash, `${stamp}__${section}__${slug}__${name}`))
  return readPost(contentDir, section, slug)
}

export function setIncludeOrder(
  contentDir: string,
  section: string,
  slug: string,
  order: string[],
  mainBody?: string,
): PostDetail {
  const { path: mainPath } = findMainPath(contentDir, section, slug)
  const current = safeRead(mainPath)
  const parsed = parseDoc(current)
  const body = typeof mainBody === 'string' ? mainBody : parsed.body
  writeMainBody(contentDir, section, slug, rewriteIncludes(body, order))
  return readPost(contentDir, section, slug)
}

export function registerInclude(
  contentDir: string,
  section: string,
  slug: string,
  name: string,
  mainBody?: string,
): PostDetail {
  const { dir } = findMainPath(contentDir, section, slug)
  if (!isFile(path.join(dir, name))) throw new Error(`子文件不存在：${name}`)
  const { path: mainPath } = findMainPath(contentDir, section, slug)
  const current = safeRead(mainPath)
  const parsed = parseDoc(current)
  const body = typeof mainBody === 'string' ? mainBody : parsed.body
  const order = extractIncludes(body)
  if (!order.includes(name)) order.push(name)
  writeMainBody(contentDir, section, slug, rewriteIncludes(body, order))
  return readPost(contentDir, section, slug)
}

/* ---------------- 图片 ---------------- */

export async function saveImage(
  contentDir: string,
  section: string,
  slug: string,
  filename: string,
  base64: string,
  opts: { convert?: boolean; quality?: number; maxWidth?: number } = {},
): Promise<{ name: string; url: string; image: ImageInfo; converted: boolean }> {
  const { dir } = findMainPath(contentDir, section, slug)
  const rawName = path.basename(filename || 'image.png').replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, '-')
  const ext = path.extname(rawName).toLowerCase()
  if (!IMAGE_EXT.has(ext)) throw new Error(`不支持的图片格式：${ext || '未知'}`)

  const data = base64.replace(/^data:[^;]+;base64,/, '')
  let buf: Buffer = Buffer.from(data, 'base64')
  if (!buf.length) throw new Error('图片内容为空')

  let name = rawName
  let converted = false
  if (opts.convert && !UNOPTIMIZABLE.has(ext)) {
    const result = await transformImage(buf, {
      toWebp: true,
      quality: opts.quality ?? 88,
      maxWidth: opts.maxWidth ?? 1600,
    })
    if (result && result.buffer.length < buf.length) {
      buf = result.buffer
      name = `${rawName.slice(0, rawName.length - ext.length)}.webp`
      converted = true
    }
  }

  const finalExt = path.extname(name).toLowerCase()
  let i = 2
  while (fs.existsSync(path.join(dir, name))) {
    const base = name.slice(0, name.length - finalExt.length)
    name = `${base}-${i}${finalExt}`
    i++
  }

  fs.writeFileSync(path.join(dir, name), buf)

  const url = mediaUrl(section, slug, name)
  return { name, url, converted, image: { name, size: buf.length, url } }
}

export function deleteImage(contentDir: string, section: string, slug: string, name: string) {
  const { dir } = findMainPath(contentDir, section, slug)
  const full = safeJoin(dir, name)
  if (!isFile(full)) throw new Error(`图片不存在：${name}`)
  fs.rmSync(full)
}

export function resolveMediaPath(contentDir: string, rel: string) {
  const p = safeJoin(contentDir, rel)
  if (!isFile(p)) return null
  return p
}
