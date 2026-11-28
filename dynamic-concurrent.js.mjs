import { concurrent } from '@bitair/concurrent.js'

import {
  BenchmarkDefaults,
  makeData,
  poolCounts,
  readEnv,
  runBenchmark,
} from './utils.cjs'

const { numIterations, size, taskSize, taskType } = readEnv()
const { maxWorkers, minWorkers } = poolCounts(size, true)

concurrent.config({
  maxThreads: maxWorkers,
  minThreads: minWorkers,
  threadIdleTimeout: BenchmarkDefaults.idleTimeout,
})

const functionToBenchModule = concurrent.import(
  new URL('./functions/index.mjs', import.meta.url)
)

await runBenchmark(
  async data => {
    const { functionToBench } = await functionToBenchModule.load()
    return functionToBench(data)
  },
  makeData({ taskSize, taskType }),
  numIterations
)
