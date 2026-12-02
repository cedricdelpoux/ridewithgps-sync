import {defineCollection} from "astro:content"
import {
  createRouteSchema,
  createActivitySchema,
  rideWithGpsRoutesLoader,
  rideWithGpsActivitiesLoader,
} from "astro-loader-ridewithgps"

const routes = defineCollection({
  loader: rideWithGpsRoutesLoader(),
  schema: createRouteSchema(),
})

const activities = defineCollection({
  loader: rideWithGpsActivitiesLoader(),
  schema: createActivitySchema(),
})

export const collections = {routes, activities}
