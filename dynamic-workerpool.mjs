import workerpool from 'workerpool'

import {
  BenchmarkDefaults,
  executeAsyncFn,
  MAX_ITERATIONS,
  MAX_POOL_SIZE,
  MAX_TASK_SIZE,
  parseIntOr,
} from './utils.cjs'

const poolSize = parseIntOr(
  process.env.POOL_SIZE,
  BenchmarkDefaults.poolSize,
  1,
  MAX_POOL_SIZE
)
const numIterations = parseIntOr(
  process.env.NUM_ITERATIONS,
  BenchmarkDefaults.numIterations,
  1,
  MAX_ITERATIONS
)
const dataArray = [
  'MYBENCH',
  process.env.TASK_TYPE ?? BenchmarkDefaults.taskType,
  parseIntOr(
    process.env.TASK_SIZE,
    BenchmarkDefaults.taskSize,
    0,
    MAX_TASK_SIZE
  ),
]

const workerPool = workerpool.pool(
  './workers/workerpool/function-to-bench-worker.mjs',
  {
    maxWorkers: poolSize,
    minWorkers: Math.floor(poolSize / 2),
    workerType: 'thread',
  }
)

/**
 *
 */
const run = async () => {
  const promises = new Set()
  for (let i = 0; i < numIterations; i++) {
    promises.add(workerPool.exec('functionToBench', dataArray))
  }
  await Promise.all(promises)
  // eslint-disable-next-line n/no-process-exit
  process.exit()
}

await executeAsyncFn(run)
