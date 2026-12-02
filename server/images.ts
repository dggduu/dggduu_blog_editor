import fs from 'node:fs'
import path from 'node:path'
import { findMainPath, IMAGE_EXT, readPost, safeJoin, type PostDetail } from './content'
import { transformImage, UNOPTIMIZABLE } from './imaging'

export interface OptimizeItem {
  name: string
  newName: string
  before: number
  after: number
  status: 'optimized' | 'skipped' | 'failed'
  reason?: string
}

export interface OptimizeSummary {
  results: OptimizeItem[]
  optimized: number
  skipped: number
  failed: number
  before: number
  after: number
  saved: number
  detail: PostDetail
}

const TRASH_DIR = '.editor-trash'
const stamp = () => new Date().toISOString().replace(/[:.]/g, '-')

/** Windows 上文件可能被杀软/预览占用，rename 失败时短暂重试 */
async function renameWithRetry(from: string, to: string, attempts = 6) {
  for (let i = 0; i < attempts; i++) {
    try {
      fs.renameSync(from, to)
      return
    } catch (e: any) {
      const code = e?.code
      if (code !== 'EBUSY' && code !== 'EPERM' && code !== 'EACCES') throw e
      if (i === attempts - 1) throw e
      await Bun.sleep(80 * (i + 1))
    }
  }
}

/** 把 markdown / html 里对旧文件名的引用换成新文件名 */
export function replaceImageRefs(text: string, from: string, to: string): string {
  const esc = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(`(^|[^\\w.\\-/])${esc}(?=$|[)\"'\\s?#>])`, 'g')
  return text.replace(re, (_m, pre: string) => `${pre}${to}`)
}

export async function optimizeImages(
  contentDir: string,
  section: string,
  slug: string,
  names: string[] | null,
  opts: { maxWidth?: number; quality?: number; toWebp?: boolean } = {},
): Promise<OptimizeSummary> {
  const { dir, mainFile } = findMainPath(contentDir, section, slug)
  const all = fs.readdirSync(dir).filter((f) => IMAGE_EXT.has(path.extname(f).toLowerCase()))
  const targets = names?.length ? names.filter((n) => all.includes(n)) : all

  const results: OptimizeItem[] = []
  const renames: { from: string; to: string }[] = []
  let beforeTotal = 0
  let afterTotal = 0
  let optimized = 0
  let skipped = 0
  let failed = 0

  for (const name of targets) {
    const full = safeJoin(dir, name)
    const ext = path.extname(name).toLowerCase()
    const before = fs.existsSync(full) ? fs.statSync(full).size : 0

    const push = (status: OptimizeItem['status'], reason?: string, after = before, newName = name) => {
      results.push({ name, newName, before, after, status, reason })
      if (status === 'optimized') {
        optimized++
        beforeTotal += before
        afterTotal += after
      } else if (status === 'skipped') skipped++
      else failed++
    }

    if (!before) {
      push('failed', '文件不存在')
      continue
    }
    if (UNOPTIMIZABLE.has(ext)) {
      push('skipped', '动图 / 矢量图不处理')
      continue
    }

    try {
      // 传 Buffer 而不是路径：避免 sharp 持有文件句柄导致 Windows 上 rename 失败
      const input = fs.readFileSync(full)
      const result = await transformImage(input, {
        maxWidth: opts.maxWidth ?? 1600,
        quality: opts.quality ?? 88,
        toWebp: opts.toWebp ?? true,
      })
      if (!result) {
        push('skipped', '格式不支持')
        continue
      }
      if (result.buffer.length >= before) {
        push('skipped', '已是较优体积')
        continue
      }

      const base = name.slice(0, name.length - ext.length)
      let newName = name
      if (result.format === 'webp' && ext !== '.webp') {
        newName = `${base}.webp`
        let i = 2
        while (fs.existsSync(path.join(dir, newName))) newName = `${base}-${i++}.webp`
      }

      // 原图先移到回收目录，再写入优化后的文件
      const trash = path.join(contentDir, TRASH_DIR, 'images')
      fs.mkdirSync(trash, { recursive: true })
      await renameWithRetry(full, path.join(trash, `${stamp()}__${section}__${slug}__${name}`))
      fs.writeFileSync(path.join(dir, newName), result.buffer)

      if (newName !== name) renames.push({ from: name, to: newName })
      push('optimized', undefined, result.buffer.length, newName)
    } catch (e: any) {
      push('failed', e?.message ?? '处理失败')
    }
  }

  // 同步更新主文件与所有子文件里的引用
  if (renames.length) {
    const mdFiles = [mainFile, ...fs.readdirSync(dir).filter((f) => /\.md$/i.test(f) && f !== mainFile)]
    for (const file of mdFiles) {
      const full = path.join(dir, file)
      if (!fs.existsSync(full)) continue
      const raw = fs.readFileSync(full, 'utf8')
      let next = raw
      for (const r of renames) next = replaceImageRefs(next, r.from, r.to)
      if (next !== raw) fs.writeFileSync(full, next, 'utf8')
    }
  }

  return {
    results,
    optimized,
    skipped,
    failed,
    before: beforeTotal,
    after: afterTotal,
    saved: Math.max(0, beforeTotal - afterTotal),
    detail: readPost(contentDir, section, slug),
  }
}
