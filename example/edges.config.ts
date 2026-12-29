import { defineConfig } from "@fishingnetstudios/config-docgen-static";

export default defineConfig({
  title: "Game · Edge cases",
  input: ".build/edges.json",
  outDir: ".build/edge-site",
  base: "/edge-cases/",
  roots: [
    { index: 1, slug: "legacy", title: "Legacy rules" },
    { index: 2, slug: "current", title: "Current rules" },
    { index: 3, title: "Tournament prizes" },
  ],
});
