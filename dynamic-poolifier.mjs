import { DynamicThreadPool, WorkerChoiceStrategies } from 'poolifier'

import { makeData, poolCounts, readEnv, runBenchmark } from './utils.cjs'

const { numIterations, poolSize, taskSize, taskType } = readEnv()
const { maxWorkers, minWorkers } = poolCounts(poolSize, true)

const dynamicThreadPool = new DynamicThreadPool(
  minWorkers,
  maxWorkers,
  './workers/poolifier/function-to-bench-worker.mjs',
  {
    enableTasksQueue: true,
    workerChoiceStrategy: WorkerChoiceStrategies.LEAST_USED,
  }
)

await runBenchmark(
  data => dynamicThreadPool.execute(data),
  makeData({ taskSize, taskType }),
  numIterations
)
