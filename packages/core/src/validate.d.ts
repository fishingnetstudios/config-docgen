import type { ValidateFunction } from "ajv";
import type { ConfigDocModel } from "./generated.js";

// Implemented by the standalone validator emitted during the build.
declare const validate: ValidateFunction<ConfigDocModel>;
export default validate;
