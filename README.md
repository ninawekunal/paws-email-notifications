# paws-email-notifications

An email notification system for the PAWS shelter site.

## Workspace layout

- `apps/client`: React + Vite admin app
- `apps/server`: Hapi API and job/worker scaffold
- `apps/cron-worker`: Cloudflare Worker that triggers daily scrapes
- `packages/contracts`: Shared zod schemas and types
- `docs/system-design.md`: Architecture, security, and scaling plan

## Scripts

- `npm install`: install workspace dependencies and build shared contracts
- `npm run dev`: start client and server together
- `npm run dev:client`: start the web app
- `npm run dev:server`: start the API server
- `npm run build`: build all packages
- `npm run typecheck`: run TypeScript checks across the workspace
- `npm run db:generate -w @paws/server`: generate SQL migrations from the Drizzle schema
- `npm run db:push -w @paws/server`: push the schema directly to a database
- `npm run db:studio -w @paws/server`: open Drizzle Studio
- `npm run deploy -w @paws/cron-worker`: deploy the Cloudflare cron worker

## Local defaults

- Client: `http://localhost:5173`
- Server: `http://localhost:3001`
- API prefix: `/api/*`
- Client env file: `apps/client/.env.local`
- Server env file: `apps/server/.env`
- Request log path: `apps/server/logs/request.log` by default

## Notes

- Core server datasources now read and write against Postgres via Drizzle.
- The shared contract package is there so API responses and client parsing stay aligned.
- The server already exposes JSON endpoints for animals, animal events, subscribers, scraper rules, and health checks.
- A manual scrape trigger is available at `POST /api/admin/scrapes/paws/cats/run`.
- The dashboard now exposes that flow as "Sync animals" with a lightweight listing check before a full detail sync.
- If `INTERNAL_CRON_SECRET` is set in `apps/server/.env`, the `POST /api/admin/scrapes/paws/cats/run` endpoint requires `x-internal-cron-secret`.
- Server and client env values are validated at startup using Zod.
- The PAWS scraper uses a configurable `PAWS_CONTENT_PROXY_BASE_URL` fallback because direct PAWS fetches are currently Cloudflare-protected from this runtime.
- The first Postgres schema lives under `apps/server/src/db/schema`, and the generated SQL migration lives under `apps/server/drizzle`.
- Server startup now verifies Postgres connectivity, `pgcrypto`, and required tables before binding the port.
- Startup and request logs are persisted as structured JSON lines in `request.log`.

## Cloudflare cron worker

This repo includes a Cloudflare Worker (`apps/cron-worker`) that runs on a daily Cron Trigger (UTC) and calls the server scrape endpoint.

Required Worker env vars:

- `PAWS_SERVER_BASE_URL`: base URL of your deployed server (example: `https://api.example.com`)
- `INTERNAL_CRON_SECRET`: must match the server's `INTERNAL_CRON_SECRET` (optional, but strongly recommended)
