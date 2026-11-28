import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const rootDir = fileURLToPath(new URL('./', import.meta.url))

// Keep in sync with the list in hyperfine_benchmarks.sh.
const scripts = [
  'dynamic-poolifier.mjs',
  'fixed-poolifier.mjs',
  'dynamic-piscina.mjs',
  'fixed-piscina.mjs',
  'dynamic-tinypool.mjs',
  'fixed-tinypool.mjs',
  'dynamic-workerpool.mjs',
  'fixed-workerpool.mjs',
  'dynamic-worker-nodes.cjs',
  'fixed-worker-nodes.cjs',
  'dynamic-concurrent.js.mjs',
  'fixed-concurrent.js.mjs',
]

const timeoutMs = 90000
const maxConcurrency = 4
// Cap stderr capture at 2048 UTF-16 chars (string length, not bytes).
const maxStderrChars = 2048

// Explicit minimal environment for the children: benchmark scripts only
// read POOL_SIZE, NUM_ITERATIONS, TASK_SIZE and TASK_TYPE (see utils.cjs).
// Nothing from the parent environment — in particular not BENCHER_API_TOKEN —
// is inherited by the pool subprocesses.
const taskType = process.env.TASK_TYPE ?? 'CPU_INTENSIVE'
if (taskType !== 'CPU_INTENSIVE' && taskType !== 'IO_INTENSIVE') {
  console.error(
    `Error: Invalid task type '${taskType}'. Expected CPU_INTENSIVE or IO_INTENSIVE.`
  )
  // eslint-disable-next-line n/no-process-exit
  process.exit(1)
}
const env = {
  NODE_ENV: 'production',
  NUM_ITERATIONS: process.env.NUM_ITERATIONS ?? '2',
  POOL_SIZE: process.env.POOL_SIZE ?? '2',
  TASK_SIZE: process.env.TASK_SIZE ?? '10',
  TASK_TYPE: taskType,
}

const run = script =>
  new Promise(resolve => {
    let settled = false
    let child
    try {
      child = spawn(process.execPath, [script], {
        cwd: rootDir,
        env,
        stdio: ['ignore', 'ignore', 'pipe'],
      })
    } catch (error) {
      if (!settled) {
        settled = true
        resolve({ error, ok: false, script })
      }
      return
    }
    let stderr = ''
    child.stderr?.on('data', chunk => {
      if (stderr.length < maxStderrChars) {
        stderr += chunk.toString()
        if (stderr.length > maxStderrChars) {
          stderr = stderr.slice(0, maxStderrChars)
        }
      }
    })
    const timer = setTimeout(() => {
      child.kill('SIGKILL')
      finish({
        error: new Error(`timeout after ${timeoutMs}ms`),
        ok: false,
        script,
      })
    }, timeoutMs)
    const finish = result => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(result)
    }
    child.on('close', code => {
      if (code === 0) {
        finish({ ok: true, script })
      } else {
        finish({
          error: new Error(
            `exited with code ${code}${stderr ? `:\n${stderr.trim()}` : ''}`
          ),
          ok: false,
          script,
        })
      }
    })
    child.on('error', error => {
      finish({ error, ok: false, script })
    })
  })

const results = []
for (let i = 0; i < scripts.length; i += maxConcurrency) {
  const chunk = scripts.slice(i, i + maxConcurrency)
  const chunkResults = await Promise.all(chunk.map(run))
  results.push(...chunkResults)
}

for (const result of results) {
  console.log(`running ${result.script} ... ${result.ok ? 'PASS' : 'FAIL'}`)
}

console.log('')
for (const result of results) {
  if (result.ok) continue
  console.error(`FAILED: ${result.script}\n  ${result.error.message}\n`)
}
const failed = results.filter(result => !result.ok)
console.log(
  `smoke: ${results.length - failed.length}/${results.length} pools OK`
)

process.exitCode = failed.length === 0 ? 0 : 1
