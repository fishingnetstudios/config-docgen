package io.github.fishingnetstudios.config.example.model;

import io.github.fishingnetstudios.config.ConfigFactory;
import io.github.fishingnetstudios.config.NamingPolicy;
import io.github.fishingnetstudios.config.blueprint.DictionarySchema;
import io.github.fishingnetstudios.config.configdoc.ConfigDocBuilder;
import io.github.fishingnetstudios.config.meta.*;
import java.io.File;
import java.util.Map;

/** Deliberately ambiguous inputs for inspecting the generator independently of Game. */
public class EdgeCases {
  public static class Match {
    @Describe("Legacy and current rules use the same Java class with different naming policies.")
    public Map<Rules, Rules> migration;

    @Describe("Compare the literal kind=bonus field with the bonus shape.")
    public Drop drop;

    @Describe("Open this page directly to test a property that shares the payload script ID.")
    public SaveFile save;
  }

  public static class Rules {
    @Describe("Seconds before the arena closes.")
    public int suddenDeath;
  }

  public static class Drop {
    @Discriminator public String kind;

    @Name("kind=bonus")
    @Describe("Literal configuration key containing an equals sign.")
    public Location marker;
  }

  @Shape(discriminator = "kind", value = "bonus")
  public static class Bonus extends Drop {
    public int coins;
  }

  public static class SaveFile {
    public String data;
    public String app;
    @Name("save #1/%") public String slot;
  }

  static DictionarySchema tournament(boolean reverse) {
    var prize = DictionarySchema.create()
        .addProperty("coins", p -> p.withType(Integer.class).withValidator("range=0|"))
        .addProperty("badge", p -> p.withType(String.class).withAliases("medal"))
        .build();
    var table = DictionarySchema.create()
        .addProperty("winner", p -> p.isDictionary(prize))
        .addProperty("runners-up", p -> p.isDictionaryArray(prize))
        .addProperty("extras", p -> p.withDescription("Any simple value from a plugin."));
    // Different code points, equal under locale-aware comparison.
    String composed = "caf\u00e9";
    String decomposed = "cafe\u0301";
    table.addProperty(reverse ? decomposed : composed, p -> p.withType(String.class));
    table.addProperty(reverse ? composed : decomposed, p -> p.withType(String.class));
    return table.build();
  }

  public static void main(String[] args) throws Exception {
    var factory = Game.factory();
    factory.getShapeRegistry().register(Bonus.class);
    var current = factory.getSchema(Rules.class);
    var legacy = ConfigFactory.create().useNamingPolicy(NamingPolicy.SNAKE_CASE)
        .build().getSchema(Rules.class);

    for (boolean reverse : new boolean[] {false, true}) {
      var prizes = tournament(reverse);
      new ConfigDocBuilder(factory)
          .withSchema(factory.getSchema(Match.class))
          .withSchema(legacy)
          .withSchema(current)
          .withSchema(prizes)
          .withBindingResolver((owner, property, path, type) -> {
            if (type != Rules.class) return null;
            return path.equals(java.util.List.of(0)) ? legacy : current;
          })
          .generate(new File(reverse ? ".build/reordered.json" : ".build/edges.json"));
    }
  }
}
