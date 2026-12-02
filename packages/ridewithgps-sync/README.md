<div align="center">
  <h1>ridewithgps-sync</h1>
  <br/>
  <p>
    <img src="./logo.svg" alt="ridewithgps-sync" height="100px">
  </p>
  <br/>

[![Npm][badge-npm]][npm]
[![Build Status][badge-build]][actions]
[![Coverage][badge-coverage]][codecov]
[![Downloads][badge-downloads]][npm]
[![PRs welcome][badge-prs]][contributing]
[![MIT license][badge-licence]][licence]
[![Sponsor][badge-sponsor]][sponsor]

</div>

---

`ridewithgps-sync` keeps a local copy of your [Ride with GPS](https://ridewithgps.com/) routes and activities up to date.

It powers [gatsby-source-ridewithgps](https://github.com/cedricdelpoux/ridewithgps-sync/tree/main/packages/gatsby-source-ridewithgps), [astro-loader-ridewithgps](https://github.com/cedricdelpoux/ridewithgps-sync/tree/main/packages/astro-loader-ridewithgps) and [next-ridewithgps](https://github.com/cedricdelpoux/ridewithgps-sync/tree/main/packages/next-ridewithgps), and it works without a framework too, for any static site generator or script.

## Features

- Your routes and your recorded activities, which the API calls trips
- Incremental: a sync downloads only what changed since the previous one, and drops what was deleted
- The track of each item as `[longitude, latitude]` pairs, the same shape as `gatsby-source-strava`
- The routes you pinned, those of other users included, with the `withPinned` option
- A store you own, with one JSON file per route and per activity
- Webhook helpers: signature check and route detection
- Token creation from the command line

## Installation

It requires Node.js 22.12 or later. Download the package from the npm registry:

```shell
npm install ridewithgps-sync
```

## Token generation

The sync needs 2 variables, in the environment or in a `.env` file:

```dotenv
RWGPS_API_KEY=your_api_key
RWGPS_AUTH_TOKEN=your_auth_token
```

Create an API client on the [API clients page](https://ridewithgps.com/api/api_clients) of your account to get the API key, then run the following command at the root of your project:

```shell
npx ridewithgps-sync-token
```

It asks for the API key, your Ride with GPS email and your password, creates a token with `POST /api/v1/auth_tokens.json` and writes both variables to your `.env` file, which you should add to your `.gitignore`. Your password is only sent to Ride with GPS, it is never written anywhere. Running the command again replaces the token. You can also create a token by hand with the "Create new Auth Token" button of your API client page.

The documentation of Ride with GPS does not say whether a token expires. If a sync fails with `401 Failed to authenticate the request`, run the command again. On a continuous integration or a hosting service, add both variables to its environment: the token reads your private routes and activities, so keep it out of your repository.

## Usage

### Node API

```js
import {syncRideWithGps} from "ridewithgps-sync"

const {routes, activities} = await syncRideWithGps({
  // Optional: read from RWGPS_API_KEY and RWGPS_AUTH_TOKEN by default
  apiKey: "...",
  authToken: "...",
})

for (const {name, distance, coordinates} of routes) {
  console.log(name, distance, coordinates?.length)
}
```

The variables are read from the environment, load your `.env` file first with `process.loadEnvFile()`. When Ride with GPS cannot be reached (a network or a server error), the sync warns and returns what is already stored.

`readRideWithGps()` reads what the last sync stored, without any request:

```js
import {readRideWithGps} from "ridewithgps-sync/store"

const {routes, activities} = await readRideWithGps({storeDir: ".ridewithgps"})
```

Every route and every activity is returned as Ride with GPS describes it, with a string `id`, a `private` flag (`true` unless the visibility is `public`) and its `coordinates`. The raw `track_points` stay in the store only.

### Command line

```shell
npx ridewithgps-sync --with-pinned
```

| Option              | Description                                         |
| ------------------- | --------------------------------------------------- |
| `--store-dir <dir>` | Where everything is kept, `.ridewithgps` by default |
| `--with-pinned`     | Also sync the routes pinned in your library         |
| `--skip-activities` | Leave your recorded activities out                  |

The command reads your `.env` file.

### Options

| Option           | Default        | Description                                                             |
| ---------------- | -------------- | ----------------------------------------------------------------------- |
| `apiKey`         |                | The API key of your API client, `RWGPS_API_KEY` by default              |
| `authToken`      |                | The authentication token of your account, `RWGPS_AUTH_TOKEN` by default |
| `storeDir`       | `.ridewithgps` | Directory the routes and the activities are kept in                     |
| `withPinned`     | `false`        | Also sync the routes you pinned, those of other users included          |
| `withActivities` | `true`         | Also sync your recorded activities                                      |
| `logger`         | `console`      | Receives the messages of the sync, as `{info, warn, error}`             |

Without `withPinned`, only the routes you created are synced. With it, a route of another user is dropped once you unpin it, while unpinning one of your own routes keeps it. Ride with GPS only reports what you do: a pinned route of another user is never downloaded again, even when its owner edits it. Changing `withPinned` or `withActivities` downloads everything again on the next sync.

## Store

Everything is kept in `storeDir`:

```text
.ridewithgps/
  state.json        layout version, date of the last sync and the options it ran with
  routes/<id>.json  the route as Ride with GPS returns it, track points included
  activities/<id>.json   the activity as Ride with GPS returns it, track points included
```

Add the folder to your `.gitignore`, or commit it to give your continuous integration your data without downloading it. It sits outside the cache of any framework, which empties its own whenever its configuration or its dependencies change. Delete it to download everything again.

### Incremental sync

A sync calls `GET /api/v1/sync.json?since=...&assets=routes,trips`, which lists what happened to your library since a date. The first sync asks for everything since `1970-01-01`.

- Each route or activity `created` or `updated` is downloaded again and written to the store
- Each one `deleted`, or no longer readable between the sync and its download, is removed from the store
- The date Ride with GPS returns is written to `state.json` once every change is in the store, so a sync stopped halfway applies the same changes again and misses nothing

Ride with GPS documents no rate limit. On `429 Too Many Requests`, the sync waits and tries again, up to 4 times over about 2 minutes, then fails. The next sync resumes where the previous one stopped.

## Webhook

Ride with GPS can call a url of yours whenever a route or an activity is created, updated, deleted, pinned or unpinned. Pointed at a function that triggers a build of your site, it keeps your site in step with your account. Edit your API client on the [API clients page](https://ridewithgps.com/api/api_clients): enter the url of your function as the webhook url, check the asset types you use and copy the client secret.

`ridewithgps-sync/webhook` exports the two helpers such a function needs:

- `verifyWebhookSignature({rawBody, signature, clientSecret})` checks that the request comes from Ride with GPS: the HMAC-SHA256 of the raw body with your client secret must be the `x-rwgps-signature` header
- `hasRouteChanges(notifications)` tells whether at least one notification is about a route

Two constraints come from Ride with GPS. It expects a `200` within 1 second, so the function answers first and triggers the build afterwards. It never sends a webhook again, which is harmless: the build runs the incremental sync, which catches up on every change since the previous one.

```js
// netlify/functions/ridewithgps-webhook.mjs
import {verifyWebhookSignature} from "ridewithgps-sync/webhook"

export default async (request) => {
  // The signature covers the body as it was sent: read it as text first
  const rawBody = await request.text()

  const isFromRideWithGps = verifyWebhookSignature({
    rawBody,
    signature: request.headers.get("x-rwgps-signature"),
    clientSecret: Netlify.env.get("RWGPS_CLIENT_SECRET"),
  })

  if (!isFromRideWithGps) return new Response("Forbidden", {status: 403})

  // Answer within 1 second, then trigger the build of your site
  fetch(Netlify.env.get("NETLIFY_BUILD_HOOK_URL"), {method: "POST"})

  return new Response("OK")
}
```

## Support this project

<p align="center">
  <a href="https://github.com/cedricdelpoux"><img src="https://images.weserv.nl/?url=github.com/cedricdelpoux.png&w=128&h=128&fit=cover&mask=circle" width="64" height="64" alt="Cédric Delpoux"></a>
</p>

<p align="center">
  Hi, I'm <a href="https://cedricdelpoux.fr/en">Cédric</a>.<br>
  Between my three kids, I maintain <a href="https://github.com/cedricdelpoux?tab=repositories">open source projects</a> during my free time.<br>
  If my work is useful to you, a star, a one-time tip or a monthly sponsorship all help a lot.<br>
  Thank you very much!
</p>

<p align="center">
  <a href="https://thanks.dev/u/gh/cedricdelpoux"><img src="https://img.shields.io/badge/thanks.dev-000000?style=for-the-badge&logo=data:image/svg%2bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyMCI%2BPHBhdGggZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIuNiIgZD0iTTkgMkM2IDIgNS41IDMgNS41IDUuNVY4QzUuNSA5LjMgNC41IDEwIDIgMTBDNC41IDEwIDUuNSAxMC43IDUuNSAxMlYxNC41QzUuNSAxNyA2IDE4IDkgMThNMTUgMkMxOCAyIDE4LjUgMyAxOC41IDUuNVY4QzE4LjUgOS4zIDE5LjUgMTAgMjIgMTBDMTkuNSAxMCAxOC41IDEwLjcgMTguNSAxMlYxNC41QzE4LjUgMTcgMTggMTggMTUgMTgiLz48L3N2Zz4%3D" alt="thanks.dev"></a>
  <a href="https://github.com/sponsors/cedricdelpoux"><img src="https://img.shields.io/badge/GitHub%20Sponsors-ea4aaa?style=for-the-badge&logo=githubsponsors&logoColor=white" alt="GitHub Sponsors"></a>
  <a href="https://ko-fi.com/cedricdelpoux"><img src="https://img.shields.io/badge/Ko--fi-FF5E5B?style=for-the-badge&logo=kofi&logoColor=white" alt="Ko-fi"></a>
  <a href="https://paypal.me/cedricdelpoux"><img src="https://img.shields.io/badge/PayPal-00457C?style=for-the-badge&logo=paypal&logoColor=white" alt="PayPal"></a>
</p>

[badge-npm]: https://img.shields.io/npm/v/ridewithgps-sync.svg?style=flat-square
[badge-downloads]: https://img.shields.io/npm/dt/ridewithgps-sync.svg?style=flat-square
[badge-build]: https://img.shields.io/github/actions/workflow/status/cedricdelpoux/ridewithgps-sync/ci.yml?branch=main&style=flat-square
[badge-coverage]: https://img.shields.io/codecov/c/github/cedricdelpoux/ridewithgps-sync/main.svg?flag=ridewithgps-sync&style=flat-square
[badge-prs]: https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square
[badge-licence]: https://img.shields.io/badge/license-MIT-blue.svg?style=flat-square
[badge-sponsor]: https://img.shields.io/badge/sponsor-%E2%99%A5-ea4aaa.svg?style=flat-square
[npm]: https://www.npmjs.com/package/ridewithgps-sync
[actions]: https://github.com/cedricdelpoux/ridewithgps-sync/actions/workflows/ci.yml
[codecov]: https://app.codecov.io/gh/cedricdelpoux/ridewithgps-sync/tree/main/packages/ridewithgps-sync
[contributing]: https://github.com/cedricdelpoux/ridewithgps-sync/blob/main/CONTRIBUTING.md
[licence]: https://github.com/cedricdelpoux/ridewithgps-sync/blob/main/LICENCE.md
[sponsor]: #support-this-project
