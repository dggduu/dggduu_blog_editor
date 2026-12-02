const extra = process.argv.slice(2)


const apiArgs = [process.execPath, 'run', 'server/index.ts', ...extra]
const api = Bun.spawn(apiArgs, { stdout: 'inherit', stderr: 'inherit', stdin: 'inherit' })
const vite = Bun.spawn([process.execPath, 'run', 'vite'], { stdout: 'inherit', stderr: 'inherit', stdin: 'inherit' })

let closing = false
function shutdown(code = 0) {
  if (closing) return
  closing = true
  try {
    api.kill()
  } catch {}
  try {
    vite.kill()
  } catch {}
  setTimeout(() => process.exit(code), 100)
}

process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))

const winner = await Promise.race([
  api.exited.then((c) => ({ who: 'api', code: c })),
  vite.exited.then((c) => ({ who: 'vite', code: c })),
])
console.log(`\n[dev] ${winner.who} 已退出（code ${winner.code}），正在关闭另一个进程…`)
shutdown(winner.code ?? 0)

export {}
