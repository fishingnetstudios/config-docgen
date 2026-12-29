import { cp } from "node:fs/promises";

await cp(
  new URL("../src/site/styles/", import.meta.url),
  new URL("../lib/site/styles/", import.meta.url),
  { recursive: true },
);
