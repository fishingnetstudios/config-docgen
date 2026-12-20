package io.github.fishingnetstudios.config.example.model;

import io.github.fishingnetstudios.config.ConfigFactory;
import io.github.fishingnetstudios.config.Dictionary;
import io.github.fishingnetstudios.config.adapter.TypeAdapter;
import io.github.fishingnetstudios.config.context.Context;
import io.github.fishingnetstudios.config.json.JsonParser;
import io.github.fishingnetstudios.config.json.JsonWriter;
import java.io.StringReader;
import java.io.StringWriter;
import java.lang.reflect.Type;
import java.util.List;
import java.util.Map;

/** Executable examples of runtime behavior that a schema alone cannot show. */
public class RoundTrip {
  static class TileAdapter implements TypeAdapter<Location> {
    @Override
    public Object simplify(Context context, Class<? extends Location> type, Location tile) {
      return tile.getX() + "," + tile.getY();
    }

    @Override
    public Location complexify(Context context, Object simple, Type type) {
      String[] xy = simple.toString().split(",", -1);
      if (xy.length != 2) throw new IllegalArgumentException("Expected x,y");
      return new Location(Integer.parseInt(xy[0]), Integer.parseInt(xy[1]));
    }
  }

  static String json(Object value) throws Exception {
    var output = new StringWriter();
    new JsonWriter(output).serialize(value);
    return output.toString();
  }

  public static void main(String[] args) throws Exception {
    var factory = Game.factory();
    var compact = ConfigFactory.create().adaptType(Location.class, new TileAdapter()).build();
    var tile = new Location(12, -7);
    var coordinates = (Dictionary) factory.getNormalizer().normalize(tile);
    var nested = Dictionary.of(Map.of("spawn", coordinates));
    var flat = coordinates.duplicate(true);
    flat.rename("x", "spawn-x");
    flat.rename("y", "spawn-y");
    var inline = compact.getNormalizer().normalize(tile);
    System.out.println("Expanded " + json(nested));
    System.out.println("Embedded " + json(flat));
    System.out.println("Inline   " + json(Dictionary.of(Map.of("spawn", inline))));
    var decoded = (Location) compact.getDenormalizer().denormalize(inline, Location.class);
    if (decoded.getX() != 12 || decoded.getY() != -7) throw new AssertionError("Tile adapter");

    // Each line is one independent patch. Later settings override earlier ones.
    Dictionary settings = Dictionary.of(Map.of());
    for (String line : List.of(
        "{\"region\":\" EU-WEST \",\"retry-delay\":\"2000\",\"invitation\":\"trial\"}",
        "{\"lobby\":\"12,-7\",\"retry-delay\":500,\"festival\":true}")) {
      settings.putAll((Dictionary) new JsonParser(new StringReader(line)).parse());
    }
    var server = (Server) factory.getDenormalizer().denormalize(settings, Server.class);
    var saved = (Dictionary) factory.getNormalizer().normalize(server);
    System.out.println("Server   " + json(saved));
    if (server.retryDelay != 500 || !"eu-west".equals(server.region)
        || !"12,-7".equals(saved.get("lobby")) || saved.containsKey("invitation")
        || !Boolean.TRUE.equals(server.extensions.get("festival"))) {
      throw new AssertionError("Server processors and fallback");
    }

    var prizes = EdgeCases.tournament(false);
    var payout = Dictionary.of(Map.of("coins", 50), prizes.property("winner").schema());
    var table = Dictionary.of(Map.of("winner", payout), prizes);
    var snapshot = table.duplicate(true).immutable();
    payout.put("coins", 100);
    System.out.println("Snapshot " + json(snapshot));
    System.out.println("Live     " + json(table));
    try {
      payout.put("coins", "gold");
      throw new AssertionError("Expected the dictionary to reject a string coin count");
    } catch (IllegalArgumentException expected) {
      System.out.println("Rejected " + expected.getMessage());
    }
  }
}
