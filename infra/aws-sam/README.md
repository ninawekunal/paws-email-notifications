# AWS Lambdas (Neon + scheduled jobs)

This repo includes two AWS Lambda handlers (bundled to `apps/aws-lambdas/dist/`) and a SAM template (`infra/aws-sam/template.yaml`) that:

- Scrapes PAWS cats and syncs animals/events into Neon Postgres.
- Sends queued `notification_deliveries` emails via Brevo.

## 1) Neon (database) connection

1. In Neon, copy a **connection string** for your database.
   - Recommended for serverless: use Neon’s **pooled** connection string (often labeled “Pooler”).
2. Ensure the URL includes TLS (usually `sslmode=require`).

### Avoiding schema collisions (recommended)

If your Neon database already has `public.animals` / custom enums that don’t match this repo, create an isolated schema and point Lambda at it:

1. Run: `infra/neon/paws_app_schema.sql` in Neon.
2. Update your `DATABASE_URL` to set the search path to `paws_app` first.

For example, append this query param to your connection string:

- `options=-c%20search_path%3Dpaws_app%2Cpublic`

This makes unqualified queries like `select ... from "animals"` resolve to `paws_app.animals` without touching your existing `public.*` tables.

Example (shape only — don’t paste this):

```
postgresql://USER:PASSWORD@HOST/DB?sslmode=require
```

## 2) Store secrets in AWS Secrets Manager

Create a secret for your DB URL:

- Secret name: `paws/DATABASE_URL`
- Secret value (JSON):
  - `{"DATABASE_URL":"postgresql://..."}`

Optional: create a secret for Brevo:

- Secret name: `paws/BREVO_API_KEY`
- Secret value (JSON):
  - `{"BREVO_API_KEY":"..."}`

## 3) Build Lambda bundles

From repo root:

```
npm run build -w @paws/aws-lambdas
```

This writes:

- `apps/aws-lambdas/dist/scrapePawsCats.js`
- `apps/aws-lambdas/dist/sendNotifications.js`

## 4) Deploy with SAM

Install SAM CLI, then from repo root:

```
sam deploy \
  --template-file infra/aws-sam/template.yaml \
  --stack-name paws-notifications \
  --capabilities CAPABILITY_IAM \
  --parameter-overrides \
    DatabaseUrlSecretArn="arn:aws:secretsmanager:REGION:ACCOUNT:secret:paws/DATABASE_URL-XXXX" \
    BrevoApiKeySecretArn="arn:aws:secretsmanager:REGION:ACCOUNT:secret:paws/BREVO_API_KEY-YYYY" \
    EmailFrom="you@yourdomain.com" \
    EmailFromName="PAWS Adoption Alerts"
```

If you are *not* sending emails yet, omit `BrevoApiKeySecretArn` and leave `EmailFrom` empty.

## 5) Cron scheduling for email sending (recommended approach)

SAM’s `Schedule` event uses EventBridge **cron in UTC** and is not timezone/DST aware.

If you want “every day at 9am America/Los_Angeles” with DST handled correctly:

1. Create an **EventBridge Scheduler** schedule (not the older EventBridge Rule).
2. Set:
   - Schedule expression: `cron(0 9 * * ? *)`
   - Timezone: `America/Los_Angeles`
   - Target: `SendNotificationsFunction` Lambda ARN

You can keep the SAM schedule as a placeholder and then manage the real schedule in Scheduler, or remove the SAM event entirely once Scheduler is in place.
