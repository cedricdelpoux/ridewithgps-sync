import {mkdtemp, mkdir, readdir, writeFile} from "node:fs/promises"
import {tmpdir} from "node:os"
import {join} from "node:path"

import {beforeEach, expect, test} from "vitest"

import {createStore} from "../lib/store.js"
import {readRideWithGps} from "../lib/read.js"

let dir
let store

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "ridewithgps-store-"))
  store = createStore({dir})
})

test("keeps routes and activities apart", async () => {
  await store.writeRoute({id: 1})
  await store.writeActivity({id: 2})

  expect(await store.readRoutes()).toEqual([{id: 1}])
  expect(await store.readActivities()).toEqual([{id: 2}])
  expect(await readdir(dir)).toEqual(["activities", "routes"])
})

test("reads nothing from an empty store", async () => {
  expect(await store.readRoutes()).toEqual([])
  expect(await store.readRoute(1)).toBeNull()
  expect(await store.readState()).toEqual({})
})

test("deletes one item or everything", async () => {
  await store.writeRoute({id: 1})
  await store.writeActivity({id: 2})
  await store.deleteRoute(1)

  expect(await store.readRoutes()).toEqual([])

  await store.deleteAll()

  expect(await store.readActivities()).toEqual([])
})

test("names a corrupt file", async () => {
  await mkdir(join(dir, "routes"))
  await writeFile(join(dir, "routes", "1.json"), "{")

  await expect(store.readRoutes()).rejects.toThrow("is not valid JSON")
})

test("empties a store of another version", async () => {
  await store.writeRoute({id: 1})
  await writeFile(join(dir, "state.json"), JSON.stringify({version: 99}))
  await store.init()

  expect(await store.readRoutes()).toEqual([])
})

test("keeps a store written before the layout had a version", async () => {
  await store.writeRoute({id: 1})
  await writeFile(join(dir, "state.json"), JSON.stringify({rwgpsDatetime: "x"}))
  await store.init()

  expect(await store.readRoutes()).toEqual([{id: 1}])
})

test("reads the normalized items of a store", async () => {
  await store.writeRoute({id: 1, visibility: "private", track_points: []})
  await store.writeActivity({id: 2, visibility: "public"})

  const {routes, activities} = await readRideWithGps({storeDir: dir})

  expect(routes).toEqual([{id: "1", visibility: "private", private: true}])
  expect(activities[0]).toMatchObject({id: "2", private: false})
})
