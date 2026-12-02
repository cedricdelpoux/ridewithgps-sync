# Contributing

Pull requests are welcome. For bugs and feature requests, please [create an issue](https://github.com/cedricdelpoux/ridewithgps-sync/issues).

The repository uses npm workspaces and Node.js 22.12 or later:

```shell
npm install
npm test          # or npm test -w <package>
npm run lint
npm run format
npm run changeset # describe your change, it drives the release
```

With npm 10, a fresh resolution without a lock file fails on the Gatsby peer dependencies because of an npm bug. Use npm 11 (`npx npm@11 install`) when the lock file needs to be regenerated.

Every change to a package comes with a changeset. The maintainer versions the packages locally and pushes the result to `main`, and the `Release` workflow then publishes the new versions to npm.

## Examples

The examples are sites that use the packages of the repository. They are not workspaces: run `npm install` in one of them, put the Ride with GPS variables (`RWGPS_API_KEY` and `RWGPS_AUTH_TOKEN`, created by `npx ridewithgps-sync-token`) in its `.env` file, then start it. Each one pins its dev server to its own port:

| Example                                    | Port |
| ------------------------------------------ | ---- |
| `gatsby-source-ridewithgps/examples/basic` | 8119 |
| `astro-loader-ridewithgps/examples/basic`  | 8120 |
| `next-ridewithgps/examples/basic`          | 8121 |

Gatsby has no strict port option, so it offers another port when the pinned one is busy. Astro and Next.js fail instead.

## Commit messages

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org): `type: subject`, for example `fix:`, `feat:`, `chore:` or `docs:`. The subject starts with a verb in the imperative mood, such as `fix: refresh the token before it expires`.

When a commit touches a single package, use the package name as the scope, for example `fix(ridewithgps-sync): create the folder of the covers`. A commit that spans several packages or only root files has no scope.
