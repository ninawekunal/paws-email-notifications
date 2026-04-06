import type { ServerRoute } from "@hapi/hapi";

export const healthRoute: ServerRoute = {
  method: "GET",
  path: "/api/health",
  handler: () => ({ ok: true }),
};
