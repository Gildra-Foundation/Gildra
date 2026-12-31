"use client";
import { dungeonText } from "./dungeonCopy";
import { useState } from "react";
import { Cloud } from "lucide-react";
import { AtlasButton } from "@gildra/atlas-ui/AtlasButton";
import { requestJson, RequestError } from "@/lib/client/request";
import { useArcana } from "@/lib/arcana/store";
import type { Run } from "./dungeonHistory";
import { useRun } from "./useDungeonSave";
import styles from "./run.module.css";

type CloudCopy = { run: Run; version: string | null; collected?: number[] };

export function DungeonSync({ slug, ru, total }: { slug: string; ru: boolean; total: number }) {
  const [run, saveRun] = useRun(slug);
  const { status } = useArcana();
  const [expired, setExpired] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const copy = dungeonText(ru);
  const guest = status === "guest" || expired;
  async function connect() {
    setBusy(true);
    setMessage("");
    try {
      const { signIn } = await import("next-auth/react");
      await signIn("battlenet", { redirectTo: window.location.href });
    } catch {
      setBusy(false);
      setMessage(copy.signInFailed);
    }
  }
  async function transfer(upload: boolean) {
    setBusy(true);
    setMessage("");
    const request = (fields = {}) => requestJson<CloudCopy>("/api/wow/forever/dungeon-progress", { body: { slug, ...fields }, timeoutMs: 15_000 });
    try {
      const cloud = await request();
      if (!upload && !cloud.version) return setMessage(copy.noCloudCopyYet);
      if (cloud.version) {
        const stats = (data: { run: Run }) => data.run.done.length + "/" + total;
        const prompt = copy.device + stats({ run }) + "\n" +
          copy.cloud + stats(cloud) + "\n" +
          (upload ? copy.replaceCloudCopy : copy.replaceLocalProgress);
        if (!window.confirm(prompt)) return;
      }
      if (upload) await request({ run, collected: cloud.collected ?? [], version: cloud.version });
      else {
        if (cloud.run.done.some(i => i >= total)) throw new Error();
        saveRun(cloud.run);
      }
      setMessage(upload ? copy.copySaved : copy.progressRestored);
    } catch (reason) {
      const status = reason instanceof RequestError ? reason.status : 0;
      if (status === 401) { setExpired(true); return; }
      setMessage(status === 409 ? copy.cloudCopyChangedCompareAgain : copy.syncFailedPleaseTryAgain);
    } finally { setBusy(false); }
  }
  return <details className={styles.sync}>
    <summary><Cloud size={16} /> {copy.transferProgress}</summary>
    <p>{copy.syncDescription}</p>
    <div className={styles.bar}>
      {status === "idle" ? null : guest ? (
        <AtlasButton disabled={busy} size="sm" onClick={connect}>{copy.signInToSync}</AtlasButton>
      ) : (
        <>
          <AtlasButton disabled={busy} size="sm" onClick={() => transfer(true)}>{copy.saveToCloud}</AtlasButton>
          <AtlasButton disabled={busy} size="sm" onClick={() => transfer(false)}>{copy.loadFromCloud}</AtlasButton>
        </>
      )}
      <span role="status">{busy ? (guest ? copy.signingIn : copy.syncing) : message}</span>
    </div>
  </details>;
}
