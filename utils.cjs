// node:os avoids loading poolifier just for availableParallelism, which would
// pull cluster/fs/worker_threads/async_hooks into every worker.
const { availableParallelism } = require('node:os')

const executeAsyncFn = async fn => {
  try {
    await fn()
  } catch (e) {
    console.error(e)
    // eslint-disable-next-line n/no-process-exit
    process.exit(1)
  }
}

const TaskTypes = {
  CPU_INTENSIVE: 'CPU_INTENSIVE',
  IO_INTENSIVE: 'IO_INTENSIVE',
}

// Shared caps: CLI (bench.sh) and scripts (via parseIntOr) enforce the same
// upper bounds so a misconfigured value fails fast in one place.
const MAX_ITERATIONS = 10000000
const MAX_POOL_SIZE = 256
const MAX_TASK_SIZE = 10000

const BenchmarkDefaults = {
  idleTimeout: 60000,
  numIterations: 100000,
  poolSize: availableParallelism(),
  taskSize: 1000,
  taskType: TaskTypes.CPU_INTENSIVE,
}

// Parse an integer, keeping 0 (valid) when min=0, rejecting invalid values.
// Fallback is used only when the value is absent; an explicitly provided but
// invalid value throws a descriptive error instead of silently swapping in the default.
const parseIntOr = (value, fallback, min = 0, max = undefined) => {
  if (value === undefined || value === null) return fallback
  const str = String(value).trim()
  if (!/^[0-9]+$/.test(str)) {
    throw new Error(
      `Invalid integer value: '${value}' (expected a non-negative decimal integer)`
    )
  }
  // Compare with BigInt: Number.parseInt silently rounds the 2^53 boundary
  // (e.g. '9007199254740993' parses to the safe 9007199254740992).
  const exact = BigInt(str)
  if (exact > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error(
      `Invalid integer value: '${value}' (exceeds safe integer range)`
    )
  }
  const parsed = Number.parseInt(str, 10)
  if (parsed < min) {
    throw new Error(`Invalid integer value: '${value}' (must be >= ${min})`)
  }
  if (max !== undefined && parsed > max) {
    throw new Error(`Invalid integer value: '${value}' (must be <= ${max})`)
  }
  return parsed
}

module.exports = {
  BenchmarkDefaults,
  executeAsyncFn,
  MAX_ITERATIONS,
  MAX_POOL_SIZE,
  MAX_TASK_SIZE,
  parseIntOr,
  TaskTypes,
}
