import { useMemo } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import rehypeHighlight from 'rehype-highlight'
import 'katex/dist/katex.min.css'
import type { SubFileDetail } from '../types'

const INCLUDE_LINE = /^\s*\{\{[%<]\s*include\s+["']([^"']+)["']\s*[%>]\}\}\s*$/gm

interface Props {
  content: string
  section: string
  slug: string
  subs?: SubFileDetail[]
}

function composeIncludes(content: string, subs: SubFileDetail[]) {
  return content.replace(INCLUDE_LINE, (_m, name: string) => {
    const sub = subs.find((s) => s.name === name)
    if (!sub) return `\n\n---\n\n*⚠️ 子文件缺失：${name}*\n\n`
    return `\n\n---\n\n*⤷ ${name}*\n\n${sub.content}\n\n`
  })
}

export function MarkdownPreview({ content, section, slug, subs = [] }: Props) {
  const composed = useMemo(() => composeIncludes(content, subs), [content, subs])
  const base = `/media/${encodeURIComponent(section)}/${encodeURIComponent(slug)}/`

  const resolveSrc = (src?: string) => {
    if (!src) return ''
    if (/^(https?:)?\/\//.test(src) || src.startsWith('data:') || src.startsWith('/')) return src
    return (
      base +
      src
        .replace(/^\.\//, '')
        .split('/')
        .map((s) => encodeURIComponent(s))
        .join('/')
    )
  }

  if (!content.trim()) {
    return (
      <Box sx={{ p: 6, textAlign: 'center' }}>
        <Typography variant="body2" color="text.secondary">
          还没有内容，开始写点什么吧。
        </Typography>
      </Box>
    )
  }

  return (
    <Box className="md-preview">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex, [rehypeHighlight, { detect: true, ignoreMissing: true }]]}
        components={{
          img: ({ node, ...props }) => <img {...props} src={resolveSrc(props.src)} loading="lazy" />,
          a: ({ node, ...props }) => <a {...props} target="_blank" rel="noreferrer noopener" />,
          table: ({ node, ...props }) => (
            <div className="table-wrap">
              <table {...props} />
            </div>
          ),
        }}
      >
        {composed}
      </ReactMarkdown>
    </Box>
  )
}
