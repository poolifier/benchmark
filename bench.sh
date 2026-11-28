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
      if (( OPTIND <= $# )); then
        echo "Error: unexpected arguments: ${*:$OPTIND}" >&2
        usage
      fi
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
# env vars are rejected (consistent with empty CLI flags). The upper bounds
# below mirror MAX_POOL_SIZE/MAX_ITERATIONS in utils.cjs.
readonly MAX_POOL_SIZE=256
readonly MAX_ITERATIONS=10000000

for var in TASK_TYPE TASK_SIZE NUM_ITERATIONS POOL_SIZE; do
  if [[ -n "${!var+x}" && -z "${!var}" ]]; then
    echo "Error: $var cannot be empty (got an empty value)" >&2
    usage
  fi
done

if [[ -n "${taskSize+x}" ]]; then
  taskSize=${taskSize}
elif [[ -n "${TASK_SIZE+x}" ]]; then
  taskSize=${TASK_SIZE}
else
  taskSize=1000
fi
if [[ -n "${iterations+x}" ]]; then
  numIterations=${iterations}
elif [[ -n "${NUM_ITERATIONS+x}" ]]; then
  numIterations=${NUM_ITERATIONS}
else
  numIterations=100000
fi
if [[ -n "${taskType+x}" ]]; then
  taskType=${taskType}
elif [[ -n "${TASK_TYPE+x}" ]]; then
  taskType=${TASK_TYPE}
else
  taskType='CPU_INTENSIVE'
fi

if [[ -n "${taskSize+x}" || -n "${TASK_SIZE+x}" ]]; then
  validate_int "task size" "$taskSize" 0
fi
if [[ -n "${iterations+x}" || -n "${NUM_ITERATIONS+x}" ]]; then
  validate_int "iterations" "$numIterations" 1 $MAX_ITERATIONS
fi

if [[ -n "${taskType+x}" && -z "${taskType}" ]]; then
  echo "Error: task type cannot be empty (got an empty value)" >&2
  usage
fi

# Pool size: CLI flag > env var > auto-detect. The upper bound applies only to
# provided values (a legitimate auto-detected count must not be rejected).
if [[ -n "${poolSize+x}" ]]; then
  validate_int "pool size" "$poolSize" 1 $MAX_POOL_SIZE
elif [[ -n "${POOL_SIZE+x}" ]]; then
  poolSize=${POOL_SIZE}
  validate_int "pool size" "$poolSize" 1 $MAX_POOL_SIZE
else
  poolSize=""
  if [[ "$OSTYPE" == darwin* ]]; then
    poolSize=$(sysctl -n hw.ncpu 2>/dev/null) || poolSize=""
  elif command -v nproc >/dev/null 2>&1; then
    poolSize=$(nproc --all 2>/dev/null || nproc 2>/dev/null) || poolSize=""
  fi
  if [[ -z "$poolSize" ]]; then
    poolSize=4
    echo "Warning: cannot detect CPU count automatically; falling back to pool size ${poolSize}" >&2
  fi
fi

case "${taskType}" in
  CPU_INTENSIVE|IO_INTENSIVE)
    ;;
  *)
    echo "Error: Invalid task type '${taskType}'. Expected CPU_INTENSIVE or IO_INTENSIVE." >&2
    usage
    ;;
esac

echo "Running benchmarks with pool size: ${poolSize}, number of iterations: ${numIterations}, task type: ${taskType} and task size: ${taskSize}"
export NODE_ENV=production
export TASK_TYPE="${taskType}"
export TASK_SIZE="${taskSize}"
export POOL_SIZE="${poolSize}"
export NUM_ITERATIONS="${numIterations}"

if [[ "$OSTYPE" == darwin* ]] && command -v caffeinate >/dev/null 2>&1; then
  caffeinate ./hyperfine_benchmarks.sh
elif [[ "$OSTYPE" == linux* ]] && command -v systemd-inhibit >/dev/null 2>&1; then
  systemd-inhibit --what=idle ./hyperfine_benchmarks.sh
else
  echo "Warning: no idle-prevention tool available for $OSTYPE; continuing without it" >&2
  ./hyperfine_benchmarks.sh
fi
