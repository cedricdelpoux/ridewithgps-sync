import {beforeEach, expect, test, vi} from "vitest"

import {syncRideWithGps} from "ridewithgps-sync"

import {rideWithGpsRoutesLoader, rideWithGpsActivitiesLoader} from "../index.js"
import {resetSyncs} from "../lib/loader.js"
import {createRouteSchema, createActivitySchema} from "../index.js"

vi.mock("ridewithgps-sync", () => ({syncRideWithGps: vi.fn()}))

const createStore = (entries = {}) => {
  const map = new Map(Object.entries(entries))

  return {
    get: (id) => map.get(id),
    set: vi.fn((entry) => map.set(entry.id, entry)),
    delete: vi.fn((id) => map.delete(id)),
    keys: () => [...map.keys()],
  }
}

const createContext = (store = createStore()) => ({
  store,
  parseData: vi.fn(async ({data}) => data),
  generateDigest: vi.fn((data) => JSON.stringify(data)),
  logger: {info: vi.fn(), warn: vi.fn(), error: vi.fn()},
  config: {root: new URL("file:///site/")},
})

beforeEach(() => {
  vi.clearAllMocks()
  resetSyncs()
  syncRideWithGps.mockResolvedValue({
    routes: [
      {id: "1", private: false, name: "Loop"},
      {id: "2", private: true},
    ],
    activities: [{id: "9", private: false, name: "Ride"}],
  })
})

test("syncs the store of the site", async () => {
  await rideWithGpsRoutesLoader({storeDir: "data", withPinned: true}).load(
    createContext()
  )

  expect(syncRideWithGps).toHaveBeenCalledWith({
    storeDir: "/site/data",
    withPinned: true,
    logger: expect.objectContaining({info: expect.any(Function)}),
  })
})

test("stores one entry per route", async () => {
  const context = createContext()

  await rideWithGpsRoutesLoader().load(context)

  expect(context.store.keys()).toEqual(["1", "2"])
  expect(context.store.get("1").data.name).toBe("Loop")
})

test("stores one entry per activity, with a single sync for both", async () => {
  const context = createContext()

  await rideWithGpsRoutesLoader().load(createContext())
  await rideWithGpsActivitiesLoader().load(context)

  expect(context.store.keys()).toEqual(["9"])
  expect(syncRideWithGps).toHaveBeenCalledTimes(1)
})

test("skips what did not change and deletes what is gone", async () => {
  const context = createContext(
    createStore({
      1: {
        id: "1",
        digest: JSON.stringify({id: "1", private: false, name: "Loop"}),
      },
      3: {id: "3", digest: "old"},
    })
  )

  await rideWithGpsRoutesLoader().load(context)

  expect(context.store.set).toHaveBeenCalledTimes(1)
  expect(context.store.delete).toHaveBeenCalledWith("3")
})

test("validates the data of a route and of an activity", () => {
  const route = {id: "1", private: false, coordinates: [[1, 2]], extra: 1}

  expect(createRouteSchema().parse(route)).toMatchObject({extra: 1})
  expect(() => createRouteSchema().parse({id: "1"})).toThrow()
  expect(
    createActivitySchema().parse({
      id: "2",
      private: true,
      departed_at: "2024-01-01",
    }).departed_at
  ).toBeInstanceOf(Date)
})
