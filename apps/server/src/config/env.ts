import { isAbsolute, resolve } from "node:path";
import { z } from "zod";
import type { AppConfig } from "../shared/types/index.js";

const requiredString = z.string().trim().min(1);
const optionalString = requiredString.optional();

const serverEnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    HOST: z.string().trim().min(1).default("0.0.0.0"),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    APP_TIMEZONE: z.string().trim().min(1).default("America/Los_Angeles"),
    APP_BASE_URL: z.string().url().default("http://localhost:3001"),
    DATABASE_URL: requiredString,
    BREVO_API_KEY: optionalString,
    EMAIL_FROM: optionalString,
    EMAIL_FROM_NAME: optionalString.default("PAWS Adoption Alerts"),
    INTERNAL_CRON_SECRET: optionalString,
    REQUEST_LOG_PATH: requiredString.default("./logs/request.log"),
    PAWS_CATS_URL: z.string().url().default("https://www.paws.org/adopt/cats/"),
    PAWS_DOGS_URL: z.string().url().default("https://www.paws.org/adopt/dogs/"),
    PAWS_CONTENT_PROXY_BASE_URL: z
      .string()
      .url()
      .default("https://r.jina.ai/http://"),
  })
  .superRefine((env, ctx) => {
    const hasBrevoApiKey = Boolean(env.BREVO_API_KEY);
    const hasEmailFrom = Boolean(env.EMAIL_FROM);

    if (hasBrevoApiKey !== hasEmailFrom) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "BREVO_API_KEY and EMAIL_FROM must be provided together.",
        path: hasBrevoApiKey ? ["EMAIL_FROM"] : ["BREVO_API_KEY"],
      });
    }
  });

function formatIssues(error: z.ZodError) {
  return error.issues
    .map((issue) => {
      const path = issue.path.join(".") || "env";
      return `- ${path}: ${issue.message}`;
    })
    .join("\n");
}

export function loadAppConfig(
  rawEnv: NodeJS.ProcessEnv = process.env,
  baseDir = process.cwd(),
): AppConfig {
  const parsed = serverEnvSchema.safeParse(rawEnv);

  if (!parsed.success) {
    throw new Error(`Invalid server environment configuration:\n${formatIssues(parsed.error)}`);
  }

  const env = parsed.data;
  const requestLogPath = isAbsolute(env.REQUEST_LOG_PATH)
    ? env.REQUEST_LOG_PATH
    : resolve(baseDir, env.REQUEST_LOG_PATH);

  return {
    nodeEnv: env.NODE_ENV,
    host: env.HOST,
    port: env.PORT,
    appTimezone: env.APP_TIMEZONE,
    appBaseUrl: env.APP_BASE_URL,
    databaseUrl: env.DATABASE_URL,
    brevoApiKey: env.BREVO_API_KEY,
    emailFrom: env.EMAIL_FROM,
    emailFromName: env.EMAIL_FROM_NAME,
    internalCronSecret: env.INTERNAL_CRON_SECRET,
    requestLogPath,
    pawsCatsUrl: env.PAWS_CATS_URL,
    pawsDogsUrl: env.PAWS_DOGS_URL,
    pawsContentProxyBaseUrl: env.PAWS_CONTENT_PROXY_BASE_URL,
  };
}
