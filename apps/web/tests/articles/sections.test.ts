import assert from "node:assert/strict";
import test from "node:test";
import { sectionsOf } from "../../components/articles/sections.ts";

test("contents list the headings by line, without marks and code", () => {
  assert.deepEqual(sectionsOf("# One\ntext\n## **Two** [link](https://a.b)\n```\n# not a heading\n```\n#### deep\n### `Three`"), [
    { id: "section-1", level: 1, title: "One" },
    { id: "section-3", level: 2, title: "Two link" },
    { id: "section-8", level: 3, title: "Three" },
  ]);
});
