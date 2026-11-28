#!/usr/bin/env bash

set -euo pipefail

usage_text() {
    echo "Usage: $0 [-s <pool size> -i <number of iterations> -t <CPU_INTENSIVE|IO_INTENSIVE>] [-n <task size>] [-h]"
}

usage() {
    usage_text 1>&2
    exit 1
}

validate_int() {
    local name="$1" value="$2" min="$3" max="${4:-}"
    if [[ -z "$value" ]]; then
        echo "Error: $name is required (got an empty value)" >&2
        usage
    fi
    if [[ ! "$value" =~ ^[0-9]+$ ]]; then
        echo "Error: $name must be a non-negative integer, got '$value'" >&2
        usage
    fi
    # Compare with awk rather than bash arithmetic: `[[ "$value" -lt "$min" ]]`
    # misparses leading zeros (octal) and overflows on huge integers, printing
    # an error but continuing with an inconsistent value.
    local belowMin aboveMax
    belowMin=$(awk -v v="$value" -v m="$min" 'BEGIN { print (v + 0 < m + 0) ? "1" : "0" }')
    if [[ "$belowMin" == "1" ]]; then
        echo "Error: $name must be >= $min, got '$value'" >&2
        usage
    fi
    if [[ -n "$max" ]]; then
        aboveMax=$(awk -v v="$value" -v m="$max" 'BEGIN { print (v + 0 > m + 0) ? "1" : "0" }')
        if [[ "$aboveMax" == "1" ]]; then
            echo "Error: $name must be <= $max, got '$value'" >&2
            usage
        fi
    fi
}

while getopts ":s:i:t:n:h" option
do
  case "${option}" in
    s)
      poolSize=${OPTARG}
      ;;
    i)
      iterations=${OPTARG}
      ;;
    t)
      taskType=${OPTARG}
      ;;
    n)
      taskSize=${OPTARG}
      ;;
    :)
      echo "Error: Missing option argument for '-${OPTARG}'" >&2;
      usage
      ;;
    \?)
      # Invalid option
      echo "Error: Unknown or invalid option for '-${OPTARG}'" >&2;
      usage
      ;;
    h)
      usage_text
      exit 0
      ;;
    *)
      usage
      ;;
  esac
done

