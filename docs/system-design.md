# PAWS Email Notifications System Design

## Product goal

Build an admin-facing app for a shelter that:

- scrapes the PAWS adoption pages for cats now and dogs later,
- keeps a clean internal table of adoptable animals,
- manages email subscribers,
- sends subscriber notifications when an animal becomes available or moves to `Adoption Pending`,
- lets admins control scrape/notification rules without editing infrastructure by hand,
- stays as close to free as possible for a small non-profit.

## Recommended v1 architecture

### Core idea

Use a simple monorepo with:

- a React + Vite admin client,
- a Hapi API server,
- a Postgres database as the system of record,
- a Postgres-backed outbox as the first implementation of the `to-process` queue,
- a scheduled runner that wakes up on a fixed heartbeat and executes due rules from the database.

This gives you queue semantics and future scalability without paying for a dedicated queue on day one.

## Why Postgres-backed queue first

The traffic here is small:

- a few scrape runs per day,
- tens or hundreds of subscribers,
- dozens of animals at most,
- bursts around evening notification windows.

Because of that, v1 should not introduce Kafka, RabbitMQ, or a paid queue unless you truly need them. A relational outbox table is cheaper, easier to operate, and still scalable enough for v1 and probably v2.

Recommended logical model:

- `animal_events` is the logical `to-process` stream.
- Each event is keyed by `animal_id` and `event_type`.
- A delivery fan-out happens later to subscribers.

This is better than partitioning by subscriber in v1 because one animal change usually fans out to many recipients.

## Suggested repository shape

```text
/
  apps/
    client/
    server/
  packages/
    contracts/
  docs/
```

### Client structure

```text
apps/client/src/
  app/
  components/
  providers/
  stores/
  hooks/
  views/
  controllers/
  routes/
  shared/
  types/
  theme/
```

### Server structure

```text
apps/server/src/
  api/
  datasources/
  plugins/
  stores/
  services/
  jobs/
  workers/
  shared/
  types/
  config/
```

### Shared package

```text
packages/contracts/src/
  schemas/
  types/
  constants/
  utils/
```

## Technology choices

### Frontend

- React + Vite + TypeScript
- MUI for reusable admin UI components
- React Router for view routes
- TanStack Query for server state
- Context providers for auth/app/session concerns
- Zod for request/response validation at boundaries

### Backend

- Hapi server in TypeScript
- Zod for route payload/query validation
- Postgres for system-of-record data
- Drizzle ORM for typed SQL and migrations
- `pg-boss` or a custom outbox store on Postgres for queued work
- `cheerio` + `undici` for HTML scraping
- `react-email` + Resend for email rendering and delivery

### Infrastructure

- Supabase Free for hosted Postgres now, and Auth later if you decide to use it
- Cloudflare Pages or Vercel Hobby for the React admin UI
- Render Free for the Hapi server if you want zero-cost hosting to start
- GitHub Actions or a lightweight cron heartbeat for scheduled execution

## Recommended runtime model

### 1. Scrape rule execution

Store rules in the database instead of wiring exact cron expressions into infrastructure.

Example default rules:

- scrape cats at 1:00 PM America/Los_Angeles
- scrape cats at 6:00 PM America/Los_Angeles
- send adoption emails at 6:30 PM America/Los_Angeles

Then use a fixed scheduler heartbeat:

- every 15 minutes for production convenience, or
- every 5 minutes if you need tighter control and your runner budget supports it.

On each heartbeat:

1. claim due `scraper_rules`
2. execute the rule
3. update `next_run_at`
4. write run logs

This keeps scheduling configurable from the admin UI while staying simple operationally.

### 2. Scraping flow

1. Load `https://www.paws.org/adopt/cats/`
2. Parse available animal cards
3. Skip cards marked `Adoption Pending`
4. Follow the animal detail page to extract stable fields like `animal_id`, species, breed, age, location, description, image URLs
5. Upsert the current animal record
6. Compare the new snapshot against the previous snapshot
7. If the animal is newly seen and open, emit `ANIMAL_OPENED`
8. If the animal changed from `open` to `pending`, emit `ANIMAL_PENDING`
9. If the animal disappears entirely, mark it `unlisted` and let an admin decide whether that should notify subscribers

### 3. Notification flow

1. A notification rule becomes due at 6:30 PM Pacific
2. The worker claims unsent `animal_events`
3. For each event, it resolves the target subscribers
4. It renders the email template
5. It sends the email through the provider
6. It records delivery results
7. It marks the event as sent or failed with retry metadata

## Event and queue design

### Recommended event types

- `ANIMAL_OPENED`
- `ANIMAL_PENDING`
- `ANIMAL_UPDATED`
- `ANIMAL_UNLISTED`

### Recommended queue tables

- `animal_events`
- `notification_jobs`
- `notification_deliveries`

Minimal approach:

- `animal_events` stores one row per business event
- `notification_jobs` stores claim/retry state
- `notification_deliveries` stores one row per subscriber send attempt

This gives you replay, auditability, and idempotency without external queue infra.

## Database model

Recommended tables:

- `animals`
- `animal_snapshots`
- `subscribers`
- `subscriptions`
- `scraper_rules`
- `scraper_runs`
- `animal_events`
- `notification_jobs`
- `notification_deliveries`
- `admin_users`

### Example entity notes

`animals`

