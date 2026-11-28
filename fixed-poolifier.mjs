import { FixedThreadPool, WorkerChoiceStrategies } from 'poolifier'

import { makeData, poolCounts, readEnv, runBenchmark } from './utils.cjs'

const { numIterations, poolSize, taskSize, taskType } = readEnv()
const { maxWorkers } = poolCounts(poolSize, false)

const fixedThreadPool = new FixedThreadPool(
  maxWorkers,
  './workers/poolifier/function-to-bench-worker.mjs',
  {
    enableTasksQueue: true,
    workerChoiceStrategy: WorkerChoiceStrategies.LEAST_USED,
  }
)

await runBenchmark(
  data => fixedThreadPool.execute(data),
  makeData({ taskSize, taskType }),
  numIterations
)
