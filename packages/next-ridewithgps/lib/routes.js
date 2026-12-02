import {readRideWithGps} from "ridewithgps-sync/store"

import {resolvePaths} from "./options.js"

/**
 * @typedef {import("./options.js").PathOptions} PathOptions
 * @typedef {import("ridewithgps-sync").Route} Route
 * @typedef {import("ridewithgps-sync").Activity} Activity
 */

/**
 * The synced routes, with their track as `coordinates`.
 *
 * @param {PathOptions} [paths]
 * @returns {Promise<Route[]>}
 */
export const getRoutes = async (paths) =>
  (await readRideWithGps(resolvePaths(paths))).routes

/**
 * @param {string} id The id of the route
 * @param {PathOptions} [paths]
 * @returns {Promise<Route | null>}
 */
export const getRoute = async (id, paths) =>
  (await getRoutes(paths)).find((route) => route.id === id) ?? null

/**
 * The synced activities (what the API calls trips).
 *
 * @param {PathOptions} [paths]
 * @returns {Promise<Activity[]>}
 */
export const getActivities = async (paths) =>
  (await readRideWithGps(resolvePaths(paths))).activities

/**
 * @param {string} id The id of the activity
 * @param {PathOptions} [paths]
 * @returns {Promise<Activity | null>}
 */
export const getActivity = async (id, paths) =>
  (await getActivities(paths)).find((activity) => activity.id === id) ?? null