# Reject unexpected positional arguments instead of silently ignoring them.
if (( OPTIND <= $# )); then
  echo "Error: unexpected arguments: ${*:$OPTIND}" >&2
  usage
fi

# Precedence: defaults < environment variables < CLI flags. Explicitly empty
# values (CLI flag or env var) are rejected after the effective value is
# chosen, so a flag can still override an empty env var. Bounds and defaults
# are derived from the canonical configuration in utils.cjs (single source of
# truth) so the CLI and the scripts enforce the same limits.
if ! _config=$(node -p 'const u = require("./utils.cjs"); [u.MAX_POOL_SIZE, u.MAX_ITERATIONS, u.MAX_TASK_SIZE, u.BenchmarkDefaults.taskSize, u.BenchmarkDefaults.numIterations, u.BenchmarkDefaults.taskType].join(" ")'); then
  echo "Error: cannot read caps and defaults from utils.cjs" >&2
  exit 1
fi
read -r MAX_POOL_SIZE MAX_ITERATIONS MAX_TASK_SIZE DEFAULT_TASK_SIZE DEFAULT_ITERATIONS DEFAULT_TASK_TYPE <<<"$_config"
unset _config

# Presence of a CLI flag or environment variable is captured before merging —
# it drives the "empty value" rejection and is what allows a flag to override
# an empty env var.
taskSizeGiven=0
[[ -n "${taskSize+x}" || -n "${TASK_SIZE+x}" ]] && taskSizeGiven=1
iterationsGiven=0
[[ -n "${iterations+x}" || -n "${NUM_ITERATIONS+x}" ]] && iterationsGiven=1
poolSizeGiven=0
[[ -n "${poolSize+x}" || -n "${POOL_SIZE+x}" ]] && poolSizeGiven=1

if [[ -n "${taskSize+x}" ]]; then
  taskSize=${taskSize}
elif [[ -n "${TASK_SIZE+x}" ]]; then
  taskSize=${TASK_SIZE}
else
  taskSize="$DEFAULT_TASK_SIZE"
fi
if [[ -n "${iterations+x}" ]]; then
  numIterations=${iterations}
elif [[ -n "${NUM_ITERATIONS+x}" ]]; then
  numIterations=${NUM_ITERATIONS}
else
  numIterations="$DEFAULT_ITERATIONS"
fi
if [[ -n "${taskType+x}" ]]; then
  taskType=${taskType}
elif [[ -n "${TASK_TYPE+x}" ]]; then
  taskType=${TASK_TYPE}
else
  taskType="$DEFAULT_TASK_TYPE"
fi
# Pool size: CLI flag > env var > auto-detect. Auto-detect stays unset — the
# scripts apply the canonical default (BenchmarkDefaults.poolSize), which is
# never capped, so an auto-detected count never needs to be exported.
if [[ -n "${poolSize+x}" ]]; then
  poolSize=${poolSize}
elif [[ -n "${POOL_SIZE+x}" ]]; then
  poolSize=${POOL_SIZE}
else
  poolSize=""
fi

# Trim leading/trailing whitespace in the merged values, consistent with
# parseIntOr (the scripts), so the CLI accepts what the scripts already accept.
for _var in taskSize numIterations poolSize taskType; do
  _val=${!_var}
  while [[ "$_val" =~ ^[[:space:]]+ ]]; do _val="${_val#?}"; done
  while [[ "$_val" =~ [[:space:]]+$ ]]; do _val="${_val%?}"; done
  printf -v "$_var" '%s' "$_val"
done
unset _val _var

if [[ "$taskSizeGiven" == "1" ]]; then
  validate_int "task size" "$taskSize" 0 $MAX_TASK_SIZE
fi
if [[ "$iterationsGiven" == "1" ]]; then
  validate_int "iterations" "$numIterations" 1 $MAX_ITERATIONS
fi
if [[ "$poolSizeGiven" == "1" ]]; then
  validate_int "pool size" "$poolSize" 1 $MAX_POOL_SIZE
fi

if [[ -z "${taskType}" ]]; then
  echo "Error: task type cannot be empty (got an empty value)" >&2
  usage
fi

case "${taskType}" in
  CPU_INTENSIVE|IO_INTENSIVE)
    ;;
  *)
    echo "Error: Invalid task type '${taskType}'. Expected CPU_INTENSIVE or IO_INTENSIVE." >&2
    usage
    ;;
esac

if [[ -n "${poolSize}" ]]; then
  echo "Running benchmarks with pool size: ${poolSize}, number of iterations: ${numIterations}, task type: ${taskType} and task size: ${taskSize}"
else
  echo "Running benchmarks with pool size: auto, number of iterations: ${numIterations}, task type: ${taskType} and task size: ${taskSize}"
fi
export NODE_ENV=production
export TASK_TYPE="${taskType}"
export TASK_SIZE="${taskSize}"
export NUM_ITERATIONS="${numIterations}"
if [[ -n "${poolSize}" ]]; then
  export POOL_SIZE="${poolSize}"
fi

if [[ "$OSTYPE" == darwin* ]] && command -v caffeinate >/dev/null 2>&1; then
  caffeinate ./hyperfine_benchmarks.sh
elif [[ "$OSTYPE" == linux* ]] && command -v systemd-inhibit >/dev/null 2>&1; then
  systemd-inhibit --what=idle ./hyperfine_benchmarks.sh
else
  echo "Warning: no idle-prevention tool available for $OSTYPE; continuing without it" >&2
  ./hyperfine_benchmarks.sh
fi
