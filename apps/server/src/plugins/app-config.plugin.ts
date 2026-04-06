import type { Plugin } from "@hapi/hapi";
import type { AppConfig } from "../shared/types/index.js";

export const appConfigPlugin: Plugin<AppConfig> = {
  name: "app-config",
  version: "0.0.1",
  register: async (server, appConfig) => {
    (server.app as { env?: AppConfig }).env = appConfig;
  },
};

export function getAppConfig(server: { app: unknown }) {
  const appConfig = (server.app as { env?: AppConfig }).env;

  if (!appConfig) {
    throw new Error("App config has not been registered on the Hapi server.");
  }

  return appConfig;
}
