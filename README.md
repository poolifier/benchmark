# Poolifier benchmark versus other worker pools

## Table of contents

- [Description](#description)
- [Measurement modes](#measurement-modes)
- [Usage](#usage)
- [Results](#results)

## Description

To compare poolifier pools with other worker pools, we use [hyperfine](https://github.com/sharkdp/hyperfine), which runs each pool in an isolated Node.js process so that no pool impacts another.

- External pools with which we compare the poolifier results:
  - [piscina](https://github.com/piscinajs/piscina)
  - [tinypool](https://github.com/tinylibs/tinypool)
  - [workerpool](https://github.com/josdejong/workerpool)
  - [worker-nodes](https://github.com/allegro/node-worker-nodes)
  - [concurrent.js](https://github.com/bitair-org/concurrent.js)
  - [nanothreads](https://github.com/snuffyDev/nanothreads)

> :information_source: **nanothreads is not currently measured**: the `fixed-nanothreads.mjs` script is present but commented out in `hyperfine_benchmarks.sh`, and no dynamic variant exists. It is listed above for historical reasons.

- External pools with which we used to compare the poolifier results:
  - [node-worker-threads-pool](https://github.com/SUCHMOKUO/node-worker-threads-pool): removed because it does not support dynamic module imports or importing the task function outside the worker; the task function is expected to be self-contained, which makes it impractical to use without ugly hacks.
  - [worker-threads-pool](https://github.com/watson/worker-threads-pool): removed because unmaintained since more than 4 years.
  - [threadwork](https://github.com/kevlened/threadwork): removed because unmaintained since more than 3 years.
  - [microjob](https://github.com/wilk/microjob): removed because unmaintained since more than 5 years.
  - [threads.js](https://github.com/andywer/threads.js): removed because not a threads pool.

> :warning: **We would need funds to run our benchmark more often and on Cloud VMs, please consider to sponsor the poolifier project**

## Measurement modes

Each measured pool has two variants in this repository:

- `dynamic-*.mjs` (or `.cjs`): configured with a minimum of `Math.floor(poolSize / 2)` and a maximum of `poolSize` workers. The exact floor depends on the pool's semantics — workerpool's `minWorkers` is a real lower-bound count, while worker-nodes treats `minWorkers` as an availability threshold rather than a fixed count — so the configured bounds are the reference, not an exact worker count.
- `fixed-*.mjs` (or `.cjs`): the pool is configured with `poolSize` workers (no scale-down between a min and a max).

## Usage

To run the benchmark, you will need to:

- [Install hyperfine](https://github.com/sharkdp/hyperfine#installation)
- Clone the [benchmark repository](https://github.com/poolifier/benchmark)
- Run `pnpm install` in the benchmark cloned repository
- Run the `./bench.sh` script
- Run `pnpm test` for a quick smoke check of every measured pool (one small run per pool; `NUM_ITERATIONS`, `POOL_SIZE`, `TASK_SIZE` and `TASK_TYPE` are honored)

`bench.sh` honors the same environment variables. Precedence: defaults < `NUM_ITERATIONS`/`POOL_SIZE`/`TASK_SIZE`/`TASK_TYPE` (environment) < `-s`/`-i`/`-t`/`-n` (flags). `POOL_SIZE` is capped at 256 (auto-detected values are not capped), `NUM_ITERATIONS` at 10,000,000 and `TASK_SIZE` at 10,000; empty values are rejected, not silently defaulted.

> :warning: **Please be sure to use a quiet PC when you run the benchmark**

## Results

CPU intensive task (default `CPU_INTENSIVE` mode) with 100,000 `factorial(1000)` operations submitted to each pool: [bencher.dev](https://bencher.dev/perf/poolifier-benchmark).
