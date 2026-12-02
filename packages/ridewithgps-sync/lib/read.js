import {resolve} from "node:path"

import {DEFAULT_OPTIONS} from "./options.js"
import {normalizeRoute, normalizeActivity} from "./routes.js"
import {createStore} from "./store.js"

/**
 * Read what a sync stored, without any request.
 *
 * @param {{storeDir?: string}} [options]
 * @returns {Promise<{routes: import("./routes.js").Route[], activities: import("./routes.js").Activity[]}>}
 */
export const readRideWithGps = async ({
  storeDir = DEFAULT_OPTIONS.storeDir,
} = {}) => {
  const store = createStore({dir: resolve(/*turbopackIgnore: true*/ storeDir)})

  return {
    routes: (await store.readRoutes()).map(normalizeRoute),
    activities: (await store.readActivities()).map(normalizeActivity),
  }
}
