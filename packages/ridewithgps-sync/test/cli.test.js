import {beforeEach, expect, test, vi} from "vitest"

import {runCli} from "../lib/cli.js"
import {syncRideWithGps} from "../lib/sync.js"

vi.mock("../lib/sync.js", () => ({syncRideWithGps: vi.fn()}))

const logger = {info: vi.fn(), warn: vi.fn(), error: vi.fn()}

beforeEach(() => {
  vi.clearAllMocks()
  syncRideWithGps.mockResolvedValue({
    routes: [{}, {}],
    activities: [{}],
    fetchedCount: 2,
    fetchedActivitiesCount: 1,
  })
})

test("syncs with the options it is given", async () => {
  await runCli(["--store-dir", "store", "--with-pinned"], {logger})

  expect(syncRideWithGps).toHaveBeenCalledWith({
    logger,
    storeDir: "store",
    withPinned: true,
    withActivities: true,
  })
  expect(logger.info).toHaveBeenCalledWith(
    "2 routes (2 fetched) and 1 activities (1 fetched)"
  )
})

test("leaves the activities out", async () => {
  await runCli(["--skip-activities"], {logger})

  expect(syncRideWithGps).toHaveBeenCalledWith(
    expect.objectContaining({withActivities: false})
  )
})

test("prints the usage", async () => {
  await runCli(["--help"], {logger})

  expect(syncRideWithGps).not.toHaveBeenCalled()
  expect(logger.info).toHaveBeenCalledWith(expect.stringContaining("Usage"))
})
