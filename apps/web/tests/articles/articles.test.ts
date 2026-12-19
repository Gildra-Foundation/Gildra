import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fieldsFrom, initial, slugFor } from "../../lib/articles/model.ts";
import {
  openArticles,
  activate,
  history,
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
test("history keeps the last 15 versions and ignores stale writes", () => {
  const dir = mkdtempSync(join(tmpdir(), "article-versions-"));
  const db = openArticles(dir);
  try {
    const f = {
      ...initial,
      title: "Test",
      slug: "test",
      author: "Editor",
      category: "Guides",
      body: "Published",
      summary: "Description",
    };
    const { id } = write(db, "en", "", 0, f, "publish").draft!;
    for (let i = 1; i <= 16; i++)
      assert.equal(
        write(db, "en", id, i, { ...f, body: String(i) }, "save").draft
          ?.revision,
        i + 1,
      );
    assert.equal(write(db, "en", id, 10, f, "publish").error, "conflict");
    assert.deepEqual(history(db, "ru", id), []);
    const rows = history(db, "en", id);
    assert.equal(rows.length, 15);
    assert.equal(rows[0].fields.body, "15");
    assert.equal(rows.at(-1)?.revision, 2);
    assert.equal(published(db, "en")[0].body, "Published");
    assert.equal(
      write(db, "en", id, 17, rows[0].fields, "save").draft?.fields.body,
      "15",
    );
    assert.equal(published(db, "en")[0].body, "Published");
  } finally {
    db.close();
    rmSync(dir, { recursive: true });
  }
});
test("schedule publishes a snapshot once, keeps later edits private and supports cancellation",()=>{
const dir=mkdtempSync(join(tmpdir(),"articles-schedule-"));
let db=openArticles(dir);
try{
 const original={...initial,title:"Guide",slug:"guide",summary:"Description",author:"Editor",body:"Scheduled"};
 const due=new Date(Date.now()+3600000).toISOString();
 assert.equal(write(db,"ru","",0,original,"schedule","invalid").error,"invalid");
 assert.equal(write(db,"ru","",0,original,"schedule","2020-01-01T10:00:00.000Z").error,"invalid");
 const {id}=write(db,"ru","",0,original,"schedule",due).draft!;
 assert.equal(drafts(db,"ru")[0].scheduled,due);
 assert.deepEqual(published(db,"ru"),[]);
 const edited={...original,body:"Private"};
 assert.equal(write(db,"ru",id,1,edited,"save").draft?.scheduled,due);
 db.close();db=openArticles(dir);
 activate(db,due);activate(db,due);
 assert.equal(published(db,"ru")[0].body,"Scheduled");
 assert.equal(published(db,"ru")[0].published,due);
 assert.equal(drafts(db,"ru")[0].fields.body,"Private");
 assert.equal(drafts(db,"ru")[0].revision,3);
 const later=new Date(Date.parse(due)+86400000).toISOString();
 assert.equal(write(db,"ru",id,3,edited,"schedule",later).draft?.scheduled,later);
 assert.equal(write(db,"ru",id,4,edited,"cancel").draft?.scheduled,undefined);
 activate(db,later);
 assert.equal(published(db,"ru")[0].body,"Scheduled");
 assert.equal(write(db,"ru",id,5,edited,"schedule",later).draft?.scheduled,later);
 activate(db,later);
 assert.equal(published(db,"ru")[0].body,"Private");
 assert.equal(published(db,"ru")[0].published,due);
 assert.equal(published(db,"ru")[0].modified,later);
}finally{db.close();rmSync(dir,{recursive:true})}
});
