import { createConfigDocWorker } from "@fishingnetstudios/config-docgen-mcp";
import document from "../../example/configdoc.json";

export default createConfigDocWorker({
  document,
  name: "Game",
  version: "1.0.0",
});
