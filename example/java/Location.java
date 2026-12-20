package io.github.fishingnetstudios.config.example.model;

import io.github.fishingnetstudios.config.meta.Describe;

public class Location {
  @Describe("Tiles east of the origin. Negative values move west.")
  private final int x;
  @Describe("Tiles north of the origin. Negative values move south.")
  private final int y;

  public Location(int x, int y) {
    this.x = x;
    this.y = y;
  }

  public int getX() {
    return x;
  }

  public int getY() {
    return y;
  }

  @Override
  public String toString() {
    return "Location{" + "x=" + x + ", y=" + y + '}';
  }
}
