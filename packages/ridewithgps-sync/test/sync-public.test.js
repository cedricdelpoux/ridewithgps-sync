import {mkdtemp} from "node:fs/promises"
import {tmpdir} from "node:os"
import {join} from "node:path"

import {afterEach, beforeEach, expect, test, vi} from "vitest"

import {syncRideWithGps} from "../lib/sync.js"

const json = (body) =>
  new Response(JSON.stringify(body), {
    headers: {"content-type": "application/json"},
  })

const logger = {info: vi.fn(), warn: vi.fn(), error: vi.fn()}

let storeDir

beforeEach(async () => {
  storeDir = await mkdtemp(join(tmpdir(), "ridewithgps-sync-"))
  vi.stubGlobal("fetch", vi.fn())
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

const sync = (options) =>
  syncRideWithGps({apiKey: "k", authToken: "t", storeDir, logger, ...options})

test("requires the credentials", async () => {
  await expect(
    syncRideWithGps({apiKey: "", authToken: "t", storeDir})
  ).rejects.toThrow("Missing `apiKey`")
  await expect(
    syncRideWithGps({apiKey: "k", authToken: "", storeDir})
  ).rejects.toThrow("Missing `authToken`")
})

test("syncs the routes and the activities of the account", async () => {
  fetch.mockImplementation(async (url) => {
    const {pathname} = url

    if (pathname.endsWith("sync.json")) {
      return json({
        items: [
          {
            item_type: "route",
            item_id: 1,
            action: "created",
            datetime: "2024-01-01T00:00:00Z",
          },
          {
            item_type: "trip",
            item_id: 2,
            action: "created",
            datetime: "2024-01-01T00:00:01Z",
          },
        ],
        meta: {rwgps_datetime: "2024-01-02T00:00:00Z"},
      })
    }

    if (pathname.includes("/routes/")) {
      return json({
        route: {id: 1, visibility: "public", track_points: [{x: 1, y: 2}]},
      })
    }

    return json({trip: {id: 2, visibility: "private"}})
  })

  const {routes, activities, fetchedCount, fetchedActivitiesCount} =
    await sync()

  expect(routes).toEqual([
    {id: "1", visibility: "public", private: false, coordinates: [[1, 2]]},
  ])
  expect(activities).toEqual([{id: "2", visibility: "private", private: true}])
  expect([fetchedCount, fetchedActivitiesCount]).toEqual([1, 1])
})

test("falls back to the stored items when RideWithGPS is unreachable", async () => {
  fetch.mockRejectedValue(new Error("offline"))

  const {routes} = await sync()

  expect(routes).toEqual([])
  expect(logger.warn).toHaveBeenCalledWith(
    expect.stringContaining("using the stored items instead")
  )
})

test("throws the errors that are not about reachability", async () => {
  fetch.mockResolvedValue(new Response("{}", {status: 401}))

  await expect(sync()).rejects.toThrow("401")
})
