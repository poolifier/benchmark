import { DynamicThreadPool, WorkerChoiceStrategies } from 'poolifier'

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
const data = {
  taskSize: parseIntOr(
    process.env.TASK_SIZE,
    BenchmarkDefaults.taskSize,
    0,
    MAX_TASK_SIZE
  ),
  taskType: process.env.TASK_TYPE ?? BenchmarkDefaults.taskType,
  test: 'MYBENCH',
}

const dynamicThreadPool = new DynamicThreadPool(
  Math.floor(poolSize / 2),
  poolSize,
  './workers/poolifier/function-to-bench-worker.mjs',
  {
    enableTasksQueue: true,
    workerChoiceStrategy: WorkerChoiceStrategies.LEAST_USED,
  }
)

/**
 *
 */
const run = async () => {
  const promises = new Set()
  for (let i = 0; i < numIterations; i++) {
    promises.add(dynamicThreadPool.execute(data))
  }
  await Promise.all(promises)
  // eslint-disable-next-line n/no-process-exit
  process.exit()
}

await executeAsyncFn(run)
