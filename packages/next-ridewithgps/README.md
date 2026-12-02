<div align="center">
  <h1>next-ridewithgps</h1>
  <br/>
  <p>
    <img src="./logo.svg" alt="next-ridewithgps" height="100px">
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

Next.js adapter to use Ride with GPS routes and activities as a data source

The fetching, the incremental sync and the [store](https://github.com/cedricdelpoux/ridewithgps-sync/tree/main/packages/ridewithgps-sync#store) are done by [ridewithgps-sync](https://github.com/cedricdelpoux/ridewithgps-sync/tree/main/packages/ridewithgps-sync), which works without Next.js too. This adapter syncs when Next.js starts and reads what it stores.

## Installation

It requires Node.js 22.12 or later. Download the package from the npm registry:

```shell
npm install next-ridewithgps
```

The sync needs 2 `.env` variables, created by a command: see the [token generation](https://github.com/cedricdelpoux/ridewithgps-sync/tree/main/packages/ridewithgps-sync#token-generation) of `ridewithgps-sync`.

## Usage

Wrap your Next.js config. The routes and the activities are synced once when `next dev` or `next build` starts. Next.js loads your `.env` file by itself.

```js
// next.config.mjs
import {withRideWithGps} from "next-ridewithgps"

export default withRideWithGps({
  // your Next.js config
})
```

`withRideWithGps(nextConfig, options)` takes the options of [ridewithgps-sync](https://github.com/cedricdelpoux/ridewithgps-sync/tree/main/packages/ridewithgps-sync#options). `storeDir` is relative to the root of the site, `.ridewithgps` by default: add it to your `.gitignore`.

Read what was synced in your server components:

```jsx
// app/page.jsx
import {getRoutes, getActivities} from "next-ridewithgps/routes"

export default async function Page() {
  const routes = await getRoutes()

  return routes.map(({id, name}) => <p key={id}>{name}</p>)
}
```

`getRoutes()` and `getActivities()` return every route and every recorded activity (what the API calls a trip), with its track as `coordinates`, `[longitude, latitude]` pairs. `getRoute(id)` and `getActivity(id)` return one item or `null`.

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

[badge-npm]: https://img.shields.io/npm/v/next-ridewithgps.svg?style=flat-square
[badge-downloads]: https://img.shields.io/npm/dt/next-ridewithgps.svg?style=flat-square
[badge-build]: https://img.shields.io/github/actions/workflow/status/cedricdelpoux/ridewithgps-sync/ci.yml?branch=main&style=flat-square
[badge-coverage]: https://img.shields.io/codecov/c/github/cedricdelpoux/ridewithgps-sync/main.svg?flag=next-ridewithgps&style=flat-square
[badge-prs]: https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square
[badge-licence]: https://img.shields.io/badge/license-MIT-blue.svg?style=flat-square
[badge-sponsor]: https://img.shields.io/badge/sponsor-%E2%99%A5-ea4aaa.svg?style=flat-square
[npm]: https://www.npmjs.com/package/next-ridewithgps
[actions]: https://github.com/cedricdelpoux/ridewithgps-sync/actions/workflows/ci.yml
[codecov]: https://app.codecov.io/gh/cedricdelpoux/ridewithgps-sync/tree/main/packages/next-ridewithgps
[contributing]: https://github.com/cedricdelpoux/ridewithgps-sync/blob/main/CONTRIBUTING.md
[licence]: https://github.com/cedricdelpoux/ridewithgps-sync/blob/main/LICENCE.md
[sponsor]: #support-this-project
