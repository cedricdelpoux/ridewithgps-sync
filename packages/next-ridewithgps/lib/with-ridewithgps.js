import {syncRideWithGps} from "ridewithgps-sync"

import {DEFAULT_PATHS, setPaths} from "./options.js"

const SYNC_PHASES = ["phase-development-server", "phase-production-build"]
const SYNCED_ENV_NAME = "NEXT_RIDEWITHGPS_SYNCED"

const logger = {
  info: (message) => console.log(`ridewithgps: ${message}`),
  warn: (message) => console.warn(`ridewithgps: ${message}`),
  error: (message) => console.error(`ridewithgps: ${message}`),
}

const sync = async (options) => {
  const {routes, activities} = await syncRideWithGps({logger, ...options})

  logger.info(
    `${routes.length} routes and ${activities.length} activities synced`
  )
}

let syncing

/**
 * Wrap a Next.js config so that the routes and the activities (the recorded
 * activities) of your account are synced once when `next dev` or `next build`
 * starts.
 *
 * @param {object | ((phase: string, context: object) => object | Promise<object>)} nextConfig
 * @param {import("./options.js").Options} [options]
 */
export const withRideWithGps = (nextConfig = {}, options = {}) => {
  const paths = {...DEFAULT_PATHS, ...options}

  return async (phase, context) => {
    setPaths(paths)

    // Next loads the config again in its workers, which inherit the environment
    const isSynced = syncing || process.env[SYNCED_ENV_NAME]

    if (SYNC_PHASES.includes(phase) && !isSynced) {
      process.env[SYNCED_ENV_NAME] = "1"
      syncing = sync(paths)
    }
    await syncing

    return typeof nextConfig === "function"
      ? nextConfig(phase, context)
      : nextConfig
  }
}
