/**
 * @typedef {object} Logger
 * @property {(message: string) => void} info
 * @property {(message: string) => void} warn
 * @property {(message: string) => void} error
 */

/**
 * @typedef {object} SyncOptions
 * @property {string} [apiKey] The API key of your RideWithGPS API client, the `RWGPS_API_KEY` variable by default
 * @property {string} [authToken] The authentication token of your account, the `RWGPS_AUTH_TOKEN` variable by default
 * @property {string} [storeDir] Directory the routes and activities are kept in, ".ridewithgps" by default. Delete it to fetch everything again.
 * @property {boolean} [withPinned] Also sync the routes pinned in your library, those of other users included, `false` by default
 * @property {boolean} [withActivities] Also sync your recorded activities, which RideWithGPS calls trips, `true` by default
 * @property {Logger} [logger] Receives the messages of the sync, `console` by default
 */

export const DEFAULT_OPTIONS = {
  storeDir: ".ridewithgps",
  withPinned: false,
  withActivities: true,
}
