# Contributing

Thanks for your interest in contributing to the poolifier benchmark repository. Please keep the changes focused on what this repository does and follow the [conventional commits](https://www.conventionalcommits.org/en/v1.0.0/) format for commit messages.

## What this repository is

This project compares poolifier with the most popular Node.js worker pools (piscina, tinypool, workerpool, worker-nodes, concurrent.js) by running each pool in an isolated Node.js process through [hyperfine](https://github.com/sharkdp/hyperfine). It is a measurement harness, not a library: environment variables, CLI flags, `BENCH.md`/`BENCH.json` exports and dynamic vs fixed pool-sizing semantics must remain stable.

## Requirements

- Node.js `^22.18.0 || >=24.3.0` (see `engines` in `package.json`)
- pnpm `>=9.0.0` (see `engines` in `package.json`); the repository pins `pnpm@12.23.0` via `packageManager`
- [hyperfine](https://github.com/sharkdp/hyperfine#installation) (only for the full benchmark, not for the smoke test)

## How to run the benchmark

```bash
pnpm install
./bench.sh
```

- `./bench.sh` accepts `-s <pool size>`, `-i <iterations>`, `-t <task type>` and `-n <task size>`. Precedence: defaults < `NUM_ITERATIONS`/`POOL_SIZE`/`TASK_SIZE`/`TASK_TYPE` (environment) < flags. Run `./bench.sh -h` for usage.
- `POOL_SIZE` is capped at 256 (auto-detected values are not capped), `NUM_ITERATIONS` at 10,000,000 and `TASK_SIZE` at 10,000; empty values are rejected, not silently defaulted.
- Use a quiet machine — the benchmark is sensitive to scheduling noise.

## How to check your changes

There is no unit test suite in this repository — the smoke test is the verification gate:

```bash
pnpm test
```

`pnpm test` runs one small benchmark per measured pool (defaults: 2 iterations, 2 workers, task size 10; honoring `NUM_ITERATIONS`, `POOL_SIZE`, `TASK_SIZE` and `TASK_TYPE`) and verifies that every script exits cleanly. It is fast enough to run after every change.

```bash
pnpm lint          # eslint (cached)
pnpm format        # biome format + eslint --fix
pnpm lint:fix      # eslint --fix (cached)
```

## Benchmark conventions

- **Isolation and warmup**: each pool runs in its own Node.js process via hyperfine — never import or share benchmark state across pools. Keep `--prepare 'sleep 5'` and `--warmup 3` in `hyperfine_benchmarks.sh`; do not weaken isolation for convenience. Keep the quiet-machine guidance in the README.
- **Fair comparison**: identical task, identical data and identical machine conditions across pools. Dynamic pools configure a floor of `Math.floor(poolSize / 2)` (upper bound `poolSize`); fixed pools configure exactly `poolSize`. Task payloads are built by `makeData()` in `utils.cjs`.
- **Output stability**: keep the `BENCH.md`/`BENCH.json` export contract (`--export-markdown`/`--export-json`) stable so results remain comparable over time. Do not change what the scripts run without checking that `smoke.mjs` stays in sync with `hyperfine_benchmarks.sh`.

## Measurement modes

Each measured pool ships two variants — `dynamic-*.mjs`/`.cjs` and `fixed-*.mjs`/`.cjs` (see the README's "Measurement modes" section). Dynamic pools are configured with a floor of `Math.floor(poolSize / 2)` and a maximum of `poolSize` workers; fixed pools are configured with exactly `poolSize`. The configured bounds are the reference, not an exact worker count — see the README's "Measurement modes" section for pool-specific semantics (e.g. worker-nodes treats `minWorkers` as an availability threshold) before touching pool-specific options.

## Pull requests

- Keep changes minimal and behavior-preserving; document new behavior in the README.
- Do not add license, security or conduct documents without owner approval.
