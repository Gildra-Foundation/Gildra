"use client";

import { readStored, useStored, writeStored } from "@/lib/client/stored";
import { decodeMythicTalentImport } from "./mythicTalentImport";
import { parseSavedTalentBuilds, removeTalentBuild, saveTalentBuild, savedTalentBuildsKey, type BuildSaveResult, type SavedTalentBuild } from "./savedTalentBuilds";
import { useAccountTalentBuilds } from "./useAccountTalentBuilds";

/** The list the browser refused to keep. While it is the one shown, the reader is told it lives until the page closes. */
let refused: string | null = null;
function commit(builds: SavedTalentBuild[]) {
  const raw = JSON.stringify({ version: 1, builds });
  refused = writeStored(savedTalentBuildsKey, raw) ? null : raw;
}
const parse = (raw: string | null) => ({ ...parseSavedTalentBuilds(raw ?? ""), raw });
/** Read again before a change, so another tab's latest edits are not overwritten by what this one shows. */
const latest = () => parseSavedTalentBuilds(readStored(savedTalentBuildsKey) ?? "").builds;
function saveGuest(name: string, code: string): BuildSaveResult {
  const result = saveTalentBuild(latest(), name, code, crypto.randomUUID());
  if (result.ok) commit(result.builds);
  return result;
}
export function useSavedTalentBuilds() {
  const [parsed] = useStored(savedTalentBuildsKey, parse);
  const account = useAccountTalentBuilds();
  const localToMigrate = parsed.builds.filter(build => decodeMythicTalentImport(build.code).ok);
  return {
    builds: account.mode === "guest" ? parsed.builds : account.builds,
    corrupt: account.mode === "guest" && parsed.corrupt,
    persistent: account.mode !== "guest" || parsed.raw === null || parsed.raw !== refused,
    scope: account.mode === "guest" ? "guest" : account.accountKey, mode: account.mode, accountName: account.accountName, busy: account.busy, error: account.error,
    localCount: localToMigrate.length, localInvalidCount: parsed.builds.length - localToMigrate.length,
    refresh: account.refresh,
    save: async (name: string, code: string): Promise<BuildSaveResult> => account.mode === "guest" ? saveGuest(name, code) : account.save(name, code),
    remove: async (id: string): Promise<BuildSaveResult> => {
      if (account.mode !== "guest") return account.remove(id);
      commit(removeTalentBuild(latest(), id));
      return { ok: true, builds: latest() };
    },
    migrate: async (): Promise<BuildSaveResult> => {
      const result = await account.migrate(localToMigrate);
      if (result.ok) {
        // Remove only acknowledged entries from the latest guest list; preserve concurrent local edits.
        commit(latest().filter(b => !localToMigrate.some(old => old.id === b.id && old.code === b.code && old.name === b.name)));
      }
      return result;
    },
  };
}
