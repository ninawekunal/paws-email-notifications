export interface Env {
  PAWS_SERVER_BASE_URL: string;
  INTERNAL_CRON_SECRET?: string;
}

async function runPawsCatsSync(env: Env) {
  const baseUrl = env.PAWS_SERVER_BASE_URL?.replace(/\/+$/, "");
  if (!baseUrl) {
    throw new Error("Missing env.PAWS_SERVER_BASE_URL");
  }

  const url = `${baseUrl}/api/admin/scrapes/paws/cats/run`;
  const response = await fetch(url, {
    method: "POST",
    headers: env.INTERNAL_CRON_SECRET
      ? { "x-internal-cron-secret": env.INTERNAL_CRON_SECRET }
      : undefined,
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Seed sync failed (${response.status}) ${body}`.trim());
  }

  return response;
}

export default {
  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(runPawsCatsSync(env));
  },
};

