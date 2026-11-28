import workerpool from 'workerpool'

import { makeData, poolCounts, readEnv, runBenchmark } from './utils.cjs'

const { numIterations, size, taskSize, taskType } = readEnv()
const { maxWorkers } = poolCounts(size, false)

const workerPool = workerpool.pool(
  './workers/workerpool/function-to-bench-worker.mjs',
  {
    maxWorkers,
    minWorkers: maxWorkers,
    workerType: 'thread',
  }
)

await runBenchmark(
  data => workerPool.exec('functionToBench', [data]),
  makeData({ taskSize, taskType }),
  numIterations
)
