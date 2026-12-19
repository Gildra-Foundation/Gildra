"use client";
import { useSyncExternalStore } from "react";
import { emptyAccount, readAccount, serializeAccount, type Account } from "./model";

type State = { account: Account; status: "idle" | "loading" | "ready" | "saving" | "error" | "guest"; error?: string };
const initial: State = { account: emptyAccount, status: "idle" };
let state = initial;
let revision = 0;
let epoch = 0;
let owner = "";
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
function publish(next: State) {
  state = next;
  listeners.forEach(fn => fn());
}
export function useArcana() {
  return useSyncExternalStore(subscribe, () => state, () => initial);
}

// Reserved scope, isolated by the workspace service's verified Battle.net subject.
const scope = "?character=arcana--account--settings&specialization=account";
const kind = "character-settings";
export async function connectAccount(key: string, force = false) {
  if (!force && owner === key && state.status !== "idle") return;
  if (state.status === "saving" && owner === key) return;
  owner = key;
  const generation = ++epoch;
  if (!key) return publish({ ...initial, status: "guest" });
  publish({ ...initial, status: "loading" });
  try {
    const response = await fetch("/api/wow/workspace" + scope, { cache: "no-store", headers: {"X-Arcana-Owner":key} });
    if (!response.ok) throw Error();
    const data = await response.json();
    if (generation !== epoch) return;
    const doc = data.documents.find((item: {kind:string}) => item.kind === kind);
    revision = doc?.revision ?? 0;
    publish({ account: doc ? readAccount(doc.payload) : emptyAccount, status: "ready" });
  } catch {
    if (generation === epoch) publish({ ...initial, status: "error" });
  }
}
export function reloadAccount() { return connectAccount(owner, true); }

export async function updateAccount(change: (a: Account) => Account) {
  if (state.status !== "ready") return false;
  const generation = epoch;
  publish({account:state.account, status:"saving"});
  try {
    const account = change(state.account);
    const payload = serializeAccount(account);
    const response = await fetch("/api/wow/workspace/" + kind + scope, {
      method:"PUT", headers:{"Content-Type":"application/json","X-Arcana-Owner":owner},
      body:JSON.stringify({payload, expectedRevision:revision, mutationId:crypto.randomUUID()})
    });
    if (!response.ok) throw Error(response.status === 409 ? "conflict" : "save");
    const result = await response.json();
    if (generation !== epoch) return false;
    revision = result.revision;
    publish({account,status:"ready"});
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel("arcana");
      channel.postMessage("refresh");
      channel.close();
    }
    return true;
  } catch (e) {
    if (generation === epoch) publish({ ...state, status:"ready", error:e instanceof Error ? e.message : "save" });
    return false;
  }
}

// An opaque account guard for additional workspace documents, never an access token.
export function currentOwner() { return owner; }
