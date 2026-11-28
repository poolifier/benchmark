import { Tinypool } from 'tinypool'

import {
  BenchmarkDefaults,
  makeData,
  poolCounts,
  readEnv,
  runBenchmark,
} from './utils.cjs'

const { numIterations, poolSize, taskSize, taskType } = readEnv()
const { maxWorkers } = poolCounts(poolSize, false)

const tinypool = new Tinypool({
  filename: './functions/function-to-bench.mjs',
  idleTimeout: BenchmarkDefaults.idleTimeout,
  maxThreads: maxWorkers,
  minThreads: maxWorkers,
})

await runBenchmark(
  data => tinypool.run(data),
  makeData({ taskSize, taskType }),
  numIterations
)
