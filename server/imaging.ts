import sharp from 'sharp'

export interface OptimizeOptions {
  /** 最大宽度，0 表示不缩放 */
  maxWidth?: number
  /** 质量 1-100 */
  quality?: number
  /** 是否转成 webp */
  toWebp?: boolean
}

export interface TransformResult {
  buffer: Buffer
  format: string
  width?: number
  height?: number
}

/** 这些格式不做重编码：动图 / 矢量 / 已经足够高效的格式 */
export const UNOPTIMIZABLE = new Set(['.svg', '.gif', '.ico', '.avif'])

/**
 * 用 sharp 重编码图片：可选缩放 + 转 webp。
 * 返回 null 表示该格式不支持优化。
 */
export async function transformImage(
  input: Buffer | string,
  opts: OptimizeOptions = {},
): Promise<TransformResult | null> {
  const { maxWidth = 0, quality = 88, toWebp = true } = opts

  const probe = sharp(input, { failOn: 'none' })
  const meta = await probe.metadata()
  if (!meta.format || meta.format === 'svg' || meta.format === 'gif') return null
  if (meta.pages && meta.pages > 1) return null

  let pipeline = sharp(input, { failOn: 'none' })
  if (maxWidth > 0 && meta.width && meta.width > maxWidth) {
    pipeline = pipeline.resize({ width: maxWidth, withoutEnlargement: true })
  }

  let format = meta.format
  if (toWebp) {
    pipeline = pipeline.webp({ quality, effort: 5 })
    format = 'webp'
  } else if (meta.format === 'jpeg') {
    pipeline = pipeline.jpeg({ quality, mozjpeg: true })
  } else if (meta.format === 'png') {
    pipeline = pipeline.png({ compressionLevel: 9, palette: true, quality })
  } else if (meta.format === 'webp') {
    pipeline = pipeline.webp({ quality, effort: 5 })
  } else if (meta.format === 'tiff') {
    pipeline = pipeline.webp({ quality, effort: 5 })
    format = 'webp'
  } else {
    return null
  }

  const { data, info } = await pipeline.toBuffer({ resolveWithObject: true })
  return {
    buffer: data,
    format,
    width: info.width,
    height: info.height,
  }
}
