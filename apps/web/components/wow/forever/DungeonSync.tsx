"use client";
import { dungeonText } from "./dungeonCopy";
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
      if (response.status === 401) return setMessage(dungeonText(ru).signInToSync);
      if (!response.ok) throw new Error();
      const cloud = await response.json();
      if (!upload && !cloud.version) return setMessage(dungeonText(ru).noCloudCopyYet);
      if (cloud.version) {
        const stats = (data: { run: typeof run; collected: number[] }) =>
          data.run.done.length + "/" + total + (dungeonText(ru).pullsItems) + data.collected.length;
        const prompt = (dungeonText(ru).device) + stats({ run, collected }) + "\n" +
          (dungeonText(ru).cloud) + stats(cloud) + "\n" +
          (upload ? (dungeonText(ru).replaceCloudCopy) : (dungeonText(ru).replaceLocalProgress));
        if (!window.confirm(prompt)) return;
      }
      if (upload) {
        const result = await request({ run, collected, version: cloud.version });
        if (result.status === 409) return setMessage(dungeonText(ru).cloudCopyChangedCompareAgain);
        if (!result.ok) throw new Error();
      } else {
        if (cloud.run.done.some((i: number) => i >= total)) throw new Error();
        saveRun(cloud.run);
        saveCollected(cloud.collected);
      }
      setMessage(upload ? (dungeonText(ru).copySaved) : (dungeonText(ru).progressRestored));
    } catch { setMessage(dungeonText(ru).syncFailedPleaseTryAgain); }
    finally { setBusy(false); }
  }
  return <details className={styles.sync}>
    <summary><Cloud size={16} /> {dungeonText(ru).transferProgress}</summary>
    <p>{dungeonText(ru).syncDescription}</p>
    <div className={styles.bar}>
      <AtlasButton disabled={busy} size="sm" onClick={() => transfer(true)}>{dungeonText(ru).saveToCloud}</AtlasButton>
      <AtlasButton disabled={busy} size="sm" onClick={() => transfer(false)}>{dungeonText(ru).loadFromCloud}</AtlasButton>
      <span role="status">{busy ? (dungeonText(ru).syncing) : message}</span>
    </div>
  </details>;
}
