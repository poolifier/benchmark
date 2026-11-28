'use strict'
const WorkerNodes = require('worker-nodes')

const { BenchmarkDefaults, executeAsyncFn, parseIntOr } = require('./utils.cjs')

const size = parseIntOr(process.env.POOL_SIZE, BenchmarkDefaults.poolSize, 1)
const numIterations = parseIntOr(
  process.env.NUM_ITERATIONS,
  BenchmarkDefaults.numIterations,
  1
)
const data = {
  taskSize: parseIntOr(process.env.TASK_SIZE, BenchmarkDefaults.taskSize),
  taskType: process.env.TASK_TYPE || BenchmarkDefaults.taskType,
  test: 'MYBENCH',
}

const workerNodes = new WorkerNodes(require.resolve('./functions/index.cjs'), {
  maxWorkers: size,
  minWorkers: Math.floor(size / 2),
  taskTimeout: BenchmarkDefaults.idleTimeout,
})

/**
 *
 */
const run = async () => {
  const promises = new Set()
  for (let i = 0; i < numIterations; i++) {
    promises.add(workerNodes.call.functionToBench(data))
  }
  await Promise.all(promises)
  // eslint-disable-next-line n/no-process-exit
  process.exit()
}
;(async () => {
  await executeAsyncFn(run)
})()
