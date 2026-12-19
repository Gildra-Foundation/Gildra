import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fieldsFrom, initial, slugFor } from "../../lib/articles/model.ts";
import {
  openArticles,
  published,
  write,
  drafts,
} from "../../lib/articles/storage.ts";
test("Russian slugs and reserved paths", () => {
  assert.equal(slugFor("Разбор рейда: Ёж и Щит"), "razbor-reyda-ezh-i-shchit");
  const data = new FormData();
  for (const [key, value] of Object.entries({ ...initial, title: "Привет" }))
    data.set(key, value);
  assert.equal(fieldsFrom(data)?.slug, "privet");
  for (const bad of ["editor", "../", "bad/name", "<x>"]) {
    data.set("slug", bad);
    assert.equal(fieldsFrom(data), null);
  }
  data.set("slug", "test");
  data.set("cover", "javascript:alert(1)");
  assert.equal(fieldsFrom(data), null);
});
test("draft isolation, conflicts, translations, unpublishing and persistence", () => {
  const dir = mkdtempSync(join(tmpdir(), "articles-"));
  let db = openArticles(dir);
  try {
    const f = {
      ...initial,
      title: "Test",
      slug: "test",
      author: "Editor",
      body: "Published",
      summary: "Description",
    };
    assert.equal(write(db, "ru", "", 0, initial, "publish").error, "invalid");
    const { id } = write(db, "ru", "", 0, f, "save").draft!;
    assert.deepEqual(published(db, "ru"), []);
    assert.equal(write(db, "ru", "", 0, f, "publish").error, "conflict");
    assert.equal(write(db, "ru", id, 1, f, "publish").draft?.revision, 2);
    assert.equal(write(db, "ru", id, 1, f, "save").error, "conflict");
    assert.equal(write(db, "en", id, 2, f, "publish").error, "conflict");
    assert.deepEqual(published(db, "en"), []);
    assert.equal(
      write(db, "ru", id, 2, { ...f, slug: "other" }, "publish").error,
      "conflict",
    );
    assert.equal(
      write(db, "ru", id, 2, { ...f, body: "Private" }, "save").draft?.revision,
      3,
    );
    db.close();
    db = openArticles(dir);
    assert.equal(published(db, "ru", "test")[0].body, "Published");
    assert.equal(drafts(db, "ru")[0].fields.body, "Private");
    assert.equal(write(db, "ru", id, 3, f, "withdraw").draft?.live, null);
    assert.deepEqual(published(db, "ru"), []);
  } finally {
    db.close();
    rmSync(dir, { recursive: true });
  }
});
