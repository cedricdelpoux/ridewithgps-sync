<div align="center">
  <h1>gatsby-source-ridewithgps</h1>
  <br/>
  <p>
    <img src="./logo.svg" alt="gatsby-source-ridewithgps" height="100px">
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

Gatsby plugin to use Ride with GPS routes and activities as a data source

The fetching, the incremental sync and the [store](https://github.com/cedricdelpoux/ridewithgps-sync/tree/main/packages/ridewithgps-sync#store) are done by [ridewithgps-sync](https://github.com/cedricdelpoux/ridewithgps-sync/tree/main/packages/ridewithgps-sync), which works without Gatsby too. This plugin turns what it stores into Gatsby nodes.

## Usage

1. Download `gatsby-source-ridewithgps` from the npm registry. It requires Node.js 22.12 or later.

```shell
npm install gatsby-source-ridewithgps
```

2. Create the credentials

The sync needs 2 `.env` variables, created by a command: see the [token generation](https://github.com/cedricdelpoux/ridewithgps-sync/tree/main/packages/ridewithgps-sync#token-generation) of `ridewithgps-sync`.

```shell
npx gatsby-source-ridewithgps-token
```

3. Add the plugin in your `gatsby-config.js` file

```js
require("dotenv").config()

module.exports = {
  plugins: [
    {
      resolve: "gatsby-source-ridewithgps",
      options: {
        apiKey: process.env.RWGPS_API_KEY,
        authToken: process.env.RWGPS_AUTH_TOKEN,
        // Where the routes and the activities are kept, relative to the site
        storeDir: ".ridewithgps",
        // For a better stack trace of an error that stops the build
        debug: false,
        routes: {
          // Also source the routes you pinned, those of other users included
          withPinned: false,
          // Add your own fields to every route
          extend: ({route}) => {
            route.isGravel = route.activity_types.includes("cycling:gravel")
          },
        },
        // `false` leaves your recorded activities out
        activities: {
          // Add your own fields to every activity
          extend: ({activity}) => {
            activity.isLong = activity.distance > 100000
          },
        },
      },
    },
  ],
}
```

When `apiKey` or `authToken` is missing, the plugin warns and creates no node, so that a site still builds without credentials. The options are those of [ridewithgps-sync](https://github.com/cedricdelpoux/ridewithgps-sync/tree/main/packages/ridewithgps-sync#options) with `routes.withPinned` for `withPinned` and `activities: false` for `withActivities: false`. Changing one of them downloads everything again on the next build.

## Nodes

The plugin creates one `RideWithGpsRoute` node per route and one `RideWithGpsActivity` node per recorded activity (the API calls them trips), each with a `coordinates` field holding the track as `[longitude, latitude]` pairs. Both types are declared by the plugin, so your queries work before the first item is fetched.

```graphql
query {
  allRideWithGpsRoute(sort: {created_at: DESC}) {
    nodes {
      id
      name
      distance
      elevation_gain
      private
      html_url
      created_at(formatString: "YYYY-MM-DD")
      coordinates
    }
  }
  allRideWithGpsActivity(sort: {departed_at: DESC}) {
    nodes {
      id
      name
      activity_type
      distance
      moving_time
      departed_at(formatString: "YYYY-MM-DD")
      coordinates
    }
  }
}
```

Every other field Ride with GPS returns is available too: `locality`, `country_code`, `terrain`, `difficulty`, `avg_speed`, `avg_hr`, `avg_watts` and so on. `track_points` stay out of the nodes: `coordinates` carries what a map needs.

## Outside a build

`getRoutes`, `hasRouteChanges`, `verifyWebhookSignature` and `normalizeRoute` are exported for the code that is not a Gatsby build, such as a [webhook function](https://github.com/cedricdelpoux/ridewithgps-sync/tree/main/packages/ridewithgps-sync#webhook). A serverless function has to keep its store in a writable directory:

```js
const {getRoutes} = require("gatsby-source-ridewithgps")

const routes = await getRoutes({
  apiKey: process.env.RWGPS_API_KEY,
  authToken: process.env.RWGPS_AUTH_TOKEN,
  storeDir: "/tmp/.ridewithgps",
})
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

[badge-npm]: https://img.shields.io/npm/v/gatsby-source-ridewithgps.svg?style=flat-square
[badge-downloads]: https://img.shields.io/npm/dt/gatsby-source-ridewithgps.svg?style=flat-square
[badge-build]: https://img.shields.io/github/actions/workflow/status/cedricdelpoux/ridewithgps-sync/ci.yml?branch=main&style=flat-square
[badge-coverage]: https://img.shields.io/codecov/c/github/cedricdelpoux/ridewithgps-sync/main.svg?flag=gatsby-source-ridewithgps&style=flat-square
[badge-prs]: https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square
[badge-licence]: https://img.shields.io/badge/license-MIT-blue.svg?style=flat-square
[badge-sponsor]: https://img.shields.io/badge/sponsor-%E2%99%A5-ea4aaa.svg?style=flat-square
[npm]: https://www.npmjs.com/package/gatsby-source-ridewithgps
[actions]: https://github.com/cedricdelpoux/ridewithgps-sync/actions/workflows/ci.yml
[codecov]: https://app.codecov.io/gh/cedricdelpoux/ridewithgps-sync/tree/main/packages/gatsby-source-ridewithgps
[contributing]: https://github.com/cedricdelpoux/ridewithgps-sync/blob/main/CONTRIBUTING.md
[licence]: https://github.com/cedricdelpoux/ridewithgps-sync/blob/main/LICENCE.md
[sponsor]: #support-this-project
