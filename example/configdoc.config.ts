import { defineConfig } from "@fishingnetstudios/config-docgen-static";

export default defineConfig({
  title: "Game",
  base: "/my-app/",
  theme: { preset: "neutral" },
  slots: { SchemaBefore: "./Notice.tsx" },
  schemas: {
    "game.exploration": { title: "Exploration rules" },
    "game.arena.rules": { title: "Arena rules" },
  },
  javadoc: {
    sources: ["java.lang", "java.util"].map((pkg) => ({
      package: pkg,
      base: "https://docs.oracle.com/en/java/javase/21/docs/api/",
      module: "java.base",
    })),
  },
});
