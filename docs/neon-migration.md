# Supabase to Neon Migration Notes (DB Connection Only)

Date: 2026-04-06

This repo does **not** use `@supabase/supabase-js` for database CRUD/querying. The backend already connects to Postgres via `pg` + Drizzle, using `DATABASE_URL`.

## Phase 1: Current DB Usage Map

### Supabase DB client usage

None found.

Search terms used:
- `@supabase/supabase-js`
- `createClient(`
- `supabase.from(`
- `supabase.rpc(`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`

Results:
- `apps/server/src/config/env.ts` includes no Supabase-specific config; it uses `DATABASE_URL` for Neon/Postgres.
- `apps/client/src/config/env.ts` no longer includes Supabase client config; it uses `VITE_API_BASE_URL` only.

### DB access layer (actual querying)

Server DB access goes through:
- `apps/server/src/db/client.ts` (`pg` Pool + Drizzle)
- `apps/server/src/db/runtime.ts` (singleton init/get/close)
- `apps/server/src/datasources/*` (queries via Drizzle against schema in `apps/server/src/db/schema/*`)

### APIs depending on DB

All current API routes depend on Postgres via Drizzle (not `supabase-js`):
- `GET /api/health`
- `GET /api/animals`
- `GET /api/animal-events`
- `GET /api/subscribers`
- `POST /api/subscribers`
- `PATCH /api/subscribers/{id}/preferences`
- `PATCH /api/subscribers/{id}/selected-animals`
- `GET /api/scraper-rules`
- `POST /api/admin/scrapes/paws/cats/run`

## Phase 2: Neon Connection

Neon migration is primarily a configuration change:
- Set server `DATABASE_URL` to your Neon connection string.
- Keep using `pg` (this app is a long-running Hapi server, not an edge/serverless runtime).

## Phase 4: Seed APIs

An admin seed endpoint is implemented at:
- `POST /api/admin/seed/subscribers`

It accepts a payload shaped like the adoption-digest schema, but persists into this app's existing schema.

