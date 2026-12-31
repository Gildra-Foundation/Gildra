import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { catalogSearchQuery, compactQuery, searchTooLong, searchTooShort } from "../../lib/platform/catalog/searchQuery.ts";

describe("catalog search text", () => {
  it("drops quotes, brackets and sentence punctuation, keeps the words", () => {
    assert.equal(catalogSearchQuery('"fire"'), "fire");
    assert.equal(catalogSearchQuery("«Огненный шар»!"), "Огненный шар");
    assert.equal(catalogSearchQuery("Hero (Mythic)"), "Hero Mythic");
    assert.equal(catalogSearchQuery("Combatant II: Dragonflight"), "Combatant II Dragonflight");
    assert.equal(catalogSearchQuery("fire; -- drop"), "fire drop");
    assert.equal(catalogSearchQuery("  thunderfury,   blessed "), "thunderfury, blessed");
  });

  it("keeps apostrophes and hyphens of names", () => {
    for (const name of ["Sen'jin", "Xal'atath's Bargain", "Kel’Thuzad", "Two-Handed Sword", "Сал'ухан", "10.2.7"]) assert.equal(catalogSearchQuery(name), name);
  });

  it("allows exact numeric IDs even when shorter than a text query", () => {
    for (const id of ["1", "17", "017", "1234"]) {
      assert.equal(catalogSearchQuery(` ${id} `), id);
      assert.equal(searchTooShort(id), false);
      assert.equal(searchTooShort(`"${id}"`), false);
      assert.equal(catalogSearchQuery(`"${id}"`), id);
    }
  });

  it("asks nothing for short text queries", () => {
    for (const text of ["", " ", "a", "я", "a'", "ab", "ме", "x2", '"', "'\";--", "%", "+", "🔥", "?!", "(a)"]) assert.equal(catalogSearchQuery(text), "", JSON.stringify(text));
    assert.equal(catalogSearchQuery("щит"), "щит");
    assert.equal(catalogSearchQuery("x-42"), "x-42");
  });

  it("tells too little text from none", () => {
    for (const text of ["ме", "a", " x2 "]) assert.ok(searchTooShort(text), text);
    for (const text of ["", "  ", "щит"]) assert.ok(!searchTooShort(text), text);
  });
});

it("avoids a catalog request when a numeric query cannot fit an external ID", () => {
  assert.equal(catalogSearchQuery("9223372036854775807"), "9223372036854775807");
  assert.equal(catalogSearchQuery("9223372036854775808"), "");
  assert.equal(catalogSearchQuery('"12345678901234567890123"'), "");
  assert.equal(catalogSearchQuery("0000000000000000019019"), "0000000000000000019019");
});

it("measures normalized pasted queries without cutting off the final word", () => {
  const pasted = "Thunderfury" + " ".repeat(195) + "Fire";
  assert.equal(compactQuery(pasted), "Thunderfury Fire");
  assert.equal(searchTooLong(pasted), false);
  assert.equal(searchTooLong("я".repeat(200)), false);
  assert.equal(searchTooLong("я".repeat(201)), true);
});
