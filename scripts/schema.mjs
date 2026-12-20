import { writeFileSync } from "node:fs";
const str = { type: "string" },
  bool = { type: "boolean" },
  id = { ...str, minLength: 1 };
const list = (items) => ({ type: "array", items });
const record = (additionalProperties) => ({
  type: "object",
  additionalProperties,
});
const obj = (properties, optional = []) => ({
  type: "object",
  properties,
  required: Object.keys(properties).filter((k) => !optional.includes(k)),
});
const kind = (name, props, optional) =>
  obj({ kind: { const: name, type: "string" }, ...props }, optional);
const ids = list(id);
const declaration = {
  anyOf: [
    kind("class", { type: id }),
    kind("constructor", { type: id, parameters: ids }),
    kind("method", { type: id, parameters: ids, name: str, returnType: id }),
  ],
};
const javaType = {
  title: "JavaType",
  anyOf: [
    kind("class", { name: id, unresolved: bool }, ["unresolved"]),
    kind("primitive", { name: id }),
    kind("enum", {
      name: id,
      constants: list(obj({ name: id, value: {} }, ["value"])),
    }),
    kind("array", { component: id }),
    kind("parameterized", { raw: id, arguments: ids, owner: id }, ["owner"]),
    kind("wildcard", { upperBounds: ids, lowerBounds: ids }),
    kind("variable", { name: id, bounds: ids, declaration }),
  ],
};
const binding = obj({
  path: list({
    anyOf: [
      { type: "integer", minimum: 0 },
      { type: "string", const: "component" },
    ],
  }),
  schema: id,
});
const processor = obj({ strategy: str });
const common = {
  name: str,
  aliases: list(str),
  description: list(str),
  type: id,
  validations: ids,
  bindings: list(binding),
};
const field = {
  ...common,
  fieldName: str,
  optional: bool,
  constant: bool,
  transient: bool,
  fallback: bool,
  discriminator: bool,
  normalizer: processor,
  denormalizer: processor,
};
const shape = obj({ property: str, value: str, schema: id });
const schema = {
  title: "Schema",
  anyOf: [
    kind("dictionary", {
      properties: list({
        ...obj(common, ["bindings"]),
        title: "DictionaryProperty",
      }),
    }),
    kind(
      "class",
      {
        type: id,
        properties: list({
          ...obj(field, ["bindings", "normalizer", "denormalizer"]),
          title: "ClassProperty",
        }),
        shapes: list(shape),
      },
      ["shapes"],
    ),
  ],
};
const model = {
  $schema: "http://json-schema.org/draft-07/schema#",
  title: "ConfigDocModel",
  ...obj({
    formatVersion: { ...str, pattern: "^1[.](0|[1-9][0-9]*)$" },
    roots: ids,
    schemas: record(schema),
    types: record(javaType),
    validations: record({
      ...obj({ type: id, message: str }),
      title: "Validation",
    }),
  }),
};
writeFileSync(
  "configdoc-1.0.schema.json",
  JSON.stringify(model, null, 2) + "\n",
);
