import Piscina from 'piscina'

import {
  BenchmarkDefaults,
  makeData,
  poolCounts,
  readEnv,
  runBenchmark,
} from './utils.cjs'

const { numIterations, size, taskSize, taskType } = readEnv()
const { maxWorkers } = poolCounts(size, false)

const piscina = new Piscina({
  filename: './functions/function-to-bench.mjs',
  idleTimeout: BenchmarkDefaults.idleTimeout,
  maxThreads: maxWorkers,
  minThreads: maxWorkers,
})

await runBenchmark(
  data => piscina.run(data),
  makeData({ taskSize, taskType }),
  numIterations
)
