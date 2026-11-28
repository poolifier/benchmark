'use strict'
const WorkerNodes = require('worker-nodes')

const {
  BenchmarkDefaults,
  makeData,
  poolCounts,
  readEnv,
  runBenchmark,
} = require('./utils.cjs')

const { numIterations, poolSize, taskSize, taskType } = readEnv()
const { maxWorkers, minWorkers } = poolCounts(poolSize, true)

const workerNodes = new WorkerNodes(require.resolve('./functions/index.cjs'), {
  maxWorkers,
  minWorkers,
  taskTimeout: BenchmarkDefaults.idleTimeout,
})

;(async () => {
  await runBenchmark(
    data => workerNodes.call.functionToBench(data),
    makeData({ taskSize, taskType }),
    numIterations
  )
})()
