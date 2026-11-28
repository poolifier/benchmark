const { availableParallelism } = require('poolifier')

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
const parseIntOr = (value, fallback, min = 0) => {
  if (value === undefined || value === null) return fallback
  const str = String(value).trim()
  if (!/^[0-9]+$/.test(str)) {
    throw new Error(
      `Invalid integer value: '${value}' (expected a non-negative decimal integer)`
    )
  }
  const parsed = Number.parseInt(str, 10)
  if (!Number.isSafeInteger(parsed)) {
    throw new Error(
      `Invalid integer value: '${value}' (exceeds safe integer range)`
    )
  }
  if (parsed < min) {
    throw new Error(`Invalid integer value: '${value}' (must be >= ${min})`)
  }
  return parsed
}

module.exports = {
  BenchmarkDefaults,
  executeAsyncFn,
  parseIntOr,
  TaskTypes,
}
