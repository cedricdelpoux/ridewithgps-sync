import {beforeEach, expect, test, vi} from "vitest"

import {readRideWithGps} from "ridewithgps-sync/store"

import {getRoute, getRoutes, getActivity, getActivities} from "../lib/routes.js"

vi.mock("ridewithgps-sync/store", () => ({readRideWithGps: vi.fn()}))

beforeEach(() => {
  vi.clearAllMocks()
  delete process.env.NEXT_RIDEWITHGPS_OPTIONS
  readRideWithGps.mockResolvedValue({
    routes: [{id: "1"}, {id: "2"}],
    activities: [{id: "9"}],
  })
})

test("reads the routes and the activities of the store", async () => {
  expect(await getRoutes()).toEqual([{id: "1"}, {id: "2"}])
  expect(await getActivities()).toEqual([{id: "9"}])
  expect(readRideWithGps).toHaveBeenCalledWith({storeDir: ".ridewithgps"})
})

test("finds an item by id", async () => {
  expect(await getRoute("2")).toEqual({id: "2"})
  expect(await getRoute("missing")).toBeNull()
  expect(await getActivity("9")).toEqual({id: "9"})
  expect(await getActivity("1")).toBeNull()
})

test("follows the store of the config", async () => {
  process.env.NEXT_RIDEWITHGPS_OPTIONS = JSON.stringify({storeDir: "data"})

  await getRoutes()

  expect(readRideWithGps).toHaveBeenCalledWith({storeDir: "data"})
})

test("takes the paths it is given before the config", async () => {
  await getRoutes({storeDir: "other"})

  expect(readRideWithGps).toHaveBeenCalledWith({storeDir: "other"})
})
