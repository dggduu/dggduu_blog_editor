export type FrontmatterFormat = 'toml' | 'yaml' | 'none'

export interface Config {
  root: string
  contentDir: string
  siteTitle?: string
  sections: string[]
  exists?: boolean
  needsSetup?: boolean
}

export interface BrowseEntry {
  name: string
  path: string
  isHugo: boolean
  hasContent: boolean
}

export interface BrowseResult {
  path: string
  parent: string | null
  isHugo: boolean
  hasContent: boolean
  isContentDir: boolean
  entries: BrowseEntry[]
  drives: string[]
}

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

export interface Doc {
  kind: 'main' | 'sub'
  name: string
  text: string
  saved: string
}

export interface UploadResult {
  name: string
  url: string
  markdown: string
  image: ImageInfo
  converted: boolean
}

export interface OptimizeOptions {
  maxWidth: number
  quality: number
  toWebp: boolean
}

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
