using Workerd = import "/workerd/workerd.capnp";

const config :Workerd.Config = (
  services = [(name = "parser", worker = (
    compatibilityDate = "2025-01-01",
    modules = [
      (name = "worker.js", esModule = embed "worker.js"),
      (name = "index.js", esModule = embed "../lib/index.js"),
      (name = "validate.js", esModule = embed "../lib/validate.js"),
    ],
  ))],
);
