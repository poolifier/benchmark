import workerpool from 'workerpool'

import functionToBench from '../../functions/function-to-bench.mjs'

workerpool.worker({
  functionToBench,
})
