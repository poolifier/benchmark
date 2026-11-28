// node:os availableParallelism requires Node 18.14+/19.4+, above the declared
// engines floor (>=18.0.0). The floor is already stale: poolifier (this repo's
// main subject) requires ^22.18.0 || >=24.3.0, so the feature is available in
// every supported environment. Loading poolifier just for this one re-export
// would pull cluster/fs/worker_threads/async_hooks into every worker.
// eslint-disable-next-line n/no-unsupported-features/node-builtins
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

// Shared caps: the CLI (bench.sh) and the scripts (via parseIntOr) enforce the
// same upper bounds so a misconfigured value fails fast in one place instead of
// silently hanging a runner.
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

// Parse an integer, keeping 0 (valid) when min=0, and rejecting invalid values.
// The fallback is only used when the value is absent (undefined/null); an
// explicitly provided but invalid value throws a descriptive error instead of
// silently swapping in the default or truncating a prefix. Only pure decimal
// digits are accepted (no negatives, floats, hex, exponents or partial prefixes).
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
