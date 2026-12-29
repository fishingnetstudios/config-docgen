import assert from "node:assert/strict";
import { test } from "node:test";
import {
  Client,
  StreamableHTTPClientTransport,
} from "@modelcontextprotocol/client";
import { unstable_dev } from "wrangler";

test(
  "Game documentation over local Streamable HTTP",
  { timeout: 60000 },
  async (t) => {
    const worker = await unstable_dev("src/index.ts", {
      local: true,
      ip: "127.0.0.1",
      port: 0,
      experimental: { disableExperimentalWarning: true },
    });
    const url = new URL("http://127.0.0.1:" + worker.port + "/mcp");
    const clients = [];
    t.after(async () => {
      try {
        await Promise.all(clients.map((c) => c.close()));
      } finally {
        await worker.stop();
      }
    });
    async function connect() {
      const client = new Client({ name: "docgen-test", version: "1.0.0" });
      clients.push(client);
      await client.connect(new StreamableHTTPClientTransport(url));
      return client;
    }
    const client = await connect();
    assert.equal((await fetch(new URL("/", url))).status, 404);
    assert.deepEqual(
      (await client.listTools()).tools.map((t) => t.name).sort(),
      [
        "explain_property",
        "find_usages",
        "get_schema",
        "list_variants",
        "resolve_binding",
        "search_config",
      ],
    );
    async function call(name, args = {}, c = client) {
      const result = await c.callTool({ name, arguments: args });
      assert.ok(!result.isError, JSON.stringify(result.content));
      assert.deepEqual(
        JSON.parse(result.content[0].text),
        result.structuredContent,
      );
      return result.structuredContent;
    }
    const roots = await call("get_schema");
    const { schemaId } = roots.items[0];
    assert.deepEqual(await call("get_schema", {}, await connect()), roots);
    const hit = (
      await call("search_config", { query: "starter-kit" })
    ).items.find((h) => h.property === "starter-kit");
    assert.equal(hit.schemaId, schemaId);
    const field = { schemaId, property: hit.property };
    const info = await call("explain_property", field);
    const item = (
      await call("resolve_binding", {
        ...field,
        path: info.property.bindings[0].path,
      })
    ).target;
    const variants = await call("list_variants", { schemaId: item.schemaId });
    assert.deepEqual(variants.items.map((v) => v.value).sort(), [
      "potion.healing",
      "weapon",
    ]);
    const usages = await call("find_usages", { schemaId: item.schemaId });
    assert.ok(usages.items.some((e) => e.property === "warehouse"));
    assert.ok(
      (await call("get_schema", { schemaId: item.schemaId })).items.some(
        (p) => p.name === "display-name",
      ),
    );
    for (const [name, args] of Object.entries({
      get_schema: { schemaId: "missing" },
      list_variants: { schemaId: "missing" },
      find_usages: { schemaId: "missing" },
      resolve_binding: { ...field, path: [3] },
      explain_property: { schemaId, property: "missing" },
      search_config: { query: " " },
    })) {
      const result = await client.callTool({ name, arguments: args });
      assert.equal(result.isError, true, name);
    }
    const read = async (uri) =>
      JSON.parse((await client.readResource({ uri })).contents[0].text);
    const overview = await read(
      (await client.listResources()).resources[0].uri,
    );
    assert.equal(overview.revision, roots.revision);
    assert.equal(
      (await client.listResourceTemplates()).resourceTemplates.length,
      3,
    );
    assert.equal((await read(item.uri)).shapes.length, 2);
    assert.deepEqual(
      await read(info.types.items[0].uri),
      info.types.items[0].type,
    );
    assert.equal(
      (await read(info.validations[0].uri)).message,
      info.validations[0].message,
    );
    await assert.rejects(read(item.uri.replace(roots.revision, "stale")));
    await assert.rejects(read(item.uri + "unknown"));
    await assert.rejects(read("configdoc://schemas/bad"));
  },
);
