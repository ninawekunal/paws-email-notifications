import Hapi from "@hapi/hapi";
import { routes } from "./api/routes.js";
import { appConfigPlugin } from "./plugins/app-config.plugin.js";
import { openApiDocsPlugin } from "./plugins/openapi-docs.plugin.js";
import { requestLoggingPlugin } from "./plugins/request-logging.plugin.js";
import type { AppConfig, AppLogger } from "./shared/types/index.js";

export async function createServer(appConfig: AppConfig, logger: AppLogger) {
  const server = Hapi.server({
    port: appConfig.port,
    host: appConfig.host,
    routes: {
      cors: true,
    },
  });

  await server.register({
    plugin: appConfigPlugin,
    options: appConfig,
  });
  await server.register({
    plugin: requestLoggingPlugin,
    options: {
      logger,
    },
  });
  await server.register({
    plugin: openApiDocsPlugin,
  });
  server.route(routes);

  return server;
}

export async function startServer(appConfig: AppConfig, logger: AppLogger) {
  const server = await createServer(appConfig, logger);
  await server.start();
  logger.info("server.started", "Server started successfully.", {
    uri: server.info.uri,
    logFilePath: logger.logFilePath,
  });
  return server;
}
