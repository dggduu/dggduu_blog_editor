import os from 'node:os'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const API = process.env.EDITOR_API ?? 'http://127.0.0.1:4321'

// 预构建缓存放到系统临时目录，避免依赖变化时在项目内批量删除文件
const cacheDir = path.join(os.tmpdir(), `hugo-editor-vite-${path.basename(process.cwd())}`)

export default defineConfig({
  cacheDir,
  plugins: [react()],
  server: {
    port: Number(process.env.EDITOR_WEB_PORT ?? 5173),
    host: '127.0.0.1',
    proxy: {
      '/api': { target: API, changeOrigin: true },
      '/media': { target: API, changeOrigin: true },
    },
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 1600,
  },
})
