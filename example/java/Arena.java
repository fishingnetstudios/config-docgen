package io.github.fishingnetstudios.config.example.model;

import io.github.fishingnetstudios.config.meta.*;
import java.util.Map;

public class Arena {
  @Describe("Victory conditions for ranked matches.")
  public Rules rules;

  @Describe("Each team enters the arena at its assigned spawn tile.")
  public Map<Team, Location> startingPositions;

  @Describe("One entry per difficulty. The order determines the rotation.")
  public Difficulty[] rotation;

  public enum Difficulty { CASUAL, RANKED, SUDDEN_DEATH }

  public static class Rules {
    @Describe("First team to reach this many points wins.")
    @Validate("range=1|100")
    public int scoreLimit;

    @Describe("Maximum duration in seconds. Zero disables the clock.")
    @Validate("range=0|3600")
    public int timeLimit;
  }

  public static class Team {
    @Describe("Short team code used by the scoreboard.")
    @Validate("size=2|5")
    public String code;

    @Describe("Maximum players per team, including the captain.")
    @Validate("range=1|8")
    public int capacity;
  }
}
