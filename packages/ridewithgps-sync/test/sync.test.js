import {mkdtempSync} from "node:fs"
import {tmpdir} from "node:os"
import {join} from "node:path"

import {beforeEach, expect, test} from "vitest"

import {RideWithGpsError} from "../lib/client.js"
import {createStore} from "../lib/store.js"
import {planRouteChanges, syncItems} from "../lib/sync.js"
import routeFixtureFile from "./fixtures/route.json"
import syncFixture from "./fixtures/sync.json"

const {route: routeFixture} = routeFixtureFile

const CURRENT_USER_ID = 1

const buildRoute = (routeId) => ({
  ...routeFixture,
  id: Number(routeId),
  name: `Route ${routeId}`,
})

const createFakeClient = ({sync = syncFixture, missingRouteIds = []} = {}) => {
  const calls = {sinces: [], fetchedRouteIds: []}

  return {
    calls,
    fetchSync: async ({since}) => {
      calls.sinces.push(since)

      return sync
    },
    fetchRoute: async (routeId) => {
      calls.fetchedRouteIds.push(routeId)

      if (missingRouteIds.includes(routeId)) {
        throw new RideWithGpsError({message: "Not found", status: 404})
      }

      return buildRoute(routeId)
    },
    fetchCurrentUser: async () => ({id: CURRENT_USER_ID}),
  }
}

const readStoredRouteIds = async (store) =>
  (await store.readRoutes()).map(({id}) => String(id)).sort()

let store

beforeEach(() => {
  store = createStore({
    dir: mkdtempSync(join(tmpdir(), "ridewithgps-store-")),
  })
})

test("syncItems starts from 1970 on an empty store", async () => {
  const client = createFakeClient()

  await syncItems({client, store})

  expect(client.calls.sinces).toEqual(["1970-01-01"])
})

test("syncItems writes the created and updated routes", async () => {
  const client = createFakeClient()

  await syncItems({client, store})

  expect(client.calls.fetchedRouteIds.sort()).toEqual(["101", "201"])
  expect(await readStoredRouteIds(store)).toEqual(["101", "201"])
})

test("syncItems overwrites an updated route already stored", async () => {
  await store.writeRoute({...buildRoute("101"), name: "Outdated name"})

  await syncItems({client: createFakeClient(), store})

  expect((await store.readRoute("101")).name).toBe("Route 101")
})

test("syncItems removes the deleted routes from the store", async () => {
  await store.writeRoute(buildRoute("102"))

  const {deletedCount} = await syncItems({client: createFakeClient(), store})

  expect(await store.readRoute("102")).toBe(null)
  expect(deletedCount).toBe(1)
})

test("syncItems keeps the cursor for the next sync", async () => {
  await syncItems({client: createFakeClient(), store})

  const client = createFakeClient({sync: {items: [], meta: syncFixture.meta}})

  await syncItems({client, store})

  expect(client.calls.sinces).toEqual([syncFixture.meta.rwgps_datetime])
})

test("syncItems does not move the cursor when a fetch fails", async () => {
  const client = createFakeClient()

  client.fetchRoute = async () => {
    throw new RideWithGpsError({message: "Unavailable", status: 503})
  }

  await await expect(syncItems({client, store})).rejects.toThrow()
  expect((await store.readState()).rwgpsDatetime).toBe(undefined)
})

test("syncItems drops a route that can no longer be fetched", async () => {
  await store.writeRoute(buildRoute("201"))

  await syncItems({
    client: createFakeClient({missingRouteIds: ["201"]}),
    store,
  })

  expect(await readStoredRouteIds(store)).toEqual(["101"])
})

test("syncItems ignores the pinned routes by default", async () => {
  const client = createFakeClient()

  await syncItems({client, store})

  expect(client.calls.fetchedRouteIds.includes("301")).toBe(false)
})

