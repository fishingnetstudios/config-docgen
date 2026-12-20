package io.github.fishingnetstudios.config.example.model;

import io.github.fishingnetstudios.config.ConfigFactory;
import io.github.fishingnetstudios.config.NamingPolicy;
import io.github.fishingnetstudios.config.meta.*;
import example.voice.VoiceChannel;
import java.util.List;
import java.util.Map;

/** Expedition server configuration. Only the factory runs during discovery. */
public class Game {
  public static ConfigFactory factory() {
    ConfigFactory factory = ConfigFactory.create().useNamingPolicy(NamingPolicy.KEBAB_CASE).build();
    factory.getShapeRegistry().register(Item.Weapon.class);
    factory.getShapeRegistry().register(Item.Potion.class);
    return factory;
  }

  @Name({"server-name", "realm"})
  @Alias({"title", "motd"})
  @Describe({"Name shown in the lobby. Example: Aurora Expedition.",
             "Since 2.0, use server-name in place of realm."})
  @Validate("not-blank, size=3|48")
  public String serverName;

  @Describe("Starting island and the destinations reachable by portal.")
  public World world;

  @Describe("Default rules for exploring outside an arena.")
  public World.Rules exploration;

  @Describe("Matchmaking, team sizes and victory conditions.")
  public Arena arena;

  @Describe("Supplies shared by all expeditions.")
  public Warehouse<Item> warehouse;

  @Describe("Items issued on the first login. Choose a variant using the kind field.")
  @Validate("not-empty")
  public List<Item> starterKit;

  @Describe("Quest chains offered by each guild. Each array is a simultaneous wave.")
  public Map<String, List<Quest[]>> missions;

  @Describe("Seasonal events sorted by rank, with one reward per rank.")
  public Season<Season.Rank> season;

  @Describe("Timing, shorthand coordinates and settings accepted from older servers.")
  public Server server;

  @Describe("Optional voice plugin channels. Each channel lists its broadcast locations.")
  @Optional
  public Map<VoiceChannel, List<Location>> broadcasts;
}
