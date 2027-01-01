import assert from "node:assert/strict";
import { it } from "node:test";
import { characterEnchant } from "../../components/wow/audit/characterEnchant.ts";

it("shares one localized enchant label without WoW colour codes across gear surfaces", () => {
  assert.equal(characterEnchant("Чары: |cnIQ4:Древнее боевое искусство|r", "ru"), "Чары: Древнее боевое искусство");
  assert.equal(characterEnchant("Enchanted: |cnIQ4:Ancient Art|r", "en"), "Enchant: Ancient Art");
  assert.equal(characterEnchant("|cffffffffEnchant: Enchanted: Rune: Fire|r", "en"), "Enchant: Rune: Fire");
  assert.equal(characterEnchant("Сияние искусности", "ru"), "Чары: Сияние искусности");
});
