import { test } from "node:test";
import assert from "node:assert/strict";
import {
  readDocument,
  writeDocument,
} from "../../components/articles/visualModel.ts";

const item = "/ru/library/items/d190d7eb-c2ac-4020-b9a7-1035619c7f81/a";
const spell =
  "/library/spells/14df237d-71ae-475b-8005-d73de90fa20a/divine-hymn";
const build = "/ru/talents/holy-priest?import=Test%2Btest%2F";
const map = "/wow/map/94-eversong-woods?pin=32%2C22%2COne&pin=50%2C70%2CTwo";

test("existing game content round-trips with both pin labels and import string intact", () => {
  const text = [
    "## Пример",
    "[Предмет](" + item + ") и [Spell](" + spell + ")",
    "[Билд](" + build + ")",
    "[Map](" + map + ")",
  ].join("\n\n");
  const doc = readDocument(text);
  assert.equal(doc.child(1).child(0).type.name, "record");
  assert.equal(doc.child(1).child(2).type.name, "record");
  assert.equal(doc.child(2).type.name, "game");
  assert.equal(doc.child(3).type.name, "game");
  assert.equal(writeDocument(doc), text);
});
test("links within text remain editable and fenced examples remain plain code", () => {
  const doc = readDocument(
    "Text [map](" + map + ")\n\n```\n[item](" + item + ")\n```",
  );
  assert.equal(doc.child(0).lastChild?.type.name, "text");
  assert.equal(doc.child(1).type.name, "code_block");
  assert.ok(doc.eq(readDocument(writeDocument(doc))));
});
test("headings, lists, quotations, links and images survive repeated edits", () => {
  const doc = readDocument(
    "## One\n\n- **hello**\n- *world*\n\n> [example](https://example.com)\n\n![image](https://example.com/a.png)",
  );
  assert.ok(doc.eq(readDocument(writeDocument(doc))));
});
