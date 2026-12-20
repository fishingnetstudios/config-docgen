package io.github.fishingnetstudios.config.example.model;

import io.github.fishingnetstudios.config.meta.*;
import java.util.Locale;
import java.util.Map;

public class Server {
  @Constant
  @Describe("Protocol revision written by the server. Input cannot change it.")
  public int revision = 2;

  @Transient
  @Describe("One-time invitation accepted on import and omitted when saving.")
  public String invitation;

  @Exclude
  private int connectedPlayers;

  @Describe({"Delay before rejoining, in milliseconds. Set 1500 for 1.5 seconds.",
             "In 1.x the value was in seconds. Multiply it by 1000 when upgrading."})
  @Validate(value = "range=0|60000", silent = true)
  @Optional
  public int retryDelay = 1500;

  @Describe("Region code, trimmed and converted to lowercase. Example: eu-west.")
  public String region;

  @Normalizer(value = "region", strategy = Normalizer.Strategy.BEFORE)
  private String writeRegion() {
    return readRegion(region);
  }

  @Denormalizer(value = "region", strategy = Denormalizer.Strategy.AFTER)
  private String readRegion(String value) {
    return value.trim().toLowerCase(Locale.ROOT);
  }

  @Describe("Lobby tile written as a single x,y string. Example: 12,-7.")
  public Location lobby;

  @Normalizer("lobby")
  private String writeLobby() {
    return lobby.getX() + "," + lobby.getY();
  }

  @Denormalizer("lobby")
  private Location readLobby(String value) {
    String[] parts = value.split(",", -1);
    if (parts.length != 2) throw new IllegalArgumentException("Expected x,y");
    return new Location(Integer.parseInt(parts[0].trim()), Integer.parseInt(parts[1].trim()));
  }

  @Fallback(distinctBy = Fallback.Distinct.PROPERTY)
  @Describe("Unrecognized plugin settings retained during import.")
  public Map<String, Object> extensions;
}
