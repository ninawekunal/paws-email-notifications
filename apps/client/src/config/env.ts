import { z } from "zod";

const clientEnvSchema = z
  .object({
    VITE_API_BASE_URL: z.string().trim().min(1).default("/api"),
    VITE_SUPABASE_URL: z.string().url().optional(),
    VITE_SUPABASE_PUBLISHABLE_KEY: z.string().trim().min(1).optional(),
  })
  .superRefine((env, ctx) => {
    const hasSupabaseUrl = Boolean(env.VITE_SUPABASE_URL);
    const hasSupabasePublishableKey = Boolean(env.VITE_SUPABASE_PUBLISHABLE_KEY);

    if (hasSupabaseUrl !== hasSupabasePublishableKey) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY must be provided together.",
        path: hasSupabaseUrl ? ["VITE_SUPABASE_PUBLISHABLE_KEY"] : ["VITE_SUPABASE_URL"],
      });
    }

    if (
      env.VITE_SUPABASE_URL &&
      trimTrailingSlash(env.VITE_API_BASE_URL) === trimTrailingSlash(env.VITE_SUPABASE_URL)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "VITE_API_BASE_URL must point to the PAWS API, not the Supabase project URL. Use /api in local dev or your deployed server URL.",
        path: ["VITE_API_BASE_URL"],
      });
    }
  });

function trimTrailingSlash(value: string) {
  return value.replace(/\/+$/, "");
}

function formatIssues(error: z.ZodError) {
  return error.issues
    .map((issue) => {
      const path = issue.path.join(".") || "env";
      return `- ${path}: ${issue.message}`;
    })
    .join("\n");
}

export type ClientAppConfig = {
  apiBaseUrl: string;
  supabase?: {
    url: string;
    publishableKey: string;
  };
};

export function loadClientAppConfig(env = import.meta.env): ClientAppConfig {
  const parsed = clientEnvSchema.safeParse({
    VITE_API_BASE_URL: env.VITE_API_BASE_URL,
    VITE_SUPABASE_URL: env.VITE_SUPABASE_URL,
    VITE_SUPABASE_PUBLISHABLE_KEY: env.VITE_SUPABASE_PUBLISHABLE_KEY,
  });

  if (!parsed.success) {
    throw new Error(`Invalid client environment configuration:\n${formatIssues(parsed.error)}`);
  }

  const config = parsed.data;

  return {
    apiBaseUrl: config.VITE_API_BASE_URL,
    supabase:
      config.VITE_SUPABASE_URL && config.VITE_SUPABASE_PUBLISHABLE_KEY
        ? {
            url: config.VITE_SUPABASE_URL,
            publishableKey: config.VITE_SUPABASE_PUBLISHABLE_KEY,
          }
        : undefined,
  };
}
