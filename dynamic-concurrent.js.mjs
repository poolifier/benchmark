import { concurrent } from '@bitair/concurrent.js'

import {
  BenchmarkDefaults,
  executeAsyncFn,
  makeData,
  poolCounts,
  readEnv,
} from './utils.cjs'

const { numIterations, poolSize, taskSize, taskType } = readEnv()
const { maxWorkers, minWorkers } = poolCounts(poolSize, true)

concurrent.config({
  maxThreads: maxWorkers,
  minThreads: minWorkers,
  threadIdleTimeout: BenchmarkDefaults.idleTimeout,
})

const functionToBenchModule = concurrent.import(
  new URL('./functions/index.mjs', import.meta.url)
)

const data = makeData({ taskSize, taskType })

// sequential load-then-submit: each awaited load lets the task go out before
// the next load starts (an un-awaited per-iteration preparation would burst
// all loads before any task is dispatched)
const run = async () => {
  const promises = new Set()
  for (let i = 0; i < numIterations; i++) {
    const { functionToBench } = await functionToBenchModule.load()
    promises.add(functionToBench(data))
  }
  await Promise.all(promises)
  // eslint-disable-next-line n/no-process-exit
  process.exit()
}

await executeAsyncFn(run)
