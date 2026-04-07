import type { Plugin } from "@hapi/hapi";
import Inert from "@hapi/inert";
import { getAbsoluteFSPath } from "swagger-ui-dist";
import { buildOpenApiSpec } from "../openapi/openapi.js";

export const openApiDocsPlugin: Plugin<void> = {
  name: "openapi-docs",
  version: "1.0.0",
  register: async (server) => {
    await server.register(Inert);

    server.route({
      method: "GET",
      path: "/api/openapi.json",
      handler: () => buildOpenApiSpec(),
    });

    server.route({
      method: "GET",
      path: "/api/docs",
      handler: (_request, h) => {
        const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>PAWS API Docs</title>
    <link rel="stylesheet" href="/api/docs/swagger-ui.css" />
    <style>
      body { margin: 0; background: #0b1020; }
      .topbar { display: none; }
    </style>
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="/api/docs/swagger-ui-bundle.js"></script>
    <script src="/api/docs/swagger-ui-standalone-preset.js"></script>
    <script>
      window.ui = SwaggerUIBundle({
        url: "/api/openapi.json",
        dom_id: "#swagger-ui",
        presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
        layout: "StandaloneLayout"
      });
    </script>
  </body>
</html>`;

        return h.response(html).type("text/html");
      },
    });

    server.route({
      method: "GET",
      path: "/api/docs/{param*}",
      handler: {
        directory: {
          path: getAbsoluteFSPath(),
          index: false,
        },
      },
    });
  },
};

