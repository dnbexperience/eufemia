# Contribution

![Contributors](https://img.shields.io/github/contributors/dnbexperience/eufemia?style=for-the-badge) ![Issues](https://img.shields.io/github/issues/dnbexperience/eufemia?style=for-the-badge) ![Pull Requests](https://img.shields.io/github/issues-pr/dnbexperience/eufemia?style=for-the-badge)

Find more information about how to contribute in [the development](https://eufemia.dnb.no/web/contribute) section. But in short, follow along and read the rest of this short readme text.

## Contributions and licensing

By submitting a contribution, you agree to the contributor grant in section 3 of the [Eufemia license](./LICENSE) and confirm that you have the right to grant it.

## Requirements

Install the [Node.js](https://nodejs.org) version listed in `package.json`, then enable Yarn with the bundled Corepack. Corepack reads the pinned Yarn version from the same file.

```bash
corepack enable yarn
```

If you use Volta, follow the [Corepack setup for Volta](https://yarnpkg.com/corepack#volta) to give the Corepack shim precedence.

## Setup Instructions

1. Clone this repo to your local machine:

   `git clone https://github.com/dnbexperience/eufemia.git`

1. Change directory into the directory and install dependencies:

   `cd eufemia && yarn install`

## Managing dependencies

When you add, remove, or upgrade a dependency, run `yarn dedupe` afterwards and commit the updated `yarn.lock`:

`yarn dedupe`

CI enforces a deduplicated lockfile (via a `yarn dedupe --check` step). A plain `yarn install` can leave duplicate — and occasionally vulnerable — transitive versions in the tree, so deduplicating keeps the dependency graph lean and the lockfile consistent across contributors.

### Before adding a dependency

Prefer fewer dependencies — a little code we own usually beats a new runtime dependency. Before adding one (especially a runtime dependency), be ready to justify it in the pull request:

- **Purpose** — what it does, and why native code or a small internal helper won't do.
- **Size & complexity** — its footprint and how many transitive dependencies it pulls in.
- **Maintenance health** — recent releases, active maintainers, open-issue health.
- **License** — compatible with DNB policy.
- **Alternatives considered** — what else you evaluated.

Remove dependencies once they are no longer used — the cheapest vulnerability to handle is the one in code you deleted.

## Security

Found a security vulnerability? Please report it **privately** — see [`SECURITY.md`](./SECURITY.md). Do not open a public issue or pull request.

Maintainers: the routine for triaging Dependabot alerts and other advisories — detection, triage, response targets, and review cadence — is documented in [`docs/vulnerability-management.md`](./docs/vulnerability-management.md).

## Use `main` and the _GitHub Flow_

1. Make sure you run `git checkout main` - as **main** is the working branch
1. Make your own branch in case you are making a pull request into **main**

## Releases

The CI will handle new releases once the changes (by a Pull Request) are merged from `origin/main` into the `origin/release` branch.
