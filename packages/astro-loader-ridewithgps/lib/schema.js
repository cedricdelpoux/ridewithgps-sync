import {z} from "astro/zod"

const coordinates = z.array(z.tuple([z.number(), z.number()]))

/**
 * The data of a route: the fields RideWithGPS returns, with the track as
 * `coordinates` (`[longitude, latitude]` pairs). Other fields are kept.
 */
export const createRouteSchema = () =>
  z
    .object({
      id: z.string(),
      name: z.string().nullable().optional(),
      description: z.string().nullable().optional(),
      private: z.boolean(),
      distance: z.number().nullable().optional(),
      elevation_gain: z.number().nullable().optional(),
      elevation_loss: z.number().nullable().optional(),
      html_url: z.string().optional(),
      activity_types: z.array(z.string()).optional(),
      created_at: z.coerce.date().optional(),
      updated_at: z.coerce.date().optional(),
      coordinates: coordinates.optional(),
    })
    .passthrough()

/**
 * The data of an activity (a trip for Ride with GPS): the fields it
 * returns, with the track as `coordinates`. Other fields are kept.
 */
export const createActivitySchema = () =>
  z
    .object({
      id: z.string(),
      name: z.string().nullable().optional(),
      description: z.string().nullable().optional(),
      private: z.boolean(),
      activity_type: z.string().nullable().optional(),
      departed_at: z.coerce.date().optional(),
      distance: z.number().nullable().optional(),
      duration: z.number().nullable().optional(),
      moving_time: z.number().nullable().optional(),
      elevation_gain: z.number().nullable().optional(),
      html_url: z.string().optional(),
      created_at: z.coerce.date().optional(),
      updated_at: z.coerce.date().optional(),
      coordinates: coordinates.optional(),
    })
    .passthrough()
