import { requestJson } from "@/lib/client/request";

const kind = "character-settings";
type Document = { kind: string; payload: unknown; revision: number };

/** The account's document of one scope, or undefined before its first save. `owner` stops a tab left open by another account. */
export async function readDocument(scope: string, owner: string) {
  const { documents } = await requestJson<{ documents: Document[] }>("/api/wow/workspace" + scope, { cache: "no-store", headers: { "X-Arcana-Owner": owner } });
  return documents.find((item) => item.kind === kind);
}

/** Saves over `expectedRevision` (409: another tab was first) and returns the new revision. */
export async function saveDocument(scope: string, owner: string, payload: unknown, expectedRevision: number) {
  const { revision } = await requestJson<{ revision: number }>("/api/wow/workspace/" + kind + scope, {
    method: "PUT", headers: { "X-Arcana-Owner": owner }, body: { payload, expectedRevision, mutationId: crypto.randomUUID() },
  });
  return revision;
}
