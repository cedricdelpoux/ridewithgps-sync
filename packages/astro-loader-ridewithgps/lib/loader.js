import {resolve} from "node:path"
import {fileURLToPath} from "node:url"

import {syncRideWithGps} from "ridewithgps-sync"

import {createRouteSchema, createActivitySchema} from "./schema.js"

const createLogger = (logger) => ({
  info: (message) => logger.info(message),
  warn: (message) => logger.warn(message),
  error: (message) => logger.error(message),
})

// Routes and activities come from the same sync: a site loading both collections
// syncs once
const syncs = new Map()

export const resetSyncs = () => syncs.clear()

const sync = (options, logger) => {
  const key = JSON.stringify(options)

  if (!syncs.has(key)) {
    syncs.set(key, syncRideWithGps({...options, logger}))
  }

  return syncs.get(key)
}

const createLoader =
  ({name, schema, key}) =>
  /**
   * @param {Omit<import("ridewithgps-sync").Options, "logger">} [options] The options of `ridewithgps-sync`. `storeDir` is relative to the root of the site.
   * @returns {import("astro/loaders").Loader}
   */
  (options = {}) => ({
    name,
    schema: schema(),
    load: async ({store, parseData, generateDigest, logger, config}) => {
      const rootDir = fileURLToPath(config.root)
      const result = await sync(
        {
          ...options,
          storeDir: resolve(rootDir, options.storeDir ?? ".ridewithgps"),
        },
        createLogger(logger)
      )
      const items = new Map(result[key].map((item) => [item.id, item]))

      for (const [id, data] of items) {
        const digest = generateDigest(data)

        if (store.get(id)?.digest === digest) continue

        store.set({id, data: await parseData({id, data}), digest})
      }

      for (const id of store.keys()) {
        if (!items.has(id)) store.delete(id)
      }
    },
  })

/** One entry per route, its id being the id of the route. */
export const rideWithGpsRoutesLoader = createLoader({
  name: "ridewithgps-routes-loader",
  schema: createRouteSchema,
  key: "routes",
})

/** One entry per activity, the recorded trips of your account. */
export const rideWithGpsActivitiesLoader = createLoader({
  name: "ridewithgps-activities-loader",
  schema: createActivitySchema,
  key: "activities",
})
