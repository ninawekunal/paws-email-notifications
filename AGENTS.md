# AGENTS.md

## Mission

Build an admin-facing shelter notifications app that scrapes PAWS adoptable animals, stores canonical animal/subscriber data, and sends subscriber emails for availability and status changes.

## Current state

- Monorepo scaffold exists with `apps/client`, `apps/server`, and `packages/contracts`.
- Client stack: React, Vite, TypeScript, MUI, React Router, TanStack Query, Context.
- Server stack: Hapi, TypeScript, Drizzle-backed datasources for animals, animal snapshots, animal events, subscribers, and scraper rules, plus PAWS cats scraper, snapshot diffing, and animal event staging.
- Dashboard now includes an admin-triggered "Sync animals" action with a fast listing check, conditional full sync, loading overlay, skeleton states, and completion toasts.
- Drizzle ORM and PostgreSQL schema generation are now wired into the server workspace.
- Shared contracts package uses Zod for animal, subscriber, and scraper-rule schemas.
- System design is captured in `docs/system-design.md`.
- Local env files exist under `apps/client/.env.local` and `apps/server/.env`.
- Env loading and validation now fail fast on malformed or half-configured settings.
- Initial database schema and SQL migration exist for animals, animal snapshots, subscribers, subscriptions, scraper rules, animal events, and notification deliveries.
- The PAWS cats scraper uses a configurable content proxy fallback because direct PAWS page requests are Cloudflare-protected from this runtime.
- Server boot now fails closed if Postgres, `pgcrypto`, or the required schema objects are unavailable.
- Structured startup and request logging is persisted to `request.log`.
- Real Supabase-backed persistence has been verified through the manual PAWS scrape flow and the read APIs.
- The dashboard is now a high-level operations overview with sync controls and placeholder account actions, while the Animals page owns the filtered roster browser and lazy-loaded detail experience.
- Subscribers now have an admin management surface with add-recipient form controls, saved animal preference filters, delivery-status lookups per animal, editable filter modal, and a manual animal whitelist modal that only shows animals matching the recipient filters.
- Subscriber preferences are mirrored into `subscriptions` rows and richer filter/selection metadata is stored in `subscribers.metadata_json`, while notification history is derived from `notification_deliveries`.

## Implemented endpoints

- `GET /api/health`
- `GET /api/animals`
- `GET /api/animal-events`
- `GET /api/subscribers`
- `POST /api/subscribers`
- `PATCH /api/subscribers/{id}/preferences`
- `PATCH /api/subscribers/{id}/selected-animals`
- `GET /api/scraper-rules`
- `POST /api/admin/scrapes/paws/cats/run`

## Verified commands

- `npm install`
- `npm run typecheck`
- `npm run build`
- `npm run db:generate -w @paws/server`
- Manual runtime verification: boot server, `POST /api/admin/scrapes/paws/cats/run`, confirm DB row counts and GET endpoints

## Architecture decisions locked in

- Use Postgres as the system of record.
- Model `to-process` as a logical queue, but implement it with Postgres first.
- Emit events per animal change, then fan out to subscriber deliveries.
- Keep admin APIs and public APIs separate from the start.
- Plan to use Supabase for Postgres now and Auth later.

## Near-term next steps

1. Run the generated SQL migration in Supabase.
2. Build subscriber fan-out into `notification_deliveries`.
3. Add the notification send worker and delivery retries.
4. Add scraper rule CRUD and any remaining subscriber lifecycle actions like deactivate/delete if needed.
5. Add auth and protect admin-only write paths.

## Notes for future agents

- Do not move secrets into tracked files.
- Treat `apps/server/.env` and `apps/client/.env.local` as local-only files.
- If the schema or architecture changes, update this file with the new compressed state.
- Current initial SQL migration: `apps/server/drizzle/0000_demonic_purple_man.sql`.
- Default request log file: `apps/server/logs/request.log`.
