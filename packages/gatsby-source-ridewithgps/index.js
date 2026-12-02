const {
  hasRouteChanges,
  verifyWebhookSignature,
} = require("ridewithgps-sync/webhook")
const {normalizeRoute} = require("ridewithgps-sync/store")

// The same sync the plugin runs, for the code that is not a Gatsby build such
// as a serverless function, which needs a writable `storeDir` like `/tmp`
const getRoutes = async ({apiKey, authToken, storeDir, withPinned} = {}) => {
  const {syncRideWithGps} = await import("ridewithgps-sync")
  const {routes} = await syncRideWithGps({
    apiKey,
    authToken,
    storeDir,
    withPinned,
    withActivities: false,
  })

  return routes
}

module.exports = {
  getRoutes,
  hasRouteChanges,
  normalizeRoute,
  verifyWebhookSignature,
}
