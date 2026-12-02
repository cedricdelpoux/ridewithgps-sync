import {createHmac} from "node:crypto"
import {readFileSync} from "node:fs"
import {join} from "node:path"

import {expect, test} from "vitest"

import {hasRouteChanges, verifyWebhookSignature} from "../lib/webhook.js"

const CLIENT_SECRET = "api-client-secret"

const rawBody = readFileSync(
  join(import.meta.dirname, "fixtures", "webhook.json"),
  "utf8"
)

// Computed the way the RideWithGPS webhook documentation does
const signature = createHmac("sha256", CLIENT_SECRET)
  .update(rawBody)
  .digest("hex")

test("verifyWebhookSignature accepts the signature of the raw body", () => {
  expect(
    verifyWebhookSignature({rawBody, signature, clientSecret: CLIENT_SECRET})
  ).toBe(true)
})

test("verifyWebhookSignature rejects a body changed after signing", () => {
  expect(
    verifyWebhookSignature({
      rawBody: rawBody.replace("deleted", "created"),
      signature,
      clientSecret: CLIENT_SECRET,
    })
  ).toBe(false)
})

test("verifyWebhookSignature rejects another client secret", () => {
  expect(
    verifyWebhookSignature({rawBody, signature, clientSecret: "other-secret"})
  ).toBe(false)
})

test("verifyWebhookSignature rejects a signature of another length", () => {
  expect(
    verifyWebhookSignature({
      rawBody,
      signature: signature.slice(1),
      clientSecret: CLIENT_SECRET,
    })
  ).toBe(false)
})

test("verifyWebhookSignature rejects a missing signature", () => {
  expect(
    verifyWebhookSignature({
      rawBody,
      signature: null,
      clientSecret: CLIENT_SECRET,
    })
  ).toBe(false)
})

test("hasRouteChanges is true when a notification is about a route", () => {
  expect(hasRouteChanges(JSON.parse(rawBody).notifications)).toBe(true)
})

test("hasRouteChanges is false for trips only", () => {
  expect(
    hasRouteChanges([{item_type: "trip", item_id: 1, action: "created"}])
  ).toBe(false)
})

test("hasRouteChanges is false without notifications", () => {
  expect(hasRouteChanges(undefined)).toBe(false)
})
