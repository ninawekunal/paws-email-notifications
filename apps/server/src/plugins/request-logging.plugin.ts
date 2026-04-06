import type { Plugin, Request, ResponseObject } from "@hapi/hapi";
import type { AppLogger } from "../shared/types/index.js";

type RequestLoggingPluginOptions = {
  logger: AppLogger;
};

type RequestTimingState = {
  startedAtNs: bigint;
};

function getRequestPluginsState(request: Request) {
  return request.plugins as Record<string, unknown>;
}

function getTimingState(request: Request): RequestTimingState {
  const pluginState = getRequestPluginsState(request)["requestLogging"] as
    | RequestTimingState
    | undefined;

  if (pluginState?.startedAtNs) {
    return pluginState;
  }

  const nextState = {
    startedAtNs: process.hrtime.bigint(),
  };

  getRequestPluginsState(request)["requestLogging"] = nextState;
  return nextState;
}

function isBoomResponse(response: unknown): response is {
  isBoom: true;
  message: string;
  output: { statusCode: number; headers: Record<string, string> };
} {
  return (
    typeof response === "object" &&
    response !== null &&
    "isBoom" in response &&
    (response as { isBoom?: boolean }).isBoom === true
  );
}

function getStatusCode(response: Request["response"]) {
  if (isBoomResponse(response)) {
    return response.output.statusCode;
  }

  if (response && "statusCode" in response && typeof response.statusCode === "number") {
    return response.statusCode;
  }

  return 500;
}

function attachRequestIdHeader(request: Request) {
  const response = request.response;

  if (isBoomResponse(response)) {
    response.output.headers["x-request-id"] = request.info.id;
    return;
  }

  if (response && typeof (response as ResponseObject).header === "function") {
    (response as ResponseObject).header("x-request-id", request.info.id);
  }
}

export const requestLoggingPlugin: Plugin<RequestLoggingPluginOptions> = {
  name: "request-logging",
  version: "0.0.1",
  register: async (server, options) => {
    server.ext("onRequest", (request, h) => {
      getRequestPluginsState(request)["requestLogging"] = {
        startedAtNs: process.hrtime.bigint(),
      };

      return h.continue;
    });

    server.ext("onPreResponse", (request, h) => {
      attachRequestIdHeader(request);
      return h.continue;
    });

    server.events.on("response", (request) => {
      const { startedAtNs } = getTimingState(request);
      const durationMs = Number(process.hrtime.bigint() - startedAtNs) / 1_000_000;
      const statusCode = getStatusCode(request.response);
      const level = statusCode >= 500 ? "error" : statusCode >= 400 ? "warn" : "info";
      const response = request.response;

      options.logger[level]("request.completed", "HTTP request completed.", {
        requestId: request.info.id,
        method: request.method.toUpperCase(),
        path: request.path,
        statusCode,
        durationMs: Number(durationMs.toFixed(2)),
        remoteAddress: request.info.remoteAddress,
        userAgent: request.headers["user-agent"] ?? null,
        errorMessage: isBoomResponse(response) ? response.message : undefined,
      });
    });
  },
};
