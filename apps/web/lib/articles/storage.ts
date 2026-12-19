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
 UNIQUE(lang,slug));
 CREATE TABLE IF NOT EXISTS scheduled(post TEXT PRIMARY KEY,due TEXT NOT NULL,snapshot TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS scheduled_due ON scheduled(due);`);
  activate(db);
  return db;
}
type DB = ReturnType<typeof openArticles>;
// Commit due snapshots before every public or editor read, including the first after a restart.
export function activate(db: DatabaseSync, now = new Date().toISOString()) {
  if (!db.prepare("SELECT 1 FROM scheduled WHERE due<=? LIMIT 1").get(now))
    return;
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(
      `UPDATE posts SET live=s.snapshot,firstPublished=coalesce(posts.firstPublished,s.due),revision=posts.revision+1 FROM scheduled AS s WHERE posts.id=s.post AND s.due<=?`,
    ).run(now);
    db.prepare("DELETE FROM scheduled WHERE due<=?").run(now);
    db.exec("COMMIT");
  } finally {
    if (db.isTransaction) db.exec("ROLLBACK");
  }
}
function unpack(row: Record<string, unknown>): Draft {
  return {
    id: String(row.id),
    revision: Number(row.revision),
    fields: { category: "", ...JSON.parse(String(row.draft)) },
    live: JSON.parse(String(row.live)),
    locked: Boolean(row.firstPublished || row.due),
    scheduled: row.due ? String(row.due) : undefined,
  };
}
export function drafts(db: DB, lang: Lang) {
  return db
    .prepare(
      "SELECT id,revision,draft,live,firstPublished,due FROM posts LEFT JOIN scheduled ON post=id WHERE lang=? ORDER BY posts.rowid DESC",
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
  due?: string,
): Result {
  if (
    !["save", "publish", "withdraw", "schedule", "cancel"].includes(action) ||
    (action === "schedule" &&
      (!due ||
        !Number.isFinite(Date.parse(due)) ||
        Date.parse(due) <= Date.now() ||
        new Date(due).toISOString() !== due)) ||
    ((action === "publish" || action === "schedule") &&
      (!fields.author || !fields.body || !fields.summary))
  )
    return { error: "invalid" };
  db.exec("BEGIN IMMEDIATE");
  try {
    const old = db
      .prepare(
        "SELECT posts.*,scheduled.due FROM posts LEFT JOIN scheduled ON post=id WHERE id=? AND lang=?",
      )
      .get(id, lang);
    if (
      (id && !old) ||
      (old?.revision ?? 0) !== revision ||
      ((old?.firstPublished || old?.due) && fields.slug !== old.slug) ||
      db
        .prepare("SELECT 1 FROM posts WHERE lang=? AND slug=? AND id<>?")
        .get(lang, fields.slug, id)
    )
      return { error: "conflict" };
    if (action === "cancel" && !old?.due) return { error: "invalid" };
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
    const scheduled =
      action === "schedule"
        ? due
        : action === "save" && old?.due
          ? String(old.due)
          : undefined;
    if (action === "schedule") {
      db.prepare(
        "INSERT OR REPLACE INTO scheduled(post,due,snapshot) VALUES(?,?,?)",
      ).run(
        key,
        due!,
        JSON.stringify({
          ...fields,
          lang,
          published: first ?? due,
          modified: due,
        }),
      );
    } else if (action !== "save")
      db.prepare("DELETE FROM scheduled WHERE post=?").run(key);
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
        locked: Boolean(first || scheduled),
        scheduled,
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
