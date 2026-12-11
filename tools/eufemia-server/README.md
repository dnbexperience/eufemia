# Eufemia Server (AWS Lambda)

AWS Lambda functions behind API Gateway serve the Eufemia MCP server and Portal search.

## Architecture

```
POST /mcp/web → API Gateway HTTP API → Lambda (Node.js 22) → MCP SDK → Docs on disk
                                                   └→ SQS → consumer Lambda → analytics S3
```

The server is stateless and serves both the MCP 2025 and `2026-07-28`
protocol eras from the same `/mcp/web` URL. No session state is kept between
invocations. Tool definitions and docs access are shared with the local MCP
implementation in `packages/dnb-eufemia/src/mcp/`.

For local development, a stdio transport is also available.

> **Relationship to the in-repo MCP core:** A local stdio/HTTP MCP server lives
> under [`packages/dnb-eufemia/src/mcp/`](https://github.com/dnbexperience/eufemia/blob/main/packages/dnb-eufemia/src/mcp/)
> for editor integrations and offline use. It was previously also deployed as a
> Cloudflare Worker; that hosted deployment has been removed in favour of this
> Lambda-based server.

## Available tools

| Tool              | Description                                                    |
| ----------------- | -------------------------------------------------------------- |
| `docs_entry`      | Read `llm.md` — the AI entrypoint to understand docs structure |
| `docs_index`      | List all markdown/MDX file paths                               |
| `docs_list`       | List docs under an optional prefix                             |
| `docs_read`       | Read a single file by path                                     |
| `docs_search`     | Full-text search with ranked results                           |
| `component_find`  | Resolve doc/properties/events paths for a component            |
| `component_doc`   | Read full markdown for a component                             |
| `component_api`   | Extract JSON code blocks from a component doc                  |
| `component_props` | Get structured JSON blocks for props/events                    |

Component names support dot-notation: `Button`, `Field.Address`, `Value.Name`, `Form.Section`.

## Prerequisites

- Node.js — the repo pins Node 24 via Volta for local development; the deployed Lambda runtime is Node 22
- Yarn (workspace-aware)
- AWS CLI configured with appropriate credentials
- Terraform >= 1.10

## Local development

Run the MCP server locally via stdio (for editor integrations):

```bash
# Build docs first (if not already built)
yarn workspace @dnb/eufemia build:docs

# Run with stdio transport
yarn dev
```

Set `EUFEMIA_DOCS_ROOT` to override the docs directory:

```bash
EUFEMIA_DOCS_ROOT=/path/to/docs yarn dev
```

## Scripts

| Script             | Description                           |
| ------------------ | ------------------------------------- |
| `yarn dev`         | Run locally via stdio transport       |
| `yarn test`        | Run tests                             |
| `yarn typecheck`   | Type-check without emitting           |
| `yarn build`       | Build docs and create the Lambda ZIPs |
| `yarn deploy:plan` | Build and run `terraform plan`        |
| `yarn deploy`      | Build and run `terraform apply`       |

## Build

The build script does the following:

1. Builds Eufemia docs (`yarn workspace @dnb/eufemia build:docs`). Without
   release tags, as in a shallow clone, the docs report `0.0.0-development`.
2. Bundles the MCP, usage-consumer and Portal search handlers into separate ESM files
3. Copies the built docs into `dist/docs/`
4. Creates `dist/lambda.zip`, `dist/usage-consumer.zip`, and `dist/portal-search.zip`

```bash
yarn build
```

## Deploying

```bash
# Preview what will change
yarn deploy:plan

# Apply changes
yarn deploy
```

Terraform state is stored in S3 (`eufemia-mcp-terraform-state`) with the S3 native state lockfile (`use_lockfile`).

### Continuous deployment

Deployment is a two-stage pipeline that spans public GitHub and GitHub Enterprise:

1. **Build & push** — [`.github/workflows/mcp-lambda.yml`](https://github.com/dnbexperience/eufemia/blob/main/.github/workflows/mcp-lambda.yml) runs on public GitHub. It tests, builds the Lambda artifacts, and force-pushes them with `infra/` and the internal workflows to the `deploy` branch of the internal GHE repo. It reads `GHE_DEPLOY_PAT` from the `ghe-deploy` environment. The job skips the push on forks, where the secret is not set, and fails in this repository when it is missing.
2. **Deploy** — `ghe-deploy-workflow.yml` (shipped as `.github/workflows/deploy.yml` on the GHE `deploy` branch) runs on push to `deploy`. It authenticates to AWS via OIDC, runs `terraform apply`, then fails the run unless https://server.eufemia.dnb.no/mcp/web answers `initialize`, `tools/list` and (on the newer protocol) `server/discover`.

The build & push workflow triggers on:

| Trigger                    | Deploys? |
| -------------------------- | -------- |
| Push to `release`          | Yes      |
| Manual `workflow_dispatch` | Yes      |

The deploy tokens (`GHE_DEPLOY_PAT` and `GHE_MONITORING_DEPLOY_PAT`) are secrets of the `ghe-deploy` environment. The internal repository names (`GHE_*_DEPLOY_REPO`) are repository variables. Both are managed in the repository settings, not stored in this repo.

The jobs that read a token run in the `ghe-deploy` environment, and the workflow check (`lint:workflows`) fails when a job that reads one runs outside it. The environment only accepts `main`, `release` and release tags (`v*`), so a manual run from any other branch stops before the job starts. To set it up, create the environment in **Settings → Environments**, limit its deployment branches and tags to those three, and add both tokens as environment secrets.

The deploy creates the Lambda execution roles with the OIDC permissions
boundary. Each gets one policy from the OIDC federation repo, and the deploy
role may attach no others. That policy also allows writes to the role's own
Lambda log group, which Terraform creates:

- `eufemia-<env>-mcp-lambda`: `eufemia-<env>-mcp-usage-enqueue`
  (`sqs:SendMessage` on the usage queue).
- `eufemia-<env>-mcp-usage-consumer-lambda`: `eufemia-<env>-mcp-usage-consume`
  (`sqs:ReceiveMessage`/`DeleteMessage`/`GetQueueAttributes` on that queue and
  `s3:PutObject` on the analytics bucket's `mcp-usage/*` prefix).
- `eufemia-<env>-mcp-portal-search-lambda` gets `eufemia-<env>-mcp-portal-search-read`
  (`s3:GetObject` on the search index objects and the latest pointer).

The deploy role can't change a role's trust policy, description or maximum
session duration; such a change fails the deploy until the OIDC federation repo
grants it. Renaming a role replaces it, so the new name must be granted there
first and `prevent_destroy` lifted in the same change.

### Infrastructure

Managed via Terraform in `infra/`:

| Resource       | Configuration                                      |
| -------------- | -------------------------------------------------- |
| MCP Lambda     | Node.js 22, 512 MB, 30s timeout, 30 max concurrent |
| Usage pipeline | Encrypted SQS, batched consumer, retry queue + DLQ |
| API Gateway    | HTTP API, `POST /mcp/web` + `GET /healthz`         |
| Throttling     | 200 burst / 400 requests per second                |
| CloudWatch     | 30-day log retention                               |
| Region         | eu-north-1                                         |

### Emergency stop

Set Lambda concurrency to 0 to immediately reject all requests:

```bash
aws lambda put-function-concurrency \
  --function-name eufemia-dev-mcp \
  --reserved-concurrent-executions 0
```

Reverse it by restoring the value declared in [`infra/main.tf`](infra/main.tf)
(`reserved_concurrent_executions`). The simplest way is to re-run the deploy
(or `terraform apply`), which resets it to the source-of-truth value. To restore
manually without a deploy, pass that same number:

```bash
# Use the current reserved_concurrent_executions from infra/main.tf
aws lambda put-function-concurrency \
  --function-name eufemia-dev-mcp \
  --reserved-concurrent-executions <value-from-main.tf>
```

## Project structure

```
tools/eufemia-server/
├── src/
│   ├── resolve-docs-root.ts   # Docs-root resolution (env + candidates)
│   ├── server.ts              # Adapter for the shared MCP server factory
│   ├── transports/
│   │   ├── stdio.ts           # Local dev entry point
│   │   └── lambda-handler.ts  # AWS Lambda entry point
│   └── __tests__/
│       ├── docs-server.test.ts
│       ├── docs-source.test.ts
│       ├── docs-source-node.test.ts
│       ├── lambda-handler.test.ts
│       └── resolve-docs-root.test.ts
├── infra/
│   ├── main.tf                # Lambda, API Gateway, IAM, CloudWatch
│   ├── variables.tf           # Region, environment, cost allocation
│   ├── outputs.tf             # API endpoint URL
│   ├── providers.tf           # AWS provider, S3 backend
│   └── terraform.tfvars       # Variable values (gitignored)
├── ghe-deploy-workflow.yml    # Deploy workflow shipped to the GHE deploy branch
├── dist/                      # Build output (gitignored)
├── package.json
└── tsconfig.json
```

## Production HTTP monitoring

Hourly checks of https://server.eufemia.dnb.no/mcp/web and Slack notifications
run in AWS EventBridge Scheduler and Lambda. See [service monitoring](../service-monitoring/README.md)
for deployment, incident handling and rollback.

GitHub Actions builds and validates the monitoring package, but does not run a
separate HTTP MCP health workflow. For an on-demand diagnosis, use the read-only
local command below.

Each run checks:

- Public HTTPS liveness at https://server.eufemia.dnb.no/healthz.
- MCP 2025 initialization and MCP 2026 discovery, including server identity,
  supported protocol and tools capability.
- The required documentation tools in both protocol versions.
- A real Button documentation read and valid docs metadata through both
  transports. HTTP 200 containing an error or empty document fails.
- The served docs commit against the most recent MCP Lambda deployment source.
  A mismatch is pending for one hour after the public build/push completes;
  actual availability and protocol failures still fail after retries. Failed
  deployment workflows and runs stalled for an hour are reported separately.

The hosted docs are rebuilt independently of npm and report the release the
deployed code builds on, such as `11.16.0`, or `11.16.0+main.4c04cde117a` for a
deploy from a branch other than `release`. The source commit is the deployment
freshness signal; this monitor does not claim npm version equality. The public
deployment workflow hands artifacts to a separate deploy pipeline, so its
success alone is insufficient: the monitor also checks the commit returned by
production. A public workflow that finishes without updating production is
detected after the rollout window. Metadata uses the generated short commit
hash.

Requests have a 20-second deadline, a 1 MiB response limit and two retries.
JSON and event-stream replies are supported; complete MCP events are consumed
without waiting for the server to close the stream. These are read-only MCP
tool calls. They pass through the existing anonymous usage tracking and are
not unique-user activity. The check does not verify the telemetry consumer,
all documentation files, every edge location or deployment infrastructure.

AWS keeps shared notification state for MCP and CDN, posts one alert per incident, and replies with recovery in the incident thread. Repeated or changed failures only update the shared overview. Pending delivery is retained for retries. Slack bot configuration is read from Secrets Manager.

For prompt paging and regional coverage, pair the hourly AWS checks with an
independent multi-region uptime check of the public health endpoint. Verify
failure and recovery delivery as described in the service-monitoring README
before changing alert ownership.

Run the production check locally from the repository root:

```sh
yarn workspace eufemia-mcp-lambda check:http
```

This reads public production endpoints and writes
`tools/eufemia-server/mcp-health-report.json`. Exit code 1 means unhealthy; a
pending deployment is reported explicitly and exits 0. To run the same
read-only production checks outside Yarn, use:

```sh
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tools/eufemia-server/src/check-http.ts
```

The report is written to the current directory. An optional `GH_TOKEN` is sent
only to the GitHub API for rate limiting; MCP endpoints receive no credentials.

### Portal search

The dedicated search Lambda serves GET /mcp/portal-search/v1 on
server.eufemia.dnb.no. It loads a release index from private S3 and keeps
recent indexes in memory. The response contains up to 20 ranked,
platform-filtered hits with snippets. The client renders them in that order.

1. Apply the search policies in the OIDC federation repo before deploying the
   Lambda stack. To provision the API and publisher ahead of the first release,
   run MCP Lambda from main after merging the Portal change.
2. The Portal release builds an index and dispatches the internal Publish Portal
   search index workflow using GHE_DEPLOY_PAT. The token needs Contents write
   on the MCP deploy repository for the temporary payload ref and dispatch.
   The internal workflow verifies the digest, uploads the immutable object and
   updates the latest pointer.
3. The release checks that the public endpoint returns the expected digest and
   hit with production and preview CORS before deploying GitHub Pages.
   Remove the Algolia credentials after confirming live search.

Published Portal pages reference the index digest from their build. Redeploy a
previous Pages artifact to restore its matching index. Retain the corresponding
S3 objects for rollbacks and open browser tabs. Regular PR previews use the
versioned `v1/latest` pointer and get search when the first Portal release
publishes it. Use **Portal search preview** to test search before that release.
Re-running an older release can move the pointer back. To restore preview
search, publish the current release again. Keep /v1 compatible with published
Portal builds when changing the index format or response.

#### Test search before releasing

1. After merging to main, run **MCP Lambda** and wait for **Deploy MCP Lambda**
   to finish in the internal GHE repository. This provisions the search API and
   installs the publisher without publishing a Portal release.
2. Run **Portal search preview** from main in GitHub Actions. The run summary
   links to the Cloudflare preview and shows the index digest and browser
   versions. The preview uses its own immutable S3 index and leaves the
   release pointer at `v1/latest` untouched.
3. The workflow searches for `keyboard shortcut`, opens the Search docs at
   the matching anchor, and uses `icons` to verify that switching between
   Web, iOS and Android changes the request and filters Web-only results.
4. Open the preview in Safari 14.1 on macOS and Safari on iOS 14.5. Repeat
   those searches and record the actual browser and OS versions and the
   outcome. CI runs current Playwright WebKit and Chromium.
