import { compileFromFile } from "json-schema-to-typescript";
import { writeFile } from "node:fs/promises";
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
  "src/model/generated.ts",
  "import type {SchemaId,TypeId,ValidationId} from './index.js'\n" + branded,
);
