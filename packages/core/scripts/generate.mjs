import { Ajv } from "ajv";
import standaloneCode from "ajv/dist/standalone/index.js";
import { build } from "esbuild";
import schema from "../configdoc-1.0.schema.json" with { type: "json" };
import { compileFromFile } from "json-schema-to-typescript";
import { copyFile, writeFile } from "node:fs/promises";
const generated = await compileFromFile("configdoc-1.0.schema.json", {
  unknownAny: true,
  additionalProperties: false,
});
const ids = {
  roots: "SchemaId",
  schema: "SchemaId",
  validations: "ValidationId",
  type: "TypeId",
  raw: "TypeId",
  owner: "TypeId",
  component: "TypeId",
  arguments: "TypeId",
  parameters: "TypeId",
  returnType: "TypeId",
  bounds: "TypeId",
  upperBounds: "TypeId",
  lowerBounds: "TypeId",
};
const branded = generated.replace(
  /(\w+)(\??: )string(?=\[\]|;)/g,
  (match, key, separator) =>
    Object.hasOwn(ids, key) ? key + separator + ids[key] : match,
);
await writeFile(
  "src/generated.ts",
  "import type {SchemaId,TypeId,ValidationId} from './index.js'\n" + branded,
);

// Workers cannot compile schemas with new Function at request or import time.
// Bundle Ajv's standalone code and its small runtime helpers into plain ESM.
const ajv = new Ajv({
  allErrors: true,
  ownProperties: true,
  code: { source: true, esm: true },
});
await build({
  stdin: {
    contents: standaloneCode(ajv, ajv.compile(schema)),
    resolveDir: import.meta.dirname,
  },
  bundle: true,
  platform: "neutral",
  format: "esm",
  target: "es2022",
  outfile: "lib/validate.js",
});
await copyFile(new URL(import.meta.resolve("ajv/LICENSE")), "lib/AJV-LICENSE");
