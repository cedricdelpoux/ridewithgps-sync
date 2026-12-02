import {expect, test} from "vitest"

import {normalizeRoute} from "../lib/routes.js"
import {route} from "./fixtures/route.json"

test("normalizeRoute turns the id into a string", () => {
  expect(normalizeRoute(route).id).toBe("101")
})

test("normalizeRoute exposes the track points as [lng, lat] coordinates", () => {
  expect(normalizeRoute(route).coordinates).toEqual([
    [1.4442, 43.6045],
    [1.4501, 43.6102],
    [1.444, 43.6047],
  ])
})

test("normalizeRoute drops the raw track points", () => {
  expect("track_points" in normalizeRoute(route)).toBe(false)
})

test("normalizeRoute marks every visibility but public as private", () => {
  const visibilities = {
    public: false,
    followers_only: true,
    mutual_followers_only: true,
    private: true,
  }

  Object.entries(visibilities).forEach(([visibility, isPrivate]) => {
    expect(normalizeRoute({...route, visibility}).private).toBe(isPrivate)
  })
})

test("normalizeRoute keeps the other fields untouched", () => {
  const normalizedRoute = normalizeRoute(route)

  expect(normalizedRoute.name).toBe(route.name)
  expect(normalizedRoute.distance).toBe(route.distance)
  expect(normalizedRoute.elevation_gain).toBe(route.elevation_gain)
  expect(normalizedRoute.activity_types).toEqual(route.activity_types)
  expect(normalizedRoute.course_points).toEqual(route.course_points)
})

test("normalizeRoute leaves out coordinates for a route without a track", () => {
  const routeWithoutTrack = {...route, track_points: []}

  expect("coordinates" in normalizeRoute(routeWithoutTrack)).toBe(false)
})
