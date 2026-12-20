# Game example

From the repository root, run `pnpm example` and open [Game](http://127.0.0.1:4173/my-app/schemas/game/). Use `--port 4174` if the default port is occupied. The example uses the JDK on your PATH. See [setup](../README.md#try-the-example).

## Walk through the expedition

[Game.java](java/Game.java) supplies the root and the factory named in [export.json](export.json). The factory uses kebab-case names and registers both item shapes. Run `pnpm example --model-only` to regenerate the ignored JSON after editing Java.

| Start here | What to inspect |
| --- | --- |
| [Game](java/Game.java) | Compare the Java field serverName with its explicit name, aliases, ordered descriptions and validators. Search for motd. |
| [World](java/World.java) | Follow portals → destination back to World. Compare spawn, checkpoint, a two-dimensional grid and the literal key `ruins.v2/入口`. All reach [Location](java/Location.java). |
| [Arena](java/Arena.java) | The map key and value both link to schemas. Arena.Rules and World.Rules share a simple name. Compare their hashed URLs and distinct titles. |
| [Warehouse](java/Warehouse.java) | The raw Warehouse and its Item argument have separate bindings. Follow the array into [Storage](java/Storage.java) to inspect an optional list and serialized enum values. |
| [Item](java/Item.java) | Follow kind to Weapon or Potion. Compare inherited fields, validations, and the dotted discriminator value `potion.healing`. |
| [Quest](java/Quest.java) | The missions binding follows `[1, 0, "component"]`. The optional next quest links back to the same page. Rewards have an upper wildcard bound. |
| [Season](java/Season.java) | Inspect a recursive Comparable bound, a generic array, a lower wildcard bound and a nested generic milestone with an unbounded wildcard. |
| [Server](java/Server.java) | Compare constant, transient, optional and fallback fields. The excluded player counter is absent. Region uses BEFORE/AFTER processors and lobby uses REPLACE in both directions. |
| [VoiceChannel](java/VoiceChannel.java) | The script keeps this compile-time plugin outside the CLI input directory. The missing-type warning is intentional. In broadcasts the key is unresolved and the value still links to Location. |

## Runtime mapping

Run `pnpm example --round-trip` to execute [RoundTrip.java](java/RoundTrip.java) without starting a web server. Compare nested, flattened and inline tile representations. The demo reads two independent JSON patches, merges settings, runs processors, writes JSON, and checks a constrained dictionary against a deep immutable snapshot. Each patch is parsed separately. These runtime operations do not appear in ConfigDoc metadata.

## Inspect ambiguous inputs

Run `pnpm example --edge-cases --port 4175` and open [the separate preview](http://127.0.0.1:4175/edge-cases/). [EdgeCases.java](java/EdgeCases.java) uses ConfigDocBuilder because the CLI discovers class roots only. It writes two models under `.build/` with the same prize keys in different orders.

- Open Match and follow the two sides of migration. Legacy and current rules share one Java class, with different naming policies and explicit root slugs.
- Compare the literal `kind=bonus` field on Drop with the bonus discriminator link. Inspect both breadcrumb destinations.
- Open SaveFile directly to exercise the `data` and `app` DOM ID collisions. This page can fail to hydrate. Use the browser back button to return.
- Open Tournament prizes for an anonymous dictionary root and a shared nested dictionary reached as a single value or an array.

[inspect.mjs](inspect.mjs) prints both dictionary URLs and checks where canonical paths lead. It also compares identities after adding an unreachable schema and probes repeated bindings and case-only slugs in memory. These last inputs never overwrite the published pages. The preview does not run large stress tests or attempt to manufacture digest collisions.
