'use strict'
const WorkerNodes = require('worker-nodes')

const {
  BenchmarkDefaults,
  executeAsyncFn,
  MAX_ITERATIONS,
  MAX_POOL_SIZE,
  MAX_TASK_SIZE,
  parseIntOr,
} = require('./utils.cjs')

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

const workerNodes = new WorkerNodes(require.resolve('./functions/index.cjs'), {
  maxWorkers: poolSize,
  minWorkers: Math.floor(poolSize / 2),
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
