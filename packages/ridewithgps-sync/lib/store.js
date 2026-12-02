import {mkdir, readFile, readdir, rename, rm, writeFile} from "node:fs/promises"
import {dirname, join} from "node:path"

// Kept apart from the cache of a framework, which it empties whenever its
// configuration or its dependencies change
const VERSION = 1

const ROUTES_DIRECTORY = "routes"
const ACTIVITIES_DIRECTORY = "activities"
const STATE_FILE = "state.json"

const readJson = async (file) => {
  let content

  try {
    content = await readFile(file, "utf8")
  } catch (e) {
    if (e.code === "ENOENT") return null

    throw e
  }

  try {
    return JSON.parse(content)
  } catch {
    throw new Error(`${file} is not valid JSON, delete it to fetch it again`)
  }
}

// Renamed into place so that an interrupted build never leaves a truncated file
const writeJson = async (file, content) => {
  const temporaryFile = `${file}.tmp`

  await mkdir(dirname(file), {recursive: true})
  await writeFile(temporaryFile, JSON.stringify(content))
  await rename(temporaryFile, file)
}

/**
 * The store directory: one file per route and per activity (what RideWithGPS calls
 * a recorded activity), and the state of the last sync.
 *
 * @param {{dir: string}} params
 */
export const createStore = ({dir}) => {
  const stateFile = join(dir, STATE_FILE)

  const createCollection = (directoryName) => {
    const directory = join(dir, directoryName)
    const getFile = (id) => join(directory, `${id}.json`)

    return {
      async readAll() {
        let names

        try {
          names = await readdir(directory)
        } catch (e) {
          if (e.code === "ENOENT") return []

          throw e
        }

        const items = await Promise.all(
          names
            .filter((name) => name.endsWith(".json"))
            .map((name) => readJson(join(directory, name)))
        )

        return items.filter(Boolean)
      },
      read: (id) => readJson(getFile(id)),
      write: (item) => writeJson(getFile(item.id), item),
      delete: (id) => rm(getFile(id), {force: true}),
      deleteAll: () => rm(directory, {force: true, recursive: true}),
    }
  }

  const routes = createCollection(ROUTES_DIRECTORY)
  const activities = createCollection(ACTIVITIES_DIRECTORY)

  return {
    dir,

    /** Drop what cannot be reused: the store of another version. */
    async init() {
      const state = await readJson(stateFile)

      if (state?.version !== undefined && state.version !== VERSION) {
        await rm(dir, {recursive: true, force: true})
      }
    },

    readRoutes: routes.readAll,
    readRoute: routes.read,
    writeRoute: routes.write,
    deleteRoute: routes.delete,

    readActivities: activities.readAll,
    readActivity: activities.read,
    writeActivity: activities.write,
    deleteActivity: activities.delete,

    async deleteAll() {
      await routes.deleteAll()
      await activities.deleteAll()
    },

    async readState() {
      return (await readJson(stateFile)) ?? {}
    },

    writeState: (state) => writeJson(stateFile, {version: VERSION, ...state}),
  }
}