- `id`
- `external_id`
- `species` (`cat`, `dog`)
- `name`
- `status` (`open`, `pending`, `unlisted`)
- `breed`
- `age_label`
- `sex`
- `spayed_neutered`
- `location_name`
- `detail_url`
- `primary_image_url`
- `description`
- `last_seen_at`
- `first_seen_at`

`subscribers`

- `id`
- `email`
- `status` (`pending_verification`, `active`, `unsubscribed`, `bounced`)
- `double_opt_in_confirmed_at`
- `created_at`

`subscriptions`

- `id`
- `subscriber_id`
- `species_filter` (`cat`, `dog`, `all`)
- `location_filter` nullable
- `pending_notifications_enabled`

`scraper_rules`

- `id`
- `name`
- `rule_type` (`scrape`, `notify`)
- `species`
- `timezone`
- `schedule_json`
- `enabled`
- `last_run_at`
- `next_run_at`

`animal_events`

- `id`
- `animal_id`
- `event_type`
- `dedupe_key`
- `payload_json`
- `created_at`

## API design

Yes, this data can absolutely be exposed as APIs.

Recommended split:

### Admin APIs

- `GET /api/v1/admin/animals`
- `GET /api/v1/admin/animals/:id`
- `GET /api/v1/admin/subscribers`
- `POST /api/v1/admin/subscribers`
- `PATCH /api/v1/admin/subscribers/:id`
- `GET /api/v1/admin/scraper-rules`
- `POST /api/v1/admin/scraper-rules`
- `PATCH /api/v1/admin/scraper-rules/:id`
- `GET /api/v1/admin/runs`
- `POST /api/v1/admin/jobs/run-now`

### Public APIs

- `GET /api/v1/public/animals?species=cat&status=open`
- `GET /api/v1/public/animals/:id`
- `POST /api/v1/public/subscriptions`
- `POST /api/v1/public/subscriptions/confirm`
- `POST /api/v1/public/subscriptions/unsubscribe`

Keep public and admin APIs separate at the route and auth level from the start.

## Security model

Yes, you can protect the backend resources well, even on a low-cost stack.

### v1 controls

- Put the admin UI and API behind authentication before exposing staff features broadly
- Separate `admin` routes from public subscription routes
- Require signed internal calls for scheduled job execution
- Add Hapi rate limiting on all public endpoints
- Add strict payload size limits and request validation with Zod
- Enable security headers and CORS allowlists
- Store all secrets in the host platform's secret manager, never in the repo
- Use double opt-in for subscribers
- Add unsubscribe and suppression handling from day one
- Use SPF, DKIM, and DMARC for the sending domain
- Add idempotency keys for event creation and email sends
- Record audit logs for admin actions

### When auth is added later

- Supabase Auth is a good fit because it bundles Postgres + Auth and can grow with you
- Use role-based access control for `admin`, `staff`, and later `public-api-client`
- If you store admin data in Supabase-managed Postgres, Row Level Security can protect tables even if an API key leaks

### Abuse protection

- Put the public API behind Cloudflare or your host's edge protection
- Rate-limit subscribe/unsubscribe endpoints aggressively
- Add CAPTCHA only on the public subscription form if abuse appears
- Keep job execution endpoints private or signed with an HMAC header
- Rotate API keys and database credentials regularly

## Deployment options

### Lowest-cost recommended path

- Client: Cloudflare Pages or Vercel Hobby
- Server: Render Free
- Database/Auth: Supabase Free
- Emails: Resend Free
- Scheduler: GitHub Actions heartbeat

### Why this works

- the UI stays free,
- Postgres is hosted for free,
- the backend can start free,
- email limits should be enough early on,
- and the scheduler can stay cheap while the app is still small.

### Important tradeoff

Render Free can spin down on idle, so the admin API will have cold starts. That is acceptable for v1 but not ideal forever.

### First paid upgrade when needed

Pay for one always-on backend instance before paying for a separate queue.

That gives you:

- no cold starts,
- more reliable background processing,
- simpler operational behavior.

## Scalability path

### v1

- Postgres-backed outbox
- one scraper worker
- one notification worker
- single-region deployment

### v2

- add dogs and multi-source scraping
- add auth and staff roles
- add read caching for public animal APIs
- move the logical queue to Cloudflare Queues or another managed queue if needed

### v3

- multiple shelters or sources
- subscriber segmentation
- batched digests
- analytics dashboard
- image caching

## Build plan

1. Scaffold the monorepo with `apps/client`, `apps/server`, and `packages/contracts`.
2. Add shared Zod schemas for animals, subscribers, rules, and API responses.
3. Set up Postgres and migrations.
4. Build the Hapi server health route, config layer, and admin/public API shells.
5. Build the React admin shell with MUI, routing, providers, and React Query.
6. Implement the `animals`, `subscribers`, and `scraper_rules` tables and CRUD APIs.
7. Implement the cat scraper and persist snapshots.
8. Add diff detection that emits `animal_events`.
9. Add the email renderer and notification worker.
10. Add the scheduler heartbeat and due-rule claiming logic.
11. Add public subscribe, confirm, and unsubscribe flows.
12. Add audit logs, rate limiting, and signed internal job execution.
13. Add auth for staff users.
14. Add dogs and extra shelters when the base flow is stable.

## Strong recommendations

- Do not start with a real queue unless volume proves you need one.
- Model scheduling rules in the database, not only in cron YAML.
- Emit events per animal change, then fan out to subscribers.
- Build public APIs from the start, but keep them read-only and tightly scoped.
- Treat email deliverability and unsubscribe handling as first-class product work, not polish.
