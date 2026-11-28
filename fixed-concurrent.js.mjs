import { concurrent } from '@bitair/concurrent.js'

import {
  BenchmarkDefaults,
  makeData,
  poolCounts,
  readEnv,
  runBenchmark,
} from './utils.cjs'

const { numIterations, size, taskSize, taskType } = readEnv()
const { maxWorkers } = poolCounts(size, false)

concurrent.config({
  maxThreads: maxWorkers,
  minThreads: maxWorkers,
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
