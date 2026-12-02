import type {
  BrowseResult,
  Config,
  OptimizeOptions,
  OptimizeSummary,
  PostDetail,
  PostSummary,
  UploadResult,
} from './types'

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  const text = await res.text()
  let data: any = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text
  }
  if (!res.ok) throw new Error(data?.error || `请求失败 (${res.status})`)
  return data as T
}

const jsonInit = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

const q = (params: Record<string, string>) =>
  Object.entries(params)
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join('&')

export const api = {
  config: () => request<Config>('/api/config'),

  browse: (path?: string) => request<BrowseResult>(`/api/browse${path ? `?path=${encodeURIComponent(path)}` : ''}`),

  setRoot: (root: string) => request<Config>('/api/config', jsonInit('POST', { root })),

  posts: () => request<{ posts: PostSummary[]; total: number; sections: string[] }>('/api/posts'),

  post: (section: string, slug: string) => request<PostDetail>(`/api/post?${q({ section, slug })}`),

  savePost: (section: string, slug: string, payload: Record<string, unknown>) =>
    request<PostDetail>(`/api/post?${q({ section, slug })}`, jsonInit('PUT', payload)),

  render: (payload: { section: string; slug: string; frontmatter: Record<string, unknown>; body: string }) =>
    request<{ raw: string }>('/api/render', jsonInit('POST', payload)),

  createPost: (payload: object) => request<PostDetail>('/api/post', jsonInit('POST', payload)),

  deletePost: (section: string, slug: string) =>
    request<{ movedTo: string }>(`/api/post?${q({ section, slug })}`, { method: 'DELETE' }),

  createSub: (payload: { section: string; slug: string; name: string; title?: string; mainBody?: string; register?: boolean }) =>
    request<PostDetail>('/api/subfile', jsonInit('POST', payload)),

  saveSub: (payload: { section: string; slug: string; name: string; content: string }) =>
    request<{ name: string; size: number }>('/api/subfile', jsonInit('PUT', payload)),

  deleteSub: (payload: { section: string; slug: string; name: string; mainBody?: string }) =>
    request<PostDetail>('/api/subfile', jsonInit('DELETE', payload)),

  registerInclude: (payload: { section: string; slug: string; name: string; mainBody?: string }) =>
    request<PostDetail>('/api/include', jsonInit('POST', payload)),

  reorderIncludes: (payload: { section: string; slug: string; order: string[]; mainBody?: string }) =>
    request<PostDetail>('/api/include/order', jsonInit('POST', payload)),

  upload: (payload: {
    section: string
    slug: string
    filename: string
    data: string
    convert?: boolean
    quality?: number
    maxWidth?: number
  }) => request<UploadResult>('/api/upload', jsonInit('POST', payload)),

  optimizeImages: (payload: {
    section: string
    slug: string
    names?: string[] | null
    options: OptimizeOptions
  }) => request<OptimizeSummary>('/api/image/optimize', jsonInit('POST', payload)),

  deleteImage: (payload: { section: string; slug: string; name: string }) =>
    request<{ ok: boolean }>('/api/image', jsonInit('DELETE', payload)),
}

export const mediaBase = (section: string, slug: string) =>
  `/media/${encodeURIComponent(section)}/${encodeURIComponent(slug)}/`
