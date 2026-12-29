/// <reference types="@cloudflare/workers-types" preserve="true" />
import { parseDocument } from "@fishingnetstudios/config-docgen-core";
import { createMcpHandler } from "agents/mcp/server";
import { createHash } from "node:crypto";
import { createLookup } from "./lookup.js";
import { createServer } from "./server.js";

export interface ConfigDocWorkerOptions {
  /** A ConfigDoc 1.x JSON string or parsed object. All records become public. */
  document: unknown;
  /** Server identity advertised during MCP initialization. */
  name: string;
  version: string;
}

/** Serve one immutable documentation export over stateless Streamable HTTP. */
export function createConfigDocWorker({
  document,
  name,
  version,
}: ConfigDocWorkerOptions): ExportedHandler {
  const result = parseDocument(document);
  if (!result.ok)
    throw new Error(
      "Invalid ConfigDoc export: " +
        result.diagnostics
          .slice(0, 5)
          .map((d) => d.path + " " + d.message)
          .join(", "),
    );
  const doc = result.document;
  const revision = createHash("sha256")
    .update(JSON.stringify(doc.raw))
    .digest("hex");
  const lookup = createLookup(doc, revision);
  const handler = createMcpHandler(() =>
    createServer({ name, version }, doc, lookup),
  );
  return {
    fetch(request, env, ctx) {
      if (new URL(request.url).pathname !== "/mcp")
        return new Response("Not found", { status: 404 });
      return handler(request, env, ctx);
    },
  };
}
