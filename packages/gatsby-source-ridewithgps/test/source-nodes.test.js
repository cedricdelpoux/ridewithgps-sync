import {mkdtemp, readdir, rm} from "node:fs/promises"
import {createRequire} from "node:module"
import {tmpdir} from "node:os"
import {join} from "node:path"

import {afterEach, beforeEach, describe, expect, it, vi} from "vitest"

const require = createRequire(import.meta.url)
const {createSchemaCustomization, sourceNodes} = require("../gatsby-node.js")
const {createNodes} = require("../utils/source-nodes.js")
const {types} = require("../utils/types.js")

const json = (body) =>
  new Response(JSON.stringify(body), {
    headers: {"content-type": "application/json"},
  })

let directory

const createApi = () => ({
  actions: {createNode: vi.fn()},
  createContentDigest: (value) => `digest-${value.id}`,
  reporter: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    success: vi.fn(),
    panic: vi.fn(),
  },
  store: {getState: () => ({program: {directory}})},
})

const getNodes = ({actions}, type) =>
  actions.createNode.mock.calls
    .map(([node]) => node)
    .filter((node) => node.internal.type === type)

const OPTIONS = {apiKey: "key", authToken: "token"}

const stubRideWithGps = () =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url) => {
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
          route: {
            id: 1,
            name: "Loop",
            visibility: "public",
            track_points: [{x: 1, y: 2}],
          },
        })
      }

      return json({trip: {id: 2, name: "Ride", visibility: "private"}})
    })
  )

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "gsr-"))
})

afterEach(async () => {
  vi.unstubAllGlobals()
  await rm(directory, {recursive: true, force: true})
})

describe("createSchemaCustomization", () => {
  it("declares the route and the activity types", () => {
    const actions = {createTypes: vi.fn()}

    createSchemaCustomization({actions})

    expect(actions.createTypes).toHaveBeenCalledWith(types)
    expect(types).toContain("type RideWithGpsRoute implements Node")
    expect(types).toContain("type RideWithGpsActivity implements Node")
  })
})

describe("createNodes", () => {
  it("lets the site extend the items", async () => {
    const api = createApi()

    await createNodes({
      ...api,
      items: [{id: "1"}],
      type: "RideWithGpsRoute",
      extend: ({route}) => {
        route.extended = true
      },
    })

    expect(getNodes(api, "RideWithGpsRoute")).toEqual([
      {
        id: "1",
        extended: true,
        internal: {type: "RideWithGpsRoute", contentDigest: "digest-1"},
      },
    ])
  })
})

describe("sourceNodes", () => {
  it("warns and creates nothing without credentials", async () => {
    const api = createApi()

    await sourceNodes(api, {authToken: "token"})
    await sourceNodes(api, {apiKey: "key"})

    expect(api.reporter.warn).toHaveBeenCalledTimes(2)
    expect(api.actions.createNode).not.toHaveBeenCalled()
  })

  it("creates a node per route and per activity", async () => {
    const api = createApi()

    stubRideWithGps()
    await sourceNodes(api, OPTIONS)

    expect(getNodes(api, "RideWithGpsRoute")[0]).toMatchObject({
      id: "1",
      private: false,
      coordinates: [[1, 2]],
    })
    expect(getNodes(api, "RideWithGpsActivity")[0]).toMatchObject({
      id: "2",
      private: true,
    })
    expect(await readdir(join(directory, ".ridewithgps"))).toContain(
      "activities"
    )
  })

  it("leaves the activities out with activities: false", async () => {
    const api = createApi()

    stubRideWithGps()
    await sourceNodes(api, {...OPTIONS, activities: false})

    expect(getNodes(api, "RideWithGpsRoute")).toHaveLength(1)
    expect(getNodes(api, "RideWithGpsActivity")).toHaveLength(0)
  })

  it("stops with the message of the error", async () => {
    const api = createApi()

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", {status: 401}))
    )
    await sourceNodes(api, OPTIONS)

    expect(api.reporter.panic).toHaveBeenCalledWith(
      expect.stringContaining("source-ridewithgps: [GET /api/v1/sync.json] 401")
    )
  })
})
