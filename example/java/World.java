package io.github.fishingnetstudios.config.example.model;

import io.github.fishingnetstudios.config.meta.*;
import java.util.List;

public class World {
  @Describe("The island name displayed on the travel map.")
  @Validate("not-blank")
  public String name;

  @Describe("Starting tile in world coordinates.")
  public Location spawn;

  @Describe("Tile at which defeated explorers reappear. Omit to reuse spawn.")
  @Optional
  public Location checkpoint;

  @Describe("Portals can return to an earlier world. Use a finite list in a save file.")
  public List<Portal> portals;

  @Name("ruins.v2/入口")
  @Alias("old-gate")
  @Describe("Entrance to the second ruins. The dot is part of the key.")
  public Location ruinsEntrance;

  @Describe("Rows and columns of treasure tiles.")
  public Location[][] treasureGrid;

  @Describe("Override the server exploration rules for this world.")
  @Optional
  public Rules rules;

  public static class Portal {
    @Describe("Travel cost in coins. Zero means free passage.")
    @Validate("range=0|")
    public int toll;

    @Describe("World loaded when a player crosses this portal.")
    public World destination;
  }

  public static class Rules {
    @Describe("Allow players to damage each other outside arenas.")
    public boolean friendlyFire;

    @Describe("Number of ticks per day. Set 24000 for a 20-minute cycle at 20 ticks/s.")
    @Validate("range=1|")
    public long dayLength;
  }
}
