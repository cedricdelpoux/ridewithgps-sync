const ENV_NAME = "NEXT_RIDEWITHGPS_OPTIONS"

/**
 * @typedef {object} PathOptions
 * @property {string} [storeDir] Directory the routes and the activities are synced to, ".ridewithgps" by default
 */

/**
 * @typedef {import("ridewithgps-sync").Options & PathOptions} Options
 */

export const DEFAULT_PATHS = {storeDir: ".ridewithgps"}

/**
 * The next.config process hands the paths to the server code that reads the
 * routes, which is bundled apart and does not see the config.
 *
 * @param {PathOptions} paths
 */
export const setPaths = ({storeDir}) => {
  process.env[ENV_NAME] = JSON.stringify({storeDir})
}

/** @param {PathOptions} [overrides] */
export const resolvePaths = (overrides = {}) => ({
  ...DEFAULT_PATHS,
  ...JSON.parse(process.env[ENV_NAME] || "{}"),
  ...overrides,
})
