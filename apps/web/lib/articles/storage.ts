import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import type { Article, Draft, Fields, Result, Snapshot } from "./model";
import type { Lang } from "@/lib/i18n-paths";

export function openArticles(directory: string) {
  const db = new DatabaseSync(join(directory, "articles.sqlite"));
  db.exec(`PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS candidate(slot INTEGER PRIMARY KEY CHECK(slot=1),subject TEXT NOT NULL,tag TEXT NOT NULL,character TEXT NOT NULL,approved INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS revisions(post TEXT NOT NULL,revision INTEGER NOT NULL,draft TEXT NOT NULL,saved TEXT NOT NULL,PRIMARY KEY(post,revision));
 CREATE TABLE IF NOT EXISTS posts(
 id TEXT PRIMARY KEY,lang TEXT NOT NULL,slug TEXT NOT NULL,
 revision INTEGER NOT NULL,draft TEXT NOT NULL,live TEXT,firstPublished TEXT,
 UNIQUE(lang,slug));`);
  return db;
}
type DB = ReturnType<typeof openArticles>;
function unpack(row: Record<string, unknown>): Draft {
  return {
    id: String(row.id),
    revision: Number(row.revision),
    fields: { category: "", ...JSON.parse(String(row.draft)) },
    live: JSON.parse(String(row.live)),
    locked: Boolean(row.firstPublished),
  };
}
export function drafts(db: DB, lang: Lang) {
  return db
    .prepare(
      "SELECT id,revision,draft,live,firstPublished FROM posts WHERE lang=? ORDER BY rowid DESC",
    )
    .all(lang)
    .map(unpack);
}
export function published(db: DB, lang: Lang, slug?: string): Article[] {
  const rows = slug
    ? db
        .prepare(
          "SELECT live FROM posts WHERE lang=? AND slug=? AND live IS NOT NULL",
        )
        .all(lang, slug)
    : db
        .prepare(
          "SELECT live FROM posts WHERE lang=? AND live IS NOT NULL ORDER BY firstPublished DESC",
        )
        .all(lang);
  return rows.map((row) => JSON.parse(String(row.live)));
}
export function write(
  db: DB,
  lang: Lang,
  id: string,
  revision: number,
  fields: Fields,
  action: string,
): Result {
  if (
    !["save", "publish", "withdraw"].includes(action) ||
    (action === "publish" &&
      (!fields.author || !fields.body || !fields.summary))
  )
    return { error: "invalid" };
  db.exec("BEGIN IMMEDIATE");
  try {
    const old = db
      .prepare("SELECT * FROM posts WHERE id=? AND lang=?")
      .get(id, lang);
    if (
      (id && !old) ||
      (old?.revision ?? 0) !== revision ||
      (old?.firstPublished && fields.slug !== old.slug) ||
      db
        .prepare("SELECT 1 FROM posts WHERE lang=? AND slug=? AND id<>?")
        .get(lang, fields.slug, id)
    )
      return { error: "conflict" };
    if (action === "withdraw" && !old?.live) return { error: "invalid" };
    const now = new Date().toISOString();
    const first = old?.firstPublished ?? (action === "publish" ? now : null);
    const live =
      action === "publish"
        ? JSON.stringify({ ...fields, lang, published: first, modified: now })
        : action === "withdraw"
          ? null
          : (old?.live ?? null);
    const key = id || randomUUID();
    db.prepare(
      `INSERT INTO posts(id,lang,slug,revision,draft,live,firstPublished) VALUES (?,?,?,?,?,?,?)
 ON CONFLICT(id) DO UPDATE SET slug=excluded.slug,revision=excluded.revision,draft=excluded.draft,live=excluded.live,firstPublished=excluded.firstPublished`,
    ).run(
      key,
      lang,
      fields.slug,
      revision + 1,
      JSON.stringify(fields),
      live,
      first,
    );
    if (old) {
      db.prepare(
        "INSERT INTO revisions(post,revision,draft,saved) VALUES(?,?,?,?)",
      ).run(key, revision, old.draft, now);
      db.prepare("DELETE FROM revisions WHERE post=? AND revision<=?").run(
        key,
        revision - 15,
      );
    }
    db.exec("COMMIT");
    return {
      draft: {
        id: key,
        revision: revision + 1,
        fields,
        live: live ? JSON.parse(String(live)) : null,
        locked: Boolean(first),
      },
    };
  } finally {
    if (db.isTransaction) db.exec("ROLLBACK");
  }
}

export function history(db: DB, lang: Lang, id: string): Snapshot[] {
  return db
    .prepare(
      "SELECT r.revision,r.draft,r.saved FROM revisions r JOIN posts p ON p.id=r.post WHERE p.lang=? AND p.id=? ORDER BY r.revision DESC LIMIT 15",
    )
    .all(lang, id)
    .map((row) => ({
      revision: Number(row.revision),
      saved: String(row.saved),
      fields: { category: "", ...JSON.parse(String(row.draft)) },
    }));
}
