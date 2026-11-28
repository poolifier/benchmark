# Contributing

Thanks for your interest in contributing to the poolifier benchmark repository. Please keep changes focused on what this repository does and follow the [conventional commits](https://www.conventionalcommits.org/en/v1.0.0/) format for commit messages.

## What this repository is

This project compares poolifier with the most popular Node.js worker pools (piscina, tinypool, workerpool, worker-nodes, concurrent.js) by running each pool in an isolated Node.js process through [hyperfine](https://github.com/sharkdp/hyperfine). It is a measurement harness, not a library: environment variables, CLI flags, `BENCH.md`/`BENCH.json` exports and dynamic vs fixed pool-sizing semantics must remain stable.

The README is the single authoritative source for installation, running the benchmark, flags, environment variables, configuration caps and measurement modes — see its [Usage](./README.md#usage) and [Measurement modes](./README.md#measurement-modes) sections before touching pool-specific code.

## Requirements

- Node.js `^22.18.0 || >=24.3.0` (see `engines` in `package.json`)
- pnpm `>=9.0.0` (see `engines` in `package.json`; `packageManager` pins `pnpm@12.23.0`)
- [hyperfine](https://github.com/sharkdp/hyperfine#installation) — only for the full benchmark, not for the smoke test; see the README's Usage section

## How to verify your changes

There is no unit test suite in this repository — the smoke test is the verification gate:

```bash
pnpm test
```

`pnpm test` runs one small benchmark per measured pool and verifies that every script exits cleanly; see the README for details (including the small defaults and the environment variables it honors).

```bash
pnpm lint          # eslint (cached)
pnpm format        # biome format + eslint --fix
pnpm lint:fix      # eslint --fix (cached)
```

## Benchmark conventions

Benchmark conventions (isolation and warmup, fair comparison, output stability) and the dynamic vs fixed pool-sizing semantics are governed by the [agent instructions](./.github/copilot-instructions.md) and the README — they are requirements, not suggestions.

## Pull requests

- Keep changes minimal and behavior-preserving; document new behavior in the README.
- Do not add new license, security or conduct documents without owner approval.
