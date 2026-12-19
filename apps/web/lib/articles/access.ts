import { createHash } from "node:crypto";
import { getBattleNetCharacterBySlug } from "@/lib/wow/battleNetCharacters";
import "server-only";
import { auth, isBattleNetAuthConfigured } from "@/auth";
import { notFound } from "next/navigation";
import { openArticles } from "./storage";

export const origin = process.env.GILDRA_STAGING === "1"
  ? "https://dev.wowarcana.com"
  : "https://wowarcana.com";
export function requireArticles() {
  if (
    process.env.SITE_PUBLIC_ORIGIN !== origin ||
    !process.env.ARTICLE_DIR
  )
    notFound();
}
export function articles() {
  requireArticles();
  return openArticles(process.env.ARTICLE_DIR!);
}
export type Candidate = { tag: string; approved: number; character: string };
export function candidate() {
  const db = articles();
  try {
    const row = db
      .prepare(
        "SELECT tag,approved,character FROM candidate WHERE slot=1 AND character=?",
      )
      .get(process.env.ARTICLE_CANDIDATE ?? "") as Candidate | undefined;
    return row ? { ...row } : undefined;
  } finally {
    db.close();
  }
}
export async function role(discover = false) {
  requireArticles();
  if (!isBattleNetAuthConfigured) return null;
  const session = await auth();
  if (!session?.battleNetAccessToken || !session.farmAccount) return null;
  // Same verified Battle.net subject namespace as characterworkspace/service.go.
  const subject = createHash("sha256")
    .update("battlenet:" + session.farmAccount)
    .digest("hex");
  if (subject === process.env.ARTICLE_OWNER_HASH) return "owner";
  const character = process.env.ARTICLE_CANDIDATE;
  if (!character) return null;
  const db = articles();
  try {
    const row = db
      .prepare("SELECT subject,approved,character FROM candidate WHERE slot=1")
      .get();
    if (row)
      return row.approved &&
        row.subject === subject &&
        row.character === character
        ? "editor"
        : null;
  } finally {
    db.close();
  }
  if (!discover) return null;
  const hero = await getBattleNetCharacterBySlug(
    session.battleNetAccessToken,
    "ru",
    character,
    AbortSignal.timeout(4500),
    { cache: "no-store" },
  ).catch(() => null);
  if (hero) {
    const db = articles();
    try {
      db.prepare(
        "INSERT OR IGNORE INTO candidate(slot,subject,tag,character) VALUES(1,?,?,?)",
      ).run(subject, session.user?.name || hero.name, character);
    } finally {
      db.close();
    }
  }
  return null;
}
