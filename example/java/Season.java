package io.github.fishingnetstudios.config.example.model;

import io.github.fishingnetstudios.config.meta.Describe;
import java.util.List;
import java.util.Map;

/** A recursive type bound, independent of the recursive quest schema. */
public class Season<T extends Comparable<T>> {
  public enum Rank { BRONZE, SILVER, GOLD }

  @Describe("Rewards by rank. Each item is delivered once at season end.")
  public Map<T, Item> rewards;

  @Describe("Ranks to process in delivery order.")
  public T[] order;

  @Describe("Destination list that accepts this rank or any of its supertypes.")
  public List<? super T> archive;

  @Describe("Extra milestone metadata supplied by the event designer.")
  public List<Milestone<?>> milestones;

  public static class Milestone<V> {
    @Describe("How many matches a player needs to reach this milestone.")
    public int matches;

    @Describe("Event-specific reward, such as a badge name or a coin count.")
    public V reward;
  }
}
