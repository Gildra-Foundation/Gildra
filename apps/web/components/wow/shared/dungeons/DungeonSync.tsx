"use client";
import { dungeonText } from "./dungeonCopy";
import { useState } from "react";
import { Cloud } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { requestJson, RequestError } from "@/lib/client/request";
import type { Run } from "./dungeonHistory";
import { useRun } from "./useDungeonSave";
import styles from "./run.module.css";

type CloudCopy = { run: Run; version: string | null; collected?: number[] };

export function DungeonSync({ slug, ru, total }: { slug: string; ru: boolean; total: number }) {
  const [run, saveRun] = useRun(slug);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function transfer(upload: boolean) {
    setBusy(true);
    setMessage("");
    const request = (fields = {}) => requestJson<CloudCopy>("/api/wow/forever/dungeon-progress", { body: { slug, ...fields }, timeoutMs: 15_000 });
    try {
      const cloud = await request();
      if (!upload && !cloud.version) return setMessage(dungeonText(ru).noCloudCopyYet);
      if (cloud.version) {
        const stats = (data: { run: Run }) => data.run.done.length + "/" + total;
        const prompt = (dungeonText(ru).device) + stats({ run }) + "\n" +
          (dungeonText(ru).cloud) + stats(cloud) + "\n" +
          (upload ? (dungeonText(ru).replaceCloudCopy) : (dungeonText(ru).replaceLocalProgress));
        if (!window.confirm(prompt)) return;
      }
      if (upload) await request({ run, collected: cloud.collected ?? [], version: cloud.version });
      else {
        if (cloud.run.done.some(i => i >= total)) throw new Error();
        saveRun(cloud.run);
      }
      setMessage(upload ? (dungeonText(ru).copySaved) : (dungeonText(ru).progressRestored));
    } catch (reason) {
      const status = reason instanceof RequestError ? reason.status : 0;
      setMessage(status === 401 ? dungeonText(ru).signInToSync : status === 409 ? dungeonText(ru).cloudCopyChangedCompareAgain : dungeonText(ru).syncFailedPleaseTryAgain);
    } finally { setBusy(false); }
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
