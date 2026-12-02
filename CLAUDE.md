# ridewithgps-sync monorepo

npm workspaces monorepo. The core packages (`ridewithgps-sync`, `astro-loader-ridewithgps`, `next-ridewithgps`) are ESM checked with tsc (JSDoc types), the Gatsby package is CommonJS JavaScript. Node >= 22.12.

## Layout

- `packages/ridewithgps-sync`: the core, ESM with JSDoc types built into the git-ignored `types/`, tested with vitest. It owns everything that touches the Ride with GPS API and the filesystem: the token (`ridewithgps-sync-token`, `RWGPS_API_KEY` and `RWGPS_AUTH_TOKEN`), the incremental sync of the routes and of the trips (the recorded activities, called "activities" in the docs), and the store. It uses `fetch`, no dependency. Frameworks inject a logger (`{info, warn, error}`) and read the returned items. Its CLI bins are `ridewithgps-sync` and `ridewithgps-sync-token`. `ridewithgps-sync/store` reads the store without the API client, `ridewithgps-sync/webhook` holds the webhook helpers.
- `packages/gatsby-source-ridewithgps`: the Gatsby plugin, a thin adapter over `ridewithgps-sync` (options, nodes, schema), loaded with `import()` in `utils/source-nodes.js`. It is the former `gatsby-source-ridewithgps` repository (0.1.0): its options, its `RideWithGpsRoute` node and its fields did not change, and `RideWithGpsActivity` is new. Its `index.js` (`getRoutes`, `hasRouteChanges`, `verifyWebhookSignature`, `normalizeRoute`) loads the core with `require()` of an ES module, which Node 22.12 allows. Its `examples/basic` is a Gatsby site with its own tooling, it is not a workspace.
- `packages/astro-loader-ridewithgps`: the Astro content loaders over `ridewithgps-sync` (`rideWithGpsRoutesLoader`, `rideWithGpsActivitiesLoader`, one entry per item). Both share one sync per process.
- `packages/next-ridewithgps`: the Next.js adapter over `ridewithgps-sync`. `withRideWithGps()` syncs once when `next dev` or `next build` starts, `next-ridewithgps/routes` reads the synced store (`getRoutes`, `getRoute`, `getActivities`, `getActivity`).
- The examples are not workspaces, their lockfiles are git-ignored, and they read the credentials from their own git-ignored `.env`.
- Shared at the root: `eslint.config.js` (one flat config with per-package overrides), `.prettierrc`, `.prettierignore`, `.editorconfig`, `.npmrc`, `.github/`, `.changeset/`, and the single `package-lock.json`.
- The dev dependencies shared by the packages (eslint, prettier, typescript, vitest, coverage, `@types/node`, globals) live in the root `package.json`. A package declares only its own.
- Each package keeps its own `LICENCE.md` copy because npm packs it from the package folder.
- The repository is `cedricdelpoux/ridewithgps-sync` on GitHub, the `repository.url` of every package points to it.
- Internal dependency ranges (`ridewithgps-sync: ^1.0.0`) stay as they are: npm links the workspace packages while the versions satisfy the ranges.

## Store

`ridewithgps-sync` keeps everything in one folder, `.ridewithgps` by default (`storeDir`), kept apart from the cache of a framework:

- `state.json`: the version of the layout, `rwgpsDatetime` (the `meta.rwgps_datetime` of the last sync) and the `withPinned` and `withActivities` options it ran with. A store of another version is emptied, a store without a version (the 0.1.0 plugin) is kept.
- `routes/<id>.json`: the route as Ride with GPS returns it, track points included.
- `activities/<id>.json`: the activity (a trip for the API) as Ride with GPS returns it, track points included.

The sync is incremental: `GET /api/v1/sync.json?since=<rwgpsDatetime>&assets=routes,trips` lists what changed, and only those items are downloaded (`created`, `updated`) or deleted (`deleted`). The cursor moves once every change is stored. Changing `withPinned` or `withActivities` empties the store and starts again from `1970-01-01`. When the API is unreachable (network error, 5xx), the sync warns and returns the stored items.

## Logos

Each package has a `logo.svg` (the README header) and a table icon in `.github/assets/icons/<package>.svg` (the root README table). The root `logo.svg` is the `ridewithgps-sync` one. The family copies the google-docs-sync geometry and only swaps the base mark.

