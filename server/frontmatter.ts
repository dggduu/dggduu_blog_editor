import TOML from '@iarna/toml'
import * as yaml from 'js-yaml'

export type FrontmatterFormat = 'toml' | 'yaml' | 'none'

export interface ParsedDoc {
  format: FrontmatterFormat
  data: Record<string, any>
  body: string
  /** frontmatter 与正文之间的空行，用于原样写回 */
  bodyPrefix: string
}

function splitFence(text: string, fence: '+++' | '---') {
  const lines = text.split(/\r?\n/)
  if (lines[0].trim() !== fence) return null
  for (let i = 1; i < lines.length; i++) {
    const l = lines[i].trim()
    if (l === fence || (fence === '---' && l === '...')) {
      return {
        fm: lines.slice(1, i).join('\n'),
        body: lines.slice(i + 1).join('\n'),
      }
    }
  }
  return null
}

function splitLeadingNewlines(text: string) {
  const m = text.match(/^(\r?\n)+/)
  const prefix = m ? m[0] : ''
  return { prefix, rest: text.slice(prefix.length) }
}

/** 解析 markdown 文本中的 frontmatter（支持 TOML `+++` 与 YAML `---`） */
export function parseDoc(raw: string): ParsedDoc {
  const text = raw.replace(/^\uFEFF/, '')

  const toml = splitFence(text, '+++')
  if (toml) {
    let data: Record<string, any> = {}
    if (toml.fm.trim()) data = (TOML.parse(toml.fm) as Record<string, any>) ?? {}
    const { prefix, rest } = splitLeadingNewlines(toml.body)
    return { format: 'toml', data, body: rest, bodyPrefix: prefix }
  }

  const yml = splitFence(text, '---')
  if (yml) {
    let data: Record<string, any> = {}
    if (yml.fm.trim()) {
      const parsed = yaml.load(yml.fm, { schema: yaml.JSON_SCHEMA })
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) data = parsed as Record<string, any>
    }
    const { prefix, rest } = splitLeadingNewlines(yml.body)
    return { format: 'yaml', data, body: rest, bodyPrefix: prefix }
  }

  return { format: 'none', data: {}, body: text, bodyPrefix: '' }
}

function toIsoDate(d: Date): string {
  const iso = d.toISOString()
  return iso.endsWith('T00:00:00.000Z') ? iso.slice(0, 10) : iso
}

function cleanValue(value: any): any {
  if (value === null || value === undefined) return undefined
  if (value instanceof Date) return toIsoDate(value)
  if (Array.isArray(value)) return value.map(cleanValue).filter((v) => v !== undefined)
  if (typeof value === 'object') {
    const out: Record<string, any> = {}
    for (const [k, v] of Object.entries(value)) {
      const c = cleanValue(v)
      if (c !== undefined) out[k] = c
    }
    return out
  }
  return value
}

/** 序列化 frontmatter + 正文，保持原格式 */
export function serializeDoc(
  format: FrontmatterFormat,
  data: Record<string, any>,
  body: string,
  bodyPrefix = '\n',
): string {
  const cleaned = (cleanValue(data) ?? {}) as Record<string, any>
  const keys = Object.keys(cleaned)

  if (format === 'toml') {
    const fm = keys.length ? TOML.stringify(cleaned as any).trim() : ''
    return fm ? `+++\n${fm}\n+++\n${bodyPrefix}${body}` : `+++\n+++\n${bodyPrefix}${body}`
  }

  if (format === 'yaml') {
    const fm = keys.length ? yaml.dump(cleaned, { lineWidth: -1, noRefs: true, skipInvalid: true }).trimEnd() : ''
    return fm ? `---\n${fm}\n---\n${bodyPrefix}${body}` : `---\n---\n${bodyPrefix}${body}`
  }

  return bodyPrefix + body
}

/** 归一化日期显示为 YYYY-MM-DD */
export function normalizeDate(value: unknown): string {
  if (!value) return ''
  if (value instanceof Date) return toIsoDate(value).slice(0, 10)
  const s = String(value)
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  return m ? `${m[1]}-${m[2]}-${m[3]}` : s
}
