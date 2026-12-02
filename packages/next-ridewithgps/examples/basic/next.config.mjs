import {resolve} from "node:path"

import {withRideWithGps} from "next-ridewithgps"

const nextConfig = {
  // The adapter is linked from the monorepo, outside of this folder
  turbopack: {root: resolve(import.meta.dirname, "../../../..")},
}

export default withRideWithGps(nextConfig)
