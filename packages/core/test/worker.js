import { parseDocument } from "./index.js";

export default {
  test() {
    const model = {
      formatVersion: "1.0",
      roots: ["root"],
      schemas: { root: { kind: "dictionary", properties: [] } },
      types: {},
      validations: {},
    };
    for (const input of [model, JSON.stringify(model)]) {
      const result = parseDocument(input);
      if (!result.ok || result.document.getRoots()[0].kind !== "dictionary")
        throw Error("Worker failed to read the root schema");
    }
    for (const [input, code] of [
      ["{", "INVALID_JSON"],
      [{ ...model, formatVersion: "2.0" }, "INVALID_STRUCTURE"],
      [{ ...model, roots: ["missing"] }, "BROKEN_REFERENCE"],
    ]) {
      const result = parseDocument(input);
      if (result.ok || result.diagnostics[0]?.code !== code)
        throw Error("Expected " + code);
    }
  },
};
