import {resolve} from "node:path"

import {NETWORK_ERROR_CODE, createRideWithGpsClient} from "./client.js"
import {DEFAULT_OPTIONS} from "./options.js"
import {normalizeRoute, normalizeActivity} from "./routes.js"
import {createStore} from "./store.js"

const INITIAL_SYNC_SINCE = "1970-01-01"

const FETCH_CONCURRENCY = 4

const HTTP_FORBIDDEN = 403
const HTTP_NOT_FOUND = 404

const FETCH = "fetch"
const DELETE = "delete"

const isInPinnedCollection = (item) =>
  !item.collection || item.collection.type === "pinned"

const isRouteUnpin = (item) =>
  item.item_type === "route" &&
  item.action === "removed" &&
  isInPinnedCollection(item)

const sortByDatetime = (items) =>
  [...items].sort(
    (first, second) => Date.parse(first.datetime) - Date.parse(second.datetime)
  )

// Replayed in order, so that an item created then deleted since the last sync
// ends up deleted. Unpinning only drops the routes of other users.
const planChanges = ({
  items,
  itemType,
  withPinned = false,
  currentUserId = null,
}) => {
  const changeById = new Map()

  sortByDatetime(items.filter((item) => item.item_type === itemType)).forEach(
    (item) => {
      const id = String(item.item_id)

      switch (item.action) {
        case "created":
        case "updated":
          changeById.set(id, FETCH)
          break
        case "deleted":
          changeById.set(id, DELETE)
          break
        case "added":
          if (withPinned && isInPinnedCollection(item)) {
            changeById.set(id, FETCH)
          }
          break
        case "removed":
          if (
            withPinned &&
            isInPinnedCollection(item) &&
            item.item_user_id !== currentUserId
          ) {
            changeById.set(id, DELETE)
          }
          break
      }
    }
  )

  const getIdsWithChange = (change) =>
    [...changeById]
      .filter(([, itemChange]) => itemChange === change)
      .map(([id]) => id)

  return {
    idsToFetch: getIdsWithChange(FETCH),
    idsToDelete: getIdsWithChange(DELETE),
  }
}

export const planRouteChanges = ({items, withPinned, currentUserId}) => {
  const {idsToFetch, idsToDelete} = planChanges({
    items,
    itemType: "route",
    withPinned,
    currentUserId,
  })

  return {routeIdsToFetch: idsToFetch, routeIdsToDelete: idsToDelete}
}

export const planActivityChanges = ({items}) => {
  const {idsToFetch, idsToDelete} = planChanges({items, itemType: "trip"})

  return {activityIdsToFetch: idsToFetch, activityIdsToDelete: idsToDelete}
}

const runWithConcurrency = async ({values, concurrency, run}) => {
  const pendingValues = [...values]

  const runUntilNoneIsPending = async () => {
    while (pendingValues.length > 0) {
      await run(pendingValues.shift())
    }
  }

  await Promise.all(Array.from({length: concurrency}, runUntilNoneIsPending))
}

const isGone = (error) =>
  error.status === HTTP_NOT_FOUND || error.status === HTTP_FORBIDDEN

export const isRideWithGpsUnreachable = (error) =>
  error.code === NETWORK_ERROR_CODE || error.status >= 500

// Downloads what changed, and returns the ids it fetched and the ids it deleted
const applyChanges = async ({
  idsToFetch,
  idsToDelete,
  fetchItem,
  write,
  remove,
}) => {
  const goneIds = []

  await runWithConcurrency({
    values: idsToFetch,
    concurrency: FETCH_CONCURRENCY,
    run: async (id) => {
      try {
        await write(await fetchItem(id))
      } catch (error) {
        if (!isGone(error)) throw error

        goneIds.push(id)
      }
    },
  })

  for (const id of [...idsToDelete, ...goneIds]) {
    await remove(id)
  }

  return {
    fetchedCount: idsToFetch.length - goneIds.length,
    deletedCount: idsToDelete.length + goneIds.length,
  }
}

