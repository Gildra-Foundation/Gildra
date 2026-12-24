import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { updateArticle } from "@/lib/articles/actions";
import { initial, type Draft, type Fields } from "@/lib/articles/model";
import { readStoredJson, writeStored, writeStoredJson } from "@/lib/client/stored";
import type { Lang } from "@/lib/i18n-paths";
import { editorCopy } from "./editorCopy";

export type ArticleAction = "save" | "publish" | "schedule" | "cancel" | "withdraw";
type Required = "title" | "author" | "summary" | "body";

export const newDraft: Draft = { id: "", revision: 0, fields: initial, live: null };

/**
 * The article being written: its text, the copy kept in this tab until it is saved, and what the server
 * answered. `onMissing` hears which fields stop a publication.
 */
export function useArticleDraft({
  lang,
  entries,
  scope,
  onMissing,
}: {
  lang: Lang;
  entries: Draft[];
  scope: string;
  onMissing: (fields: Required[]) => void;
}) {
  const copy = editorCopy[lang];
  const key = "articles:" + scope + ":" + lang;
  const slug = useSearchParams().get("post");
  const [all, setAll] = useState(entries);
  const [current, setCurrent] = useState(
    entries.find((d) => d.fields.slug === slug) || newDraft,
  );
  const [fields, set] = useState(current.fields);
  const [busy, working] = useState(false);
  const [message, say] = useState("");
  const [backedUp, setBackedUp] = useState(false);
  const dirty = fields !== current.fields;

  function forget() {
    writeStored(key, null, "session");
    setBackedUp(false);
  }
  useEffect(() => {
    const saved = readStoredJson(key, "session") as {
      id?: string;
      revision: number;
      fields?: Fields;
    } | null;
    const kept = saved?.fields;
    const target = saved?.id
      ? entries.find((d) => d.id === saved.id)
      : newDraft;
    if (
      !saved ||
      !target ||
      !kept ||
      !Object.keys(initial).every(
        (name) => typeof kept[name as keyof Fields] === "string",
      )
    )
      return;
    if (confirm(copy.restoreTab)) {
      setCurrent({ ...target, revision: saved.revision });
      set(kept);
      say(copy.restored);
    } else writeStored(key, null, "session");
    // Asked once, when the editor opens: later the tab's copy is this very text.
  }, [key]);
  useEffect(() => {
    if (!dirty) return;
    const { id, revision } = current;
    setBackedUp(writeStoredJson(key, { id, revision, fields }, "session"));
  }, [dirty, fields, key, current]);
  useEffect(() => {
    if (!dirty) return;
    function guard(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        !(e.ctrlKey || e.metaKey) ||
        e.altKey ||
        (e.key.toLowerCase() !== "s" && e.code !== "KeyS")
      )
        return;
      e.preventDefault();
      void submit("save");
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  });

  function change(name: keyof Fields, value: string) {
    set({ ...fields, [name]: value });
    say("");
  }
  /** Puts an older text in place of the current one; false when the author keeps the edits. */
  function replace(next: Fields) {
    if (dirty && !confirm(copy.replaceEdits)) return false;
    set(next);
    say("");
    return true;
  }
  /** Opens another article; false when the author keeps the edits. */
  function select(next: Draft) {
    if (dirty && !confirm(copy.discardEdits)) return false;
    forget();
    setCurrent(next);
    set(next.fields);
    say("");
    return true;
  }
  async function submit(action: ArticleAction, date = "") {
    if (busy) return;
    if (action === "schedule" && !(+new Date(date) > Date.now()))
      return say(copy.futureTime);
    if (action === "publish" || action === "schedule") {
      const missing = (["title", "author", "summary", "body"] as const).filter(
        (name) => !fields[name].trim(),
      );
      if (missing.length) {
        onMissing(missing);
        return say(
          copy.complete + missing.map((name) => copy.fields[name]).join(", "),
        );
      }
    }
    if (!fields.title.trim()) return say(copy.needHeadline);
    if (action === "withdraw" && !confirm(copy.confirmWithdraw)) return;
    working(true);
    say("");
    const data = new FormData();
    Object.entries(fields).forEach(([name, value]) => data.set(name, value));
    data.set("id", current.id);
    data.set("revision", String(current.revision));
    data.set("action", action);
    if (action === "schedule") data.set("due", new Date(date).toISOString());
    try {
      const { draft, error = "failed" } = await updateArticle(lang, data);
      if (!draft) return say(copy.errors[error]);
      forget();
      setCurrent(draft);
      set(draft.fields);
      setAll([draft, ...all.filter((d) => d.id !== draft.id)]);
      say(copy.done[action]);
    } catch {
      say(copy.notSaved);
    } finally {
      working(false);
    }
  }
  const status = busy
    ? copy.saving
    : message || (dirty ? (backedUp ? copy.backedUp : copy.unsaved) : "");
  return { all, current, fields, busy, working, status, change, replace, select, submit };
}
