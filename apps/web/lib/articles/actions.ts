"use server";
import { articles, role } from "./access";
import { fieldsFrom, type Result } from "./model";
import { write, history } from "./storage";
import { revalidatePath } from "next/cache";
import { p, type Lang } from "@/lib/i18n-paths";
export async function updateArticle(
  lang: Lang,
  data: FormData,
): Promise<Result> {
  if (!(await role()) || !(lang === "en" || lang === "ru"))
    return { error: "denied" };
  const fields = fieldsFrom(data);
  if (!fields) return { error: "invalid" };
  try {
    const db = articles();
    try {
      const result = write(
        db,
        lang,
        String(data.get("id")),
        Number(data.get("revision")),
        fields,
        String(data.get("action")),
        String(data.get("due") || ""),
      );
      if (result.draft) revalidatePath(p(lang, "/articles"), "layout");
      return result;
    } finally {
      db.close();
    }
  } catch (error) {
    console.error("Article write failed", error);
    return { error: "failed" };
  }
}
export async function permission(data: FormData) {
  if ((await role()) !== "owner") return;
  const db = articles();
  try {
    db.prepare(
      "UPDATE candidate SET approved=? WHERE slot=1 AND tag=? AND character=?",
    ).run(
      data.get("allow") === "yes" ? 1 : 0,
      String(data.get("tag")),
      process.env.ARTICLE_CANDIDATE ?? "",
    );
  } finally {
    db.close();
  }
  revalidatePath("/articles/editor");
  revalidatePath("/ru/articles/editor");
}

export async function previous(lang: Lang, id: string) {
  if (!(await role())) return null;
  const db = articles();
  try {
    return history(db, lang, id);
  } finally {
    db.close();
  }
}
