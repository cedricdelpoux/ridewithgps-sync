---
"gatsby-source-ridewithgps": major
---

Delegate the fetching and the store to the new `ridewithgps-sync` package, and add a `RideWithGpsActivity` node per recorded activity (set `activities: false` to leave them out). The options, the `RideWithGpsRoute` node and its fields do not change, and the plugin now requires Node.js 22.12 or later.
