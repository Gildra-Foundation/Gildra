"use client";
import { useState } from "react";
import { Cloud } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { useCollected, useRun } from "./useDungeonSave";
import styles from "./run.module.css";

export function DungeonSync({ slug, ru, total }: { slug: string; ru: boolean; total: number }) {
  const [run, saveRun] = useRun(slug);
  const [collected, saveCollected] = useCollected(slug);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function transfer(upload: boolean) {
    setBusy(true);
    setMessage("");
    const request = (fields = {}) => fetch("/api/wow/forever/dungeon-progress", {
      signal: AbortSignal.timeout(15000), method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, ...fields }),
    });
    try {
      const response = await request();
      if (response.status === 401) return setMessage(ru ? "Войдите через Battle.net для синхронизации." : "Sign in with Battle.net to sync.");
      if (!response.ok) throw new Error();
      const cloud = await response.json();
      if (!upload && !cloud.version) return setMessage(ru ? "В облаке пока нет копии." : "No cloud copy yet.");
      if (cloud.version) {
        const stats = (data: { run: typeof run; collected: number[] }) =>
          data.run.done.length + "/" + total + (ru ? " пулов · Предметы — " : " pulls · Items — ") + data.collected.length;
        const prompt = (ru ? "Устройство — " : "Device — ") + stats({ run, collected }) + "\n" +
          (ru ? "Облако — " : "Cloud — ") + stats(cloud) + "\n" +
          (upload ? (ru ? "Заменить облачную копию?" : "Replace cloud copy?") : (ru ? "Заменить прогресс в браузере?" : "Replace local progress?"));
        if (!window.confirm(prompt)) return;
      }
      if (upload) {
        const result = await request({ run, collected, version: cloud.version });
        if (result.status === 409) return setMessage(ru ? "Копия изменилась. Сравните ещё раз." : "Cloud copy changed. Compare again.");
        if (!result.ok) throw new Error();
      } else {
        if (cloud.run.done.some((i: number) => i >= total)) throw new Error();
        saveRun(cloud.run);
        saveCollected(cloud.collected);
      }
      setMessage(upload ? (ru ? "Копия сохранена" : "Copy saved") : (ru ? "Прогресс загружен" : "Progress restored"));
    } catch { setMessage(ru ? "Не удалось синхронизировать. Повторите попытку." : "Sync failed. Please try again."); }
    finally { setBusy(false); }
  }
  return <details className={styles.sync}>
    <summary><Cloud size={16} /> {ru ? "Перенести прогресс" : "Transfer progress"}</summary>
    <p>{ru ? "Сохраните пулы, таймер, историю и коллекцию в аккаунте. Копия хранится бессрочно." : "Save pulls, timer, history and collection to your account. The copy never expires."}</p>
    <div className={styles.bar}>
      <AtlasButton disabled={busy} size="sm" onClick={() => transfer(true)}>{ru ? "Сохранить в облаке" : "Save to cloud"}</AtlasButton>
      <AtlasButton disabled={busy} size="sm" onClick={() => transfer(false)}>{ru ? "Загрузить из облака" : "Load from cloud"}</AtlasButton>
      <span role="status">{busy ? (ru ? "Синхронизация…" : "Syncing…") : message}</span>
    </div>
  </details>;
}
