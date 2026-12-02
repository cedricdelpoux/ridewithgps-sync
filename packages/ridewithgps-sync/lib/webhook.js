import {createHmac, timingSafeEqual} from "node:crypto"

const computeWebhookSignature = ({rawBody, clientSecret}) =>
  createHmac("sha256", clientSecret).update(rawBody).digest("hex")

/**
 * Check that a webhook comes from RideWithGPS: the HMAC-SHA256 of the raw body
 * with the secret of your API client must be the `x-rwgps-signature` header.
 *
 * @param {{rawBody: string, signature: string | null | undefined, clientSecret: string}} params
 */
export const verifyWebhookSignature = ({rawBody, signature, clientSecret}) => {
  if (!rawBody || !signature || !clientSecret) return false

  const expectedSignature = Buffer.from(
    computeWebhookSignature({rawBody, clientSecret})
  )
  const receivedSignature = Buffer.from(signature)

  // `timingSafeEqual` throws on buffers of different lengths
  if (receivedSignature.length !== expectedSignature.length) return false

  return timingSafeEqual(receivedSignature, expectedSignature)
}

/**
 * Tell whether at least one notification of a webhook is about a route.
 *
 * @param {Array<{item_type: string}> | undefined} notifications
 */
export const hasRouteChanges = (notifications) =>
  Array.isArray(notifications) &&
  notifications.some((notification) => notification.item_type === "route")
