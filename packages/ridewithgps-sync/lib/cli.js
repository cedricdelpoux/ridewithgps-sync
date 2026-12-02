import {parseArgs} from "node:util"

import {syncRideWithGps} from "./sync.js"

const USAGE = `Usage: ridewithgps-sync [options]

Sync the routes and the activities (the trips of the API) of your RideWithGPS account to a local directory, downloading
only what changed since the previous run. It reads RWGPS_API_KEY and
RWGPS_AUTH_TOKEN, see ridewithgps-sync-token to create them.

Options:
  --store-dir <dir>  Where the routes are kept (default: .ridewithgps)
  --with-pinned      Also sync the routes pinned in your library
  --skip-activities  Leave your recorded activities out
  --help             Show this help
`

/**
 * @param {string[]} args
 * @param {{logger?: import("./options.js").Logger}} [context]
 */
export async function runCli(args, {logger = console} = {}) {
  const {values} = parseArgs({
    args,
    options: {
      "store-dir": {type: "string"},
      "with-pinned": {type: "boolean"},
      "skip-activities": {type: "boolean"},
      help: {type: "boolean"},
    },
  })

  if (values.help) {
    logger.info(USAGE)
    return
  }

  const {routes, activities, fetchedCount, fetchedActivitiesCount} =
    await syncRideWithGps({
      logger,
      storeDir: values["store-dir"],
      withPinned: values["with-pinned"],
      withActivities: !values["skip-activities"],
    })

  logger.info(
    `${routes.length} routes (${fetchedCount} fetched) ` +
      `and ${activities.length} activities (${fetchedActivitiesCount} fetched)`
  )
}