- The base mark is the neutral tile of google-docs-sync: a 224 px square (`rx` 56) filled with `#9AA0A6` at 25% opacity. The official Ride with GPS mark (the orange cyclist, `#FA6400`, the colour of the app icon at ridewithgps.com/apple-icon.png) sits inside it at `translate(32.10 55.44) scale(2.32)`. Its paths come from the logo SVG served by ridewithgps.com (the cyclist, without the wordmark), 68.88 × 48.77 in its own units, so 160 × 113 px, centred on the tile by its bounding box. It is 71% of the tile width like the YouTube button, which keeps it clear of the badge gaps.
- Badges are discs of radius 51 centred on the tile corners, (224, 224) and (0, 224), each with a transparent gap of radius 65 cut into the tile. Bottom-right is the feature, bottom-left the framework, only on framework packages. Every logo uses `viewBox="-53 -2 330 279"`.
- Features: `ridewithgps-sync` is sync `#0969DA`. `gatsby-source-ridewithgps`, `astro-loader-ridewithgps` and `next-ridewithgps` get their framework (Gatsby `#639`, Astro and Next on the neutral grey `#3D444D` at 90%) bottom-left and sync bottom-right.
- Table icons use `viewBox="0 0 102 102"` for one disc and `0 0 194 102` for two (framework disc at `translate(0 0)`, feature disc at `translate(92 0)`, a gap of radius 59 centred on `cx` 143 cut out of the framework disc), shown 20 px tall in the HTML table of the root README.

## Examples

The example sites are not workspaces: each one installs on its own with `npm install` in its folder (its `package-lock.json` is git-ignored).

- The Gatsby one loads the plugin by path in `gatsby-config.js` (`require.resolve("../..")`) instead of declaring it as a dependency, and sets `NODE_OPTIONS=--no-deprecation` in its scripts (the `punycode` deprecation of `uri-js` and `node-fetch` 2, pulled by Gatsby, would show up as `ERROR UNKNOWN` on every build). It declares `react` and `react-dom` ^18 directly (Gatsby 5), and `allowScripts` in its `package.json`.
- Each one pins its dev server to its own port: `gatsby-source-ridewithgps/examples/basic` 8119, `astro-loader-ridewithgps/examples/basic` 8120 and `next-ridewithgps/examples/basic` 8121. Astro (`strictPort`) and Next.js fail when the port is busy, Gatsby offers another one.
- The Astro example installs the loader as a copy (`install-links=true`), because Astro fails on a symlinked one. It declares `ridewithgps-sync` as a direct `file:../../../ridewithgps-sync` dependency instead of an `overrides` entry: npm 11 fails on the override with `ENOENT .../0/package.json`, and the copy of the loader would otherwise fetch the core from npm, where a version not published yet is missing.
- Their `.env` and store folder (`.ridewithgps`) are git-ignored. `.env` holds `RWGPS_API_KEY` and `RWGPS_AUTH_TOKEN`, created by `ridewithgps-sync-token`. The Gatsby plugin warns and creates no node without them, the Astro loader and the Next.js config fail.

## Commands

Run from the root.

- `npm install`: install everything and link the packages. With npm 10, a fresh resolution without a lock fails on the gatsby peer dependencies (npm bug): use npm 11 (`npx npm@11 install`) when the lock needs to be regenerated.
- `npm run lint`: builds the types first, then runs `eslint` in each package (and `tsc --noEmit` in the ES module ones), then `prettier --check .` at the root.
- `npm test`: runs each package test script (vitest). Each one writes `coverage/lcov.info`, git-ignored and not packed. The tests only write in temporary folders, and stub `fetch`: they never reach Ride with GPS.
- `npm run build`: `tsc` in the ES module packages, it writes the git-ignored `types/` folder.
- `npm run format`: `prettier --write .`.
- `npm pack --dry-run -w <package>`: check the published files.

## Commits and releases

Commits, versioning and publishing follow the `open-source` skill: the package name as scope, one release commit per bumped package, versioned locally and pushed to `main`.

- Independent versions with changesets (`.changeset/config.json`, base branch `main`). A change to a package comes with a changeset: `npm run changeset`.
- `.github/workflows/release.yml` only publishes: it runs `npm run release` (`changeset publish`) with the `NPM_TOKEN` secret and `NPM_CONFIG_PROVENANCE=true`, for the versions npm does not have yet. The packages show the user as publisher and keep the provenance badge. There is no trusted publisher on purpose. A guard step fails the run when a changeset is pending, so the action never versions, commits or opens a pull request.
- `NPM_TOKEN` is a granular npm access token (read and write on all packages, bypass two-factor authentication), which expires after 90 days at most: when a release fails with an authentication error, create a new one and run `gh secret set NPM_TOKEN -R cedricdelpoux/ridewithgps-sync`. A token can create a new package, so new packages are published by the workflow like the others. `ridewithgps-sync`, `astro-loader-ridewithgps` and `next-ridewithgps` start at `1.0.0` in their `package.json`, with no changeset: the first push publishes them, along with the major changeset of `gatsby-source-ridewithgps` (0.1.0 to 1.0.0). `changeset publish` publishes `ridewithgps-sync` before the packages that depend on it.
- Tags are `<package>@<version>`. The Gatsby plugin imported with its history starts at `gatsby-source-ridewithgps@0.1.0`.
- `.github/workflows/ci.yml` runs lint and tests on Node 22 and 24 (Gatsby 5 does not support Node 26). The Node 24 job uploads the `coverage/lcov.info` of each package to Codecov, one flag per package (`codecov.yml`, informational statuses, `carryforward`), with the `CODECOV_TOKEN` secret and `fail_ci_if_error: false`.
