export type AppConfig = {
  nodeEnv: "development" | "test" | "production";
  host: string;
  port: number;
  appTimezone: string;
  appBaseUrl: string;
  databaseUrl: string;
  brevoApiKey?: string;
  emailFrom?: string;
  emailFromName?: string;
  internalCronSecret?: string;
  requestLogPath: string;
  pawsCatsUrl: string;
  pawsDogsUrl: string;
  pawsContentProxyBaseUrl: string;
};
