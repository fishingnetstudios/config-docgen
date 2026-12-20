package io.github.fishingnetstudios.config.example.model;

import io.github.fishingnetstudios.config.meta.*;
import java.util.List;

public class Quest {
  @Describe("Journal entry shown when the player accepts this quest.")
  @Validate("not-blank")
  public String objective;

  @Describe("Destination marked on the travel map.")
  public Location target;

  @Describe("Loot granted on completion. Each entry may specialize Item.")
  public List<? extends Item> rewards;

  @Describe("Next quest in this chain. Omit to end the story.")
  @Optional
  public Quest next;
}
