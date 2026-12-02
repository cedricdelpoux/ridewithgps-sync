import {afterEach, beforeEach, expect, test, vi} from "vitest"

import {
  NETWORK_ERROR_CODE,
  RideWithGpsError,
  createAuthToken,
  createRideWithGpsClient,
} from "../lib/client.js"

const json = (body, init = {}) =>
  new Response(JSON.stringify(body), {
    headers: {"content-type": "application/json"},
    ...init,
  })

const logger = {info: vi.fn(), warn: vi.fn(), error: vi.fn()}

const createClient = () =>
  createRideWithGpsClient({
    apiKey: "key",
    authToken: "token",
    logger,
    retryDelaysMs: [0, 0],
  })

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn())
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

test("sends the credentials and the sync query", async () => {
  fetch.mockResolvedValue(json({items: [], meta: {}}))

  await createClient().fetchSync({since: "1970-01-01", assets: "routes,trips"})

  const [url, init] = fetch.mock.calls[0]

  expect(url.href).toBe(
    "https://ridewithgps.com/api/v1/sync.json?since=1970-01-01&assets=routes%2Ctrips"
  )
  expect(init.headers).toEqual({
    "x-rwgps-api-key": "key",
    "x-rwgps-auth-token": "token",
  })
})

test("unwraps a route and an activity", async () => {
  fetch
    .mockResolvedValueOnce(json({route: {id: 1}}))
    .mockResolvedValueOnce(json({trip: {id: 2}}))

  const client = createClient()

  expect(await client.fetchRoute(1)).toEqual({id: 1})
  expect(await client.fetchTrip(2)).toEqual({id: 2})
  expect(fetch.mock.calls[1][0].pathname).toBe("/api/v1/trips/2.json")
})

test("retries after a 429 then succeeds", async () => {
  fetch
    .mockResolvedValueOnce(new Response("", {status: 429}))
    .mockResolvedValueOnce(json({user: {id: 7}}))

  expect(await createClient().fetchCurrentUser()).toEqual({id: 7})
  expect(logger.warn).toHaveBeenCalledOnce()
})

test("fails with the message of the API", async () => {
  fetch.mockResolvedValue(
    json({errors: ["Failed to authenticate the request"]}, {status: 401})
  )

  const error = await createClient()
    .fetchRoute(1)
    .catch((e) => e)

  expect(error).toBeInstanceOf(RideWithGpsError)
  expect(error.status).toBe(401)
  expect(error.message).toContain("Failed to authenticate the request")
})

test("gives up after the retries", async () => {
  fetch.mockImplementation(async () => new Response("", {status: 429}))

  const error = await createClient()
    .fetchRoute(1)
    .catch((e) => e)

  expect(error.status).toBe(429)
  expect(fetch).toHaveBeenCalledTimes(3)
})

test("flags a network failure", async () => {
  fetch.mockRejectedValue(new Error("offline"))

  const error = await createClient()
    .fetchRoute(1)
    .catch((e) => e)

  expect(error.code).toBe(NETWORK_ERROR_CODE)
})

test("creates an authentication token", async () => {
  fetch.mockResolvedValue(json({auth_token: {auth_token: "abc"}}))

  expect(
    await createAuthToken({apiKey: "key", email: "a@b.c", password: "pw"})
  ).toBe("abc")

  const [url, init] = fetch.mock.calls[0]

  expect(url.pathname).toBe("/api/v1/auth_tokens.json")
  expect(init.method).toBe("POST")
  expect(JSON.parse(init.body)).toEqual({
    user: {email: "a@b.c", password: "pw"},
  })
})
