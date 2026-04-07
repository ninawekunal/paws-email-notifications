# @paws/cron-worker

Cloudflare Worker with a Cron Trigger that calls the server admin scrape endpoint.

## Deploy

1. Authenticate: `npx wrangler login`
2. Set secrets (recommended):
   - `npx wrangler secret put INTERNAL_CRON_SECRET`
3. Set the server URL:
   - Edit `PAWS_SERVER_BASE_URL` in `wrangler.toml` (or set it as a Worker var in the Cloudflare dashboard).
4. Deploy:
   - `npm run deploy -w @paws/cron-worker`

## Schedule

The cron schedule is configured in `wrangler.toml` under `triggers.crons` (UTC).

