import type { ConfigDocDocument } from "@fishingnetstudios/config-docgen-core";
import {
  McpServer,
  ResourceTemplate,
  ResourceNotFoundError,
} from "@modelcontextprotocol/server";
import { z } from "zod";
import { LookupError, type createLookup } from "./lookup.js";

const paging = {
  offset: z.int().nonnegative().optional(),
  limit: z.int().min(1).max(100).optional(),
};
const schemaId = z
  .string()
  .min(1)
  .describe("Schema ID returned by get_schema or search_config");
const field = {
  schemaId,
  property: z
    .string()
    .describe("Exact property name or unique alias, including punctuation"),
};
const annotations = { readOnlyHint: true, openWorldHint: false };
function answer(read: () => Record<string, unknown>) {
  try {
    const structuredContent = read();
    return {
      structuredContent,
      content: [
        { type: "text" as const, text: JSON.stringify(structuredContent) },
      ],
    };
  } catch (error) {
    if (!(error instanceof LookupError)) throw error;
    return {
      isError: true,
      content: [{ type: "text" as const, text: error.message }],
    };
  }
}

export function createServer(
  identity: { name: string; version: string },
  doc: ConfigDocDocument,
  lookup: ReturnType<typeof createLookup>,
) {
  const server = new McpServer(identity);
  server.registerTool(
    "get_schema",
    {
      annotations,
      description:
        "Omit schemaId to list roots. Supply it to list properties and their nested bindings. Pass nextOffset as offset for more.",
      inputSchema: { schemaId: schemaId.optional(), ...paging },
    },
    (args) => answer(() => lookup.getSchema(args.schemaId, args)),
  );
  server.registerTool(
    "search_config",
    {
      annotations,
      description:
        "Find schemas and properties by name, alias, description or Java type (case-insensitive substring).",
      inputSchema: { query: z.string().trim().min(1), ...paging },
    },
    (args) => answer(() => lookup.search(args.query, args)),
  );
  server.registerTool(
    "explain_property",
    {
      annotations,
      description:
        "Read documentation, flags, processor strategies, validation messages, bindings and Java type records. Pagination applies to types.",
      inputSchema: { ...field, ...paging },
    },
    (args) => answer(() => lookup.explain(args.schemaId, args.property, args)),
  );
  server.registerTool(
    "resolve_binding",
    {
      annotations,
      description:
        "Follow a property binding to a schema. Copy path from explain_property: [] for the property, zero-based numbers for generic arguments, component for arrays.",
      inputSchema: {
        ...field,
        path: z.array(z.union([z.int().nonnegative(), z.literal("component")])),
      },
    },
    (args) =>
      answer(() => lookup.resolve(args.schemaId, args.property, args.path)),
  );
  server.registerTool(
    "list_variants",
    {
      annotations,
      description:
        "List discriminator properties, accepted values and target schemas for a polymorphic schema.",
      inputSchema: { schemaId, ...paging },
    },
    (args) => answer(() => lookup.variants(args.schemaId, args)),
  );
  server.registerTool(
    "find_usages",
    {
      annotations,
      description:
        "List direct property bindings and variants referencing a schema, including recursive references.",
      inputSchema: { schemaId, ...paging },
    },
    (args) => answer(() => lookup.usages(args.schemaId, args)),
  );

  const mimeType = "application/json";
  const resource = (uri: URL, value: unknown) => ({
    contents: [{ uri: uri.href, mimeType, text: JSON.stringify(value) }],
  });
  server.registerResource(
    "overview",
    "configdoc://overview",
    {
      mimeType,
      description: "Document revision, format version and root schemas",
    },
    (uri) =>
      resource(uri, {
        ...identity,
        formatVersion: doc.raw.formatVersion,
        revision: lookup.revision,
        roots: lookup.getSchema(undefined, { limit: doc.raw.roots.length })
          .items,
      }),
  );
  for (const group of ["schemas", "types", "validations"] as const) {
    const template = new ResourceTemplate(
      "configdoc://" + group + "/{revision}/~{id}",
      { list: undefined },
    );
    server.registerResource(
      group,
      template,
      {
        mimeType,
        description: "ConfigDoc " + group + " by export revision and record ID",
      },
      (uri, vars) => {
        const records = doc.raw[group];
        let id: string;
        try {
          id = decodeURIComponent(
            uri.pathname.split("/").at(-1)?.slice(1) ?? "",
          );
        } catch {
          throw new ResourceNotFoundError(uri.href);
        }
        if (vars.revision !== lookup.revision || !Object.hasOwn(records, id))
          throw new ResourceNotFoundError(uri.href);
        return resource(uri, records[id]);
      },
    );
  }
  return server;
}