// The cursor only moves once every change is in the store, so that a sync
// stopped halfway applies the same items again next time. Changing
// `withPinned` or `withActivities` starts over, what was skipped or kept
// earlier being unknown.
export const syncItems = async ({
  client,
  store,
  withPinned = false,
  withActivities = false,
  logger,
}) => {
  const storedState = await store.readState()
  const hasOptionChanged =
    Boolean(storedState.withPinned) !== withPinned ||
    Boolean(storedState.withActivities) !== withActivities

  if (hasOptionChanged && storedState.rwgpsDatetime) {
    await store.deleteAll()
  }

  const since =
    !hasOptionChanged && storedState.rwgpsDatetime
      ? storedState.rwgpsDatetime
      : INITIAL_SYNC_SINCE

  const {items, meta} = await client.fetchSync({
    since,
    assets: withActivities ? "routes,trips" : "routes",
  })

  const currentUserId =
    withPinned && items.some(isRouteUnpin)
      ? (await client.fetchCurrentUser()).id
      : null

  const {routeIdsToFetch, routeIdsToDelete} = planRouteChanges({
    items,
    withPinned,
    currentUserId,
  })
  const {activityIdsToFetch, activityIdsToDelete} = withActivities
    ? planActivityChanges({items})
    : {activityIdsToFetch: [], activityIdsToDelete: []}

  if (routeIdsToFetch.length > 0) {
    logger?.info(
      `Fetching ${routeIdsToFetch.length} routes changed since ${since}`
    )
  }

  if (activityIdsToFetch.length > 0) {
    logger?.info(
      `Fetching ${activityIdsToFetch.length} activities changed since ${since}`
    )
  }

  const routes = await applyChanges({
    idsToFetch: routeIdsToFetch,
    idsToDelete: routeIdsToDelete,
    fetchItem: client.fetchRoute,
    write: store.writeRoute,
    remove: store.deleteRoute,
  })
  const activities = await applyChanges({
    idsToFetch: activityIdsToFetch,
    idsToDelete: activityIdsToDelete,
    fetchItem: client.fetchTrip,
    write: store.writeActivity,
    remove: store.deleteActivity,
  })

  await store.writeState({
    rwgpsDatetime: meta.rwgps_datetime,
    withPinned,
    withActivities,
  })

  return {
    fetchedCount: routes.fetchedCount,
    deletedCount: routes.deletedCount,
    fetchedActivitiesCount: activities.fetchedCount,
    deletedActivitiesCount: activities.deletedCount,
  }
}

/**
 * Sync the routes and the activities (the recorded activities) of your account to
 * the store, then read them.
 *
 * When RideWithGPS cannot be reached, it warns and returns what is already
 * stored.
 *
 * @param {import("./options.js").SyncOptions} [options]
 */
export const syncRideWithGps = async ({
  apiKey = process.env.RWGPS_API_KEY,
  authToken = process.env.RWGPS_AUTH_TOKEN,
  storeDir = DEFAULT_OPTIONS.storeDir,
  withPinned = DEFAULT_OPTIONS.withPinned,
  withActivities = DEFAULT_OPTIONS.withActivities,
  logger = console,
} = {}) => {
  if (!apiKey) {
    throw new Error("Missing `apiKey`: set RWGPS_API_KEY or pass the option")
  }

  if (!authToken) {
    throw new Error(
      "Missing `authToken`: set RWGPS_AUTH_TOKEN or pass the option"
    )
  }

  const store = createStore({dir: resolve(storeDir)})
  const client = createRideWithGpsClient({apiKey, authToken, logger})
  let counts = {
    fetchedCount: 0,
    deletedCount: 0,
    fetchedActivitiesCount: 0,
    deletedActivitiesCount: 0,
  }

  await store.init()

  try {
    counts = await syncItems({
      client,
      store,
      withPinned,
      withActivities,
      logger,
    })
  } catch (e) {
    if (!isRideWithGpsUnreachable(e)) throw e

    logger.warn(`${e.message}, using the stored items instead`)
  }

  return {
    routes: (await store.readRoutes()).map(normalizeRoute),
    activities: (await store.readActivities()).map(normalizeActivity),
    ...counts,
  }
}
