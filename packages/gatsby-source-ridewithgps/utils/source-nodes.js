const path = require("path")

const DEFAULT_STORE_DIR = ".ridewithgps"

const ROUTE_NODE_TYPE = "RideWithGpsRoute"
const ACTIVITY_NODE_TYPE = "RideWithGpsActivity"

const createLogger = (reporter) => ({
  info: (message) => reporter.info(`source-ridewithgps: ${message}`),
  warn: (message) => reporter.warn(`source-ridewithgps: ${message}`),
  error: (message) => reporter.error(`source-ridewithgps: ${message}`),
})

const createNodes = async ({
  items,
  type,
  extend,
  actions,
  createContentDigest,
}) => {
  for (const item of items) {
    if (extend)
      extend({[type === ACTIVITY_NODE_TYPE ? "activity" : "route"]: item})

    await actions.createNode({
      ...item,
      internal: {type, contentDigest: createContentDigest(item)},
    })
  }
}

exports.createNodes = createNodes

exports.sourceNodes = async (
  {actions, createContentDigest, reporter, store},
  pluginOptions = {}
) => {
  if (!pluginOptions.apiKey) {
    reporter.warn("source-ridewithgps: Missing `apiKey` option")
    return
  }

  if (!pluginOptions.authToken) {
    reporter.warn("source-ridewithgps: Missing `authToken` option")
    return
  }

  const routesOptions = pluginOptions.routes || {}
  const activitiesOptions =
    pluginOptions.activities === false ? null : pluginOptions.activities || {}

  try {
    const {syncRideWithGps} = await import("ridewithgps-sync")
    const {directory} = store.getState().program
    const {
      routes,
      activities,
      fetchedCount,
      deletedCount,
      fetchedActivitiesCount,
    } = await syncRideWithGps({
      apiKey: pluginOptions.apiKey,
      authToken: pluginOptions.authToken,
      storeDir: path.resolve(
        directory,
        pluginOptions.storeDir || DEFAULT_STORE_DIR
      ),
      withPinned: Boolean(routesOptions.withPinned),
      withActivities: Boolean(activitiesOptions),
      logger: createLogger(reporter),
    })

    reporter.success(
      `source-ridewithgps: ${fetchedCount} routes fetched, ${deletedCount} deleted` +
        (activitiesOptions
          ? `, ${fetchedActivitiesCount} activities fetched`
          : "")
    )

    await createNodes({
      items: routes,
      type: ROUTE_NODE_TYPE,
      extend: routesOptions.extend,
      actions,
      createContentDigest,
    })

    if (activitiesOptions) {
      await createNodes({
        items: activities,
        type: ACTIVITY_NODE_TYPE,
        extend: activitiesOptions.extend,
        actions,
        createContentDigest,
      })
    }
  } catch (error) {
    if (pluginOptions.debug) {
      reporter.panic(`source-ridewithgps: `, error)
    } else {
      reporter.panic(`source-ridewithgps: ${error.message}`)
    }
  }
}
