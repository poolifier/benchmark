# Poolifier benchmark versus other worker pools

## Table of contents

- [Description](#description)
- [Measurement modes](#measurement-modes)
- [Usage](#usage)
- [Results](#results)

## Description

To compare poolifier pools performance vs other pools performance we chose to use [hyperfine](https://github.com/sharkdp/hyperfine).  
We chose to use this tool because it allows to run isolated Node.js processes so each pool does not impact each other.

- External pools with which we compare the poolifier results:
  - [piscina](https://github.com/piscinajs/piscina)
  - [tinypool](https://github.com/tinylibs/tinypool)
  - [workerpool](https://github.com/josdejong/workerpool)
  - [worker-nodes](https://github.com/allegro/node-worker-nodes)
  - [concurrent.js](https://github.com/bitair-org/concurrent.js)
  - [nanothreads](https://github.com/snuffyDev/nanothreads)

> :information_source: **nanothreads is not currently measured**: the `fixed-nanothreads.mjs` script is present but commented out in `hyperfine_benchmarks.sh`, and no dynamic variant exists. It is listed above for historical reasons.

- External pools with which we used to compare the poolifier results:
  - [node-worker-threads-pool](https://github.com/SUCHMOKUO/node-worker-threads-pool): removed because it does not support dynamic modules import or import outside the task function. The task function is expected to be self-contained, which makes it difficult to use in real world application without ugly hacks.
  - [worker-threads-pool](https://github.com/watson/worker-threads-pool): removed because unmaintained since more than 4 years.
  - [threadwork](https://github.com/kevlened/threadwork): removed because unmaintained since more than 3 years.
  - [microjob](https://github.com/wilk/microjob): removed because unmaintained since more than 5 years.
  - [threads.js](https://github.com/andywer/threads.js): removed because not a threads pool.

> :warning: **We would need funds to run our benchmark more often and on Cloud VMs, please consider to sponsor the poolifier project**

## Measurement modes

Each measured pool has two variants in this repository:

- `dynamic-*.mjs` (or `.cjs`): configured with a minimum of `Math.floor(poolSize / 2)` and a maximum of `poolSize` workers. The exact floor depends on the pool's semantics (e.g. worker-nodes treats `minWorkers` as an availability threshold rather than a fixed count), so the configured bounds are the reference, not an exact worker count.
- `fixed-*.mjs` (or `.cjs`): the pool is configured with `poolSize` workers (no scale-down between a min and a max).

## Usage

To run the benchmark versus other worker pools you will need to:

- [Install hyperfine](https://github.com/sharkdp/hyperfine#installation)
- Clone the [benchmark repository](https://github.com/poolifier/benchmark)
- Run `pnpm install` in the benchmark cloned repository
- Run the `./bench.sh` script
- Run `pnpm test` for a quick smoke check of every measured pool (one small run per pool; `NUM_ITERATIONS`, `POOL_SIZE`, `TASK_SIZE` and `TASK_TYPE` are honored)

`bench.sh` honors the same environment variables. Precedence: defaults < `NUM_ITERATIONS`/`POOL_SIZE`/`TASK_SIZE`/`TASK_TYPE` (environment) < `-s`/`-i`/`-t`/`-n` (flags). Pool size is capped at 256 (auto-detected values are not capped) and iterations at 10,000,000; empty values are rejected, not silently defaulted.

> :warning: **Please be sure to use a quiet PC when you run the benchmark**

## [Results](https://bencher.dev/perf/poolifier-benchmark)

CPU intensive task with 100k `factorial(1000)` operations submitted to each pool: [https://bencher.dev/perf/poolifier-benchmark](https://bencher.dev/perf/poolifier-benchmark).
