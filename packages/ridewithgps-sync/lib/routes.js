const PUBLIC_VISIBILITY = "public"

const hasCoordinates = (trackPoint) =>
  typeof trackPoint.x === "number" && typeof trackPoint.y === "number"

// `[lng, lat]` like `gatsby-source-strava`, so that a map or
// `gatsby-strava-tiles` reads both the same way
const getCoordinates = (trackPoints = []) =>
  trackPoints.filter(hasCoordinates).map(({x, y}) => [x, y])

/**
 * @typedef {object} Route The route as RideWithGPS returns it, with a string `id`, a `private` flag and its track as `coordinates`
 * @property {string} id
 * @property {boolean} private
 * @property {string} [name]
 * @property {number} [distance] In meters
 * @property {number} [elevation_gain] In meters
 * @property {number[][]} [coordinates] The track as `[longitude, latitude]` pairs
 */

/**
 * `track_points` stays out: a route holds thousands of them, and `coordinates`
 * already carries all a map needs.
 *
 * @param {any} route A route as stored
 * @returns {Route}
 */
export const normalizeRoute = (route) => {
  const {track_points: trackPoints, ...routeWithoutTrackPoints} = route
  const coordinates = getCoordinates(trackPoints)

  return {
    ...routeWithoutTrackPoints,
    id: String(route.id),
    private: route.visibility !== PUBLIC_VISIBILITY,
    ...(coordinates.length > 0 && {coordinates}),
  }
}

/**
 * @typedef {object} Activity A recorded activity as RideWithGPS returns it, with a string `id`, a `private` flag and its track as `coordinates`
 * @property {string} id
 * @property {boolean} private
 * @property {string} [name]
 * @property {string} [activity_type]
 * @property {string} [departed_at]
 * @property {number} [distance] In meters
 * @property {number} [duration] In seconds
 * @property {number} [moving_time] In seconds
 * @property {number} [elevation_gain] In meters
 * @property {number[][]} [coordinates] The track as `[longitude, latitude]` pairs
 */

/**
 * Same shape as a normalized route: the track points are replaced by
 * `coordinates`.
 *
 * @param {any} activity An activity as stored
 * @returns {Activity}
 */
export const normalizeActivity = (activity) => normalizeRoute(activity)
