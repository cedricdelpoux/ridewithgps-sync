import {beforeEach, expect, test, vi} from "vitest"

vi.mock("ridewithgps-sync", () => ({syncRideWithGps: vi.fn()}))

let syncRideWithGps
let withRideWithGps

beforeEach(async () => {
  // The config syncs once per process: every test needs a fresh module
  vi.resetModules()
  ;({syncRideWithGps} = await import("ridewithgps-sync"))
  ;({withRideWithGps} = await import("../index.js"))
  vi.spyOn(console, "log").mockImplementation(() => {})
  delete process.env.NEXT_RIDEWITHGPS_SYNCED
  syncRideWithGps.mockResolvedValue({routes: [{}], activities: []})
})

test("syncs when the build starts", async () => {
  await withRideWithGps({}, {storeDir: "store"})("phase-production-build", {})

  expect(syncRideWithGps).toHaveBeenCalledWith(
    expect.objectContaining({storeDir: "store", logger: expect.any(Object)})
  )
})

test("syncs when the dev server starts", async () => {
  await withRideWithGps({})("phase-development-server", {})

  expect(syncRideWithGps).toHaveBeenCalledTimes(1)
})

test("does not sync for another phase", async () => {
  await withRideWithGps({})("phase-production-server", {})

  expect(syncRideWithGps).not.toHaveBeenCalled()
})

test("syncs once for the workers that load the config again", async () => {
  await withRideWithGps({})("phase-production-build", {})
  await withRideWithGps({})("phase-production-build", {})

  expect(syncRideWithGps).toHaveBeenCalledTimes(1)
})

test("returns the config it wraps", async () => {
  const nextConfig = {reactStrictMode: true}

  expect(await withRideWithGps(nextConfig)("phase-production-server", {})).toBe(
    nextConfig
  )
  expect(
    await withRideWithGps((phase) => ({phase}))("phase-production-server", {})
  ).toEqual({phase: "phase-production-server"})
})