test("syncItems fetches the pinned routes with withPinned", async () => {
  await syncItems({client: createFakeClient(), store, withPinned: true})

  expect(await readStoredRouteIds(store)).toEqual(["101", "201", "301"])
})

test("syncItems starts over when withPinned changes", async () => {
  await syncItems({client: createFakeClient(), store})

  const client = createFakeClient()

  await syncItems({client, store, withPinned: true})

  expect(client.calls.sinces).toEqual(["1970-01-01"])
  expect(await readStoredRouteIds(store)).toEqual(["101", "201", "301"])
})

const buildSyncItem = ({routeId, action, minute, itemUserId = 1}) => ({
  item_type: "route",
  item_id: routeId,
  item_user_id: itemUserId,
  item_url: `https://ridewithgps.com/api/v1/routes/${routeId}.json`,
  action,
  datetime: `2024-09-05T06:${String(minute).padStart(2, "0")}:00Z`,
  collection:
    action === "added" || action === "removed"
      ? {id: 2, type: "pinned", url: null}
      : null,
})

test("planRouteChanges applies the actions in chronological order", () => {
  const items = [
    buildSyncItem({routeId: 1, action: "deleted", minute: 2}),
    buildSyncItem({routeId: 1, action: "created", minute: 1}),
  ]

  expect(planRouteChanges({items, withPinned: false})).toEqual({
    routeIdsToFetch: [],
    routeIdsToDelete: ["1"],
  })
})

test("planRouteChanges keeps an own route after it is unpinned", () => {
  const items = [
    buildSyncItem({routeId: 1, action: "created", minute: 1}),
    buildSyncItem({routeId: 1, action: "added", minute: 2}),
    buildSyncItem({routeId: 1, action: "removed", minute: 3}),
    buildSyncItem({routeId: 2, action: "added", minute: 4, itemUserId: 2}),
    buildSyncItem({routeId: 2, action: "removed", minute: 5, itemUserId: 2}),
  ]

  expect(
    planRouteChanges({items, withPinned: true, currentUserId: CURRENT_USER_ID})
  ).toEqual({routeIdsToFetch: ["1"], routeIdsToDelete: ["2"]})
})

const buildActivity = (activityId) => ({
  ...routeFixture,
  id: Number(activityId),
  name: `Activity ${activityId}`,
})

const activityItem = (activityId, action, minute) => ({
  ...buildSyncItem({routeId: activityId, action, minute}),
  item_type: "trip",
})

const createActivityClient = (items) => {
  const calls = {assets: [], activityIds: []}

  return {
    calls,
    fetchSync: async ({assets}) => {
      calls.assets.push(assets)

      return {items, meta: {rwgps_datetime: "2024-09-05T07:00:00Z"}}
    },
    fetchRoute: async (routeId) => buildRoute(routeId),
    fetchTrip: async (activityId) => {
      calls.activityIds.push(activityId)

      return buildActivity(activityId)
    },
  }
}

test("syncItems leaves the activities out by default", async () => {
  const client = createActivityClient([activityItem(9, "created", 1)])

  await syncItems({client, store})

  expect(client.calls.assets).toEqual(["routes"])
  expect(await store.readActivities()).toEqual([])
})

test("syncItems stores the activities with withActivities", async () => {
  const client = createActivityClient([
    activityItem(9, "created", 1),
    activityItem(8, "created", 2),
    activityItem(8, "deleted", 3),
  ])

  const counts = await syncItems({client, store, withActivities: true})

  expect(client.calls.assets).toEqual(["routes,trips"])
  expect((await store.readActivities()).map(({id}) => id)).toEqual([9])
  expect(counts).toMatchObject({
    fetchedActivitiesCount: 1,
    deletedActivitiesCount: 1,
  })
})

test("syncItems starts over when withActivities changes", async () => {
  await syncItems({client: createActivityClient([]), store})

  const client = createActivityClient([activityItem(9, "created", 1)])

  await syncItems({client, store, withActivities: true})

  expect(client.calls.activityIds).toEqual(["9"])
})
