/**
 * @typedef {import("./lib/options.js").SyncOptions} Options
 * @typedef {import("./lib/options.js").Logger} Logger
 * @typedef {import("./lib/routes.js").Route} Route
 * @typedef {import("./lib/routes.js").Activity} Activity
 */

export {generateToken} from "./lib/auth.js"
export {normalizeRoute, normalizeActivity} from "./lib/routes.js"
export {readRideWithGps} from "./lib/read.js"
export {syncRideWithGps} from "./lib/sync.js"
export {hasRouteChanges, verifyWebhookSignature} from "./lib/webhook.js"
