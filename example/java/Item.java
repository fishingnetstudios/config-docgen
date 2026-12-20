package io.github.fishingnetstudios.config.example.model;

import io.github.fishingnetstudios.config.meta.*;

public abstract class Item {
  @Describe("Choose weapon or potion.healing to select the item fields.")
  @Discriminator
  @Name("kind")
  protected String itemKind;

  @Alias("label")
  @Describe("Name shown in inventories and trade windows.")
  @Validate("not-blank")
  protected String displayName;

  @Describe("Number of items in a stack.")
  @Validate("range=1|64")
  protected int count;

  @Shape(discriminator = "itemKind", value = "weapon")
  public static class Weapon extends Item {
    @Describe("Damage in health points before armor is applied.")
    @Validate("range=0|")
    public double damage;

    @Describe("Damage category used to calculate resistance.")
    public Element element;
  }

  @Shape(discriminator = "itemKind", value = "potion.healing")
  public static class Potion extends Item {
    @Describe("Health points restored over the full duration.")
    @Validate("range=1|100")
    public int healing;

    @Describe("Duration in ticks. Zero applies the entire effect immediately.")
    @Validate("range=0|")
    public int duration;
  }

  public enum Element { ICE, FIRE, LIGHTNING }
}
