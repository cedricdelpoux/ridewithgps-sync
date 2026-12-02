<div align="center">
  <h1>astro-loader-ridewithgps</h1>
  <br/>
  <p>
    <img src="./logo.svg" alt="astro-loader-ridewithgps" height="100px">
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

Astro content loader to use Ride with GPS routes and activities as a data source

The fetching, the incremental sync and the [store](https://github.com/cedricdelpoux/ridewithgps-sync/tree/main/packages/ridewithgps-sync#store) are done by [ridewithgps-sync](https://github.com/cedricdelpoux/ridewithgps-sync/tree/main/packages/ridewithgps-sync), which works without Astro too. This loader turns what it stores into content collections.

## Installation

It requires Node.js 22.12 or later. Download the package from the npm registry:

```shell
npm install astro-loader-ridewithgps
```

The sync needs 2 `.env` variables, created by a command: see the [token generation](https://github.com/cedricdelpoux/ridewithgps-sync/tree/main/packages/ridewithgps-sync#token-generation) of `ridewithgps-sync`.

## Usage

```ts
// src/content.config.ts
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
```

The loaders take the options of [ridewithgps-sync](https://github.com/cedricdelpoux/ridewithgps-sync/tree/main/packages/ridewithgps-sync#options), except `logger`. `storeDir` is relative to the root of the site, `.ridewithgps` by default: add it to your `.gitignore`. A site that loads both collections syncs once. Load the `.env` file in your `astro.config.mjs` (`process.loadEnvFile()`), or set the variables in your environment.

```astro
---
import {getCollection} from "astro:content"

const routes = await getCollection("routes")
---

{routes.map(({data}) => <a href={data.html_url}>{data.name}</a>)}
```

## Entries

The id of an entry is the id of the route or of the activity (what the API calls a trip). Its data holds every field Ride with GPS returns and the track as `coordinates`, `[longitude, latitude]` pairs. The schemas validate the main fields and keep the others.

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

[badge-npm]: https://img.shields.io/npm/v/astro-loader-ridewithgps.svg?style=flat-square
[badge-downloads]: https://img.shields.io/npm/dt/astro-loader-ridewithgps.svg?style=flat-square
[badge-build]: https://img.shields.io/github/actions/workflow/status/cedricdelpoux/ridewithgps-sync/ci.yml?branch=main&style=flat-square
[badge-coverage]: https://img.shields.io/codecov/c/github/cedricdelpoux/ridewithgps-sync/main.svg?flag=astro-loader-ridewithgps&style=flat-square
[badge-prs]: https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square
[badge-licence]: https://img.shields.io/badge/license-MIT-blue.svg?style=flat-square
[badge-sponsor]: https://img.shields.io/badge/sponsor-%E2%99%A5-ea4aaa.svg?style=flat-square
[npm]: https://www.npmjs.com/package/astro-loader-ridewithgps
[actions]: https://github.com/cedricdelpoux/ridewithgps-sync/actions/workflows/ci.yml
[codecov]: https://app.codecov.io/gh/cedricdelpoux/ridewithgps-sync/tree/main/packages/astro-loader-ridewithgps
[contributing]: https://github.com/cedricdelpoux/ridewithgps-sync/blob/main/CONTRIBUTING.md
[licence]: https://github.com/cedricdelpoux/ridewithgps-sync/blob/main/LICENCE.md
[sponsor]: #support-this-project
