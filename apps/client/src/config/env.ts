import { z } from "zod";

const clientEnvSchema = z.object({
  VITE_API_BASE_URL: z.string().trim().min(1).default("/api"),
});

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
};

export function loadClientAppConfig(env = import.meta.env): ClientAppConfig {
  const parsed = clientEnvSchema.safeParse({
    VITE_API_BASE_URL: env.VITE_API_BASE_URL,
  });

  if (!parsed.success) {
    throw new Error(`Invalid client environment configuration:\n${formatIssues(parsed.error)}`);
  }

  return {
    apiBaseUrl: parsed.data.VITE_API_BASE_URL,
  };
}
